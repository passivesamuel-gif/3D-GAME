export type VehicleBrand =
  | 'Ferrari'
  | 'Porsche'
  | 'Bentley'
  | 'Lamborghini'
  | 'Rolls-Royce'
  | 'Mercedes-Benz'
  | 'BMW'
  | 'Other';

export type ForwardAxis = '+Z' | '-Z' | '+X' | '-X';

export interface VehicleDimensions {
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  trackWidth: number;
  wheelRadius: number;
  groundClearance: number;
}

export interface VehicleRigRefs {
  frontLeftWheel: string;
  frontRightWheel: string;
  rearLeftWheel: string;
  rearRightWheel: string;
  steeringWheel: string;
  leftDoor: string;
  rightDoor: string;
}

export interface VehicleSeatConfig {
  driver: [number, number, number];
  passenger: [number, number, number];
  exitOffset: [number, number, number];
}

export interface VehicleSpec {
  id: string;
  brand: VehicleBrand;
  name: string;
  categoryLabel: string;
  /** Relative path inside local project, e.g. ./assets/vehicles/ferrari/296_gtb.glb */
  modelPath: string;
  scale: number;
  forwardAxis: ForwardAxis;
  groundOffset: number;
  previewImage: string;
  audioKey: string;
  cameraOffset: [number, number, number];
  dimensions: VehicleDimensions;
  rigRefs: VehicleRigRefs;
  seats: VehicleSeatConfig;
  stats: {
    horsepower: number;
    topSpeedMph: number;
    maxSpeedUnits: number;
    acceleration: number;
    handling: number;
  };
  /** Optional flag indicating user-registered vs local preset slot */
  isCustomRegistered?: boolean;
}

const STORAGE_KEY = 'apex_registered_vehicles_v1';

export const VEHICLE_BRAND_FOLDERS: Record<VehicleBrand, string> = {
  Ferrari: './assets/vehicles/ferrari/',
  Porsche: './assets/vehicles/porsche/',
  Bentley: './assets/vehicles/bentley/',
  Lamborghini: './assets/vehicles/lamborghini/',
  'Rolls-Royce': './assets/vehicles/rolls_royce/',
  'Mercedes-Benz': './assets/vehicles/mercedes/',
  BMW: './assets/vehicles/bmw/',
  Other: './assets/vehicles/other/',
};

export const DEFAULT_RIG_REFS: VehicleRigRefs = {
  frontLeftWheel: 'Wheel_FL',
  frontRightWheel: 'Wheel_FR',
  rearLeftWheel: 'Wheel_RL',
  rearRightWheel: 'Wheel_RR',
  steeringWheel: 'SteeringWheel',
  leftDoor: 'Door_FL',
  rightDoor: 'Door_FR',
};

export const DEFAULT_SEATS: VehicleSeatConfig = {
  driver: [-0.36, 0.42, -0.08],
  passenger: [0.36, 0.42, -0.08],
  exitOffset: [-1.45, 0, 0.1],
};

/**
 * Local Vehicle Preset Templates (strictly reference local GLB/GLTF/FBX paths—never procedurally drawn!).
 * When no model file exists at modelPath, VehicleFactory returns null so zero fake cars appear.
 */
