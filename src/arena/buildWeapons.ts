import { THREE } from '../engine';
import { ARENA_CONSTANTS } from './arenaConfig';
import {
  MatchPropResources,
  buildAFrameLadderAsset,
  buildAnnounceTableAsset,
  buildBreakableTableAsset,
} from './buildMatchProps';
import { ArenaMaterials } from './materials';

export type WeaponKind =
  | 'steel_chair'
  | 'kendo_stick'
  | 'baseball_bat'
  | 'sledgehammer'
  | 'table_oak'
  | 'table_mahogany'
  | 'table_black'
  | 'ladder_medium'
  | 'ladder_tall'
  | 'announce_table';

export type WeaponState = 'stowed' | 'held' | 'world' | 'broken';

export interface UnderRingWeaponOption {
  kind: WeaponKind;
  label: string;
  category: 'strike' | 'table' | 'ladder' | 'announce';
  summary: string;
  damage: number;
  isBreakableTable: boolean;
  isLadder: boolean;
}

export const UNDER_RING_WEAPON_CATALOG: readonly UnderRingWeaponOption[] = [
  {
    kind: 'steel_chair',
    label: 'Steel Folding Chair',
    category: 'strike',
    summary: 'Heavy chrome steel chair strike',
    damage: 22,
    isBreakableTable: false,
    isLadder: false,
  },
  {
    kind: 'kendo_stick',
    label: 'Kendo Stick',
    category: 'strike',
    summary: 'Fast high-impact bamboo cane',
    damage: 16,
    isBreakableTable: false,
    isLadder: false,
  },
  {
    kind: 'baseball_bat',
    label: 'Hardwood Baseball Bat',
    category: 'strike',
    summary: 'Turned hardwood power bat',
    damage: 26,
    isBreakableTable: false,
    isLadder: false,
  },
  {
    kind: 'sledgehammer',
    label: 'Sledgehammer',
    category: 'strike',
    summary: 'Devastating forged-steel hammer',
    damage: 32,
    isBreakableTable: false,
    isLadder: false,
  },
  {
    kind: 'table_oak',
    label: 'Breakable Table (Natural Oak)',
    category: 'table',
    summary: 'Snaps into two halves on slam or finisher',
    damage: 34,
    isBreakableTable: true,
    isLadder: false,
  },
  {
    kind: 'table_mahogany',
    label: 'Breakable Table (Dark Mahogany)',
    category: 'table',
    summary: 'Rich mahogany folding table that splits in two',
    damage: 34,
    isBreakableTable: true,
    isLadder: false,
  },
  {
    kind: 'table_black',
    label: 'Breakable Table (Charcoal Wood)',
    category: 'table',
    summary: 'Dark charcoal wood-grain breakable table',
    damage: 34,
    isBreakableTable: true,
    isLadder: false,
  },
  {
    kind: 'ladder_medium',
    label: 'A-Frame Ladder (Standard 6-Step)',
    category: 'ladder',
    summary: '1.95m aluminum step ladder for ring or ringside',
    damage: 28,
    isBreakableTable: false,
    isLadder: true,
  },
  {
    kind: 'ladder_tall',
    label: 'A-Frame Ladder (Tall 10-Step)',
    category: 'ladder',
    summary: '3.35m tall aluminum ladder for high spots',
    damage: 30,
    isBreakableTable: false,
    isLadder: true,
  },
  {
    kind: 'announce_table',
    label: 'Announce Table (Breakable)',
    category: 'announce',
    summary: 'Full sculpted broadcast table that splits on impact',
    damage: 40,
    isBreakableTable: true,
    isLadder: false,
  },
];

export interface WeaponEntity {
  id: string;
  kind: WeaponKind;
  label: string;
  mesh: THREE.Group;
  restPosition: THREE.Vector3;
  restRotation: THREE.Euler;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  state: WeaponState;
  ownerId: string | null;
  damage: number;
  durability: number;
  maxDurability: number;
  audioKey: string;
  isTable: boolean;
  isLadder: boolean;
  isDynamic: boolean;
  intactGroup?: THREE.Group;
  brokenGroup?: THREE.Group;
}

