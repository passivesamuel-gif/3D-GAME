import { THREE } from '../engine';
import { AssetManager } from '../assetSystem/AssetManager';
import { ForwardAxis, VehicleSpec } from './vehicleCatalog';

export interface BuiltVehicleInstance {
  id: string;
  spec: VehicleSpec;
  paintIndex: number;
  root: THREE.Group;
  bodyPivot: THREE.Group; // Suspended sprung chassis for acceleration/brake pitch & body roll
  leftDoorObj: THREE.Object3D | null;
  rightDoorObj: THREE.Object3D | null;
  steeringWheelObj: THREE.Object3D | null;
  wheels: {
    frontLeftSteer: THREE.Object3D | null;
    frontRightSteer: THREE.Object3D | null;
    flSpin: THREE.Object3D | null;
    frSpin: THREE.Object3D | null;
    rlSpin: THREE.Object3D | null;
    rrSpin: THREE.Object3D | null;
  };
  headlightSpots: THREE.SpotLight[];
  driverSeatLocalPos: THREE.Vector3;
  passengerSeatLocalPos: THREE.Vector3;
  exitLocalPos: THREE.Vector3;
  setDoorOpen: (side: 'left' | 'right', openRatio: number) => void;
  setHeadlights: (on: boolean) => void;
  setBrakeLights: (braking: boolean) => void;
  setPaintIndex: (index: number) => void;
  setDamageState: (ratio: number) => void;
  setSteeringWheelAngle: (steerRad: number) => void;
  dispose: () => void;
}

function forwardAxisToYaw(axis: ForwardAxis): number {
  switch (axis) {
    case '+Z':
      return 0;
    case '-Z':
      return Math.PI;
    case '+X':
      return -Math.PI * 0.5;
    case '-X':
      return Math.PI * 0.5;
  }
}

function findRigNode(root: THREE.Object3D, name: string): THREE.Object3D | null {
  if (!name || !name.trim()) return null;
  return root.getObjectByName(name.trim()) ?? null;
}

/**
 * Local-Model-Only Vehicle Factory.
 * Zero built-in or procedurally generated cars exist here.
 * Vehicles are only instantiated if a real locally stored .glb / .gltf / .fbx file
 * exists at the spec's configured path inside ./assets/vehicles/...
 */
export class VehicleFactory {
  private readonly assetManager: AssetManager;

  constructor(assetManager: AssetManager, _isSoftwareGl = false) {
    this.assetManager = assetManager;
  }

