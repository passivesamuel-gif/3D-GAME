import { THREE } from '../engine';
import { RealisticMaterialLibrary, applyUV2ForAO } from './RealisticMaterials';

let sharedFoliageTex: THREE.CanvasTexture | null = null;
let sharedPalmFrondTex: THREE.CanvasTexture | null = null;

function getFoliageAlphaTexture(): THREE.CanvasTexture {
  if (sharedFoliageTex) return sharedFoliageTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Draw irregular multi-leaf botanical cluster silhouette
  const leaves = [
    [64, 64, 24, 34, 0, '#1f4d2e'],
    [40, 56, 20, 26, -0.5, '#276138'],
    [88, 56, 20, 26, 0.5, '#2d6d3f'],
    [52, 36, 18, 22, -0.25, '#337a47'],
    [76, 36, 18, 22, 0.25, '#2b6b3e'],
    [46, 84, 18, 22, 0.4, '#1a4227'],
    [82, 84, 18, 22, -0.4, '#225431'],
    [64, 26, 15, 18, 0, '#3a864f'],
  ] as const;

  for (const [cx, cy, rx, ry, rot, col] of leaves) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  sharedFoliageTex = new THREE.CanvasTexture(canvas);
  sharedFoliageTex.colorSpace = THREE.SRGBColorSpace;
  return sharedFoliageTex;
}

function getPalmFrondTexture(): THREE.CanvasTexture {
  if (sharedPalmFrondTex) return sharedPalmFrondTex;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Central stem + feathered leaflets
  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 122);
  ctx.lineTo(64, 10);
  ctx.stroke();

  for (let y = 18; y <= 112; y += 7) {
    const spread = Math.sin(((y - 14) / 100) * Math.PI) * 52;
    ctx.fillStyle = y % 14 === 0 ? '#2d6a36' : '#3b7f42';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(64, y);
      ctx.quadraticCurveTo(64 + dir * spread * 0.6, y - 8, 64 + dir * spread, y - 2);
      ctx.quadraticCurveTo(64 + dir * spread * 0.5, y + 3, 64, y + 3);
      ctx.fill();
    }
  }

  sharedPalmFrondTex = new THREE.CanvasTexture(canvas);
  sharedPalmFrondTex.colorSpace = THREE.SRGBColorSpace;
  return sharedPalmFrondTex;
}

export interface VegetationContext {
  mats: RealisticMaterialLibrary;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

function makeFoliageMaterial(ctx: VegetationContext, tint = 0xffffff): THREE.MeshStandardMaterial {
  return ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: tint,
      map: getFoliageAlphaTexture(),
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
}

/**
 * Multi-part Mature Deciduous Tree (tapered trunk, root flare, forked branches, layered leaf cards).
 * Zero cone/sphere placeholder shapes.
 */
export function createMatureTree(
  ctx: VegetationContext,
  scale = 1,
  tint = 0xe6f4ea,
): THREE.Group {
  const g = new THREE.Group();
  const barkMat = ctx.mats.get('treeBark', { repeat: [1, 3] });
  const leafMat = makeFoliageMaterial(ctx, tint);

  // Lower flared trunk + upper trunk
  const lowerTrunk = new THREE.Mesh(
    applyUV2ForAO(ctx.trackGeo(new THREE.CylinderGeometry(0.18, 0.34, 1.8, 9))),
    barkMat,
  );
  lowerTrunk.position.y = 0.9;
  lowerTrunk.castShadow = true;
  g.add(lowerTrunk);

  const upperTrunk = new THREE.Mesh(
    applyUV2ForAO(ctx.trackGeo(new THREE.CylinderGeometry(0.11, 0.18, 1.7, 8))),
    barkMat,
  );
  upperTrunk.position.set(0.06, 2.55, 0.03);
  upperTrunk.rotation.z = -0.06;
  upperTrunk.castShadow = true;
  g.add(upperTrunk);

  // 4 Primary Forked Branches + Foliage Card Clusters
  const cardGeo = ctx.trackGeo(new THREE.PlaneGeometry(1.45, 1.45));
  const branchSpecs = [
    { angle: 0.2, tilt: 0.58, len: 1.5, y: 2.75 },
    { angle: 1.85, tilt: 0.52, len: 1.4, y: 2.9 },
    { angle: 3.4, tilt: 0.62, len: 1.55, y: 2.65 },
    { angle: 5.0, tilt: 0.5, len: 1.35, y: 3.05 },
  ];

  const branchGeo = applyUV2ForAO(ctx.trackGeo(new THREE.CylinderGeometry(0.05, 0.095, 1.45, 6)));
  for (const b of branchSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(0.05, b.y, 0.02);
    pivot.rotation.y = b.angle;

    const limb = new THREE.Mesh(branchGeo, barkMat);
    limb.rotation.z = -b.tilt;
    limb.position.set(Math.sin(b.tilt) * b.len * 0.45, Math.cos(b.tilt) * b.len * 0.45, 0);
    limb.castShadow = true;
    pivot.add(limb);

    // Crossed leaf cluster cards at limb tip
    const tipX = Math.sin(b.tilt) * b.len * 0.95;
    const tipY = Math.cos(b.tilt) * b.len * 0.95;
    for (let k = 0; k < 3; k++) {
      const card = new THREE.Mesh(cardGeo, leafMat);
      card.position.set(tipX + (k - 1) * 0.28, tipY + (k % 2) * 0.22, ((k % 3) - 1) * 0.25);
      card.rotation.set(0.35 + k * 0.2, k * 1.05, k * 0.25);
      card.castShadow = true;
      pivot.add(card);
    }
    g.add(pivot);
  }

  // Crown apex clusters
  for (let i = 0; i < 4; i++) {
    const crown = new THREE.Mesh(cardGeo, leafMat);
    crown.position.set((i % 2 === 0 ? 0.16 : -0.16), 3.85 + (i % 2) * 0.28, (i < 2 ? 0.15 : -0.15));
    crown.rotation.set(0.25, i * 0.82, 0.15);
    crown.castShadow = true;
    g.add(crown);
  }

  g.scale.setScalar(scale);
  return g;
}

export function createPalmTree(ctx: VegetationContext, height = 5.4): THREE.Group {
  const g = new THREE.Group();
  const barkMat = ctx.mats.get('treeBark', { colorTint: 0xa8947d, repeat: [1, 4] });
  const frondMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: getPalmFrondTexture(),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.72,
    }),
  );

  const segments = 5;
  const segH = height / segments;
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < segments; i++) {
    const rBot = 0.22 - i * 0.024;
    const rTop = 0.19 - i * 0.024;
    const seg = new THREE.Mesh(
      applyUV2ForAO(ctx.trackGeo(new THREE.CylinderGeometry(rTop, rBot, segH + 0.08, 8))),
      barkMat,
    );
    const lean = i * 0.055;
    seg.position.set(curX + Math.sin(lean) * segH * 0.5, curY + segH * 0.5, 0);
    seg.rotation.z = -lean;
    seg.castShadow = true;
    g.add(seg);
    curX += Math.sin(lean) * segH;
    curY += Math.cos(lean) * segH;
  }

  // Crown fronds fanning out
  const frondGeo = ctx.trackGeo(new THREE.PlaneGeometry(1.15, 2.35));
  frondGeo.translate(0, 1.15, 0);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(curX, curY - 0.05, 0);
    pivot.rotation.y = angle;

    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.rotation.x = 1.05 + (i % 2) * 0.24;
    frond.castShadow = true;
    pivot.add(frond);
    g.add(pivot);
  }

  return g;
}

