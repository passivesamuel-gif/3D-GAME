import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { THREE } from '../engine';
import { ArenaMaterials } from './materials';

export interface CrowdController {
  group: THREE.Group;
  setExcitement: (level: number) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

type CrowdPose = 'seatedWatch' | 'seatedClap' | 'standCheer' | 'standWave';
type HairStyle = 'short' | 'full' | 'cap' | 'ponytail';

interface SeatSlot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pose: CrowdPose;
  hair: HairStyle;
  seated: boolean;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makePart(
  geo: THREE.BufferGeometry,
  tx: number,
  ty: number,
  tz: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.BufferGeometry {
  const g = geo.clone();
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(tx, ty, tz);
  return g;
}

function mergeNormalized(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((p) => {
    const ni = p.index ? p.toNonIndexed() : p;
    if (!ni.getAttribute('normal')) ni.computeVertexNormals();
    if (!ni.getAttribute('uv')) {
      const count = ni.getAttribute('position').count;
      ni.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    return ni;
  });
  const merged = BufferGeometryUtils.mergeGeometries(nonIndexed, false);
  for (const p of parts) p.dispose();
  for (const ni of nonIndexed) ni.dispose();
  return merged;
}

/**
 * Builds anatomically proportioned human spectator geometry (clothing + skin + hair/cap layers)
 * without simple capsule silhouettes, keeping draw calls minimal for Android GPUs.
 */
function createHumanSpectatorGeometries() {
  // Base primitives reused for sculpting parts
  const chestBox = new THREE.CylinderGeometry(0.175, 0.135, 0.36, 8);
  const shoulderCap = new THREE.SphereGeometry(0.068, 7, 5);
  const upperArm = new THREE.CylinderGeometry(0.048, 0.042, 0.24, 6);
  const forearm = new THREE.CylinderGeometry(0.04, 0.032, 0.22, 6);
  const handSphere = new THREE.SphereGeometry(0.036, 6, 5);
  const waistBox = new THREE.CylinderGeometry(0.138, 0.145, 0.14, 8);
  const thighGeo = new THREE.CylinderGeometry(0.068, 0.056, 0.34, 6);
  const calfGeo = new THREE.CylinderGeometry(0.052, 0.04, 0.34, 6);
  const neckGeo = new THREE.CylinderGeometry(0.045, 0.052, 0.09, 7);
  const headGeo = new THREE.SphereGeometry(0.108, 10, 8);
  headGeo.scale(0.92, 1.08, 0.96);

  const buildBodyPose = (pose: CrowdPose): { clothing: THREE.BufferGeometry; skin: THREE.BufferGeometry } => {
    const clothParts: THREE.BufferGeometry[] = [];
    const skinParts: THREE.BufferGeometry[] = [];
    const seated = pose === 'seatedWatch' || pose === 'seatedClap';
    const hipY = seated ? 0.44 : 0.72;

    // Legs (dark jeans/trousers part of clothing or lower)
    if (seated) {
      for (const sx of [-0.085, 0.085]) {
        clothParts.push(makePart(thighGeo, sx, hipY + 0.02, 0.16, Math.PI / 2 - 0.1));
        clothParts.push(makePart(calfGeo, sx, 0.24, 0.31, 0.08));
      }
    } else {
      for (const sx of [-0.085, 0.085]) {
        clothParts.push(makePart(thighGeo, sx, 0.56, 0));
        clothParts.push(makePart(calfGeo, sx, 0.22, 0));
      }
    }

    // Waist, Ribcage & Sculpted Shoulders
    clothParts.push(makePart(waistBox, 0, hipY + 0.08, 0));
    clothParts.push(makePart(chestBox, 0, hipY + 0.31, 0));
    clothParts.push(makePart(shoulderCap, -0.195, hipY + 0.44, 0));
    clothParts.push(makePart(shoulderCap, 0.195, hipY + 0.44, 0));

    // Neck + Human Head
    skinParts.push(makePart(neckGeo, 0, hipY + 0.52, 0.01));
    skinParts.push(makePart(headGeo, 0, hipY + 0.65, 0.02));

    // Articulated Arms per pose
    if (pose === 'seatedWatch') {
      for (const sx of [-1, 1]) {
        clothParts.push(makePart(upperArm, sx * 0.21, hipY + 0.32, 0.04, -0.35, 0, sx * -0.12));
        skinParts.push(makePart(forearm, sx * 0.16, hipY + 0.18, 0.17, -1.15, 0, sx * 0.25));
        skinParts.push(makePart(handSphere, sx * 0.11, hipY + 0.14, 0.27));
      }
    } else if (pose === 'seatedClap') {
      for (const sx of [-1, 1]) {
        clothParts.push(makePart(upperArm, sx * 0.21, hipY + 0.35, 0.08, -0.65, 0, sx * -0.15));
        skinParts.push(makePart(forearm, sx * 0.12, hipY + 0.36, 0.24, -0.8, sx * -0.5, sx * 0.5));
        skinParts.push(makePart(handSphere, sx * 0.045, hipY + 0.41, 0.32));
      }
    } else if (pose === 'standCheer') {
      for (const sx of [-1, 1]) {
        clothParts.push(makePart(upperArm, sx * 0.23, hipY + 0.52, 0.02, -0.15, 0, sx * 2.55));
        skinParts.push(makePart(forearm, sx * 0.29, hipY + 0.72, 0.05, 0.1, 0, sx * 2.85));
        skinParts.push(makePart(handSphere, sx * 0.32, hipY + 0.84, 0.06));
      }
    } else {
      // standWave: one arm raised cheering, one resting at hip/side
      clothParts.push(makePart(upperArm, 0.23, hipY + 0.52, 0.02, -0.1, 0, 2.5));
      skinParts.push(makePart(forearm, 0.28, hipY + 0.72, 0.05, 0.1, 0, 2.85));
      skinParts.push(makePart(handSphere, 0.3, hipY + 0.84, 0.06));

      clothParts.push(makePart(upperArm, -0.21, hipY + 0.32, 0.02, -0.2, 0, 0.18));
      skinParts.push(makePart(forearm, -0.22, hipY + 0.14, 0.07, -0.45, 0, 0.12));
      skinParts.push(makePart(handSphere, -0.21, hipY + 0.03, 0.12));
    }

    return {
      clothing: mergeNormalized(clothParts),
      skin: mergeNormalized(skinParts),
    };
  };

  // Distinct Hairstyles & Caps
  const buildHairGeo = (style: HairStyle): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    if (style === 'short') {
      const top = new THREE.SphereGeometry(0.114, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.62);
      parts.push(makePart(top, 0, 0.015, -0.01));
    } else if (style === 'full') {
      const crown = new THREE.SphereGeometry(0.122, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.68);
      const back = new THREE.BoxGeometry(0.18, 0.17, 0.1);
      parts.push(makePart(crown, 0, 0.015, -0.015));
      parts.push(makePart(back, 0, -0.06, -0.065));
    } else if (style === 'cap') {
      const dome = new THREE.SphereGeometry(0.118, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const brim = new THREE.BoxGeometry(0.16, 0.02, 0.11);
      parts.push(makePart(dome, 0, 0.02, 0));
      parts.push(makePart(brim, 0, 0.035, 0.115, 0.12));
    } else {
      const crown = new THREE.SphereGeometry(0.115, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.6);
      const tail = new THREE.CylinderGeometry(0.032, 0.02, 0.16, 6);
      parts.push(makePart(crown, 0, 0.015, -0.01));
      parts.push(makePart(tail, 0, -0.04, -0.12, -0.45));
    }
    return mergeNormalized(parts);
  };

  const poses: Record<CrowdPose, { clothing: THREE.BufferGeometry; skin: THREE.BufferGeometry }> = {
    seatedWatch: buildBodyPose('seatedWatch'),
    seatedClap: buildBodyPose('seatedClap'),
    standCheer: buildBodyPose('standCheer'),
    standWave: buildBodyPose('standWave'),
  };

  const hairGeos: Record<HairStyle, THREE.BufferGeometry> = {
    short: buildHairGeo('short'),
    full: buildHairGeo('full'),
    cap: buildHairGeo('cap'),
    ponytail: buildHairGeo('ponytail'),
  };

  chestBox.dispose();
  shoulderCap.dispose();
  upperArm.dispose();
  forearm.dispose();
  handSphere.dispose();
  waistBox.dispose();
  thighGeo.dispose();
  calfGeo.dispose();
  neckGeo.dispose();
  headGeo.dispose();

  return { poses, hairGeos };
}

export function buildStadiumCrowd(materials: ArenaMaterials): CrowdController {
  const group = new THREE.Group();
  group.name = 'StadiumCrowd';

  const rand = createRng(202604);
  const slots: SeatSlot[] = [];

  const hairStyles: HairStyle[] = ['short', 'full', 'cap', 'ponytail'];

  const addSeat = (x: number, y: number, z: number, seated: boolean) => {
    const yaw = Math.atan2(-x, -z) + (rand() - 0.5) * 0.16;
    const roll = rand();
    let pose: CrowdPose;
    if (seated) {
      pose = roll < 0.58 ? 'seatedWatch' : roll < 0.88 ? 'seatedClap' : 'standCheer';
    } else {
      pose = roll < 0.52 ? 'standCheer' : roll < 0.85 ? 'standWave' : 'seatedClap';
    }
    const hair = hairStyles[Math.floor(rand() * hairStyles.length)];
    slots.push({ x, y, z, yaw, pose, hair, seated });
  };

  // 1. Ringside Floor Seating Sections
  for (let row = 0; row < 4; row++) {
    const x = -8.1 - row * 0.98;
    for (let z = -11.5; z <= 11.5; z += 0.82) {
      if (Math.abs(z) < 0.7 || Math.abs(z - 6.5) < 0.65 || Math.abs(z + 6.5) < 0.65) continue;
      addSeat(x, 0.02, z, row > 0);
    }
  }
  for (let row = 0; row < 4; row++) {
    const x = 8.1 + row * 0.98;
    for (let z = -11.5; z <= 11.5; z += 0.82) {
      if (Math.abs(z) < 0.7 || Math.abs(z - 6.5) < 0.65 || Math.abs(z + 6.5) < 0.65) continue;
      addSeat(x, 0.02, z, row > 0);
    }
  }
  for (let row = 0; row < 5; row++) {
    const z = 8.1 + row * 0.92;
    for (let x = -11.2; x <= 11.2; x += 0.82) {
      if (Math.abs(x) < 0.8 || Math.abs(x - 6.2) < 0.65 || Math.abs(x + 6.2) < 0.65) continue;
      addSeat(x, 0.02, z, row > 0);
    }
  }
  for (const sx of [-1, 1]) {
    for (let col = 0; col < 5; col++) {
      const x = sx * (4.1 + col * 0.95);
      for (let z = -8.4; z >= -18.0; z -= 0.86) {
        if (Math.abs(z + 13.0) < 0.75) continue;
        addSeat(x, 0.02, z, col > 0);
      }
    }
  }

  // 2. Lower Bowl Tiered Seating
  for (let r = 0; r < 10; r++) {
    const y = 0.55 + r * 0.44;
    const dist = 12.6 + r * 0.92 + 0.46;
    for (let z = -20.0; z <= 15.5; z += 0.94) {
      if (Math.abs(z + 11.0) < 1.1 || Math.abs(z - 7.5) < 1.1 || Math.abs(z + 2.0) < 0.8) continue;
      addSeat(-dist, y, z, true);
      addSeat(dist, y, z, true);
    }
  }
  for (let r = 0; r < 10; r++) {
    const y = 0.55 + r * 0.44;
    const dist = 13.0 + r * 0.92 + 0.46;
    for (let x = -12.0; x <= 12.0; x += 0.94) {
      if (Math.abs(x - 8.5) < 1.1 || Math.abs(x + 8.5) < 1.1 || Math.abs(x) < 0.85) continue;
      addSeat(x, y, dist, true);
    }
  }

  // 3. Upper Bowl Tiered Seating
  for (let r = 0; r < 8; r++) {
    const y = 6.5 + r * 0.54;
    const dist = 22.5 + r * 0.98 + 0.48;
    for (let z = -21.0; z <= 18.0; z += 1.08) {
      if (Math.abs(z + 10.0) < 1.0 || Math.abs(z - 6.0) < 1.0) continue;
      addSeat(-dist, y, z, true);
      addSeat(dist, y, z, true);
    }
  }
  for (let r = 0; r < 8; r++) {
    const y = 6.5 + r * 0.54;
    const dist = 23.0 + r * 0.98 + 0.48;
    for (let x = -20.5; x <= 20.5; x += 1.08) {
      if (Math.abs(x - 9.0) < 1.0 || Math.abs(x + 9.0) < 1.0 || Math.abs(x) < 0.9) continue;
      addSeat(x, y, dist, true);
    }
  }

  const crowdUniforms = {
    uTime: { value: 0 },
    uExcitement: { value: 0.35 },
  };

  function attachCrowdWaveShader(mat: THREE.MeshStandardMaterial, amplitude: number) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = crowdUniforms.uTime;
      shader.uniforms.uExcitement = crowdUniforms.uExcitement;
      shader.vertexShader =
        `uniform float uTime;\nuniform float uExcitement;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float instPhase = instanceMatrix[3][0] * 1.43 + instanceMatrix[3][2] * 2.17;
            float speed = 2.6 + uExcitement * 3.4;
            float cheerWave = sin(uTime * speed + instPhase) * 0.5 + 0.5;
            float sway = sin(uTime * 1.8 + instPhase * 1.6) * (0.018 + uExcitement * 0.025);
            float heightMask = smoothstep(0.32, 1.1, position.y);
            transformed.y += cheerWave * (${amplitude.toFixed(3)} + uExcitement * 0.065) * heightMask;
            transformed.x += sway * heightMask;
          #endif`,
        );
    };
  }

