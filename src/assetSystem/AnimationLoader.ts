import { FBXLoader, GLTFLoader, SkeletonUtils, THREE } from '../engine';
import {
  ANIMATION_PRIORITY,
  AnimationConfigEntry,
  AnimationPriority,
  ASSET_CONFIG,
  resolveRelativePath,
} from './assetConfig';
import { AssetTracker, extractErrorMessage } from './AssetReport';
import { CharacterInstance } from './CharacterLoader';

export interface CachedAnimationAsset {
  key: string;
  resolvedPath: string;
  clips: THREE.AnimationClip[];
  sourceRoot: THREE.Object3D | null;
  sourceSkeleton: THREE.Skeleton | null;
}

export interface SkeletonCompatibilityReport {
  compatible: boolean;
  directMatchRatio: number;
  normalizedMatchRatio: number;
  matchedBones: string[];
  missingTargetBones: string[];
  needsRetargeting: boolean;
}

export interface PlayAnimationOptions {
  priority?: AnimationPriority;
  loop?: boolean;
  fadeDuration?: number;
  timeScale?: number;
  clampWhenFinished?: boolean;
  force?: boolean;
  onFinished?: () => void;
}

function stripBonePrefix(name: string): string {
  // Common rig prefixes (Mixamo, Blender Armature, etc.)
  return name
    .replace(/^mixamorig[:_]?/i, '')
    .replace(/^Armature\|/i, '')
    .replace(/^Root\|/i, '')
    .trim();
}

function extractClipBoneNames(clip: THREE.AnimationClip): string[] {
  const names = new Set<string>();
  for (const track of clip.tracks) {
    const dotIdx = track.name.indexOf('.');
    if (dotIdx > 0) {
      names.add(track.name.slice(0, dotIdx));
    }
  }
  return Array.from(names);
}

function remapClipTrackBoneNames(
  clip: THREE.AnimationClip,
  targetBoneNames: string[],
  customBoneMap?: Record<string, string>,
): THREE.AnimationClip {
  const targetLookup = new Map<string, string>();
  for (const b of targetBoneNames) {
    targetLookup.set(b, b);
    targetLookup.set(stripBonePrefix(b).toLowerCase(), b);
  }

  const cloned = clip.clone();
  for (const track of cloned.tracks) {
    const dotIdx = track.name.indexOf('.');
    if (dotIdx <= 0) continue;
    const rawBone = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx);

    if (customBoneMap && customBoneMap[rawBone]) {
      track.name = `${customBoneMap[rawBone]}${prop}`;
      continue;
    }

    if (targetLookup.has(rawBone)) {
      continue;
    }

    const stripped = stripBonePrefix(rawBone).toLowerCase();
    const matched = targetLookup.get(stripped);
    if (matched) {
      track.name = `${matched}${prop}`;
    }
  }
  return cloned;
}

export class CharacterAnimator {
  public readonly characterId: string;
  public readonly mixer: THREE.AnimationMixer;
  public readonly targetRoot: THREE.Object3D;
  private readonly targetBoneNames: string[];
  private readonly primarySkinnedMesh: THREE.SkinnedMesh | null;
  private readonly customBoneMap?: Record<string, string>;
  private readonly boundClips = new Map<string, THREE.AnimationClip>();
  private currentAction: THREE.AnimationAction | null = null;
  private currentKey: string | null = null;
  private currentPriority: AnimationPriority = ANIMATION_PRIORITY.IDLE;
  private currentLocked = false;
  private fallbackKey = 'idle';
  private activeOnFinished: (() => void) | null = null;

  constructor(
    characterId: string,
    targetRoot: THREE.Object3D,
    targetBoneNames: string[],
    primarySkinnedMesh: THREE.SkinnedMesh | null,
    customBoneMap?: Record<string, string>,
  ) {
    this.characterId = characterId;
    this.targetRoot = targetRoot;
    this.targetBoneNames = targetBoneNames;
    this.primarySkinnedMesh = primarySkinnedMesh;
    this.customBoneMap = customBoneMap;
    this.mixer = new THREE.AnimationMixer(targetRoot);

    this.mixer.addEventListener('finished', () => {
      this.currentLocked = false;
      const cb = this.activeOnFinished;
      this.activeOnFinished = null;
      if (cb) cb();

      if (this.currentKey !== this.fallbackKey && this.boundClips.has(this.fallbackKey)) {
        this.playClip(this.fallbackKey, this.boundClips.get(this.fallbackKey)!, {
          priority: ANIMATION_PRIORITY.IDLE,
          loop: true,
          fadeDuration: 0.22,
          force: true,
        });
      }
    });
  }

