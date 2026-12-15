import { THREE } from '../engine';
import {
  BACKSTAGE_ROOMS,
  BackstageRoomDef,
  BackstageRoomId,
  BackstageSystem,
  InteractiveProp,
} from '../backstage/buildBackstage';
import { AssetManager } from '../assetSystem/AssetManager';
import {
  GM_PROFILE,
  WRESTLER_ROSTER,
  WrestlerProfile,
  getWrestlerProfile,
} from '../entrances/wrestlerProfiles';
import { ArenaTextures } from '../arena/textures';
import { CombatEngine, MatchType } from '../gameplay/CombatEngine';
import { WrestlerActor } from '../gameplay/WrestlerActor';
import { VehicleController, VehicleHUDState } from '../vehicles/VehicleController';
import {
  CarryPropEntity,
  WorldInteractionPrompt,
  WorldInteractionRegistry,
  WorldZoneId,
} from '../world/InteractionFramework';
import { WorldManager } from '../world/WorldManager';
import { CharacterMemoryEngine } from './CharacterMemoryEngine';
import { ActiveCinematicState, CinematicDirector } from './CinematicDirector';
import { ScheduleAI } from './ScheduleAI';
import { getAllStoryEpisodes } from './StoryCreatorStorage';
import {
  CharacterDossier,
  DialogueTone,
  MemoryEntry,
  MoralChoiceModalState,
  PhoneMessage,
  RelationshipAxes,
  SchedulePhaseOfDay,
  StoryDecisionBranch,
  StoryEndingSummary,
  StoryEpisodeDef,
  StoryMission,
} from './storyTypes';

export interface BookedMatch {
  id: string;
  week: number;
  opponentId: string;
  opponentName: string;
  matchType: MatchType;
  titleOnTheLine: boolean;
  status: 'offered' | 'booked' | 'completed';
  winnerId?: string;
}

export interface BackstageNPC {
  id: string;
  profile: WrestlerProfile;
  zone: WorldZoneId;
  roomId: BackstageRoomId | null;
  actor: WrestlerActor;
  roleLabel: string;
  activity: string;
}

export interface DialogueChoice {
  id: string;
  label: string;
  tone: 'respect' | 'aggressive' | 'neutral' | 'brawl' | 'book' | 'diplomatic' | 'secret';
}

export interface DialogueSession {
  speakerId: string;
  speakerName: string;
  speakerRole: string;
  roomName: string;
  text: string;
  choices: DialogueChoice[];
}

export interface NearbyInteraction {
  kind: 'npc' | 'prop' | 'world' | 'vehicle';
  id: string;
  label: string;
  secondaryLabel?: string;
  actionType: InteractiveProp['actionType'] | 'talk_npc' | 'world_action' | 'vehicle_action';
}

export interface InspectModalInfo {
  title: string;
  subtitle: string;
  body: string;
}

export interface StorySnapshot {
  active: boolean;
  playerId: string;
  playerName: string;
  week: number;
  wins: number;
  losses: number;
  trainingBoostHp: number;
  contenderRank: number;
  honorScore: number;
  ruthlessScore: number;
  phaseOfDay: SchedulePhaseOfDay;
  activeZone: WorldZoneId;
  currentRoom: BackstageRoomDef | null;
  objectiveText: string;
  rivalries: Array<{ wrestlerId: string; name: string; heat: number }>;
  dossiers: CharacterDossier[];
  relationships: Array<{ id: string; name: string; axes: RelationshipAxes }>;
  memories: MemoryEntry[];
  phoneMessages: PhoneMessage[];
  unreadPhoneCount: number;
  missions: StoryMission[];
  cinematicState: ActiveCinematicState | null;
  moralChoiceModal: MoralChoiceModalState | null;
  endingSummary: StoryEndingSummary | null;
  bookedMatches: BookedMatch[];
  activeBookedMatch: BookedMatch | null;
  nearbyInteraction: NearbyInteraction | null;
  carriedPropLabel: string | null;
  vehicleHud: VehicleHUDState;
  dialogue: DialogueSession | null;
  inspectModal: InspectModalInfo | null;
  bookingPanelOpen: boolean;
  npcs: Array<{
    id: string;
    name: string;
    zone: WorldZoneId;
    roomId: BackstageRoomId | null;
    roleLabel: string;
    activity: string;
  }>;
}

const _seatTmp = new THREE.Vector3();

export class StoryManager {
  private readonly combat: CombatEngine;
  private readonly backstage: BackstageSystem;
  private readonly assetManager: AssetManager;
  private readonly textures: ArenaTextures;
  private readonly registry: WorldInteractionRegistry;
  private readonly worldManager: WorldManager;
  private readonly vehicles: VehicleController;
  private readonly npcGroup = new THREE.Group();

  public readonly memoryEngine = new CharacterMemoryEngine();
  public readonly scheduleAI = new ScheduleAI();
  public readonly cinematic: CinematicDirector;

  public active = false;
  public playerId = 'samstar';
  public week = 1;
  public wins = 0;
  public losses = 0;
  public trainingBoostHp = 0;
  public contenderRank = 4;
  public honorScore = 50;
  public ruthlessScore = 15;

  private rivalries = new Map<string, number>();
  private bookedMatches: BookedMatch[] = [];
  private npcs: BackstageNPC[] = [];
  private phoneMessages: PhoneMessage[] = [];
  private missions: StoryMission[] = [];
  private moralChoiceModal: MoralChoiceModalState | null = null;
  private pendingEpisodeEnding: string | null = null;
  private endingSummary: StoryEndingSummary | null = null;
  private activeBrawlContext = false;

  private dialogue: DialogueSession | null = null;
  private inspectModal: InspectModalInfo | null = null;
  private carriedProp: CarryPropEntity | null = null;
  private bookingPanelOpen = false;
  private onSnapshot?: (snap: StorySnapshot) => void;
  private lastRoomId: BackstageRoomId | null = null;
  private lastNearbyId: string | null = null;
  private lastZoneId: WorldZoneId = 'arena_backstage';
  private parkingAmbushTriggered = false;
  private vehicleHudThrottle = 0;

  constructor(
    scene: THREE.Scene,
    combat: CombatEngine,
    backstage: BackstageSystem,
    assetManager: AssetManager,
    textures: ArenaTextures,
    registry: WorldInteractionRegistry,
    worldManager: WorldManager,
    vehicles: VehicleController,
    onSnapshot?: (snap: StorySnapshot) => void,
  ) {
    this.combat = combat;
    this.backstage = backstage;
    this.assetManager = assetManager;
    this.textures = textures;
    this.registry = registry;
    this.worldManager = worldManager;
    this.vehicles = vehicles;
    this.onSnapshot = onSnapshot;
    this.cinematic = new CinematicDirector(assetManager);
    this.npcGroup.name = 'StoryBackstageNPCs';
    scene.add(this.npcGroup);
  }

