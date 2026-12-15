import { THREE } from '../engine';
import {
  ASSET_CONFIG,
  AudioChannelId,
  AudioClipEntry,
  resolveRelativePath,
} from './assetConfig';
import { AssetTracker, extractErrorMessage } from './AssetReport';

export type CrowdReactionEvent =
  | 'heavy_attack'
  | 'near_fall'
  | 'kickout'
  | 'victory'
  | 'entrance';

type ManagedAudio = THREE.Audio<AudioNode>;

interface ActiveFade {
  audio: ManagedAudio;
  startVolume: number;
  targetVolume: number;
  duration: number;
  elapsed: number;
  stopOnComplete: boolean;
  channel: AudioChannelId;
}

interface ActiveTrack {
  key: string;
  channel: AudioChannelId;
  audio: ManagedAudio;
  anchor?: THREE.Object3D;
  baseVolume: number;
}

const SUPPORTED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg'] as const;

export class AudioManager {
  public readonly listener: THREE.AudioListener;
  private readonly scene: THREE.Scene;
  private readonly audioLoader = new THREE.AudioLoader();
  private readonly bufferCache = new Map<string, AudioBuffer>();
  private readonly inFlight = new Map<string, Promise<AudioBuffer | null>>();
  private readonly tracker: AssetTracker;

  private masterVolume = 1.0;
  private masterMuted = false;
  private readonly channelVolumes: Record<AudioChannelId, number>;
  private readonly channelMuted: Record<AudioChannelId, boolean>;
  private readonly activeChannelTracks = new Map<AudioChannelId, Set<ActiveTrack>>();
  private readonly activeFades: ActiveFade[] = [];

  private crowdExcitement = 0.2;
  private positionalPoolAnchor: THREE.Group;

  constructor(scene: THREE.Scene, camera: THREE.Camera, tracker: AssetTracker) {
    this.scene = scene;
    this.tracker = tracker;
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);

    this.positionalPoolAnchor = new THREE.Group();
    this.positionalPoolAnchor.name = 'AudioPositionalNodes';
    this.scene.add(this.positionalPoolAnchor);

    this.channelVolumes = { ...ASSET_CONFIG.audio.defaultChannelVolumes };
    this.channelMuted = {
      entrance: false,
      bgm: false,
      crowd: false,
      impacts: false,
      strikes: false,
      ringBell: false,
      chair: false,
      commentary: false,
      menu: false,
      victory: false,
    };

