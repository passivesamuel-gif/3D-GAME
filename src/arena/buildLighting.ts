import { THREE } from '../engine';
import { LightingPreset } from './arenaConfig';

export interface LightingController {
  group: THREE.Group;
  setPreset: (preset: LightingPreset) => void;
  setEntranceTint: (colorHex: number | null) => void;
  setThemeAccent: (colorHex: number, preset: LightingPreset) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function buildLightingSystem(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): LightingController {
  const group = new THREE.Group();
  group.name = 'LightingSystem';

  // Controlled broadcast arena haze (never pitch black, matches enclosed stadium walls)
  const fogColor = 0x0a0f14;
  scene.background = new THREE.Color(fogColor);
  scene.fog = new THREE.FogExp2(fogColor, 0.0095);

  // 1. HemisphereLight for natural stadium bounce illumination
  const hemiLight = new THREE.HemisphereLight(0xdcebff, 0x1b242c, 1.15);
  hemiLight.position.set(0, 24, 0);
  group.add(hemiLight);

  // 2. Primary Broadcast Ring Key Light (casts crisp soft shadows onto white canvas & ringside)
  const keyLight = new THREE.DirectionalLight(0xfffdf8, 2.25);
  keyLight.position.set(9.5, 20.0, 10.5);
  keyLight.target.position.set(0, 1.09, 0);
  group.add(keyLight.target);

  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -11;
    keyLight.shadow.camera.right = 11;
    keyLight.shadow.camera.top = 11;
    keyLight.shadow.camera.bottom = -11;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
  }
  group.add(keyLight);

  // 3. Cool Counter-Fill DirectionalLight (ensures ring corners & aprons never crush to black)
  const fillLight = new THREE.DirectionalLight(0xd8e8ff, 0.95);
  fillLight.position.set(-12, 14, -9);
  fillLight.target.position.set(0, 1.0, 0);
  group.add(fillLight.target);
  group.add(fillLight);

  // 4. Overhead Ring Spotlights (white 5600K broadcast ring illumination from truss corners)
  const ringSpots: THREE.SpotLight[] = [];
  const ringSpotCoords: Array<[number, number, number, number, number]> = [
    [-4.8, 11.8, -4.8, -0.8, -0.8],
    [4.8, 11.8, -4.8, 0.8, -0.8],
    [-4.8, 11.8, 4.8, -0.8, 0.8],
    [4.8, 11.8, 4.8, 0.8, 0.8],
  ];
  for (const [sx, sy, sz, tx, tz] of ringSpotCoords) {
    const spot = new THREE.SpotLight(0xf8fbff, 38, 26, Math.PI / 4.2, 0.45, 1.35);
    spot.position.set(sx, sy, sz);
    spot.target.position.set(tx, 1.09, tz);
    group.add(spot.target);
    group.add(spot);
    ringSpots.push(spot);
  }

  // 5. Subtle Emerald Accent Rim & Truss Lights
  const ringEmeraldAccents: THREE.PointLight[] = [];
  for (const [ex, ey, ez] of [
    [-5.8, 9.5, 0],
    [5.8, 9.5, 0],
    [0, 1.2, -5.2],
    [0, 1.2, 5.2],
  ] as const) {
    const accent = new THREE.PointLight(0x10b981, 10, 16, 1.5);
    accent.position.set(ex, ey, ez);
    group.add(accent);
    ringEmeraldAccents.push(accent);
  }

  // 6. Independent Entrance Stage & Ramp Lighting System
  const stageKeySpot = new THREE.SpotLight(0xf0fdf9, 75, 36, Math.PI / 3.5, 0.5, 1.3);
  stageKeySpot.position.set(0, 13.5, -18.5);
  stageKeySpot.target.position.set(0, 1.5, -25.0);
  group.add(stageKeySpot.target);
  group.add(stageKeySpot);

  const stageEmeraldLeft = new THREE.SpotLight(0x10b981, 55, 28, Math.PI / 4, 0.55, 1.3);
  stageEmeraldLeft.position.set(-10.5, 12.2, -21.5);
  stageEmeraldLeft.target.position.set(-5.0, 1.2, -24.5);
  group.add(stageEmeraldLeft.target);
  group.add(stageEmeraldLeft);

  const stageEmeraldRight = new THREE.SpotLight(0x10b981, 55, 28, Math.PI / 4, 0.55, 1.3);
  stageEmeraldRight.position.set(10.5, 12.2, -21.5);
  stageEmeraldRight.target.position.set(5.0, 1.2, -24.5);
  group.add(stageEmeraldRight.target);
  group.add(stageEmeraldRight);

