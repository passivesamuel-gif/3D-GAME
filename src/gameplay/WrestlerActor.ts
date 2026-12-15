import { THREE } from '../engine';
import { ARENA_CONSTANTS } from '../arena/arenaConfig';
import { WeaponEntity } from '../arena/buildWeapons';
import { AssetManager } from '../assetSystem/AssetManager';
import { WrestlerProfile } from '../entrances/wrestlerProfiles';

export type ActorAction =
  | 'none'
  | 'entrance_walk'
  | 'taunt'
  | 'punch'
  | 'kick'
  | 'weapon_swing'
  | 'grapple'
  | 'irish_whip'
  | 'heavy_slam'
  | 'finisher'
  | 'pin_attempt'
  | 'pinned'
  | 'kickout'
  | 'knockdown'
  | 'getup'
  | 'victory'
  | 'sit'
  | 'lean'
  | 'carry'
  | 'phone_call'
  | 'read'
  | 'door_knock'
  | 'training_workout'
  | 'drive';

/**
 * Evaluates exact walkable floor height across Ring Canvas, Entrance Stage,
 * Entrance Ramp, Gorilla Connector Ramp, Ringside Floor, and Backstage Floor.
 */
export function getArenaGroundHeightAt(x: number, z: number, insideRing: boolean): number {
  if (insideRing && Math.abs(x) <= 3.35 && Math.abs(z) <= 3.35) {
    return ARENA_CONSTANTS.CANVAS_Y; // 1.09
  }

  // Stage Deck (Z: -30.5 to -21.6, X: -16 to +16)
  if (Math.abs(x) <= 16.0 && z <= -21.6 && z >= -30.5) {
    return ARENA_CONSTANTS.STAGE_DECK_Y; // 0.90
  }

  // Main Entrance Ramp Slope (Z: -21.6 down to -9.6, X: -2.25 to +2.25)
  if (Math.abs(x) <= 2.25 && z > -21.6 && z < -9.6) {
    const t = (z - -21.6) / (-9.6 - -21.6); // 0 at stage, 1 at floor
    return THREE.MathUtils.lerp(ARENA_CONSTANTS.STAGE_DECK_Y, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, t);
  }

  // Gorilla-to-Stage Sloped Connector (Z: -34.5 up to -29.6, X: -2.3 to +2.3)
  if (Math.abs(x) <= 2.3 && z <= -29.6 && z >= -34.5) {
    const t = (z - -34.5) / (-29.6 - -34.5); // 0 at Gorilla floor, 1 at stage portal
    return THREE.MathUtils.lerp(0.01, ARENA_CONSTANTS.STAGE_DECK_Y, t);
  }

  // Backstage rooms & corridors
  if (z < -30.5) {
    return 0.01;
  }

  // West Ring Steps shortcut
  if (x >= -4.35 && x <= -3.3 && z >= 1.7 && z <= 3.3) {
    return 0.42;
  }

  return ARENA_CONSTANTS.RINGSIDE_FLOOR_Y; // 0.02
}

interface ProceduralRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  handMount: THREE.Group;
  carryMount: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  materials: THREE.Material[];
  geometries: THREE.BufferGeometry[];
}

