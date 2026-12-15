import { THREE } from '../engine';

export type LightingPreset = 'weekly' | 'ple';

export type RingSide = 'north' | 'south' | 'east' | 'west';

export interface ArenaCoordinates {
  ring: {
    size: number;
    halfSize: number;
    canvasY: number;
    postHeight: number;
    postRadius: number;
    ropeHeights: readonly [number, number, number];
    center: THREE.Vector3;
    corners: {
      northWest: THREE.Vector3;
      northEast: THREE.Vector3;
      southWest: THREE.Vector3;
      southEast: THREE.Vector3;
    };
    apronBounds: {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      apronY: number;
    };
  };
  spawns: {
    wrestler1: { position: THREE.Vector3; rotationY: number };
    wrestler2: { position: THREE.Vector3; rotationY: number };
    referee: { position: THREE.Vector3; rotationY: number };
    entranceStage: { position: THREE.Vector3; rotationY: number };
  };
  entranceRampPath: readonly THREE.Vector3[];
  ringsideArea: {
    innerBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    outerBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    floorY: number;
    stepsBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  };
  commentaryArea: {
    deskPosition: THREE.Vector3;
    deskRotationY: number;
    announcer1Seat: THREE.Vector3;
    announcer2Seat: THREE.Vector3;
    timekeeperDeskPosition: THREE.Vector3;
  };
  cameraTargets: {
    ringCenter: THREE.Vector3;
    entrancePortal: THREE.Vector3;
    rampMidpoint: THREE.Vector3;
    commentaryDesk: THREE.Vector3;
    southWestTurnbuckle: THREE.Vector3;
  };
}

export const ARENA_CONSTANTS = {
  RING_SIZE: 6.6,
  RING_HALF: 3.3,
  CANVAS_Y: 1.09,
  POST_RADIUS: 0.085,
  POST_HEIGHT: 2.52,
  ROPE_HEIGHTS: [1.48, 1.92, 2.36] as const,
  ROPE_RADIUS: 0.032,
  RINGSIDE_FLOOR_Y: 0.02,
  BARRICADE_HALF_X: 6.8,
  BARRICADE_HALF_Z: 6.8,
  STAGE_Z: -25.2,
  STAGE_DECK_Y: 0.9,
  RAMP_WIDTH: 4.4,
  RAMP_START_Z: -21.6,
  RAMP_SLOPE_END_Z: -9.6,
  RAMP_AISLE_END_Z: -6.8,
} as const;

export const ARENA_COORDINATES: ArenaCoordinates = {
  ring: {
    size: ARENA_CONSTANTS.RING_SIZE,
    halfSize: ARENA_CONSTANTS.RING_HALF,
    canvasY: ARENA_CONSTANTS.CANVAS_Y,
    postHeight: ARENA_CONSTANTS.POST_HEIGHT,
    postRadius: ARENA_CONSTANTS.POST_RADIUS,
    ropeHeights: ARENA_CONSTANTS.ROPE_HEIGHTS,
    center: new THREE.Vector3(0, ARENA_CONSTANTS.CANVAS_Y, 0),
    corners: {
      northWest: new THREE.Vector3(-3.3, ARENA_CONSTANTS.CANVAS_Y, -3.3),
      northEast: new THREE.Vector3(3.3, ARENA_CONSTANTS.CANVAS_Y, -3.3),
      southWest: new THREE.Vector3(-3.3, ARENA_CONSTANTS.CANVAS_Y, 3.3),
      southEast: new THREE.Vector3(3.3, ARENA_CONSTANTS.CANVAS_Y, 3.3),
    },
    apronBounds: {
      minX: -3.3,
      maxX: 3.3,
      minZ: -3.3,
      maxZ: 3.3,
      apronY: ARENA_CONSTANTS.CANVAS_Y,
    },
  },
  spawns: {
    wrestler1: {
      position: new THREE.Vector3(-1.55, ARENA_CONSTANTS.CANVAS_Y, 0),
      rotationY: Math.PI / 2,
    },
    wrestler2: {
      position: new THREE.Vector3(1.55, ARENA_CONSTANTS.CANVAS_Y, 0),
      rotationY: -Math.PI / 2,
    },
    referee: {
      position: new THREE.Vector3(0, ARENA_CONSTANTS.CANVAS_Y, -1.25),
      rotationY: 0,
    },
    entranceStage: {
      position: new THREE.Vector3(0, ARENA_CONSTANTS.STAGE_DECK_Y, -25.4),
      rotationY: 0,
    },
  },
  entranceRampPath: [
    new THREE.Vector3(0, ARENA_CONSTANTS.STAGE_DECK_Y, -25.4),
    new THREE.Vector3(0, ARENA_CONSTANTS.STAGE_DECK_Y, -21.6),
    new THREE.Vector3(0, 0.46, -15.6),
    new THREE.Vector3(0, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -9.6),
    new THREE.Vector3(0, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -5.2),
    new THREE.Vector3(0, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -3.85),
  ],
  ringsideArea: {
    innerBounds: { minX: -3.45, maxX: 3.45, minZ: -3.45, maxZ: 3.45 },
    outerBounds: { minX: -6.45, maxX: 6.45, minZ: -6.45, maxZ: 6.45 },
    floorY: ARENA_CONSTANTS.RINGSIDE_FLOOR_Y,
    stepsBounds: { minX: -4.28, maxX: -3.32, minZ: 1.75, maxZ: 3.25 },
  },
  commentaryArea: {
    deskPosition: new THREE.Vector3(5.35, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -4.4),
    deskRotationY: -Math.PI / 2,
    announcer1Seat: new THREE.Vector3(5.85, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -5.05),
    announcer2Seat: new THREE.Vector3(5.85, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -3.75),
    timekeeperDeskPosition: new THREE.Vector3(-5.35, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, 4.4),
  },
  cameraTargets: {
    ringCenter: new THREE.Vector3(0, 1.55, 0),
    entrancePortal: new THREE.Vector3(0, 2.7, -23.8),
    rampMidpoint: new THREE.Vector3(0, 1.1, -13.5),
    commentaryDesk: new THREE.Vector3(5.35, 1.0, -4.4),
    southWestTurnbuckle: new THREE.Vector3(-3.15, 1.85, 3.15),
  },
};

export interface ArenaGroups {
  ArenaStructure: THREE.Group;
  WrestlingRing: THREE.Group;
  RingRopes: THREE.Group;
  Turnbuckles: THREE.Group;
  RingSteps: THREE.Group;
  EntranceStage: THREE.Group;
  Titantron: THREE.Group;
  EntranceRamp: THREE.Group;
  Ringside: THREE.Group;
  Barricades: THREE.Group;
  CommentaryArea: THREE.Group;
  StadiumCrowd: THREE.Group;
  LightingSystem: THREE.Group;
}
