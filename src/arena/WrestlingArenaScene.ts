import { OrbitControls, RoomEnvironment, THREE } from '../engine';
import { AssetManager } from '../assetSystem/AssetManager';
import { BackstageSystem, buildBackstageWorld } from '../backstage/buildBackstage';
import { CombatEngine, CombatHUDState } from '../gameplay/CombatEngine';
import { StoryManager, StorySnapshot } from '../story/StoryManager';
import { TitantronManager } from '../titantron/TitantronManager';
import { VehicleController } from '../vehicles/VehicleController';
import { WorldInteractionRegistry } from '../world/InteractionFramework';
import { WorldManager } from '../world/WorldManager';
import { ARENA_COORDINATES, ArenaGroups, LightingPreset, RingSide } from './arenaConfig';
import { buildArenaStructure } from './buildArena';
import { buildStadiumCrowd } from './buildCrowd';
import { buildLightingSystem } from './buildLighting';
import { buildWrestlingRingAndTurnbuckles } from './buildRing';
import { buildRingsideAndCommentary } from './buildRingside';
import { buildRingRopes } from './buildRopes';
import { buildRingSteps } from './buildSteps';
import { buildStageAndRamp } from './buildStage';
import { createMatchPropResources } from './buildMatchProps';
import { WeaponsController, buildRingWeapons } from './buildWeapons';
import { CameraPresetId, getCameraPreset } from './cameras';
import { createArenaMaterials } from './materials';
import { PPVEventConfig, getPPVEventById } from './ppvEvents';
import { createArenaTextures } from './textures';

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface ArenaController {
  groups: ArenaGroups;
  coordinates: typeof ARENA_COORDINATES;
  assetManager: AssetManager;
  titantron: TitantronManager;
  weapons: WeaponsController;
  backstage: BackstageSystem;
  combat: CombatEngine;
  story: StoryManager;
  worldManager: WorldManager;
  vehicles: VehicleController;
  setCameraPreset: (id: CameraPresetId) => void;
  setLightingPreset: (preset: LightingPreset) => void;
  activePPVEventId: () => string;
  applyPPVEvent: (ppvId: string) => PPVEventConfig;
  triggerRopeDemo: () => void;
  deformRope: (side: RingSide, level: number, t: number, impulse: THREE.Vector3) => void;
  subscribeCombatHUD: (cb: (state: CombatHUDState) => void) => () => void;
  subscribeStory: (cb: (snap: StorySnapshot) => void) => () => void;
  dispose: () => void;
}

const _impulse = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();