  public setFallbackKey(key: string): void {
    this.fallbackKey = key;
  }

  public bindClip(
    key: string,
    clip: THREE.AnimationClip,
    sourceRoot: THREE.Object3D | null = null,
  ): { clip: THREE.AnimationClip; report: SkeletonCompatibilityReport } {
    const report = AnimationLoader.checkSkeletonCompatibility(
      clip,
      this.targetBoneNames,
      this.customBoneMap,
    );

    let finalClip = clip;

    if (report.needsRetargeting) {
      if (this.primarySkinnedMesh && sourceRoot) {
        try {
          const namesMap: Record<string, string> = {};
          const sourceBones = extractClipBoneNames(clip);
          for (const tb of this.targetBoneNames) {
            if (this.customBoneMap && this.customBoneMap[tb]) {
              namesMap[tb] = this.customBoneMap[tb];
              continue;
            }
            const strippedTarget = stripBonePrefix(tb).toLowerCase();
            const match = sourceBones.find(
              (sb) => stripBonePrefix(sb).toLowerCase() === strippedTarget,
            );
            if (match) {
              namesMap[tb] = match;
            }
          }
          finalClip = SkeletonUtils.retargetClip(
            this.primarySkinnedMesh,
            sourceRoot,
            clip,
            { names: namesMap },
          );
        } catch (retargetErr) {
          console.warn(
            `[AnimationManager] SkeletonUtils.retargetClip fallback for "${key}" on "${this.characterId}":`,
            retargetErr,
          );
          finalClip = remapClipTrackBoneNames(clip, this.targetBoneNames, this.customBoneMap);
        }
      } else {
        finalClip = remapClipTrackBoneNames(clip, this.targetBoneNames, this.customBoneMap);
      }
    }

    finalClip.optimize();
    this.boundClips.set(key, finalClip);
    return { clip: finalClip, report };
  }

  public playClip(
    key: string,
    clip: THREE.AnimationClip,
    options: PlayAnimationOptions = {},
  ): THREE.AnimationAction | null {
    const priority = options.priority ?? ANIMATION_PRIORITY.IDLE;

    // Enforce animation priority while a locked non-looping move is running
    if (!options.force && this.currentLocked && priority < this.currentPriority) {
      return null;
    }

    if (this.currentKey === key && this.currentAction && this.currentAction.isRunning()) {
      return this.currentAction;
    }

    const nextAction = this.mixer.clipAction(clip);
    const loop = options.loop ?? true;
    const fadeDuration = options.fadeDuration ?? 0.2;

    nextAction.reset();
    nextAction.setEffectiveTimeScale(options.timeScale ?? 1);
    nextAction.setEffectiveWeight(1);
    nextAction.loop = loop ? THREE.LoopRepeat : THREE.LoopOnce;
    nextAction.repetitions = loop ? Infinity : 1;
    nextAction.clampWhenFinished = options.clampWhenFinished ?? !loop;

    if (this.currentAction && this.currentAction !== nextAction) {
      this.currentAction.enabled = true;
      nextAction.play();
      this.currentAction.crossFadeTo(nextAction, fadeDuration, true);
    } else {
      nextAction.fadeIn(fadeDuration).play();
    }

    this.currentAction = nextAction;
    this.currentKey = key;
    this.currentPriority = priority;
    this.currentLocked = !loop;
    this.activeOnFinished = options.onFinished ?? null;

    return nextAction;
  }

  public stopAll(): void {
    this.mixer.stopAllAction();
    this.currentAction = null;
    this.currentKey = null;
    this.currentLocked = false;
    this.activeOnFinished = null;
  }

  public update(dt: number): void {
    this.mixer.update(dt);
  }

  public dispose(): void {
    this.stopAll();
    this.mixer.uncacheRoot(this.targetRoot);
    this.boundClips.clear();
  }
}

