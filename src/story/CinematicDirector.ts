import { THREE } from '../engine';
import { AssetManager } from '../assetSystem/AssetManager';
import { WrestlerActor } from '../gameplay/WrestlerActor';
import { CinematicShotDef } from './storyTypes';

export interface ActiveCinematicState {
  active: boolean;
  episodeTitle: string;
  shotIndex: number;
  totalShots: number;
  speakerName: string;
  line: string;
  cameraMode: CinematicShotDef['cameraMode'];
}

export class CinematicDirector {
  private readonly assetManager: AssetManager;
  private shots: CinematicShotDef[] = [];
  private episodeTitle = '';
  private shotIndex = 0;
  private shotTimer = 0;
  private active = false;
  private actorsById = new Map<string, WrestlerActor>();
  private onComplete?: () => void;
  private onShotChange?: () => void;

  private readonly _camPos = new THREE.Vector3();
  private readonly _lookAt = new THREE.Vector3();
  private readonly _fwd = new THREE.Vector3();
  private readonly _right = new THREE.Vector3();

  constructor(assetManager: AssetManager) {
    this.assetManager = assetManager;
  }

  public isActive(): boolean {
    return this.active;
  }

  public startSequence(
    episodeTitle: string,
    shots: CinematicShotDef[],
    actorsById: Map<string, WrestlerActor>,
    onShotChange?: () => void,
    onComplete?: () => void,
  ): void {
    if (shots.length === 0) {
      onComplete?.();
      return;
    }
    this.episodeTitle = episodeTitle;
    this.shots = shots;
    this.actorsById = actorsById;
    this.shotIndex = 0;
    this.shotTimer = 0;
    this.active = true;
    this.onShotChange = onShotChange;
    this.onComplete = onComplete;
    this.activateCurrentShot();
  }

  private activateCurrentShot(): void {
    const shot = this.shots[this.shotIndex];
    if (!shot) return;

    const speaker = this.actorsById.get(shot.speakerId);
    if (speaker) {
      speaker.setAction(shot.animation, shot.durationSec);
    }
    if (shot.targetAnimation) {
      for (const [id, actor] of this.actorsById.entries()) {
        if (id !== shot.speakerId) {
          actor.setAction(shot.targetAnimation, shot.durationSec);
        }
      }
    }
    if (shot.musicKey) {
      void this.assetManager.audio.play(shot.musicKey, { fadeInDuration: 0.3 });
    }
    if (shot.sfxKey) {
      void this.assetManager.audio.play(shot.sfxKey);
    }
    this.onShotChange?.();
  }

  public nextShot(): void {
    if (!this.active) return;
    this.shotIndex += 1;
    this.shotTimer = 0;
    if (this.shotIndex >= this.shots.length) {
      this.finish();
      return;
    }
    this.activateCurrentShot();
  }

  public skip(): void {
    if (!this.active) return;
    this.finish();
  }

  private finish(): void {
    this.active = false;
    for (const actor of this.actorsById.values()) {
      actor.setAction('none', 0);
    }
    const cb = this.onComplete;
    this.onComplete = undefined;
    this.onShotChange?.();
    cb?.();
  }

  public update(dt: number): void {
    if (!this.active) return;
    const shot = this.shots[this.shotIndex];
    if (!shot) {
      this.finish();
      return;
    }
    this.shotTimer += dt;
    if (this.shotTimer >= shot.durationSec) {
      this.nextShot();
    }
  }

  public evaluateCamera(
    camera: THREE.PerspectiveCamera,
    controlsTarget: THREE.Vector3,
    dt: number,
  ): boolean {
    if (!this.active) return false;
    const shot = this.shots[this.shotIndex];
    if (!shot) return false;

    const speaker =
      this.actorsById.get(shot.speakerId) ?? this.actorsById.values().next().value;
    if (!speaker) return false;

    const yaw = speaker.rotationY;
    this._fwd.set(Math.sin(yaw), 0, Math.cos(yaw)).normalize();
    this._right.set(this._fwd.z, 0, -this._fwd.x).normalize();

    const zoomScale = THREE.MathUtils.clamp(1 / Math.max(0.6, shot.zoom || 1), 0.45, 1.8);
    const p = speaker.position;

    if (shot.cameraMode === 'close_up') {
      this._camPos
        .copy(p)
        .addScaledVector(this._fwd, 1.45 * zoomScale)
        .addScaledVector(this._right, 0.25);
      this._camPos.y = p.y + 1.56;
      this._lookAt.set(p.x, p.y + 1.48, p.z);
    } else if (shot.cameraMode === 'over_shoulder') {
      this._camPos
        .copy(p)
        .addScaledVector(this._fwd, -1.35 * zoomScale)
        .addScaledVector(this._right, 0.72);
      this._camPos.y = p.y + 1.62;
      this._lookAt.copy(p).addScaledVector(this._fwd, 1.8);
      this._lookAt.y = p.y + 1.38;
    } else if (shot.cameraMode === 'tracking') {
      const sweep = Math.sin(this.shotTimer * 0.9) * 1.4;
      this._camPos
        .copy(p)
        .addScaledVector(this._fwd, 2.4 * zoomScale)
        .addScaledVector(this._right, sweep);
      this._camPos.y = p.y + 1.85;
      this._lookAt.set(p.x, p.y + 1.25, p.z);
    } else {
      // wide cinematic shot
      this._camPos
        .copy(p)
        .addScaledVector(this._fwd, 3.6 * zoomScale)
        .addScaledVector(this._right, 2.2 * zoomScale);
      this._camPos.y = p.y + 2.3;
      this._lookAt.set(p.x, p.y + 1.15, p.z);
    }

    const damp = Math.min(1, 5.5 * dt);
    camera.position.lerp(this._camPos, damp);
    controlsTarget.lerp(this._lookAt, damp);
    camera.lookAt(controlsTarget);
    return true;
  }

  public getState(): ActiveCinematicState | null {
    if (!this.active) return null;
    const shot = this.shots[this.shotIndex];
    if (!shot) return null;
    return {
      active: true,
      episodeTitle: this.episodeTitle,
      shotIndex: this.shotIndex,
      totalShots: this.shots.length,
      speakerName: shot.speakerName,
      line: shot.line,
      cameraMode: shot.cameraMode,
    };
  }
}
