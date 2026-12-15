import { THREE } from '../engine';
import { ASSET_CONFIG, resolveRelativePath } from './assetConfig';
import { AssetTracker, extractErrorMessage } from './AssetReport';

export interface LoadTextureOptions {
  srgb?: boolean;
  repeatX?: number;
  repeatY?: number;
  anisotropy?: number;
}

export class LocalTextureLoader {
  private readonly loader = new THREE.TextureLoader();
  private readonly textureCache = new Map<string, THREE.Texture>();
  private readonly inFlight = new Map<string, Promise<THREE.Texture | null>>();
  private readonly logoCache = new Map<string, HTMLImageElement>();
  private readonly tracker: AssetTracker;
  private maxAnisotropy = 4;

  constructor(tracker: AssetTracker) {
    this.tracker = tracker;
  }

  public setMaxAnisotropy(value: number): void {
    this.maxAnisotropy = Math.min(Math.max(1, value), 8);
  }

  public async loadTexture(
    keyOrPath: string,
    options: LoadTextureOptions = {},
  ): Promise<THREE.Texture | null> {
    const configEntry = ASSET_CONFIG.textures[keyOrPath];
    const resolvedPath = configEntry
      ? resolveRelativePath(ASSET_CONFIG.directories.textures, configEntry.file)
      : resolveRelativePath(ASSET_CONFIG.directories.textures, keyOrPath);

    const cached = this.textureCache.get(resolvedPath);
    if (cached) return cached;

    const pending = this.inFlight.get(resolvedPath);
    if (pending) return pending;

    const srgb = options.srgb ?? configEntry?.srgb ?? true;
    const repeatX = options.repeatX ?? configEntry?.repeatX ?? 1;
    const repeatY = options.repeatY ?? configEntry?.repeatY ?? 1;

    const promise = new Promise<THREE.Texture | null>((resolve) => {
      this.loader.load(
        resolvedPath,
        (texture) => {
          texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          texture.anisotropy = options.anisotropy ?? this.maxAnisotropy;
          if (repeatX !== 1 || repeatY !== 1) {
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(repeatX, repeatY);
          }
          texture.needsUpdate = true;
          this.textureCache.set(resolvedPath, texture);
          this.inFlight.delete(resolvedPath);
          this.tracker.recordLoaded('texture', keyOrPath, resolvedPath);
          resolve(texture);
        },
        undefined,
        (err) => {
          this.inFlight.delete(resolvedPath);
          this.tracker.recordMissing('texture', keyOrPath, resolvedPath, extractErrorMessage(err));
          resolve(null);
        },
      );
    });

    this.inFlight.set(resolvedPath, promise);
    return promise;
  }

  public async loadLogoTexture(keyOrPath: string): Promise<THREE.Texture | null> {
    const mapped = ASSET_CONFIG.logos[keyOrPath] ?? keyOrPath;
    const resolvedPath = resolveRelativePath(ASSET_CONFIG.directories.logos, mapped);

    const cached = this.textureCache.get(resolvedPath);
    if (cached) return cached;

    return new Promise<THREE.Texture | null>((resolve) => {
      this.loader.load(
        resolvedPath,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = this.maxAnisotropy;
          texture.needsUpdate = true;
          this.textureCache.set(resolvedPath, texture);
          this.tracker.recordLoaded('logo', keyOrPath, resolvedPath);
          resolve(texture);
        },
        undefined,
        (err) => {
          this.tracker.recordMissing('logo', keyOrPath, resolvedPath, extractErrorMessage(err));
          resolve(null);
        },
      );
    });
  }

  public async loadLogoImage(keyOrPath: string): Promise<HTMLImageElement | null> {
    const mapped = ASSET_CONFIG.logos[keyOrPath] ?? keyOrPath;
    const resolvedPath = resolveRelativePath(ASSET_CONFIG.directories.logos, mapped);

    const cached = this.logoCache.get(resolvedPath);
    if (cached) return cached;

    return new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.logoCache.set(resolvedPath, img);
        this.tracker.recordLoaded('logo', keyOrPath, resolvedPath);
        resolve(img);
      };
      img.onerror = () => {
        this.tracker.recordMissing('logo', keyOrPath, resolvedPath, 'Image file failed to load');
        resolve(null);
      };
      img.src = resolvedPath;
    });
  }

  public getCachedCount(): number {
    return this.textureCache.size + this.logoCache.size;
  }

  public dispose(): void {
    for (const tex of this.textureCache.values()) {
      tex.dispose();
    }
    this.textureCache.clear();
    this.logoCache.clear();
    this.inFlight.clear();
  }
}
