export type AssetCategory =
  | 'character'
  | 'animation'
  | 'audio'
  | 'texture'
  | 'logo'
  | 'vehicle'
  | 'environment'
  | 'prop'
  | 'cinematic';

export interface MissingAssetRecord {
  category: AssetCategory;
  key: string;
  filename: string;
  path: string;
  reason: string;
  timestamp: number;
}

export interface LoadedAssetRecord {
  category: AssetCategory;
  key: string;
  path: string;
  timestamp: number;
}

export class AssetTracker {
  private readonly loaded = new Map<string, LoadedAssetRecord>();
  private readonly missing = new Map<string, MissingAssetRecord>();
  private readonly listeners = new Set<() => void>();

  public recordLoaded(category: AssetCategory, key: string, path: string): void {
    const id = `${category}:${path}`;
    this.missing.delete(id);
    this.loaded.set(id, {
      category,
      key,
      path,
      timestamp: Date.now(),
    });
    this.emit();
  }

  public recordMissing(
    category: AssetCategory,
    key: string,
    path: string,
    reason: string,
  ): MissingAssetRecord {
    const filename = path.split('/').pop() || path;
    const id = `${category}:${path}`;
    const entry: MissingAssetRecord = {
      category,
      key,
      filename,
      path,
      reason,
      timestamp: Date.now(),
    };

    if (!this.missing.has(id)) {
      console.warn(
        `[AssetManager] Missing ${category} file "${filename}" (expected at "${path}"). ${reason} — continuing without substitution.`,
      );
    }
    this.missing.set(id, entry);
    this.emit();
    return entry;
  }

  public getLoaded(): LoadedAssetRecord[] {
    return Array.from(this.loaded.values());
  }

  public getMissing(): MissingAssetRecord[] {
    return Array.from(this.missing.values());
  }

  public subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(): void {
    for (const cb of this.listeners) {
      cb();
    }
  }
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'type' in err) {
    return `Load event error (${String((err as { type: unknown }).type)})`;
  }
  return 'File not found or unreadable';
}
