import { THREE } from '../engine';
import { AssetManager } from '../assetSystem/AssetManager';
import { ColliderBox2D } from '../backstage/buildBackstage';
import { BuiltVehicleInstance, VehicleFactory } from './VehicleFactory';
import { VehicleSpec, getRegisteredVehicles, getVehicleSpec } from './vehicleCatalog';

export type VehicleCameraMode = 'chase' | 'rear' | 'cinematic' | 'interior';

export interface VehicleInputState {
  throttle: number; // -1..1
  steer: number; // -1..1
  brake: boolean;
  handbrake: boolean;
}

export interface ManagedVehicle {
  uid: string;
  ownerName: string;
  isPlayerOwned: boolean;
  isTraffic?: boolean;
  instance: BuiltVehicleInstance;
  position: THREE.Vector3;
  rotationY: number;
  speed: number;
  steerAngle: number;
  wheelRotation: number;
  doorOpenTarget: number;
  doorOpenCurrent: number;
  headlightsOn: boolean;
  damageRatio: number;
  parkedBayLabel: string | null;
}

export interface VehicleHUDState {
  inVehicle: boolean;
  activeVehicleUid: string | null;
  vehicleName: string | null;
  brand: string | null;
  speedMph: number;
  gear: string;
  headlightsOn: boolean;
  cameraMode: VehicleCameraMode;
  damagePercent: number;
  parkedBay: string | null;
  nearbyVehicleName: string | null;
  nearbyVehicleUid: string | null;
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _worldOffset = new THREE.Vector3();

export class VehicleController {
  public readonly vehiclesGroup = new THREE.Group();
  public readonly factory: VehicleFactory;
  private readonly assetManager: AssetManager;

  public readonly vehicles: ManagedVehicle[] = [];
  public activeVehicle: ManagedVehicle | null = null;
  public cameraMode: VehicleCameraMode = 'chase';

  public readonly input: VehicleInputState = {
    throttle: 0,
    steer: 0,
    brake: false,
    handbrake: false,
  };

  private worldBounds = { minX: -58, maxX: 58, minZ: -58, maxZ: 58 };
  private worldColliders: ColliderBox2D[] = [];
  private parkingBays: Array<{ label: string; x: number; z: number; radius: number }> = [];

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  constructor(scene: THREE.Scene, assetManager: AssetManager, isSoftwareGl = false) {
    this.assetManager = assetManager;
    this.factory = new VehicleFactory(assetManager, isSoftwareGl);
    this.vehiclesGroup.name = 'WorldVehicles';
    scene.add(this.vehiclesGroup);
  }

  public get ownedVehicleIds(): string[] {
    return getRegisteredVehicles().map((v) => v.id);
  }

  public setWorldNavigation(
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
    colliders: ColliderBox2D[],
    bays: Array<{ label: string; x: number; z: number; radius: number }> = [],
  ): void {
    this.worldBounds = bounds;
    this.worldColliders = colliders;
    this.parkingBays = bays;
  }

