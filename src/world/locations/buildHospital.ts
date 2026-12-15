import { THREE } from '../../engine';
import { ColliderBox2D } from '../../backstage/buildBackstage';
import {
  createDetailedHospitalBed,
  createExecutiveChair,
  createStreetLight,
  createWheelchair,
} from '../DetailedProps';
import { WorldInteractionRegistry } from '../InteractionFramework';
import { RealisticMaterialLibrary, applyUV2ForAO } from '../RealisticMaterials';
import {
  createHedgeStrip,
  createMatureTree,
  createPottedPlant,
  createSculptedShrub,
} from '../RealisticVegetation';
import { ExternalLocationInstance } from './buildParkingAndStreets';

export function buildHospital(
  registry: WorldInteractionRegistry,
): ExternalLocationInstance {
  const group = new THREE.Group();
  group.name = 'Location_SportsHospital';

  const colliders: ColliderBox2D[] = [];
  const disposableGeo: THREE.BufferGeometry[] = [];
  const disposableMat: THREE.Material[] = [];
  const mats = new RealisticMaterialLibrary();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMat.push(m);
    return m;
  };

  const bounds = { minX: -34, maxX: 34, minZ: -28, maxZ: 24 };

  const asphaltMat = mats.get('asphaltAggregate', { repeat: [14, 12] });
  const sidewalkMat = mats.get('sidewalkPaver', { repeat: [12, 4] });
  const clinicalFloorMat = mats.get('ceramicTile', { repeat: [16, 8], colorTint: 0xeef6fc });
  const clinicalWallMat = mats.get('paintedPlaster', { repeat: [6, 2], colorTint: 0xdbeafe });
  const exteriorBrickMat = mats.get('brickFacade', { repeat: [8, 2], colorTint: 0x94a3b8 });
  const concreteMat = mats.get('concreteWeathered', { repeat: [6, 2] });
  const walnutMat = mats.get('woodWalnut', { repeat: [2, 1] });
  const steelMat = mats.get('brushedSteel');
  const darkMetal = mats.get('darkPowderMetal');
  const glassMat = mats.get('tintedGlass', { colorTint: 0xbae6fd, opacity: 0.42 });
  const fabricBlueMat = mats.get('wovenFabric', { colorTint: 0x0ea5e9 });
  const trofferMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf0f9ff }),
  );
  const medicalGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.8 }),
  );
  const emeraldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.6 }),
  );

  function addBoxCollider(cx: number, cz: number, w: number, d: number) {
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
    });
  }

  // 1. Exterior Driveway & Raised Stone Sidewalk Curb
  const drive = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.PlaneGeometry(74, 58))),
    asphaltMat,
  );
  drive.rotation.x = -Math.PI / 2;
  drive.position.set(0, 0, -2);
  drive.receiveShadow = true;
  group.add(drive);

  const walkway = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(54, 0.14, 7.2))),
    sidewalkMat,
  );
  walkway.position.set(0, 0.07, 3.6);
  walkway.receiveShadow = true;
  group.add(walkway);

  // 2. Clinical Interior Tiled Slab (X: -25..25, Z: -25..0)
  const floor = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(50, 0.14, 25))),
    clinicalFloorMat,
  );
  floor.position.set(0, 0.07, -12.5);
  floor.receiveShadow = true;
  group.add(floor);

  const addWall = (cx: number, cz: number, w: number, d: number, h = 4.6, exterior = false) => {
    const wall = new THREE.Mesh(
      applyUV2ForAO(trackGeo(new THREE.BoxGeometry(w, h, d))),
      exterior ? exteriorBrickMat : clinicalWallMat,
    );
    wall.position.set(cx, h * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Baseboard trim
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.04, 0.16, d + 0.04)),
      darkMetal,
    );
    base.position.set(cx, 0.14, cz);
    group.add(base);

    addBoxCollider(cx, cz, w, d);
  };

  // Perimeter + Glazed Front Curtain Wall + Ward Partitions
  addWall(0, -25.0, 50, 0.45, 4.8, true);
  addWall(-25.0, -12.5, 0.45, 25, 4.8, true);
  addWall(25.0, -12.5, 0.45, 25, 4.8, true);
  addWall(-14.5, 0, 21, 0.4, 4.8, true);
  addWall(14.5, 0, 21, 0.4, 4.8, true);

  // Front glass curtain wall panels flanking sliding doors
  for (const gx of [-14, -7, 7, 14]) {
    const windowPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 2.8, 0.08)), glassMat);
    windowPanel.position.set(gx, 2.2, 0.24);
    group.add(windowPanel);
  }

  // Sliding Glass Entrance Vestibule Doors (Openable!)
  for (const [did, sx, sign] of [
    ['door_hosp_entry_l', -1.8, -1],
    ['door_hosp_entry_r', 1.8, 1],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 0.14, 0.0);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 2.9, 0.09)), glassMat);
    frame.position.set(-sign * 0.87, 1.45, 0);
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.12, 0.12)), steelMat);
    rail.position.set(-sign * 0.87, 2.88, 0);
    pivot.add(frame, rail);
    pivot.rotation.y = sign * 1.15; // Propped invitingly open
    group.add(pivot);

    registry.addDoor({
      id: did,
      label: 'Hospital Automatic Entrance Door',
      zone: 'hospital',
      pivot,
      position: new THREE.Vector3(sx * 0.5, 0, 0),
      isOpen: true,
      openAngle: sign * 1.15,
      locked: false,
      collider: { minX: sx - 0.9, maxX: sx + 0.9, minZ: -0.3, maxZ: 0.3 },
      collidersRef: colliders,
    });
  }

  // Interior ICU / Exam Room Partitions
  addWall(-16.5, -11.5, 17, 0.32, 4.4);
  addWall(16.5, -11.5, 17, 0.32, 4.4);
  addWall(0, -18.2, 0.32, 13.4, 4.4);

  // Structural Ambulance Canopy + Medical Cross + Ceiling Troffer Strips
  const canopy = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(17.5, 0.48, 7.6))),
    concreteMat,
  );
  canopy.position.set(0, 4.35, 3.8);
  canopy.castShadow = true;
  group.add(canopy);
  for (const cx of [-7.6, 7.6]) {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 4.2, 12)), steelMat);
    col.position.set(cx, 2.1, 6.9);
    col.castShadow = true;
    group.add(col);
    addBoxCollider(cx, 6.9, 0.6, 0.6);
  }
  const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.55, 0.24)), medicalGlowMat);
  crossH.position.set(0, 4.95, 7.62);
  const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 1.9, 0.24)), medicalGlowMat);
  crossV.position.set(0, 4.95, 7.62);
  group.add(crossH, crossV);

  // Ceiling LED Medical Troffer Panels inside Lobby & Wards
  for (const [lx, lz] of [
    [-12, -6],
    [0, -6],
    [12, -6],
    [-12, -18],
    [12, -18],
  ] as const) {
    const troffer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.06, 1.1)), trofferMat);
    troffer.position.set(lx, 4.5, lz);
    group.add(troffer);
  }

  // 3. Triage Reception Counter + Glass Partition + Monitors
  const recDesk = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(5.6, 1.08, 1.15))),
    walnutMat,
  );
  recDesk.position.set(0, 0.61, -4.8);
  recDesk.castShadow = true;
  group.add(recDesk);
  const recCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 0.08, 1.32)), clinicalFloorMat);
  recCounter.position.set(0, 1.16, -4.8);
  const recGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.72, 0.04)), glassMat);
  recGlass.position.set(0, 1.56, -4.32);
  group.add(recCounter, recGlass);
  for (const mx of [-1.4, 1.4]) {
    const mon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.34, 0.05)), darkMetal);
    mon.position.set(mx, 1.38, -4.88);
    group.add(mon);
  }
  addBoxCollider(0, -4.8, 5.8, 1.35);

  registry.addStation({
    id: 'station_hospital_triage',
    label: 'Hospital Medical Clearance & Recovery',
    zone: 'hospital',
    position: new THREE.Vector3(0, 0, -3.2),
    kind: 'medical_station',
    inspectTitle: 'Metro Sports Medical Center',
    inspectBody:
      'Orthopedic scan & athletic recovery complete. Full ring clearance restored (100% HP & Stamina).',
  });

  // 4. Waiting Room Beam Seating + Swivel Triage Chair + Wheelchair
  for (const wx of [-12.5, -10.0, 10.0, 12.5]) {
    const chair = new THREE.Group();
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.42, 0.55)), steelMat);
    leg.position.y = 0.21;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.09, 0.62)), fabricBlueMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.56, 0.09)), fabricBlueMat);
    back.position.set(0, 0.74, -0.26);
    chair.add(leg, seat, back);
    chair.position.set(wx, 0.14, -2.2);
    group.add(chair);

    registry.addSeat({
      id: `seat_hosp_wait_${wx}`,
      label: 'Waiting Room Chair',
      zone: 'hospital',
      seatPos: new THREE.Vector3(wx, 0.14, -2.2),
      seatYaw: 0,
      seatKind: 'chair',
    });
  }

  const triageChair = createExecutiveChair({ mats, trackGeo, trackMat });
  triageChair.position.set(0, 0.14, -6.1);
  group.add(triageChair);

  const wheelchair = createWheelchair({ mats, trackGeo, trackMat });
  wheelchair.position.set(-6.5, 0.14, -3.0);
  wheelchair.rotation.y = 0.45;
  group.add(wheelchair);

  // 5. Detailed ICU & Recovery Beds with IV Poles & ECG Monitors
  const propCtx = { mats, trackGeo, trackMat };
  const vegCtx = { mats, trackGeo, trackMat };

  const placeHospitalBed = (bx: number, bz: number, idSuffix: string) => {
    const bed = createDetailedHospitalBed(propCtx);
    bed.position.set(bx, 0.14, bz);
    bed.rotation.y = Math.PI * 0.5;
    group.add(bed);
    addBoxCollider(bx, bz, 2.2, 1.15);

    registry.addSeat({
      id: `seat_hosp_bed_${idSuffix}`,
      label: 'Hospital Recovery Bed',
      zone: 'hospital',
      seatPos: new THREE.Vector3(bx, 0.45, bz),
      seatYaw: Math.PI / 2,
      seatKind: 'bed',
    });
  };

  placeHospitalBed(-16.5, -18.5, 'ward_a1');
  placeHospitalBed(-7.8, -18.5, 'ward_a2');
  placeHospitalBed(7.8, -18.5, 'ward_b1');
  placeHospitalBed(16.5, -18.5, 'ward_b2');

  // Hinged Ward Doors
  for (const [did, dlabel, dx] of [
    ['door_hosp_ward_a', 'Orthopedic Recovery Ward Door', -4.5],
    ['door_hosp_ward_b', 'Trauma ICU Door', 4.5],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(dx - 0.9, 0.14, -11.5);
    const leaf = new THREE.Mesh(
      applyUV2ForAO(trackGeo(new THREE.BoxGeometry(1.8, 2.9, 0.1))),
      walnutMat,
    );
    leaf.position.set(0.9, 1.45, 0);
    const visionGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.9, 0.12)), glassMat);
    visionGlass.position.set(1.25, 1.75, 0);
    pivot.add(leaf, visionGlass);
    pivot.rotation.y = Math.PI * 0.46;
    group.add(pivot);
    registry.addDoor({
      id: did,
      label: dlabel,
      zone: 'hospital',
      pivot,
      position: new THREE.Vector3(dx, 0, -11.5),
      isOpen: true,
      openAngle: Math.PI * 0.46,
      locked: false,
      collider: { minX: dx - 1.0, maxX: dx + 1.0, minZ: -11.8, maxZ: -11.2 },
      collidersRef: colliders,
    });
  }

  // 6. Organic Courtyard Trees, Hedges, Potted Plants & Streetlights
  for (const [px, pz] of [
    [-20, 2.2],
    [20, 2.2],
    [-4.8, -1.4],
    [4.8, -1.4],
  ] as const) {
    const plant = createPottedPlant(vegCtx, 1.05);
    plant.position.set(px, 0.14, pz);
    group.add(plant);
  }

  for (const hx of [-15.5, 15.5]) {
    const hedge = createHedgeStrip(vegCtx, 7.5, 0.85, true);
    hedge.position.set(hx, 0.14, 6.8);
    group.add(hedge);
    addBoxCollider(hx, 6.8, 7.7, 0.9);
  }

  for (const [tx, tz, sc] of [
    [-26, 7.5, 1.15],
    [26, 7.5, 1.1],
    [-26, 17, 1.2],
    [26, 17, 1.2],
  ] as const) {
    const tree = createMatureTree(vegCtx, sc);
    tree.position.set(tx, 0, tz);
    group.add(tree);
    addBoxCollider(tx, tz, 0.85, 0.85);
    const shrub = createSculptedShrub(vegCtx, 0.7);
    shrub.position.set(tx + (tx < 0 ? 1.4 : -1.4), 0, tz);
    group.add(shrub);
  }

  for (const [lx, ry] of [
    [-21, 0],
    [21, Math.PI],
  ] as const) {
    const light = createStreetLight(propCtx, 5.4);
    light.position.set(lx, 0.14, 7.2);
    light.rotation.y = ry;
    group.add(light);
  }

  // Return Portal to City Streets
  const portalStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.18, 1.0)), emeraldMat);
  portalStrip.position.set(0, 0.09, 20.5);
  group.add(portalStrip);
  registry.addStation({
    id: 'portal_hospital_to_streets',
    label: 'Drive / Walk West -> Arena Parking & City Streets',
    zone: 'hospital',
    position: new THREE.Vector3(0, 0, 20.0),
    kind: 'portal',
    portalTargetZone: 'parking_streets',
    portalSpawn: new THREE.Vector3(41.0, 0.02, 22.0),
  });

  // Clean Bright Clinical Lighting
  const dir = new THREE.DirectionalLight(0xf0f9ff, 1.8);
  dir.position.set(16, 28, 18);
  group.add(dir);
  for (const [lx, lz] of [
    [0, -5],
    [-12, -18],
    [12, -18],
  ] as const) {
    const pt = new THREE.PointLight(0xe0f2fe, 24, 24, 1.4);
    pt.position.set(lx, 3.8, lz);
    group.add(pt);
  }

  return {
    group,
    bounds,
    colliders,
    parkingBays: [
      { label: 'ER Medical Bay 1', x: -16, z: 11, radius: 2.5 },
      { label: 'ER Medical Bay 2', x: 16, z: 11, radius: 2.5 },
    ],
    defaultSpawn: new THREE.Vector3(0, 0.02, 16.5),
    vehicleSpawn: { position: new THREE.Vector3(-10, 0, 12.0), rotationY: Math.PI * 0.5 },
    showcaseCars: [],
    resolveMovementCollision: (pos, radius) => {
      pos.x = THREE.MathUtils.clamp(pos.x, bounds.minX + 1, bounds.maxX - 1);
      pos.z = THREE.MathUtils.clamp(pos.z, bounds.minZ + 1, bounds.maxZ - 1);
      for (const c of colliders) {
        const cx = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
        const cz = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < radius * radius && dSq > 1e-6) {
          const d = Math.sqrt(dSq);
          pos.x += (dx / d) * (radius - d);
          pos.z += (dz / d) * (radius - d);
        }
      }
    },
    dispose: () => {
      mats.dispose();
      for (const g of disposableGeo) g.dispose();
      for (const m of disposableMat) m.dispose();
    },
  };
}