export const LOCAL_VEHICLE_SLOT_TEMPLATES: VehicleSpec[] = [
  {
    id: 'ferrari_296_gtb',
    brand: 'Ferrari',
    name: 'Ferrari 296 GTB',
    categoryLabel: 'Mid-Engine Supercar',
    modelPath: './assets/vehicles/ferrari/296_gtb.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/ferrari/296_gtb_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 1.55, -5.2],
    dimensions: { length: 4.56, width: 1.96, height: 1.19, wheelbase: 2.6, trackWidth: 1.66, wheelRadius: 0.34, groundClearance: 0.12 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 819, topSpeedMph: 205, maxSpeedUnits: 29, acceleration: 15.5, handling: 3.1 },
  },
  {
    id: 'porsche_911_gt3_rs',
    brand: 'Porsche',
    name: 'Porsche 911 GT3 RS',
    categoryLabel: 'Track Motorsport Coupe',
    modelPath: './assets/vehicles/porsche/911_gt3_rs.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/porsche/911_gt3_rs_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 1.55, -5.2],
    dimensions: { length: 4.57, width: 1.94, height: 1.32, wheelbase: 2.46, trackWidth: 1.65, wheelRadius: 0.35, groundClearance: 0.13 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 518, topSpeedMph: 184, maxSpeedUnits: 27.5, acceleration: 14.2, handling: 3.45 },
  },
  {
    id: 'bentley_continental_gt',
    brand: 'Bentley',
    name: 'Bentley Continental GT',
    categoryLabel: 'Grand Tourer Coupe',
    modelPath: './assets/vehicles/bentley/continental_gt.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/bentley/continental_gt_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 1.65, -5.6],
    dimensions: { length: 4.85, width: 1.96, height: 1.4, wheelbase: 2.85, trackWidth: 1.67, wheelRadius: 0.35, groundClearance: 0.14 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 650, topSpeedMph: 208, maxSpeedUnits: 27, acceleration: 13.8, handling: 2.75 },
  },
  {
    id: 'lamborghini_revuelto',
    brand: 'Lamborghini',
    name: 'Lamborghini Revuelto',
    categoryLabel: 'V12 Flagship Supercar',
    modelPath: './assets/vehicles/lamborghini/revuelto.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/lamborghini/revuelto_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 1.5, -5.4],
    dimensions: { length: 4.95, width: 2.03, height: 1.16, wheelbase: 2.78, trackWidth: 1.72, wheelRadius: 0.34, groundClearance: 0.12 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 1001, topSpeedMph: 217, maxSpeedUnits: 32, acceleration: 17.5, handling: 3.2 },
  },
  {
    id: 'rolls_royce_spectre',
    brand: 'Rolls-Royce',
    name: 'Rolls-Royce Spectre',
    categoryLabel: 'Executive Fastback Coupe',
    modelPath: './assets/vehicles/rolls_royce/spectre.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/rolls_royce/spectre_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 1.75, -6.0],
    dimensions: { length: 5.45, width: 2.02, height: 1.55, wheelbase: 3.21, trackWidth: 1.7, wheelRadius: 0.37, groundClearance: 0.15 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 577, topSpeedMph: 155, maxSpeedUnits: 24, acceleration: 12.6, handling: 2.35 },
  },
  {
    id: 'mercedes_g63',
    brand: 'Mercedes-Benz',
    name: 'Mercedes-AMG G63',
    categoryLabel: 'V8 Luxury SUV',
    modelPath: './assets/vehicles/mercedes/amg_g63.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/mercedes/amg_g63_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 2.1, -5.8],
    dimensions: { length: 4.87, width: 1.98, height: 1.96, wheelbase: 2.89, trackWidth: 1.66, wheelRadius: 0.42, groundClearance: 0.23 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 577, topSpeedMph: 149, maxSpeedUnits: 23, acceleration: 12.0, handling: 2.25 },
  },
  {
    id: 'bmw_m4_comp',
    brand: 'BMW',
    name: 'BMW M4 Competition',
    categoryLabel: 'M Sport Coupe',
    modelPath: './assets/vehicles/bmw/m4_competition.glb',
    scale: 1,
    forwardAxis: '+Z',
    groundOffset: 0,
    previewImage: './assets/vehicles/bmw/m4_preview.png',
    audioKey: 'car_engine_idle',
    cameraOffset: [0, 1.6, -5.4],
    dimensions: { length: 4.79, width: 1.89, height: 1.39, wheelbase: 2.85, trackWidth: 1.62, wheelRadius: 0.35, groundClearance: 0.13 },
    rigRefs: { ...DEFAULT_RIG_REFS },
    seats: { ...DEFAULT_SEATS },
    stats: { horsepower: 523, topSpeedMph: 180, maxSpeedUnits: 27, acceleration: 14.0, handling: 3.05 },
  },
];

// Active registry starts with zero built-in/procedural vehicles;
// only user-registered local vehicles or discovered local model files are populated.
let registeredVehicles: VehicleSpec[] = loadStoredVehicles();

function loadStoredVehicles(): VehicleSpec[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as VehicleSpec[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStoredVehicles(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(registeredVehicles));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRegisteredVehicles(): VehicleSpec[] {
  return [...registeredVehicles];
}

export function registerLocalVehicle(spec: VehicleSpec): VehicleSpec[] {
  const existingIdx = registeredVehicles.findIndex((v) => v.id === spec.id);
  const nextSpec: VehicleSpec = { ...spec, isCustomRegistered: true };
  if (existingIdx >= 0) {
    registeredVehicles[existingIdx] = nextSpec;
  } else {
    registeredVehicles.push(nextSpec);
  }
  saveStoredVehicles();
  return getRegisteredVehicles();
}

export function unregisterLocalVehicle(id: string): VehicleSpec[] {
  registeredVehicles = registeredVehicles.filter((v) => v.id !== id);
  saveStoredVehicles();
  return getRegisteredVehicles();
}

export function getVehicleSpec(id: string): VehicleSpec | null {
  return (
    registeredVehicles.find((v) => v.id === id) ??
    LOCAL_VEHICLE_SLOT_TEMPLATES.find((v) => v.id === id) ??
    null
  );
}
