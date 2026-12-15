import { THREE } from '../engine';
import { ARENA_CONSTANTS } from './arenaConfig';
import { ArenaMaterials } from './materials';

export interface StageBuildResult {
  EntranceStage: THREE.Group;
  Titantron: THREE.Group;
  EntranceRamp: THREE.Group;
}

export function buildStageAndRamp(materials: ArenaMaterials): StageBuildResult {
  const EntranceStage = new THREE.Group();
  EntranceStage.name = 'EntranceStage';

  const Titantron = new THREE.Group();
  Titantron.name = 'Titantron';

  const EntranceRamp = new THREE.Group();
  EntranceRamp.name = 'EntranceRamp';

  const stageY = ARENA_CONSTANTS.STAGE_DECK_Y; // 0.9
  const stageZ = ARENA_CONSTANTS.STAGE_Z; // -25.2
  const rampStartZ = ARENA_CONSTANTS.RAMP_START_Z; // -21.6

  // ============================================================================
  // 1. ENTRANCE STAGE ARCHITECTURE & PORTAL OPENING
  // ============================================================================
  // Main elevated stage platform (spanning Z: -21.6 to -30.5, X: -16.2 to 16.2)
  const stageDeck = new THREE.Mesh(
    new THREE.BoxGeometry(32.4, stageY, 8.9),
    materials.darkSteel,
  );
  stageDeck.position.set(0, stageY * 0.5, -26.05);
  stageDeck.receiveShadow = true;
  stageDeck.castShadow = true;
  EntranceStage.add(stageDeck);

  // Polished dark stage top surface flush to rampStartZ (-21.6)
  const stageTop = new THREE.Mesh(
    new THREE.BoxGeometry(32.0, 0.04, 8.9),
    materials.rampSurface,
  );
  stageTop.position.set(0, stageY - 0.01, -26.05);
  stageTop.receiveShadow = true;
  EntranceStage.add(stageTop);

  // Silver stage front trim fascia & glowing emerald under-lip LED strip (flanking ramp only)
  for (const sideSign of [-1, 1]) {
    const wingFascia = new THREE.Mesh(
      new THREE.BoxGeometry(13.8, 0.16, 0.12),
      materials.silverHardware,
    );
    wingFascia.position.set(sideSign * 9.2, stageY - 0.06, rampStartZ + 0.04);
    EntranceStage.add(wingFascia);

    const wingLed = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 0.06, 0.06),
      materials.emeraldEmissive,
    );
    wingLed.position.set(sideSign * 9.2, stageY - 0.2, rampStartZ + 0.06);
    EntranceStage.add(wingLed);

    // Side stage access stairs on far flanks
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.3, 0.48),
        materials.diamondPlate,
      );
      step.position.set(sideSign * 16.9, 0.15 + s * 0.3, -24.5 - s * 0.48);
      EntranceStage.add(step);
    }
  }

  // Wrestler Entrance Portal / Backstage Tunnel Opening (X: -2.4..+2.4, Y: 0.90..5.25)
  const portalWallGeo = new THREE.BoxGeometry(1.1, 4.7, 3.6);
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(portalWallGeo, materials.darkSteel);
    pillar.position.set(sx * 2.95, stageY + 2.35, -26.2);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    EntranceStage.add(pillar);

    // Emerald inner portal light strip
    const portalLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 4.3, 0.12),
      materials.emeraldEmissive,
    );
    portalLed.position.set(sx * 2.38, stageY + 2.15, -24.42);
    EntranceStage.add(portalLed);

    // Angled metallic portal wing shoulder
    const shoulder = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 4.2, 0.5),
      materials.silverHardware,
    );
    shoulder.position.set(sx * 3.9, stageY + 2.1, -24.7);
    shoulder.rotation.y = sx * -0.24;
    EntranceStage.add(shoulder);
  }

  // Portal header lintel bridging the entrance tunnel
  const portalHeader = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.85, 3.8),
    materials.darkSteel,
  );
  portalHeader.position.set(0, stageY + 4.45, -26.2);
  EntranceStage.add(portalHeader);

  const portalHeaderLed = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.12, 0.12),
    materials.emeraldEmissive,
  );
  portalHeaderLed.position.set(0, stageY + 4.05, -24.35);
  EntranceStage.add(portalHeaderLed);

  // Open backlit backstage tunnel threshold (connects into Gorilla / Backstage corridor)
  const tunnelCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.2, 6.2),
    materials.darkSteel,
  );
  tunnelCeiling.position.set(0, stageY + 4.3, -27.7);
  EntranceStage.add(tunnelCeiling);

  // Embedded emerald LED floor guide strips on stage leading into entrance portal
  for (const sx of [-2.05, 2.05]) {
    const stageStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.025, 6.4),
      materials.emeraldEmissive,
    );
    stageStrip.position.set(sx, stageY + 0.015, -24.8);
    EntranceStage.add(stageStrip);
  }

  // Stage Floor Spot Light Pods (kept far outside the entrance walkway)
  const podGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.24, 12);
  const lensGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12);
  for (let i = -5; i <= 5; i++) {
    if (Math.abs(i) <= 1) continue;
    const pod = new THREE.Mesh(podGeo, materials.darkSteel);
    pod.position.set(i * 2.5, stageY + 0.12, -22.2);
    EntranceStage.add(pod);

    const lens = new THREE.Mesh(lensGeo, materials.emeraldEmissive);
    lens.position.set(i * 2.5, stageY + 0.24, -22.2);
    EntranceStage.add(lens);
  }

  // ============================================================================
  // 2. TITANTRON & STAGE LED SCREENS + STRUCTURAL TRUSSES
  // ============================================================================
  const titanW = 13.0;
  const titanH = 6.4;
  const titanY = 8.95;
  const titanZ = -25.8;

  const titanBacking = new THREE.Mesh(
    new THREE.BoxGeometry(titanW + 0.6, titanH + 0.6, 0.55),
    materials.darkSteel,
  );
  titanBacking.position.set(0, titanY, titanZ - 0.3);
  titanBacking.castShadow = true;
  Titantron.add(titanBacking);

  const titanFrameTop = new THREE.Mesh(
    new THREE.BoxGeometry(titanW + 0.8, 0.22, 0.7),
    materials.silverHardware,
  );
  titanFrameTop.position.set(0, titanY + titanH * 0.5 + 0.2, titanZ - 0.2);
  Titantron.add(titanFrameTop);

  const titanFrameBot = new THREE.Mesh(
    new THREE.BoxGeometry(titanW + 0.8, 0.22, 0.7),
    materials.silverHardware,
  );
  titanFrameBot.position.set(0, titanY - titanH * 0.5 - 0.2, titanZ - 0.2);
  Titantron.add(titanFrameBot);

  const titanDisplay = new THREE.Mesh(
    new THREE.PlaneGeometry(titanW, titanH),
    materials.titantronScreen,
  );
  titanDisplay.position.set(0, titanY, titanZ + 0.02);
  Titantron.add(titanDisplay);

  const supportColGeo = new THREE.BoxGeometry(0.55, 11.8, 0.65);
  for (const sx of [-5.8, 5.8]) {
    const col = new THREE.Mesh(supportColGeo, materials.darkSteel);
    col.position.set(sx, stageY + 5.9, -26.4);
    col.castShadow = true;
    Titantron.add(col);
  }

  // 6 Vertical LED Display Blade Panels
  const bladeGeo = new THREE.PlaneGeometry(1.15, 7.6);
  const bladeBackGeo = new THREE.BoxGeometry(1.32, 7.85, 0.35);
  const bladeOffsets = [
    { x: -7.5, z: -25.2, yaw: 0.12 },
    { x: -9.15, z: -24.75, yaw: 0.2 },
    { x: -10.8, z: -24.15, yaw: 0.28 },
    { x: 7.5, z: -25.2, yaw: -0.12 },
    { x: 9.15, z: -24.75, yaw: -0.2 },
    { x: 10.8, z: -24.15, yaw: -0.28 },
  ];
  for (const b of bladeOffsets) {
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(b.x, stageY + 4.1, b.z);
    bladeGroup.rotation.y = b.yaw;

    const back = new THREE.Mesh(bladeBackGeo, materials.darkSteel);
    back.position.z = -0.18;
    back.castShadow = true;
    bladeGroup.add(back);

    const screen = new THREE.Mesh(bladeGeo, materials.verticalBladeLed);
    screen.position.z = 0.02;
    bladeGroup.add(screen);

    const basePedestal = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.35, 0.65),
      materials.silverHardware,
    );
    basePedestal.position.set(0, -3.98, -0.1);
    bladeGroup.add(basePedestal);

    Titantron.add(bladeGroup);
  }

  // 2 Large Side Wing Screens flanking the blades
  const wingScreenGeo = new THREE.PlaneGeometry(4.4, 3.1);
  const wingBackGeo = new THREE.BoxGeometry(4.7, 3.4, 0.4);
  const wingTowerGeo = new THREE.BoxGeometry(0.45, 7.6, 0.45);
  for (const sx of [-1, 1]) {
    const wingGroup = new THREE.Group();
    wingGroup.position.set(sx * 13.7, stageY + 4.8, -23.4);
    wingGroup.rotation.y = sx * -0.38;

    const back = new THREE.Mesh(wingBackGeo, materials.darkSteel);
    back.position.z = -0.22;
    back.castShadow = true;
    wingGroup.add(back);

    const screen = new THREE.Mesh(wingScreenGeo, materials.sideScreen);
    screen.position.z = 0.02;
    wingGroup.add(screen);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(4.85, 0.16, 0.5),
      materials.silverHardware,
    );
    frame.position.set(0, 1.72, -0.15);
    wingGroup.add(frame);

    const tower = new THREE.Mesh(wingTowerGeo, materials.darkSteel);
    tower.position.set(0, -1.05, -0.35);
    wingGroup.add(tower);

    Titantron.add(wingGroup);
  }

  // Overhead Stage Production Lighting Truss Header
  const stageTruss = new THREE.Mesh(
    new THREE.BoxGeometry(30.4, 0.72, 0.72),
    materials.silverHardware,
  );
  stageTruss.position.set(0, 12.95, -24.4);
  Titantron.add(stageTruss);

  const fixtureBodyGeo = new THREE.BoxGeometry(0.38, 0.34, 0.42);
  const fixtureLensGeo = new THREE.PlaneGeometry(0.28, 0.22);
  for (let i = -7; i <= 7; i++) {
    const x = i * 1.95;
    const fx = new THREE.Mesh(fixtureBodyGeo, materials.darkSteel);
    fx.position.set(x, 12.42, -24.25);
    fx.rotation.x = 0.42;
    Titantron.add(fx);

    const lens = new THREE.Mesh(fixtureLensGeo, materials.whiteLightEmissive);
    lens.position.set(x, 12.33, -24.06);
    lens.rotation.x = 0.42;
    Titantron.add(lens);
  }

  // ============================================================================
  // 3. WIDE, UNOBSTRUCTED ENTRANCE RAMP (Stage Z=-21.6 to Ringside Z=-6.8)
  // ============================================================================
  const slopeEndZ = ARENA_CONSTANTS.RAMP_SLOPE_END_Z; // -9.6
  const aisleEndZ = ARENA_CONSTANTS.RAMP_AISLE_END_Z; // -6.8
  const floorY = ARENA_CONSTANTS.RINGSIDE_FLOOR_Y; // 0.02
  const rampW = ARENA_CONSTANTS.RAMP_WIDTH; // 4.4

  const slopeLengthZ = slopeEndZ - rampStartZ; // 12.0m
  const dropY = stageY - floorY; // 0.88m
  const slopeHyp = Math.hypot(slopeLengthZ, dropY);
  const slopeAngle = Math.atan2(dropY, slopeLengthZ);

  // Sloped ramp surface flush with stage top (Y=0.90) and ringside floor (Y=0.02)
  const rampSlab = new THREE.Mesh(
    new THREE.BoxGeometry(rampW, 0.14, slopeHyp + 0.06),
    materials.rampSurface,
  );
  rampSlab.position.set(0, (stageY + floorY) * 0.5 - 0.07, (rampStartZ + slopeEndZ) * 0.5);
  rampSlab.rotation.x = slopeAngle;
  rampSlab.receiveShadow = true;
  rampSlab.castShadow = true;
  EntranceRamp.add(rampSlab);

  // Solid under-ramp support wedge (no gaps or hurdles)
  const rampPlinthShape = new THREE.Shape();
  rampPlinthShape.moveTo(rampStartZ, 0);
  rampPlinthShape.lineTo(slopeEndZ, 0);
  rampPlinthShape.lineTo(slopeEndZ, floorY);
  rampPlinthShape.lineTo(rampStartZ, stageY - 0.02);
  rampPlinthShape.closePath();
  const rampPlinthGeo = new THREE.ExtrudeGeometry(rampPlinthShape, {
    depth: rampW - 0.2,
    bevelEnabled: false,
  });
  rampPlinthGeo.rotateY(-Math.PI / 2);
  rampPlinthGeo.translate((rampW - 0.2) * 0.5, 0, 0);
  const rampPlinth = new THREE.Mesh(rampPlinthGeo, materials.darkSteel);
  rampPlinth.receiveShadow = true;
  EntranceRamp.add(rampPlinth);

  // Seamless level aisle floor connecting ramp foot (Z=-9.6) to ringside mat (Z=-6.8)
  const aisleWalkway = new THREE.Mesh(
    new THREE.BoxGeometry(rampW, 0.02, slopeEndZ - aisleEndZ + 0.6),
    materials.rampSurface,
  );
  aisleWalkway.position.set(0, floorY - 0.008, (slopeEndZ + aisleEndZ) * 0.5);
  aisleWalkway.receiveShadow = true;
  EntranceRamp.add(aisleWalkway);

  // Flush emerald LED side strips & outer low side barricades (4.4m clear walkway!)
  for (const sx of [-1, 1]) {
    const ledChannel = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.025, slopeHyp),
      materials.emeraldEmissive,
    );
    ledChannel.position.set(sx * (rampW * 0.5 - 0.14), (stageY + floorY) * 0.5 + 0.005, (rampStartZ + slopeEndZ) * 0.5);
    ledChannel.rotation.x = slopeAngle;
    EntranceRamp.add(ledChannel);

    const aisleLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.015, 3.0),
      materials.emeraldEmissive,
    );
    aisleLed.position.set(sx * (rampW * 0.5 - 0.14), floorY + 0.004, -8.2);
    EntranceRamp.add(aisleLed);

    // Outer crowd-separation side barricades flanking the ramp (outside walkway)
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.96, slopeLengthZ + 2.8),
      materials.barricadePad,
    );
    sideWall.position.set(sx * (rampW * 0.5 + 0.18), 0.48, -14.2);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    EntranceRamp.add(sideWall);

    const sideLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.24, slopeLengthZ + 2.4),
      materials.barricadeLed,
    );
    sideLed.position.set(sx * (rampW * 0.5 + 0.07), 0.62, -14.2);
    EntranceRamp.add(sideLed);

    const railCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.05, slopeLengthZ + 2.9),
      materials.silverHardware,
    );
    railCap.position.set(sx * (rampW * 0.5 + 0.18), 0.98, -14.2);
    EntranceRamp.add(railCap);
  }

  return { EntranceStage, Titantron, EntranceRamp };
}