  const rampWash = new THREE.SpotLight(0xeefcf6, 48, 26, Math.PI / 3.4, 0.55, 1.35);
  rampWash.position.set(0, 10.5, -14.2);
  rampWash.target.position.set(0, 0.3, -14.5);
  group.add(rampWash.target);
  group.add(rampWash);

  // 7. Soft Volumetric Atmospheric Light Cones (Zero post-processing cost for Android!)
  const beamGeo = new THREE.CylinderGeometry(0.28, 3.6, 11.4, 16, 1, true);
  const whiteBeamMat = new THREE.MeshBasicMaterial({
    color: 0xeaf4ff,
    transparent: true,
    opacity: 0.04,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const emeraldBeamMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  // Ring overhead subtle haze beams
  for (const [bx, bz, rx, rz] of [
    [-4.6, -4.6, -0.26, 0.26],
    [4.6, -4.6, -0.26, -0.26],
    [-4.6, 4.6, 0.26, 0.26],
    [4.6, 4.6, 0.26, -0.26],
  ]) {
    const beam = new THREE.Mesh(beamGeo, whiteBeamMat);
    beam.position.set(bx * 0.65, 6.8, bz * 0.65);
    beam.rotation.set(rx, 0, rz);
    group.add(beam);
  }

  // Stage emerald sweep beams (swept gently in update())
  const stageBeams: THREE.Mesh[] = [];
  for (const bx of [-11.5, -6.5, 6.5, 11.5]) {
    const sBeam = new THREE.Mesh(beamGeo, emeraldBeamMat);
    sBeam.position.set(bx, 7.6, -21.8);
    sBeam.rotation.x = 0.28;
    sBeam.rotation.z = bx < 0 ? -0.18 : 0.18;
    group.add(sBeam);
    stageBeams.push(sBeam);
  }

  let baseAccentHex = 0x10b981;
  let activePreset: LightingPreset = 'weekly';

  function setPreset(preset: LightingPreset) {
    activePreset = preset;
    if (preset === 'weekly') {
      scene.fog = new THREE.FogExp2(0x0a0f14, 0.009);
      hemiLight.intensity = 1.15;
      keyLight.intensity = 2.25;
      fillLight.intensity = 0.95;
      for (const s of ringSpots) s.intensity = 38;
      for (const a of ringEmeraldAccents) a.intensity = 9;
      stageKeySpot.intensity = 72;
      stageEmeraldLeft.intensity = 52;
      stageEmeraldRight.intensity = 52;
      rampWash.intensity = 46;
      whiteBeamMat.opacity = 0.036;
      emeraldBeamMat.opacity = 0.048;
    } else {
      scene.fog = new THREE.FogExp2(0x060a0e, 0.0115);
      hemiLight.intensity = 0.82;
      keyLight.intensity = 2.55;
      fillLight.intensity = 0.78;
      for (const s of ringSpots) s.intensity = 54;
      for (const a of ringEmeraldAccents) a.intensity = 18;
      stageKeySpot.intensity = 88;
      stageEmeraldLeft.intensity = 82;
      stageEmeraldRight.intensity = 82;
      rampWash.intensity = 62;
      whiteBeamMat.opacity = 0.055;
      emeraldBeamMat.opacity = 0.082;
    }
  }

  function applyAccentColor(col: number) {
    stageEmeraldLeft.color.setHex(col);
    stageEmeraldRight.color.setHex(col);
    emeraldBeamMat.color.setHex(col);
    for (const a of ringEmeraldAccents) {
      a.color.setHex(col);
    }
  }

  function setThemeAccent(colorHex: number, preset: LightingPreset) {
    baseAccentHex = colorHex;
    applyAccentColor(colorHex);
    setPreset(preset);
  }

  function setEntranceTint(colorHex: number | null) {
    if (colorHex !== null) {
      applyAccentColor(colorHex);
      stageKeySpot.intensity = 92;
      stageEmeraldLeft.intensity = 90;
      stageEmeraldRight.intensity = 90;
      emeraldBeamMat.opacity = 0.085;
    } else {
      applyAccentColor(baseAccentHex);
      setPreset(activePreset);
    }
  }

  function update(elapsed: number) {
    for (let i = 0; i < stageBeams.length; i++) {
      const sign = i < 2 ? -1 : 1;
      stageBeams[i].rotation.z = sign * 0.2 + Math.sin(elapsed * 0.85 + i * 1.1) * 0.12;
    }
  }

  function dispose() {
    beamGeo.dispose();
    whiteBeamMat.dispose();
    emeraldBeamMat.dispose();
  }

  setPreset('weekly');

  return { group, setPreset, setEntranceTint, setThemeAccent, update, dispose };
}
