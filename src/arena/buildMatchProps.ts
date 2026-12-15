import { THREE } from '../engine';
import { ARENA_CONSTANTS } from './arenaConfig';
import { ArenaMaterials } from './materials';

export type BreakableTableVariant = 'oak' | 'mahogany' | 'black';
export type LadderSize = 'medium' | 'tall';

export interface MatchPropResources {
  chainLinkMap: THREE.CanvasTexture;
  oakWoodMap: THREE.CanvasTexture;
  mahoganyWoodMap: THREE.CanvasTexture;
  charcoalWoodMap: THREE.CanvasTexture;
  wingStripeMap: THREE.CanvasTexture;
  tableTopMaterials: Record<BreakableTableVariant, THREE.MeshStandardMaterial>;
  darkMetalMat: THREE.MeshStandardMaterial;
  aluminumMat: THREE.MeshPhysicalMaterial;
  rubberFootMat: THREE.MeshStandardMaterial;
  chainLinkMat: THREE.MeshStandardMaterial;
  cageHeaderMat: THREE.MeshStandardMaterial;
  announceBodyMat: THREE.MeshStandardMaterial;
  announceTopMat: THREE.MeshStandardMaterial;
  announceWingMat: THREE.MeshStandardMaterial;
  announceStripeMat: THREE.MeshStandardMaterial;
  leatherMat: THREE.MeshStandardMaterial;
  goldHeadsetMat: THREE.MeshPhysicalMaterial;
  bottleMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function createWoodTexture(
  baseHex: string,
  grainHex: string,
  highlightHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 256);

  for (let y = 0; y < 256; y += 3) {
    const wave = Math.sin(y * 0.14) * 6;
    ctx.strokeStyle = y % 9 === 0 ? highlightHex : grainHex;
    ctx.globalAlpha = y % 6 === 0 ? 0.24 : 0.13;
    ctx.lineWidth = y % 12 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Subtle plank seam lines
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1.5;
  for (const py of [64, 128, 192]) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(512, py);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy || 4, 8);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createDiamondChainLinkTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  // Draw crisp interlocking diamond wire mesh pattern
  const drawStrands = (stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.lineCap = 'square';
    const step = 32;
    for (let i = -128; i <= 256; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 128);
      ctx.lineTo(i + 128, 0);
      ctx.stroke();
    }
  };

  // Dark steel core shadow + bright galvanized wire highlight
  drawStrands('#475569', 6);
  drawStrands('#e2e8f0', 3.4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy || 4, 8);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 14);
  tex.needsUpdate = true;
  return tex;
}

function createBroadcastStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#0f1318';
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal red + crisp white broadcast stripes matching reference announce desk side wings
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.42);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-190, -48, 380, 44);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-190, 4, 380, 34);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-190, 46, 380, 26);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy || 4, 8);
  tex.needsUpdate = true;
  return tex;
}