export interface WeaponsController {
  group: THREE.Group;
  weapons: WeaponEntity[];
  findNearestRetrievable: (pos: THREE.Vector3, maxDist?: number) => WeaponEntity | null;
  retrieveWeapon: (weapon: WeaponEntity, ownerId: string) => void;
  dropWeapon: (weapon: WeaponEntity, dropPos: THREE.Vector3, yaw: number) => void;
  spawnFromUnderRing: (
    kind: WeaponKind,
    dropPos: THREE.Vector3,
    yaw: number,
    initialState?: WeaponState,
  ) => WeaponEntity;
  breakTable: (weapon: WeaponEntity) => void;
  resetAll: () => void;
  dispose: () => void;
}

function buildSteelChairMesh(materials: ArenaMaterials): THREE.Group {
  const g = new THREE.Group();
  const metalMat = materials.silverHardware;
  const padMat = materials.darkSteel;

  const legGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.84, 8);
  for (const sx of [-0.21, 0.21]) {
    const frontLeg = new THREE.Mesh(legGeo, metalMat);
    frontLeg.position.set(sx, 0.04, 0.02);
    frontLeg.rotation.x = Math.PI / 2;
    g.add(frontLeg);

    const backLeg = new THREE.Mesh(legGeo, metalMat);
    backLeg.position.set(sx, 0.06, -0.02);
    backLeg.rotation.x = Math.PI / 2;
    g.add(backLeg);
  }
  const seatPan = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.032, 0.38), padMat);
  seatPan.position.set(0, 0.055, 0.05);
  g.add(seatPan);

  const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.028, 0.22), padMat);
  backRest.position.set(0, 0.055, -0.28);
  g.add(backRest);

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

function buildKendoStickMesh(bambooMat: THREE.Material, leatherMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 1.08, 10), bambooMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.08;
  g.add(shaft);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.024, 0.28, 10), leatherMat);
  grip.rotation.z = Math.PI / 2;
  grip.position.x = -0.34;
  g.add(grip);

  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 12), leatherMat);
  guard.rotation.z = Math.PI / 2;
  guard.position.x = -0.2;
  g.add(guard);

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

function buildBaseballBatMesh(woodMat: THREE.Material, gripMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const points = [
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.014, 0.03),
    new THREE.Vector2(0.015, 0.28),
    new THREE.Vector2(0.026, 0.55),
    new THREE.Vector2(0.036, 0.82),
    new THREE.Vector2(0.034, 0.9),
    new THREE.Vector2(0.0, 0.91),
  ];
  const batGeo = new THREE.LatheGeometry(points, 14);
  batGeo.rotateZ(-Math.PI / 2);
  batGeo.translate(-0.42, 0, 0);
  const barrel = new THREE.Mesh(batGeo, woodMat);
  g.add(barrel);

  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, 0.26, 12), gripMat);
  tape.rotation.z = Math.PI / 2;
  tape.position.x = -0.26;
  g.add(tape);

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

function buildSledgehammerMesh(woodMat: THREE.Material, steelMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.92, 10), woodMat);
  handle.rotation.z = Math.PI / 2;
  g.add(handle);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.11), steelMat);
  head.position.set(0.42, 0, 0);
  g.add(head);

  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