function buildAthleticRig(profile: WrestlerProfile): ProceduralRig {
  const root = new THREE.Group();
  root.name = `Fighter_${profile.id}`;

  const isHeavy = profile.stats.grapplePower >= 93;
  const isAuthority = profile.alignment === 'authority';
  const isOfficial = profile.alignment === 'official';
  const bulk = isHeavy ? 1.12 : profile.id === 'rhea_vance' ? 0.9 : 1.0;

  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.colors.skinHex,
    roughness: 0.56,
    metalness: 0.04,
  });
  const trunksMat = new THREE.MeshStandardMaterial({
    color: isAuthority ? 0x1e293b : isOfficial ? 0x0f172a : profile.colors.trunksHex,
    roughness: 0.5,
    metalness: 0.14,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: profile.colors.accentGearHex,
    roughness: 0.35,
    metalness: 0.35,
    emissive: new THREE.Color(profile.colors.accentGearHex),
    emissiveIntensity: 0.14,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: profile.colors.bootsHex,
    roughness: 0.48,
    metalness: 0.18,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.colors.hairHex,
    roughness: 0.72,
    metalness: 0.06,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: isAuthority ? 0x263241 : 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.08,
  });

  const materials: THREE.Material[] = [skinMat, trunksMat, accentMat, bootMat, hairMat, shirtMat];
  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Pelvis / Hips (Y = 0.94)
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.155 * bulk, 0.16 * bulk, 0.19, 10)),
    trunksMat,
  );
  pelvisMesh.scale.set(1.12, 1, 0.78);
  hips.add(pelvisMesh);

  const beltMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.162 * bulk, 0.162 * bulk, 0.045, 10)),
    accentMat,
  );
  beltMesh.scale.set(1.12, 1, 0.79);
  beltMesh.position.y = 0.085;
  hips.add(beltMesh);

  // Torso (Chest & Abs)
  const torso = new THREE.Group();
  torso.position.y = 0.11;
  hips.add(torso);

  const torsoMat = isAuthority || isOfficial ? shirtMat : skinMat;
  const absMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.165 * bulk, 0.142 * bulk, 0.22, 10)),
    torsoMat,
  );
  absMesh.scale.set(1.15, 1, 0.75);
  absMesh.position.y = 0.11;
  torso.add(absMesh);

  const chestMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.215 * bulk, 0.168 * bulk, 0.28, 10)),
    torsoMat,
  );
  chestMesh.scale.set(1.18, 1, 0.76);
  chestMesh.position.y = 0.33;
  torso.add(chestMesh);

  if (isOfficial) {
    // Referee vertical black stripes
    for (let sx = -0.14; sx <= 0.14; sx += 0.07) {
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.024, 0.44, 0.26)), trunksMat);
      stripe.position.set(sx, 0.24, 0);
      torso.add(stripe);
    }
  } else if (isAuthority) {
    // Executive tie
    const tie = new THREE.Mesh(track(new THREE.BoxGeometry(0.045, 0.3, 0.03)), accentMat);
    tie.position.set(0, 0.27, 0.15);
    torso.add(tie);
  }

  // Head & Hair
  const head = new THREE.Group();
  head.position.y = 0.51;
  torso.add(head);

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.058, 0.068, 0.1, 8)), skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.118, 12, 10)), skinMat);
  skull.scale.set(0.92, 1.08, 0.98);
  skull.position.y = 0.145;
  head.add(skull);

  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.123, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat,
  );
  hair.scale.set(0.94, 1.06, 1.0);
  hair.position.set(0, 0.155, -0.01);
  head.add(hair);

  // Arms Builder
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.255 * bulk, 0.44, 0);
    torso.add(shoulder);

    const delt = new THREE.Mesh(track(new THREE.SphereGeometry(0.072 * bulk, 8, 7)), torsoMat);
    shoulder.add(delt);

    const upperArm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.056 * bulk, 0.048 * bulk, 0.26, 8)),
      torsoMat,
    );
    upperArm.position.y = -0.14;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.046 * bulk, 0.036 * bulk, 0.24, 8)),
      isAuthority ? shirtMat : skinMat,
    );
    forearm.position.y = -0.12;
    elbow.add(forearm);

    const wristTape = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.04, 0.038, 0.06, 8)),
      isAuthority || isOfficial ? skinMat : accentMat,
    );
    wristTape.position.y = -0.21;
    elbow.add(wristTape);

    const fist = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 7, 6)), skinMat);
    fist.position.y = -0.26;
    elbow.add(fist);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const handMount = new THREE.Group();
  handMount.position.set(0, -0.25, 0.04);
  handMount.rotation.set(Math.PI / 2, 0, 0);
  rightArm.elbow.add(handMount);

  const carryMount = new THREE.Group();
  carryMount.position.set(0, 0.14, 0.36);
  torso.add(carryMount);

  // Legs Builder
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105 * bulk, -0.06, 0);
    hips.add(hip);

    const thighMat = isAuthority || isOfficial ? trunksMat : skinMat;
    const thigh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.076 * bulk, 0.062 * bulk, 0.39, 8)),
      thighMat,
    );
    thigh.position.y = -0.2;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);

    if (!isAuthority && !isOfficial) {
      const kneePad = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.068 * bulk, 0.064 * bulk, 0.11, 8)),
        accentMat,
      );
      kneePad.position.y = -0.01;
      knee.add(kneePad);
    }

    const shin = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.058 * bulk, 0.046 * bulk, 0.36, 8)),
      bootMat,
    );
    shin.position.y = -0.2;
    knee.add(shin);

    const boot = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.11, 0.08, 0.22)),
      bootMat,
    );
    boot.position.set(0, -0.42, 0.045);
    knee.add(boot);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    root,
    hips,
    torso,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    handMount,
    carryMount,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    materials,
    geometries,
  };
}