  public startNewCareer(playerId: string): void {
    this.active = true;
    this.playerId = playerId;
    this.week = 1;
    this.wins = 0;
    this.losses = 0;
    this.trainingBoostHp = 0;
    this.contenderRank = 4;
    this.honorScore = 50;
    this.ruthlessScore = 15;
    this.dialogue = null;
    this.inspectModal = null;
    this.moralChoiceModal = null;
    this.endingSummary = null;
    this.carriedProp = null;
    this.bookingPanelOpen = false;
    this.parkingAmbushTriggered = false;
    this.activeBrawlContext = false;
    this.scheduleAI.phaseOfDay = 'pre_show';

    this.memoryEngine.reset(playerId);

    this.rivalries.clear();
    for (const w of WRESTLER_ROSTER) {
      if (w.id !== playerId) {
        this.rivalries.set(w.id, w.alignment === 'heel' ? 45 : 20);
      }
    }

    const rivals = WRESTLER_ROSTER.filter((w) => w.id !== playerId);
    const mainRival = rivals[0] ?? WRESTLER_ROSTER[1];
    const allyRival = rivals[1] ?? WRESTLER_ROSTER[2];

    this.bookedMatches = [
      {
        id: 'card_w1_1',
        week: 1,
        opponentId: mainRival.id,
        opponentName: mainRival.name,
        matchType: 'singles',
        titleOnTheLine: false,
        status: 'offered',
      },
      {
        id: 'card_w1_2',
        week: 1,
        opponentId: allyRival.id,
        opponentName: allyRival.name,
        matchType: 'no_dq',
        titleOnTheLine: false,
        status: 'offered',
      },
    ];

    this.missions = [
      {
        id: 'm_main_championship',
        title: 'Road to the APEX Championship',
        category: 'main',
        description: 'Climb to #1 Contender rank through backstage negotiations, wins, and PLE main events.',
        currentStage: 0,
        stages: [
          'Speak with GM Victor Sterling or check your Match-Booking card',
          'Win your first sanctioned APEX match',
          'Reach Rank #1 & capture Championship Gold',
        ],
        completed: false,
        failed: false,
        rewardText: 'APEX World Championship & Main Event Legacy',
      },
      {
        id: 'm_side_ally',
        title: 'Locker Room Alliance',
        category: 'side',
        description: `Build trust with ${allyRival.name} backstage to unlock Tag Team backup.`,
        currentStage: 0,
        stages: [
          `Locate ${allyRival.name} via World Directory & talk`,
          'Earn 65+ Trust or Ask for Help backstage',
        ],
        completed: false,
        failed: false,
        rewardText: '+15 Max HP Conditioning & Reliable Ally',
      },
      {
        id: 'm_timed_promo',
        title: 'Pre-Show Broadcast Callout',
        category: 'timed',
        description: 'Deliver a live interview at the Interview Area before Week 2 concludes.',
        currentStage: 0,
        stages: ['Visit Interview Area & cut a live broadcast promo'],
        completed: false,
        failed: false,
        expiresAtWeek: 2,
        rewardText: '+10 Rivalry Heat & Crowd Pop',
      },
    ];

    this.phoneMessages = [
      {
        id: 'msg_gm_welcome',
        week: 1,
        senderId: GM_PROFILE.id,
        senderName: GM_PROFILE.name,
        category: 'gm_alert',
        subject: 'Tonight’s Broadcast Run-Sheet',
        body: `Welcome backstage, ${getWrestlerProfile(playerId).name}. Two match offers are waiting on the Booking Terminal. Keep any grudges in the ring—security has orders to fine unauthorized hallway brawls.`,
        read: false,
        replied: false,
        replyOptions: [
          {
            id: 'r_gm_ok',
            label: 'Confirm: Ready for tonight’s card',
            tone: 'respect',
            responseText: '"Good. Come by my office anytime to negotiate stipulations."',
            relationshipDelta: { respect: 6, trust: 5 },
          },
          {
            id: 'r_gm_demand',
            label: 'Demand a Championship match tonight',
            tone: 'challenge',
            responseText: '"Win your first bout and we’ll talk title contracts."',
            relationshipDelta: { rivalry: 8, respect: 3 },
          },
        ],
      },
      {
        id: 'msg_rival_threat',
        week: 1,
        senderId: mainRival.id,
        senderName: mainRival.name,
        category: 'threat',
        subject: 'Stay Out of My Locker Room',
        body: `Word is you're eyeing my spotlight. Step near my door or the VIP parking lot without backup and I'll make sure you leave in an ambulance.`,
        read: false,
        replied: false,
        replyOptions: [
          {
            id: 'r_riv_meet',
            label: 'Accept challenge — see you in the ring',
            tone: 'challenge',
            responseText: '"Sign the contract then. No running once the bell rings."',
            relationshipDelta: { rivalry: 12, respect: 5 },
          },
          {
            id: 'r_riv_brawl',
            label: 'Tell them to step outside right now',
            tone: 'threaten',
            responseText: '"Walk to the hallway or Parking Garage—I’m waiting!"',
            relationshipDelta: { rivalry: 20, resentment: 12 },
          },
        ],
      },
      {
        id: 'msg_secret_tip',
        week: 1,
        senderId: 'anonymous',
        senderName: 'Encrypted Tipster',
        category: 'secret',
        subject: 'Confidential: Parking Lot Intel',
        body: `Check the Unscheduled Black SUV in the Arena Parking Lot and watch GM Sterling’s private safe—two unsigned championship contracts are hidden inside.`,
        read: false,
        replied: false,
      },
    ];

    void this.worldManager.switchZone('arena_backstage').then(() => {
      this.npcGroup.visible = true;
      this.spawnBackstageNPCs();
      const locker = BACKSTAGE_ROOMS.find((r) => r.id === 'player_locker')!;
      this.combat.enterBackstageRoam(this.playerId, locker.spawnPoint, this.trainingBoostHp);
      this.emitSnapshot();
    });
  }

  public returnToBackstageAfterMatch(): void {
    if (!this.active) return;
    this.scheduleAI.advancePhase();
    void this.worldManager.switchZone('arena_backstage').then(() => {
      this.npcGroup.visible = true;
      this.spawnBackstageNPCs();
      const gorilla = BACKSTAGE_ROOMS.find((r) => r.id === 'gorilla_prep')!;
      this.combat.enterBackstageRoam(this.playerId, gorilla.spawnPoint, this.trainingBoostHp);
      this.emitSnapshot();
    });
  }

  public async travelToWorldZone(zone: WorldZoneId, autoEnterVehicle = false): Promise<void> {
    if (this.vehicles.activeVehicle) {
      this.vehicles.exitActiveVehicle();
    }
    this.dropCarriedPropSilently();

    const spawn = await this.worldManager.switchZone(zone, { autoEnterVehicle });
    this.spawnBackstageNPCs();
    this.npcGroup.visible = true;

    if (!this.combat.player || this.combat.phase === 'inspector') {
      if (!this.active) {
        this.active = true;
        this.memoryEngine.reset(this.playerId);
      }
      this.combat.enterBackstageRoam(this.playerId, spawn, this.trainingBoostHp);
    } else {
      this.combat.player.insideRing = false;
      this.combat.player.position.copy(spawn);
      this.combat.player.isSeated = false;
      this.combat.player.setAction(autoEnterVehicle ? 'drive' : 'none', autoEnterVehicle ? 999 : 0);
    }

    if (zone === 'parking_streets' && !this.parkingAmbushTriggered && !autoEnterVehicle) {
      this.parkingAmbushTriggered = true;
      this.triggerParkingLotEvent('ambush');
    }

    this.emitSnapshot();
  }