export function createMatchPropResources(maxAnisotropy = 4): MatchPropResources {
  const chainLinkMap = createDiamondChainLinkTexture(maxAnisotropy);
  const oakWoodMap = createWoodTexture('#b8743c', '#7c4319', '#d2935c', maxAnisotropy);
  const mahoganyWoodMap = createWoodTexture('#5d2814', '#311005', '#7e3b20', maxAnisotropy);
  const charcoalWoodMap = createWoodTexture('#2e3136', '#181a1d', '#494e56', maxAnisotropy);
  const wingStripeMap = createBroadcastStripeTexture(maxAnisotropy);

  const tableTopMaterials: Record<BreakableTableVariant, THREE.MeshStandardMaterial> = {
    oak: new THREE.MeshStandardMaterial({
      map: oakWoodMap,
      roughness: 0.48,
      metalness: 0.04,
    }),
    mahogany: new THREE.MeshStandardMaterial({
      map: mahoganyWoodMap,
      roughness: 0.44,
      metalness: 0.06,
    }),
    black: new THREE.MeshStandardMaterial({
      map: charcoalWoodMap,
      roughness: 0.52,
      metalness: 0.08,
    }),
  };

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.44,
    metalness: 0.78,
  });

  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0d7e0,
    metalness: 0.88,
    roughness: 0.28,
    anisotropy: 0.65,
  });

  const rubberFootMat = new THREE.MeshStandardMaterial({
    color: 0x0d0f12,
    roughness: 0.88,
    metalness: 0.05,
  });

  const chainLinkMat = new THREE.MeshStandardMaterial({
    map: chainLinkMap,
    color: 0xe2e8f0,
    metalness: 0.82,
    roughness: 0.3,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
  });

  const cageHeaderMat = new THREE.MeshStandardMaterial({
    color: 0xbac4d0,
    metalness: 0.85,
    roughness: 0.28,
  });

  const announceBodyMat = new THREE.MeshStandardMaterial({
    color: 0x181a1f,
    roughness: 0.46,
    metalness: 0.38,
  });

  const announceTopMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.32,
    metalness: 0.25,
  });

  const announceWingMat = new THREE.MeshStandardMaterial({
    color: 0xcbd2db,
    roughness: 0.36,
    metalness: 0.3,
  });

  const announceStripeMat = new THREE.MeshStandardMaterial({
    map: wingStripeMap,
    roughness: 0.35,
    metalness: 0.2,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: 0.55,
    metalness: 0.08,
  });

  const goldHeadsetMat = new THREE.MeshPhysicalMaterial({
    color: 0xd49b38,
    metalness: 0.86,
    roughness: 0.24,
    clearcoat: 0.4,
  });

  const bottleMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.1,
    clearcoat: 0.8,
  });

  return {
    chainLinkMap,
    oakWoodMap,
    mahoganyWoodMap,
    charcoalWoodMap,
    wingStripeMap,
    tableTopMaterials,
    darkMetalMat,
    aluminumMat,
    rubberFootMat,
    chainLinkMat,
    cageHeaderMat,
    announceBodyMat,
    announceTopMat,
    announceWingMat,
    announceStripeMat,
    leatherMat,
    goldHeadsetMat,
    bottleMat,
    dispose: () => {
      chainLinkMap.dispose();
      oakWoodMap.dispose();
      mahoganyWoodMap.dispose();
      charcoalWoodMap.dispose();
      wingStripeMap.dispose();
      Object.values(tableTopMaterials).forEach((m) => m.dispose());
      darkMetalMat.dispose();
      aluminumMat.dispose();
      rubberFootMat.dispose();
      chainLinkMat.dispose();
      cageHeaderMat.dispose();
      announceBodyMat.dispose();
      announceTopMat.dispose();
      announceWingMat.dispose();
      announceStripeMat.dispose();
      leatherMat.dispose();
      goldHeadsetMat.dispose();
      bottleMat.dispose();
    },
  };
}

function createRoundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

function createJigsawHalfShape(side: -1 | 1, halfLen: number, depth: number, r: number): THREE.Shape {
  const hd = depth * 0.5;
  const s = new THREE.Shape();
  const teeth = 5;

  const seamX = (t: number) => Math.sin(t * Math.PI * teeth) * 0.048;

  if (side === -1) {
    // Left half: outer left edge (-halfLen) to wavy jigsaw seam at x ≈ 0
    s.moveTo(-halfLen + r, -hd);
    s.lineTo(seamX(0), -hd);
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      s.lineTo(seamX(t), -hd + t * depth);
    }
    s.lineTo(-halfLen + r, hd);
    s.quadraticCurveTo(-halfLen, hd, -halfLen, hd - r);
    s.lineTo(-halfLen, -hd + r);
    s.quadraticCurveTo(-halfLen, -hd, -halfLen + r, -hd);
  } else {
    // Right half: wavy jigsaw seam at x ≈ 0 to outer right edge (+halfLen)
    s.moveTo(seamX(0), -hd);
    s.lineTo(halfLen - r, -hd);
    s.quadraticCurveTo(halfLen, -hd, halfLen, -hd + r);
    s.lineTo(halfLen, hd - r);
    s.quadraticCurveTo(halfLen, hd, halfLen - r, hd);
    s.lineTo(seamX(1), hd);
    for (let i = 23; i >= 0; i--) {
      const t = i / 24;
      s.lineTo(seamX(t), -hd + t * depth);
    }
  }
  return s;
}