export class WrestlerActor {
  public readonly id: string;
  public readonly profile: WrestlerProfile;
  public readonly group: THREE.Group;
  public readonly position = new THREE.Vector3();
  public readonly velocity = new THREE.Vector3();
  public rotationY = 0;

  // Combat & gameplay state
  public hp = 100;
  public maxHp = 100;
  public stamina = 100;
  public maxStamina = 100;
  public momentum = 0; // 0..100 (100 unlocks finisher)
  public insideRing = true;
  public isGrounded = false;
  public stunTimer = 0;
  public invulnTimer = 0;
  public isRunning = false;
  public isMoving = false;
  public pinCountState = 0;
  public heldWeapon: WeaponEntity | null = null;
  public carriedPropMesh: THREE.Object3D | null = null;
  public isSeated = false;

  public activeAction: ActorAction = 'none';
  public actionTimer = 0;
  public actionDuration = 0;

  private readonly rig: ProceduralRig;
  private localCharacterInstanceId: string | null = null;
  private localModelGroup: THREE.Object3D | null = null;
  private shadowMesh: THREE.Mesh;
  private animClock = 0;
  private currentAssetAnimKey = '';
  private readonly assetManager: AssetManager;
  private disposed = false;

  constructor(
    profile: WrestlerProfile,
    instanceId: string,
    assetManager: AssetManager,
    shadowTexture: THREE.Texture,
  ) {
    this.id = instanceId;
    this.profile = profile;
    this.assetManager = assetManager;

    this.group = new THREE.Group();
    this.group.name = `Actor_${instanceId}`;

    // Build responsive articulated athletic rig immediately
    this.rig = buildAthleticRig(profile);
    this.group.add(this.rig.root);

    // Grounded contact shadow disc
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.015;
    this.group.add(this.shadowMesh);

    // Attempt loading user's real local FBX/GLB model asynchronously if present in ./assets/characters/
    void this.tryAttachLocalModel();
  }

  private async tryAttachLocalModel(): Promise<void> {
    const instance = await this.assetManager.spawnCharacter(this.profile.id, this.id);
    if (!instance || this.disposed) return;

    this.localCharacterInstanceId = instance.id;
    this.localModelGroup = instance.root;
    this.rig.root.visible = false;
    this.group.add(instance.root);
    this.assetManager.playAnimation(instance.id, 'idle', { force: true });
    this.currentAssetAnimKey = 'idle';
  }