  public stopCareer(): void {
    this.cinematic.skip();
    this.active = false;
    this.dialogue = null;
    this.inspectModal = null;
    this.moralChoiceModal = null;
    this.endingSummary = null;
    this.dropCarriedPropSilently();
    this.bookingPanelOpen = false;
    this.clearNPCs();
    void this.worldManager.switchZone('arena_backstage');
    this.emitSnapshot();
  }

  private clearNPCs(): void {
    for (const npc of this.npcs) {
      this.npcGroup.remove(npc.actor.group);
      npc.actor.dispose();
    }
    this.npcs = [];
  }

  /**
   * Spawns every scheduled NPC strictly in ONE non-duplicated location matching ScheduleAI.
   */
  private spawnBackstageNPCs(): void {
    this.clearNPCs();
    const activeZone = this.worldManager.activeZone;
    const placements = this.scheduleAI.computePlacements(this.playerId, this.memoryEngine.dossiers);

    for (const p of placements) {
      if (p.zone !== activeZone) continue;
      const profile = getWrestlerProfile(p.actorId);
      const actor = new WrestlerActor(
        profile,
        `npc_${profile.id}`,
        this.assetManager,
        this.textures.contactShadowMap,
      );
      actor.insideRing = false;

      if (activeZone === 'arena_backstage' && p.roomId) {
        const room = BACKSTAGE_ROOMS.find((r) => r.id === p.roomId);
        if (room) {
          actor.position.set(room.spawnPoint.x + p.offsetX, 0.01, room.spawnPoint.z + p.offsetZ);
        }
      } else {
        const base = this.worldManager.activeExternal?.defaultSpawn ?? new THREE.Vector3(0, 0.02, 0);
        actor.position.set(base.x + p.offsetX + 3.2, 0.02, base.z + p.offsetZ - 3.5);
      }

      actor.rotationY = p.yaw;
      actor.update(0.016);
      this.npcGroup.add(actor.group);
      this.npcs.push({
        id: profile.id,
        profile,
        zone: p.zone,
        roomId: p.roomId,
        actor,
        roleLabel: this.memoryEngine.dossiers.get(profile.id)?.roleTitle ?? 'Superstar',
        activity: p.activity,
      });
    }
  }

  public advanceSchedulePhase(): void {
    this.scheduleAI.advancePhase();
    this.spawnBackstageNPCs();
    this.emitSnapshot();
  }

  public getNearbyInteraction(): NearbyInteraction | null {
    const player = this.combat.player;
    if (!player || this.combat.phase !== 'backstage' || this.cinematic.isActive()) return null;

    if (this.vehicles.activeVehicle) {
      return {
        kind: 'vehicle',
        id: this.vehicles.activeVehicle.uid,
        label: `Exit ${this.vehicles.activeVehicle.instance.spec.name}`,
        actionType: 'vehicle_action',
      };
    }

    if (this.worldManager.activeZone !== 'arena_backstage') {
      const car = this.vehicles.findNearestDrivable(player.position, 3.2);
      if (car) {
        return {
          kind: 'vehicle',
          id: car.uid,
          label: `Drive ${car.instance.spec.name}`,
          actionType: 'vehicle_action',
        };
      }
    }

    for (const npc of this.npcs) {
      if (player.position.distanceTo(npc.actor.position) < 2.35) {
        return {
          kind: 'npc',
          id: npc.id,
          label: `Talk to ${npc.profile.name}`,
          actionType: 'talk_npc',
        };
      }
    }

    const worldPrompt: WorldInteractionPrompt | null = this.registry.findNearestPrompt(
      player.position,
      this.worldManager.activeZone,
      this.carriedProp,
    );
    if (worldPrompt) {
      return {
        kind: 'world',
        id: worldPrompt.id,
        label: worldPrompt.label,
        secondaryLabel: worldPrompt.secondaryLabel,
        actionType: 'world_action',
      };
    }

    if (this.worldManager.activeZone === 'arena_backstage') {
      for (const prop of this.backstage.props) {
        if (prop.actionType === 'none') continue;
        if (player.position.distanceTo(prop.position) < 2.4) {
          return {
            kind: 'prop',
            id: prop.id,
            label: prop.label,
            actionType: prop.actionType,
          };
        }
      }
    }
    return null;
  }

  public teleportToRoom(roomId: BackstageRoomId): void {
    const room = BACKSTAGE_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    if (this.worldManager.activeZone !== 'arena_backstage') {
      void this.travelToWorldZone('arena_backstage').then(() => {
        if (this.combat.player) {
          this.combat.player.position.copy(room.spawnPoint);
          this.combat.player.position.y = 0.01;
          this.emitSnapshot();
        }
      });
      return;
    }
    if (!this.combat.player) return;
    this.combat.player.isSeated = false;
    this.combat.player.setAction('none', 0);
    this.combat.player.position.copy(room.spawnPoint);
    this.combat.player.position.y = 0.01;
    this.emitSnapshot();
  }

  public interactNearby(): void {
    const player = this.combat.player;
    if (!player || this.cinematic.isActive()) return;

    if (this.vehicles.activeVehicle) {
      const exitPos = this.vehicles.exitActiveVehicle();
      player.setAction('none', 0);
      if (exitPos) {
        player.position.copy(exitPos);
        player.position.y = 0.02;
      }
      this.emitSnapshot();
      return;
    }

    if (this.worldManager.activeZone !== 'arena_backstage') {
      const car = this.vehicles.findNearestDrivable(player.position, 3.2);
      if (car) {
        if (car.ownerName.includes('Mystery')) {
          this.triggerParkingLotEvent('mystery_suv');
        }
        this.vehicles.enterVehicle(car);
        player.isSeated = false;
        player.setAction('drive', 999);
        this.emitSnapshot();
        return;
      }
    }

    const near = this.getNearbyInteraction();
    if (!near) return;

    if (near.kind === 'npc') {
      const npc = this.npcs.find((n) => n.id === near.id);
      if (npc) this.openNpcDialogue(npc);
      return;
    }

    if (near.kind === 'world') {
      this.handleWorldPrompt(near.id);
      return;
    }

    switch (near.actionType) {
      case 'booking_terminal':
        this.bookingPanelOpen = true;
        this.emitSnapshot();
        break;
      case 'gm_desk':
        {
          const gm = this.npcs.find((n) => n.id === GM_PROFILE.id);
          if (gm) this.openNpcDialogue(gm);
          else {
            this.bookingPanelOpen = true;
            this.emitSnapshot();
          }
        }
        break;
      case 'medical_table':
        this.applyMedicalRecovery('Medical Room');
        break;
      case 'training_bag':
        this.applyGymWorkout();
        break;
      case 'interview_mic':
        this.openInterviewDialogue();
        break;
      case 'gorilla_portal':
        this.tryEnterArenaFromGorilla();
        break;
    }
  }