function buildCurvedTableLegUnit(metalMat: THREE.Material, rubberMat: THREE.Material): THREE.Group {
  const unit = new THREE.Group();

  // Signature curved tubular U-arch base (matching all 4 table reference photos)
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.015, -0.32),
    new THREE.Vector3(0, 0.22, -0.315),
    new THREE.Vector3(0, 0.31, -0.24),
    new THREE.Vector3(0, 0.33, 0),
    new THREE.Vector3(0, 0.31, 0.24),
    new THREE.Vector3(0, 0.22, 0.315),
    new THREE.Vector3(0, 0.015, 0.32),
  ]);
  const archGeo = new THREE.TubeGeometry(archCurve, 28, 0.019, 8, false);
  const archMesh = new THREE.Mesh(archGeo, metalMat);
  unit.add(archMesh);

  // Two vertical upper struts + two horizontal flat ladder-rung cross-plates
  const strutGeo = new THREE.BoxGeometry(0.032, 0.42, 0.036);
  for (const sz of [-0.19, 0.19]) {
    const strut = new THREE.Mesh(strutGeo, metalMat);
    strut.position.set(0, 0.51, sz);
    unit.add(strut);
  }

  const rungPlateGeo = new THREE.BoxGeometry(0.024, 0.068, 0.38);
  for (const ry of [0.44, 0.58]) {
    const plate = new THREE.Mesh(rungPlateGeo, metalMat);
    plate.position.set(0, ry, 0);
    unit.add(plate);
  }

  // Rubber foot caps grounded at y = 0
  const capGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.03, 10);
  for (const fz of [-0.32, 0.32]) {
    const cap = new THREE.Mesh(capGeo, rubberMat);
    cap.position.set(0, 0.015, fz);
    unit.add(cap);
  }

  return unit;
}