export function buildRingWeapons(
  materials: ArenaMaterials,
  propResources: MatchPropResources,
): WeaponsController {
  const group = new THREE.Group();
  group.name = 'UnderRingWeapons';

  const floorY = ARENA_CONSTANTS.RINGSIDE_FLOOR_Y; // 0.02

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xb6864c,
    roughness: 0.62,
    metalness: 0.05,
  });
  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0xd4b26f,
    roughness: 0.52,
    metalness: 0.04,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x161618,
    roughness: 0.72,
    metalness: 0.08,
  });

  // Under-ring weapon storage rack rails tucked cleanly inside the West (-X) and East (+X) aprons
  const rackGeo = new THREE.BoxGeometry(0.45, 0.04, 3.8);
  for (const rx of [-2.82, 2.82]) {
    const rack = new THREE.Mesh(rackGeo, materials.ringFrameSteel);
    rack.position.set(rx, floorY + 0.03, 0);
    group.add(rack);
  }

  const weapons: WeaponEntity[] = [];
  let dynamicCounter = 0;

  const createWeaponMesh = (
    kind: WeaponKind,
  ): {
    mesh: THREE.Group;
    intactGroup?: THREE.Group;
    brokenGroup?: THREE.Group;
  } => {
    switch (kind) {
      case 'steel_chair':
        return { mesh: buildSteelChairMesh(materials) };
      case 'kendo_stick':
        return { mesh: buildKendoStickMesh(bambooMat, leatherMat) };
      case 'baseball_bat':
        return { mesh: buildBaseballBatMesh(woodMat, leatherMat) };
      case 'sledgehammer':
        return { mesh: buildSledgehammerMesh(woodMat, materials.silverHardware) };
      case 'table_oak': {
        const built = buildBreakableTableAsset('oak', propResources);
        return { mesh: built.root, intactGroup: built.intactGroup, brokenGroup: built.brokenGroup };
      }
      case 'table_mahogany': {
        const built = buildBreakableTableAsset('mahogany', propResources);
        return { mesh: built.root, intactGroup: built.intactGroup, brokenGroup: built.brokenGroup };
      }
      case 'table_black': {
        const built = buildBreakableTableAsset('black', propResources);
        return { mesh: built.root, intactGroup: built.intactGroup, brokenGroup: built.brokenGroup };
      }
      case 'ladder_medium':
        return { mesh: buildAFrameLadderAsset('medium', propResources) };
      case 'ladder_tall':
        return { mesh: buildAFrameLadderAsset('tall', propResources) };
      case 'announce_table': {
        const built = buildAnnounceTableAsset(propResources, materials, {
          includeChairs: false,
          breakable: true,
          withBroadcastStripes: true,
        });
        return { mesh: built.root, intactGroup: built.intactGroup, brokenGroup: built.brokenGroup };
      }
    }
  };

  const registerWeapon = (
    id: string,
    kind: WeaponKind,
    pos: [number, number, number],
    rot: [number, number, number],
    initialState: WeaponState = 'stowed',
    isDynamic = false,
  ): WeaponEntity => {
    const def = UNDER_RING_WEAPON_CATALOG.find((c) => c.kind === kind) ?? UNDER_RING_WEAPON_CATALOG[0];
    const { mesh, intactGroup, brokenGroup } = createWeaponMesh(kind);
    const restPosition = new THREE.Vector3(...pos);
    const restRotation = new THREE.Euler(...rot);
    mesh.position.copy(restPosition);
    mesh.rotation.copy(restRotation);
    group.add(mesh);

    const durability = def.isBreakableTable ? 1 : def.isLadder ? 14 : kind === 'sledgehammer' ? 12 : 8;
    const audioKey =
      kind === 'steel_chair'
        ? 'steel_chair_hit'
        : kind === 'kendo_stick'
          ? 'strike_kick'
          : 'mat_slam_heavy';

    const entity: WeaponEntity = {
      id,
      kind,
      label: def.label,
      mesh,
      restPosition,
      restRotation,
      position: restPosition.clone(),
      velocity: new THREE.Vector3(),
      state: initialState,
      ownerId: null,
      damage: def.damage,
      durability,
      maxDurability: durability,
      audioKey,
      isTable: def.isBreakableTable,
      isLadder: def.isLadder,
      isDynamic,
      intactGroup,
      brokenGroup,
    };

    weapons.push(entity);
    return entity;
  };

  // West Apron Under-Ring Weapons (-X edge)
  registerWeapon('chair_west_1', 'steel_chair', [-2.84, floorY + 0.06, -1.1], [0, Math.PI / 2, 0]);
  registerWeapon('kendo_west_1', 'kendo_stick', [-2.82, floorY + 0.08, 0.1], [0, Math.PI / 2, 0]);
  registerWeapon('bat_west_1', 'baseball_bat', [-2.82, floorY + 0.08, 1.2], [0, Math.PI / 2, 0]);

  // East Apron Under-Ring Weapons (+X edge)
  registerWeapon('chair_east_1', 'steel_chair', [2.84, floorY + 0.06, -1.0], [0, -Math.PI / 2, 0]);
  registerWeapon('kendo_east_1', 'kendo_stick', [2.82, floorY + 0.08, 0.15], [0, -Math.PI / 2, 0]);
  registerWeapon('sledge_east_1', 'sledgehammer', [2.82, floorY + 0.08, 1.2], [0, -Math.PI / 2, 0]);

  // South Apron Under-Ring Breakable Tables (Oak & Charcoal variants matching reference photos)
  registerWeapon('table_south_oak', 'table_oak', [-1.1, floorY + 0.04, 2.72], [0, 0, 0]);
  registerWeapon('table_south_black', 'table_black', [1.1, floorY + 0.04, 2.72], [0, 0, 0]);

  function spawnFromUnderRing(
    kind: WeaponKind,
    dropPos: THREE.Vector3,
    yaw: number,
    initialState: WeaponState = 'world',
  ): WeaponEntity {
    dynamicCounter += 1;
    const entity = registerWeapon(
      `dyn_${kind}_${dynamicCounter}`,
      kind,
      [dropPos.x, dropPos.y, dropPos.z],
      [0, yaw, 0],
      initialState,
      true,
    );
    return entity;
  }

  function findNearestRetrievable(pos: THREE.Vector3, maxDist = 2.4): WeaponEntity | null {
    let best: WeaponEntity | null = null;
    let bestDistSq = maxDist * maxDist;

    for (const w of weapons) {
      if (w.state !== 'stowed' && w.state !== 'world') continue;
      const dx = pos.x - w.position.x;
      const dz = pos.z - w.position.z;
      const dy = Math.abs(pos.y - w.position.y);
      if (dy > 1.65) continue;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = w;
      }
    }
    return best;
  }

  function retrieveWeapon(weapon: WeaponEntity, ownerId: string) {
    weapon.state = 'held';
    weapon.ownerId = ownerId;
    if (weapon.mesh.parent !== group) {
      group.add(weapon.mesh);
    }
    weapon.mesh.scale.setScalar(1);
  }

  function dropWeapon(weapon: WeaponEntity, dropPos: THREE.Vector3, yaw: number) {
    weapon.state = 'world';
    weapon.ownerId = null;
    if (weapon.mesh.parent !== group) {
      group.add(weapon.mesh);
    }
    weapon.mesh.scale.setScalar(1);
    weapon.position.copy(dropPos);
    weapon.mesh.position.copy(dropPos);
    weapon.mesh.rotation.set(0, yaw, 0);
  }

  function breakTable(weapon: WeaponEntity) {
    if (!weapon.isTable) return;
    weapon.state = 'broken';
    weapon.durability = 0;
    if (weapon.intactGroup) weapon.intactGroup.visible = false;
    if (weapon.brokenGroup) weapon.brokenGroup.visible = true;
  }

  function resetAll() {
    for (let i = weapons.length - 1; i >= 0; i--) {
      const w = weapons[i];
      if (w.isDynamic) {
        if (w.mesh.parent) w.mesh.parent.remove(w.mesh);
        weapons.splice(i, 1);
        continue;
      }
      w.state = 'stowed';
      w.ownerId = null;
      w.durability = w.maxDurability;
      if (w.mesh.parent !== group) group.add(w.mesh);
      w.mesh.scale.setScalar(1);
      w.position.copy(w.restPosition);
      w.mesh.position.copy(w.restPosition);
      w.mesh.rotation.copy(w.restRotation);
      w.mesh.visible = true;
      if (w.intactGroup) w.intactGroup.visible = true;
      if (w.brokenGroup) w.brokenGroup.visible = false;
    }
  }

  function dispose() {
    woodMat.dispose();
    bambooMat.dispose();
    leatherMat.dispose();
    rackGeo.dispose();
  }

  return {
    group,
    weapons,
    findNearestRetrievable,
    retrieveWeapon,
    dropWeapon,
    spawnFromUnderRing,
    breakTable,
    resetAll,
    dispose,
  };
}
