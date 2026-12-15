import { THREE } from '../engine';

export type RealisticMaterialPreset =
  | 'concreteWeathered'
  | 'asphaltAggregate'
  | 'sidewalkPaver'
  | 'woodOak'
  | 'woodWalnut'
  | 'brushedSteel'
  | 'darkPowderMetal'
  | 'tintedGlass'
  | 'wovenFabric'
  | 'creasedLeather'
  | 'hospitalVinyl'
  | 'ceramicTile'
  | 'rubberGymMat'
  | 'brickFacade'
  | 'carpetPlush'
  | 'treeBark'
  | 'paintedPlaster';

interface GeneratedTextureTriple {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
}

const SHARED_TEXTURE_CACHE = new Map<RealisticMaterialPreset, GeneratedTextureTriple>();

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function buildNormalAndAOTextures(
  heightData: Float32Array,
  roughData: Float32Array,
  size: number,
  strength = 2.4,
): { normalMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; aoMap: THREE.CanvasTexture } {
  const [nCanvas, nCtx] = makeCanvas(size);
  const [rCanvas, rCtx] = makeCanvas(size);
  const [aCanvas, aCtx] = makeCanvas(size);

  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const aImg = aCtx.createImageData(size, size);

  const at = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return heightData[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = invLen;

      const p = idx * 4;
      nImg.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;

      const rv = Math.round(THREE.MathUtils.clamp(roughData[idx], 0.15, 0.98) * 255);
      rImg.data[p] = rv;
      rImg.data[p + 1] = rv;
      rImg.data[p + 2] = rv;
      rImg.data[p + 3] = 255;

      const ao = Math.round(THREE.MathUtils.clamp(0.42 + heightData[idx] * 0.58, 0.35, 1) * 255);
      aImg.data[p] = ao;
      aImg.data[p + 1] = ao;
      aImg.data[p + 2] = ao;
      aImg.data[p + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  aCtx.putImageData(aImg, 0, 0);

  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;

  const aoMap = new THREE.CanvasTexture(aCanvas);
  aoMap.colorSpace = THREE.NoColorSpace;

  return { normalMap, roughnessMap, aoMap };
}

function generateTextureTriple(preset: RealisticMaterialPreset): GeneratedTextureTriple {
  const cached = SHARED_TEXTURE_CACHE.get(preset);
  if (cached) return cached;

  const size = 256;
  const [cCanvas, ctx] = makeCanvas(size);
  const cImg = ctx.createImageData(size, size);
  const heightData = new Float32Array(size * size);
  const roughData = new Float32Array(size * size);
  const rand = seededRand(preset.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 17));

  // Base multi-octave pixel synthesis
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const n1 = Math.sin(x * 0.09 + y * 0.07) * 0.5 + 0.5;
      const n2 = Math.cos(x * 0.23 - y * 0.19) * 0.5 + 0.5;
      const grain = rand();

      let r = 128;
      let g = 128;
      let b = 128;
      let h = 0.5;
      let rough = 0.7;

      if (preset === 'concreteWeathered') {
        const blotch = n1 * 0.45 + n2 * 0.35 + grain * 0.2;
        const seam = x % 128 < 2 || y % 128 < 2 ? -0.35 : 0;
        const base = 98 + blotch * 36 + seam * 45;
        r = base;
        g = base + 2;
        b = base + 5;
        h = THREE.MathUtils.clamp(0.55 + (blotch - 0.5) * 0.3 + seam, 0, 1);
        rough = THREE.MathUtils.clamp(0.78 + (1 - blotch) * 0.16, 0.55, 0.96);
      } else if (preset === 'asphaltAggregate') {
        const fleck = grain > 0.91 ? 38 : grain < 0.08 ? -14 : 0;
        const base = 32 + n1 * 9 + grain * 14 + fleck;
        r = base;
        g = base + 1;
        b = base + 4;
        h = THREE.MathUtils.clamp(0.45 + grain * 0.42 + (fleck > 0 ? 0.18 : 0), 0, 1);
        rough = THREE.MathUtils.clamp(0.84 + (1 - grain) * 0.11, 0.7, 0.96);
      } else if (preset === 'sidewalkPaver') {
        const tileX = x % 64;
        const tileY = y % 64;
        const groove = tileX < 2 || tileY < 2;
        const alt = ((Math.floor(x / 64) + Math.floor(y / 64)) % 2) * 8;
        const base = groove ? 68 : 138 + alt + (n1 * 12 + grain * 10);
        r = base + 3;
        g = base + 2;
        b = base - 2;
        h = groove ? 0.15 : 0.7 + grain * 0.15;
        rough = groove ? 0.94 : 0.8 + grain * 0.1;
      } else if (preset === 'woodOak' || preset === 'woodWalnut') {
        const plank = Math.floor(y / 32);
        const seam = y % 32 < 2;
        const fiber = Math.sin(y * 0.85 + Math.sin(x * 0.04 + plank) * 4.5) * 0.5 + 0.5;
        const baseR = preset === 'woodWalnut' ? 68 : 144;
        const baseG = preset === 'woodWalnut' ? 42 : 98;
        const baseB = preset === 'woodWalnut' ? 26 : 58;
        const mod = (fiber - 0.5) * 28 + (plank % 3) * 6 + grain * 6;
        r = seam ? baseR * 0.45 : baseR + mod;
        g = seam ? baseG * 0.45 : baseG + mod * 0.75;
        b = seam ? baseB * 0.45 : baseB + mod * 0.5;
        h = seam ? 0.18 : 0.56 + fiber * 0.25;
        rough = seam ? 0.85 : 0.44 + (1 - fiber) * 0.18;
      } else if (preset === 'brushedSteel' || preset === 'darkPowderMetal') {
        const streak = Math.sin(y * 0.9 + grain * 0.4) * 0.5 + 0.5;
        const base = preset === 'brushedSteel' ? 162 + streak * 24 : 38 + streak * 10 + grain * 5;
        r = base;
        g = base + (preset === 'brushedSteel' ? 4 : 3);
        b = base + (preset === 'brushedSteel' ? 9 : 6);
        h = 0.5 + streak * 0.16;
        rough = preset === 'brushedSteel' ? 0.28 + (1 - streak) * 0.12 : 0.48 + grain * 0.1;
      } else if (preset === 'wovenFabric' || preset === 'carpetPlush') {
        const weave = ((x % 4 < 2 ? 1 : 0) ^ (y % 4 < 2 ? 1 : 0)) ? 1 : -1;
        const base = preset === 'carpetPlush' ? 54 : 84;
        const v = base + weave * 10 + n1 * 8 + grain * 10;
        r = v - 4;
        g = v;
        b = v + 8;
        h = 0.5 + weave * 0.2 + grain * 0.12;
        rough = 0.88 + grain * 0.08;
      } else if (preset === 'creasedLeather') {
        const cell = Math.abs(Math.sin(x * 0.16 + n1 * 2.2) * Math.cos(y * 0.16 + n2 * 2.2));
        const base = 36 + cell * 22 + grain * 5;
        r = base + 8;
        g = base + 3;
        b = base;
        h = 0.42 + cell * 0.35;
        rough = 0.42 + (1 - cell) * 0.22;
      } else if (preset === 'hospitalVinyl' || preset === 'ceramicTile') {
        const tile = preset === 'ceramicTile';
        const gx = x % 64;
        const gy = y % 64;
        const grout = tile && (gx < 2 || gy < 2);
        const speck = grain > 0.85 ? 12 : 0;
        const base = grout ? 140 : (tile ? 216 : 204) + n1 * 6 + speck;
        r = base - 8;
        g = base;
        b = base + 5;
        h = grout ? 0.2 : 0.72 + grain * 0.04;
        rough = grout ? 0.88 : tile ? 0.28 : 0.36;
      } else if (preset === 'rubberGymMat') {
        const fleck = grain > 0.93 ? 46 : 0;
        const base = 24 + grain * 9 + fleck;
        r = base;
        g = base + (fleck > 0 ? 18 : 2);
        b = base + (fleck > 0 ? 8 : 4);
        h = 0.45 + grain * 0.3;
        rough = 0.78 + grain * 0.14;
      } else if (preset === 'brickFacade') {
        const row = Math.floor(y / 24);
        const offset = (row % 2) * 32;
        const bx = (x + offset) % 64;
        const by = y % 24;
        const mortar = bx < 3 || by < 3;
        if (mortar) {
          r = 162 + grain * 10;
          g = 158 + grain * 10;
          b = 148 + grain * 10;
          h = 0.2;
          rough = 0.92;
        } else {
          const brickTone = ((row * 7 + Math.floor((x + offset) / 64) * 13) % 5) * 9;
          r = 112 + brickTone + grain * 14;
          g = 56 + brickTone * 0.4 + grain * 8;
          b = 46 + brickTone * 0.3 + grain * 6;
          h = 0.68 + grain * 0.22;
          rough = 0.84 + grain * 0.1;
        }
      } else if (preset === 'treeBark') {
        const furrow = Math.sin(x * 0.38 + Math.sin(y * 0.08) * 3.2) * 0.5 + 0.5;
        const base = 48 + furrow * 34 + grain * 14;
        r = base + 14;
        g = base + 4;
        b = base - 8;
        h = 0.2 + furrow * 0.65;
        rough = 0.9 + (1 - furrow) * 0.06;
      } else {
        // paintedPlaster / tintedGlass fallback
        const base = 214 + n1 * 8 + grain * 6;
        r = base;
        g = base + 2;
        b = base + 4;
        h = 0.52 + grain * 0.1;
        rough = 0.74;
      }

      const p = idx * 4;
      cImg.data[p] = THREE.MathUtils.clamp(Math.round(r), 0, 255);
      cImg.data[p + 1] = THREE.MathUtils.clamp(Math.round(g), 0, 255);
      cImg.data[p + 2] = THREE.MathUtils.clamp(Math.round(b), 0, 255);
      cImg.data[p + 3] = 255;
      heightData[idx] = h;
      roughData[idx] = rough;
    }
  }

  ctx.putImageData(cImg, 0, 0);
  const map = new THREE.CanvasTexture(cCanvas);
  map.colorSpace = THREE.SRGBColorSpace;

  const { normalMap, roughnessMap, aoMap } = buildNormalAndAOTextures(
    heightData,
    roughData,
    size,
    preset === 'treeBark' || preset === 'brickFacade' ? 3.2 : 1.9,
  );

  for (const t of [map, normalMap, roughnessMap, aoMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
  }

  const triple: GeneratedTextureTriple = { map, normalMap, roughnessMap, aoMap };
  SHARED_TEXTURE_CACHE.set(preset, triple);
  return triple;
}