export function buildBreakableTableAsset(
  variant: BreakableTableVariant,
  res: MatchPropResources,
): { root: THREE.Group; intactGroup: THREE.Group; brokenGroup: THREE.Group } {
  const root = new THREE.Group();
  const intactGroup = new THREE.Group();
  const brokenGroup = new THREE.Group();
  brokenGroup.visible = false;

  const topMat = res.tableTopMaterials[variant];
  const metalMat = res.darkMetalMat;

  const tableW = 1.92;
  const tableD = 0.86;
  const topY = 0.74;

  // Intact: Two jigsaw-interlocked halves + recessed underside steel apron + dual curved U-leg frames
  for (const side of [-1, 1] as const) {
    const halfShape = createJigsawHalfShape(side, tableW * 0.5, tableD, 0.055);
    const halfGeo = new THREE.ExtrudeGeometry(halfShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    halfGeo.rotateX(Math.PI / 2);
    const halfMesh = new THREE.Mesh(halfGeo, topMat);
    halfMesh.position.set(side * 0.002, topY, 0);
    intactGroup.add(halfMesh);
  }

  // Dark underside bezel apron rim
  const apronShape = createRoundedRectShape(tableW - 0.04, tableD - 0.04, 0.045);
  const apronGeo = new THREE.ExtrudeGeometry(apronShape, {
    depth: 0.036,
    bevelEnabled: false,
  });
  apronGeo.rotateX(Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, metalMat);
  apron.position.y = topY - 0.042;
  intactGroup.add(apron);

  // Left & Right signature curved U-leg assemblies
  for (const lx of [-0.73, 0.73]) {
    const legUnit = buildCurvedTableLegUnit(metalMat, res.rubberFootMat);
    legUnit.position.set(lx, 0, 0);
    intactGroup.add(legUnit);
  }

  // Broken-into-two state: Two jagged halves collapsed into an inward V-break on the floor
  for (const side of [-1, 1] as const) {
    const piecePivot = new THREE.Group();
    piecePivot.position.set(side * 0.58, 0.24, 0);
    piecePivot.rotation.z = side * 0.34;
    piecePivot.rotation.y = side * 0.05;

    const halfShape = createJigsawHalfShape(side, tableW * 0.49, tableD, 0.055);
    const halfGeo = new THREE.ExtrudeGeometry(halfShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    halfGeo.rotateX(Math.PI / 2);
    const halfTop = new THREE.Mesh(halfGeo, topMat);
    halfTop.position.set(-side * 0.46, 0.14, 0);
    piecePivot.add(halfTop);

    const underRim = new THREE.Mesh(
      new THREE.BoxGeometry(tableW * 0.44, 0.032, tableD - 0.08),
      metalMat,
    );
    underRim.position.set(side * 0.02, 0.1, 0);
    piecePivot.add(underRim);

    const splayedLeg = buildCurvedTableLegUnit(metalMat, res.rubberFootMat);
    splayedLeg.scale.set(1, 0.65, 1);
    splayedLeg.position.set(side * 0.24, -0.35, 0);
    splayedLeg.rotation.z = side * -0.45;
    piecePivot.add(splayedLeg);

    brokenGroup.add(piecePivot);
  }

  root.add(intactGroup, brokenGroup);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return { root, intactGroup, brokenGroup };
}

export function buildAFrameLadderAsset(size: LadderSize, res: MatchPropResources): THREE.Group {
  const g = new THREE.Group();
  const isTall = size === 'tall';
  const height = isTall ? 3.35 : 1.95;
  const baseHalfZ = isTall ? 0.74 : 0.52;
  const topHalfZ = isTall ? 0.17 : 0.14;
  const bottomHalfW = isTall ? 0.37 : 0.29;
  const topHalfW = isTall ? 0.26 : 0.22;
  const stepCount = isTall ? 10 : 6;

  const railLen = Math.hypot(height - 0.06, baseHalfZ - topHalfZ);
  const leanAngle = Math.atan2(baseHalfZ - topHalfZ, height - 0.06);
  const railSpreadAngle = Math.atan2(bottomHalfW - topHalfW, height - 0.06);

  const railGeo = new THREE.BoxGeometry(0.042, railLen, 0.082);
  const footGeo = new THREE.BoxGeometry(0.068, 0.03, 0.105);

  for (const side of [-1, 1] as const) {
    // Front & rear side rails tapering inward cleanly toward the top cap
    for (const sx of [-1, 1] as const) {
      const midX = sx * ((bottomHalfW + topHalfW) * 0.5);
      const midZ = side * ((baseHalfZ + topHalfZ) * 0.5);

      const rail = new THREE.Mesh(railGeo, res.aluminumMat);
      rail.position.set(midX, height * 0.5, midZ);
      rail.rotation.x = side * leanAngle;
      rail.rotation.z = sx * railSpreadAngle;
      g.add(rail);

      // Grounded non-slip foot shoe
      const foot = new THREE.Mesh(footGeo, res.rubberFootMat);
      foot.position.set(sx * bottomHalfW, 0.015, side * baseHalfZ);
      g.add(foot);
    }

    // Level horizontal step treads on BOTH faces
    for (let i = 0; i < stepCount; i++) {
      const t = (i + 0.85) / (stepCount + 0.5);
      const sy = t * (height - 0.08);
      const sz = side * THREE.MathUtils.lerp(baseHalfZ, topHalfZ, t);
      const spanW = THREE.MathUtils.lerp(bottomHalfW, topHalfW, t) * 2 - 0.02;

      const stepGeo = new THREE.BoxGeometry(spanW, 0.028, 0.095);
      const step = new THREE.Mesh(stepGeo, res.aluminumMat);
      step.position.set(0, sy, sz);
      g.add(step);

      // Dark non-slip tread grip insert strip
      const grip = new THREE.Mesh(
        new THREE.BoxGeometry(spanW - 0.04, 0.006, 0.035),
        res.darkMetalMat,
      );
      grip.position.set(0, sy + 0.015, sz);
      g.add(grip);
    }
  }

  // Flat aluminum top cap platform connecting front and rear A-frame faces
  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(topHalfW * 2 + 0.06, 0.045, topHalfZ * 2 + 0.12),
    res.aluminumMat,
  );
  topCap.position.set(0, height - 0.02, 0);
  g.add(topCap);

  // Twin side spreader lock bars at 42% height
  const braceT = 0.42;
  const braceY = braceT * height;
  const braceZSpan = THREE.MathUtils.lerp(baseHalfZ, topHalfZ, braceT) * 2;
  const braceX = THREE.MathUtils.lerp(bottomHalfW, topHalfW, braceT) + 0.018;
  const braceGeo = new THREE.BoxGeometry(0.018, 0.032, braceZSpan);
  for (const sx of [-1, 1] as const) {
    const brace = new THREE.Mesh(braceGeo, res.aluminumMat);
    brace.position.set(sx * braceX, braceY, 0);
    g.add(brace);
  }

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export interface SteelCageAsset {
  group: THREE.Group;
  doorPivot: THREE.Group;
}

export function buildSteelCageAsset(res: MatchPropResources): SteelCageAsset {
  const group = new THREE.Group();
  const baseY = ARENA_CONSTANTS.CANVAS_Y;
  const edge = 3.28;
  const cageH = 3.65;
  const trussH = 0.28;
  const wallLen = edge * 2;
  const bayWidth = wallLen / 3;

  // 4 Heavy Corner Posts + Corner Brackets
  const cornerPostGeo = new THREE.BoxGeometry(0.11, cageH + trussH + 0.04, 0.11);
  const cornerClampGeo = new THREE.BoxGeometry(0.19, 0.22, 0.19);
  for (const sx of [-edge, edge]) {
    for (const sz of [-edge, edge]) {
      const post = new THREE.Mesh(cornerPostGeo, res.cageHeaderMat);
      post.position.set(sx, baseY + (cageH + trussH) * 0.5, sz);
      group.add(post);

      for (const cy of [baseY + 0.16, baseY + cageH]) {
        const clamp = new THREE.Mesh(cornerClampGeo, res.aluminumMat);
        clamp.position.set(sx, cy, sz);
        group.add(clamp);
      }
    }
  }

  // Reusable geometries for bays & Warren top truss crown
  const stileGeo = new THREE.BoxGeometry(0.065, cageH, 0.065);
  const railGeo = new THREE.BoxGeometry(bayWidth, 0.065, 0.065);
  const diagLen = Math.hypot(bayWidth * 0.5, cageH * 0.5);
  const diagGeo = new THREE.BoxGeometry(0.04, diagLen, 0.04);
  const trussChordGeo = new THREE.BoxGeometry(wallLen, 0.06, 0.08);
  const trussStrutLen = Math.hypot(0.32, trussH);
  const trussStrutGeo = new THREE.BoxGeometry(0.036, trussStrutLen, 0.042);
  const fullBayMeshGeo = new THREE.PlaneGeometry(bayWidth - 0.06, cageH - 0.08);

  let doorPivot = new THREE.Group();

  const buildMeshBay = (width: number, height: number, hasXBrace: boolean): THREE.Group => {
    const bay = new THREE.Group();
    const meshPlane = new THREE.Mesh(
      width === bayWidth ? fullBayMeshGeo : new THREE.PlaneGeometry(width - 0.06, height - 0.08),
      res.chainLinkMat,
    );
    bay.add(meshPlane);

    if (hasXBrace) {
      // Diagonal structural truss braces behind wire mesh (matches reference 162340.635 & 162325.881)
      const angle = Math.atan2(bayWidth, cageH);
      const longDiagGeo = new THREE.BoxGeometry(0.038, Math.hypot(bayWidth, cageH) * 0.48, 0.038);
      for (const sx of [-1, 1] as const) {
        for (const sy of [-1, 1] as const) {
          const brace = new THREE.Mesh(longDiagGeo, res.cageHeaderMat);
          brace.position.set(sx * bayWidth * 0.24, sy * cageH * 0.24, 0);
          brace.rotation.z = sx * sy * angle;
          bay.add(brace);
        }
      }
    }
    return bay;
  };
  void diagGeo;

  const sides: Array<{ name: string; pos: [number, number, number]; rotY: number; hasDoor: boolean }> = [
    { name: 'south', pos: [0, baseY, edge], rotY: 0, hasDoor: true },
    { name: 'north', pos: [0, baseY, -edge], rotY: Math.PI, hasDoor: false },
    { name: 'east', pos: [edge, baseY, 0], rotY: Math.PI / 2, hasDoor: false },
    { name: 'west', pos: [-edge, baseY, 0], rotY: -Math.PI / 2, hasDoor: false },
  ];

  for (const side of sides) {
    const wall = new THREE.Group();
    wall.position.set(...side.pos);
    wall.rotation.y = side.rotY;

    // Top Warren truss crown running continuously along wall top
    for (const ty of [cageH, cageH + trussH]) {
      const chord = new THREE.Mesh(trussChordGeo, res.aluminumMat);
      chord.position.set(0, ty, 0);
      wall.add(chord);
    }
    const numStruts = 18;
    for (let i = 0; i < numStruts; i++) {
      const sx = -wallLen * 0.5 + (i + 0.5) * (wallLen / numStruts);
      const strut = new THREE.Mesh(trussStrutGeo, res.cageHeaderMat);
      strut.position.set(sx, cageH + trussH * 0.5, 0);
      strut.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.68;
      wall.add(strut);
    }

    // 3 Bays per wall
    for (let b = 0; b < 3; b++) {
      const bx = (b - 1) * bayWidth;

      // Vertical dividing stiles
      if (b > 0) {
        const stile = new THREE.Mesh(stileGeo, res.aluminumMat);
        stile.position.set(bx - bayWidth * 0.5, cageH * 0.5, 0);
        wall.add(stile);
      }

      // Bottom sill rail
      const botRail = new THREE.Mesh(railGeo, res.aluminumMat);
      botRail.position.set(bx, 0.035, 0);
      wall.add(botRail);

      if (side.hasDoor && b === 0) {
        // Left-front bay right beside the steel steps: Framed Doorway + Perforated Header + Swinging Door
        const doorW = bayWidth * 0.72;
        const doorH = cageH * 0.84;

        // Solid perforated steel header transom above doorway
        const headerH = cageH - doorH;
        const headerPlate = new THREE.Mesh(
          new THREE.BoxGeometry(bayWidth - 0.04, headerH - 0.04, 0.055),
          res.cageHeaderMat,
        );
        headerPlate.position.set(bx, doorH + headerH * 0.5, 0);
        wall.add(headerPlate);

        // Door frame side jambs
        const jamb = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, doorH, 0.06),
          res.aluminumMat,
        );
        jamb.position.set(bx + doorW * 0.5, doorH * 0.5, 0);
        wall.add(jamb);

        // Hinged swinging steel mesh door pivoted at outer-left post
        doorPivot = new THREE.Group();
        doorPivot.position.set(bx - doorW * 0.5, 0, 0);

        const doorLeaf = new THREE.Group();
        doorLeaf.position.set(doorW * 0.5, doorH * 0.5, 0);

        const doorMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(doorW - 0.08, doorH - 0.08),
          res.chainLinkMat,
        );
        doorLeaf.add(doorMesh);

        // Door perimeter steel frame + latch handle
        const dFrameTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.055, 0.055), res.aluminumMat);
        dFrameTop.position.y = doorH * 0.5 - 0.025;
        const dFrameBot = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.055, 0.055), res.aluminumMat);
        dFrameBot.position.y = -doorH * 0.5 + 0.025;
        const dFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorH, 0.055), res.aluminumMat);
        dFrameLeft.position.x = -doorW * 0.5 + 0.025;
        const dFrameRight = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorH, 0.055), res.aluminumMat);
        dFrameRight.position.x = doorW * 0.5 - 0.025;
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.08), res.darkMetalMat);
        latch.position.set(doorW * 0.5 - 0.04, -0.25, 0.04);

        doorLeaf.add(dFrameTop, dFrameBot, dFrameLeft, dFrameRight, latch);
        doorPivot.add(doorLeaf);
        // Slightly ajar by default (~0.18 rad) for recognizable open-door silhouette, swings wide on escape
        doorPivot.rotation.y = 0.22;
        wall.add(doorPivot);
      } else {
        const bay = buildMeshBay(bayWidth, cageH, true);
        bay.position.set(bx, cageH * 0.5, 0);
        wall.add(bay);
      }
    }

    group.add(wall);
  }

  group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { group, doorPivot };
}

