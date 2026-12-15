import { THREE } from '../engine';
import { ARENA_CONSTANTS } from './arenaConfig';
import { ArenaMaterials } from './materials';

export const TURNBUCKLE_ANCHOR_COORD = 2.975;

export interface RingBuildResult {
  WrestlingRing: THREE.Group;
  Turnbuckles: THREE.Group;
}

export function buildWrestlingRingAndTurnbuckles(materials: ArenaMaterials): RingBuildResult {
  const WrestlingRing = new THREE.Group();
  WrestlingRing.name = 'WrestlingRing';

  const Turnbuckles = new THREE.Group();
  Turnbuckles.name = 'Turnbuckles';

  const half = ARENA_CONSTANTS.RING_HALF; // 3.3
  const canvasY = ARENA_CONSTANTS.CANVAS_Y; // 1.09
  const floorY = ARENA_CONSTANTS.RINGSIDE_FLOOR_Y; // 0.02

  // 1. Under-ring steel structural chassis & support jacks
  const frameGroup = new THREE.Group();
  frameGroup.name = 'RingUnderStructure';

  const beamGeo = new THREE.BoxGeometry(6.32, 0.14, 0.14);
  const beamPositions: Array<[number, number, number, number]> = [
    [0, 0.92, -3.1, 0],
    [0, 0.92, 3.1, 0],
    [-3.1, 0.92, 0, Math.PI / 2],
    [3.1, 0.92, 0, Math.PI / 2],
    [0, 0.92, -1.05, 0],
    [0, 0.92, 1.05, 0],
    [-1.05, 0.92, 0, Math.PI / 2],
    [1.05, 0.92, 0, Math.PI / 2],
  ];
  for (const [bx, by, bz, ry] of beamPositions) {
    const beam = new THREE.Mesh(beamGeo, materials.ringFrameSteel);
    beam.position.set(bx, by, bz);
    beam.rotation.y = ry;
    beam.castShadow = true;
    beam.receiveShadow = true;
    frameGroup.add(beam);
  }

  // Vertical support stanchions & heavy base pads grounded at floorY
  const jackColGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.88, 12);
  const jackFootGeo = new THREE.BoxGeometry(0.28, 0.04, 0.28);
  const jackCoords: Array<[number, number]> = [
    [-2.4, -2.4],
    [0, -2.4],
    [2.4, -2.4],
    [-2.4, 0],
    [0, 0],
    [2.4, 0],
    [-2.4, 2.4],
    [0, 2.4],
    [2.4, 2.4],
  ];
  for (const [jx, jz] of jackCoords) {
    const col = new THREE.Mesh(jackColGeo, materials.ringFrameSteel);
    col.position.set(jx, floorY + 0.44, jz);
    frameGroup.add(col);

    const foot = new THREE.Mesh(jackFootGeo, materials.darkSteel);
    foot.position.set(jx, floorY + 0.02, jz);
    frameGroup.add(foot);
  }

  // Sub-deck plank bed beneath padded mat
  const subDeck = new THREE.Mesh(
    new THREE.BoxGeometry(6.48, 0.06, 6.48),
    materials.ringFrameSteel,
  );
  subDeck.position.set(0, 1.0, 0);
  frameGroup.add(subDeck);
  WrestlingRing.add(frameGroup);

  // 2. Ring Canvas & Padded Perimeter Mat (Top strictly at Y = 1.09)
  const canvasThickness = 0.06;
  const canvasGeo = new THREE.BoxGeometry(ARENA_CONSTANTS.RING_SIZE, canvasThickness, ARENA_CONSTANTS.RING_SIZE);
  const canvasMesh = new THREE.Mesh(canvasGeo, materials.ringCanvas);
  canvasMesh.name = 'RingCanvas';
  canvasMesh.position.set(0, canvasY - canvasThickness * 0.5, 0);
  canvasMesh.receiveShadow = true;
  canvasMesh.castShadow = true;
  WrestlingRing.add(canvasMesh);

  // Padded dark outer edge molding around canvas perimeter (flush below top edge)
  const trimBarLong = new THREE.BoxGeometry(ARENA_CONSTANTS.RING_SIZE + 0.06, 0.065, 0.055);
  const trimOffsets: Array<[number, number, number, number]> = [
    [0, canvasY - 0.036, -half - 0.01, 0],
    [0, canvasY - 0.036, half + 0.01, 0],
    [-half - 0.01, canvasY - 0.036, 0, Math.PI / 2],
    [half + 0.01, canvasY - 0.036, 0, Math.PI / 2],
  ];
  for (const [tx, ty, tz, ry] of trimOffsets) {
    const trim = new THREE.Mesh(trimBarLong, materials.ringEdgePad);
    trim.position.set(tx, ty, tz);
    trim.rotation.y = ry;
    trim.receiveShadow = true;
    WrestlingRing.add(trim);
  }

  // 3. Four-Sided LED Ring Apron & Silver Hardware Valance
  const apronHeight = 0.94;
  const apronCenterY = floorY + 0.08 + apronHeight * 0.5;
  const apronPanelGeo = new THREE.PlaneGeometry(6.32, apronHeight);
  const apronBackGeo = new THREE.BoxGeometry(6.36, apronHeight + 0.04, 0.04);
  const apronRailGeo = new THREE.BoxGeometry(6.42, 0.045, 0.06);
  const lowerValanceGeo = new THREE.BoxGeometry(6.38, 0.08, 0.05);

  const apronSides: Array<{ pos: [number, number, number]; rotY: number; nZ: number; nX: number }> = [
    { pos: [0, apronCenterY, half + 0.01], rotY: 0, nX: 0, nZ: 1 },
    { pos: [0, apronCenterY, -half - 0.01], rotY: Math.PI, nX: 0, nZ: -1 },
    { pos: [half + 0.01, apronCenterY, 0], rotY: Math.PI / 2, nX: 1, nZ: 0 },
    { pos: [-half - 0.01, apronCenterY, 0], rotY: -Math.PI / 2, nX: -1, nZ: 0 },
  ];

  for (const side of apronSides) {
    const apronUnit = new THREE.Group();
    apronUnit.position.set(side.pos[0], side.pos[1], side.pos[2]);
    apronUnit.rotation.y = side.rotY;

    const backing = new THREE.Mesh(apronBackGeo, materials.apronTrim);
    backing.position.set(0, 0, -0.025);
    backing.castShadow = true;
    backing.receiveShadow = true;
    apronUnit.add(backing);

    const ledFace = new THREE.Mesh(apronPanelGeo, materials.apronLed);
    ledFace.position.set(0, 0, 0.002);
    apronUnit.add(ledFace);

    const topRail = new THREE.Mesh(apronRailGeo, materials.silverHardware);
    topRail.position.set(0, apronHeight * 0.5 + 0.015, 0.005);
    apronUnit.add(topRail);

    const botRail = new THREE.Mesh(apronRailGeo, materials.silverHardware);
    botRail.position.set(0, -apronHeight * 0.5 - 0.015, 0.005);
    apronUnit.add(botRail);

    const valance = new THREE.Mesh(lowerValanceGeo, materials.ringEdgePad);
    valance.position.set(0, -apronHeight * 0.5 - 0.06, -0.01);
    apronUnit.add(valance);

    // Emerald corner vertical accent strips on apron
    const stripGeo = new THREE.BoxGeometry(0.04, apronHeight, 0.02);
    for (const sx of [-3.12, 3.12]) {
      const strip = new THREE.Mesh(stripGeo, materials.emeraldEmissive);
      strip.position.set(sx, 0, 0.004);
      apronUnit.add(strip);
    }

    WrestlingRing.add(apronUnit);
  }

  // Grounding contact shadow beneath the ring
  const ringShadow = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), materials.contactShadow);
  ringShadow.rotation.x = -Math.PI / 2;
  ringShadow.position.set(0, floorY + 0.004, 0);
  WrestlingRing.add(ringShadow);

  // 4. Four Steel Corner Posts + Welded Gussets + Base Plates
  const postRadius = ARENA_CONSTANTS.POST_RADIUS;
  const postTotalHeight = ARENA_CONSTANTS.POST_HEIGHT - floorY;
  const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, postTotalHeight, 24);
  const postCapGeo = new THREE.CylinderGeometry(postRadius * 1.15, postRadius * 1.05, 0.06, 24);
  const postBaseGeo = new THREE.CylinderGeometry(postRadius * 1.9, postRadius * 2.1, 0.05, 16);
  const postCollarGeo = new THREE.CylinderGeometry(postRadius * 1.25, postRadius * 1.25, 0.06, 20);
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8);

  // 5. Twelve Turnbuckle Assemblies (3 per corner at Y = 1.48, 1.92, 2.36)
  const padGeo = new THREE.CylinderGeometry(0.062, 0.074, 0.28, 18);
  padGeo.rotateZ(Math.PI / 2); // Align along +X local
  const padBandGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.026, 18);
  padBandGeo.rotateZ(Math.PI / 2);
  const rodGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.17, 10);
  rodGeo.rotateZ(Math.PI / 2);
  const bodyHexGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.085, 6);
  bodyHexGeo.rotateZ(Math.PI / 2);
  const shackleGeo = new THREE.TorusGeometry(0.032, 0.009, 10, 18);
  const lugCollarGeo = new THREE.CylinderGeometry(postRadius + 0.012, postRadius + 0.012, 0.045, 20);

  const cornerSigns: Array<[number, number]> = [
    [-1, -1], // NW
    [1, -1],  // NE
    [-1, 1],  // SW
    [1, 1],   // SE
  ];

  for (const [sx, sz] of cornerSigns) {
    const px = sx * half;
    const pz = sz * half;

    const postGroup = new THREE.Group();
    postGroup.position.set(px, 0, pz);

    const postMesh = new THREE.Mesh(postGeo, materials.cornerPost);
    postMesh.position.y = floorY + postTotalHeight * 0.5;
    postMesh.castShadow = true;
    postMesh.receiveShadow = true;
    postGroup.add(postMesh);

    const cap = new THREE.Mesh(postCapGeo, materials.silverHardware);
    cap.position.y = ARENA_CONSTANTS.POST_HEIGHT + 0.02;
    postGroup.add(cap);

    const base = new THREE.Mesh(postBaseGeo, materials.darkSteel);
    base.position.y = floorY + 0.025;
    postGroup.add(base);

    // 4 anchor bolts on base plate
    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2 + Math.PI / 4;
      const bolt = new THREE.Mesh(boltGeo, materials.silverHardware);
      bolt.position.set(Math.cos(ang) * 0.125, floorY + 0.055, Math.sin(ang) * 0.125);
      postGroup.add(bolt);
    }

    // Steel collar where post enters canvas level
    const deckCollar = new THREE.Mesh(postCollarGeo, materials.darkSteel);
    deckCollar.position.y = canvasY + 0.015;
    postGroup.add(deckCollar);

    // Horizontal gusset arm into ring steel sub-frame
    const gusset = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.12),
      materials.ringFrameSteel,
    );
    gusset.position.set(-sx * 0.12, 0.92, -sz * 0.12);
    gusset.rotation.y = Math.atan2(sz, sx);
    postGroup.add(gusset);

    WrestlingRing.add(postGroup);

    // Angle pointing diagonally inward from corner post (px, pz) toward ring center (0, 0)
    const dirX = -sx / Math.SQRT2;
    const dirZ = -sz / Math.SQRT2;
    const inwardYaw = Math.atan2(-dirZ, dirX);

    // Exact radial distance from corner post to rope corner intersection (2.975, 2.975)
    const targetDist = Math.SQRT2 * (half - TURNBUCKLE_ANCHOR_COORD); // ~0.4596m

    for (let level = 0; level < ARENA_CONSTANTS.ROPE_HEIGHTS.length; level++) {
      const y = ARENA_CONSTANTS.ROPE_HEIGHTS[level];

      const tbUnit = new THREE.Group();
      tbUnit.position.set(px, y, pz);

      // Welded steel collar around corner post
      const lugCollar = new THREE.Mesh(lugCollarGeo, materials.darkSteel);
      tbUnit.add(lugCollar);

      // Rotating sub-assembly aligned strictly along inward diagonal (+X local -> inward)
      const arm = new THREE.Group();
      arm.rotation.y = inwardYaw;

      // Post eye-ring
      const postEye = new THREE.Mesh(shackleGeo, materials.silverHardware);
      postEye.position.set(postRadius + 0.025, 0, 0);
      arm.add(postEye);

      // Threaded metallic tension rod & hex barrel
      const rod = new THREE.Mesh(rodGeo, materials.silverHardware);
      rod.position.set(postRadius + 0.085, 0, 0);
      arm.add(rod);

      const hexBody = new THREE.Mesh(bodyHexGeo, materials.silverHardware);
      hexBody.position.set(postRadius + 0.095, 0, 0);
      arm.add(hexBody);

      // Padded black turnbuckle cushion
      const padCenter = 0.295;
      const pad = new THREE.Mesh(padGeo, materials.turnbucklePad);
      pad.position.set(padCenter, 0, 0);
      pad.castShadow = true;
      pad.receiveShadow = true;
      arm.add(pad);

      // Emerald & silver accent bands on turnbuckle pad
      const outerBand = new THREE.Mesh(padBandGeo, materials.turnbuckleAccent);
      outerBand.position.set(padCenter - 0.11, 0, 0);
      arm.add(outerBand);

      const innerBand = new THREE.Mesh(padBandGeo, materials.turnbuckleAccent);
      innerBand.position.set(padCenter + 0.11, 0, 0);
      arm.add(innerBand);

      // Tension hook / shackle ring positioned strictly at targetDist so ropes clasp cleanly
      const ropeShackle = new THREE.Mesh(shackleGeo, materials.silverHardware);
      ropeShackle.position.set(targetDist, 0, 0);
      ropeShackle.rotation.x = Math.PI / 2;
      arm.add(ropeShackle);

      tbUnit.add(arm);
      Turnbuckles.add(tbUnit);
    }
  }

  return { WrestlingRing, Turnbuckles };
}