export class AnimationLoader {
  private readonly fbxLoader = new FBXLoader();
  private readonly gltfLoader = new GLTFLoader();
  private readonly clipCache = new Map<string, CachedAnimationAsset>();
  private readonly inFlight = new Map<string, Promise<CachedAnimationAsset | null>>();
  private readonly animators = new Map<string, CharacterAnimator>();
  private readonly tracker: AssetTracker;

  constructor(tracker: AssetTracker) {
    this.tracker = tracker;
  }

  public static checkSkeletonCompatibility(
    clip: THREE.AnimationClip,
    targetBoneNames: string[],
    customBoneMap?: Record<string, string>,
  ): SkeletonCompatibilityReport {
    const clipBones = extractClipBoneNames(clip);
    const targetExact = new Set(targetBoneNames);
    const targetNormalized = new Set(
      targetBoneNames.map((b) => stripBonePrefix(b).toLowerCase()),
    );

    const matchedBones: string[] = [];
    const missingTargetBones: string[] = [];
    let directMatches = 0;
    let normalizedMatches = 0;

    for (const cb of clipBones) {
      const mapped = customBoneMap?.[cb] ?? cb;
      if (targetExact.has(mapped)) {
        directMatches++;
        normalizedMatches++;
        matchedBones.push(mapped);
      } else if (targetNormalized.has(stripBonePrefix(mapped).toLowerCase())) {
        normalizedMatches++;
        matchedBones.push(mapped);
      } else {
        missingTargetBones.push(cb);
      }
    }

    const denom = Math.max(1, clipBones.length);
    const directMatchRatio = directMatches / denom;
    const normalizedMatchRatio = normalizedMatches / denom;

    return {
      compatible: normalizedMatchRatio >= 0.35 || targetBoneNames.length === 0,
      directMatchRatio,
      normalizedMatchRatio,
      matchedBones,
      missingTargetBones,
      needsRetargeting: directMatchRatio < 0.85 && normalizedMatchRatio > 0,
    };
  }

  public getRegistry(): Record<string, AnimationConfigEntry> {
    return ASSET_CONFIG.animations;
  }

  public async loadAnimation(
    keyOrFilename: string,
    directoryOverride?: string,
  ): Promise<CachedAnimationAsset | null> {
    const config = ASSET_CONFIG.animations[keyOrFilename];
    const baseDir = directoryOverride ?? ASSET_CONFIG.directories.animations;
    const rawFile = config ? config.file : keyOrFilename;
    const resolvedPath = resolveRelativePath(baseDir, rawFile);

    const cached = this.clipCache.get(resolvedPath);
    if (cached) return cached;

    const pending = this.inFlight.get(resolvedPath);
    if (pending) return pending;

    const lower = resolvedPath.toLowerCase();
    const isGlbOrGltf = lower.endsWith('.glb') || lower.endsWith('.gltf');
    const isFbx = lower.endsWith('.fbx');

    if (!isGlbOrGltf && !isFbx) {
      this.tracker.recordMissing(
        'animation',
        keyOrFilename,
        resolvedPath,
        'Unsupported animation extension (expected .fbx, .glb, or .gltf)',
      );
      return null;
    }

    const promise = new Promise<CachedAnimationAsset | null>((resolve) => {
      if (isGlbOrGltf) {
        this.gltfLoader.load(
          resolvedPath,
          (gltf) => {
            const clips = gltf.animations ?? [];
            if (clips.length === 0) {
              this.tracker.recordMissing(
                'animation',
                keyOrFilename,
                resolvedPath,
                'GLB/GLTF file contains zero animation clips',
              );
            } else {
              this.tracker.recordLoaded('animation', keyOrFilename, resolvedPath);
            }
            const asset: CachedAnimationAsset = {
              key: keyOrFilename,
              resolvedPath,
              clips,
              sourceRoot: gltf.scene ?? null,
              sourceSkeleton: this.findFirstSkeleton(gltf.scene),
            };
            this.clipCache.set(resolvedPath, asset);
            this.inFlight.delete(resolvedPath);
            resolve(asset);
          },
          undefined,
          (err) => {
            this.inFlight.delete(resolvedPath);
            this.tracker.recordMissing(
              'animation',
              keyOrFilename,
              resolvedPath,
              extractErrorMessage(err),
            );
            resolve(null);
          },
        );
      } else {
        this.fbxLoader.load(
          resolvedPath,
          (fbx) => {
            const clips = fbx.animations ?? [];
            if (clips.length === 0) {
              this.tracker.recordMissing(
                'animation',
                keyOrFilename,
                resolvedPath,
                'FBX file contains zero animation clips',
              );
            } else {
              this.tracker.recordLoaded('animation', keyOrFilename, resolvedPath);
            }
            const asset: CachedAnimationAsset = {
              key: keyOrFilename,
              resolvedPath,
              clips,
              sourceRoot: fbx,
              sourceSkeleton: this.findFirstSkeleton(fbx),
            };
            this.clipCache.set(resolvedPath, asset);
            this.inFlight.delete(resolvedPath);
            resolve(asset);
          },
          undefined,
          (err) => {
            this.inFlight.delete(resolvedPath);
            this.tracker.recordMissing(
              'animation',
              keyOrFilename,
              resolvedPath,
              extractErrorMessage(err),
            );
            resolve(null);
          },
        );
      }
    });

    this.inFlight.set(resolvedPath, promise);
    return promise;
  }

