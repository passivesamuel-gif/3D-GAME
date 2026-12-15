import { THREE } from '../engine';
import { ArenaMaterials } from './materials';

export function buildArenaStructure(materials: ArenaMaterials): THREE.Group {
  const ArenaStructure = new THREE.Group();
  ArenaStructure.name = 'ArenaStructure';

  // 1. Main Stadium Concrete Floor (spans entire arena so zero black void exists)
  const arenaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 80),
    materials.arenaConcrete,
  );
  arenaFloor.rotation.x = -Math.PI / 2;
  arenaFloor.position.set(0, 0, -1);
  arenaFloor.receiveShadow = true;
  ArenaStructure.add(arenaFloor);

  // 2. Stepped Lower & Upper Seating Bowl Architecture (West, East, South + Corner Wedges)
  const bowlGroup = new THREE.Group();
  bowlGroup.name = 'SeatingBowl';

  // Helper to build a stepped riser section
  function buildRiserTier(
    rows: number,
    rowDepth: number,
    rowRise: number,
    startY: number,
    startDist: number,
    spanLength: number,
    side: 'west' | 'east' | 'south',
  ) {
    for (let r = 0; r < rows; r++) {
      const y = startY + r * rowRise;
      const dist = startDist + r * rowDepth;
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(
          side === 'south' ? spanLength : rowDepth + 0.05,
          rowRise + 0.15,
          side === 'south' ? rowDepth + 0.05 : spanLength,
        ),
        materials.seatBase,
      );
      if (side === 'west') {
        step.position.set(-dist - rowDepth * 0.5, y - rowRise * 0.5, -2.5);
      } else if (side === 'east') {
        step.position.set(dist + rowDepth * 0.5, y - rowRise * 0.5, -2.5);
      } else {
        step.position.set(0, y - rowRise * 0.5, dist + rowDepth * 0.5);
      }
      step.receiveShadow = true;
      bowlGroup.add(step);
    }
  }

  // Lower Bowl Risers (West, East, South)
  buildRiserTier(10, 0.92, 0.44, 0.55, 12.6, 39.0, 'west');
  buildRiserTier(10, 0.92, 0.44, 0.55, 12.6, 39.0, 'east');
  buildRiserTier(10, 0.92, 0.44, 0.55, 13.0, 26.2, 'south');

  // Club-Level Concourse Fascia + Continuous Animated Emerald LED Ribbon Board
  const fasciaConfigs: Array<{ x: number; y: number; z: number; w: number; d: number; rotY: number }> = [
    { x: -22.2, y: 5.5, z: -2.5, w: 42.0, d: 0.45, rotY: Math.PI / 2 },
    { x: 22.2, y: 5.5, z: -2.5, w: 42.0, d: 0.45, rotY: -Math.PI / 2 },
    { x: 0, y: 5.5, z: 22.6, w: 44.4, d: 0.45, rotY: Math.PI },
  ];
  for (const f of fasciaConfigs) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(f.w, 1.35, f.d),
      materials.darkSteel,
    );
    wall.position.set(f.x, f.y, f.z);
    wall.rotation.y = f.rotY;
    bowlGroup.add(wall);

    const led = new THREE.Mesh(
      new THREE.PlaneGeometry(f.w - 0.6, 0.85),
      materials.ribbonLed,
    );
    led.position.set(f.x, f.y, f.z);
    led.rotation.y = f.rotY;
    led.translateZ(0.24);
    bowlGroup.add(led);
  }

  // Upper Deck Risers
  buildRiserTier(8, 0.98, 0.54, 6.5, 22.5, 44.0, 'west');
  buildRiserTier(8, 0.98, 0.54, 6.5, 22.5, 44.0, 'east');
  buildRiserTier(8, 0.98, 0.54, 6.5, 23.0, 45.0, 'south');

  // Illuminated Audience Entrance Vomitory Tunnels along Lower/Upper Concourses
  const vomPositions: Array<[number, number, number, number]> = [
    [-22.1, 1.8, -11.0, Math.PI / 2],
    [-22.1, 1.8, 7.5, Math.PI / 2],
    [22.1, 1.8, -11.0, -Math.PI / 2],
    [22.1, 1.8, 7.5, -Math.PI / 2],
    [-8.5, 1.8, 22.5, Math.PI],
    [8.5, 1.8, 22.5, Math.PI],
  ];
  for (const [vx, vy, vz, ry] of vomPositions) {
    const portal = new THREE.Group();
    portal.position.set(vx, vy, vz);
    portal.rotation.y = ry;

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.5, 0.55),
      materials.darkSteel,
    );
    portal.add(frame);

    const doorway = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      materials.arenaConcrete,
    );
    doorway.position.z = 0.29;
    portal.add(doorway);

    const lintelLight = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.08, 0.08),
      materials.emeraldEmissive,
    );
    lintelLight.position.set(0, 1.05, 0.31);
    portal.add(lintelLight);

    bowlGroup.add(portal);
  }

  ArenaStructure.add(bowlGroup);

  // 3. Enclosed Stadium Perimeter Walls, Architectural Columns & Roof Truss Grid
  const enclosureGroup = new THREE.Group();
  enclosureGroup.name = 'StadiumEnclosure';

  const wallHeight = 25.0;
  // North outer wall split cleanly around the central backstage-to-stage tunnel (X: -3.2..+3.2)
  const wallSpecs: Array<[number, number, number, number, number, number]> = [
    [-19.6, wallHeight * 0.5, -34.5, 32.8, wallHeight, 0],
    [19.6, wallHeight * 0.5, -34.5, 32.8, wallHeight, 0],
    [0, 15.2, -34.5, 6.4, 19.6, 0], // header above backstage tunnel
    [0, wallHeight * 0.5, 34.5, 72, wallHeight, Math.PI],
    [-34.5, wallHeight * 0.5, 0, 70, wallHeight, Math.PI / 2],
    [34.5, wallHeight * 0.5, 0, 70, wallHeight, -Math.PI / 2],
  ];
  for (const [wx, wy, wz, width, height, ry] of wallSpecs) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 0.8),
      materials.arenaWall,
    );
    wall.position.set(wx, wy, wz);
    wall.rotation.y = ry;
    enclosureGroup.add(wall);
  }

  // Structural steel perimeter columns (West, East, North, South)
  const colGeo = new THREE.BoxGeometry(0.95, wallHeight, 0.95);
  for (let z = -30; z <= 30; z += 10) {
    for (const sx of [-33.6, 33.6]) {
      const col = new THREE.Mesh(colGeo, materials.darkSteel);
      col.position.set(sx, wallHeight * 0.5, z);
      enclosureGroup.add(col);
    }
  }
  for (let x = -28; x <= 28; x += 14) {
    for (const sz of [-33.6, 33.6]) {
      const col = new THREE.Mesh(colGeo, materials.darkSteel);
      col.position.set(x, wallHeight * 0.5, sz);
      enclosureGroup.add(col);
    }
  }

  // Ceiling Roof Trusses & Acoustic Baffles
  const roofTrussGeo = new THREE.BoxGeometry(68, 1.15, 0.75);
  for (let z = -28; z <= 28; z += 9.3) {
    const truss = new THREE.Mesh(roofTrussGeo, materials.darkSteel);
    truss.position.set(0, 23.4, z);
    enclosureGroup.add(truss);
  }
  const longSpineGeo = new THREE.BoxGeometry(0.75, 0.95, 68);
  for (const sx of [-18, 0, 18]) {
    const spine = new THREE.Mesh(longSpineGeo, materials.darkSteel);
    spine.position.set(sx, 23.8, 0);
    enclosureGroup.add(spine);
  }

  const ceilingDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(72, 72),
    materials.arenaWall,
  );
  ceilingDeck.rotation.x = Math.PI / 2;
  ceilingDeck.position.set(0, 25.0, 0);
  enclosureGroup.add(ceilingDeck);

  ArenaStructure.add(enclosureGroup);

  // 4. Central Hanging Stadium Jumbotron & Overhead Ring Truss Rig (Y = 13.4..16.2)
  const jumbotronGroup = new THREE.Group();
  jumbotronGroup.name = 'OverheadJumbotronRig';

  // Outer overhead lighting box truss suspended above the ring (Y = 12.2)
  const trussY = 12.2;
  const trussSpan = 10.6;
  const trussBeamLong = new THREE.BoxGeometry(trussSpan, 0.52, 0.52);
  for (const [tx, tz, ry] of [
    [0, -trussSpan * 0.5, 0],
    [0, trussSpan * 0.5, 0],
    [-trussSpan * 0.5, 0, Math.PI / 2],
    [trussSpan * 0.5, 0, Math.PI / 2],
  ] as const) {
    const beam = new THREE.Mesh(trussBeamLong, materials.silverHardware);
    beam.position.set(tx, trussY, tz);
    beam.rotation.y = ry;
    jumbotronGroup.add(beam);
  }

  // Steel suspension cables from ceiling trusses down to lighting rig
  const cableGeo = new THREE.CylinderGeometry(0.04, 0.04, 11.4, 8);
  for (const [cx, cz] of [
    [-5.0, -5.0],
    [5.0, -5.0],
    [-5.0, 5.0],
    [5.0, 5.0],
  ]) {
    const cable = new THREE.Mesh(cableGeo, materials.darkSteel);
    cable.position.set(cx, trussY + 5.7, cz);
    jumbotronGroup.add(cable);
  }

  // 4-sided Central Hanging Jumbotron Core (Y = 14.2..16.8)
  const coreBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.7, 5.6),
    materials.darkSteel,
  );
  coreBox.position.set(0, 15.2, 0);
  jumbotronGroup.add(coreBox);

  const jumboScreenGeo = new THREE.PlaneGeometry(5.1, 2.25);
  const jumboSides: Array<[number, number, number, number]> = [
    [0, 15.2, 2.83, 0],
    [0, 15.2, -2.83, Math.PI],
    [2.83, 15.2, 0, Math.PI / 2],
    [-2.83, 15.2, 0, -Math.PI / 2],
  ];
  for (const [jx, jy, jz, ry] of jumboSides) {
    const screen = new THREE.Mesh(jumboScreenGeo, materials.sideScreen);
    screen.position.set(jx, jy, jz);
    screen.rotation.y = ry;
    jumbotronGroup.add(screen);
  }

  // Emerald halo crown above Jumbotron
  const halo = new THREE.Mesh(
    new THREE.BoxGeometry(6.0, 0.16, 6.0),
    materials.emeraldEmissive,
  );
  halo.position.set(0, 16.65, 0);
  jumbotronGroup.add(halo);

  // Overhead white spotlight housing cans mounted along the ring box truss
  const canGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.34, 12);
  const canLensGeo = new THREE.CircleGeometry(0.15, 12);
  for (let i = -3; i <= 3; i += 2) {
    for (const sideZ of [-trussSpan * 0.5, trussSpan * 0.5]) {
      const can = new THREE.Mesh(canGeo, materials.darkSteel);
      can.position.set(i * 1.4, trussY - 0.34, sideZ);
      jumbotronGroup.add(can);

      const lens = new THREE.Mesh(canLensGeo, materials.whiteLightEmissive);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(i * 1.4, trussY - 0.52, sideZ);
      jumbotronGroup.add(lens);
    }
  }

  ArenaStructure.add(jumbotronGroup);
  return ArenaStructure;
}
