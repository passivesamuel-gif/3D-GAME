import { FBXLoader, GLTFLoader, SkeletonUtils, THREE } from '../engine';
import {
  ASSET_CONFIG,
  CharacterConfigEntry,
  resolveRelativePath,
} from './assetConfig';
import { AssetTracker, extractErrorMessage } from './AssetReport';

export interface LoadedCharacterTemplate {
  config: CharacterConfigEntry;
  resolvedPath: string;
  root: THREE.Object3D;
  embeddedClips: THREE.AnimationClip[];
  boneNames: string[];
  hasSkeleton: boolean;
}

export interface CharacterInstance {
  id: string;
  config: CharacterConfigEntry;
  root: THREE.Object3D;
  skinnedMeshes: THREE.SkinnedMesh[];
  primarySkinnedMesh: THREE.SkinnedMesh | null;
  skeleton: THREE.Skeleton | null;
  boneNames: string[];
  embeddedClips: THREE.AnimationClip[];
}

function collectSkeletonMetadata(root: THREE.Object3D): {
  skinnedMeshes: THREE.SkinnedMesh[];
  primarySkinnedMesh: THREE.SkinnedMesh | null;
  skeleton: THREE.Skeleton | null;
  boneNames: string[];
} {
  const skinnedMeshes: THREE.SkinnedMesh[] = [];
  const boneSet = new Set<string>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = obj as THREE.SkinnedMesh;
      skinnedMeshes.push(sm);
      if (sm.skeleton) {
        for (const bone of sm.skeleton.bones) {
          boneSet.add(bone.name);
        }
      }
    } else if ((obj as THREE.Bone).isBone) {
      boneSet.add(obj.name);
    }
  });

  const primarySkinnedMesh = skinnedMeshes[0] ?? null;
  const skeleton = primarySkinnedMesh?.skeleton ?? null;

  return {
    skinnedMeshes,
    primarySkinnedMesh,
    skeleton,
    boneNames: Array.from(boneSet),
  };
}

export class CharacterLoader {
  private readonly fbxLoader = new FBXLoader();
  private readonly gltfLoader = new GLTFLoader();
  private readonly templateCache = new Map<string, LoadedCharacterTemplate>();
  private readonly inFlight = new Map<string, Promise<LoadedCharacterTemplate | null>>();
  private readonly tracker: AssetTracker;

  constructor(tracker: AssetTracker) {
    this.tracker = tracker;
  }

  public getRegistry(): CharacterConfigEntry[] {
    return ASSET_CONFIG.characters;
  }

  public getCharacterConfig(idOrModel: string): CharacterConfigEntry {
    const found = ASSET_CONFIG.characters.find(
      (c) => c.id === idOrModel || c.model === idOrModel,
    );
    if (found) return found;

    return {
      id: idOrModel,
      name: idOrModel,
      model: resolveRelativePath(ASSET_CONFIG.directories.characters, idOrModel),
      logo: '',
      animations: ASSET_CONFIG.directories.animations,
    };
  }

  public async loadTemplate(idOrModel: string): Promise<LoadedCharacterTemplate | null> {
    const config = this.getCharacterConfig(idOrModel);
    const resolvedPath = resolveRelativePath(
      ASSET_CONFIG.directories.characters,
      config.model,
    );

    const cached = this.templateCache.get(resolvedPath);
    if (cached) return cached;

    const pending = this.inFlight.get(resolvedPath);
    if (pending) return pending;

    const lower = resolvedPath.toLowerCase();
    const isGlbOrGltf = lower.endsWith('.glb') || lower.endsWith('.gltf');
    const isFbx = lower.endsWith('.fbx');

    if (!isGlbOrGltf && !isFbx) {
      this.tracker.recordMissing(
        'character',
        config.id,
        resolvedPath,
        'Unsupported character model extension (expected .fbx, .glb, or .gltf)',
      );
      return null;
    }

    const promise = new Promise<LoadedCharacterTemplate | null>((resolve) => {
      if (isGlbOrGltf) {
        this.gltfLoader.load(
          resolvedPath,
          (gltf) => {
            const root = gltf.scene;
            this.applyCharacterTransform(root, config);
            const meta = collectSkeletonMetadata(root);
            const template: LoadedCharacterTemplate = {
              config,
              resolvedPath,
              root,
              embeddedClips: gltf.animations ?? [],
              boneNames: meta.boneNames,
              hasSkeleton: meta.skeleton !== null || meta.boneNames.length > 0,
            };
            this.templateCache.set(resolvedPath, template);
            this.inFlight.delete(resolvedPath);
            this.tracker.recordLoaded('character', config.id, resolvedPath);
            resolve(template);
          },
          undefined,
          (err) => {
            this.inFlight.delete(resolvedPath);
            this.tracker.recordMissing(
              'character',
              config.id,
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
            this.applyCharacterTransform(fbx, config);
            const meta = collectSkeletonMetadata(fbx);
            const template: LoadedCharacterTemplate = {
              config,
              resolvedPath,
              root: fbx,
              embeddedClips: fbx.animations ?? [],
              boneNames: meta.boneNames,
              hasSkeleton: meta.skeleton !== null || meta.boneNames.length > 0,
            };
            this.templateCache.set(resolvedPath, template);
            this.inFlight.delete(resolvedPath);
            this.tracker.recordLoaded('character', config.id, resolvedPath);
            resolve(template);
          },
          undefined,
          (err) => {
            this.inFlight.delete(resolvedPath);
            this.tracker.recordMissing(
              'character',
              config.id,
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

  public async instantiateCharacter(
    idOrModel: string,
    instanceId?: string,
  ): Promise<CharacterInstance | null> {
    const template = await this.loadTemplate(idOrModel);
    if (!template) {
      // Never silently substitute a primitive or different model
      return null;
    }

    const clonedRoot = SkeletonUtils.clone(template.root);
    const meta = collectSkeletonMetadata(clonedRoot);

    return {
      id: instanceId ?? `${template.config.id}_${Date.now()}`,
      config: template.config,
      root: clonedRoot,
      skinnedMeshes: meta.skinnedMeshes,
      primarySkinnedMesh: meta.primarySkinnedMesh,
      skeleton: meta.skeleton,
      boneNames: meta.boneNames,
      embeddedClips: template.embeddedClips,
    };
  }

  private applyCharacterTransform(root: THREE.Object3D, config: CharacterConfigEntry): void {
    if (typeof config.scale === 'number' && config.scale > 0) {
      root.scale.setScalar(config.scale);
    }
    if (typeof config.rotationOffsetY === 'number') {
      root.rotation.y += config.rotationOffsetY;
    }
    root.updateMatrixWorld(true);
  }

  public getCachedCount(): number {
    return this.templateCache.size;
  }

  public dispose(): void {
    for (const tpl of this.templateCache.values()) {
      tpl.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
    }
    this.templateCache.clear();
    this.inFlight.clear();
  }
}