  public createAnimator(character: CharacterInstance): CharacterAnimator {
    const existing = this.animators.get(character.id);
    if (existing) return existing;

    const animator = new CharacterAnimator(
      character.id,
      character.root,
      character.boneNames,
      character.primarySkinnedMesh,
      character.config.boneMap,
    );

    // Pre-bind any embedded clips included directly inside the character model
    for (const clip of character.embeddedClips) {
      animator.bindClip(clip.name || 'embedded', clip, character.root);
    }

    this.animators.set(character.id, animator);
    return animator;
  }

  public async playCharacterAnimation(
    characterId: string,
    animationKey: string,
    overrideOptions: PlayAnimationOptions = {},
  ): Promise<THREE.AnimationAction | null> {
    const animator = this.animators.get(characterId);
    if (!animator) {
      console.warn(`[AnimationManager] No animator registered for character "${characterId}".`);
      return null;
    }

    const config = ASSET_CONFIG.animations[animationKey];
    const loaded = await this.loadAnimation(animationKey);
    if (!loaded || loaded.clips.length === 0) {
      return null;
    }

    const clip = loaded.clips[0];
    const { clip: boundClip, report } = animator.bindClip(
      animationKey,
      clip,
      loaded.sourceRoot,
    );

    if (!report.compatible) {
      console.warn(
        `[AnimationManager] Low skeleton compatibility (${Math.round(report.normalizedMatchRatio * 100)}%) for animation "${animationKey}" on character "${characterId}".`,
      );
    }

    return animator.playClip(animationKey, boundClip, {
      priority: overrideOptions.priority ?? config?.priority ?? ANIMATION_PRIORITY.IDLE,
      loop: overrideOptions.loop ?? config?.loop ?? true,
      fadeDuration: overrideOptions.fadeDuration ?? config?.fadeDuration ?? 0.22,
      timeScale: overrideOptions.timeScale ?? config?.timeScale ?? 1,
      clampWhenFinished: overrideOptions.clampWhenFinished ?? config?.clampWhenFinished,
      force: overrideOptions.force,
      onFinished: overrideOptions.onFinished,
    });
  }

  public removeAnimator(characterId: string): void {
    const animator = this.animators.get(characterId);
    if (animator) {
      animator.dispose();
      this.animators.delete(characterId);
    }
  }

  public update(dt: number): void {
    for (const animator of this.animators.values()) {
      animator.update(dt);
    }
  }

  public getCachedCount(): number {
    return this.clipCache.size;
  }

  private findFirstSkeleton(root: THREE.Object3D | null): THREE.Skeleton | null {
    if (!root) return null;
    let found: THREE.Skeleton | null = null;
    root.traverse((obj) => {
      if (!found && (obj as THREE.SkinnedMesh).isSkinnedMesh) {
        found = (obj as THREE.SkinnedMesh).skeleton ?? null;
      }
    });
    return found;
  }

  public dispose(): void {
    for (const animator of this.animators.values()) {
      animator.dispose();
    }
    this.animators.clear();
    this.clipCache.clear();
    this.inFlight.clear();
  }
}