export function applyUV2ForAO(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv');
  if (uv && !geo.getAttribute('uv2')) {
    geo.setAttribute('uv2', uv);
  }
  return geo;
}

export class RealisticMaterialLibrary {
  private readonly createdMaterials: THREE.Material[] = [];
  private readonly clonedTextures: THREE.Texture[] = [];

  public get(
    preset: RealisticMaterialPreset,
    options?: {
      colorTint?: number;
      repeat?: [number, number];
      metalness?: number;
      roughness?: number;
      opacity?: number;
      aoIntensity?: number;
    },
  ): THREE.Material {
    if (preset === 'tintedGlass') {
      const glass = new THREE.MeshPhysicalMaterial({
        color: options?.colorTint ?? 0x93c5fd,
        metalness: 0.08,
        roughness: 0.1,
        transparent: true,
        opacity: options?.opacity ?? 0.36,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      this.createdMaterials.push(glass);
      return glass;
    }

    const base = generateTextureTriple(preset);
    const rx = options?.repeat?.[0] ?? 1;
    const ry = options?.repeat?.[1] ?? 1;

    const useTexture = (src: THREE.CanvasTexture): THREE.CanvasTexture => {
      if (rx === 1 && ry === 1) return src;
      const cloned = src.clone();
      cloned.repeat.set(rx, ry);
      cloned.needsUpdate = true;
      this.clonedTextures.push(cloned);
      return cloned;
    };

    const isMetal = preset === 'brushedSteel' || preset === 'darkPowderMetal';
    const mat = new THREE.MeshStandardMaterial({
      color: options?.colorTint ?? 0xffffff,
      map: useTexture(base.map),
      normalMap: useTexture(base.normalMap),
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: useTexture(base.roughnessMap),
      aoMap: useTexture(base.aoMap),
      aoMapIntensity: options?.aoIntensity ?? 0.72,
      roughness: options?.roughness ?? (isMetal ? 0.38 : 0.85),
      metalness: options?.metalness ?? (preset === 'brushedSteel' ? 0.86 : preset === 'darkPowderMetal' ? 0.45 : 0.04),
    });

    this.createdMaterials.push(mat);
    return mat;
  }

  public dispose(): void {
    for (const m of this.createdMaterials) m.dispose();
    for (const t of this.clonedTextures) t.dispose();
    this.createdMaterials.length = 0;
    this.clonedTextures.length = 0;
  }
}
