import { THREE } from '../engine';
import { ArenaMaterials } from '../arena/materials';
import {
  createDetailedHospitalBed,
  createDumbbellRack,
  createExecutiveChair,
  createExecutiveDesk,
  createStudioCameraRig,
  createTreadmill,
  createTuftedSofa,
} from '../world/DetailedProps';
import {
  CarryPropKind,
  WorldInteractionRegistry,
} from '../world/InteractionFramework';
import { RealisticMaterialLibrary, applyUV2ForAO } from '../world/RealisticMaterials';
import { createPottedPlant } from '../world/RealisticVegetation';

export type BackstageRoomId =
  | 'arena_stage_tunnel'
  | 'gorilla_prep'
  | 'main_corridor'
  | 'player_locker'
  | 'rival_locker'
  | 'general_locker'
  | 'interview_area'
  | 'gm_office'
  | 'booking_office'
  | 'training_gym'
  | 'medical_room'
  | 'production_control'
  | 'security_office'
  | 'promoter_office'
  | 'commentary_room'
  | 'loading_zone';

export interface BackstageRoomDef {
  id: BackstageRoomId;
  name: string;
  description: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawnPoint: THREE.Vector3;
}

export interface ColliderBox2D {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface InteractiveProp {
  id: string;
  label: string;
  roomId: BackstageRoomId;
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  radius: number;
  breakable: boolean;
  broken: boolean;
  actionType:
    | 'none'
    | 'booking_terminal'
    | 'gm_desk'
    | 'interview_mic'
    | 'medical_table'
    | 'training_bag'
    | 'gorilla_portal';
}

export interface BackstageSystem {
  group: THREE.Group;
  rooms: BackstageRoomDef[];
  colliders: ColliderBox2D[];
  props: InteractiveProp[];
  getRoomAt: (x: number, z: number) => BackstageRoomDef | null;
  resolveMovementCollision: (pos: THREE.Vector3, radius: number) => void;
  updateProps: (dt: number) => void;
  dispose: () => void;
}

export const BACKSTAGE_ROOMS: BackstageRoomDef[] = [
  {
    id: 'gorilla_prep',
    name: 'Entrance Prep (Gorilla)',
    description: 'Stage entrance tunnel, cue monitors, and pyro control.',
    bounds: { minX: -6.2, maxX: 6.2, minZ: -41.5, maxZ: -30.5 },
    spawnPoint: new THREE.Vector3(0, 0, -36.0),
  },
  {
    id: 'main_corridor',
    name: 'Main Backstage Corridor',
    description: 'Central concrete hallway connecting all backstage facilities and loading bay.',
    bounds: { minX: -41.0, maxX: 41.0, minZ: -47.5, maxZ: -41.5 },
    spawnPoint: new THREE.Vector3(0, 0, -44.5),
  },
  {
    id: 'security_office',
    name: 'Security Office',
    description: 'Arena CCTV camera command, access badges, and gate dispatch.',
    bounds: { minX: -41.0, maxX: -29.0, minZ: -41.5, maxZ: -31.0 },
    spawnPoint: new THREE.Vector3(-35.0, 0, -36.5),
  },
  {
    id: 'training_gym',
    name: 'Training & Gym Area',
    description: 'Treadmills, squat rack, dumbbells, heavy punching bag, and mirrors.',
    bounds: { minX: -29.0, maxX: -17.5, minZ: -41.5, maxZ: -31.0 },
    spawnPoint: new THREE.Vector3(-23.0, 0, -36.5),
  },
  {
    id: 'medical_room',
    name: 'Medical Room',
    description: 'Trainer exam beds, vital monitor, first-aid cabinets, and ice recovery.',
    bounds: { minX: -17.5, maxX: -6.5, minZ: -41.5, maxZ: -31.0 },
    spawnPoint: new THREE.Vector3(-12.0, 0, -36.5),
  },
  {
    id: 'production_control',
    name: 'Production Control Room',
    description: 'Live broadcast multi-monitor wall, audio faders, and replay bays.',
    bounds: { minX: 6.5, maxX: 18.0, minZ: -41.5, maxZ: -31.0 },
    spawnPoint: new THREE.Vector3(12.2, 0, -36.5),
  },
  {
    id: 'booking_office',
    name: 'Match-Booking Office',
    description: 'Official match card terminal, stipulation board, and contracts.',
    bounds: { minX: 18.0, maxX: 29.0, minZ: -41.5, maxZ: -31.0 },
    spawnPoint: new THREE.Vector3(23.5, 0, -36.5),
  },
  {
    id: 'commentary_room',
    name: 'Backstage Commentary Prep',
    description: 'Broadcast desk, dual studio headsets, monitors, and show notes.',
    bounds: { minX: 29.0, maxX: 41.0, minZ: -41.5, maxZ: -31.0 },
    spawnPoint: new THREE.Vector3(35.0, 0, -36.5),
  },
  {
    id: 'promoter_office',
    name: "Promoter's Executive Suite",
    description: 'Event promoter office with championship contracts, sofa, and show briefs.',
    bounds: { minX: -41.0, maxX: -29.0, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(-35.0, 0, -53.0),
  },
  {
    id: 'player_locker',
    name: 'Champion Locker Suite',
    description: 'Private superstar suite with sofa, vanity mirror, title belt, and gear rack.',
    bounds: { minX: -29.0, maxX: -18.0, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(-23.5, 0, -53.0),
  },
  {
    id: 'rival_locker',
    name: 'Rival Locker Room',
    description: 'Intimidating private superstar locker — high tension territory.',
    bounds: { minX: -18.0, maxX: -7.0, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(-12.5, 0, -53.0),
  },
  {
    id: 'general_locker',
    name: 'General Locker Room',
    description: 'Shared roster lockers, benches, water cooler, TV, and bathroom alcove.',
    bounds: { minX: -7.0, maxX: 6.0, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(-0.5, 0, -53.0),
  },
  {
    id: 'interview_area',
    name: 'Interview Area',
    description: 'Broadcast press backdrop, studio lights, and camera rig.',
    bounds: { minX: 6.0, maxX: 17.5, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(11.8, 0, -53.0),
  },
  {
    id: 'gm_office',
    name: 'General Manager Office',
    description: 'Authority office with arena overlook window, trophy cabinet, and contracts.',
    bounds: { minX: 17.5, maxX: 29.0, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(23.2, 0, -53.0),
  },
  {
    id: 'loading_zone',
    name: 'Arena Loading Zone & Garage Access',
    description: 'Freight bay, road cases, and roll-up bay gate leading to Parking Garage & Streets.',
    bounds: { minX: 29.0, maxX: 41.0, minZ: -59.0, maxZ: -47.5 },
    spawnPoint: new THREE.Vector3(35.0, 0, -53.0),
  },
];

function createSignCanvasTexture(
  title: string,
  subtitle: string,
  accentHex = '#10b981',
  bgHex = '#091118',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 86);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildBackstageWorld(
  materials: ArenaMaterials,
  registry?: WorldInteractionRegistry,
): BackstageSystem {
  const group = new THREE.Group();
  group.name = 'BackstageComplex';

  const colliders: ColliderBox2D[] = [];
  const props: InteractiveProp[] = [];
  const disposableTex: THREE.Texture[] = [];
  const disposableMat: THREE.Material[] = [];
  const disposableGeo: THREE.BufferGeometry[] = [];
  const wallHeight = 4.4;
  const wallThick = 0.34;

  const mats = new RealisticMaterialLibrary();
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMat.push(m);
    return m;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeo.push(g);
    return g;
  };

  const propCtx = { mats, trackGeo, trackMat };
  const vegCtx = { mats, trackGeo, trackMat };

  const bsFloorMat = mats.get('concreteWeathered', { repeat: [18, 8], colorTint: 0x525d6b });
  const bsWallMat = mats.get('paintedPlaster', { repeat: [4, 2], colorTint: 0x3b4654 });
  const rivalWallMat = mats.get('concreteWeathered', { repeat: [4, 2], colorTint: 0x262c36 });
  const woodFurnitureMat = mats.get('woodWalnut', { repeat: [2, 1] });
  const leatherMat = mats.get('creasedLeather');
  const medicalMat = mats.get('hospitalVinyl', { repeat: [4, 4] });
  const lockerMat = mats.get('brushedSteel', { colorTint: 0x475569 });
  const doorLeafMat = mats.get('woodOak', { colorTint: 0x475569 });
  const glassMat = mats.get('tintedGlass', { colorTint: 0x88c0d0, opacity: 0.36 });
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.88 }),
  );
  const gymMat = mats.get('rubberGymMat', { repeat: [4, 4] });
  const carpetMat = mats.get('carpetPlush', { repeat: [4, 4], colorTint: 0x334155 });
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.08, metalness: 0.94 }),
  );
  const redExitMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    }),
  );
  const paperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.02 }),
  );

  // 1. Main Extended Backstage Floor (X: -41..41, Z: -30.5..-59.5) + Room-Specific Floor Surfaces
  const floor = new THREE.Mesh(applyUV2ForAO(trackGeo(new THREE.PlaneGeometry(84, 30))), bsFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.01, -45.0);
  floor.receiveShadow = true;
  group.add(floor);

  const addRoomFloorInlay = (cx: number, cz: number, w: number, d: number, mat: THREE.Material) => {
    const inlay = new THREE.Mesh(applyUV2ForAO(trackGeo(new THREE.PlaneGeometry(w, d))), mat);
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.set(cx, 0.014, cz);
    inlay.receiveShadow = true;
    group.add(inlay);
  };
  addRoomFloorInlay(-23.2, -36.2, 11.2, 10.2, gymMat); // Training Gym rubber mat
  addRoomFloorInlay(-12.0, -36.2, 10.6, 10.2, medicalMat); // Medical vinyl
  addRoomFloorInlay(-23.5, -53.2, 10.6, 11.0, carpetMat); // Champion Locker plush carpet
  addRoomFloorInlay(23.2, -53.2, 11.0, 11.0, carpetMat); // GM Office carpet
  addRoomFloorInlay(-35.0, -53.2, 11.4, 11.0, carpetMat); // Promoter Suite carpet

  // Corridor emerald safety floor guide stripes across full X=-40..40 spine
  for (const cz of [-42.2, -46.8]) {
    const stripe = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(80, 0.12)), materials.emeraldEmissive);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(0, 0.016, cz);
    group.add(stripe);
  }

  // Sloped connector from Gorilla floor (Z=-34.5, Y=0.01) up into Stage Portal (Z=-29.6, Y=0.90)
  const gLen = 4.9;
  const gDrop = 0.89;
  const gHyp = Math.hypot(gLen, gDrop);
  const gSlope = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.14, gHyp)), materials.rampSurface);
  gSlope.position.set(0, 0.45 - 0.06, -32.05);
  gSlope.rotation.x = -Math.atan2(gDrop, gLen);
  gSlope.receiveShadow = true;
  group.add(gSlope);

  // 2. Wall & Hinged Door Builders
  function addWall(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height = wallHeight,
    customMat: THREE.Material = bsWallMat,
  ) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const isHoriz = Math.abs(dx) >= Math.abs(dz);

    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isHoriz ? len : wallThick, height, isHoriz ? wallThick : len)),
      customMat,
    );
    mesh.position.set(cx, height * 0.5, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const trim = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          isHoriz ? len : wallThick + 0.03,
          0.06,
          isHoriz ? wallThick + 0.03 : len,
        ),
      ),
      materials.emeraldEmissive,
    );
    trim.position.set(cx, 1.15, cz);
    group.add(trim);

    colliders.push({
      minX: cx - (isHoriz ? len * 0.5 : wallThick * 0.5),
      maxX: cx + (isHoriz ? len * 0.5 : wallThick * 0.5),
      minZ: cz - (isHoriz ? wallThick * 0.5 : len * 0.5),
      maxZ: cz + (isHoriz ? wallThick * 0.5 : len * 0.5),
    });
  }

  function addWallWithDoorway(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    doorCenterRatio = 0.5,
    doorWidth = 2.6,
    doorConfig?: {
      id: string;
      label: string;
      hinged?: boolean;
      locked?: boolean;
      startsOpen?: boolean;
    },
  ) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const totalLen = Math.hypot(dx, dz);
    const doorStart = Math.max(0.4, totalLen * doorCenterRatio - doorWidth * 0.5);
    const doorEnd = Math.min(totalLen - 0.4, doorStart + doorWidth);
    const ux = dx / totalLen;
    const uz = dz / totalLen;

    addWall(x1, z1, x1 + ux * doorStart, z1 + uz * doorStart);
    addWall(x1 + ux * doorEnd, z1 + uz * doorEnd, x2, z2);

    const lx = x1 + ux * ((doorStart + doorEnd) * 0.5);
    const lz = z1 + uz * ((doorStart + doorEnd) * 0.5);
    const isHoriz = Math.abs(dx) >= Math.abs(dz);
    const lintel = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(isHoriz ? doorWidth : wallThick, 1.4, isHoriz ? wallThick : doorWidth),
      ),
      materials.darkSteel,
    );
    lintel.position.set(lx, 3.7, lz);
    group.add(lintel);

    const doorLight = new THREE.Mesh(
      trackGeo(
        new THREE.BoxGeometry(
          isHoriz ? doorWidth - 0.2 : wallThick + 0.06,
          0.08,
          isHoriz ? wallThick + 0.06 : doorWidth - 0.2,
        ),
      ),
      materials.emeraldEmissive,
    );
    doorLight.position.set(lx, 3.02, lz);
    group.add(doorLight);

    // Optional physical hinged door leaf registered in WorldInteractionRegistry
    if (doorConfig?.hinged && registry) {
      const leafWidth = Math.min(1.45, doorWidth * 0.58);
      const pivot = new THREE.Group();
      const hingeX = isHoriz ? lx - doorWidth * 0.46 : lx;
      const hingeZ = isHoriz ? lz : lz - doorWidth * 0.46;
      pivot.position.set(hingeX, 0, hingeZ);

      const leaf = new THREE.Mesh(
        trackGeo(
          new THREE.BoxGeometry(
            isHoriz ? leafWidth : 0.1,
            2.9,
            isHoriz ? 0.1 : leafWidth,
          ),
        ),
        doorLeafMat,
      );
      leaf.position.set(isHoriz ? leafWidth * 0.5 : 0, 1.45, isHoriz ? 0 : leafWidth * 0.5);
      leaf.castShadow = true;
      pivot.add(leaf);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.06, 0.14)),
        materials.silverHardware,
      );
      handle.position.set(
        isHoriz ? leafWidth * 0.85 : 0,
        1.1,
        isHoriz ? 0.08 : leafWidth * 0.85,
      );
      pivot.add(handle);

      const openAngle = isHoriz ? Math.PI * 0.48 : -Math.PI * 0.48;
      if (doorConfig.startsOpen) {
        pivot.rotation.y = openAngle;
      }
      group.add(pivot);

      const doorCollider: ColliderBox2D = {
        minX: lx - (isHoriz ? doorWidth * 0.48 : 0.18),
        maxX: lx + (isHoriz ? doorWidth * 0.48 : 0.18),
        minZ: lz - (isHoriz ? 0.18 : doorWidth * 0.48),
        maxZ: lz + (isHoriz ? 0.18 : doorWidth * 0.48),
      };

      registry.addDoor({
        id: doorConfig.id,
        label: doorConfig.label,
        zone: 'arena_backstage',
        pivot,
        position: new THREE.Vector3(lx, 0, lz),
        isOpen: Boolean(doorConfig.startsOpen),
        openAngle,
        locked: Boolean(doorConfig.locked),
        collider: doorCollider,
        collidersRef: colliders,
      });
    }
  }

  // Outer Perimeter Backstage Walls (Expanded to X: -41..41)
  addWall(-41.0, -59.0, 41.0, -59.0);
  addWall(-41.0, -31.0, -41.0, -59.0);
  addWall(41.0, -31.0, 41.0, -59.0);
  addWall(-41.0, -31.0, -3.2, -31.0);
  addWall(3.2, -31.0, 18.0, -31.0);
  // GM Office & Front-East glass overlook window segment toward arena!
  addWall(18.0, -31.0, 41.0, -31.0);

  // North Wing Partitions (Z: -31 to -41.5)
  addWall(-29.0, -31.0, -29.0, -41.5);
  addWall(-17.5, -31.0, -17.5, -41.5);
  addWall(-6.5, -31.0, -6.5, -41.5);
  addWall(6.5, -31.0, 6.5, -41.5);
  addWall(18.0, -31.0, 18.0, -41.5);
  addWall(29.0, -31.0, 29.0, -41.5);

  // North side of Main Corridor (Z = -41.5) with hinged doors & Gorilla arch
  addWallWithDoorway(-41.0, -41.5, -29.0, -41.5, 0.5, 2.4, {
    id: 'door_security',
    label: 'Security Office Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(-29.0, -41.5, -17.5, -41.5, 0.5, 2.6, {
    id: 'door_gym',
    label: 'Training Gym Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(-17.5, -41.5, -6.5, -41.5, 0.5, 2.6, {
    id: 'door_medical',
    label: 'Medical Room Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(-6.5, -41.5, 6.5, -41.5, 0.5, 4.2); // Gorilla Prep arch
  addWallWithDoorway(6.5, -41.5, 18.0, -41.5, 0.5, 2.6, {
    id: 'door_production',
    label: 'Production Control Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(18.0, -41.5, 29.0, -41.5, 0.5, 2.6, {
    id: 'door_booking',
    label: 'Booking Office Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(29.0, -41.5, 41.0, -41.5, 0.5, 2.6, {
    id: 'door_commentary',
    label: 'Commentary Prep Door',
    hinged: true,
    startsOpen: true,
  });

  // South Wing Partitions (Z: -47.5 to -59.0)
  addWall(-29.0, -47.5, -29.0, -59.0);
  addWall(-18.0, -47.5, -18.0, -59.0, wallHeight, rivalWallMat);
  addWall(-7.0, -47.5, -7.0, -59.0);
  addWall(6.0, -47.5, 6.0, -59.0);
  addWall(17.5, -47.5, 17.5, -59.0);
  addWall(29.0, -47.5, 29.0, -59.0);

  // South side of Main Corridor (Z = -47.5) with hinged doors
  addWallWithDoorway(-41.0, -47.5, -29.0, -47.5, 0.5, 2.4, {
    id: 'door_promoter',
    label: "Promoter's Suite Door",
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(-29.0, -47.5, -18.0, -47.5, 0.5, 2.4, {
    id: 'door_player_locker',
    label: 'Champion Suite Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(-18.0, -47.5, -7.0, -47.5, 0.5, 2.4, {
    id: 'door_rival_locker',
    label: 'Rival Locker Door',
    hinged: true,
    startsOpen: false,
  });
  addWallWithDoorway(-7.0, -47.5, 6.0, -47.5, 0.5, 2.8, {
    id: 'door_general_locker',
    label: 'General Locker Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(6.0, -47.5, 17.5, -47.5, 0.5, 3.0); // Interview Area open arch
  addWallWithDoorway(17.5, -47.5, 29.0, -47.5, 0.5, 2.4, {
    id: 'door_gm_office',
    label: 'GM Office Door',
    hinged: true,
    startsOpen: true,
  });
  addWallWithDoorway(29.0, -47.5, 41.0, -47.5, 0.5, 3.6); // Open wide freight entrance to Loading Zone

  // Practical Backstage Ceiling Lights & Steel Cable Trays
  const lightStripGeo = trackGeo(new THREE.BoxGeometry(2.8, 0.08, 0.35));
  for (let x = -35; x <= 35; x += 11.6) {
    for (const z of [-36.2, -44.5, -53.2]) {
      const fixture = new THREE.Mesh(lightStripGeo, materials.whiteLightEmissive);
      fixture.position.set(x, 4.3, z);
      group.add(fixture);
    }
  }

  // Overhead Production Cable Tray running full corridor spine
  const cableTray = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(78, 0.12, 0.65)),
    materials.darkSteel,
  );
  cableTray.position.set(0, 3.92, -44.5);
  group.add(cableTray);

  // Floor Rubber Cable Protector Strips across corridor
  for (const cx of [-22, -6, 6, 22, 33]) {
    const cableRamp = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 0.05, 5.2)),
      gymMat,
    );
    cableRamp.position.set(cx, 0.03, -44.5);
    group.add(cableRamp);
  }

  // Corridor Directional Signage, Posters & Emergency Exit Signs
  const addCorridorBanner = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    title: string,
    sub: string,
    accent = '#10b981',
  ) => {
    const tex = createSignCanvasTexture(title, sub, accent);
    disposableTex.push(tex);
    const mat = trackMat(new THREE.MeshBasicMaterial({ map: tex }));
    const sign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2, 0.85)), mat);
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    group.add(sign);
  };

  addCorridorBanner(0, 3.4, -41.7, 0, 'GORILLA POSITION', 'ARENA ENTRANCE TUNNEL', '#10b981');
  addCorridorBanner(-23.5, 2.3, -41.7, 0, 'APEX PERFORMANCE', 'GYM & CONDITIONING', '#38bdf8');
  addCorridorBanner(23.5, 2.3, -41.7, 0, 'MATCH CONTROL', 'BOOKING & BROADCAST', '#f59e0b');
  addCorridorBanner(35.0, 3.4, -47.7, 0, 'LOADING ZONE', 'PARKING & STREETS BAY ->', '#10b981');
  addCorridorBanner(-23.5, 2.3, -47.3, Math.PI, 'CHAMPION SUITE', 'SUPERSTAR LOCKERS', '#10b981');
  addCorridorBanner(-12.5, 2.3, -47.3, Math.PI, 'KEEP OUT', 'RIVAL QUARTERS', '#ef4444');

  // Red glowing EMERGENCY EXIT box signs
  for (const [ex, ez] of [
    [-40.7, -44.5],
    [40.7, -53.0],
    [0, -41.7],
  ] as const) {
    const exitSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.3, 0.14)), redExitMat);
    exitSign.position.set(ex, 3.65, ez);
    group.add(exitSign);
  }

  // Corridor Point Lights (capped for smooth mobile performance)
  for (const [lx, lz, col, inten] of [
    [-35, -44.5, 0xe2e8f0, 26],
    [-16, -44.5, 0xf8fafc, 30],
    [0, -37.0, 0xdff6ee, 28],
    [0, -44.5, 0xf8fafc, 32],
    [20, -44.5, 0xf8fafc, 28],
    [35, -52.5, 0xd1fae5, 28],
    [-23, -53.2, 0xe2e8f0, 24],
    [12, -53.2, 0xf8fafc, 26],
    [23, -53.2, 0xd1fae5, 24],
  ] as const) {
    const pt = new THREE.PointLight(col, inten, 24, 1.4);
    pt.position.set(lx, 3.85, lz);
    group.add(pt);
  }

  // ============================================================================
  // INTERACTIVE PROPS, SEATS, DOORS, TERMINALS & ROOM DETAILS
  // ============================================================================
  function addProp(
    id: string,
    label: string,
    roomId: BackstageRoomId,
    mesh: THREE.Group,
    x: number,
    y: number,
    z: number,
    radius: number,
    breakable: boolean,
    actionType: InteractiveProp['actionType'] = 'none',
    addCollider = false,
  ) {
    mesh.position.set(x, y, z);
    mesh.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    group.add(mesh);

    props.push({
      id,
      label,
      roomId,
      mesh,
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(),
      radius,
      breakable,
      broken: false,
      actionType,
    });

    if (addCollider) {
      colliders.push({
        minX: x - radius,
        maxX: x + radius,
        minZ: z - radius,
        maxZ: z + radius,
      });
    }
  }

  function addCarryItem(
    id: string,
    label: string,
    kind: CarryPropKind,
    mesh: THREE.Group,
    x: number,
    y: number,
    z: number,
    readableTitle?: string,
    readableBody?: string,
  ) {
    mesh.position.set(x, y, z);
    mesh.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
    group.add(mesh);
    registry?.addCarryProp({
      id,
      label,
      kind,
      zone: 'arena_backstage',
      mesh,
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(),
      restY: y,
      readableTitle,
      readableBody,
      carriedByActorId: null,
    });
  }

  const createCrate = (w: number, h: number, d: number, mat: THREE.Material) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    box.position.y = h * 0.5;
    g.add(box);
    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04)),
      materials.silverHardware,
    );
    trim.position.y = h - 0.05;
    g.add(trim);
    return g;
  };

  const buildSofa = (width = 2.1, rotY = 0) => {
    const g = createTuftedSofa(propCtx, width);
    g.rotation.y = rotY;
    return g;
  };

  const buildExecChair = (rotY = 0) => {
    const g = createExecutiveChair(propCtx);
    g.rotation.y = rotY;
    return g;
  };

  const buildBriefcaseMesh = () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.34, 0.14)), materials.silverHardware);
    g.add(body);
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.04, 0.16)), materials.emeraldEmissive);
    g.add(strap);
    return g;
  };

  const buildBeltMesh = () => {
    const g = new THREE.Group();
    const leather = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.12, 0.05)), leatherMat);
    g.add(leather);
    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12)), goldMat);
    plate.rotation.x = Math.PI / 2;
    g.add(plate);
    return g;
  };

  const buildContractMesh = () => {
    const g = new THREE.Group();
    const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.02, 0.36)), paperMat);
    g.add(sheet);
    const seal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 10)), materials.emeraldEmissive);
    seal.position.set(0.07, 0.01, 0.1);
    g.add(seal);
    return g;
  };

  const buildWaterBottle = () => {
    const g = new THREE.Group();
    const bottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10)), medicalMat);
    bottle.position.y = 0.12;
    g.add(bottle);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 8)), materials.emeraldEmissive);
    cap.position.y = 0.25;
    g.add(cap);
    return g;
  };

  const buildGymBag = () => {
    const g = new THREE.Group();
    const bag = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.48, 10)), leatherMat);
    bag.rotation.z = Math.PI / 2;
    bag.position.y = 0.16;
    g.add(bag);
    return g;
  };

  const buildFoldChair = () => {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.05, 0.44)), materials.silverHardware);
    seat.position.y = 0.44;
    g.add(seat);
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.45, 0.05)), materials.silverHardware);
    back.position.set(0, 0.72, -0.2);
    g.add(back);
    return g;
  };

  const buildLadder = () => {
    const g = new THREE.Group();
    for (const sx of [-0.22, 0.22]) {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 1.9, 0.08)), materials.silverHardware);
      rail.position.set(sx, 0.95, 0);
      g.add(rail);
    }
    for (let r = 0.25; r <= 1.75; r += 0.3) {
      const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.04, 0.06)), materials.silverHardware);
      rung.position.set(0, r, 0);
      g.add(rung);
    }
    return g;
  };

  // --- Gorilla Prep Area ---
  const gorillaConsole = createCrate(2.2, 0.95, 0.85, materials.darkSteel);
  const mon1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.42, 0.05)), materials.monitorScreen);
  mon1.position.set(-0.5, 1.22, 0);
  gorillaConsole.add(mon1);
  const mon2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.42, 0.05)), materials.monitorScreen);
  mon2.position.set(0.5, 1.22, 0);
  gorillaConsole.add(mon2);
  addProp('gorilla_console', 'Entrance Cue Console', 'gorilla_prep', gorillaConsole, -4.3, 0, -34.8, 0.85, false, 'gorilla_portal', true);
  addProp('gorilla_case_1', 'Pyro Road Case', 'gorilla_prep', createCrate(1.1, 0.9, 0.75, materials.darkSteel), 4.4, 0, -35.5, 0.65, true);

  // --- Main Corridor Props & Security Checkpoint ---
  addProp('corridor_case_w', 'Equipment Crate', 'main_corridor', createCrate(1.0, 0.85, 0.75, materials.darkSteel), -12.0, 0, -42.5, 0.6, true);
  addProp('corridor_case_e', 'Production Trunk', 'main_corridor', createCrate(1.0, 0.85, 0.75, materials.darkSteel), 11.5, 0, -46.4, 0.6, true);

  const checkpoint = createCrate(1.6, 1.0, 0.7, materials.darkSteel);
  const cpLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.08, 0.3)), materials.emeraldEmissive);
  cpLight.position.y = 1.05;
  checkpoint.add(cpLight);
  addProp('corridor_security_cp', 'Corridor Security Desk', 'main_corridor', checkpoint, -28.0, 0, -42.4, 0.8, false, 'none', true);

  // Trash can + Ladder in corridor
  const trashCan = new THREE.Group();
  const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.68, 12)), materials.silverHardware);
  canBody.position.y = 0.34;
  trashCan.add(canBody);
  addCarryItem('prop_corridor_trash', 'Steel Trash Can', 'trash_can', trashCan, -3.6, 0.01, -42.4);
  addCarryItem('prop_corridor_ladder', 'Production Ladder', 'ladder', buildLadder(), 27.6, 0.01, -42.6);

  // --- Security Office (West Wing) ---
  const secDesk = createCrate(2.8, 0.84, 0.9, materials.darkSteel);
  for (let m = -1; m <= 1; m++) {
    const scr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.45, 0.05)), materials.monitorScreen);
    scr.position.set(m * 0.85, 1.15, -0.2);
    secDesk.add(scr);
  }
  addProp('security_desk', 'Security CCTV Console', 'security_office', secDesk, -35.0, 0, -33.2, 1.0, false, 'none', true);
  registry?.addStation({
    id: 'station_security_cam',
    label: 'Inspect Arena CCTV Security Console',
    zone: 'arena_backstage',
    position: new THREE.Vector3(-35.0, 0, -34.6),
    kind: 'security_cam',
    inspectTitle: 'APEX Arena Security Command',
    inspectBody: 'Gate A & Garage CCTV active. All superstar locker bays secure. Unscheduled black SUV logged arriving at Outdoor Parking Lot.',
  });
  const secChair = buildExecChair(Math.PI);
  secChair.position.set(-35.0, 0, -34.7);
  group.add(secChair);
  registry?.addSeat({
    id: 'seat_security',
    label: 'Security Swivel Chair',
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(-35.0, 0.01, -34.7),
    seatYaw: Math.PI,
    seatKind: 'chair',
  });

  // --- Promoter's Suite (West Back Wing) ---
  const promDesk = new THREE.Group();
  const promTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.08, 1.2)), woodFurnitureMat);
  promTop.position.y = 0.8;
  promDesk.add(promTop);
  const promBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.78, 1.0)), leatherMat);
  promBase.position.y = 0.39;
  promDesk.add(promBase);
  addProp('promoter_desk', "Promoter's Executive Desk", 'promoter_office', promDesk, -35.0, 0, -55.4, 1.05, false, 'none', true);

  const promSofa = buildSofa(2.3, Math.PI / 2);
  promSofa.position.set(-39.2, 0, -53.0);
  group.add(promSofa);
  registry?.addSeat({
    id: 'seat_promoter_sofa',
    label: "Promoter's Leather Sofa",
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(-38.9, 0.01, -53.0),
    seatYaw: Math.PI / 2,
    seatKind: 'sofa',
  });

  addCarryItem(
    'prop_promoter_briefcase',
    'VIP Money Briefcase',
    'briefcase',
    buildBriefcaseMesh(),
    -34.2,
    0.85,
    -55.3,
    'APEX Contract Briefcase',
    'Contains main event championship purse paperwork and VIP arena clearance.',
  );

  // --- Locker Rooms ---
  const buildLockerBank = (count: number) => {
    const bank = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const l = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 2.05, 0.58)), lockerMat);
      l.position.set((i - (count - 1) * 0.5) * 0.68, 1.025, 0);
      bank.add(l);
      const vent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.14, 0.03)), materials.darkSteel);
      vent.position.set((i - (count - 1) * 0.5) * 0.68, 1.75, 0.3);
      bank.add(vent);
    }
    return bank;
  };
  const buildBench = (len: number) => {
    const b = new THREE.Group();
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, 0.48)), woodFurnitureMat);
    top.position.y = 0.45;
    b.add(top);
    for (const lx of [-len * 0.38, len * 0.38]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.4)), materials.darkSteel);
      leg.position.set(lx, 0.22, 0);
      b.add(leg);
    }
    return b;
  };

  // Player Champion Locker Suite
  addProp('player_lockers', 'Personal Lockers', 'player_locker', buildLockerBank(5), -23.5, 0, -58.2, 1.2, false, 'none', true);
  addProp('player_bench', 'Locker Bench', 'player_locker', buildBench(2.4), -23.5, 0, -54.8, 0.85, true);
  const playerSofa = buildSofa(2.2, Math.PI / 2);
  playerSofa.position.set(-27.8, 0, -52.5);
  group.add(playerSofa);
  registry?.addSeat({
    id: 'seat_player_sofa',
    label: 'Champion Suite Sofa',
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(-27.5, 0.01, -52.5),
    seatYaw: Math.PI / 2,
    seatKind: 'sofa',
  });
  // Vanity mirror & bright strip + Championship Belt stand + wardrobe rack
  const vanityMirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 1.1, 0.08)), mirrorMat);
  vanityMirror.position.set(-20.0, 1.75, -58.6);
  group.add(vanityMirror);
  const beltStand = createCrate(0.7, 0.9, 0.6, materials.darkSteel);
  addProp('player_belt_stand', 'Championship Display', 'player_locker', beltStand, -19.8, 0, -56.4, 0.5, false, 'none', true);
  addCarryItem(
    'prop_championship_belt',
    'APEX Championship Belt',
    'belt',
    buildBeltMesh(),
    -19.8,
    0.96,
    -56.4,
    'APEX World Championship',
    'Heavy gold championship title — carry it out to ringside or display it backstage.',
  );
  addCarryItem('prop_player_water', 'Hydration Water Bottle', 'water', buildWaterBottle(), -23.0, 0.49, -54.8);
  addCarryItem('prop_player_bag', 'Superstar Gym Bag', 'gym_bag', buildGymBag(), -25.4, 0.01, -55.4);

  // Rival Locker Room (Darker moody styling + steel chair + rival photo)
  addProp('rival_lockers', 'Rival Lockers', 'rival_locker', buildLockerBank(5), -12.5, 0, -58.2, 1.2, false, 'none', true);
  addProp('rival_bench', 'Rival Bench', 'rival_locker', buildBench(2.2), -12.5, 0, -54.8, 0.85, true);
  addCarryItem('prop_rival_chair', 'Steel Folding Chair', 'chair', buildFoldChair(), -9.2, 0.01, -54.5);
  addCarryItem(
    'prop_rival_photo',
    'Marked Rival Photo',
    'photo',
    buildContractMesh(),
    -12.5,
    0.5,
    -54.8,
    'Locker Room Warning',
    'A backstage scouting photo circled in emerald ink: "Parking Lot after the main event."',
  );

  // General Locker Room (Water Dispenser, TV, Gym Bags, Bathroom Door)
  addProp('general_lockers', 'Roster Lockers', 'general_locker', buildLockerBank(7), -0.5, 0, -58.2, 1.5, false, 'none', true);
  addProp('general_bench_1', 'Team Bench', 'general_locker', buildBench(2.8), -0.5, 0, -54.2, 0.9, true);
  registry?.addSeat({
    id: 'seat_general_bench',
    label: 'Locker Room Bench',
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(-0.5, 0.01, -54.2),
    seatYaw: 0,
    seatKind: 'bench',
  });
  // Water cooler
  const cooler = new THREE.Group();
  const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.95, 0.45)), medicalMat);
  cBase.position.y = 0.475;
  cooler.add(cBase);
  const jug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 12)), glassMat);
  jug.position.y = 1.18;
  cooler.add(jug);
  addProp('general_cooler', 'Locker Room Water Dispenser', 'general_locker', cooler, 4.6, 0, -56.0, 0.4, false, 'none', true);
  const lockerTv = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.95, 0.08)), materials.monitorScreen);
  lockerTv.position.set(4.8, 2.3, -53.2);
  lockerTv.rotation.y = -Math.PI / 2;
  group.add(lockerTv);
  addCarryItem('prop_general_bag', 'Roster Gear Bag', 'gym_bag', buildGymBag(), -4.5, 0.01, -54.6);

  // --- Interview Area ---
  const interviewBackdrop = new THREE.Group();
  const wallBg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 2.8, 0.18)), materials.titantronScreen);
  wallBg.position.y = 1.4;
  interviewBackdrop.add(wallBg);
  const micStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.45, 8)), materials.silverHardware);
  micStand.position.set(0, 0.725, 0.95);
  interviewBackdrop.add(micStand);
  addProp('interview_set', 'Interview Backdrop & Mic', 'interview_area', interviewBackdrop, 11.8, 0, -57.2, 1.1, false, 'interview_mic', true);

  const camRig = createStudioCameraRig(propCtx);
  camRig.position.set(11.8, 0, -53.2);
  camRig.rotation.y = Math.PI;
  group.add(camRig);

  // --- GM Authority Office (Executive Desk, Chairs, Sofa, Trophy Cabinet, Potted Plants, Contracts) ---
  const gmDesk = createExecutiveDesk(propCtx);
  addProp('gm_desk', 'General Manager Desk', 'gm_office', gmDesk, 23.2, 0, -55.4, 1.1, false, 'gm_desk', true);

  for (const [px, pz] of [
    [18.6, -49.2],
    [-27.8, -49.2],
    [-39.4, -49.2],
  ] as const) {
    const pot = createPottedPlant(vegCtx, 1.05);
    pot.position.set(px, 0, pz);
    group.add(pot);
  }

  const gmExecChair = buildExecChair(0);
  gmExecChair.position.set(23.2, 0, -56.6);
  group.add(gmExecChair);
  registry?.addSeat({
    id: 'seat_gm_exec',
    label: 'GM Executive Chair',
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(23.2, 0.01, -56.6),
    seatYaw: 0,
    seatKind: 'chair',
  });
  const gmGuestChair = buildExecChair(Math.PI);
  gmGuestChair.position.set(22.4, 0, -53.8);
  group.add(gmGuestChair);
  registry?.addSeat({
    id: 'seat_gm_guest',
    label: 'GM Office Guest Chair',
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(22.4, 0.01, -53.8),
    seatYaw: Math.PI,
    seatKind: 'chair',
  });
  const gmSofa = buildSofa(2.1, -Math.PI / 2);
  gmSofa.position.set(27.8, 0, -53.0);
  group.add(gmSofa);
  registry?.addSeat({
    id: 'seat_gm_sofa',
    label: 'GM Lounge Sofa',
    zone: 'arena_backstage',
    seatPos: new THREE.Vector3(27.5, 0.01, -53.0),
    seatYaw: -Math.PI / 2,
    seatKind: 'sofa',
  });

  // Trophy Cabinet
  const trophyCab = new THREE.Group();
  const cabFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 2.2, 0.5)), woodFurnitureMat);
  cabFrame.position.y = 1.1;
  trophyCab.add(cabFrame);
  for (const tx of [-0.45, 0, 0.45]) {
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.06, 0.34, 10)), goldMat);
    cup.position.set(tx, 1.5, 0.22);
    trophyCab.add(cup);
  }
  addProp('gm_trophy_cabinet', 'Championship Trophy Cabinet', 'gm_office', trophyCab, 19.2, 0, -58.2, 0.7, false, 'none', true);

  addCarryItem(
    'prop_gm_contract',
    'Main Event Contract',
    'contract',
    buildContractMesh(),
    23.8,
    0.84,
    -55.2,
    'Signed Main Event Contract',
    'APEX Championship Stipulation — Signed by GM Vance. Winner advances to Premium Live Event main event.',
  );

  // --- Match-Booking Office ---
  const bookingDesk = new THREE.Group();
  const bkTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.08, 1.1)), materials.silverHardware);
  bkTop.position.y = 0.8;
  bookingDesk.add(bkTop);
  const bkBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.78, 0.95)), materials.darkSteel);
  bkBase.position.y = 0.39;
  bookingDesk.add(bkBase);
  const bkBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.6, 0.1)), materials.titantronScreen);
  bkBoard.position.set(0, 2.1, -1.8);
  bookingDesk.add(bkBoard);
  addProp('booking_terminal', 'Match Booking Terminal', 'booking_office', bookingDesk, 23.5, 0, -34.2, 1.05, false, 'booking_terminal', true);

  // --- Backstage Commentary Prep Room (East Wing) ---
  const commDesk = createCrate(3.0, 0.84, 0.95, woodFurnitureMat);
  for (const mx of [-0.7, 0.7]) {
    const mon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.4, 0.05)), materials.monitorScreen);
    mon.position.set(mx, 1.12, -0.15);
    commDesk.add(mon);
  }
  addProp('commentary_prep_desk', 'Broadcast Commentary Desk', 'commentary_room', commDesk, 35.0, 0, -34.4, 1.0, false, 'none', true);
  registry?.addStation({
    id: 'station_commentary_notes',
    label: 'Check Live Broadcast Rundown',
    zone: 'arena_backstage',
    position: new THREE.Vector3(35.0, 0, -35.8),
    kind: 'computer',
    inspectTitle: 'Broadcast Commentary Rundown',
    inspectBody: 'Main broadcast feed online. Camera Crew #2 stationed outside in the Arena Parking Lot.',
  });

  // --- Arena Loading Zone & Garage Bay Portal (East Back Wing) ---
  addProp('loading_crate_1', 'Freight Flight Case', 'loading_zone', createCrate(1.4, 1.1, 1.0, materials.darkSteel), 32.0, 0, -56.5, 0.85, true);
  addProp('loading_crate_2', 'Rigging Pallet', 'loading_zone', createCrate(1.6, 0.7, 1.2, woodFurnitureMat), 36.2, 0, -56.8, 0.9, true);

  // Roll-up Garage Shutter Door on East Loading Zone Wall (X = 40.7, Z = -53.0)
  const bayShutter = new THREE.Group();
  const shutterDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 3.6, 5.2)),
    materials.silverHardware,
  );
  shutterDoor.position.set(40.75, 1.8, -53.0);
  bayShutter.add(shutterDoor);
  const bayGlow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.16, 5.4)),
    materials.emeraldEmissive,
  );
  bayGlow.position.set(40.75, 3.65, -53.0);
  bayShutter.add(bayGlow);
  group.add(bayShutter);

  registry?.addStation({
    id: 'portal_loading_to_parking',
    label: 'Exit Loading Bay -> Parking Garage & City Streets',
    zone: 'arena_backstage',
    position: new THREE.Vector3(39.2, 0, -53.0),
    kind: 'portal',
    portalTargetZone: 'parking_streets',
    portalSpawn: new THREE.Vector3(-18.5, 0.02, -4.0),
  });

  // --- Training & Gym Area (Squat Rack, Heavy Bag, Treadmills, Weight Bench, Mirrors) ---
  const gymRack = new THREE.Group();
  for (const px of [-0.7, 0.7]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 2.3, 0.1)), materials.darkSteel);
    post.position.set(px, 1.15, 0);
    gymRack.add(post);
  }
  const barbell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 10)), materials.silverHardware);
  barbell.rotation.z = Math.PI / 2;
  barbell.position.set(0, 1.45, 0);
  gymRack.add(barbell);
  for (const px of [-0.95, 0.95]) {
    const plate = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 16)), materials.darkSteel);
    plate.rotation.z = Math.PI / 2;
    plate.position.set(px, 1.45, 0);
    gymRack.add(plate);
  }
  addProp('gym_squat_rack', 'Barbell Squat Rack', 'training_gym', gymRack, -25.2, 0, -33.2, 1.0, false, 'none', true);

  // Treadmill + Dumbbell Rack + Mirror
  addProp('gym_treadmill_1', 'Conditioning Treadmill', 'training_gym', createTreadmill(propCtx), -27.2, 0, -37.2, 0.85, false, 'none', true);
  addProp('gym_dumbbell_rack', 'Pro Dumbbell Rack', 'training_gym', createDumbbellRack(propCtx), -19.2, 0, -33.2, 0.85, false, 'none', true);
  registry?.addStation({
    id: 'station_gym_treadmill',
    label: 'Train on Conditioning Treadmill',
    zone: 'arena_backstage',
    position: new THREE.Vector3(-27.2, 0, -35.8),
    kind: 'gym_equipment',
    inspectTitle: 'Conditioning Workout',
    inspectBody: 'High-intensity interval sprint complete — stamina & ring agility sharpened.',
  });

  const gymMirror = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 2.0, 0.06)), mirrorMat);
  gymMirror.position.set(-23.0, 1.6, -31.25);
  group.add(gymMirror);

  const punchingBag = new THREE.Group();
  const bag = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 1.35, 14)), materials.darkSteel);
  bag.position.y = 1.55;
  punchingBag.add(bag);
  const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 8)), materials.silverHardware);
  chain.position.y = 2.8;
  punchingBag.add(chain);
  addProp('gym_heavy_bag', 'Heavy Training Bag', 'training_gym', punchingBag, -20.5, 0, -35.0, 0.45, false, 'training_bag', false);

  // --- Medical Room (Detailed Articulated Recovery Beds + IV Pole + Vitals Monitors) ---
  addProp('medical_exam_table', 'Medical Recovery Table', 'medical_room', createDetailedHospitalBed(propCtx), -12.0, 0, -34.2, 0.95, false, 'medical_table', true);
  addProp('medical_exam_table_2', 'Physical Therapy Bed', 'medical_room', createDetailedHospitalBed(propCtx), -15.4, 0, -34.2, 0.95, false, 'none', true);

  // --- Production Control Room ---
  const prodConsole = new THREE.Group();
  const deskMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.85, 1.1)), materials.darkSteel);
  deskMesh.position.y = 0.425;
  prodConsole.add(deskMesh);
  for (let m = -1; m <= 1; m++) {
    const scr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.65, 0.06)), materials.monitorScreen);
    scr.position.set(m * 1.2, 1.32, -0.2);
    prodConsole.add(scr);
  }
  addProp('production_console', 'Broadcast Switcher Console', 'production_control', prodConsole, 12.2, 0, -33.6, 1.2, false, 'none', true);

  function getRoomAt(x: number, z: number): BackstageRoomDef | null {
    for (const r of BACKSTAGE_ROOMS) {
      if (
        x >= r.bounds.minX &&
        x <= r.bounds.maxX &&
        z >= r.bounds.minZ &&
        z <= r.bounds.maxZ
      ) {
        return r;
      }
    }
    return null;
  }

  function resolveMovementCollision(pos: THREE.Vector3, radius: number) {
    for (const c of colliders) {
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const leftPen = pos.x - c.minX;
          const rightPen = c.maxX - pos.x;
          const topPen = pos.z - c.minZ;
          const botPen = c.maxZ - pos.z;
          const minPen = Math.min(leftPen, rightPen, topPen, botPen);
          if (minPen === leftPen) pos.x = c.minX - radius;
          else if (minPen === rightPen) pos.x = c.maxX + radius;
          else if (minPen === topPen) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }

  function updateProps(dt: number) {
    for (const p of props) {
      if (p.velocity.lengthSq() > 0.0001) {
        p.position.addScaledVector(p.velocity, dt);
        resolveMovementCollision(p.position, p.radius);
        p.mesh.position.copy(p.position);
        p.velocity.multiplyScalar(Math.exp(-6.5 * dt));
      }
    }
  }

  function dispose() {
    mats.dispose();
    for (const t of disposableTex) t.dispose();
    for (const m of disposableMat) m.dispose();
    for (const g of disposableGeo) g.dispose();
  }

  return {
    group,
    rooms: BACKSTAGE_ROOMS,
    colliders,
    props,
    getRoomAt,
    resolveMovementCollision,
    updateProps,
    dispose,
  };
}