export function mountWrestlingArena(container: HTMLElement): ArenaController {
  const isSoftwareGl = detectSoftwareWebGL();

  // 1. Renderer setup (Android-optimized + ACES Filmic PBR)
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(
    container.clientWidth || window.innerWidth,
    container.clientHeight || window.innerHeight,
  );

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  // 2. Scene & Studio Environment Map (RoomEnvironment PMREM)
  const scene = new THREE.Scene();
  scene.userData.arenaCoordinates = ARENA_COORDINATES;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  // 3. Camera & OrbitControls
  const initialPreset = getCameraPreset('broadcast');
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(initialPreset.fov, width / height, 0.15, 160);
  camera.position.copy(initialPreset.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(initialPreset.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 2.4;
  controls.maxDistance = 38;
  controls.maxPolarAngle = Math.PI * 0.488;
  controls.minPolarAngle = 0.12;
  controls.update();

  let transitioningCamera = false;
  const targetCamPos = initialPreset.position.clone();
  const targetLookAt = initialPreset.target.clone();
  let targetFov = initialPreset.fov;

  controls.addEventListener('start', () => {
    transitioningCamera = false;
  });

  // 4. Procedural Textures & Materials
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = createArenaTextures(maxAniso);
  const materials = createArenaMaterials(textures);
  const propResources = createMatchPropResources(maxAniso);

  // 5. Central Local AssetManager (loads relative ./assets/... at runtime offline)
  const assetManager = new AssetManager(scene, camera, maxAniso);
  scene.userData.assetManager = assetManager;

  // 6. Build All Stadium & Backstage 3D Subsystems
  const ArenaStructure = buildArenaStructure(materials);
  const { WrestlingRing, Turnbuckles } = buildWrestlingRingAndTurnbuckles(materials);
  const ropesController = buildRingRopes(materials);
  const RingRopes = ropesController.group;
  const RingSteps = buildRingSteps(materials);
  const { EntranceStage, Titantron, EntranceRamp } = buildStageAndRamp(materials);
  const { Ringside, Barricades, CommentaryArea } = buildRingsideAndCommentary(materials, propResources);
  const crowdController = buildStadiumCrowd(materials);
  const StadiumCrowd = crowdController.group;
  const lightingController = buildLightingSystem(scene, isSoftwareGl);
  const LightingSystem = lightingController.group;
  const weaponsController = buildRingWeapons(materials, propResources);
  const interactionRegistry = new WorldInteractionRegistry();
  const backstageSystem = buildBackstageWorld(materials, interactionRegistry);

  const groups: ArenaGroups = {
    ArenaStructure,
    WrestlingRing,
    RingRopes,
    Turnbuckles,
    RingSteps,
    EntranceStage,
    Titantron,
    EntranceRamp,
    Ringside,
    Barricades,
    CommentaryArea,
    StadiumCrowd,
    LightingSystem,
  };

  scene.add(
    ArenaStructure,
    WrestlingRing,
    RingRopes,
    Turnbuckles,
    RingSteps,
    EntranceStage,
    Titantron,
    EntranceRamp,
    Ringside,
    Barricades,
    CommentaryArea,
    StadiumCrowd,
    LightingSystem,
    weaponsController.group,
    backstageSystem.group,
  );

  const vehicleController = new VehicleController(scene, assetManager, isSoftwareGl);
  vehicleController.vehiclesGroup.visible = false;

  const worldManager = new WorldManager(
    scene,
    [
      ArenaStructure,
      WrestlingRing,
      RingRopes,
      Turnbuckles,
      RingSteps,
      EntranceStage,
      Titantron,
      EntranceRamp,
      Ringside,
      Barricades,
      CommentaryArea,
      StadiumCrowd,
      LightingSystem,
      weaponsController.group,
      backstageSystem.group,
    ],
    interactionRegistry,
    vehicleController,
  );

  // 7. 9:16 Titantron Director, Combat Engine & Story Manager
  const titantron = new TitantronManager(textures);
  const hudListeners = new Set<(state: CombatHUDState) => void>();
  const storyListeners = new Set<(snap: StorySnapshot) => void>();

  let currentLightingPreset: LightingPreset = 'weekly';
  let currentPPVEventId = 'apex_weekly';

  function applyPPVEvent(ppvId: string): PPVEventConfig {
    const ev = getPPVEventById(ppvId);
    currentPPVEventId = ev.id;
    currentLightingPreset = ev.lightingMood;
    const primaryNum = Number.parseInt(ev.primaryHex.replace('#', ''), 16) || 0x10b981;

    textures.setArenaTheme({
      primaryHex: ev.primaryHex,
      secondaryHex: ev.secondaryHex,
      eventTitle: ev.name.toUpperCase(),
      subtitle: ev.tagline.toUpperCase(),
    });
    materials.turnbuckleAccent.color.setHex(primaryNum);
    materials.turnbuckleAccent.emissive.setHex(primaryNum);
    materials.emeraldEmissive.color.setHex(primaryNum);
    materials.emeraldEmissive.emissive.setHex(primaryNum);
    lightingController.setThemeAccent(primaryNum, ev.lightingMood);
    return ev;
  }

  function deformRope(side: RingSide, level: number, t: number, impulse: THREE.Vector3) {
    ropesController.triggerImpact(side, level, t, impulse);
  }

  let storyManager!: StoryManager;

  const combat = new CombatEngine({
    scene,
    assetManager,
    textures,
    materials,
    propResources,
    weapons: weaponsController,
    backstage: backstageSystem,
    crowd: crowdController,
    titantron,
    deformRope,
    setWrestlerLightingTint: (colorHex) => {
      lightingController.setEntranceTint(colorHex);
      if (colorHex === null) {
        lightingController.setPreset(currentLightingPreset);
      }
    },
    applyPPVEvent,
    isExternalZone: () => worldManager.activeZone !== 'arena_backstage',
    resolveExternalMovement: (pos, radius) => worldManager.resolveExternalMovement(pos, radius),
    onPhaseChange: (phase) => {
      // Enable OrbitControls only in Inspector mode; lock smooth game camera in Match/Entrance/Backstage
      controls.enabled = phase === 'inspector';
      if (phase === 'inspector') {
        void worldManager.switchZone('arena_backstage').then(() => {
          setCameraPreset('broadcast');
        });
      }
    },
    onMatchEnded: (winnerId, loserId) => {
      if (storyManager.active) {
        storyManager.recordMatchOutcome(winnerId, loserId);
      }
    },
    onHUDUpdate: (snapshot) => {
      for (const cb of hudListeners) cb(snapshot);
    },
  });

  storyManager = new StoryManager(
    scene,
    combat,
    backstageSystem,
    assetManager,
    textures,
    interactionRegistry,
    worldManager,
    vehicleController,
    (snap) => {
      for (const cb of storyListeners) cb(snap);
    },
  );

  // Pre-compile shaders on hardware GPUs so first frames never hitch
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Non-blocking preload of local registered assets
  void assetManager.preloadAllConfiguredAssets().then(() => {
    if (disposed) return;
    void assetManager.textures.loadTexture('ringCanvasOverride').then((tex) => {
      if (tex && !disposed) {
        materials.ringCanvas.map = tex;
        materials.ringCanvas.needsUpdate = true;
      }
    });
    void assetManager.textures.loadTexture('titantronOverride').then((tex) => {
      if (tex && !disposed) {
        materials.titantronScreen.map = tex;
        materials.titantronScreen.emissiveMap = tex;
        materials.titantronScreen.needsUpdate = true;
      }
    });
    void assetManager.textures.loadTexture('apronOverride').then((tex) => {
      if (tex && !disposed) {
        materials.apronLed.map = tex;
        materials.apronLed.emissiveMap = tex;
        materials.apronLed.needsUpdate = true;
      }
    });
  });

  // Unlock Web Audio context on first user pointer interaction
  const unlockAudio = () => {
    assetManager.audio.unlockAudioContext();
  };
  renderer.domElement.addEventListener('pointerdown', unlockAudio, { passive: true });

  // Keyboard Controls for Match, Backstage Exploration & Brawls
  const heldKeys = new Set<string>();
  const syncDirectionalInput = () => {
    let x = 0;
    let z = 0;
    if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) x -= 1;
    if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) x += 1;
    if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) z -= 1;
    if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) z += 1;
    combat.input.moveX = x;
    combat.input.moveZ = z;
    combat.input.sprint = heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');

    vehicleController.input.throttle = -z;
    vehicleController.input.steer = x;
    vehicleController.input.handbrake = heldKeys.has('Space');
    vehicleController.input.brake = z > 0.1 && (vehicleController.activeVehicle?.speed ?? 0) > 0.5;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    heldKeys.add(e.code);
    syncDirectionalInput();

    if (vehicleController.activeVehicle) {
      if (e.code === 'KeyE') {
        storyManager.interactNearby();
        return;
      }
      if (e.code === 'KeyL') {
        vehicleController.toggleHeadlights();
        storyManager.emitSnapshot();
        return;
      }
      if (e.code === 'KeyC') {
        vehicleController.cycleCameraMode();
        storyManager.emitSnapshot();
        return;
      }
    }

    if (e.code === 'KeyJ' || e.code === 'Space') combat.input.punch = true;
    if (e.code === 'KeyK') {
      if (combat.phase === 'backstage' && storyManager.active) {
        storyManager.knockNearbyDoor();
      } else {
        combat.input.kick = true;
      }
    }
    if (e.code === 'KeyU') combat.input.grapple = true;
    if (e.code === 'KeyP') combat.input.pin = true;
    if (e.code === 'KeyF') combat.input.finisher = true;
    if (e.code === 'KeyT') {
      if (combat.phase === 'backstage' && storyManager.active) {
        storyManager.throwCarriedProp();
      } else {
        combat.input.taunt = true;
      }
    }
    if (e.code === 'KeyE') {
      if (combat.phase === 'backstage' && storyManager.active) {
        storyManager.interactNearby();
      } else {
        combat.input.weaponAction = true;
      }
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    heldKeys.delete(e.code);
    syncDirectionalInput();
    if (e.code === 'KeyJ' || e.code === 'Space') combat.input.punch = false;
    if (e.code === 'KeyK') combat.input.kick = false;
    if (e.code === 'KeyU') combat.input.grapple = false;
    if (e.code === 'KeyP') combat.input.pin = false;
    if (e.code === 'KeyF') combat.input.finisher = false;
    if (e.code === 'KeyT') combat.input.taunt = false;
    if (e.code === 'KeyE') combat.input.weaponAction = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Responsive Resize Handler
  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };
  window.addEventListener('resize', handleResize);

  // Smooth Gameplay Camera Evaluator
  function updateGameplayCamera(dt: number) {
    if (storyManager.cinematic.evaluateCamera(camera, controls.target, dt)) {
      return;
    }

    const phase = combat.phase;
    const p1 = combat.player;
    const p2 = combat.opponent;
    if (!p1) return;

    if (phase === 'entrance' && combat.entrance) {
      const stage = combat.entrance.stage;
      if (stage === 'gorilla' || stage === 'ramp') {
        // Sweeping front-facing broadcast tracking shot with Titantron illuminated behind wrestler
        _desiredCamPos.set(
          p1.position.x + 2.55,
          p1.position.y + 1.85,
          p1.position.z + 5.2,
        );
        _desiredLookAt.set(p1.position.x, p1.position.y + 1.35, p1.position.z - 2.2);
      } else if (stage === 'ringside') {
        _desiredCamPos.set(-5.8, 2.35, 3.8);
        _desiredLookAt.set(p1.position.x, p1.position.y + 1.1, p1.position.z);
      } else {
        _desiredCamPos.set(3.2, 2.6, 5.2);
        _desiredLookAt.set(p1.position.x, p1.position.y + 1.2, p1.position.z);
      }
      camera.position.lerp(_desiredCamPos, Math.min(1, 3.2 * dt));
      controls.target.lerp(_desiredLookAt, Math.min(1, 4.2 * dt));
      camera.lookAt(controls.target);
      return;
    }

    if (vehicleController.activeVehicle) {
      const fov = vehicleController.computeCameraPose(_desiredCamPos, _desiredLookAt);
      const dampRate = vehicleController.cameraMode === 'interior' ? 16 : 6.8;
      camera.position.lerp(_desiredCamPos, Math.min(1, dampRate * dt));
      controls.target.lerp(_desiredLookAt, Math.min(1, (dampRate + 2) * dt));
      if (Math.abs(camera.fov - fov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, fov, 5, dt);
        camera.updateProjectionMatrix();
      }
      camera.lookAt(controls.target);
      return;
    }

    if (phase === 'backstage') {
      if (worldManager.activeZone !== 'arena_backstage') {
        // Open outdoor third-person street / lot / hotel / hospital camera
        _desiredCamPos.set(p1.position.x + 1.2, 3.6, p1.position.z + 6.4);
        _desiredLookAt.set(p1.position.x, 1.15, p1.position.z - 0.8);
        camera.position.lerp(_desiredCamPos, Math.min(1, 5.5 * dt));
        controls.target.lerp(_desiredLookAt, Math.min(1, 6.5 * dt));
        camera.lookAt(controls.target);
        return;
      }

      // Smooth third-person backstage follow camera safely under 4.4m room ceilings
      _desiredCamPos.set(
        THREE.MathUtils.clamp(p1.position.x + 0.35, -39.8, 39.8),
        2.75,
        THREE.MathUtils.clamp(p1.position.z + 4.3, -58.2, -31.2),
      );
      _desiredLookAt.set(p1.position.x, 1.15, p1.position.z - 0.8);
      camera.position.lerp(_desiredCamPos, Math.min(1, 5.5 * dt));
      controls.target.lerp(_desiredLookAt, Math.min(1, 6.5 * dt));
      camera.lookAt(controls.target);
      return;
    }

    if (phase === 'brawl' && p2) {
      const midX = (p1.position.x + p2.position.x) * 0.5;
      const midZ = (p1.position.z + p2.position.z) * 0.5;
      const spread = p1.position.distanceTo(p2.position);
      const isOutdoors = worldManager.activeZone !== 'arena_backstage';
      _desiredCamPos.set(
        isOutdoors ? midX + 1.4 : THREE.MathUtils.clamp(midX + 1.2, -39.8, 39.8),
        isOutdoors ? 3.8 : 2.9,
        isOutdoors
          ? midZ + 5.6 + spread * 0.35
          : THREE.MathUtils.clamp(midZ + 4.8 + spread * 0.35, -58.2, -31.0),
      );
      _desiredLookAt.set(midX, 1.05, midZ);
      camera.position.lerp(_desiredCamPos, Math.min(1, 5.0 * dt));
      controls.target.lerp(_desiredLookAt, Math.min(1, 6.0 * dt));
      camera.lookAt(controls.target);
      return;
    }

    if (phase === 'match' && p2) {
      const midX = (p1.position.x + p2.position.x) * 0.5;
      const midY = (p1.position.y + p2.position.y) * 0.5;
      const midZ = (p1.position.z + p2.position.z) * 0.5;
      const dist = p1.position.distanceTo(p2.position);
      // Broadcast TV Hard-Cam framing both superstars + ringside
      _desiredCamPos.set(
        midX * 0.45 - 8.2 - Math.min(3.5, dist * 0.3),
        4.6 + Math.min(1.5, dist * 0.15),
        midZ * 0.65 + 4.6,
      );
      _desiredLookAt.set(midX, midY + 1.05, midZ);
      camera.position.lerp(_desiredCamPos, Math.min(1, 4.0 * dt));
      controls.target.lerp(_desiredLookAt, Math.min(1, 5.0 * dt));
      camera.lookAt(controls.target);
    }
  }

  // Clamped-Delta Animation Loop (with afterDraw pacing on Software WebGL)
  const clock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;

    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = clock.elapsedTime;

    if (combat.phase === 'inspector') {
      if (transitioningCamera) {
        if (isSoftwareGl) {
          camera.position.copy(targetCamPos);
          controls.target.copy(targetLookAt);
          camera.fov = targetFov;
          camera.updateProjectionMatrix();
          transitioningCamera = false;
        } else {
          const lambda = 6.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, lambda, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, lambda, dt);

          if (Math.abs(camera.fov - targetFov) > 0.05) {
            camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, lambda, dt);
            camera.updateProjectionMatrix();
          }

          if (
            camera.position.distanceToSquared(targetCamPos) < 0.002 &&
            controls.target.distanceToSquared(targetLookAt) < 0.002
          ) {
            camera.position.copy(targetCamPos);
            controls.target.copy(targetLookAt);
            transitioningCamera = false;
          }
        }
      }
      controls.update();
    } else {
      updateGameplayCamera(dt);
    }

    // Update simulation, vehicles, Titantron screens, crowd, ropes, lighting & assets
    vehicleController.update(dt);
    combat.update(dt);
    storyManager.update(dt);
    if (worldManager.activeZone === 'arena_backstage') {
      titantron.update(elapsed);
      ropesController.update(dt);
      crowdController.update(elapsed);
      lightingController.update(elapsed);
    }
    assetManager.update(dt);

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  function setCameraPreset(id: CameraPresetId) {
    const preset = getCameraPreset(id);
    targetCamPos.copy(preset.position);
    targetLookAt.copy(preset.target);
    targetFov = preset.fov;
    transitioningCamera = true;
  }

  function setLightingPreset(preset: LightingPreset) {
    currentLightingPreset = preset;
    lightingController.setPreset(preset);
  }

  function triggerRopeDemo() {
    _impulse.set(0, -0.4, 3.6);
    ropesController.triggerImpact('south', 2, 0.52, _impulse);
    _impulse.set(0, -0.25, 2.8);
    ropesController.triggerImpact('south', 1, 0.52, _impulse);
    _impulse.set(0, -0.2, -3.2);
    ropesController.triggerImpact('north', 2, 0.48, _impulse);
    void assetManager.audio.play('rope_bounce', {
      position: ARENA_COORDINATES.ring.center,
    });
  }

  function dispose() {
    disposed = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    renderer.domElement.removeEventListener('pointerdown', unlockAudio);
    controls.dispose();
    storyManager.dispose();
    combat.dispose();
    worldManager.dispose();
    vehicleController.dispose();
    titantron.dispose();
    backstageSystem.dispose();
    weaponsController.dispose();
    assetManager.dispose();
    ropesController.dispose();
    crowdController.dispose();
    lightingController.dispose();

    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
      }
    });

    materials.dispose();
    propResources.dispose();
    textures.dispose();
    envTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    groups,
    coordinates: ARENA_COORDINATES,
    assetManager,
    titantron,
    weapons: weaponsController,
    backstage: backstageSystem,
    combat,
    story: storyManager,
    worldManager,
    vehicles: vehicleController,
    setCameraPreset,
    setLightingPreset,
    activePPVEventId: () => currentPPVEventId,
    applyPPVEvent,
    triggerRopeDemo,
    deformRope,
    subscribeCombatHUD: (cb) => {
      hudListeners.add(cb);
      return () => hudListeners.delete(cb);
    },
    subscribeStory: (cb) => {
      storyListeners.add(cb);
      return () => storyListeners.delete(cb);
    },
    dispose,
  };
}
