import { THREE } from '../engine';
import { VehicleController } from '../vehicles/VehicleController';
import { getRegisteredVehicles } from '../vehicles/vehicleCatalog';
import { WorldInteractionRegistry, WorldZoneId } from './InteractionFramework';
import { buildHospital } from './locations/buildHospital';
import { buildHotelAndCafe } from './locations/buildHotelAndCafe';
import { ExternalLocationInstance, buildParkingAndStreets } from './locations/buildParkingAndStreets';

export interface WorldLocationMeta {
  id: WorldZoneId;
  name: string;
  subtitle: string;
  supportsVehicles: boolean;
}

export const WORLD_LOCATIONS: WorldLocationMeta[] = [
  {
    id: 'arena_backstage',
    name: 'APEX Arena & Backstage',
    subtitle: 'Broadcast stadium, 15 connected backstage rooms & loading zone',
    supportsVehicles: false,
  },
  {
    id: 'parking_streets',
    name: 'Parking Garage, Lot & City Streets',
    subtitle: 'Covered VIP garage, outdoor parking lot, gate checkpoint & city avenue',
    supportsVehicles: true,
  },
  {
    id: 'hotel_cafe',
    name: 'Superstar Hotel & Street Café',
    subtitle: 'Luxury VIP lobby, concierge, lounge sofas & outdoor café patio',
    supportsVehicles: true,
  },
  {
    id: 'hospital',
    name: 'Metro Sports Medical Center',
    subtitle: 'Ambulance canopy, triage reception & recovery ICU wards',
    supportsVehicles: true,
  },
];

export class WorldManager {
  private readonly scene: THREE.Scene;
  private readonly arenaRootObjects: THREE.Object3D[];
  private readonly registry: WorldInteractionRegistry;
  private readonly vehicles: VehicleController;

  public activeZone: WorldZoneId = 'arena_backstage';
  public activeExternal: ExternalLocationInstance | null = null;
  public selectedVehicleId: string | null = getRegisteredVehicles()[0]?.id ?? null;
  public selectedPaintIndex = 0;

  private readonly outdoorAmbience: THREE.HemisphereLight;
  private readonly originalBg: THREE.Color | THREE.Texture | null;
  private readonly originalFog: THREE.Fog | THREE.FogExp2 | null;
  private zoneChangeListeners = new Set<(zone: WorldZoneId) => void>();

  constructor(
    scene: THREE.Scene,
    arenaRootObjects: THREE.Object3D[],
    registry: WorldInteractionRegistry,
    vehicles: VehicleController,
  ) {
    this.scene = scene;
    this.arenaRootObjects = arenaRootObjects;
    this.registry = registry;
    this.vehicles = vehicles;
    this.originalBg = scene.background;
    this.originalFog = scene.fog;

    this.outdoorAmbience = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    this.outdoorAmbience.visible = false;
    scene.add(this.outdoorAmbience);
  }

  public onZoneChange(cb: (zone: WorldZoneId) => void): () => void {
    this.zoneChangeListeners.add(cb);
    return () => this.zoneChangeListeners.delete(cb);
  }

  public getLocationMeta(id: WorldZoneId = this.activeZone): WorldLocationMeta {
    return WORLD_LOCATIONS.find((l) => l.id === id) ?? WORLD_LOCATIONS[0];
  }

