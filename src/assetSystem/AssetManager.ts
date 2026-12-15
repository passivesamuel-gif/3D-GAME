import { THREE } from '../engine';
import {
  ASSET_CONFIG,
  AssetRegistryConfig,
  CharacterConfigEntry,
} from './assetConfig';
import { AssetTracker, LoadedAssetRecord, MissingAssetRecord } from './AssetReport';
import { AnimationLoader, PlayAnimationOptions } from './AnimationLoader';
import { AudioManager } from './AudioManager';
import { CharacterInstance, CharacterLoader } from './CharacterLoader';
import { LocalModelLoader } from './ModelLoader';
import { LocalTextureLoader } from './TextureLoader';

export interface AssetDiagnostics {
  loaded: LoadedAssetRecord[];
  missing: MissingAssetRecord[];
  counts: {
    charactersCached: number;
    animationsCached: number;
    audioCached: number;
    texturesCached: number;
    vehiclesCached: number;
    environmentsCached: number;
  };
}

export class AssetManager {
  public readonly config: AssetRegistryConfig = ASSET_CONFIG;
  public readonly tracker: AssetTracker;
  public readonly characters: CharacterLoader;
  public readonly animations: AnimationLoader;
  public readonly audio: AudioManager;
  public readonly textures: LocalTextureLoader;
  public readonly models: LocalModelLoader;

  private readonly activeCharacters = new Map<string, CharacterInstance>();

  constructor(scene: THREE.Scene, camera: THREE.Camera, maxAnisotropy = 4) {
    this.tracker = new AssetTracker();
    this.characters = new CharacterLoader(this.tracker);
    this.animations = new AnimationLoader(this.tracker);
    this.audio = new AudioManager(scene, camera, this.tracker);
    this.textures = new LocalTextureLoader(this.tracker);
    this.models = new LocalModelLoader(this.tracker);
    this.textures.setMaxAnisotropy(maxAnisotropy);
  }

  /**
   * Loads and instantiates a registered character model (never returns an unrelated substitute).
   */
  public async spawnCharacter(
    characterId: string,
    instanceId?: string,
  ): Promise<CharacterInstance | null> {
    const instance = await this.characters.instantiateCharacter(characterId, instanceId);
    if (!instance) return null;

    this.activeCharacters.set(instance.id, instance);
    this.animations.createAnimator(instance);
    return instance;
  }

  public getCharacterConfig(id: string): CharacterConfigEntry | undefined {
    return this.config.characters.find((c) => c.id === id);
  }

  public playAnimation(
    characterInstanceId: string,
    animationKey: string,
    options?: PlayAnimationOptions,
  ) {
    return this.animations.playCharacterAnimation(characterInstanceId, animationKey, options);
  }

  /**
   * Preloads core character/animation/audio/texture assets cleanly.
   * Vehicles and world locations are intentionally lazy-loaded on demand to save memory on Android.
   */
  public async preloadAllConfiguredAssets(): Promise<AssetDiagnostics> {
    const charPromises = this.config.characters.map((c) =>
      this.characters.loadTemplate(c.id),
    );
    const animPromises = Object.keys(this.config.animations).map((key) =>
      this.animations.loadAnimation(key),
    );
    const texPromises = Object.keys(this.config.textures).map((key) =>
      this.textures.loadTexture(key),
    );
    const logoPromises = Object.keys(this.config.logos).map((key) =>
      this.textures.loadLogoTexture(key),
    );
    const audioPromise = this.audio.preloadAllRegistered();

    await Promise.allSettled([
      ...charPromises,
      ...animPromises,
      ...texPromises,
      ...logoPromises,
      audioPromise,
    ]);

    return this.getDiagnostics();
  }

  public getDiagnostics(): AssetDiagnostics {
    return {
      loaded: this.tracker.getLoaded(),
      missing: this.tracker.getMissing(),
      counts: {
        charactersCached: this.characters.getCachedCount(),
        animationsCached: this.animations.getCachedCount(),
        audioCached: this.audio.getCachedCount(),
        texturesCached: this.textures.getCachedCount(),
        vehiclesCached: this.models.getCachedCountByPrefix('vehicle:'),
        environmentsCached: this.models.getCachedCountByPrefix('environment:'),
      },
    };
  }

  public update(dt: number): void {
    this.animations.update(dt);
    this.audio.update(dt);
  }

  public dispose(): void {
    this.activeCharacters.clear();
    this.characters.dispose();
    this.animations.dispose();
    this.audio.dispose();
    this.textures.dispose();
    this.models.dispose();
  }
}
