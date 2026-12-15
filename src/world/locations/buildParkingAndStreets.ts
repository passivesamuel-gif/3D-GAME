import { THREE } from '../../engine';
import { ColliderBox2D } from '../../backstage/buildBackstage';
import { createStreetLight } from '../DetailedProps';
import { WorldInteractionRegistry } from '../InteractionFramework';
import { RealisticMaterialLibrary, applyUV2ForAO } from '../RealisticMaterials';
import {
  createHedgeStrip,
  createMatureTree,
  createPalmTree,
} from '../RealisticVegetation';

export interface ExternalLocationInstance {
  group: THREE.Group;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ColliderBox2D[];
  parkingBays: Array<{ label: string; x: number; z: number; radius: number }>;
  defaultSpawn: THREE.Vector3;
  vehicleSpawn: { position: THREE.Vector3; rotationY: number };
  showcaseCars: Array<{ specId: string; paintIndex: number; x: number; z: number; yaw: number; owner: string }>;
  resolveMovementCollision: (pos: THREE.Vector3, radius: number) => void;
  dispose: () => void;
}

export function buildParkingAndStreets(
  registry: WorldInteractionRegistry,
): ExternalLocationInstance {
  const group = new THREE.Group();
  group.name = 'Location_ParkingAndStreets';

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

  const asphaltMat = mats.get('asphaltAggregate', { repeat: [22, 18] });
  const concreteMat = mats.get('concreteWeathered', { repeat: [8, 6] });
  const sidewalkMat = mats.get('sidewalkPaver', { repeat: [24, 2] });
  const brickMat = mats.get('brickFacade', { repeat: [4, 4] });
  const steelMat = mats.get('brushedSteel');
  const darkMetal = mats.get('darkPowderMetal');
  const glassMat = mats.get('tintedGlass', { colorTint: 0x93c5fd, opacity: 0.45 });
  const lineYellowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  const lineWhiteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.8 }),
  );
  const lampHeadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xfef3c7, emissiveIntensity: 2.0 }),
  );

  const bounds = { minX: -52, maxX: 52, minZ: -34, maxZ: 46 };

  function addBoxCollider(cx: number, cz: number, w: number, d: number) {
    colliders.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
    });
  }

  // 1. Textured Asphalt Ground + Stone Sidewalks + Curbs
  const ground = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.PlaneGeometry(116, 90))),
    asphaltMat,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 6);
  ground.receiveShadow = true;
  group.add(ground);

  const sidewalk = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(106, 0.15, 4.4))),
    sidewalkMat,
  );
  sidewalk.position.set(0, 0.075, 10.6);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const southSidewalk = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(106, 0.15, 4.0))),
    sidewalkMat,
  );
  southSidewalk.position.set(0, 0.075, 33.4);
  southSidewalk.receiveShadow = true;
  group.add(southSidewalk);

  // 2. Arena Exterior Architecture & Loading Zone Portal
  const arenaExterior = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(14, 11.5, 30))),
    darkMetal,
  );
  arenaExterior.position.set(-39, 5.75, -10);
  arenaExterior.castShadow = true;
  arenaExterior.receiveShadow = true;
  group.add(arenaExterior);
  addBoxCollider(-39, -10, 14, 30);

  // Architectural Ribbing on Arena Exterior
  for (let rz = -22; rz <= 2; rz += 4) {
    const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 11.5, 0.5)), steelMat);
    fin.position.set(-31.9, 5.75, rz);
    group.add(fin);
  }

  const bayCanopy = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(5.6, 0.42, 8.2))),
    concreteMat,
  );
  bayCanopy.position.set(-29.5, 4.4, -4);
  group.add(bayCanopy);
  const bayShutter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 3.8, 5.6)), emeraldGlowMat);
  bayShutter.position.set(-31.9, 1.9, -4);
  group.add(bayShutter);

  registry.addStation({
    id: 'portal_parking_to_backstage',
    label: 'Enter Arena Loading Bay -> Backstage Complex',
    zone: 'parking_streets',
    position: new THREE.Vector3(-29.6, 0, -4.0),
    kind: 'portal',
    portalTargetZone: 'arena_backstage',
    portalSpawn: new THREE.Vector3(38.0, 0.01, -53.0),
  });

  // 3. Covered Multi-Bay Concrete Parking Structure (Structural Beams, Pillars, Drainage Grates, Dome Cams)
  const garageFloor = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.PlaneGeometry(31, 20.5))),
    concreteMat,
  );
  garageFloor.rotation.x = -Math.PI / 2;
  garageFloor.position.set(-11, 0.016, -18);
  garageFloor.receiveShadow = true;
  group.add(garageFloor);

  const garageRoof = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(31, 0.55, 20.5))),
    concreteMat,
  );
  garageRoof.position.set(-11, 4.65, -18);
  garageRoof.castShadow = true;
  garageRoof.receiveShadow = true;
  group.add(garageRoof);

  // Structural Overhead Beams + Bollards + Columns
  for (const px of [-24, -14, -4, 3.2]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.45, 20)), steelMat);
    beam.position.set(px, 4.18, -18);
    group.add(beam);

    for (const pz of [-26, -10]) {
      const pillar = new THREE.Mesh(
        applyUV2ForAO(trackGeo(new THREE.BoxGeometry(0.68, 4.45, 0.68))),
        concreteMat,
      );
      pillar.position.set(px, 2.22, pz);
      pillar.castShadow = true;
      group.add(pillar);
      addBoxCollider(px, pz, 0.74, 0.74);

      // Yellow corner bumper guard
      const guard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.9, 0.74)), lineYellowMat);
      guard.position.set(px, 0.5, pz);
      group.add(guard);
    }
  }

  for (const lx of [-19, -9, 0]) {
    const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.08, 0.3)), lampHeadMat);
    led.position.set(lx, 4.3, -18);
    group.add(led);
  }

  // Drainage Grates
  for (const dx of [-18, -6, 16, 28]) {
    const grate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.025, 0.45)), darkMetal);
    grate.position.set(dx, 0.018, -10.2);
    group.add(grate);
  }

  // Marked Parking Bays & Concrete Wheel Stops
  const parkingBays: Array<{ label: string; x: number; z: number; radius: number }> = [];
  const lineGeo = trackGeo(new THREE.PlaneGeometry(0.14, 5.2));
  const stopGeo = trackGeo(new THREE.BoxGeometry(2.25, 0.14, 0.24));

  const addParkingRow = (prefix: string, xs: number[], zCenter: number, facingNorth: boolean) => {
    for (let i = 0; i < xs.length; i++) {
      const bx = xs[i];
      parkingBays.push({ label: `${prefix} ${i + 1}`, x: bx, z: zCenter, radius: 2.3 });
      const leftLine = new THREE.Mesh(lineGeo, lineYellowMat);
      leftLine.rotation.x = -Math.PI / 2;
      leftLine.position.set(bx - 1.75, 0.024, zCenter);
      group.add(leftLine);

      if (i === xs.length - 1) {
        const rightLine = new THREE.Mesh(lineGeo, lineYellowMat);
        rightLine.rotation.x = -Math.PI / 2;
        rightLine.position.set(bx + 1.75, 0.024, zCenter);
        group.add(rightLine);
      }

      const bumper = new THREE.Mesh(stopGeo, concreteMat);
      bumper.position.set(bx, 0.07, zCenter + (facingNorth ? -2.3 : 2.3));
      group.add(bumper);
    }
  };

  addParkingRow('Garage VIP', [-21, -16.5, -12, -7.5, -3], -23.5, true);
  addParkingRow('Outdoor Lot', [11, 15.5, 20, 24.5, 29, 33.5], -16.0, true);
  addParkingRow('Superstar Row', [11, 15.5, 20, 24.5], -3.0, false);

  // 4. Glazed Guard Security Booth & Automated Gate Arm
  const guardBase = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(2.6, 1.1, 2.2))),
    brickMat,
  );
  guardBase.position.set(1.5, 0.55, 8.5);
  const guardGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 1.25, 2.05)), glassMat);
  guardGlass.position.set(1.5, 1.72, 8.5);
  const guardRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.25, 2.5)), darkMetal);
  guardRoof.position.set(1.5, 2.48, 8.5);
  group.add(guardBase, guardGlass, guardRoof);
  addBoxCollider(1.5, 8.5, 2.7, 2.3);

  const gateBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 1.1, 0.45)), emeraldGlowMat);
  gateBase.position.set(3.4, 0.55, 8.5);
  const gateArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.1, 0.12)), lineYellowMat);
  gateArm.position.set(5.4, 1.55, 8.5);
  gateArm.rotation.z = 0.55;
  group.add(gateBase, gateArm);

  registry.addStation({
    id: 'station_gate_security',
    label: 'Check Security Gate Dispatch',
    zone: 'parking_streets',
    position: new THREE.Vector3(2.8, 0, 10.6),
    kind: 'security_cam',
    inspectTitle: 'Arena Gate Checkpoint',
    inspectBody:
      'VIP vehicle lanes open. Register local .glb/.fbx vehicles inside Garage to drive West to Hotel & Café or East to Sports Hospital.',
  });

  // 5. Boulevard Markings & Crosswalks
  const roadStripGeo = trackGeo(new THREE.PlaneGeometry(3.2, 0.22));
  for (let rx = -46; rx <= 46; rx += 6.5) {
    const dash = new THREE.Mesh(roadStripGeo, lineYellowMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(rx, 0.022, 22.0);
    group.add(dash);
  }
  const edgeLineGeo = trackGeo(new THREE.PlaneGeometry(102, 0.18));
  for (const rz of [14.0, 30.0]) {
    const edge = new THREE.Mesh(edgeLineGeo, lineWhiteMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.022, rz);
    group.add(edge);
  }
  // Pedestrian crosswalk bars near gate
  const cwGeo = trackGeo(new THREE.PlaneGeometry(0.55, 2.6));
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(cwGeo, lineWhiteMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(8.0 + i * 1.1, 0.024, 15.5);
    group.add(bar);
  }

  // 6. Detailed Multi-Story City Buildings South of Boulevard (Brick + Recessed Glazing + Cornices)
  for (let bx = -44; bx <= 44; bx += 14.5) {
    const h = 11 + ((Math.abs(bx) * 3) % 9);
    const bldg = new THREE.Mesh(
      applyUV2ForAO(trackGeo(new THREE.BoxGeometry(11.5, h, 8.5))),
      brickMat,
    );
    bldg.position.set(bx, h * 0.5, 41.0);
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    group.add(bldg);

    // Ground floor storefront glass + awning + roof parapet
    const storefront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 3.0, 0.15)), glassMat);
    storefront.position.set(bx, 1.6, 36.7);
    const roofCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.45, 9.0)), concreteMat);
    roofCap.position.set(bx, h + 0.2, 41.0);
    group.add(storefront, roofCap);

    addBoxCollider(bx, 41.0, 11.6, 8.6);
  }

  const propCtx = { mats, trackGeo, trackMat };
  const vegCtx = { mats, trackGeo, trackMat };

  // 7. Gooseneck LED Streetlights along Boulevard
  for (const lx of [-40, -24, -8, 8, 24, 40]) {
    const nLight = createStreetLight(propCtx, 5.8);
    nLight.position.set(lx, 0.15, 11.8);
    nLight.rotation.y = Math.PI * 0.5;
    group.add(nLight);

    const sLight = createStreetLight(propCtx, 5.8);
    sLight.position.set(lx, 0.15, 32.0);
    sLight.rotation.y = -Math.PI * 0.5;
    group.add(sLight);
  }

  // 8. Organic Multi-Part Trees & Landscaped Hedges along Boulevards (Zero geometric cones/balls!)
  const boulevardTrees: Array<[number, number, 'mature' | 'palm']> = [
    [-20, 11.5, 'mature'],
    [-6, 11.5, 'palm'],
    [14, 11.5, 'mature'],
    [28, 11.5, 'palm'],
    [42, -22, 'mature'],
    [42, -8, 'mature'],
    [42, 6, 'palm'],
  ];
  for (const [tx, tz, kind] of boulevardTrees) {
    const tree = kind === 'palm' ? createPalmTree(vegCtx, 5.4) : createMatureTree(vegCtx, 1.1);
    tree.position.set(tx, 0.15, tz);
    group.add(tree);
    addBoxCollider(tx, tz, 0.75, 0.75);
  }

  const medianHedge = createHedgeStrip(vegCtx, 10.0, 0.75, true);
  medianHedge.position.set(22, 0, -9.2);
  group.add(medianHedge);
  addBoxCollider(22, -9.2, 10.2, 0.85);

  // 9. Avenue Portals to Superstar Hotel/Café (West) and Sports Hospital (East)
  const buildPortalArch = (x: number, z: number, colorHex: number) => {
    const arch = new THREE.Group();
    const mat = trackMat(
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.6 }),
    );
    for (const pz of [-5.5, 5.5]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 5.0, 0.6)), mat);
      col.position.set(0, 2.5, pz);
      arch.add(col);
    }
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.6, 11.6)), mat);
    bar.position.set(0, 5.1, 0);
    arch.add(bar);
    arch.position.set(x, 0, z);
    group.add(arch);
  };

  buildPortalArch(-46.5, 22.0, 0xf59e0b);
  registry.addStation({
    id: 'portal_streets_to_hotel',
    label: 'Travel West -> Superstar Hotel & Café',
    zone: 'parking_streets',
    position: new THREE.Vector3(-45.0, 0, 22.0),
    kind: 'portal',
    portalTargetZone: 'hotel_cafe',
    portalSpawn: new THREE.Vector3(0, 0.02, 16.5),
  });

  buildPortalArch(46.5, 22.0, 0x38bdf8);
  registry.addStation({
    id: 'portal_streets_to_hospital',
    label: 'Travel East -> Metro Sports Hospital',
    zone: 'parking_streets',
    position: new THREE.Vector3(45.0, 0, 22.0),
    kind: 'portal',
    portalTargetZone: 'hospital',
    portalSpawn: new THREE.Vector3(0, 0.02, 16.5),
  });

  const dirLight = new THREE.DirectionalLight(0xf8fafc, 2.0);
  dirLight.position.set(22, 36, 18);
  group.add(dirLight);

  function resolveMovementCollision(pos: THREE.Vector3, radius: number) {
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
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }
  }

  return {
    group,
    bounds,
    colliders,
    parkingBays,
    defaultSpawn: new THREE.Vector3(-18.5, 0.02, -4.0),
    vehicleSpawn: { position: new THREE.Vector3(-11.0, 0, -4.0), rotationY: Math.PI * 0.5 },
    showcaseCars: [],
    resolveMovementCollision,
    dispose: () => {
      mats.dispose();
      for (const g of disposableGeo) g.dispose();
      for (const m of disposableMat) m.dispose();
    },
  };
}
