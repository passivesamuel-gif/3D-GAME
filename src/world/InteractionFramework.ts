import { THREE } from '../engine';
import { ColliderBox2D } from '../backstage/buildBackstage';

export type WorldZoneId =
  | 'arena_backstage'
  | 'parking_streets'
  | 'hotel_cafe'
  | 'hospital';

export interface DoorEntity {
  id: string;
  label: string;
  zone: WorldZoneId;
  pivot: THREE.Group;
  position: THREE.Vector3;
  isOpen: boolean;
  openProgress: number; // 0..1
  openAngle: number;
  locked: boolean;
  collider: ColliderBox2D;
  collidersRef: ColliderBox2D[];
  activeColliderInstalled: boolean;
  lastKnockNote?: string;
}

export interface SeatEntity {
  id: string;
  label: string;
  zone: WorldZoneId;
  seatPos: THREE.Vector3;
  seatYaw: number;
  seatKind: 'chair' | 'sofa' | 'bench' | 'bed' | 'lean';
}

export type CarryPropKind =
  | 'briefcase'
  | 'belt'
  | 'contract'
  | 'photo'
  | 'phone'
  | 'water'
  | 'gym_bag'
  | 'chair'
  | 'ladder'
  | 'trash_can'
  | 'coffee';

export interface CarryPropEntity {
  id: string;
  label: string;
  kind: CarryPropKind;
  zone: WorldZoneId;
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  restY: number;
  readableTitle?: string;
  readableBody?: string;
  carriedByActorId: string | null;
}

export type WorldStationKind =
  | 'computer'
  | 'security_cam'
  | 'phone'
  | 'gym_equipment'
  | 'medical_station'
  | 'portal';

export interface WorldStationEntity {
  id: string;
  label: string;
  zone: WorldZoneId;
  position: THREE.Vector3;
  kind: WorldStationKind;
  portalTargetZone?: WorldZoneId;
  portalSpawn?: THREE.Vector3;
  inspectTitle?: string;
  inspectBody?: string;
}

export type WorldPromptKind =
  | 'door'
  | 'seat'
  | 'carry_prop'
  | 'drop_prop'
  | 'station'
  | 'portal';

export interface WorldInteractionPrompt {
  kind: WorldPromptKind;
  id: string;
  label: string;
  secondaryLabel?: string;
}

export class WorldInteractionRegistry {
  public readonly doors: DoorEntity[] = [];
  public readonly seats: SeatEntity[] = [];
  public readonly carryProps: CarryPropEntity[] = [];
  public readonly stations: WorldStationEntity[] = [];

  public addDoor(door: Omit<DoorEntity, 'openProgress' | 'activeColliderInstalled'>): DoorEntity {
    const entity: DoorEntity = {
      ...door,
      openProgress: door.isOpen ? 1 : 0,
      activeColliderInstalled: !door.isOpen,
    };
    if (!door.isOpen) {
      door.collidersRef.push(door.collider);
    }
    this.doors.push(entity);
    return entity;
  }

  public addSeat(seat: SeatEntity): SeatEntity {
    this.seats.push(seat);
    return seat;
  }

  public addCarryProp(prop: CarryPropEntity): CarryPropEntity {
    this.carryProps.push(prop);
    return prop;
  }

  public addStation(station: WorldStationEntity): WorldStationEntity {
    this.stations.push(station);
    return station;
  }

  public clearZone(zone: WorldZoneId): void {
    for (let i = this.doors.length - 1; i >= 0; i--) {
      if (this.doors[i].zone === zone) {
        const d = this.doors[i];
        if (d.activeColliderInstalled) {
          const idx = d.collidersRef.indexOf(d.collider);
          if (idx >= 0) d.collidersRef.splice(idx, 1);
        }
        this.doors.splice(i, 1);
      }
    }
    for (let i = this.seats.length - 1; i >= 0; i--) {
      if (this.seats[i].zone === zone) this.seats.splice(i, 1);
    }
    for (let i = this.carryProps.length - 1; i >= 0; i--) {
      if (this.carryProps[i].zone === zone) this.carryProps.splice(i, 1);
    }
    for (let i = this.stations.length - 1; i >= 0; i--) {
      if (this.stations[i].zone === zone) this.stations.splice(i, 1);
    }
  }

