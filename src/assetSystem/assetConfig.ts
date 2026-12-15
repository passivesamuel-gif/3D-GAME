export type AudioChannelId =
  | 'entrance'
  | 'bgm'
  | 'crowd'
  | 'impacts'
  | 'strikes'
  | 'ringBell'
  | 'chair'
  | 'commentary'
  | 'menu'
  | 'victory';

export type AnimationPriority = 0 | 1 | 2 | 3 | 4;

export const ANIMATION_PRIORITY = {
  IDLE: 0 as AnimationPriority,
  LOCOMOTION: 1 as AnimationPriority,
  TAUNT_ENTRANCE: 2 as AnimationPriority,
  COMBAT_ACTION: 3 as AnimationPriority,
  FINISHER_HIT_REACTION: 4 as AnimationPriority,
} as const;

export interface CharacterConfigEntry {
  id: string;
  name: string;
  model: string;
  logo: string;
  animations: string;
  scale?: number;
  rotationOffsetY?: number;
  boneMap?: Record<string, string>;
}

export interface AnimationConfigEntry {
  key: string;
  file: string;
  priority: AnimationPriority;
  loop: boolean;
  fadeDuration?: number;
  timeScale?: number;
  clampWhenFinished?: boolean;
}

export interface AudioClipEntry {
  key: string;
  file: string;
  channel: AudioChannelId;
  volume?: number;
  loop?: boolean;
  positional?: boolean;
}

export interface TextureConfigEntry {
  key: string;
  file: string;
  srgb?: boolean;
  repeatX?: number;
  repeatY?: number;
}

export interface LocalModelAssetEntry {
  id: string;
  label: string;
  file: string;
  scale?: number;
  rotationOffsetY?: number;
}

export interface AssetRegistryConfig {
  directories: {
    characters: string;
    animations: string;
    logos: string;
    audio: string;
    textures: string;
    props: string;
    cinematics: string;
    vehicles: {
      root: string;
      ferrari: string;
      porsche: string;
      bentley: string;
      lamborghini: string;
      rolls_royce: string;
      mercedes: string;
      bmw: string;
      other: string;
    };
    environments: {
      root: string;
      backstage: string;
      locker_rooms: string;
      offices: string;
      medical: string;
      training: string;
      parking: string;
      streets: string;
      arena: string;
    };
  };
  characters: CharacterConfigEntry[];
  animations: Record<string, AnimationConfigEntry>;
  vehicles: Record<string, LocalModelAssetEntry>;
  environments: Record<string, LocalModelAssetEntry>;
  props: Record<string, LocalModelAssetEntry>;
  audio: {
    defaultChannelVolumes: Record<AudioChannelId, number>;
    clips: Record<string, AudioClipEntry>;
    crowdReactions: {
      heavy_attack: string[];
      near_fall: string[];
      kickout: string[];
      victory: string[];
      entrance: string[];
    };
  };
  textures: Record<string, TextureConfigEntry>;
  logos: Record<string, string>;
}

/**
 * Central Asset Configuration Registry.
 * Add characters, vehicles, environments, props, animations, and audio files here
 * using relative local paths (FBX, GLB, GLTF, MP3, WAV, OGG, PNG/JPG).
 */