  const clothingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  });
  attachCrowdWaveShader(clothingMat, 0.045);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.02,
  });
  attachCrowdWaveShader(skinMat, 0.045);

  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.06,
  });
  attachCrowdWaveShader(hairMat, 0.045);

  const chairMat = new THREE.MeshStandardMaterial({
    color: 0x171c22,
    roughness: 0.62,
    metalness: 0.18,
  });

  // Sculpted stadium chair (seat + backrest)
  const seatPan = new THREE.BoxGeometry(0.46, 0.06, 0.42);
  const seatBack = new THREE.BoxGeometry(0.44, 0.42, 0.06);
  const chairGeo = mergeNormalized([
    makePart(seatPan, 0, 0.4, 0.04),
    makePart(seatBack, 0, 0.62, -0.15, -0.1),
  ]);
  seatPan.dispose();
  seatBack.dispose();

  const { poses, hairGeos } = createHumanSpectatorGeometries();

  const shirtPalette = [
    0x161b22, 0x222a35, 0x1e293b, 0x0f172a,
    0x14532d, 0x10b981, 0x334155, 0x475569,
    0xdbe4ee, 0x3f3f46, 0x1f2937, 0x292524,
    0x065f46, 0x64748b, 0x2c3e50, 0x18181b,
  ];
  const skinPalette = [
    0xf1c27d, 0xe0ac69, 0xd6a582, 0xc68642, 0x8d5524, 0x5c381f,
  ];
  const hairPalette = [
    0x121010, 0x2c1d11, 0x4a3222, 0x7b5636, 0xbfa16e, 0x8e959e, 0x10b981,
  ];

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  const disposables: THREE.BufferGeometry[] = [chairGeo];

  // Chairs
  const chairInst = new THREE.InstancedMesh(chairGeo, chairMat, slots.length);
  chairInst.frustumCulled = false;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, s.yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    chairInst.setMatrixAt(i, dummy.matrix);
  }
  chairInst.instanceMatrix.needsUpdate = true;
  chairInst.computeBoundingSphere();
  group.add(chairInst);

  // Per-pose human instanced batches
  const poseKeys: CrowdPose[] = ['seatedWatch', 'seatedClap', 'standCheer', 'standWave'];
  for (const pose of poseKeys) {
    const subset = slots.filter((s) => s.pose === pose);
    if (subset.length === 0) continue;

    const { clothing, skin } = poses[pose];
    disposables.push(clothing, skin);

    const clothInst = new THREE.InstancedMesh(clothing, clothingMat, subset.length);
    const skinInst = new THREE.InstancedMesh(skin, skinMat, subset.length);
    clothInst.frustumCulled = false;
    skinInst.frustumCulled = false;

    for (let i = 0; i < subset.length; i++) {
      const s = subset[i];
      const scaleY = 0.92 + rand() * 0.16;
      const scaleXZ = 0.9 + rand() * 0.2;

      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.set(scaleXZ, scaleY, scaleXZ);
      dummy.updateMatrix();

      clothInst.setMatrixAt(i, dummy.matrix);
      skinInst.setMatrixAt(i, dummy.matrix);

      tempColor.setHex(shirtPalette[Math.floor(rand() * shirtPalette.length)]);
      clothInst.setColorAt(i, tempColor);

      tempColor.setHex(skinPalette[Math.floor(rand() * skinPalette.length)]);
      skinInst.setColorAt(i, tempColor);
    }

    clothInst.instanceMatrix.needsUpdate = true;
    skinInst.instanceMatrix.needsUpdate = true;
    if (clothInst.instanceColor) clothInst.instanceColor.needsUpdate = true;
    if (skinInst.instanceColor) skinInst.instanceColor.needsUpdate = true;
    clothInst.computeBoundingSphere();
    skinInst.computeBoundingSphere();

    group.add(clothInst, skinInst);
  }

  // Per-hairstyle instanced batches positioned accurately at each fan's head height
  for (const style of hairStyles) {
    const subset = slots.filter((s) => s.hair === style);
    if (subset.length === 0) continue;

    const hGeo = hairGeos[style];
    disposables.push(hGeo);

    const hairInst = new THREE.InstancedMesh(hGeo, hairMat, subset.length);
    hairInst.frustumCulled = false;

    for (let i = 0; i < subset.length; i++) {
      const s = subset[i];
      const seated = s.pose === 'seatedWatch' || s.pose === 'seatedClap';
      const hipY = seated ? 0.44 : 0.72;
      const scaleY = 0.92 + rand() * 0.16;
      const scaleXZ = 0.9 + rand() * 0.2;

      dummy.position.set(s.x, s.y + (hipY + 0.65) * scaleY, s.z);
      dummy.rotation.set(0, s.yaw, 0);
      dummy.scale.set(scaleXZ, scaleY, scaleXZ);
      dummy.updateMatrix();
      hairInst.setMatrixAt(i, dummy.matrix);

      tempColor.setHex(
        style === 'cap'
          ? shirtPalette[Math.floor(rand() * shirtPalette.length)]
          : hairPalette[Math.floor(rand() * (hairPalette.length - 1))],
      );
      hairInst.setColorAt(i, tempColor);
    }

    hairInst.instanceMatrix.needsUpdate = true;
    if (hairInst.instanceColor) hairInst.instanceColor.needsUpdate = true;
    hairInst.computeBoundingSphere();
    group.add(hairInst);
  }

  // Keep reference to materials so TS linter knows it's clean
  void materials;

  function setExcitement(level: number) {
    crowdUniforms.uExcitement.value = THREE.MathUtils.clamp(level, 0.1, 1.0);
  }

  function update(elapsed: number) {
    crowdUniforms.uTime.value = elapsed;
  }

  function dispose() {
    for (const g of disposables) g.dispose();
    clothingMat.dispose();
    skinMat.dispose();
    hairMat.dispose();
    chairMat.dispose();
  }

  return { group, setExcitement, update, dispose };
}
