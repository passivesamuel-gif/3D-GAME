import { THREE } from '../engine';
import { ARENA_CONSTANTS, RingSide } from './arenaConfig';
import { TURNBUCKLE_ANCHOR_COORD } from './buildRing';
import { ArenaMaterials } from './materials';

interface RopeSpan {
  side: RingSide;
  level: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  outwardNormal: THREE.Vector3;
  geometry: THREE.BufferGeometry;
  basePositions: Float32Array;
  baseNormals: Float32Array;
  impactT: number;
  displacement: THREE.Vector3;
  velocity: THREE.Vector3;
  sagAmount: number;
  dirty: boolean;
}

export interface RingRopesController {
  group: THREE.Group;
  triggerImpact: (side: RingSide, level: number, t: number, impulse: THREE.Vector3) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

const LENGTH_SEGMENTS = 36;
const RADIAL_SEGMENTS = 8;

// Pre-allocated scratch math helpers (zero GC inside frame loop)
const _center = new THREE.Vector3();
const _prevCenter = new THREE.Vector3();
const _nextCenter = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _binormal = new THREE.Vector3();
const _radial = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

function buildReusableRopeGeometry(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  sagAmount: number,
): {
  geometry: THREE.BufferGeometry;
  basePositions: Float32Array;
  baseNormals: Float32Array;
} {
  const ringVerts = RADIAL_SEGMENTS + 1;
  const totalVerts = (LENGTH_SEGMENTS + 1) * ringVerts;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices: number[] = [];

  const dir = new THREE.Vector3().subVectors(end, start).normalize();
  const binormal = new THREE.Vector3().crossVectors(_worldUp, dir).normalize();
  const normal = new THREE.Vector3().crossVectors(dir, binormal).normalize();

  for (let i = 0; i <= LENGTH_SEGMENTS; i++) {
    const t = i / LENGTH_SEGMENTS;
    // Slight natural catenary sag
    const sag = Math.sin(t * Math.PI) * sagAmount;
    const cx = THREE.MathUtils.lerp(start.x, end.x, t);
    const cy = THREE.MathUtils.lerp(start.y, end.y, t) - sag;
    const cz = THREE.MathUtils.lerp(start.z, end.z, t);

    for (let j = 0; j <= RADIAL_SEGMENTS; j++) {
      const v = j / RADIAL_SEGMENTS;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const nx = binormal.x * cosT + normal.x * sinT;
      const ny = binormal.y * cosT + normal.y * sinT;
      const nz = binormal.z * cosT + normal.z * sinT;

      const idx = i * ringVerts + j;
      positions[idx * 3] = cx + nx * radius;
      positions[idx * 3 + 1] = cy + ny * radius;
      positions[idx * 3 + 2] = cz + nz * radius;

      normals[idx * 3] = nx;
      normals[idx * 3 + 1] = ny;
      normals[idx * 3 + 2] = nz;

      uvs[idx * 2] = t * 6;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let i = 0; i < LENGTH_SEGMENTS; i++) {
    for (let j = 0; j < RADIAL_SEGMENTS; j++) {
      const a = i * ringVerts + j;
      const b = (i + 1) * ringVerts + j;
      const c = (i + 1) * ringVerts + (j + 1);
      const d = i * ringVerts + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  return {
    geometry,
    basePositions: new Float32Array(positions),
    baseNormals: new Float32Array(normals),
  };
}

function updateRopeVerticesInPlace(span: RopeSpan): void {
  const posAttr = span.geometry.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = span.geometry.getAttribute('normal') as THREE.BufferAttribute;
  const posArr = posAttr.array as Float32Array;
  const normArr = normAttr.array as Float32Array;

  const ringVerts = RADIAL_SEGMENTS + 1;
  const radius = ARENA_CONSTANTS.ROPE_RADIUS;
  const impactT = THREE.MathUtils.clamp(span.impactT, 0.12, 0.88);
  const dx = span.displacement.x;
  const dy = span.displacement.y;
  const dz = span.displacement.z;

  const evalCenter = (t: number, out: THREE.Vector3) => {
    // Smooth asymmetric tent/cubic-bell profile pinned strictly at t = 0 and t = 1
    let weight = 0;
    if (t <= impactT) {
      const u = t / impactT;
      weight = u * u * (3 - 2 * u);
    } else {
      const u = (1 - t) / (1 - impactT);
      weight = u * u * (3 - 2 * u);
    }
    const sag = Math.sin(t * Math.PI) * span.sagAmount;
    out.set(
      THREE.MathUtils.lerp(span.start.x, span.end.x, t) + dx * weight,
      THREE.MathUtils.lerp(span.start.y, span.end.y, t) - sag + dy * weight,
      THREE.MathUtils.lerp(span.start.z, span.end.z, t) + dz * weight,
    );
  };

  for (let i = 0; i <= LENGTH_SEGMENTS; i++) {
    const t = i / LENGTH_SEGMENTS;
    evalCenter(t, _center);
    const tPrev = Math.max(0, t - 0.02);
    const tNext = Math.min(1, t + 0.02);
    evalCenter(tPrev, _prevCenter);
    evalCenter(tNext, _nextCenter);

    _tangent.subVectors(_nextCenter, _prevCenter).normalize();
    _binormal.crossVectors(_worldUp, _tangent).normalize();
    _radial.crossVectors(_tangent, _binormal).normalize();

    for (let j = 0; j <= RADIAL_SEGMENTS; j++) {
      const theta = (j / RADIAL_SEGMENTS) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const nx = _binormal.x * cosT + _radial.x * sinT;
      const ny = _binormal.y * cosT + _radial.y * sinT;
      const nz = _binormal.z * cosT + _radial.z * sinT;

      const idx = (i * ringVerts + j) * 3;
      posArr[idx] = _center.x + nx * radius;
      posArr[idx + 1] = _center.y + ny * radius;
      posArr[idx + 2] = _center.z + nz * radius;

      normArr[idx] = nx;
      normArr[idx + 1] = ny;
      normArr[idx + 2] = nz;
    }
  }

  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
}

export function buildRingRopes(materials: ArenaMaterials): RingRopesController {
  const group = new THREE.Group();
  group.name = 'RingRopes';

  const a = TURNBUCKLE_ANCHOR_COORD; // 2.975
  const spans: RopeSpan[] = [];
  const collarGeo = new THREE.CylinderGeometry(0.039, 0.039, 0.075, 12);

  const sides: Array<{
    side: RingSide;
    startXZ: [number, number];
    endXZ: [number, number];
    outward: THREE.Vector3;
    isAlongX: boolean;
  }> = [
    { side: 'north', startXZ: [-a, -a], endXZ: [a, -a], outward: new THREE.Vector3(0, 0, -1), isAlongX: true },
    { side: 'south', startXZ: [-a, a], endXZ: [a, a], outward: new THREE.Vector3(0, 0, 1), isAlongX: true },
    { side: 'west', startXZ: [-a, -a], endXZ: [-a, a], outward: new THREE.Vector3(-1, 0, 0), isAlongX: false },
    { side: 'east', startXZ: [a, -a], endXZ: [a, a], outward: new THREE.Vector3(1, 0, 0), isAlongX: false },
  ];

  for (const s of sides) {
    for (let level = 0; level < ARENA_CONSTANTS.ROPE_HEIGHTS.length; level++) {
      const y = ARENA_CONSTANTS.ROPE_HEIGHTS[level];
      const start = new THREE.Vector3(s.startXZ[0], y, s.startXZ[1]);
      const end = new THREE.Vector3(s.endXZ[0], y, s.endXZ[1]);
      // Top rope slightly tighter, middle/bottom subtle natural tension sag
      const sagAmount = level === 2 ? 0.011 : level === 1 ? 0.014 : 0.017;

      const { geometry, basePositions, baseNormals } = buildReusableRopeGeometry(
        start,
        end,
        ARENA_CONSTANTS.ROPE_RADIUS,
        sagAmount,
      );

      // Highlight top/middle rope contrast subtly: keep clean dark athletic tape with emerald tape collar near corners
      const ropeMesh = new THREE.Mesh(geometry, materials.ringRope);
      ropeMesh.castShadow = true;
      ropeMesh.receiveShadow = true;
      group.add(ropeMesh);

      // Emerald metallic tape collars near each turnbuckle clamp
      for (const tCollar of [0.025, 0.975]) {
        const collar = new THREE.Mesh(collarGeo, materials.turnbuckleAccent);
        collar.position.lerpVectors(start, end, tCollar);
        collar.rotation.z = s.isAlongX ? Math.PI / 2 : 0;
        collar.rotation.x = s.isAlongX ? 0 : Math.PI / 2;
        group.add(collar);
      }

      spans.push({
        side: s.side,
        level,
        start,
        end,
        outwardNormal: s.outward,
        geometry,
        basePositions,
        baseNormals,
        impactT: 0.5,
        displacement: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        sagAmount,
        dirty: false,
      });
    }
  }

  function triggerImpact(side: RingSide, level: number, t: number, impulse: THREE.Vector3) {
    for (const span of spans) {
      if (span.side === side && (level < 0 || span.level === level)) {
        span.impactT = THREE.MathUtils.clamp(t, 0.15, 0.85);
        span.velocity.add(impulse);
        span.dirty = true;
      }
    }
  }

  function update(dt: number) {
    const clampedDt = Math.min(dt, 0.033);
    const stiffness = 210;
    const damping = 7.5;

    for (const span of spans) {
      if (!span.dirty) continue;

      // Damped harmonic spring integration
      const ax = -stiffness * span.displacement.x - damping * span.velocity.x;
      const ay = -stiffness * span.displacement.y - damping * span.velocity.y;
      const az = -stiffness * span.displacement.z - damping * span.velocity.z;

      span.velocity.x += ax * clampedDt;
      span.velocity.y += ay * clampedDt;
      span.velocity.z += az * clampedDt;

      span.displacement.x += span.velocity.x * clampedDt;
      span.displacement.y += span.velocity.y * clampedDt;
      span.displacement.z += span.velocity.z * clampedDt;

      const energy = span.displacement.lengthSq() + span.velocity.lengthSq() * 0.01;
      if (energy < 1e-6) {
        span.displacement.set(0, 0, 0);
        span.velocity.set(0, 0, 0);
        const posAttr = span.geometry.getAttribute('position') as THREE.BufferAttribute;
        const normAttr = span.geometry.getAttribute('normal') as THREE.BufferAttribute;
        (posAttr.array as Float32Array).set(span.basePositions);
        (normAttr.array as Float32Array).set(span.baseNormals);
        posAttr.needsUpdate = true;
        normAttr.needsUpdate = true;
        span.dirty = false;
      } else {
        updateRopeVerticesInPlace(span);
      }
    }
  }

  function dispose() {
    collarGeo.dispose();
    for (const span of spans) {
      span.geometry.dispose();
    }
  }

  return {
    group,
    triggerImpact,
    update,
    dispose,
  };
}
