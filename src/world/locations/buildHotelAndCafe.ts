import { THREE } from '../../engine';
import { ColliderBox2D } from '../../backstage/buildBackstage';
import {
  createCafeTableSet,
  createExecutiveChair,
  createStreetLight,
  createTuftedSofa,
} from '../DetailedProps';
import { WorldInteractionRegistry } from '../InteractionFramework';
import { RealisticMaterialLibrary, applyUV2ForAO } from '../RealisticMaterials';
import {
  createHedgeStrip,
  createPalmTree,
  createPottedPlant,
} from '../RealisticVegetation';
import { ExternalLocationInstance } from './buildParkingAndStreets';

export function buildHotelAndCafe(
  registry: WorldInteractionRegistry,
): ExternalLocationInstance {
  const group = new THREE.Group();
  group.name = 'Location_HotelAndCafe';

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

  const bounds = { minX: -34, maxX: 34, minZ: -26, maxZ: 24 };

  const asphaltMat = mats.get('asphaltAggregate', { repeat: [14, 12] });
  const paverMat = mats.get('sidewalkPaver', { repeat: [12, 4] });
  const marbleFloorMat = mats.get('ceramicTile', { repeat: [10, 8], colorTint: 0xe7e0d2 });
  const hotelWallMat = mats.get('brickFacade', { repeat: [8, 2], colorTint: 0x6b5b4f });
  const warmWoodMat = mats.get('woodWalnut', { repeat: [3, 1] });
  const oakMat = mats.get('woodOak', { repeat: [2, 1] });
  const cafeTileMat = mats.get('ceramicTile', { repeat: [8, 8], colorTint: 0x7c5c43 });
  const glassMat = mats.get('tintedGlass', { colorTint: 0xfde68a, opacity: 0.34 });
  const steelMat = mats.get('brushedSteel');
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.88 }),
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.6 }),
  );
  const portalMat = trackMat(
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

  // Driveway & Stone Promenade Sidewalk
  const driveway = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.PlaneGeometry(74, 56))),
    asphaltMat,
  );
  driveway.rotation.x = -Math.PI / 2;
  driveway.position.set(0, 0, -1);
  driveway.receiveShadow = true;
  group.add(driveway);

  const promenade = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(56, 0.14, 7.6))),
    paverMat,
  );
  promenade.position.set(0, 0.07, 1.8);
  promenade.receiveShadow = true;
  group.add(promenade);

  // Hotel Marble Lobby & Café Terrazzo Floors
  const lobbyFloor = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(28, 0.14, 22))),
    marbleFloorMat,
  );
  lobbyFloor.position.set(-12, 0.07, -13);
  lobbyFloor.receiveShadow = true;
  group.add(lobbyFloor);

  const cafeFloor = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(22, 0.14, 22))),
    cafeTileMat,
  );
  cafeFloor.position.set(13, 0.07, -13);
  cafeFloor.receiveShadow = true;
  group.add(cafeFloor);

  const addWall = (cx: number, cz: number, w: number, d: number, h = 4.8) => {
    const wall = new THREE.Mesh(
      applyUV2ForAO(trackGeo(new THREE.BoxGeometry(w, h, d))),
      hotelWallMat,
    );
    wall.position.set(cx, h * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    addBoxCollider(cx, cz, w, d);
  };
  addWall(-1, -24.0, 50, 0.45);
  addWall(-26.0, -13.0, 0.45, 22);
  addWall(24.0, -13.0, 0.45, 22);
  addWall(2.0, -16.5, 0.35, 15);

  // Front architectural columns, glazed bay windows & canvas cafe awning
  for (const px of [-24, -16, -8, 2, 10, 18, 23.5]) {
    addWall(px, -2.0, 0.65, 0.65, 4.8);
  }
  for (const gx of [-20, -4, 6, 20.5]) {
    const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 3.4, 0.08)), glassMat);
    pane.position.set(gx, 2.0, -2.0);
    group.add(pane);
  }

  const awning = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(50, 0.38, 3.8))),
    warmWoodMat,
  );
  awning.position.set(-1, 4.7, -1.2);
  awning.castShadow = true;
  group.add(awning);

  const propCtx = { mats, trackGeo, trackMat };
  const vegCtx = { mats, trackGeo, trackMat };

  // --- Hotel Lobby Furnishings ---
  const concierge = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(5.2, 1.08, 1.15))),
    warmWoodMat,
  );
  concierge.position.set(-12, 0.61, -20.5);
  concierge.castShadow = true;
  group.add(concierge);
  const conciergeTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.08, 1.3)), marbleFloorMat);
  conciergeTop.position.set(-12, 1.16, -20.5);
  group.add(conciergeTop);
  addBoxCollider(-12, -20.5, 5.4, 1.3);

  const conciergeChair = createExecutiveChair(propCtx);
  conciergeChair.position.set(-12, 0.14, -21.8);
  group.add(conciergeChair);

  registry.addStation({
    id: 'station_hotel_concierge',
    label: 'Speak with Hotel VIP Concierge',
    zone: 'hotel_cafe',
    position: new THREE.Vector3(-12, 0, -18.5),
    kind: 'computer',
    inspectTitle: 'APEX Superstar Hotel Suite',
    inspectBody:
      'Penthouse suite reserved. Several roster rivals were spotted meeting at the adjoining Street Café patio.',
  });

  // Tufted Leather Lounge Sofas
  for (const [sx, sz, yaw] of [
    [-20, -12, Math.PI / 2],
    [-4, -12, -Math.PI / 2],
  ] as const) {
    const sofa = createTuftedSofa(propCtx, 2.5, 0x2c221e);
    sofa.position.set(sx, 0.14, sz);
    sofa.rotation.y = yaw;
    group.add(sofa);
    addBoxCollider(sx, sz, 1.2, 2.6);

    registry.addSeat({
      id: `seat_hotel_sofa_${sx}`,
      label: 'Hotel Lounge Sofa',
      zone: 'hotel_cafe',
      seatPos: new THREE.Vector3(sx + (yaw > 0 ? 0.85 : -0.85), 0.14, sz),
      seatYaw: yaw,
      seatKind: 'sofa',
    });
  }

  // Tiered Brass Chandelier
  const chGroup = new THREE.Group();
  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8)), goldTrimMat);
  stem.position.y = 0.5;
  const ring1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.1, 0.05, 8, 24)), warmGlowMat);
  ring1.rotation.x = Math.PI * 0.5;
  const ring2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.65, 0.04, 8, 20)), warmGlowMat);
  ring2.rotation.x = Math.PI * 0.5;
  ring2.position.y = -0.35;
  chGroup.add(stem, ring1, ring2);
  chGroup.position.set(-12, 4.4, -12);
  group.add(chGroup);

  // Brass Hinged VIP Elevator Door
  const elevPivot = new THREE.Group();
  elevPivot.position.set(-20.8, 0.14, -23.6);
  const elevDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 2.75, 0.12)), goldTrimMat);
  elevDoor.position.set(0.8, 1.38, 0);
  elevPivot.add(elevDoor);
  group.add(elevPivot);
  registry.addDoor({
    id: 'door_hotel_penthouse',
    label: 'VIP Penthouse Elevator',
    zone: 'hotel_cafe',
    pivot: elevPivot,
    position: new THREE.Vector3(-20, 0, -23.4),
    isOpen: false,
    openAngle: Math.PI * 0.45,
    locked: false,
    collider: { minX: -21, maxX: -19, minZ: -23.8, maxZ: -23.2 },
    collidersRef: colliders,
  });

  // --- Street Café & Outdoor Patio ---
  const espressoBar = new THREE.Mesh(
    applyUV2ForAO(trackGeo(new THREE.BoxGeometry(5.8, 1.08, 1.1))),
    warmWoodMat,
  );
  espressoBar.position.set(13, 0.61, -20.5);
  espressoBar.castShadow = true;
  const espressoMach = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.45, 0.45)), steelMat);
  espressoMach.position.set(13, 1.38, -20.6);
  group.add(espressoBar, espressoMach);
  addBoxCollider(13, -20.5, 5.8, 1.15);

  // Indoor & Outdoor Café Umbrella Bistro Sets
  for (const [tx, tz, umbrella] of [
    [8, -12, 0x065f46],
    [16, -12, 0x065f46],
    [8, 1.8, 0x047857],
    [16, 1.8, 0x047857],
  ] as const) {
    if (tz > 0) {
      const set = createCafeTableSet(propCtx, umbrella);
      set.position.set(tx, 0.14, tz);
      group.add(set);
    } else {
      const tbl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 16)), oakMat);
      tbl.position.set(tx, 0.88, tz);
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.24, 0.74, 10)), steelMat);
      ped.position.set(tx, 0.51, tz);
      group.add(tbl, ped);
    }
    addBoxCollider(tx, tz, 1.25, 1.25);

    registry.addSeat({
      id: `seat_cafe_table_${tx}_${tz}`,
      label: 'Café Bistro Chair',
      zone: 'hotel_cafe',
      seatPos: new THREE.Vector3(tx, 0.14, tz + 0.98),
      seatYaw: Math.PI,
      seatKind: 'chair',
    });
  }

  // Interactive Espresso Cup on patio table
  const cupGroup = new THREE.Group();
  const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.045, 0.14, 10)), warmGlowMat);
  cup.position.y = 0.07;
  cupGroup.add(cup);
  cupGroup.position.set(8, 0.92, 1.8);
  group.add(cupGroup);
  registry.addCarryProp({
    id: 'prop_cafe_espresso',
    label: 'Double Espresso Cup',
    kind: 'coffee',
    zone: 'hotel_cafe',
    mesh: cupGroup,
    position: new THREE.Vector3(8, 0.92, 1.8),
    velocity: new THREE.Vector3(),
    restY: 0.92,
    carriedByActorId: null,
  });

  // Organic Palm Trees, Hedges, Potted Plants & Streetlights
  for (const [px, pz] of [
    [-25, 4.4],
    [-11, 4.4],
    [1.5, 4.4],
    [22.5, 4.4],
  ] as const) {
    const palm = createPalmTree(vegCtx, 5.2);
    palm.position.set(px, 0.14, pz);
    group.add(palm);
    addBoxCollider(px, pz, 0.7, 0.7);
  }

  for (const [px, pz] of [
    [-23, -19],
    [-1.5, -19],
    [4.5, -5.5],
  ] as const) {
    const pot = createPottedPlant(vegCtx, 1.1);
    pot.position.set(px, 0.14, pz);
    group.add(pot);
  }

  const patioHedge = createHedgeStrip(vegCtx, 14.0, 0.78, true);
  patioHedge.position.set(12.5, 0.14, 5.1);
  group.add(patioHedge);
  addBoxCollider(12.5, 5.1, 14.2, 0.85);

  for (const [lx, ry] of [
    [-19, 0],
    [0, 0],
    [21, Math.PI],
  ] as const) {
    const sl = createStreetLight(propCtx, 5.4);
    sl.position.set(lx, 0.14, 5.2);
    sl.rotation.y = ry;
    group.add(sl);
  }

  // Portal Return to City Streets & Arena Parking
  const returnGate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.18, 1.0)), portalMat);
  returnGate.position.set(0, 0.09, 20.5);
  group.add(returnGate);
  registry.addStation({
    id: 'portal_hotel_to_streets',
    label: 'Drive / Walk East -> Arena Parking & City Streets',
    zone: 'hotel_cafe',
    position: new THREE.Vector3(0, 0, 20.0),
    kind: 'portal',
    portalTargetZone: 'parking_streets',
    portalSpawn: new THREE.Vector3(-41.0, 0.02, 22.0),
  });

  // Warm Hotel Lighting
  const dir = new THREE.DirectionalLight(0xfde68a, 1.6);
  dir.position.set(-14, 24, 18);
  group.add(dir);
  for (const [lx, lz] of [
    [-12, -12],
    [13, -12],
    [12, 2],
  ] as const) {
    const pt = new THREE.PointLight(0xfbbf24, 22, 22, 1.4);
    pt.position.set(lx, 3.8, lz);
    group.add(pt);
  }

  return {
    group,
    bounds,
    colliders,
    parkingBays: [
      { label: 'Hotel Valet 1', x: -16, z: 10, radius: 2.5 },
      { label: 'Hotel Valet 2', x: -8, z: 10, radius: 2.5 },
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