  public async buildVehicle(
    spec: VehicleSpec,
    instanceId: string,
    paintIndex = 0,
  ): Promise<BuiltVehicleInstance | null> {
    const yawOffset = forwardAxisToYaw(spec.forwardAxis);
    let modelRoot: THREE.Object3D | null = null;

    if (spec.modelPath && spec.modelPath.trim().length > 0) {
      modelRoot = await this.assetManager.models.loadVehicleModelByPath(
        spec.id,
        spec.name,
        spec.modelPath,
        spec.scale || 1,
        yawOffset,
      );
    } else {
      modelRoot = await this.assetManager.models.loadVehicleModel(spec.id);
    }

    // Strict rule: return null cleanly when no local 3D vehicle file exists on disk.
    if (!modelRoot) {
      return null;
    }

    const root = new THREE.Group();
    root.name = `Vehicle_${spec.id}_${instanceId}`;

    const bodyPivot = new THREE.Group();
    bodyPivot.name = 'VehicleBodyPivot';
    modelRoot.position.y += spec.groundOffset ?? 0;
    bodyPivot.add(modelRoot);
    root.add(bodyPivot);

    // Optional named rig bindings from the loaded GLB/FBX hierarchy
    const flRaw = findRigNode(modelRoot, spec.rigRefs.frontLeftWheel);
    const frRaw = findRigNode(modelRoot, spec.rigRefs.frontRightWheel);
    const rlRaw = findRigNode(modelRoot, spec.rigRefs.rearLeftWheel);
    const rrRaw = findRigNode(modelRoot, spec.rigRefs.rearRightWheel);
    const steeringWheelObj = findRigNode(modelRoot, spec.rigRefs.steeringWheel);
    const leftDoorObj = findRigNode(modelRoot, spec.rigRefs.leftDoor);
    const rightDoorObj = findRigNode(modelRoot, spec.rigRefs.rightDoor);

    const wrapSteerPivot = (wheelObj: THREE.Object3D | null): THREE.Object3D | null => {
      if (!wheelObj || !wheelObj.parent) return null;
      const steerPivot = new THREE.Group();
      steerPivot.name = `${wheelObj.name}_SteerPivot`;
      steerPivot.position.copy(wheelObj.position);
      wheelObj.parent.add(steerPivot);
      wheelObj.position.set(0, 0, 0);
      steerPivot.add(wheelObj);
      return steerPivot;
    };

    const frontLeftSteer = wrapSteerPivot(flRaw);
    const frontRightSteer = wrapSteerPivot(frRaw);

    const leftDoorBaseYaw = leftDoorObj ? leftDoorObj.rotation.y : 0;
    const rightDoorBaseYaw = rightDoorObj ? rightDoorObj.rotation.y : 0;
    const steerBaseZ = steeringWheelObj ? steeringWheelObj.rotation.z : 0;

    // Optional functional headlight SpotLights anchored to vehicle dimensions
    const { length: L, groundClearance: gc } = spec.dimensions;
    const headlightSpots: THREE.SpotLight[] = [];
    for (const sx of [-0.6, 0.6]) {
      const spot = new THREE.SpotLight(0xf0f9ff, 38, 30, Math.PI / 5, 0.48, 1.3);
      spot.position.set(sx, Math.max(0.45, gc + 0.35), L * 0.48);
      spot.target.position.set(sx * 1.1, 0.15, L * 0.48 + 12.0);
      bodyPivot.add(spot.target);
      bodyPivot.add(spot);
      headlightSpots.push(spot);
    }

    const driverSeatLocalPos = new THREE.Vector3(...spec.seats.driver);
    const passengerSeatLocalPos = new THREE.Vector3(...spec.seats.passenger);
    const exitLocalPos = new THREE.Vector3(...spec.seats.exitOffset);

    const instance: BuiltVehicleInstance = {
      id: instanceId,
      spec,
      paintIndex,
      root,
      bodyPivot,
      leftDoorObj,
      rightDoorObj,
      steeringWheelObj,
      wheels: {
        frontLeftSteer,
        frontRightSteer,
        flSpin: flRaw,
        frSpin: frRaw,
        rlSpin: rlRaw,
        rrSpin: rrRaw,
      },
      headlightSpots,
      driverSeatLocalPos,
      passengerSeatLocalPos,
      exitLocalPos,
      setDoorOpen: (side, openRatio) => {
        const clamped = THREE.MathUtils.clamp(openRatio, 0, 1);
        if (side === 'left' && leftDoorObj) {
          leftDoorObj.rotation.y = leftDoorBaseYaw - clamped * 1.05;
        } else if (side === 'right' && rightDoorObj) {
          rightDoorObj.rotation.y = rightDoorBaseYaw + clamped * 1.05;
        }
      },
      setHeadlights: (on) => {
        for (const s of headlightSpots) {
          s.intensity = on ? 38 : 0;
        }
      },
      setBrakeLights: () => {
        // Real vehicle models keep their baked materials untouched unless explicitly emissive-rigged
      },
      setPaintIndex: (idx) => {
        instance.paintIndex = idx;
      },
      setDamageState: () => {
        // Damage tracked numerically in ManagedVehicle for HUD & repair mechanics
      },
      setSteeringWheelAngle: (steerRad) => {
        if (steeringWheelObj) {
          steeringWheelObj.rotation.z = steerBaseZ - steerRad * 2.2;
        }
      },
      dispose: () => {
        modelRoot?.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              m?.dispose();
            }
          }
        });
      },
    };

    return instance;
  }

  public dispose(): void {
    // No procedural shared geometries or materials to clean up
  }
}