  public setAction(action: ActorAction, duration: number): void {
    this.activeAction = action;
    this.actionDuration = duration;
    this.actionTimer = 0;

    if (this.localCharacterInstanceId) {
      const mapKey: Record<ActorAction, string> = {
        none: 'idle',
        entrance_walk: 'entrance_walk',
        taunt: 'taunt',
        punch: 'punch',
        kick: 'kick',
        weapon_swing: 'punch',
        grapple: 'heavy_slam',
        irish_whip: 'punch',
        heavy_slam: 'heavy_slam',
        finisher: 'heavy_slam',
        pin_attempt: 'pin_attempt',
        pinned: 'kickout',
        kickout: 'kickout',
        knockdown: 'kickout',
        getup: 'idle',
        victory: 'victory',
        sit: 'sit_idle',
        lean: 'idle',
        carry: 'idle',
        phone_call: 'phone_call',
        read: 'idle',
        door_knock: 'door_open',
        training_workout: 'training_workout',
        drive: 'drive_idle',
      };
      const key = mapKey[action] ?? 'idle';
      this.assetManager.playAnimation(this.localCharacterInstanceId, key, { force: true });
      this.currentAssetAnimKey = key;
    }
  }

  public attachCarriedProp(mesh: THREE.Object3D): void {
    this.carriedPropMesh = mesh;
    if (this.localModelGroup) {
      this.localModelGroup.add(mesh);
      mesh.position.set(0, 1.05, 0.36);
      mesh.rotation.set(0, 0, 0);
    } else {
      this.rig.carryMount.add(mesh);
      mesh.position.set(0, 0, 0);
      mesh.rotation.set(0, 0, 0);
    }
  }

  public detachCarriedProp(): THREE.Object3D | null {
    const obj = this.carriedPropMesh;
    this.carriedPropMesh = null;
    if (obj && obj.parent) {
      obj.parent.remove(obj);
    }
    return obj;
  }

  public attachWeapon(weapon: WeaponEntity): void {
    this.heldWeapon = weapon;
    const isBulkyProp = weapon.isTable || weapon.isLadder;
    if (this.localModelGroup) {
      // Attach near right hand or carry chest position on custom local models
      this.localModelGroup.add(weapon.mesh);
      if (isBulkyProp) {
        weapon.mesh.scale.setScalar(0.52);
        weapon.mesh.position.set(0, 0.88, 0.44);
        weapon.mesh.rotation.set(0, 0, 0);
      } else {
        weapon.mesh.scale.setScalar(1);
        weapon.mesh.position.set(0.28, 0.98, 0.35);
        weapon.mesh.rotation.set(Math.PI / 2, 0, 0);
      }
    } else if (isBulkyProp) {
      this.rig.carryMount.add(weapon.mesh);
      weapon.mesh.scale.setScalar(0.52);
      weapon.mesh.position.set(0, -0.18, 0.14);
      weapon.mesh.rotation.set(0, Math.PI / 2, 0);
    } else {
      this.rig.handMount.add(weapon.mesh);
      weapon.mesh.scale.setScalar(1);
      weapon.mesh.position.set(0, 0, 0);
      weapon.mesh.rotation.set(0, 0, 0);
    }
  }

  public detachWeapon(): WeaponEntity | null {
    const w = this.heldWeapon;
    this.heldWeapon = null;
    return w;
  }

  public resetStats(maxHpBonus = 0): void {
    this.maxHp = 100 + maxHpBonus;
    this.hp = this.maxHp;
    this.maxStamina = 100;
    this.stamina = 100;
    this.momentum = 0;
    this.isGrounded = false;
    this.stunTimer = 0;
    this.invulnTimer = 0;
    this.activeAction = 'none';
    this.actionTimer = 0;
    this.actionDuration = 0;
    this.velocity.set(0, 0, 0);
  }