  private handleWorldPrompt(id: string): void {
    const player = this.combat.player;
    if (!player) return;

    if (this.carriedProp && this.carriedProp.id === id) {
      this.dropCarriedPropInFront(false);
      this.emitSnapshot();
      return;
    }

    const station = this.registry.stations.find((s) => s.id === id);
    if (station) {
      if (station.kind === 'portal' && station.portalTargetZone) {
        void this.travelToWorldZone(station.portalTargetZone).then(() => {
          if (station.portalSpawn && this.combat.player) {
            this.combat.player.position.copy(station.portalSpawn);
          }
          this.emitSnapshot();
        });
        return;
      }
      if (station.kind === 'gym_equipment') {
        this.applyGymWorkout();
        return;
      }
      if (station.kind === 'medical_station') {
        this.applyMedicalRecovery(station.inspectTitle ?? 'Medical Station');
        return;
      }
      this.inspectModal = {
        title: station.inspectTitle ?? station.label,
        subtitle: this.worldManager.getLocationMeta().name,
        body: station.inspectBody ?? 'Terminal inspected.',
      };
      this.emitSnapshot();
      return;
    }

    const door = this.registry.doors.find((d) => d.id === id);
    if (door) {
      const res = this.registry.toggleDoor(door);
      if (res.locked) {
        this.inspectModal = {
          title: door.label,
          subtitle: 'Locked Access',
          body: res.message,
        };
      }
      this.emitSnapshot();
      return;
    }

    const carry = this.registry.carryProps.find((p) => p.id === id);
    if (carry) {
      carry.carriedByActorId = player.id;
      player.attachCarriedProp(carry.mesh);
      player.setAction(carry.readableBody ? 'read' : 'carry', 0.8);
      this.carriedProp = carry;
      if (carry.readableTitle && carry.readableBody) {
        this.inspectModal = {
          title: carry.readableTitle,
          subtitle: carry.label,
          body: carry.readableBody,
        };
      }
      this.emitSnapshot();
      return;
    }

    const seat = this.registry.seats.find((s) => s.id === id);
    if (seat) {
      player.position.copy(seat.seatPos);
      player.rotationY = seat.seatYaw;
      player.isSeated = true;
      player.setAction('sit', 999);
      this.emitSnapshot();
    }
  }

  public knockNearbyDoor(): void {
    const player = this.combat.player;
    if (!player || this.combat.phase !== 'backstage') return;
    const near = this.registry.findNearestPrompt(player.position, this.worldManager.activeZone, null);
    if (!near || near.kind !== 'door') return;

    player.setAction('door_knock', 0.65);
    if (near.id === 'door_rival_locker') {
      const rival = this.npcs.find((n) => n.roomId === 'rival_locker') ?? this.npcs[0];
      if (rival) {
        this.dialogue = {
          speakerId: rival.id,
          speakerName: rival.profile.name,
          speakerRole: 'Behind Locker Door',
          roomName: 'Rival Locker Room',
          text: `"Keep knocking on my door and I'm opening it with a steel chair! Meet me in the ring—or right here!"`,
          choices: [
            { id: `brawl_${rival.id}`, label: 'Kick Door Open & Start Brawl!', tone: 'brawl' },
            { id: 'close', label: 'Step Back', tone: 'neutral' },
          ],
        };
      }
    } else {
      this.inspectModal = {
        title: 'Knocked on Door',
        subtitle: this.worldManager.getLocationMeta().name,
        body: 'You knocked on the door. Press [E] to open or enter.',
      };
    }
    this.emitSnapshot();
  }

  public throwCarriedProp(): void {
    if (!this.carriedProp) return;
    this.dropCarriedPropInFront(true);
    this.emitSnapshot();
  }

  private dropCarriedPropInFront(throwForward: boolean): void {
    const prop = this.carriedProp;
    const player = this.combat.player;
    if (!prop || !player) return;

    player.detachCarriedProp();
    const targetParent = this.worldManager.activeExternal?.group ?? this.backstage.group;
    targetParent.add(prop.mesh);

    const fwdX = Math.sin(player.rotationY);
    const fwdZ = Math.cos(player.rotationY);
    prop.position.set(
      player.position.x + fwdX * 0.9,
      player.position.y + (throwForward ? 1.1 : 0.05),
      player.position.z + fwdZ * 0.9,
    );
    prop.restY = this.worldManager.activeZone === 'arena_backstage' ? 0.01 : 0.02;
    prop.zone = this.worldManager.activeZone;
    prop.mesh.position.copy(prop.position);
    prop.carriedByActorId = null;

    if (throwForward) {
      prop.velocity.set(fwdX * 9.5, 4.2, fwdZ * 9.5);
      player.setAction('punch', 0.35);
    } else {
      prop.velocity.set(0, 0, 0);
      player.setAction('none', 0);
    }

    this.carriedProp = null;
  }

  private dropCarriedPropSilently(): void {
    if (!this.carriedProp || !this.combat.player) {
      this.carriedProp = null;
      return;
    }
    this.dropCarriedPropInFront(false);
  }

  private applyMedicalRecovery(title: string): void {
    if (this.combat.player) {
      this.combat.player.hp = this.combat.player.maxHp;
      this.combat.player.stamina = this.combat.player.maxStamina;
    }
    const selfDossier = this.memoryEngine.dossiers.get(this.playerId);
    if (selfDossier) {
      selfDossier.status = 'active';
      selfDossier.injuryWeeksRemaining = 0;
    }
    this.memoryEngine.addMemory(this.week, this.playerId, 'medical', `Cleared medically at ${title}.`, 4);
    this.dialogue = {
      speakerId: 'trainer',
      speakerName: 'Head Ringside Medic',
      speakerRole: title,
      roomName: title,
      text: 'Medical taping, ice therapy, and physical clearance complete. Health and stamina restored to 100%.',
      choices: [{ id: 'close', label: 'Continue', tone: 'neutral' }],
    };
    this.emitSnapshot();
  }

  private applyGymWorkout(): void {
    this.trainingBoostHp = Math.min(35, this.trainingBoostHp + 15);
    if (this.combat.player) {
      this.combat.player.maxHp = 100 + this.trainingBoostHp;
      this.combat.player.hp = this.combat.player.maxHp;
      this.combat.player.setAction('training_workout', 1.4);
    }
    this.dialogue = {
      speakerId: 'coach',
      speakerName: 'Strength Conditioning',
      speakerRole: 'Training & Gym Area',
      roomName: 'Training & Gym Area',
      text: `Solid conditioning session! Max HP boost is now +${this.trainingBoostHp} for upcoming fights.`,
      choices: [{ id: 'close', label: 'Finish Workout', tone: 'neutral' }],
    };
    this.emitSnapshot();
  }

  public triggerParkingLotEvent(eventId: 'ambush' | 'mystery_suv' | 'arrival'): void {
    const rival = WRESTLER_ROSTER.find((w) => w.id !== this.playerId) ?? WRESTLER_ROSTER[1];
    if (eventId === 'ambush') {
      this.dialogue = {
        speakerId: rival.id,
        speakerName: rival.name,
        speakerRole: 'Parking Garage Confrontation',
        roomName: 'Arena Parking Garage',
        text: `${rival.name} blocks your path near the VIP Garage bays: "Thought you could leave the arena quietly? Settle it right here on the asphalt or drive out like a coward!"`,
        choices: [
          { id: `brawl_${rival.id}`, label: 'Parking Lot Street Brawl!', tone: 'brawl' },
          { id: `tone:threaten:${rival.id}`, label: 'Threaten Rival & Stand Ground', tone: 'aggressive' },
          { id: 'close', label: 'Ignore & Explore Vehicles', tone: 'neutral' },
        ],
      };
    } else if (eventId === 'mystery_suv') {
      this.inspectModal = {
        title: 'Unscheduled Black SUV Logged',
        subtitle: 'Outdoor Parking Lot · Bay A3',
        body: 'The tinted SUV matches the plate flagged at Arena Security Command. Rumors say a surprise challenger just arrived before the main event.',
      };
    } else {
      this.inspectModal = {
        title: 'VIP Superstar Arrival',
        subtitle: 'Arena Boulevard',
        body: 'Camera crews capture your arrival outside APEX Arena ahead of tonight’s broadcast.',
      };
    }
    this.emitSnapshot();
  }

