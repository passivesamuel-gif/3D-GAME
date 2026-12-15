export interface WrestlerColors {
  primaryHex: string;
  secondaryHex: string;
  lightColor: number;
  accentLightColor: number;
  skinHex: number;
  hairHex: number;
  trunksHex: number;
  bootsHex: number;
  accentGearHex: number;
}

export interface WrestlerEntranceProfile {
  musicKey: string;
  animationKey: string;
  tauntKey: string;
  titantronSubtitle: string;
  defaultTitantronAsset: string;
  walkSpeed: number;
  tauntDuration: number;
  pyroEnabled: boolean;
  crowdPopIntensity: number;
}

export interface WrestlerStats {
  overall: number;
  strikePower: number;
  grapplePower: number;
  speed: number;
  stamina: number;
}

export interface WrestlerProfile {
  id: string;
  name: string;
  nickname: string;
  hometown: string;
  weightClass: string;
  alignment: 'face' | 'heel' | 'tweener' | 'authority' | 'official';
  finisherName: string;
  logoPath: string;
  stats: WrestlerStats;
  colors: WrestlerColors;
  entrance: WrestlerEntranceProfile;
  bio: string;
}

export const WRESTLER_ROSTER: WrestlerProfile[] = [
  {
    id: 'samstar',
    name: 'Samstar',
    nickname: 'THE EMERALD STANDARD',
    hometown: 'Toronto, Ontario',
    weightClass: '228 lbs',
    alignment: 'face',
    finisherName: 'Emerald Eclipse Driver',
    logoPath: './assets/logos/wrestler1.png',
    stats: {
      overall: 92,
      strikePower: 88,
      grapplePower: 90,
      speed: 91,
      stamina: 94,
    },
    colors: {
      primaryHex: '#10b981',
      secondaryHex: '#e2e8f0',
      lightColor: 0x10b981,
      accentLightColor: 0xecfdf5,
      skinHex: 0xd9a077,
      hairHex: 0x181512,
      trunksHex: 0x0f172a,
      bootsHex: 0x111519,
      accentGearHex: 0x10b981,
    },
    entrance: {
      musicKey: 'entrance_samstar',
      animationKey: 'entrance_walk',
      tauntKey: 'taunt',
      titantronSubtitle: 'APEX HEAVYWEIGHT CONTENDER',
      defaultTitantronAsset: './assets/textures/titantron_samstar.png',
      walkSpeed: 2.35,
      tauntDuration: 2.4,
      pyroEnabled: true,
      crowdPopIntensity: 0.95,
    },
    bio: 'Precision striker and technical powerhouse carrying the emerald banner of APEX Wrestling.',
  },
  {
    id: 'apex_challenger',
    name: 'Apex Challenger',
    nickname: 'IRON SOVEREIGN',
    hometown: 'Chicago, Illinois',
    weightClass: '246 lbs',
    alignment: 'heel',
    finisherName: 'Sovereign Spinebreaker',
    logoPath: './assets/logos/wrestler2.png',
    stats: {
      overall: 91,
      strikePower: 92,
      grapplePower: 93,
      speed: 82,
      stamina: 89,
    },
    colors: {
      primaryHex: '#38bdf8',
      secondaryHex: '#cbd5e1',
      lightColor: 0x38bdf8,
      accentLightColor: 0xe0f2fe,
      skinHex: 0xc98b5b,
      hairHex: 0x2a1d14,
      trunksHex: 0x1e293b,
      bootsHex: 0x0f172a,
      accentGearHex: 0x38bdf8,
    },
    entrance: {
      musicKey: 'entrance_challenger',
      animationKey: 'entrance_walk',
      tauntKey: 'taunt',
      titantronSubtitle: 'UNRELENTING MAIN EVENT FORCE',
      defaultTitantronAsset: './assets/textures/titantron_challenger.png',
      walkSpeed: 2.15,
      tauntDuration: 2.2,
      pyroEnabled: true,
      crowdPopIntensity: 0.88,
    },
    bio: 'Relentless brawler obsessed with seizing championship gold by any means necessary.',
  },
  {
    id: 'rhea_vance',
    name: 'Rhea Vance',
    nickname: 'THE HIGH-VOLTAGE VANGUARD',
    hometown: 'Adelaide, Australia',
    weightClass: '175 lbs',
    alignment: 'tweener',
    finisherName: 'Vance Voltage Cutter',
    logoPath: './assets/logos/wrestler3.png',
    stats: {
      overall: 90,
      strikePower: 87,
      grapplePower: 85,
      speed: 96,
      stamina: 92,
    },
    colors: {
      primaryHex: '#a855f7',
      secondaryHex: '#f1f5f9',
      lightColor: 0xa855f7,
      accentLightColor: 0xf3e8ff,
      skinHex: 0xe2ad87,
      hairHex: 0x161218,
      trunksHex: 0x181024,
      bootsHex: 0x0d0a12,
      accentGearHex: 0xa855f7,
    },
    entrance: {
      musicKey: 'entrance_rhea',
      animationKey: 'entrance_walk',
      tauntKey: 'taunt',
      titantronSubtitle: 'FEARLESS RING GENERAL',
      defaultTitantronAsset: './assets/textures/titantron_rhea.png',
      walkSpeed: 2.45,
      tauntDuration: 2.1,
      pyroEnabled: true,
      crowdPopIntensity: 0.92,
    },
    bio: 'Explosive hybrid athlete known for high-tempo combinations and fearless apron dives.',
  },
  {
    id: 'marcus_cage',
    name: 'Marcus Cage',
    nickname: 'THE CONCRETE TITAN',
    hometown: 'Detroit, Michigan',
    weightClass: '274 lbs',
    alignment: 'heel',
    finisherName: 'Detroit Wrecking Bomb',
    logoPath: './assets/logos/wrestler4.png',
    stats: {
      overall: 89,
      strikePower: 94,
      grapplePower: 95,
      speed: 76,
      stamina: 88,
    },
    colors: {
      primaryHex: '#f59e0b',
      secondaryHex: '#e2e8f0',
      lightColor: 0xf59e0b,
      accentLightColor: 0xfef3c7,
      skinHex: 0x7b4c2a,
      hairHex: 0x100e0d,
      trunksHex: 0x1c1917,
      bootsHex: 0x0c0a09,
      accentGearHex: 0xf59e0b,
    },
    entrance: {
      musicKey: 'entrance_marcus',
      animationKey: 'entrance_walk',
      tauntKey: 'taunt',
      titantronSubtitle: 'UNSTOPPABLE HEAVYWEIGHT MONSTER',
      defaultTitantronAsset: './assets/textures/titantron_marcus.png',
      walkSpeed: 2.0,
      tauntDuration: 2.5,
      pyroEnabled: true,
      crowdPopIntensity: 0.86,
    },
    bio: 'Heavy-hitting powerhouse who treats barricades, steel chairs, and tables like matchsticks.',
  },
];