  public update(dt: number): void {
    this.animClock += dt;
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    // Passive stamina regeneration when not striking or sprinting
    if (!this.isRunning && this.activeAction === 'none' && !this.isGrounded) {
      this.stamina = Math.min(this.maxStamina, this.stamina + 16 * dt);
    }

    if (this.activeAction !== 'none') {
      this.actionTimer += dt;
      if (
        this.actionDuration > 0 &&
        this.actionTimer >= this.actionDuration &&
        this.activeAction !== 'knockdown' &&
        this.activeAction !== 'pinned' &&
        this.activeAction !== 'victory' &&
        this.activeAction !== 'entrance_walk' &&
        this.activeAction !== 'sit' &&
        this.activeAction !== 'lean' &&
        this.activeAction !== 'drive'
      ) {
        this.activeAction = 'none';
        this.actionTimer = 0;
      }
    }

    // Sync group world transform
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotationY;

    // Drive real local FBX/GLB locomotion clips if present
    if (this.localCharacterInstanceId && this.activeAction === 'none') {
      const targetClip = this.isMoving ? (this.isRunning ? 'run' : 'walk') : 'idle';
      if (this.currentAssetAnimKey !== targetClip) {
        this.assetManager.playAnimation(this.localCharacterInstanceId, targetClip);
        this.currentAssetAnimKey = targetClip;
      }
    }

    if (!this.rig.root.visible) return;
    this.updateProceduralPose();
  }

  private updateProceduralPose(): void {
    const r = this.rig;
    const t = this.animClock;
    const actionP = this.actionDuration > 0 ? Math.min(1, this.actionTimer / this.actionDuration) : 0;

    // Reset baseline pose
    r.hips.position.set(0, 0.94, 0);
    r.hips.rotation.set(0, 0, 0);
    r.torso.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);
    r.leftShoulder.rotation.set(0.08, 0, 0.14);
    r.leftElbow.rotation.set(-0.35, 0, 0);
    r.rightShoulder.rotation.set(0.08, 0, -0.14);
    r.rightElbow.rotation.set(-0.35, 0, 0);
    r.leftHip.rotation.set(0, 0, 0);
    r.leftKnee.rotation.set(0, 0, 0);
    r.rightHip.rotation.set(0, 0, 0);
    r.rightKnee.rotation.set(0, 0, 0);

    if (this.activeAction === 'knockdown' || this.activeAction === 'pinned') {
      r.hips.position.set(0, 0.22, 0);
      r.hips.rotation.set(-Math.PI / 2, 0, 0);
      r.torso.rotation.x = 0.08 * Math.sin(t * 6);
      r.leftShoulder.rotation.set(0, 0, 0.9);
      r.rightShoulder.rotation.set(0, 0, -0.9);
      return;
    }

    if (this.activeAction === 'pin_attempt') {
      r.hips.position.set(0, 0.44, 0.15);
      r.hips.rotation.x = 0.85;
      r.torso.rotation.x = 0.45;
      r.leftShoulder.rotation.set(-1.1, 0, 0.25);
      r.rightShoulder.rotation.set(-1.1, 0, -0.25);
      r.leftHip.rotation.x = -0.9;
      r.leftKnee.rotation.x = 1.4;
      r.rightHip.rotation.x = -0.5;
      r.rightKnee.rotation.x = 1.1;
      return;
    }

    if (this.activeAction === 'kickout') {
      const burst = Math.sin(actionP * Math.PI);
      r.hips.position.set(0, 0.35 + burst * 0.42, 0);
      r.hips.rotation.x = -Math.PI / 2 * (1 - burst);
      r.leftShoulder.rotation.set(-1.2, 0, 1.1);
      r.rightShoulder.rotation.set(-1.2, 0, -1.1);
      return;
    }

    if (this.activeAction === 'punch' || this.activeAction === 'weapon_swing') {
      const swing = Math.sin(actionP * Math.PI);
      r.torso.rotation.y = -0.45 * swing;
      r.rightShoulder.rotation.set(-1.55 * swing, 0.2 * swing, -0.25);
      r.rightElbow.rotation.set(-0.2 + 0.15 * swing, 0, 0);
      r.leftShoulder.rotation.set(-0.6, 0, 0.35);
      r.leftElbow.rotation.set(-1.1, 0, 0);
      return;
    }