  public closeInspectModal(): void {
    this.inspectModal = null;
    this.emitSnapshot();
  }

  private openNpcDialogue(npc: BackstageNPC): void {
    const rel = this.memoryEngine.getRelationship(npc.id);
    const dossier = this.memoryEngine.dossiers.get(npc.id);
    const room =
      this.worldManager.activeZone === 'arena_backstage'
        ? this.backstage.getRoomAt(npc.actor.position.x, npc.actor.position.z)?.name ?? 'Backstage'
        : this.worldManager.getLocationMeta().name;

    if (npc.id === GM_PROFILE.id) {
      this.dialogue = {
        speakerId: npc.id,
        speakerName: npc.profile.name,
        speakerRole: `General Manager · Trust ${rel.trust}%`,
        roomName: room,
        text:
          this.contenderRank <= 2
            ? 'You have top-tier momentum. Keep winning and I will sign a Championship Main Event tonight.'
            : `Currently ranked #${this.contenderRank}. Head to the Match-Booking Office or negotiate a stipulation right here.`,
        choices: [
          { id: 'gm_open_booking', label: 'Open Match Booking Card', tone: 'book' },
          { id: 'gm_title_shot', label: 'Negotiate Championship Match', tone: 'diplomatic' },
          { id: `tone:respect:${npc.id}`, label: 'Show Respect & Discuss Strategy', tone: 'respect' },
          { id: `tone:threaten:${npc.id}`, label: 'Press GM for Immediate Main Event', tone: 'aggressive' },
          { id: 'close', label: 'Leave Office', tone: 'neutral' },
        ],
      };
    } else {
      const moodLabel = dossier ? dossier.mood.replace('_', ' ') : 'focused';
      this.dialogue = {
        speakerId: npc.id,
        speakerName: npc.profile.name,
        speakerRole: `${npc.roleLabel} · ${moodLabel.toUpperCase()} · Rivalry ${rel.rivalry}% · Trust ${rel.trust}%`,
        roomName: room,
        text:
          rel.rivalry >= 65
            ? `"You've got nerve walking up to me, ${getWrestlerProfile(this.playerId).name}. Say one more word and we settle this on concrete!"`
            : rel.trust >= 65
              ? `"Good timing. Looks like tonight’s locker room politics are heating up—what’s our move?"`
              : `"Focused on tonight's APEX card. Speak your mind or step aside."`,
        choices: [
          { id: `tone:respect:${npc.id}`, label: 'Show Respect (+Trust / +Friendship)', tone: 'respect' },
          { id: `tone:negotiate:${npc.id}`, label: 'Negotiate Backstage Pact (+Loyalty)', tone: 'diplomatic' },
          { id: `tone:ask_help:${npc.id}`, label: 'Ask for Ringside Backup (Needs Trust)', tone: 'diplomatic' },
          { id: `tone:apologize:${npc.id}`, label: 'Apologize & Lower Tension (-Resentment)', tone: 'respect' },
          { id: `tone:argue:${npc.id}`, label: 'Argue & Confront (+Rivalry)', tone: 'aggressive' },
          { id: `tone:lie:${npc.id}`, label: 'Spread Locker Room Bluff (Risky)', tone: 'secret' },
          { id: `tone:reveal_secret:${npc.id}`, label: 'Leverage Their Hidden Secret', tone: 'secret' },
          { id: `tone:challenge:${npc.id}`, label: 'Challenge to Official Match', tone: 'book' },
          { id: `brawl_${npc.id}`, label: 'Start Backstage Brawl Now!', tone: 'brawl' },
          { id: 'close', label: 'Walk Away', tone: 'neutral' },
        ],
      };
    }
    this.emitSnapshot();
  }