    for (const ch of Object.keys(this.channelVolumes) as AudioChannelId[]) {
      this.activeChannelTracks.set(ch, new Set());
    }
  }

  public unlockAudioContext(): void {
    const ctx = this.listener.context;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignored until next user interaction
      });
    }
  }

  public async preloadClip(keyOrFilename: string): Promise<AudioBuffer | null> {
    const entry = this.resolveEntry(keyOrFilename);
    const resolvedPath = resolveRelativePath(ASSET_CONFIG.directories.audio, entry.file);

    const cached = this.bufferCache.get(resolvedPath);
    if (cached) return cached;

    const pending = this.inFlight.get(resolvedPath);
    if (pending) return pending;

    const lower = resolvedPath.toLowerCase();
    const validExt = SUPPORTED_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      this.tracker.recordMissing(
        'audio',
        entry.key,
        resolvedPath,
        'Unsupported audio extension (supported: .mp3, .wav, .ogg)',
      );
      return null;
    }

    const promise = new Promise<AudioBuffer | null>((resolve) => {
      this.audioLoader.load(
        resolvedPath,
        (buffer) => {
          this.bufferCache.set(resolvedPath, buffer);
          this.inFlight.delete(resolvedPath);
          this.tracker.recordLoaded('audio', entry.key, resolvedPath);
          resolve(buffer);
        },
        undefined,
        (err) => {
          this.inFlight.delete(resolvedPath);
          this.tracker.recordMissing(
            'audio',
            entry.key,
            resolvedPath,
            extractErrorMessage(err),
          );
          resolve(null);
        },
      );
    });

    this.inFlight.set(resolvedPath, promise);
    return promise;
  }

  public async preloadAllRegistered(): Promise<void> {
    const keys = Object.keys(ASSET_CONFIG.audio.clips);
    await Promise.allSettled(keys.map((k) => this.preloadClip(k)));
  }

  public async play(
    keyOrFilename: string,
    options: {
      channel?: AudioChannelId;
      volume?: number;
      loop?: boolean;
      fadeInDuration?: number;
      interruptChannel?: boolean;
      position?: THREE.Vector3;
      refDistance?: number;
    } = {},
  ): Promise<ManagedAudio | null> {
    this.unlockAudioContext();

    const entry = this.resolveEntry(keyOrFilename, options.channel);
    const channel = options.channel ?? entry.channel;
    const buffer = await this.preloadClip(keyOrFilename);
    if (!buffer) {
      return null;
    }

    if (options.interruptChannel) {
      this.stopChannel(channel);
    }

    const usePositional = Boolean(options.position) || Boolean(entry.positional && options.position);
    let audio: ManagedAudio;
    let anchor: THREE.Object3D | undefined;

    if (usePositional && options.position) {
      const posAudio = new THREE.PositionalAudio(this.listener);
      posAudio.setRefDistance(options.refDistance ?? 6);
      posAudio.setRolloffFactor(1.1);
      posAudio.setMaxDistance(45);
      anchor = new THREE.Object3D();
      anchor.position.copy(options.position);
      anchor.add(posAudio);
      this.positionalPoolAnchor.add(anchor);
      audio = posAudio;
    } else {
      audio = new THREE.Audio(this.listener);
    }

    const baseVolume = options.volume ?? entry.volume ?? 1.0;
    const finalVolume = this.computeEffectiveVolume(channel, baseVolume);
    const loop = options.loop ?? entry.loop ?? false;

    audio.setBuffer(buffer);
    audio.setLoop(loop);

    const track: ActiveTrack = {
      key: entry.key,
      channel,
      audio,
      anchor,
      baseVolume,
    };
    this.activeChannelTracks.get(channel)?.add(track);

    if (options.fadeInDuration && options.fadeInDuration > 0) {
      audio.setVolume(0);
      audio.play();
      this.activeFades.push({
        audio,
        startVolume: 0,
        targetVolume: finalVolume,
        duration: options.fadeInDuration,
        elapsed: 0,
        stopOnComplete: false,
        channel,
      });
    } else {
      audio.setVolume(finalVolume);
      audio.play();
    }

    if (!loop) {
      const source = audio.source as AudioBufferSourceNode | null;
      if (source && 'onended' in source) {
        const prevEnded = source.onended;
        source.onended = (ev: Event) => {
          if (typeof prevEnded === 'function') {
            prevEnded.call(source, ev);
          }
          this.cleanupTrack(track);
        };
      }
    }

    return audio;
  }

  public async playMusic(
    keyOrFilename: string,
    channel: 'entrance' | 'bgm' | 'victory' = 'bgm',
    fadeDuration = 0.85,
  ): Promise<ManagedAudio | null> {
    // Smoothly fade out any conflicting music channels
    if (channel === 'entrance') {
      this.fadeOutChannel('bgm', fadeDuration);
      this.fadeOutChannel('victory', fadeDuration * 0.5);
    } else if (channel === 'victory') {
      this.fadeOutChannel('entrance', fadeDuration * 0.5);
      this.fadeOutChannel('bgm', fadeDuration * 0.5);
    } else if (channel === 'bgm') {
      this.fadeOutChannel('entrance', fadeDuration);
      this.fadeOutChannel('victory', fadeDuration);
    }

    this.fadeOutChannel(channel, fadeDuration * 0.4);
    return this.play(keyOrFilename, {
      channel,
      loop: channel !== 'victory',
      fadeInDuration: fadeDuration,
    });
  }

  public async triggerCrowdEvent(
    event: CrowdReactionEvent,
    position?: THREE.Vector3,
  ): Promise<void> {
    const boostMap: Record<CrowdReactionEvent, number> = {
      heavy_attack: 0.25,
      near_fall: 0.35,
      kickout: 0.45,
      victory: 0.55,
      entrance: 0.35,
    };

    this.crowdExcitement = THREE.MathUtils.clamp(
      this.crowdExcitement + boostMap[event],
      0.15,
      1.0,
    );

    const candidates = ASSET_CONFIG.audio.crowdReactions[event];
    if (!candidates || candidates.length === 0) return;

    const chosenKey = candidates[Math.floor(Math.random() * candidates.length)];
    await this.play(chosenKey, {
      channel: 'crowd',
      volume: 0.65 + this.crowdExcitement * 0.35,
      position,
    });
  }

  public getCrowdExcitement(): number {
    return this.crowdExcitement;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = THREE.MathUtils.clamp(volume, 0, 1);
    this.refreshAllActiveVolumes();
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.refreshAllActiveVolumes();
  }

  public isMasterMuted(): boolean {
    return this.masterMuted;
  }

  public setChannelVolume(channel: AudioChannelId, volume: number): void {
    this.channelVolumes[channel] = THREE.MathUtils.clamp(volume, 0, 1);
    this.refreshChannelVolumes(channel);
  }

  public getChannelVolume(channel: AudioChannelId): number {
    return this.channelVolumes[channel];
  }

  public setChannelMuted(channel: AudioChannelId, muted: boolean): void {
    this.channelMuted[channel] = muted;
    this.refreshChannelVolumes(channel);
  }

  public isChannelMuted(channel: AudioChannelId): boolean {
    return this.channelMuted[channel];
  }

  public fadeOutChannel(channel: AudioChannelId, duration = 0.6): void {
    const tracks = this.activeChannelTracks.get(channel);
    if (!tracks) return;
    for (const track of tracks) {
      const currentVol = track.audio.getVolume();
      this.activeFades.push({
        audio: track.audio,
        startVolume: currentVol,
        targetVolume: 0,
        duration: Math.max(0.05, duration),
        elapsed: 0,
        stopOnComplete: true,
        channel,
      });
    }
  }

  public stopChannel(channel: AudioChannelId): void {
    const tracks = this.activeChannelTracks.get(channel);
    if (!tracks) return;
    for (const track of Array.from(tracks)) {
      if (track.audio.isPlaying) {
        track.audio.stop();
      }
      this.cleanupTrack(track);
    }
  }

  public stopAll(): void {
    for (const channel of this.activeChannelTracks.keys()) {
      this.stopChannel(channel);
    }
    this.activeFades.length = 0;
  }

  public update(dt: number): void {
    // Natural crowd excitement decay toward baseline arena buzz
    if (this.crowdExcitement > 0.2) {
      this.crowdExcitement = Math.max(0.2, this.crowdExcitement - dt * 0.06);
    }

    // Smooth gain fades
    for (let i = this.activeFades.length - 1; i >= 0; i--) {
      const fade = this.activeFades[i];
      fade.elapsed += dt;
      const t = Math.min(1, fade.elapsed / fade.duration);
      const vol = THREE.MathUtils.lerp(fade.startVolume, fade.targetVolume, t);
      fade.audio.setVolume(vol);

      if (t >= 1) {
        if (fade.stopOnComplete) {
          if (fade.audio.isPlaying) fade.audio.stop();
          const tracks = this.activeChannelTracks.get(fade.channel);
          if (tracks) {
            for (const tr of Array.from(tracks)) {
              if (tr.audio === fade.audio) {
                this.cleanupTrack(tr);
              }
            }
          }
        }
        this.activeFades.splice(i, 1);
      }
    }
  }

  public getCachedCount(): number {
    return this.bufferCache.size;
  }

  private resolveEntry(keyOrFilename: string, overrideChannel?: AudioChannelId): AudioClipEntry {
    const reg = ASSET_CONFIG.audio.clips[keyOrFilename];
    if (reg) return reg;
    return {
      key: keyOrFilename,
      file: keyOrFilename,
      channel: overrideChannel ?? 'impacts',
      volume: 1.0,
    };
  }

  private computeEffectiveVolume(channel: AudioChannelId, baseVolume: number): number {
    if (this.masterMuted || this.channelMuted[channel]) return 0;
    return THREE.MathUtils.clamp(
      this.masterVolume * this.channelVolumes[channel] * baseVolume,
      0,
      1,
    );
  }

  private refreshAllActiveVolumes(): void {
    for (const channel of this.activeChannelTracks.keys()) {
      this.refreshChannelVolumes(channel);
    }
  }

  private refreshChannelVolumes(channel: AudioChannelId): void {
    const tracks = this.activeChannelTracks.get(channel);
    if (!tracks) return;
    for (const track of tracks) {
      track.audio.setVolume(this.computeEffectiveVolume(channel, track.baseVolume));
    }
  }

  private cleanupTrack(track: ActiveTrack): void {
    this.activeChannelTracks.get(track.channel)?.delete(track);
    if (track.anchor && track.anchor.parent) {
      track.anchor.parent.remove(track.anchor);
    }
  }

  public dispose(): void {
    this.stopAll();
    this.bufferCache.clear();
    this.inFlight.clear();
    if (this.positionalPoolAnchor.parent) {
      this.positionalPoolAnchor.parent.remove(this.positionalPoolAnchor);
    }
    if (this.listener.parent) {
      this.listener.parent.remove(this.listener);
    }
  }
}