  public toggleDoor(door: DoorEntity): { opened: boolean; locked: boolean; message: string } {
    if (door.locked) {
      return {
        opened: false,
        locked: true,
        message: `${door.label} is locked — knock or speak to security.`,
      };
    }
    door.isOpen = !door.isOpen;
    if (door.isOpen && door.activeColliderInstalled) {
      const idx = door.collidersRef.indexOf(door.collider);
      if (idx >= 0) door.collidersRef.splice(idx, 1);
      door.activeColliderInstalled = false;
    } else if (!door.isOpen && !door.activeColliderInstalled) {
      door.collidersRef.push(door.collider);
      door.activeColliderInstalled = true;
    }
    return {
      opened: door.isOpen,
      locked: false,
      message: `${door.label} ${door.isOpen ? 'opened' : 'closed'}.`,
    };
  }

  public findNearestPrompt(
    pos: THREE.Vector3,
    zone: WorldZoneId,
    carriedProp: CarryPropEntity | null,
  ): WorldInteractionPrompt | null {
    if (carriedProp) {
      return {
        kind: 'drop_prop',
        id: carriedProp.id,
        label: `Place ${carriedProp.label}`,
        secondaryLabel: 'Throw [T]',
      };
    }

    let bestDistSq = 2.3 * 2.3;
    let bestPrompt: WorldInteractionPrompt | null = null;

    for (const s of this.stations) {
      if (s.zone !== zone) continue;
      const dSq = pos.distanceToSquared(s.position);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPrompt = {
          kind: s.kind === 'portal' ? 'portal' : 'station',
          id: s.id,
          label: s.label,
        };
      }
    }

    for (const d of this.doors) {
      if (d.zone !== zone) continue;
      const dSq = pos.distanceToSquared(d.position);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPrompt = {
          kind: 'door',
          id: d.id,
          label: d.isOpen ? `Close ${d.label}` : `Open ${d.label}`,
          secondaryLabel: 'Knock [K]',
        };
      }
    }

    for (const p of this.carryProps) {
      if (p.zone !== zone || p.carriedByActorId) continue;
      const dSq = pos.distanceToSquared(p.position);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPrompt = {
          kind: 'carry_prop',
          id: p.id,
          label: p.readableBody ? `Pick Up / Read ${p.label}` : `Pick Up ${p.label}`,
        };
      }
    }

    for (const seat of this.seats) {
      if (seat.zone !== zone) continue;
      const dSq = pos.distanceToSquared(seat.seatPos);
      if (dSq < Math.min(bestDistSq, 1.85 * 1.85)) {
        bestDistSq = dSq;
        bestPrompt = {
          kind: 'seat',
          id: seat.id,
          label: seat.seatKind === 'lean' ? `Lean at ${seat.label}` : `Sit on ${seat.label}`,
        };
      }
    }

    return bestPrompt;
  }

  public update(dt: number): void {
    for (const d of this.doors) {
      const target = d.isOpen ? 1 : 0;
      if (Math.abs(d.openProgress - target) > 0.002) {
        d.openProgress = THREE.MathUtils.damp(d.openProgress, target, 9.0, dt);
        d.pivot.rotation.y = d.openAngle * d.openProgress;
      }
    }

    for (const p of this.carryProps) {
      if (p.carriedByActorId) continue;
      if (p.velocity.lengthSq() > 0.001 || p.position.y > p.restY + 0.01) {
        p.velocity.y -= 14.5 * dt;
        p.position.addScaledVector(p.velocity, dt);
        if (p.position.y <= p.restY) {
          p.position.y = p.restY;
          p.velocity.y = 0;
          p.velocity.x *= 0.45;
          p.velocity.z *= 0.45;
        }
        p.velocity.x *= Math.exp(-3.8 * dt);
        p.velocity.z *= Math.exp(-3.8 * dt);
        p.mesh.position.copy(p.position);
      }
    }
  }
}