function buildExecutiveBroadcastChair(res: MatchPropResources): THREE.Group {
  const chair = new THREE.Group();

  // 5-star caster base
  for (let i = 0; i < 5; i++) {
    const ang = (i * Math.PI * 2) / 5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.032, 0.28), res.darkMetalMat);
    arm.position.set(Math.sin(ang) * 0.14, 0.04, Math.cos(ang) * 0.14);
    arm.rotation.y = ang;
    chair.add(arm);

    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, 0.028, 10),
      res.rubberFootMat,
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(ang) * 0.26, 0.026, Math.cos(ang) * 0.26);
    chair.add(wheel);
  }

  const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.36, 10), res.darkMetalMat);
  lift.position.y = 0.23;
  chair.add(lift);

  // Padded leather seat cushion
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.48), res.leatherMat);
  seat.position.set(0, 0.44, 0.02);
  chair.add(seat);

  // Curved armrests
  for (const sx of [-0.26, 0.26]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.04), res.darkMetalMat);
    post.position.set(sx, 0.54, 0.02);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.28), res.leatherMat);
    pad.position.set(sx, 0.63, 0.03);
    chair.add(post, pad);
  }

  // Tufted high-back executive backrest (segmented plush leather rolls)
  for (let r = 0; r < 4; r++) {
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.46, 12),
      res.leatherMat,
    );
    roll.rotation.z = Math.PI / 2;
    roll.position.set(0, 0.56 + r * 0.15, -0.2);
    chair.add(roll);
  }
  const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.11), res.leatherMat);
  headrest.position.set(0, 1.13, -0.2);
  chair.add(headrest);

  // Gold broadcast headset draped over headrest (matches 162630.167 reference)
  const headband = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.014, 8, 16, Math.PI),
    res.goldHeadsetMat,
  );
  headband.position.set(0, 1.21, -0.17);
  chair.add(headband);

  for (const sx of [-0.095, 0.095]) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.035, 12),
      res.goldHeadsetMat,
    );
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sx, 1.18, -0.15);
    chair.add(cup);
  }

  return chair;
}

