import { THREE } from '../engine';
import { ArenaTextures } from './textures';

export interface ArenaMaterials {
  ringCanvas: THREE.MeshStandardMaterial;
  ringEdgePad: THREE.MeshStandardMaterial;
  ringFrameSteel: THREE.MeshStandardMaterial;
  cornerPost: THREE.MeshPhysicalMaterial;
  silverHardware: THREE.MeshPhysicalMaterial;
  turnbucklePad: THREE.MeshStandardMaterial;
  turnbuckleAccent: THREE.MeshStandardMaterial;
  ringRope: THREE.MeshStandardMaterial;
  apronLed: THREE.MeshStandardMaterial;
  apronTrim: THREE.MeshStandardMaterial;
  diamondPlate: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  ringsideMat: THREE.MeshStandardMaterial;
  barricadePad: THREE.MeshStandardMaterial;
  barricadeLed: THREE.MeshStandardMaterial;
  rampSurface: THREE.MeshStandardMaterial;
  emeraldEmissive: THREE.MeshStandardMaterial;
  whiteLightEmissive: THREE.MeshBasicMaterial;
  titantronScreen: THREE.MeshStandardMaterial;
  sideScreen: THREE.MeshStandardMaterial;
  verticalBladeLed: THREE.MeshStandardMaterial;
  ribbonLed: THREE.MeshStandardMaterial;
  monitorScreen: THREE.MeshStandardMaterial;
  deskBody: THREE.MeshStandardMaterial;
  arenaConcrete: THREE.MeshStandardMaterial;
  arenaWall: THREE.MeshStandardMaterial;
  seatBase: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createArenaMaterials(textures: ArenaTextures): ArenaMaterials {
  const ringCanvas = new THREE.MeshStandardMaterial({
    map: textures.canvasMap,
    bumpMap: textures.canvasBump,
    bumpScale: 0.015,
    roughnessMap: textures.canvasRoughness,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });

  const ringEdgePad = new THREE.MeshStandardMaterial({
    color: 0x101418,
    roughness: 0.62,
    metalness: 0.08,
  });

  const ringFrameSteel = new THREE.MeshStandardMaterial({
    color: 0x1b2127,
    roughness: 0.42,
    metalness: 0.82,
  });

  const cornerPost = new THREE.MeshPhysicalMaterial({
    color: 0x9aa6b2,
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.75,
    clearcoat: 0.25,
    clearcoatRoughness: 0.2,
  });

  const silverHardware = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    metalness: 0.96,
    roughness: 0.16,
    anisotropy: 0.8,
  });

  const turnbucklePad = new THREE.MeshStandardMaterial({
    color: 0x111519,
    roughness: 0.68,
    metalness: 0.06,
  });

  const turnbuckleAccent = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.45,
    metalness: 0.15,
    emissive: new THREE.Color(0x064e3b),
    emissiveIntensity: 0.35,
  });

  const ringRope = new THREE.MeshStandardMaterial({
    color: 0x161b20,
    roughness: 0.56,
    metalness: 0.05,
  });

  const apronLed = new THREE.MeshStandardMaterial({
    map: textures.apronLedMap,
    emissiveMap: textures.apronLedMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.05,
    roughness: 0.35,
    metalness: 0.15,
  });

  const apronTrim = new THREE.MeshStandardMaterial({
    color: 0x0b0e12,
    roughness: 0.55,
    metalness: 0.4,
  });

  const diamondPlate = new THREE.MeshStandardMaterial({
    map: textures.diamondPlateMap,
    bumpMap: textures.diamondPlateBump,
    bumpScale: 0.018,
    color: 0xbac4ce,
    metalness: 0.88,
    roughness: 0.3,
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x161b20,
    metalness: 0.8,
    roughness: 0.38,
  });

  const ringsideMat = new THREE.MeshStandardMaterial({
    map: textures.ringsideMatMap,
    bumpMap: textures.ringsideMatBump,
    bumpScale: 0.01,
    roughness: 0.78,
    metalness: 0.05,
  });

  const barricadePad = new THREE.MeshStandardMaterial({
    color: 0x111418,
    roughness: 0.65,
    metalness: 0.1,
  });

  const barricadeLed = new THREE.MeshStandardMaterial({
    map: textures.barricadeLedMap,
    emissiveMap: textures.barricadeLedMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.95,
    roughness: 0.3,
    metalness: 0.1,
  });

  const rampSurface = new THREE.MeshStandardMaterial({
    color: 0x171c22,
    roughness: 0.32,
    metalness: 0.65,
    envMapIntensity: 0.9,
  });

  const emeraldEmissive = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 2.0,
    roughness: 0.25,
    metalness: 0.1,
  });

  const whiteLightEmissive = new THREE.MeshBasicMaterial({
    color: 0xf4f9ff,
  });

  const titantronScreen = new THREE.MeshStandardMaterial({
    map: textures.titantronMap,
    emissiveMap: textures.titantronMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.25,
    roughness: 0.28,
    metalness: 0.08,
  });

  const sideScreen = new THREE.MeshStandardMaterial({
    map: textures.sideScreenMap,
    emissiveMap: textures.sideScreenMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.15,
    roughness: 0.3,
    metalness: 0.08,
  });

  const verticalBladeLed = new THREE.MeshStandardMaterial({
    map: textures.verticalBladeMap,
    emissiveMap: textures.verticalBladeMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.25,
    roughness: 0.28,
    metalness: 0.1,
  });

  const ribbonLed = new THREE.MeshStandardMaterial({
    map: textures.ribbonLedMap,
    emissiveMap: textures.ribbonLedMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.0,
    roughness: 0.35,
    metalness: 0.1,
  });

  const monitorScreen = new THREE.MeshStandardMaterial({
    map: textures.monitorFeedMap,
    emissiveMap: textures.monitorFeedMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.15,
  });

  const deskBody = new THREE.MeshStandardMaterial({
    color: 0x101419,
    roughness: 0.42,
    metalness: 0.48,
  });

  const arenaConcrete = new THREE.MeshStandardMaterial({
    color: 0x191f26,
    roughness: 0.85,
    metalness: 0.08,
  });

  const arenaWall = new THREE.MeshStandardMaterial({
    color: 0x12171d,
    roughness: 0.78,
    metalness: 0.16,
  });

  const seatBase = new THREE.MeshStandardMaterial({
    color: 0x1d242c,
    roughness: 0.72,
    metalness: 0.12,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });

  const allMaterials: THREE.Material[] = [
    ringCanvas,
    ringEdgePad,
    ringFrameSteel,
    cornerPost,
    silverHardware,
    turnbucklePad,
    turnbuckleAccent,
    ringRope,
    apronLed,
    apronTrim,
    diamondPlate,
    darkSteel,
    ringsideMat,
    barricadePad,
    barricadeLed,
    rampSurface,
    emeraldEmissive,
    whiteLightEmissive,
    titantronScreen,
    sideScreen,
    verticalBladeLed,
    ribbonLed,
    monitorScreen,
    deskBody,
    arenaConcrete,
    arenaWall,
    seatBase,
    contactShadow,
  ];

  return {
    ringCanvas,
    ringEdgePad,
    ringFrameSteel,
    cornerPost,
    silverHardware,
    turnbucklePad,
    turnbuckleAccent,
    ringRope,
    apronLed,
    apronTrim,
    diamondPlate,
    darkSteel,
    ringsideMat,
    barricadePad,
    barricadeLed,
    rampSurface,
    emeraldEmissive,
    whiteLightEmissive,
    titantronScreen,
    sideScreen,
    verticalBladeLed,
    ribbonLed,
    monitorScreen,
    deskBody,
    arenaConcrete,
    arenaWall,
    seatBase,
    contactShadow,
    dispose: () => {
      for (const m of allMaterials) {
        m.dispose();
      }
    },
  };
}