    if (this.activeAction === 'kick') {
      const snap = Math.sin(actionP * Math.PI);
      r.torso.rotation.x = -0.28 * snap;
      r.rightHip.rotation.x = -1.65 * snap;
      r.rightKnee.rotation.x = 0.2 * (1 - snap);
      r.leftShoulder.rotation.set(-0.4, 0, 0.5);
      r.rightShoulder.rotation.set(-0.4, 0, -0.5);
      return;
    }

    if (this.activeAction === 'grapple' || this.activeAction === 'irish_whip') {
      const grab = Math.sin(actionP * Math.PI);
      r.torso.rotation.x = 0.22 * grab;
      r.leftShoulder.rotation.set(-1.35 * grab, -0.35, 0.2);
      r.rightShoulder.rotation.set(-1.35 * grab, 0.35, -0.2);
      r.leftElbow.rotation.set(-0.65, 0, 0);
      r.rightElbow.rotation.set(-0.65, 0, 0);
      return;
    }

    if (this.activeAction === 'heavy_slam' || this.activeAction === 'finisher') {
      const lift = Math.sin(actionP * Math.PI);
      r.hips.position.y = 0.94 + lift * 0.26;
      r.torso.rotation.x = -0.35 * Math.cos(actionP * Math.PI);
      r.leftShoulder.rotation.set(-2.3 * lift, 0, 0.25);
      r.rightShoulder.rotation.set(-2.3 * lift, 0, -0.25);
      return;
    }

    if (this.activeAction === 'taunt' || this.activeAction === 'victory') {
      const raise = this.activeAction === 'victory' ? 1 : Math.sin(actionP * Math.PI);
      r.torso.rotation.x = -0.14 * raise;
      r.head.rotation.x = -0.15 * raise;
      r.leftShoulder.rotation.set(-0.3, 0, 2.35 * raise + Math.sin(t * 4) * 0.08);
      r.rightShoulder.rotation.set(-0.3, 0, -2.35 * raise - Math.sin(t * 4) * 0.08);
      return;
    }

    if (this.activeAction === 'sit' || this.activeAction === 'drive') {
      const isDrive = this.activeAction === 'drive';
      r.hips.position.set(0, isDrive ? 0.48 : 0.56, 0);
      r.torso.rotation.x = isDrive ? 0.12 : -0.04;
      r.leftHip.rotation.x = -1.38;
      r.leftKnee.rotation.x = 1.38;
      r.rightHip.rotation.x = -1.38;
      r.rightKnee.rotation.x = 1.38;
      if (isDrive) {
        r.leftShoulder.rotation.set(-1.05, 0.2, 0.12);
        r.leftElbow.rotation.set(-0.6, 0, 0);
        r.rightShoulder.rotation.set(-1.05, -0.2, -0.12);
        r.rightElbow.rotation.set(-0.6, 0, 0);
      } else {
        r.leftShoulder.rotation.set(-0.35, 0, 0.15);
        r.leftElbow.rotation.set(-0.8, 0, 0);
        r.rightShoulder.rotation.set(-0.35, 0, -0.15);
        r.rightElbow.rotation.set(-0.8, 0, 0);
      }
      return;
    }

    if (this.activeAction === 'lean') {
      r.torso.rotation.z = 0.08;
      r.leftShoulder.rotation.set(-0.4, 0.2, 0.25);
      r.leftElbow.rotation.set(-1.2, 0, 0);
      r.rightShoulder.rotation.set(-0.4, -0.2, -0.25);
      r.rightElbow.rotation.set(-1.2, 0, 0);
      r.leftHip.rotation.x = -0.1;
      r.rightHip.rotation.x = 0.14;
      r.rightKnee.rotation.x = 0.25;
      return;
    }

    if (this.activeAction === 'phone_call') {
      r.rightShoulder.rotation.set(-1.45, -0.15, -0.2);
      r.rightElbow.rotation.set(-1.65, 0, 0);
      r.head.rotation.z = -0.12;
      return;
    }