export const GM_PROFILE: WrestlerProfile = {
  id: 'gm_vance',
  name: 'Victor Sterling',
  nickname: 'GENERAL MANAGER',
  hometown: 'APEX Executive Suite',
  weightClass: 'Authority',
  alignment: 'authority',
  finisherName: 'Executive Decree',
  logoPath: './assets/logos/brand_logo.png',
  stats: {
    overall: 75,
    strikePower: 70,
    grapplePower: 72,
    speed: 74,
    stamina: 80,
  },
  colors: {
    primaryHex: '#10b981',
    secondaryHex: '#cbd5e1',
    lightColor: 0x10b981,
    accentLightColor: 0xf8fafc,
    skinHex: 0xdab08c,
    hairHex: 0x64748b,
    trunksHex: 0x1e293b,
    bootsHex: 0x0f172a,
    accentGearHex: 0x10b981,
  },
  entrance: {
    musicKey: 'arena_bgm_main',
    animationKey: 'walk',
    tauntKey: 'taunt',
    titantronSubtitle: 'APEX WRESTLING MANAGEMENT',
    defaultTitantronAsset: './assets/textures/titantron_bg.png',
    walkSpeed: 2.0,
    tauntDuration: 1.5,
    pyroEnabled: false,
    crowdPopIntensity: 0.5,
  },
  bio: 'Head of APEX Wrestling Operations. Signs championship matches and settles backstage scores.',
};

export const REFEREE_PROFILE: WrestlerProfile = {
  id: 'referee',
  name: 'Senior Official',
  nickname: 'MATCH OFFICIAL',
  hometown: 'Sanctioned',
  weightClass: 'Official',
  alignment: 'official',
  finisherName: 'Three Count',
  logoPath: './assets/logos/referee.png',
  stats: {
    overall: 70,
    strikePower: 50,
    grapplePower: 50,
    speed: 85,
    stamina: 95,
  },
  colors: {
    primaryHex: '#e2e8f0',
    secondaryHex: '#0f172a',
    lightColor: 0xffffff,
    accentLightColor: 0x10b981,
    skinHex: 0xd7a883,
    hairHex: 0x1f2429,
    trunksHex: 0x0f172a,
    bootsHex: 0x090d11,
    accentGearHex: 0xf8fafc,
  },
  entrance: {
    musicKey: 'arena_bgm_main',
    animationKey: 'walk',
    tauntKey: 'taunt',
    titantronSubtitle: 'OFFICIAL',
    defaultTitantronAsset: './assets/textures/titantron_bg.png',
    walkSpeed: 2.6,
    tauntDuration: 1.0,
    pyroEnabled: false,
    crowdPopIntensity: 0.3,
  },
  bio: 'Licensed ring official enforcing pinfalls and match rules.',
};

export function getWrestlerProfile(id: string): WrestlerProfile {
  return (
    WRESTLER_ROSTER.find((w) => w.id === id) ??
    (id === GM_PROFILE.id ? GM_PROFILE : id === REFEREE_PROFILE.id ? REFEREE_PROFILE : WRESTLER_ROSTER[0])
  );
}