  private openInterviewDialogue(): void {
    const topRivalId =
      [...this.rivalries.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'apex_challenger';
    const rivalName = getWrestlerProfile(topRivalId).name;
    this.dialogue = {
      speakerId: 'interviewer',
      speakerName: 'Broadcast Desk',
      speakerRole: 'Live Backstage Mic',
      roomName: 'Interview Area',
      text: `"We're live backstage! What is your message to ${rivalName} and the APEX Universe tonight?"`,
      choices: [
        { id: `promo_call_${topRivalId}`, label: `Call Out ${rivalName} (+Heat)`, tone: 'aggressive' },
        { id: 'promo_fans', label: 'Thank the Fans (Boost Morale & Honor)', tone: 'respect' },
        { id: 'close', label: 'End Interview', tone: 'neutral' },
      ],
    };
    this.emitSnapshot();
  }

  private tryEnterArenaFromGorilla(): void {
    const activeMatch = this.bookedMatches.find((m) => m.status === 'booked');
    if (!activeMatch) {
      this.dialogue = {
        speakerId: 'stage_manager',
        speakerName: 'Gorilla Stage Director',
        speakerRole: 'Entrance Prep (Gorilla)',
        roomName: 'Entrance Prep (Gorilla)',
        text: 'No match is officially booked yet! Visit the Match-Booking Office (or accept an offer right now) before walking out.',
        choices: [
          { id: 'gm_open_booking', label: 'Open Match Booking Terminal', tone: 'book' },
          { id: 'close', label: 'Stay Backstage', tone: 'neutral' },
        ],
      };
      this.emitSnapshot();
      return;
    }

    this.clearNPCs();
    this.dialogue = null;
    this.bookingPanelOpen = false;
    this.activeBrawlContext = false;
    this.dropCarriedPropSilently();
    this.combat.startExhibitionMatch(
      this.playerId,
      activeMatch.opponentId,
      activeMatch.matchType,
      true,
      this.trainingBoostHp,
    );
    this.emitSnapshot();
  }

  public handleDialogueChoice(choiceId: string): void {
    if (choiceId === 'close') {
      this.dialogue = null;
      this.emitSnapshot();
      return;
    }

    if (choiceId === 'gm_open_booking') {
      this.dialogue = null;
      this.bookingPanelOpen = true;
      this.emitSnapshot();
      return;
    }

    if (choiceId === 'gm_title_shot') {
      const challenger = WRESTLER_ROSTER.find((w) => w.id !== this.playerId) ?? WRESTLER_ROSTER[0];
      if (this.wins >= 1 || this.contenderRank <= 2) {
        const titleCard: BookedMatch = {
          id: `title_w${this.week}_${Date.now()}`,
          week: this.week,
          opponentId: challenger.id,
          opponentName: challenger.name,
          matchType: 'championship',
          titleOnTheLine: true,
          status: 'booked',
        };
        this.bookedMatches = this.bookedMatches.map((m) =>
          m.status === 'booked' ? { ...m, status: 'offered' } : m,
        );
        this.bookedMatches.unshift(titleCard);
        this.dialogue = {
          speakerId: GM_PROFILE.id,
          speakerName: GM_PROFILE.name,
          speakerRole: 'General Manager',
          roomName: 'GM Office',
          text: `You proved yourself. APEX Championship Match vs ${challenger.name} is OFFICIAL! Head to Entrance Prep (Gorilla) when ready.`,
          choices: [{ id: 'close', label: 'Head to Gorilla', tone: 'neutral' }],
        };
      } else {
        this.dialogue = {
          speakerId: GM_PROFILE.id,
          speakerName: GM_PROFILE.name,
          speakerRole: 'General Manager',
          roomName: 'GM Office',
          text: 'Win at least 1 scheduled match first to earn a Championship Main Event contract.',
          choices: [
            { id: 'gm_open_booking', label: 'View Available Cards', tone: 'book' },
            { id: 'close', label: 'Understood', tone: 'neutral' },
          ],
        };
      }
      this.emitSnapshot();
      return;
    }

    if (choiceId.startsWith('tone:')) {
      const [, toneRaw, targetId] = choiceId.split(':');
      const tone = toneRaw as DialogueTone;
      const result = this.memoryEngine.evaluateDialogueTone(targetId, tone, this.week);
      const nextRel = this.memoryEngine.getRelationship(targetId);
      this.rivalries.set(targetId, nextRel.rivalry);

      if (tone === 'respect' || tone === 'apologize') {
        this.honorScore = Math.min(100, this.honorScore + 6);
      } else if (tone === 'lie' || tone === 'threaten' || tone === 'reveal_secret') {
        this.ruthlessScore = Math.min(100, this.ruthlessScore + 8);
      }

      // Check side mission progress (Locker Room Alliance)
      const allyMission = this.missions.find((m) => m.id === 'm_side_ally' && !m.completed);
      if (allyMission && (nextRel.trust >= 65 || tone === 'ask_help')) {
        allyMission.currentStage = 2;
        allyMission.completed = true;
        this.trainingBoostHp = Math.min(35, this.trainingBoostHp + 15);
      }

      if (result.triggerBrawl) {
        this.dialogue = null;
        this.launchBackstageBrawl(targetId);
        return;
      }

      if (tone === 'challenge') {
        this.dialogue = null;
        this.bookCustomMatch(targetId, 'no_dq');
        this.inspectModal = {
          title: 'Challenge Signed!',
          subtitle: getWrestlerProfile(targetId).name,
          body: result.replyText,
        };
        this.emitSnapshot();
        return;
      }

      this.dialogue = {
        speakerId: targetId,
        speakerName: getWrestlerProfile(targetId).name,
        speakerRole: `Reaction · Rivalry ${nextRel.rivalry}% · Trust ${nextRel.trust}%`,
        roomName: this.worldManager.getLocationMeta().name,
        text: result.replyText,
        choices: [{ id: 'close', label: 'Continue', tone: 'neutral' }],
      };
      this.emitSnapshot();
      return;
    }

    if (choiceId.startsWith('promo_call_')) {
      const id = choiceId.replace('promo_call_', '');
      const nextHeat = Math.min(100, (this.rivalries.get(id) ?? 25) + 25);
      this.rivalries.set(id, nextHeat);
      this.memoryEngine.applyRelationshipDelta(
        id,
        { rivalry: 18, respect: 4 },
        this.week,
        `Called out ${getWrestlerProfile(id).name} on live broadcast mic.`,
        'dialogue',
      );
      this.completeTimedPromoMission();
      this.dialogue = null;
      this.emitSnapshot();
      return;
    }

    if (choiceId === 'promo_fans') {
      this.trainingBoostHp = Math.min(35, this.trainingBoostHp + 5);
      this.honorScore = Math.min(100, this.honorScore + 8);
      this.completeTimedPromoMission();
      this.dialogue = null;
      this.emitSnapshot();
      return;
    }

    if (choiceId.startsWith('brawl_')) {
      const id = choiceId.replace('brawl_', '');
      this.dialogue = null;
      this.launchBackstageBrawl(id);
    }
  }

  private completeTimedPromoMission(): void {
    const m = this.missions.find((x) => x.id === 'm_timed_promo' && !x.completed && !x.failed);
    if (m) {
      m.currentStage = 1;
      m.completed = true;
    }
  }

  public launchBackstageBrawl(opponentId: string): void {
    const pos = this.combat.player?.position.clone() ?? new THREE.Vector3(0, 0.01, -44.5);
    this.clearNPCs();
    this.bookingPanelOpen = false;
    this.dialogue = null;
    this.activeBrawlContext = true;
    this.ruthlessScore = Math.min(100, this.ruthlessScore + 10);
    this.dropCarriedPropSilently();
    this.combat.startBackstageBrawl(this.playerId, opponentId, pos, this.trainingBoostHp);
    this.emitSnapshot();
  }

  public bookCustomMatch(opponentId: string, matchType: MatchType, existingCardId?: string): void {
    const opp = getWrestlerProfile(opponentId);
    this.bookedMatches = this.bookedMatches.map((m) =>
      m.status === 'booked' ? { ...m, status: 'offered' } : m,
    );

    if (existingCardId) {
      this.bookedMatches = this.bookedMatches.map((m) =>
        m.id === existingCardId ? { ...m, status: 'booked', matchType } : m,
      );
    } else {
      this.bookedMatches.unshift({
        id: `match_w${this.week}_${Date.now()}`,
        week: this.week,
        opponentId: opp.id,
        opponentName: opp.name,
        matchType,
        titleOnTheLine: matchType === 'championship',
        status: 'booked',
      });
    }
    const mainM = this.missions.find((m) => m.id === 'm_main_championship');
    if (mainM && mainM.currentStage === 0) {
      mainM.currentStage = 1;
    }
    this.bookingPanelOpen = false;
    this.emitSnapshot();
  }

  public setBookingPanelOpen(open: boolean): void {
    this.bookingPanelOpen = open;
    this.emitSnapshot();
  }

  // Phone System Actions
  public markPhoneMessageRead(id: string): void {
    this.phoneMessages = this.phoneMessages.map((m) => (m.id === id ? { ...m, read: true } : m));
    this.emitSnapshot();
  }

  public replyToPhoneMessage(messageId: string, replyId: string): void {
    const msg = this.phoneMessages.find((m) => m.id === messageId);
    if (!msg || !msg.replyOptions) return;
    const opt = msg.replyOptions.find((r) => r.id === replyId);
    if (!opt) return;

    msg.read = true;
    msg.replied = true;
    msg.body = `${msg.body}\n\n[YOU REPLIED]: "${opt.label}"\n[${msg.senderName}]: ${opt.responseText}`;

    if (opt.relationshipDelta && msg.senderId !== 'anonymous') {
      const next = this.memoryEngine.applyRelationshipDelta(
        msg.senderId,
        opt.relationshipDelta,
        this.week,
        `Replied to ${msg.senderName}'s phone message (${opt.tone}).`,
        'dialogue',
      );
      this.rivalries.set(msg.senderId, next.rivalry);
    }
    this.emitSnapshot();
  }

  // Playable Story Episodes & APEX Story Creator Cinematics
  public playStoryEpisode(episodeId: string, overrideEpisode?: StoryEpisodeDef): void {
    const ep = overrideEpisode ?? getAllStoryEpisodes().find((e) => e.id === episodeId);
    if (!ep) return;

    this.active = true;
    this.dialogue = null;
    this.inspectModal = null;
    this.moralChoiceModal = null;
    this.bookingPanelOpen = false;
    this.pendingEpisodeEnding = ep.endingSummary;

    void this.worldManager.switchZone(ep.zone).then((zoneSpawn) => {
      this.clearNPCs();
      this.npcGroup.visible = true;

      const anchor =
        ep.zone === 'arena_backstage' && ep.roomId
          ? BACKSTAGE_ROOMS.find((r) => r.id === ep.roomId)?.spawnPoint.clone() ??
            new THREE.Vector3(0, 0.01, -44)
          : zoneSpawn.clone();

      this.combat.enterBackstageRoam(this.playerId, anchor, this.trainingBoostHp);
      const actorsMap = new Map<string, WrestlerActor>();
      if (this.combat.player) {
        this.combat.player.position.set(anchor.x - 0.9, anchor.y, anchor.z + 0.6);
        this.combat.player.rotationY = Math.PI * 0.35;
        actorsMap.set(this.playerId, this.combat.player);
      }

      const otherCast = ep.castIds.filter((id) => id !== this.playerId);
      otherCast.forEach((castId, idx) => {
        const profile = getWrestlerProfile(castId);
        const actor = new WrestlerActor(
          profile,
          `cine_${castId}`,
          this.assetManager,
          this.textures.contactShadowMap,
        );
        actor.insideRing = false;
        actor.position.set(anchor.x + 1.1 + idx * 1.1, anchor.y, anchor.z - 0.4);
        actor.rotationY = -Math.PI * 0.65;
        actor.update(0.016);
        this.npcGroup.add(actor.group);
        this.npcs.push({
          id: profile.id,
          profile,
          zone: ep.zone,
          roomId: ep.roomId,
          actor,
          roleLabel: 'Story Cast',
          activity: ep.title,
        });
        actorsMap.set(castId, actor);
      });

      const primaryTarget = otherCast[0] ?? WRESTLER_ROSTER[1].id;

      this.cinematic.startSequence(
        ep.title,
        ep.shots,
        actorsMap,
        () => this.emitSnapshot(),
        () => {
          if (ep.decisions.length > 0) {
            this.moralChoiceModal = {
              episodeTitle: ep.title,
              prompt: ep.decisionPrompt,
              targetActorId: primaryTarget,
              options: ep.decisions,
            };
          } else {
            this.inspectModal = {
              title: ep.title,
              subtitle: 'Episode Complete',
              body: ep.endingSummary,
            };
          }
          this.emitSnapshot();
        },
      );
      this.emitSnapshot();
    });
  }

  public chooseMoralDecision(decisionId: string): void {
    if (!this.moralChoiceModal) return;
    const modal = this.moralChoiceModal;
    const branch: StoryDecisionBranch | undefined = modal.options.find((o) => o.id === decisionId);
    this.moralChoiceModal = null;
    if (!branch) {
      this.emitSnapshot();
      return;
    }

    if (branch.moralAlignment === 'honorable') {
      this.honorScore = Math.min(100, this.honorScore + 15);
    } else if (branch.moralAlignment === 'ruthless') {
      this.ruthlessScore = Math.min(100, this.ruthlessScore + 18);
    }

    const targetId = branch.targetActorId ?? modal.targetActorId;
    if (branch.relationshipDelta) {
      const next = this.memoryEngine.applyRelationshipDelta(
        targetId,
        branch.relationshipDelta,
        this.week,
        `${modal.episodeTitle}: ${branch.label}`,
        'moral',
      );
      this.rivalries.set(targetId, next.rivalry);
    }

    if (branch.launchBrawl) {
      this.launchBackstageBrawl(targetId);
      return;
    }

    if (branch.launchMatchType) {
      this.clearNPCs();
      this.combat.startPPVMatch({
        wrestlerIds: [this.playerId, targetId],
        matchType: branch.launchMatchType,
        ppvEventId: 'apex_wrestlemania',
        playEntrances: true,
        playerHpBonus: this.trainingBoostHp,
      });
      this.emitSnapshot();
      return;
    }

    this.inspectModal = {
      title: modal.episodeTitle,
      subtitle: `${branch.moralAlignment.toUpperCase()} CHOICE`,
      body: `${branch.consequenceText}${this.pendingEpisodeEnding ? `\n\n${this.pendingEpisodeEnding}` : ''}`,
    };
    this.pendingEpisodeEnding = null;
    this.emitSnapshot();
  }

  public evaluateStoryEnding(): void {
    const allies: string[] = [];
    const rivals: string[] = [];
    for (const [id, axes] of this.memoryEngine.relationships.entries()) {
      const name = getWrestlerProfile(id).name;
      if (axes.trust >= 62 || axes.friendship >= 62) allies.push(name);
      if (axes.rivalry >= 60 || axes.resentment >= 55) rivals.push(name);
    }

    let title = 'The Contender’s Road';
    let alignmentLabel = 'Balanced Competitor';
    let summary =
      'You balanced locker room respect with ruthless ring grit, carving a memorable run through APEX Wrestling.';

    if (this.contenderRank <= 1 && this.honorScore >= this.ruthlessScore) {
      title = 'The Emerald Peoples’ Champion';
      alignmentLabel = 'Honorable Main Eventer';
      summary =
        'By winning cleanly and honoring backstage alliances, you captured the APEX Championship with the locker room behind you.';
    } else if (this.ruthlessScore >= 55) {
      title = 'Reign of Ruthless Ambition';
      alignmentLabel = 'Relentless Heel Ruler';
      summary =
        'Through parking lot brawls, exposed secrets, and fierce mind games, you seized control of APEX through fear and dominance.';
    }

    this.endingSummary = {
      title,
      alignmentLabel,
      summary,
      wins: this.wins,
      losses: this.losses,
      honorScore: this.honorScore,
      ruthlessScore: this.ruthlessScore,
      keyAllies: allies,
      keyRivals: rivals,
    };
    this.emitSnapshot();
  }

  public closeEndingSummary(): void {
    this.endingSummary = null;
    this.emitSnapshot();
  }

  public recordMatchOutcome(winnerId: string, loserId: string): void {
    if (!this.active) return;

    const won = winnerId === this.playerId;
    const wasBrawl = this.activeBrawlContext;
    this.activeBrawlContext = false;

    if (won) {
      this.wins += 1;
      this.contenderRank = Math.max(1, this.contenderRank - 1);
    } else {
      this.losses += 1;
    }

    const otherId = won ? loserId : winnerId;
    this.memoryEngine.applyRelationshipDelta(
      otherId,
      {
        rivalry: 16,
        respect: won ? 8 : 4,
        resentment: won ? 10 : 2,
      },
      this.week,
      won
        ? `Defeated ${getWrestlerProfile(otherId).name} in ${wasBrawl ? 'a heated brawl' : 'sanctioned action'}.`
        : `Fell short against ${getWrestlerProfile(otherId).name}.`,
      wasBrawl ? 'brawl' : 'match',
    );
    this.rivalries.set(otherId, this.memoryEngine.getRelationship(otherId).rivalry);

    // Security & Medical Intervention after Backstage Brawls!
    if (wasBrawl) {
      if (!won) {
        const selfDossier = this.memoryEngine.dossiers.get(this.playerId);
        if (selfDossier) {
          selfDossier.status = 'injured';
          selfDossier.injuryWeeksRemaining = 1;
        }
        this.phoneMessages.unshift({
          id: `msg_med_${Date.now()}`,
          week: this.week,
          senderId: 'trainer',
          senderName: 'APEX Medical Staff',
          category: 'medical_alert',
          subject: 'Post-Brawl Medical Evaluation',
          body: 'Arena Security broke up the brawl and medics placed you on precautionary watch. Visit Medical Room or APEX General Hospital to clear your status.',
          read: false,
          replied: false,
        });
      } else {
        const rivalDossier = this.memoryEngine.dossiers.get(otherId);
        if (rivalDossier) {
          rivalDossier.status = 'injured';
          rivalDossier.injuryWeeksRemaining = 1;
        }
        this.phoneMessages.unshift({
          id: `msg_sec_${Date.now()}`,
          week: this.week,
          senderId: GM_PROFILE.id,
          senderName: GM_PROFILE.name,
          category: 'gm_alert',
          subject: 'Security Intervention & Final Warning',
          body: `Arena Security intervened in your backstage brawl with ${getWrestlerProfile(otherId).name}. Keep it inside the ring or face suspension!`,
          read: false,
          replied: false,
        });
      }
    }

    const booked = this.bookedMatches.find((m) => m.status === 'booked' && m.opponentId === otherId);
    if (booked) {
      booked.status = 'completed';
      booked.winnerId = winnerId;
    }

    const mainM = this.missions.find((m) => m.id === 'm_main_championship');
    if (mainM && won) {
      mainM.currentStage = this.contenderRank <= 1 ? 3 : 2;
      if (this.contenderRank <= 1) mainM.completed = true;
    }

    this.week += 1;

    // Heal 1-week injuries when advancing week & fail expired timed missions
    for (const dossier of this.memoryEngine.dossiers.values()) {
      if (dossier.injuryWeeksRemaining > 0) {
        dossier.injuryWeeksRemaining -= 1;
        if (dossier.injuryWeeksRemaining === 0 && dossier.status === 'injured') {
          dossier.status = 'active';
        }
      }
    }
    for (const m of this.missions) {
      if (!m.completed && m.expiresAtWeek && this.week > m.expiresAtWeek) {
        m.failed = true;
      }
    }

    const nextRival =
      WRESTLER_ROSTER.find((w) => w.id !== this.playerId && w.id !== otherId) ??
      getWrestlerProfile(otherId);
    this.bookedMatches.unshift({
      id: `card_w${this.week}_${Date.now()}`,
      week: this.week,
      opponentId: nextRival.id,
      opponentName: nextRival.name,
      matchType: this.contenderRank <= 1 ? 'championship' : 'steel_cage',
      titleOnTheLine: this.contenderRank <= 1,
      status: 'offered',
    });

    this.emitSnapshot();
  }

  public update(dt: number): void {
    this.registry.update(dt);

    if (this.cinematic.isActive()) {
      this.cinematic.update(dt);
    }

    if (!this.active) return;

    for (const npc of this.npcs) {
      npc.actor.update(dt);
    }

    if (this.vehicles.activeVehicle && this.combat.player) {
      this.vehicles.getDriverSeatWorldPosition(_seatTmp);
      this.combat.player.position.copy(_seatTmp);
      this.combat.player.rotationY = this.vehicles.activeVehicle.rotationY;
      this.vehicleHudThrottle += dt;
      if (this.vehicleHudThrottle >= 0.08) {
        this.vehicleHudThrottle = 0;
        this.emitSnapshot();
      }
    }

    if (this.combat.phase === 'backstage' && this.combat.player && !this.cinematic.isActive()) {
      const room =
        this.worldManager.activeZone === 'arena_backstage'
          ? this.backstage.getRoomAt(this.combat.player.position.x, this.combat.player.position.z)
          : null;
      const near = this.getNearbyInteraction();
      const roomChanged = (room?.id ?? null) !== this.lastRoomId;
      const nearChanged = (near?.id ?? null) !== this.lastNearbyId;
      const zoneChanged = this.worldManager.activeZone !== this.lastZoneId;
      if (roomChanged || nearChanged || zoneChanged) {
        this.lastRoomId = room?.id ?? null;
        this.lastNearbyId = near?.id ?? null;
        this.lastZoneId = this.worldManager.activeZone;
        this.emitSnapshot();
      }
    }
  }

  public getSnapshot(): StorySnapshot {
    const playerPos = this.combat.player?.position;
    const activeZone = this.worldManager.activeZone;
    const currentRoom =
      activeZone === 'arena_backstage' && playerPos
        ? this.backstage.getRoomAt(playerPos.x, playerPos.z)
        : null;
    const activeBookedMatch = this.bookedMatches.find((m) => m.status === 'booked') ?? null;

    let objectiveText =
      activeZone === 'arena_backstage'
        ? 'Roam 15 Backstage rooms, talk to superstars, check Phone/Missions, or exit Loading Zone.'
        : `Explore ${this.worldManager.getLocationMeta(activeZone).name} or interact with NPCs & Garage vehicles.`;

    if (activeBookedMatch && activeZone === 'arena_backstage') {
      objectiveText = `Walk to Entrance Prep (Gorilla) & use the Cue Console to face ${activeBookedMatch.opponentName}.`;
    }

    const dossiers = [...this.memoryEngine.dossiers.values()];
    const relationships = [...this.memoryEngine.relationships.entries()].map(([id, axes]) => ({
      id,
      name: getWrestlerProfile(id).name,
      axes,
    }));

    return {
      active: this.active,
      playerId: this.playerId,
      playerName: getWrestlerProfile(this.playerId).name,
      week: this.week,
      wins: this.wins,
      losses: this.losses,
      trainingBoostHp: this.trainingBoostHp,
      contenderRank: this.contenderRank,
      honorScore: this.honorScore,
      ruthlessScore: this.ruthlessScore,
      phaseOfDay: this.scheduleAI.phaseOfDay,
      activeZone,
      currentRoom,
      objectiveText,
      rivalries: [...this.rivalries.entries()].map(([wrestlerId, heat]) => ({
        wrestlerId,
        name: getWrestlerProfile(wrestlerId).name,
        heat,
      })),
      dossiers,
      relationships,
      memories: [...this.memoryEngine.memories],
      phoneMessages: [...this.phoneMessages],
      unreadPhoneCount: this.phoneMessages.filter((m) => !m.read).length,
      missions: [...this.missions],
      cinematicState: this.cinematic.getState(),
      moralChoiceModal: this.moralChoiceModal,
      endingSummary: this.endingSummary,
      bookedMatches: [...this.bookedMatches],
      activeBookedMatch,
      nearbyInteraction: this.getNearbyInteraction(),
      carriedPropLabel: this.carriedProp?.label ?? null,
      vehicleHud: this.vehicles.getHUDState(playerPos),
      dialogue: this.dialogue,
      inspectModal: this.inspectModal,
      bookingPanelOpen: this.bookingPanelOpen,
      npcs: this.npcs.map((n) => ({
        id: n.id,
        name: n.profile.name,
        zone: n.zone,
        roomId: n.roomId,
        roleLabel: n.roleLabel,
        activity: n.activity,
      })),
    };
  }

  public emitSnapshot(): void {
    this.onSnapshot?.(this.getSnapshot());
  }

  public dispose(): void {
    this.clearNPCs();
  }
}