  public async spawnVehicle(
    specOrId: VehicleSpec | string,
    options: {
      uid?: string;
      ownerName?: string;
      isPlayerOwned?: boolean;
      isTraffic?: boolean;
      paintIndex?: number;
      position: THREE.Vector3;
      rotationY: number;
    },
  ): Promise<ManagedVehicle | null> {
    const spec = typeof specOrId === 'string' ? getVehicleSpec(specOrId) : specOrId;
    if (!spec) return null;

    const uid = options.uid ?? `${spec.id}_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const instance = await this.factory.buildVehicle(spec, uid, options.paintIndex ?? 0);
    if (!instance) {
      // No local 3D model exists for this vehicle yet — render nothing cleanly.
      return null;
    }

    instance.root.position.copy(options.position);
    instance.root.rotation.y = options.rotationY;
    this.vehiclesGroup.add(instance.root);

    const managed: ManagedVehicle = {
      uid,
      ownerName: options.ownerName ?? 'APEX Superstar',
      isPlayerOwned: options.isPlayerOwned ?? true,
      isTraffic: options.isTraffic ?? false,
      instance,
      position: options.position.clone(),
      rotationY: options.rotationY,
      speed: 0,
      steerAngle: 0,
      wheelRotation: 0,
      doorOpenTarget: 0,
      doorOpenCurrent: 0,
      headlightsOn: true,
      damageRatio: 0,
      parkedBayLabel: null,
    };

    this.vehicles.push(managed);
    return managed;
  }

  public clearAllVehicles(): void {
    this.stopEngineSynth();
    this.activeVehicle = null;
    for (const v of this.vehicles) {
      this.vehiclesGroup.remove(v.instance.root);
      v.instance.dispose();
    }
    this.vehicles.length = 0;
  }

  public removeVehicle(uid: string): void {
    const idx = this.vehicles.findIndex((v) => v.uid === uid);
    if (idx < 0) return;
    const v = this.vehicles[idx];
    if (this.activeVehicle?.uid === uid) {
      this.activeVehicle = null;
      this.stopEngineSynth();
    }
    this.vehiclesGroup.remove(v.instance.root);
    v.instance.dispose();
    this.vehicles.splice(idx, 1);
  }

  public findNearestDrivable(playerPos: THREE.Vector3, maxDist = 3.2): ManagedVehicle | null {
    let best: ManagedVehicle | null = null;
    let bestSq = maxDist * maxDist;
    for (const v of this.vehicles) {
      const dSq = v.position.distanceToSquared(playerPos);
      if (dSq < bestSq) {
        bestSq = dSq;
        best = v;
      }
    }
    return best;
  }

  public enterVehicle(vehicle: ManagedVehicle): void {
    this.activeVehicle = vehicle;
    vehicle.doorOpenTarget = 1;
    void this.assetManager.audio.play('car_door_open', { position: vehicle.position });
    this.startEngineSynth();
    window.setTimeout(() => {
      if (this.activeVehicle?.uid === vehicle.uid) {
        vehicle.doorOpenTarget = 0;
      }
    }, 550);
  }

  public exitActiveVehicle(): THREE.Vector3 | null {
    const v = this.activeVehicle;
    if (!v) return null;

    v.doorOpenTarget = 1;
    v.speed *= 0.25;
    this.stopEngineSynth();
    void this.assetManager.audio.play('car_door_open', { position: v.position });

    _worldOffset.copy(v.instance.exitLocalPos).applyAxisAngle(THREE.Object3D.DEFAULT_UP, v.rotationY);
    const exitPos = v.position.clone().add(_worldOffset);
    exitPos.x = THREE.MathUtils.clamp(exitPos.x, this.worldBounds.minX + 1, this.worldBounds.maxX - 1);
    exitPos.z = THREE.MathUtils.clamp(exitPos.z, this.worldBounds.minZ + 1, this.worldBounds.maxZ - 1);

    this.activeVehicle = null;
    window.setTimeout(() => {
      v.doorOpenTarget = 0;
    }, 650);
    return exitPos;
  }

  public toggleHeadlights(): void {
    if (!this.activeVehicle) return;
    this.activeVehicle.headlightsOn = !this.activeVehicle.headlightsOn;
    this.activeVehicle.instance.setHeadlights(this.activeVehicle.headlightsOn);
  }

  public cycleCameraMode(): VehicleCameraMode {
    const order: VehicleCameraMode[] = ['chase', 'rear', 'cinematic', 'interior'];
    const idx = (order.indexOf(this.cameraMode) + 1) % order.length;
    this.cameraMode = order[idx];
    return this.cameraMode;
  }

  public update(dt: number): void {
    for (const v of this.vehicles) {
      v.doorOpenCurrent = THREE.MathUtils.damp(v.doorOpenCurrent, v.doorOpenTarget, 10, dt);
      v.instance.setDoorOpen('left', v.doorOpenCurrent);

      if (this.activeVehicle && v.uid === this.activeVehicle.uid) {
        this.updateDrivingPhysics(v, dt);
      } else if (Math.abs(v.speed) > 0.05) {
        v.speed *= Math.exp(-3.2 * dt);
        this.integrateVehicleTransform(v, dt);
      }

      v.parkedBayLabel = null;
      if (Math.abs(v.speed) < 0.8) {
        for (const bay of this.parkingBays) {
          if (Math.hypot(v.position.x - bay.x, v.position.z - bay.z) <= bay.radius) {
            v.parkedBayLabel = bay.label;
            break;
          }
        }
      }
    }
  }

  private updateDrivingPhysics(v: ManagedVehicle, dt: number): void {
    const { maxSpeedUnits, acceleration, handling } = v.instance.spec.stats;
    const { throttle, steer, brake, handbrake } = this.input;

    if (handbrake) {
      v.speed *= Math.exp(-6.5 * dt);
    } else if (brake) {
      if (v.speed > 0.5) {
        v.speed = Math.max(0, v.speed - acceleration * 1.8 * dt);
      } else {
        v.speed = Math.max(-maxSpeedUnits * 0.36, v.speed - acceleration * 0.75 * dt);
      }
    } else if (Math.abs(throttle) > 0.05) {
      if (throttle > 0) {
        v.speed = Math.min(maxSpeedUnits, v.speed + acceleration * throttle * dt);
      } else {
        if (v.speed > 0.8) {
          v.speed = Math.max(0, v.speed - acceleration * 1.9 * dt);
        } else {
          v.speed = Math.max(-maxSpeedUnits * 0.36, v.speed + acceleration * 0.7 * throttle * dt);
        }
      }
    } else {
      v.speed *= Math.exp(-1.25 * dt);
      if (Math.abs(v.speed) < 0.04) v.speed = 0;
    }

    const targetSteer = steer * (handbrake ? 0.52 : 0.44);
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, targetSteer, 8.5, dt);

    const speedFactor = THREE.MathUtils.clamp(Math.abs(v.speed) / 6.0, 0, 1);
    const reverseSign = v.speed >= -0.05 ? 1 : -1;
    v.rotationY -= v.steerAngle * handling * speedFactor * reverseSign * dt;

    const prevSpeed = v.speed;
    this.integrateVehicleTransform(v, dt);

    const accelPitch = (v.speed - prevSpeed) * 0.025;
    const targetPitch =
      brake || handbrake ? 0.04 : THREE.MathUtils.clamp(-throttle * 0.028 + accelPitch, -0.05, 0.05);
    const targetRoll = -v.steerAngle * speedFactor * 0.095;
    v.instance.bodyPivot.rotation.x = THREE.MathUtils.damp(
      v.instance.bodyPivot.rotation.x,
      targetPitch,
      8.0,
      dt,
    );
    v.instance.bodyPivot.rotation.z = THREE.MathUtils.damp(
      v.instance.bodyPivot.rotation.z,
      targetRoll,
      8.0,
      dt,
    );

    v.instance.setBrakeLights(brake || handbrake || (throttle < -0.1 && v.speed > 0.2));
    v.instance.setSteeringWheelAngle(v.steerAngle);

    if (this.engineOsc && this.engineGain) {
      const ratio = Math.abs(v.speed) / maxSpeedUnits;
      const baseHz = v.instance.spec.brand === 'Rolls-Royce' ? 44 : 56;
      this.engineOsc.frequency.setTargetAtTime(baseHz + ratio * 95, this.engineOsc.context.currentTime, 0.06);
      this.engineGain.gain.setTargetAtTime(0.022 + ratio * 0.035, this.engineGain.context.currentTime, 0.06);
    }
  }

  private integrateVehicleTransform(v: ManagedVehicle, dt: number): void {
    _fwd.set(Math.sin(v.rotationY), 0, Math.cos(v.rotationY));
    v.position.addScaledVector(_fwd, v.speed * dt);

    const radius = Math.max(v.instance.spec.dimensions.width, v.instance.spec.dimensions.length) * 0.42;
    if (
      v.position.x < this.worldBounds.minX + radius ||
      v.position.x > this.worldBounds.maxX - radius ||
      v.position.z < this.worldBounds.minZ + radius ||
      v.position.z > this.worldBounds.maxZ - radius
    ) {
      v.position.x = THREE.MathUtils.clamp(
        v.position.x,
        this.worldBounds.minX + radius,
        this.worldBounds.maxX - radius,
      );
      v.position.z = THREE.MathUtils.clamp(
        v.position.z,
        this.worldBounds.minZ + radius,
        this.worldBounds.maxZ - radius,
      );
      v.speed *= -0.25;
    }

    const carBoxRadius = v.instance.spec.dimensions.width * 0.55;
    for (const c of this.worldColliders) {
      const cx = THREE.MathUtils.clamp(v.position.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(v.position.z, c.minZ, c.maxZ);
      const dx = v.position.x - cx;
      const dz = v.position.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < carBoxRadius * carBoxRadius && dSq > 1e-6) {
        const dist = Math.sqrt(dSq);
        const push = carBoxRadius - dist;
        v.position.x += (dx / dist) * push;
        v.position.z += (dz / dist) * push;
        if (Math.abs(v.speed) > 4.5) {
          v.damageRatio = Math.min(1, v.damageRatio + 0.14);
          v.instance.setDamageState(v.damageRatio);
          void this.assetManager.audio.play('mat_slam_heavy', { position: v.position });
        }
        v.speed *= -0.28;
      }
    }

    for (const other of this.vehicles) {
      if (other.uid === v.uid) continue;
      const minSep = 2.6;
      const dx = v.position.x - other.position.x;
      const dz = v.position.z - other.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < minSep) {
        const nx = dx / dist;
        const nz = dz / dist;
        const push = (minSep - dist) * 0.6;
        v.position.x += nx * push;
        v.position.z += nz * push;
        if (Math.abs(v.speed) > 4.0) {
          v.damageRatio = Math.min(1, v.damageRatio + 0.16);
          other.damageRatio = Math.min(1, other.damageRatio + 0.12);
          v.instance.setDamageState(v.damageRatio);
          other.instance.setDamageState(other.damageRatio);
        }
        v.speed *= -0.25;
      }
    }

    const wheelCircum = Math.max(0.2, v.instance.spec.dimensions.wheelRadius);
    v.wheelRotation += (v.speed * dt) / wheelCircum;

    v.instance.root.position.copy(v.position);
    v.instance.root.rotation.y = v.rotationY;

    const w = v.instance.wheels;
    if (w.frontLeftSteer) w.frontLeftSteer.rotation.y = -v.steerAngle;
    if (w.frontRightSteer) w.frontRightSteer.rotation.y = -v.steerAngle;
    if (w.flSpin) w.flSpin.rotation.x = v.wheelRotation;
    if (w.frSpin) w.frSpin.rotation.x = v.wheelRotation;
    if (w.rlSpin) w.rlSpin.rotation.x = v.wheelRotation;
    if (w.rrSpin) w.rrSpin.rotation.x = v.wheelRotation;
  }

  public getDriverSeatWorldPosition(outPos: THREE.Vector3): void {
    const v = this.activeVehicle;
    if (!v) return;
    outPos
      .copy(v.instance.driverSeatLocalPos)
      .applyAxisAngle(THREE.Object3D.DEFAULT_UP, v.rotationY)
      .add(v.position);
  }

  public computeCameraPose(outPos: THREE.Vector3, outLookAt: THREE.Vector3): number {
    const v = this.activeVehicle;
    if (!v) return 48;

    const { length, height } = v.instance.spec.dimensions;
    const camOffset = v.instance.spec.cameraOffset;
    _fwd.set(Math.sin(v.rotationY), 0, Math.cos(v.rotationY));
    _right.set(Math.cos(v.rotationY), 0, -Math.sin(v.rotationY));
    const speedRatio = Math.min(1, Math.abs(v.speed) / v.instance.spec.stats.maxSpeedUnits);

    if (this.cameraMode === 'chase') {
      const dist = Math.abs(camOffset?.[2] ?? -(length * 1.15 + 2.6)) + speedRatio * 0.9;
      const camH = camOffset?.[1] ?? height + 1.15;
      outPos
        .copy(v.position)
        .addScaledVector(_fwd, -dist)
        .add(new THREE.Vector3(0, camH, 0));
      outLookAt.copy(v.position).addScaledVector(_fwd, 3.2).add(new THREE.Vector3(0, 0.9, 0));
      return 50 + speedRatio * 10;
    }

    if (this.cameraMode === 'rear') {
      outPos
        .copy(v.position)
        .addScaledVector(_fwd, length * 1.05 + 2.4)
        .add(new THREE.Vector3(0, height + 0.9, 0));
      outLookAt.copy(v.position).add(new THREE.Vector3(0, 0.85, 0));
      return 50;
    }

    if (this.cameraMode === 'cinematic') {
      outPos
        .copy(v.position)
        .addScaledVector(_right, 4.2)
        .addScaledVector(_fwd, -2.2)
        .add(new THREE.Vector3(0, 1.55, 0));
      outLookAt.copy(v.position).add(new THREE.Vector3(0, 0.75, 0));
      return 44;
    }

    this.getDriverSeatWorldPosition(outPos);
    outPos.y += 0.62;
    outLookAt.copy(outPos).addScaledVector(_fwd, 12.0).add(new THREE.Vector3(0, -0.25, 0));
    return 62;
  }

  public getHUDState(playerPos?: THREE.Vector3): VehicleHUDState {
    const active = this.activeVehicle;
    const nearby = !active && playerPos ? this.findNearestDrivable(playerPos, 3.2) : null;

    if (!active) {
      return {
        inVehicle: false,
        activeVehicleUid: null,
        vehicleName: null,
        brand: null,
        speedMph: 0,
        gear: 'P',
        headlightsOn: false,
        cameraMode: this.cameraMode,
        damagePercent: 0,
        parkedBay: null,
        nearbyVehicleName: nearby ? `${nearby.instance.spec.name}` : null,
        nearbyVehicleUid: nearby ? nearby.uid : null,
      };
    }

    const ratio = Math.abs(active.speed) / active.instance.spec.stats.maxSpeedUnits;
    const speedMph = Math.round(ratio * active.instance.spec.stats.topSpeedMph * 0.62);
    const gear =
      active.speed < -0.2
        ? 'R'
        : Math.abs(active.speed) < 0.2
          ? 'P'
          : `${Math.min(7, 1 + Math.floor(ratio * 6))}`;

    return {
      inVehicle: true,
      activeVehicleUid: active.uid,
      vehicleName: active.instance.spec.name,
      brand: active.instance.spec.brand,
      speedMph,
      gear,
      headlightsOn: active.headlightsOn,
      cameraMode: this.cameraMode,
      damagePercent: Math.round(active.damageRatio * 100),
      parkedBay: active.parkedBayLabel,
      nearbyVehicleName: null,
      nearbyVehicleUid: null,
    };
  }

  private startEngineSynth(): void {
    try {
      const listener = this.assetManager.audio.listener;
      const ctx = listener.context;
      if (ctx.state === 'suspended') void ctx.resume();
      this.stopEngineSynth();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      gain.gain.value = 0.022;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 210;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(listener.getInput());
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;
    } catch {
      // Optional audio synth safely ignored if blocked
    }
  }

  private stopEngineSynth(): void {
    try {
      this.engineOsc?.stop();
      this.engineOsc?.disconnect();
      this.engineGain?.disconnect();
    } catch {
      // Ignore cleanup warnings
    }
    this.engineOsc = null;
    this.engineGain = null;
  }

  public dispose(): void {
    this.clearAllVehicles();
    this.factory.dispose();
  }
}