  public async switchZone(
    nextZone: WorldZoneId,
    options?: { spawnPoint?: THREE.Vector3; autoEnterVehicle?: boolean },
  ): Promise<THREE.Vector3> {
    if (this.activeZone === nextZone && this.activeExternal && !options?.spawnPoint) {
      return this.activeExternal.defaultSpawn.clone();
    }

    if (this.activeExternal) {
      this.scene.remove(this.activeExternal.group);
      this.activeExternal.dispose();
      this.registry.clearZone(this.activeZone);
      this.activeExternal = null;
    }
    this.vehicles.clearAllVehicles();

    this.activeZone = nextZone;

    const isArena = nextZone === 'arena_backstage';
    for (const obj of this.arenaRootObjects) {
      obj.visible = isArena;
    }
    this.vehicles.vehiclesGroup.visible = !isArena;
    this.outdoorAmbience.visible = !isArena;

    let spawnOut = new THREE.Vector3(0, 0.01, -44.5);

    if (isArena) {
      this.scene.background = this.originalBg;
      this.scene.fog = this.originalFog;
      spawnOut = options?.spawnPoint?.clone() ?? new THREE.Vector3(37.5, 0.01, -53.0);
    } else {
      if (nextZone === 'parking_streets') {
        this.scene.background = new THREE.Color(0x0c1420);
        this.scene.fog = new THREE.FogExp2(0x0c1420, 0.009);
        this.activeExternal = buildParkingAndStreets(this.registry);
      } else if (nextZone === 'hotel_cafe') {
        this.scene.background = new THREE.Color(0x16121c);
        this.scene.fog = new THREE.FogExp2(0x16121c, 0.01);
        this.activeExternal = buildHotelAndCafe(this.registry);
      } else {
        this.scene.background = new THREE.Color(0x101c28);
        this.scene.fog = new THREE.FogExp2(0x101c28, 0.009);
        this.activeExternal = buildHospital(this.registry);
      }

      this.scene.add(this.activeExternal.group);
      this.vehicles.setWorldNavigation(
        this.activeExternal.bounds,
        this.activeExternal.colliders,
        this.activeExternal.parkingBays,
      );

      // Only spawn registered local vehicles whose GLB/GLTF/FBX exists on disk (zero built-in fake cars!)
      const activeId = this.selectedVehicleId ?? getRegisteredVehicles()[0]?.id ?? null;
      if (activeId) {
        const playerCar = await this.vehicles.spawnVehicle(activeId, {
          uid: 'player_personal_ride',
          ownerName: 'Your Personal Ride',
          isPlayerOwned: true,
          paintIndex: this.selectedPaintIndex,
          position: this.activeExternal.vehicleSpawn.position,
          rotationY: this.activeExternal.vehicleSpawn.rotationY,
        });
        if (playerCar && options?.autoEnterVehicle) {
          this.vehicles.enterVehicle(playerCar);
        }
      }

      spawnOut = options?.spawnPoint?.clone() ?? this.activeExternal.defaultSpawn.clone();
    }

    for (const cb of this.zoneChangeListeners) cb(nextZone);
    return spawnOut;
  }

  public async spawnSelectedVehicleAtPlayer(
    specId: string,
    paintIndex: number,
    playerPos: THREE.Vector3,
    autoDrive = false,
  ): Promise<boolean> {
    this.selectedVehicleId = specId;
    this.selectedPaintIndex = paintIndex;
    if (this.activeZone === 'arena_backstage') {
      await this.switchZone('parking_streets', { autoEnterVehicle: autoDrive });
      return this.vehicles.vehicles.length > 0;
    }

    this.vehicles.removeVehicle('player_personal_ride');
    const spawnPos = this.activeExternal
      ? new THREE.Vector3(
          THREE.MathUtils.clamp(playerPos.x + 2.8, this.activeExternal.bounds.minX + 3, this.activeExternal.bounds.maxX - 3),
          0,
          THREE.MathUtils.clamp(playerPos.z + 1.5, this.activeExternal.bounds.minZ + 3, this.activeExternal.bounds.maxZ - 3),
        )
      : new THREE.Vector3(0, 0, 0);

    const spawned = await this.vehicles.spawnVehicle(specId, {
      uid: 'player_personal_ride',
      ownerName: 'Your Personal Ride',
      isPlayerOwned: true,
      paintIndex,
      position: spawnPos,
      rotationY: Math.PI * 0.5,
    });
    if (spawned && autoDrive) {
      this.vehicles.enterVehicle(spawned);
    }
    return Boolean(spawned);
  }

  public resolveExternalMovement(pos: THREE.Vector3, radius: number): void {
    this.activeExternal?.resolveMovementCollision(pos, radius);
  }

  public dispose(): void {
    if (this.activeExternal) {
      this.scene.remove(this.activeExternal.group);
      this.activeExternal.dispose();
      this.activeExternal = null;
    }
    this.scene.remove(this.outdoorAmbience);
  }
}
