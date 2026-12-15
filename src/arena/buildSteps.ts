import { THREE } from '../engine';
import { ARENA_CONSTANTS } from './arenaConfig';
import { ArenaMaterials } from './materials';

export function buildRingSteps(materials: ArenaMaterials): THREE.Group {
  const RingSteps = new THREE.Group();
  RingSteps.name = 'RingSteps';

  const floorY = ARENA_CONSTANTS.RINGSIDE_FLOOR_Y;

  // Position cleanly along the -X side near the SW corner (grounded on ringside mat Y = 0.02)
  const stepsUnit = new THREE.Group();
  stepsUnit.position.set(-3.82, floorY, 2.38);

  const width = 0.88;
  const stepHeights = [0.22, 0.44, 0.66, 0.88];
  const stepDepth = 0.34;
  const startZ = -0.68;

  // 1. Individual steel step risers + diamond-plate tread decks
  for (let i = 0; i < stepHeights.length; i++) {
    const h = stepHeights[i];
    const zCenter = startZ + i * stepDepth + stepDepth * 0.5;

    // Dark steel structural riser frame
    const riser = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.04, h - 0.025, stepDepth - 0.015),
      materials.darkSteel,
    );
    riser.position.set(0, (h - 0.025) * 0.5, zCenter);
    riser.castShadow = true;
    riser.receiveShadow = true;
    stepsUnit.add(riser);

    // Metallic diamond-plate tread top surface
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.032, stepDepth + 0.01),
      materials.diamondPlate,
    );
    tread.position.set(0, h - 0.012, zCenter);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stepsUnit.add(tread);

    // Silver brushed front nosing lip for crisp highlight
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.01, 0.022, 0.025),
      materials.silverHardware,
    );
    lip.position.set(0, h - 0.01, zCenter - stepDepth * 0.5);
    stepsUnit.add(lip);
  }

  // 2. Stepped steel side stringer plates & welded side grab rails
  const sideRailGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.85, 10);
  const railPostGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.24, 10);
  for (const sx of [-width * 0.48, width * 0.48]) {
    // Lower base runner bar sitting directly on floor
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.04, stepDepth * 4 + 0.04),
      materials.darkSteel,
    );
    runner.position.set(sx, 0.02, 0);
    stepsUnit.add(runner);

    // Angled side safety rail on outer and inner edges
    const rail = new THREE.Mesh(sideRailGeo, materials.silverHardware);
    rail.position.set(sx, 0.68, -0.05);
    rail.rotation.x = Math.PI / 2 - 0.54;
    rail.castShadow = true;
    stepsUnit.add(rail);

    const frontPost = new THREE.Mesh(railPostGeo, materials.silverHardware);
    frontPost.position.set(sx, 0.44, -0.45);
    stepsUnit.add(frontPost);

    const backPost = new THREE.Mesh(railPostGeo, materials.silverHardware);
    backPost.position.set(sx, 0.88, 0.48);
    stepsUnit.add(backPost);
  }

  // 3. Rubber anti-slip floor contact feet
  const footPadGeo = new THREE.BoxGeometry(0.08, 0.016, 0.08);
  for (const fx of [-0.38, 0.38]) {
    for (const fz of [-0.62, 0.62]) {
      const foot = new THREE.Mesh(footPadGeo, materials.barricadePad);
      foot.position.set(fx, 0.008, fz);
      stepsUnit.add(foot);
    }
  }

  // Soft radial contact shadow under steps
  const stepsShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.9), materials.contactShadow);
  stepsShadow.rotation.x = -Math.PI / 2;
  stepsShadow.position.set(0, 0.003, 0);
  stepsUnit.add(stepsShadow);

  RingSteps.add(stepsUnit);
  return RingSteps;
}
