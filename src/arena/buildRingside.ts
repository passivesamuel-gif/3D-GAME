import { THREE } from '../engine';
import { ARENA_CONSTANTS, ARENA_COORDINATES } from './arenaConfig';
import { MatchPropResources, buildAnnounceTableAsset } from './buildMatchProps';
import { ArenaMaterials } from './materials';

export interface RingsideBuildResult {
  Ringside: THREE.Group;
  Barricades: THREE.Group;
  CommentaryArea: THREE.Group;
}

export function buildRingsideAndCommentary(
  materials: ArenaMaterials,
  propResources: MatchPropResources,
): RingsideBuildResult {
  const Ringside = new THREE.Group();
  Ringside.name = 'Ringside';

  const Barricades = new THREE.Group();
  Barricades.name = 'Barricades';

  const CommentaryArea = new THREE.Group();
  CommentaryArea.name = 'CommentaryArea';

  const floorY = ARENA_CONSTANTS.RINGSIDE_FLOOR_Y; // 0.02

  // ============================================================================
  // 1. PADDED RINGSIDE FLOOR MAT & CAMERA POSITIONS
  // ============================================================================
  const matWidth = 14.4;
  const matDepth = 14.4;
  const ringsideFloor = new THREE.Mesh(
    new THREE.BoxGeometry(matWidth, floorY, matDepth),
    materials.ringsideMat,
  );
  ringsideFloor.position.set(0, floorY * 0.5, 0);
  ringsideFloor.receiveShadow = true;
  Ringside.add(ringsideFloor);

  // Subtle emerald & silver ringside mat perimeter inlay strip
  const borderStripW = 13.5;
  const inlayGeo = new THREE.BoxGeometry(borderStripW, 0.005, 0.06);
  for (const [ix, iz, ry] of [
    [0, 6.6, 0],
    [6.6, 0, Math.PI / 2],
    [-6.6, 0, Math.PI / 2],
  ] as const) {
    const inlay = new THREE.Mesh(inlayGeo, materials.emeraldEmissive);
    inlay.position.set(ix, floorY + 0.003, iz);
    inlay.rotation.y = ry;
    Ringside.add(inlay);
  }

  // Two Ringside Broadcast Camera Rigs (Steadicam / Jib Pedestals)
  const camPositions: Array<[number, number, number]> = [
    [5.6, floorY, 5.4],
    [-5.6, floorY, -5.2],
  ];
  for (const [cx, cy, cz] of camPositions) {
    const camRig = new THREE.Group();
    camRig.position.set(cx, cy, cz);
    camRig.lookAt(0, 1.4, 0);

    const tripodBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.34, 0.14, 12),
      materials.darkSteel,
    );
    tripodBase.position.y = 0.07;
    camRig.add(tripodBase);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 1.32, 12),
      materials.silverHardware,
    );
    mast.position.y = 0.72;
    camRig.add(mast);

    const camBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.44),
      materials.darkSteel,
    );
    camBody.position.set(0, 1.44, 0);
    camBody.castShadow = true;
    camRig.add(camBody);

    const lensBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 0.22, 14),
      materials.silverHardware,
    );
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, 1.44, 0.28);
    camRig.add(lensBarrel);

    const tallyLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.03, 0.03),
      materials.emeraldEmissive,
    );
    tallyLed.position.set(0, 1.57, 0.14);
    camRig.add(tallyLed);

    Ringside.add(camRig);
  }

  // ============================================================================
  // 2. RINGSIDE BARRICADES (Surrounds ring, opens seamlessly to EntranceRamp)
  // ============================================================================
  const bH = 1.08;
  const bHalfX = ARENA_CONSTANTS.BARRICADE_HALF_X; // 6.8
  const bHalfZ = ARENA_CONSTANTS.BARRICADE_HALF_Z; // 6.8

  function addBarricadeSegment(
    x: number,
    z: number,
    length: number,
    rotY: number,
    withLedScreen: boolean,
  ) {
    const seg = new THREE.Group();
    seg.position.set(x, floorY, z);
    seg.rotation.y = rotY;

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(length, bH - 0.08, 0.26),
      materials.barricadePad,
    );
    wall.position.y = (bH - 0.08) * 0.5;
    wall.castShadow = true;
    wall.receiveShadow = true;
    seg.add(wall);

    // Padded top bolster rail
    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, length, 12),
      materials.barricadePad,
    );
    bolster.rotation.z = Math.PI / 2;
    bolster.position.y = bH - 0.08;
    seg.add(bolster);

    // Steel floor base runner
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(length + 0.04, 0.05, 0.34),
      materials.darkSteel,
    );
    runner.position.y = 0.025;
    seg.add(runner);

    if (withLedScreen) {
      const ledRibbon = new THREE.Mesh(
        new THREE.PlaneGeometry(length - 0.25, 0.42),
        materials.barricadeLed,
      );
      ledRibbon.position.set(0, 0.54, 0.136);
      seg.add(ledRibbon);

      const ledBack = new THREE.Mesh(
        new THREE.PlaneGeometry(length - 0.25, 0.42),
        materials.barricadeLed,
      );
      ledBack.position.set(0, 0.54, -0.136);
      ledBack.rotation.y = Math.PI;
      seg.add(ledBack);
    }

    Barricades.add(seg);
  }

  // South wall (facing hard-cam/entrance): continuous 13.6m
  addBarricadeSegment(0, bHalfZ, bHalfX * 2, Math.PI, true);
  // East wall (+X)
  addBarricadeSegment(bHalfX, 0, bHalfZ * 2, -Math.PI / 2, true);
  // West wall (-X)
  addBarricadeSegment(-bHalfX, 0, bHalfZ * 2, Math.PI / 2, true);
  // North wall (-Z) split around the 4.6m EntranceRamp opening (X = -2.3..+2.3)
  addBarricadeSegment(-4.58, -bHalfZ, 4.45, 0, true);
  addBarricadeSegment(4.58, -bHalfZ, 4.45, 0, true);

  // Corner silver steel stanchion caps
  const cornerPostGeo = new THREE.BoxGeometry(0.32, bH + 0.04, 0.32);
  for (const [cx, cz] of [
    [-bHalfX, -bHalfZ],
    [bHalfX, -bHalfZ],
    [-bHalfX, bHalfZ],
    [bHalfX, bHalfZ],
    [-2.34, -bHalfZ],
    [2.34, -bHalfZ],
  ]) {
    const cap = new THREE.Mesh(cornerPostGeo, materials.silverHardware);
    cap.position.set(cx, floorY + (bH + 0.04) * 0.5, cz);
    Barricades.add(cap);
  }

  // ============================================================================
  // 3. BROADCAST ANNOUNCE TABLE & TIMEKEEPER STATION (Matches Reference Photos)
  // ============================================================================
  const deskAsset = buildAnnounceTableAsset(propResources, materials, {
    includeChairs: true,
    breakable: false,
    withBroadcastStripes: true,
  });
  const deskGroup = deskAsset.root;
  deskGroup.position.copy(ARENA_COORDINATES.commentaryArea.deskPosition);
  deskGroup.rotation.y = ARENA_COORDINATES.commentaryArea.deskRotationY;

  // Contact shadow under announce desk
  const deskShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), materials.contactShadow);
  deskShadow.rotation.x = -Math.PI / 2;
  deskShadow.position.set(0, 0.004, -0.25);
  deskGroup.add(deskShadow);

  CommentaryArea.add(deskGroup);

  // Timekeeper / Ring Announcer Station on opposite ringside flank
  const tkGroup = new THREE.Group();
  tkGroup.position.copy(ARENA_COORDINATES.commentaryArea.timekeeperDeskPosition);
  tkGroup.rotation.y = Math.PI / 2;

  const tkTable = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.76, 0.72),
    materials.deskBody,
  );
  tkTable.position.set(0, 0.38, 0);
  tkTable.castShadow = true;
  tkTable.receiveShadow = true;
  tkGroup.add(tkTable);

  const tkTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.05, 0.8),
    materials.silverHardware,
  );
  tkTop.position.set(0, 0.785, 0);
  tkGroup.add(tkTop);

  // Brass/silver Championship Ring Bell on Timekeeper Table
  const bellMount = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.32),
    materials.darkSteel,
  );
  bellMount.position.set(-0.35, 0.83, 0.08);
  tkGroup.add(bellMount);

  const ringBell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.09, 20),
    materials.silverHardware,
  );
  ringBell.position.set(-0.35, 0.9, 0.08);
  tkGroup.add(ringBell);

  const tkMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.04), materials.darkSteel);
  tkMonitor.position.set(0.35, 0.98, -0.05);
  tkGroup.add(tkMonitor);

  const tkScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.25), materials.monitorScreen);
  tkScreen.position.set(0.35, 0.98, -0.072);
  tkScreen.rotation.y = Math.PI;
  tkGroup.add(tkScreen);

  CommentaryArea.add(tkGroup);

  return { Ringside, Barricades, CommentaryArea };
}