export interface AnnounceTableOptions {
  includeChairs?: boolean;
  breakable?: boolean;
  withBroadcastStripes?: boolean;
}

export function buildAnnounceTableAsset(
  res: MatchPropResources,
  arenaMaterials: ArenaMaterials,
  options: AnnounceTableOptions = {},
): { root: THREE.Group; intactGroup: THREE.Group; brokenGroup: THREE.Group } {
  const { includeChairs = false, breakable = true, withBroadcastStripes = true } = options;

  const root = new THREE.Group();
  const intactGroup = new THREE.Group();
  const brokenGroup = new THREE.Group();
  brokenGroup.visible = false;

  const deskW = 2.65;
  const deskH = 0.84;

  // Swept angled charcoal front shroud (ExtrudeGeometry side profile extruded across deskW)
  const shroudProfile = new THREE.Shape();
  shroudProfile.moveTo(-0.28, 0);
  shroudProfile.lineTo(0.24, 0);
  shroudProfile.lineTo(0.38, deskH - 0.08);
  shroudProfile.lineTo(-0.36, deskH - 0.08);
  shroudProfile.closePath();

  const shroudGeo = new THREE.ExtrudeGeometry(shroudProfile, {
    depth: deskW - 0.24,
    bevelEnabled: false,
  });
  shroudGeo.rotateY(Math.PI / 2);
  shroudGeo.translate(-(deskW - 0.24) * 0.5, 0, 0);
  const shroudMesh = new THREE.Mesh(shroudGeo, res.announceBodyMat);
  intactGroup.add(shroudMesh);

  // Sculpted light-silver trapezoidal side wing cheeks (with optional red/white broadcast stripes)
  const wingProfile = new THREE.Shape();
  wingProfile.moveTo(-0.32, 0);
  wingProfile.lineTo(0.3, 0);
  wingProfile.lineTo(0.44, deskH - 0.04);
  wingProfile.lineTo(-0.4, deskH - 0.04);
  wingProfile.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingProfile, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  wingGeo.rotateY(Math.PI / 2);

  for (const sx of [-1, 1] as const) {
    const wing = new THREE.Mesh(wingGeo, res.announceWingMat);
    wing.position.set(sx * (deskW * 0.5 - 0.07) - 0.07, 0, 0);
    intactGroup.add(wing);

    if (withBroadcastStripes) {
      const stripePlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.58, 0.58),
        res.announceStripeMat,
      );
      stripePlate.position.set(sx * (deskW * 0.5 + 0.012), 0.42, 0.02);
      intactGroup.add(stripePlate);
    }
  }

  // Beveled light-silver/white overhanging tabletop console
  const topShape = createRoundedRectShape(deskW + 0.18, 0.94, 0.04);
  const topGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  topGeo.rotateX(Math.PI / 2);
  const topSlab = new THREE.Mesh(topGeo, res.announceTopMat);
  topSlab.position.set(0, deskH + 0.02, 0.02);
  intactGroup.add(topSlab);

  // Dark inner bezel trim beneath overhang
  const neckTrim = new THREE.Mesh(
    new THREE.BoxGeometry(deskW + 0.06, 0.05, 0.82),
    res.darkMetalMat,
  );
  neckTrim.position.set(0, deskH - 0.06, 0.02);
  intactGroup.add(neckTrim);

  // Front LED brand strip & broadcast badge panel
  const frontLed = new THREE.Mesh(
    new THREE.PlaneGeometry(deskW - 0.48, 0.36),
    arenaMaterials.barricadeLed,
  );
  frontLed.position.set(0, 0.44, 0.345);
  frontLed.rotation.x = -0.17;
  intactGroup.add(frontLed);

  // Desktop equipment: 2 Studio Box Monitors, 2 Broadcast Mics, 2 Water Bottles
  for (const mx of [-0.62, 0.62]) {
    const monBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.19, 0.24), res.darkMetalMat);
    monBox.position.set(mx, deskH + 0.11, -0.06);
    intactGroup.add(monBox);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.14), arenaMaterials.monitorScreen);
    screen.position.set(mx, deskH + 0.11, -0.182);
    screen.rotation.y = Math.PI;
    intactGroup.add(screen);

    // Gooseneck mic + windscreen
    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.025, 10), res.darkMetalMat);
    micBase.position.set(mx * 0.55, deskH + 0.03, 0.16);
    const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), res.darkMetalMat);
    micStem.position.set(mx * 0.55, deskH + 0.11, 0.08);
    micStem.rotation.x = -0.7;
    const micHead = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.075, 10), res.leatherMat);
    micHead.position.set(mx * 0.55, deskH + 0.17, -0.01);
    micHead.rotation.x = -Math.PI / 2;
    intactGroup.add(micBase, micStem, micHead);

    // Hydration bottle
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10), res.bottleMat);
    bottle.position.set(mx + (mx > 0 ? 0.32 : -0.32), deskH + 0.1, 0.14);
    intactGroup.add(bottle);
  }

  if (includeChairs) {
    for (const cx of [-0.66, 0.66]) {
      const chair = buildExecutiveBroadcastChair(res);
      chair.position.set(cx, 0, -0.82);
      intactGroup.add(chair);
    }
  }

  // Breakable Announce Table Collapse State (splits into two angled collapsed halves + scattered monitors)
  if (breakable) {
    for (const side of [-1, 1] as const) {
      const half = new THREE.Group();
      half.position.set(side * 0.72, 0.22, 0);
      half.rotation.z = side * 0.38;

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(deskW * 0.48, 0.075, 0.92),
        res.announceTopMat,
      );
      slab.position.y = 0.24;
      half.add(slab);

      const shroudHalf = new THREE.Mesh(
        new THREE.BoxGeometry(deskW * 0.44, 0.42, 0.62),
        res.announceBodyMat,
      );
      shroudHalf.position.y = 0.02;
      half.add(shroudHalf);

      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.46, 0.68),
        res.announceWingMat,
      );
      wing.position.set(side * (deskW * 0.24), 0.04, 0);
      half.add(wing);

      brokenGroup.add(half);
    }

    const tumbledMon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.19, 0.24), res.darkMetalMat);
    tumbledMon.position.set(0.18, 0.11, -0.62);
    tumbledMon.rotation.set(0.3, 0.8, 0.4);
    brokenGroup.add(tumbledMon);
  }

  root.add(intactGroup, brokenGroup);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return { root, intactGroup, brokenGroup };
}
