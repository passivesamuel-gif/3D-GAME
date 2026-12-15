import { FBXLoader, GLTFLoader, SkeletonUtils, THREE } from '../engine';
import { ASSET_CONFIG, LocalModelAssetEntry } from './assetConfig';
import { AssetCategory, AssetTracker, extractErrorMessage } from './AssetReport';

export class LocalModelLoader {
  private readonly fbxLoader = new FBXLoader();
  private readonly gltfLoader = new GLTFLoader();
  private readonly templateCache = new Map<string, THREE.Object3D>();
  private readonly inFlight = new Map<string, Promise<THREE.Object3D | null>>();
  private readonly tracker: AssetTracker;

  constructor(tracker: AssetTracker) {
    this.tracker = tracker;
  }

  public async loadVehicleModel(vehicleId: string): Promise<THREE.Object3D | null> {
    const entry = ASSET_CONFIG.vehicles[vehicleId];
    if (!entry) return null;
    return this.loadAndInstantiate(entry, 'vehicle');
  }

  /**
   * Loads any locally stored vehicle GLB/GLTF/FBX by direct relative file path
   * (e.g. ./assets/vehicles/ferrari/custom.glb). Returns null if file is not present.
   */
  public async loadVehicleModelByPath(
    id: string,
    label: string,
    filePath: string,
    scale = 1,
    rotationOffsetY = 0,
  ): Promise<THREE.Object3D | null> {
    if (!filePath || !filePath.trim()) return null;
    return this.loadAndInstantiate(
      {
        id,
        label,
        file: filePath.trim(),
        scale,
        rotationOffsetY,
      },
      'vehicle',
    );
  }

  public async loadEnvironmentModel(envId: string): Promise<THREE.Object3D | null> {
    const entry = ASSET_CONFIG.environments[envId];
    if (!entry) return null;
    return this.loadAndInstantiate(entry, 'environment');
  }

  public async loadPropModel(propId: string): Promise<THREE.Object3D | null> {
    const entry = ASSET_CONFIG.props[propId];
    if (!entry) return null;
    return this.loadAndInstantiate(entry, 'prop');
  }

  private async loadAndInstantiate(
    entry: LocalModelAssetEntry,
    category: AssetCategory,
  ): Promise<THREE.Object3D | null> {
    const cacheKey = `${category}:${entry.file}`;
    const existing = this.templateCache.get(cacheKey);
    if (existing) {
      return SkeletonUtils.clone(existing);
    }

    const pending = this.inFlight.get(cacheKey);
    if (pending) {
      const tpl = await pending;
      return tpl ? SkeletonUtils.clone(tpl) : null;
    }

    const promise = this.fetchTemplate(entry, category, cacheKey);
    this.inFlight.set(cacheKey, promise);
    const loaded = await promise;
    this.inFlight.delete(cacheKey);
    return loaded ? SkeletonUtils.clone(loaded) : null;
  }

  private async fetchTemplate(
    entry: LocalModelAssetEntry,
    category: AssetCategory,
    cacheKey: string,
  ): Promise<THREE.Object3D | null> {
    const lower = entry.file.toLowerCase();
    try {
      let root: THREE.Object3D;
      if (lower.endsWith('.fbx')) {
        root = await this.fbxLoader.loadAsync(entry.file);
      } else {
        const gltf = await this.gltfLoader.loadAsync(entry.file);
        root = gltf.scene;
      }

      if (entry.scale && entry.scale !== 1) {
        root.scale.setScalar(entry.scale);
      }
      if (entry.rotationOffsetY) {
        root.rotation.y += entry.rotationOffsetY;
      }

      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      this.templateCache.set(cacheKey, root);
      this.tracker.recordLoaded(category, entry.id, entry.file);
      return root;
    } catch (err) {
      this.tracker.recordMissing(
        category,
        entry.id,
        entry.file,
        extractErrorMessage(err),
      );
      return null;
    }
  }

  public getCachedCountByPrefix(prefix: string): number {
    let count = 0;
    for (const k of this.templateCache.keys()) {
      if (k.startsWith(prefix)) count += 1;
    }
    return count;
  }

  public dispose(): void {
    this.templateCache.clear();
    this.inFlight.clear();
  }
}