export const ASSET_CONFIG: AssetRegistryConfig = {
  directories: {
    characters: './assets/characters/',
    animations: './assets/animations/',
    logos: './assets/logos/',
    audio: './assets/audio/',
    textures: './assets/textures/',
    props: './assets/props/',
    cinematics: './assets/cinematics/',
    vehicles: {
      root: './assets/vehicles/',
      ferrari: './assets/vehicles/ferrari/',
      porsche: './assets/vehicles/porsche/',
      bentley: './assets/vehicles/bentley/',
      lamborghini: './assets/vehicles/lamborghini/',
      rolls_royce: './assets/vehicles/rolls_royce/',
      mercedes: './assets/vehicles/mercedes/',
      bmw: './assets/vehicles/bmw/',
      other: './assets/vehicles/other/',
    },
    environments: {
      root: './assets/environments/',
      backstage: './assets/environments/backstage/',
      locker_rooms: './assets/environments/locker_rooms/',
      offices: './assets/environments/offices/',
      medical: './assets/environments/medical/',
      training: './assets/environments/training/',
      parking: './assets/environments/parking/',
      streets: './assets/environments/streets/',
      arena: './assets/environments/arena/',
    },
  },

  characters: [
    {
      id: 'samstar',
      name: 'Samstar',
      model: './assets/characters/wrestler1.fbx',
      logo: './assets/logos/wrestler1.png',
      animations: './assets/animations/',
      scale: 0.01,
    },
    {
      id: 'apex_challenger',
      name: 'Apex Challenger',
      model: './assets/characters/wrestler2.fbx',
      logo: './assets/logos/wrestler2.png',
      animations: './assets/animations/',
      scale: 0.01,
    },
    {
      id: 'rhea_vance',
      name: 'Rhea Vance',
      model: './assets/characters/wrestler3.fbx',
      logo: './assets/logos/wrestler3.png',
      animations: './assets/animations/',
      scale: 0.01,
    },
    {
      id: 'marcus_cage',
      name: 'Marcus Cage',
      model: './assets/characters/wrestler4.fbx',
      logo: './assets/logos/wrestler4.png',
      animations: './assets/animations/',
      scale: 0.01,
    },
    {
      id: 'gm_vance',
      name: 'GM Victor Sterling',
      model: './assets/characters/gm.glb',
      logo: './assets/logos/brand_logo.png',
      animations: './assets/animations/',
      scale: 1,
    },
    {
      id: 'referee',
      name: 'Senior Official',
      model: './assets/characters/referee.glb',
      logo: './assets/logos/referee.png',
      animations: './assets/animations/',
      scale: 1,
    },
  ],

  animations: {
    idle: { key: 'idle', file: 'idle.fbx', priority: ANIMATION_PRIORITY.IDLE, loop: true, fadeDuration: 0.25 },
    walk: { key: 'walk', file: 'walk.fbx', priority: ANIMATION_PRIORITY.LOCOMOTION, loop: true, fadeDuration: 0.2 },
    run: { key: 'run', file: 'run.fbx', priority: ANIMATION_PRIORITY.LOCOMOTION, loop: true, fadeDuration: 0.18 },
    entrance_walk: { key: 'entrance_walk', file: 'entrance_walk.glb', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: true, fadeDuration: 0.35 },
    taunt: { key: 'taunt', file: 'taunt.fbx', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: false, fadeDuration: 0.2, clampWhenFinished: true },
    punch: { key: 'punch', file: 'punch.fbx', priority: ANIMATION_PRIORITY.COMBAT_ACTION, loop: false, fadeDuration: 0.12 },
    kick: { key: 'kick', file: 'kick.fbx', priority: ANIMATION_PRIORITY.COMBAT_ACTION, loop: false, fadeDuration: 0.12 },
    heavy_slam: { key: 'heavy_slam', file: 'heavy_slam.glb', priority: ANIMATION_PRIORITY.FINISHER_HIT_REACTION, loop: false, fadeDuration: 0.15 },
    pin_attempt: { key: 'pin_attempt', file: 'pin_attempt.fbx', priority: ANIMATION_PRIORITY.COMBAT_ACTION, loop: false, fadeDuration: 0.2, clampWhenFinished: true },
    kickout: { key: 'kickout', file: 'kickout.fbx', priority: ANIMATION_PRIORITY.FINISHER_HIT_REACTION, loop: false, fadeDuration: 0.1 },
    victory: { key: 'victory', file: 'victory.glb', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: true, fadeDuration: 0.3 },
    sit_idle: { key: 'sit_idle', file: 'sit_idle.glb', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: true, fadeDuration: 0.25 },
    phone_call: { key: 'phone_call', file: 'phone_call.glb', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: true, fadeDuration: 0.2 },
    door_open: { key: 'door_open', file: 'door_open.glb', priority: ANIMATION_PRIORITY.COMBAT_ACTION, loop: false, fadeDuration: 0.15 },
    training_workout: { key: 'training_workout', file: 'training_workout.glb', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: true, fadeDuration: 0.25 },
    drive_idle: { key: 'drive_idle', file: 'drive_idle.glb', priority: ANIMATION_PRIORITY.TAUNT_ENTRANCE, loop: true, fadeDuration: 0.2 },
  },

  vehicles: {
    // Ferrari
    ferrari_296_gtb: { id: 'ferrari_296_gtb', label: 'Ferrari 296 GTB', file: './assets/vehicles/ferrari/296_gtb.glb' },
    ferrari_sf90: { id: 'ferrari_sf90', label: 'Ferrari SF90 Stradale', file: './assets/vehicles/ferrari/sf90_stradale.glb' },
    ferrari_purosangue: { id: 'ferrari_purosangue', label: 'Ferrari Purosangue', file: './assets/vehicles/ferrari/purosangue.glb' },
    // Porsche
    porsche_911_turbo_s: { id: 'porsche_911_turbo_s', label: 'Porsche 911 Turbo S', file: './assets/vehicles/porsche/911_turbo_s.glb' },
    porsche_911_gt3_rs: { id: 'porsche_911_gt3_rs', label: 'Porsche 911 GT3 RS', file: './assets/vehicles/porsche/911_gt3_rs.glb' },
    porsche_cayenne_turbo_gt: { id: 'porsche_cayenne_turbo_gt', label: 'Porsche Cayenne Turbo GT', file: './assets/vehicles/porsche/cayenne_turbo_gt.glb' },
    // Bentley
    bentley_continental_gt: { id: 'bentley_continental_gt', label: 'Bentley Continental GT', file: './assets/vehicles/bentley/continental_gt.glb' },
    bentley_bentayga: { id: 'bentley_bentayga', label: 'Bentley Bentayga', file: './assets/vehicles/bentley/bentayga.glb' },
    bentley_flying_spur: { id: 'bentley_flying_spur', label: 'Bentley Flying Spur', file: './assets/vehicles/bentley/flying_spur.glb' },
    // Lamborghini
    lamborghini_revuelto: { id: 'lamborghini_revuelto', label: 'Lamborghini Revuelto', file: './assets/vehicles/lamborghini/revuelto.glb' },
    lamborghini_huracan_sto: { id: 'lamborghini_huracan_sto', label: 'Lamborghini Huracán STO', file: './assets/vehicles/lamborghini/huracan_sto.glb' },
    lamborghini_urus: { id: 'lamborghini_urus', label: 'Lamborghini Urus', file: './assets/vehicles/lamborghini/urus.glb' },
    // Rolls-Royce
    rolls_royce_cullinan: { id: 'rolls_royce_cullinan', label: 'Rolls-Royce Cullinan', file: './assets/vehicles/rolls_royce/cullinan.glb' },
    rolls_royce_ghost: { id: 'rolls_royce_ghost', label: 'Rolls-Royce Ghost', file: './assets/vehicles/rolls_royce/ghost.glb' },
    rolls_royce_spectre: { id: 'rolls_royce_spectre', label: 'Rolls-Royce Spectre', file: './assets/vehicles/rolls_royce/spectre.glb' },
    // Mercedes-Benz
    mercedes_g63: { id: 'mercedes_g63', label: 'Mercedes-AMG G63', file: './assets/vehicles/mercedes/amg_g63.glb' },
    mercedes_gt63: { id: 'mercedes_gt63', label: 'Mercedes-AMG GT 63', file: './assets/vehicles/mercedes/amg_gt63.glb' },
    mercedes_s_class: { id: 'mercedes_s_class', label: 'Mercedes-Benz S-Class', file: './assets/vehicles/mercedes/s_class.glb' },
    // BMW
    bmw_m4_comp: { id: 'bmw_m4_comp', label: 'BMW M4 Competition', file: './assets/vehicles/bmw/m4_competition.glb' },
    bmw_m5: { id: 'bmw_m5', label: 'BMW M5', file: './assets/vehicles/bmw/m5.glb' },
    bmw_x6_m: { id: 'bmw_x6_m', label: 'BMW X6 M', file: './assets/vehicles/bmw/x6_m.glb' },
    // Other Popular Vehicles
    range_rover_sport: { id: 'range_rover_sport', label: 'Range Rover Sport', file: './assets/vehicles/other/range_rover_sport.glb' },
    range_rover_autobiography: { id: 'range_rover_autobiography', label: 'Range Rover Autobiography', file: './assets/vehicles/other/range_rover_autobiography.glb' },
    ford_mustang_dark_horse: { id: 'ford_mustang_dark_horse', label: 'Ford Mustang Dark Horse', file: './assets/vehicles/other/mustang_dark_horse.glb' },
    chevy_corvette_c8: { id: 'chevy_corvette_c8', label: 'Chevrolet Corvette C8', file: './assets/vehicles/other/corvette_c8.glb' },
    dodge_charger: { id: 'dodge_charger', label: 'Dodge Charger', file: './assets/vehicles/other/dodge_charger.glb' },
    toyota_land_cruiser: { id: 'toyota_land_cruiser', label: 'Toyota Land Cruiser', file: './assets/vehicles/other/land_cruiser.glb' },
    cadillac_escalade: { id: 'cadillac_escalade', label: 'Cadillac Escalade', file: './assets/vehicles/other/cadillac_escalade.glb' },
    audi_rs7: { id: 'audi_rs7', label: 'Audi RS7', file: './assets/vehicles/other/audi_rs7.glb' },
  },

  environments: {
    backstage_corridor: { id: 'backstage_corridor', label: 'Backstage Corridors', file: './assets/environments/backstage/corridors.glb' },
    locker_rooms: { id: 'locker_rooms', label: 'Locker Rooms', file: './assets/environments/locker_rooms/locker_suite.glb' },
    gm_office: { id: 'gm_office', label: 'GM & Promoter Offices', file: './assets/environments/offices/gm_office.glb' },
    medical_room: { id: 'medical_room', label: 'Medical Room', file: './assets/environments/medical/medical_room.glb' },
    training_gym: { id: 'training_gym', label: 'Training Gym', file: './assets/environments/training/training_gym.glb' },
    parking_garage: { id: 'parking_garage', label: 'Parking Garage & Lot', file: './assets/environments/parking/parking_lot.glb' },
    city_streets: { id: 'city_streets', label: 'City Streets & Hotel/Cafe', file: './assets/environments/streets/city_streets.glb' },
    arena_exterior: { id: 'arena_exterior', label: 'Arena Loading Zone', file: './assets/environments/arena/loading_zone.glb' },
  },

  props: {
    championship_belt: { id: 'championship_belt', label: 'Championship Title Belt', file: './assets/props/championship_belt.glb' },
    briefcase: { id: 'briefcase', label: 'Executive Briefcase', file: './assets/props/briefcase.glb' },
    steel_chair: { id: 'steel_chair', label: 'Steel Chair', file: './assets/props/steel_chair.glb' },
    ladder: { id: 'ladder', label: 'Wrestling Ladder', file: './assets/props/ladder.glb' },
    trash_can: { id: 'trash_can', label: 'Metal Trash Can', file: './assets/props/trash_can.glb' },
  },

  audio: {
    defaultChannelVolumes: {
      entrance: 0.85,
      bgm: 0.45,
      crowd: 0.78,
      impacts: 0.9,
      strikes: 0.85,
      ringBell: 0.95,
      chair: 0.92,
      commentary: 0.85,
      menu: 0.7,
      victory: 0.9,
    },
    clips: {
      entrance_samstar: { key: 'entrance_samstar', file: 'entrance_samstar.mp3', channel: 'entrance', volume: 0.9, loop: true },
      entrance_challenger: { key: 'entrance_challenger', file: 'entrance_challenger.ogg', channel: 'entrance', volume: 0.9, loop: true },
      entrance_rhea: { key: 'entrance_rhea', file: 'entrance_rhea.mp3', channel: 'entrance', volume: 0.9, loop: true },
      entrance_marcus: { key: 'entrance_marcus', file: 'entrance_marcus.mp3', channel: 'entrance', volume: 0.9, loop: true },
      arena_bgm_main: { key: 'arena_bgm_main', file: 'arena_bgm.mp3', channel: 'bgm', volume: 0.55, loop: true },
      crowd_ambient: { key: 'crowd_ambient', file: 'crowd_ambient.ogg', channel: 'crowd', volume: 0.45, loop: true },
      crowd_pop_heavy: { key: 'crowd_pop_heavy', file: 'crowd_pop_heavy.wav', channel: 'crowd', volume: 0.85 },
      crowd_near_fall: { key: 'crowd_near_fall', file: 'crowd_near_fall.mp3', channel: 'crowd', volume: 0.9 },
      crowd_kickout: { key: 'crowd_kickout', file: 'crowd_kickout.wav', channel: 'crowd', volume: 0.95 },
      crowd_victory: { key: 'crowd_victory', file: 'crowd_victory.mp3', channel: 'crowd', volume: 0.92 },
      crowd_entrance_pop: { key: 'crowd_entrance_pop', file: 'crowd_entrance_pop.ogg', channel: 'crowd', volume: 0.88 },
      mat_slam_heavy: { key: 'mat_slam_heavy', file: 'mat_slam_heavy.wav', channel: 'impacts', volume: 0.95, positional: true },
      rope_bounce: { key: 'rope_bounce', file: 'rope_bounce.wav', channel: 'impacts', volume: 0.78, positional: true },
      strike_punch: { key: 'strike_punch', file: 'strike_punch.wav', channel: 'strikes', volume: 0.88, positional: true },
      strike_kick: { key: 'strike_kick', file: 'strike_kick.wav', channel: 'strikes', volume: 0.9, positional: true },
      ring_bell_start: { key: 'ring_bell_start', file: 'ring_bell_start.wav', channel: 'ringBell', volume: 0.95, positional: true },
      ring_bell_end: { key: 'ring_bell_end', file: 'ring_bell_end.wav', channel: 'ringBell', volume: 1.0, positional: true },
      steel_chair_hit: { key: 'steel_chair_hit', file: 'steel_chair_hit.wav', channel: 'chair', volume: 0.95, positional: true },
      commentary_big_move: { key: 'commentary_big_move', file: 'commentary_big_move.mp3', channel: 'commentary', volume: 0.9 },
      menu_click: { key: 'menu_click', file: 'menu_click.wav', channel: 'menu', volume: 0.75 },
      victory_theme: { key: 'victory_theme', file: 'victory_theme.mp3', channel: 'victory', volume: 0.92 },
      car_engine_idle: { key: 'car_engine_idle', file: 'car_engine_idle.ogg', channel: 'bgm', volume: 0.55, loop: true },
      car_door_open: { key: 'car_door_open', file: 'car_door_open.wav', channel: 'impacts', volume: 0.7 },
    },
    crowdReactions: {
      heavy_attack: ['crowd_pop_heavy'],
      near_fall: ['crowd_near_fall'],
      kickout: ['crowd_kickout'],
      victory: ['crowd_victory'],
      entrance: ['crowd_entrance_pop'],
    },
  },

  textures: {
    ringCanvasOverride: { key: 'ringCanvasOverride', file: 'ring_canvas.png', srgb: true },
    titantronOverride: { key: 'titantronOverride', file: 'titantron_bg.png', srgb: true },
    apronOverride: { key: 'apronOverride', file: 'apron_banner.png', srgb: true },
  },

  logos: {
    brand: './assets/logos/brand_logo.png',
    wrestler1: './assets/logos/wrestler1.png',
    wrestler2: './assets/logos/wrestler2.png',
    wrestler3: './assets/logos/wrestler3.png',
    wrestler4: './assets/logos/wrestler4.png',
  },
};

export function resolveRelativePath(baseDir: string, fileOrPath: string): string {
  if (
    fileOrPath.startsWith('./') ||
    fileOrPath.startsWith('../') ||
    fileOrPath.startsWith('/')
  ) {
    return fileOrPath;
  }
  const normalizedBase = baseDir.endsWith('/') ? baseDir : `${baseDir}/`;
  return `${normalizedBase}${fileOrPath}`;
}