export function createSculptedShrub(ctx: VegetationContext, radius = 0.65): THREE.Group {
  const g = new THREE.Group();
  const leafMat = makeFoliageMaterial(ctx, 0xdcfce7);
  const cardGeo = ctx.trackGeo(new THREE.PlaneGeometry(radius * 1.45, radius * 1.25));
  for (let i = 0; i < 6; i++) {
    const card = new THREE.Mesh(cardGeo, leafMat);
    const a = (i / 6) * Math.PI * 2;
    card.position.set(Math.cos(a) * radius * 0.22, radius * 0.45, Math.sin(a) * radius * 0.22);
    card.rotation.set(0.32, a + 0.4, (i % 2 === 0 ? 1 : -1) * 0.2);
    card.castShadow = true;
    g.add(card);
  }
  return g;
}

export function createHedgeStrip(
  ctx: VegetationContext,
  length: number,
  height = 0.85,
  withPlanter = true,
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = ctx.mats.get('concreteWeathered', { repeat: [Math.max(1, Math.round(length / 2)), 1] });
  const leafMat = makeFoliageMaterial(ctx, 0xd1fae5);

  let baseY = 0;
  if (withPlanter) {
    const curb = new THREE.Mesh(
      applyUV2ForAO(ctx.trackGeo(new THREE.BoxGeometry(length + 0.22, 0.34, 0.82))),
      concreteMat,
    );
    curb.position.y = 0.17;
    curb.castShadow = true;
    curb.receiveShadow = true;
    g.add(curb);
    baseY = 0.34;
  }

  const count = Math.max(2, Math.round(length / 0.65));
  const cardGeo = ctx.trackGeo(new THREE.PlaneGeometry(0.95, height));
  for (let i = 0; i < count; i++) {
    const x = -length * 0.5 + (i + 0.5) * (length / count);
    for (let r = 0; r < 2; r++) {
      const card = new THREE.Mesh(cardGeo, leafMat);
      card.position.set(x, baseY + height * 0.44, (r - 0.5) * 0.14);
      card.rotation.y = r === 0 ? 0.25 : 1.35;
      card.rotation.x = 0.15;
      card.castShadow = true;
      g.add(card);
    }
  }
  return g;
}

export function createPottedPlant(ctx: VegetationContext, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const potMat = ctx.mats.get('ceramicTile', { colorTint: 0x334155 });
  const soilMat = ctx.mats.get('treeBark', { colorTint: 0x2a1d17 });
  const leafMat = makeFoliageMaterial(ctx, 0xdcfce7);

  // Lathe ceramic planter
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.24, 0.38),
    new THREE.Vector2(0.26, 0.44),
    new THREE.Vector2(0.22, 0.44),
    new THREE.Vector2(0.19, 0.36),
  ];
  const pot = new THREE.Mesh(ctx.trackGeo(new THREE.LatheGeometry(pts, 14)), potMat);
  pot.castShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.19, 0.18, 0.04, 12)), soilMat);
  soil.position.y = 0.36;
  g.add(soil);

  const stem = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.02, 0.03, 0.45, 6)), soilMat);
  stem.position.y = 0.58;
  g.add(stem);

  const cardGeo = ctx.trackGeo(new THREE.PlaneGeometry(0.55, 0.55));
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(cardGeo, leafMat);
    c.position.set(0, 0.72 + (i % 2) * 0.12, 0);
    c.rotation.set(0.35, (i / 4) * Math.PI, 0.15);
    g.add(c);
  }

  g.scale.setScalar(scale);
  return g;
}