    if (this.activeAction === 'read') {
      r.head.rotation.x = 0.35;
      r.leftShoulder.rotation.set(-0.78, 0.22, 0.18);
      r.leftElbow.rotation.set(-1.05, 0, 0);
      r.rightShoulder.rotation.set(-0.78, -0.22, -0.18);
      r.rightElbow.rotation.set(-1.05, 0, 0);
      return;
    }

    if (this.activeAction === 'door_knock') {
      const knock = Math.sin(t * 16) * 0.35;
      r.rightShoulder.rotation.set(-1.25 + knock, 0, -0.12);
      r.rightElbow.rotation.set(-1.15 - knock * 0.6, 0, 0);
      return;
    }

    if (this.activeAction === 'training_workout') {
      const rep = Math.sin(t * 5.2);
      r.torso.rotation.x = 0.12;
      r.leftShoulder.rotation.set(-0.9 - rep * 0.45, 0.25, 0.25);
      r.leftElbow.rotation.set(-0.95 - rep * 0.55, 0, 0);
      r.rightShoulder.rotation.set(-0.9 + rep * 0.45, -0.25, -0.25);
      r.rightElbow.rotation.set(-0.95 + rep * 0.55, 0, 0);
      return;
    }

    // Locomotion or Fighting Stance Idle
    if (this.isMoving || this.activeAction === 'entrance_walk') {
      const freq = this.isRunning ? 10.5 : 6.2;
      const amp = this.isRunning ? 0.85 : 0.48;
      const stride = Math.sin(t * freq);
      r.hips.position.y = 0.94 + Math.abs(Math.cos(t * freq)) * (this.isRunning ? 0.06 : 0.03);
      r.torso.rotation.x = this.isRunning ? 0.22 : 0.07;
      r.torso.rotation.y = stride * 0.14;
      r.leftHip.rotation.x = stride * amp;
      r.rightHip.rotation.x = -stride * amp;
      r.leftKnee.rotation.x = Math.max(0, -stride * 0.75);
      r.rightKnee.rotation.x = Math.max(0, stride * 0.75);
      if (this.carriedPropMesh) {
        r.leftShoulder.rotation.set(-0.75, 0.25, 0.18);
        r.leftElbow.rotation.set(-1.0, 0, 0);
        r.rightShoulder.rotation.set(-0.75, -0.25, -0.18);
        r.rightElbow.rotation.set(-1.0, 0, 0);
      } else {
        r.leftShoulder.rotation.x = -stride * amp * 0.75;
        r.rightShoulder.rotation.x = stride * amp * 0.75;
      }
    } else if (this.carriedPropMesh || this.activeAction === 'carry') {
      const bob = Math.sin(t * 2.4) * 0.015;
      r.hips.position.y = 0.93 + bob;
      r.leftShoulder.rotation.set(-0.78, 0.26, 0.16);
      r.leftElbow.rotation.set(-1.05, 0, 0);
      r.rightShoulder.rotation.set(-0.78, -0.26, -0.16);
      r.rightElbow.rotation.set(-1.05, 0, 0);
    } else {
      // Athletic combat idle breathing & guard
      const bob = Math.sin(t * 2.8) * 0.02;
      r.hips.position.y = 0.92 + bob;
      r.torso.rotation.y = 0.18;
      r.leftHip.rotation.x = -0.14;
      r.leftKnee.rotation.x = 0.24;
      r.rightHip.rotation.x = 0.16;
      r.rightKnee.rotation.x = 0.22;
      r.leftShoulder.rotation.set(-0.55 + bob, 0.2, 0.28);
      r.leftElbow.rotation.set(-1.15, 0, 0);
      r.rightShoulder.rotation.set(-0.65 - bob, -0.2, -0.28);
      r.rightElbow.rotation.set(-1.25, 0, 0);
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.shadowMesh.geometry.dispose();
    (this.shadowMesh.material as THREE.Material).dispose();
    for (const g of this.rig.geometries) g.dispose();
    for (const m of this.rig.materials) m.dispose();
  }
}
