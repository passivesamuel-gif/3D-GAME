import { THREE } from '../engine';
import { ARENA_CONSTANTS, ARENA_COORDINATES, RingSide } from '../arena/arenaConfig';
import { CrowdController } from '../arena/buildCrowd';
import {
  MatchPropResources,
  buildAFrameLadderAsset,
  buildSteelCageAsset,
} from '../arena/buildMatchProps';
import {
  UNDER_RING_WEAPON_CATALOG,
  WeaponEntity,
  WeaponKind,
  WeaponsController,
} from '../arena/buildWeapons';
import { ArenaMaterials } from '../arena/materials';
import { getPPVEventById } from '../arena/ppvEvents';
import { ArenaTextures } from '../arena/textures';
import { AssetManager } from '../assetSystem/AssetManager';
import { BackstageSystem } from '../backstage/buildBackstage';
import {
  REFEREE_PROFILE,
  WRESTLER_ROSTER,
  WrestlerProfile,
  getWrestlerProfile,
} from '../entrances/wrestlerProfiles';
import { TitantronManager } from '../titantron/TitantronManager';
import { WrestlerActor, getArenaGroundHeightAt } from './WrestlerActor';

export type MatchType =
  | 'singles'
  | 'championship'
  | 'no_dq'
  | 'falls_count_anywhere'
  | 'triple_threat'
  | 'fatal_four_way'
  | 'tag_team'
  | 'steel_cage'
  | 'ladder'
  | 'elimination_chamber';

export interface MatchTypeDef {
  id: MatchType;
  label: string;
  description: string;
  minWrestlers: number;
  maxWrestlers: number;
}

export const MATCH_TYPE_DEFS: MatchTypeDef[] = [
  {
    id: 'singles',
    label: 'Singles Match',
    description: 'Standard 1v1 in-ring pinfall rules',
    minWrestlers: 2,
    maxWrestlers: 2,
  },
  {
    id: 'championship',
    label: 'Championship Main Event',
    description: 'High-stakes title bout under PLE lighting',
    minWrestlers: 2,
    maxWrestlers: 2,
  },
  {
    id: 'no_dq',
    label: 'No Disqualification',
    description: 'Under-ring steel chairs, kendo sticks & tables legal',
    minWrestlers: 2,
    maxWrestlers: 2,
  },
  {
    id: 'falls_count_anywhere',
    label: 'Falls Count Anywhere',
    description: 'Pin opponents in ring, ramp, or ringside',
    minWrestlers: 2,
    maxWrestlers: 2,
  },
  {
    id: 'triple_threat',
    label: 'Triple Threat',
    description: '3-way No-DQ clash — first pinfall wins',
    minWrestlers: 3,
    maxWrestlers: 3,
  },
  {
    id: 'fatal_four_way',
    label: 'Fatal 4-Way',
    description: '4 superstars battle simultaneously inside the ring',
    minWrestlers: 4,
    maxWrestlers: 4,
  },
  {
    id: 'tag_team',
    label: 'Tag Team (2v2)',
    description: 'Two teams of two collide — pin either rival to win',
    minWrestlers: 4,
    maxWrestlers: 4,
  },
  {
    id: 'steel_cage',
    label: 'Steel Cage Match',
    description: 'Pin inside the steel enclosure or escape over top [E]',
    minWrestlers: 2,
    maxWrestlers: 4,
  },
  {
    id: 'ladder',
    label: 'Ladder Match',
    description: 'Climb center ladder [E] to unhook the championship gold',
    minWrestlers: 2,
    maxWrestlers: 4,
  },
  {
    id: 'elimination_chamber',
    label: 'Elimination Chamber',
    description: '4-6 superstar steel dome survival — last standing wins',
    minWrestlers: 4,
    maxWrestlers: 6,
  },
];

export type GameModePhase = 'inspector' | 'entrance' | 'match' | 'backstage' | 'brawl';

export interface CombatInputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  punch: boolean;
  kick: boolean;
  grapple: boolean;
  weaponAction: boolean;
  pin: boolean;
  finisher: boolean;
  taunt: boolean;
}

export interface EntranceSequenceState {
  active: boolean;
  wrestlerId: string;
  wrestlerName: string;
  nickname: string;
  stage: 'gorilla' | 'ramp' | 'ringside' | 'ring_pose';
  progress: number;
  opponentId: string;
  matchType: MatchType;
}

export interface PPVMatchStartOptions {
  wrestlerIds: string[];
  matchType: MatchType;
  ppvEventId: string;
  playEntrances?: boolean;
  playerHpBonus?: number;
  includeInRingAnnounceTable?: boolean;
}

export interface CombatHUDState {
  phase: GameModePhase;
  matchType: MatchType;
  ppvEventName: string;
  participantCount: number;
  ladderProgress: number;
  specialPrompt: string | null;
  matchTimer: number;
  pinCount: number;
  pinActive: boolean;
  winnerName: string | null;
  bannerText: string | null;
  player: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    stamina: number;
    momentum: number;
    heldWeaponLabel: string | null;
    nearbyWeaponLabel: string | null;
    nearUnderRingStash: boolean;
    canEnterExitRing: boolean;
  } | null;
  opponent: {
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    stamina: number;
    momentum: number;
    heldWeaponLabel: string | null;
  } | null;
  extraOpponents: Array<{
    id: string;
    name: string;
    hp: number;
    maxHp: number;
    team: number;
    eliminated: boolean;
  }>;
  entrance: EntranceSequenceState | null;
}

export interface CombatDependencies {
  scene: THREE.Scene;
  assetManager: AssetManager;
  textures: ArenaTextures;
  materials: ArenaMaterials;
  propResources: MatchPropResources;
  weapons: WeaponsController;
  backstage: BackstageSystem;
  crowd: CrowdController;
  titantron: TitantronManager;
  deformRope: (side: RingSide, level: number, t: number, impulse: THREE.Vector3) => void;
  setWrestlerLightingTint?: (colorHex: number | null) => void;
  applyPPVEvent?: (ppvId: string) => void;
  isExternalZone?: () => boolean;
  resolveExternalMovement?: (pos: THREE.Vector3, radius: number) => void;
  onPhaseChange?: (phase: GameModePhase) => void;
  onMatchEnded?: (winnerId: string, loserId: string, matchType: MatchType) => void;
  onHUDUpdate?: (snapshot: CombatHUDState) => void;
  onOpenUnderRingPicker?: () => void;
}

const _tmpVec = new THREE.Vector3();
const _dirVec = new THREE.Vector3();

export class CombatEngine {
  private readonly deps: CombatDependencies;
  public readonly actorsGroup = new THREE.Group();
  public readonly matchStructuresGroup = new THREE.Group();

  public phase: GameModePhase = 'inspector';
  public matchType: MatchType = 'singles';
  public ppvEventId = 'apex_weekly';
  public ppvEventName = 'Monday Night APEX';

  public player: WrestlerActor | null = null;
  public opponent: WrestlerActor | null = null;
  public extraActors: WrestlerActor[] = [];
  public referee: WrestlerActor | null = null;

  private teamByActorId = new Map<string, number>();
  private eliminatedIds = new Set<string>();
  private structureGeometries: THREE.BufferGeometry[] = [];
  private structureMaterials: THREE.Material[] = [];
  private beltRewardMesh: THREE.Group | null = null;
  private cageDoorPivot: THREE.Group | null = null;
  private ladderProgress = 0;

  public onUnderRingPickerRequest?: () => void;

  public entrance: EntranceSequenceState | null = null;
  private matchTimer = 0;
  private pinCount = 0;
  private pinTimer = 0;
  private pinInitiator: WrestlerActor | null = null;
  private pinTarget: WrestlerActor | null = null;
  private winnerName: string | null = null;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private aiDecisionTimers = new Map<string, number>();
  private hudThrottleTimer = 0;
  private entranceStageTimer = 0;
  private skipRequested = false;

  public readonly input: CombatInputState = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    punch: false,
    kick: false,
    grapple: false,
    weaponAction: false,
    pin: false,
    finisher: false,
    taunt: false,
  };

  private readonly edgeLatch = {
    punch: false,
    kick: false,
    grapple: false,
    weaponAction: false,
    pin: false,
    finisher: false,
    taunt: false,
  };

  constructor(deps: CombatDependencies) {
    this.deps = deps;
    this.actorsGroup.name = 'GameplayActors';
    this.matchStructuresGroup.name = 'MatchStipulationStructures';
    this.deps.scene.add(this.actorsGroup);
    this.deps.scene.add(this.matchStructuresGroup);
  }

  private clearMatchStructures(): void {
    while (this.matchStructuresGroup.children.length > 0) {
      this.matchStructuresGroup.remove(this.matchStructuresGroup.children[0]);
    }
    for (const g of this.structureGeometries) g.dispose();
    for (const m of this.structureMaterials) m.dispose();
    this.structureGeometries = [];
    this.structureMaterials = [];
    this.beltRewardMesh = null;
    this.cageDoorPivot = null;
    this.ladderProgress = 0;
  }

  private buildMatchStructures(type: MatchType, includeInRingAnnounceTable = false): void {
    this.clearMatchStructures();

    if (includeInRingAnnounceTable) {
      this.deps.weapons.spawnFromUnderRing(
        'announce_table',
        new THREE.Vector3(0, ARENA_CONSTANTS.CANVAS_Y, -2.05),
        0,
        'world',
      );
    }

    if (type === 'steel_cage') {
      const cage = buildSteelCageAsset(this.deps.propResources);
      this.cageDoorPivot = cage.doorPivot;
      this.matchStructuresGroup.add(cage.group);
    } else if (type === 'ladder') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.9,
        roughness: 0.2,
        emissive: new THREE.Color(0x92400e),
        emissiveIntensity: 0.35,
      });
      const strapMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.75,
        metalness: 0.1,
      });
      const cableMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.8,
        roughness: 0.3,
      });
      this.structureMaterials.push(goldMat, strapMat, cableMat);

      const cableGeo = new THREE.CylinderGeometry(0.015, 0.015, 5.2, 6);
      const strapGeo = new THREE.BoxGeometry(0.55, 0.16, 0.04);
      const plateGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.045, 16);
      this.structureGeometries.push(cableGeo, strapGeo, plateGeo);

      // Tall 10-step Aluminum A-Frame Ladder at ring center
      const tallLadder = buildAFrameLadderAsset('tall', this.deps.propResources);
      tallLadder.position.set(0, ARENA_CONSTANTS.CANVAS_Y, 0);
      this.matchStructuresGroup.add(tallLadder);

      // Secondary Standard 6-Step A-Frame Ladder at ringside so both sizes are immediately playable
      this.deps.weapons.spawnFromUnderRing(
        'ladder_medium',
        new THREE.Vector3(-4.55, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, -1.9),
        Math.PI / 5,
        'world',
      );

      // Suspended Championship Gold + Cable above ring center
      const cable = new THREE.Mesh(cableGeo, cableMat);
      cable.position.set(0, ARENA_CONSTANTS.CANVAS_Y + 6.9, 0);
      this.matchStructuresGroup.add(cable);

      const beltGroup = new THREE.Group();
      beltGroup.position.set(0, ARENA_CONSTANTS.CANVAS_Y + 4.3, 0);
      const strap = new THREE.Mesh(strapGeo, strapMat);
      const centerPlate = new THREE.Mesh(plateGeo, goldMat);
      centerPlate.rotation.x = Math.PI / 2;
      centerPlate.position.z = 0.025;
      beltGroup.add(strap, centerPlate);
      this.beltRewardMesh = beltGroup;
      this.matchStructuresGroup.add(beltGroup);
    } else if (type === 'elimination_chamber') {
      const darkSteelMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.88,
        roughness: 0.32,
      });
      const chainMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.82,
        roughness: 0.36,
      });
      const podGlassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.26,
        roughness: 0.15,
        metalness: 0.15,
      });
      const podEmissiveMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: new THREE.Color(0x10b981),
        emissiveIntensity: 1.4,
      });
      this.structureMaterials.push(darkSteelMat, chainMat, podGlassMat, podEmissiveMat);

      const ribGeo = new THREE.TorusGeometry(6.0, 0.085, 8, 28, Math.PI);
      const ringCapGeo = new THREE.TorusGeometry(5.95, 0.08, 8, 28);
      const podFrameGeo = new THREE.BoxGeometry(1.15, 2.55, 1.15);
      const podCapGeo = new THREE.BoxGeometry(1.24, 0.12, 1.24);
      this.structureGeometries.push(ribGeo, ringCapGeo, podFrameGeo, podCapGeo);

      const floorBase = ARENA_CONSTANTS.RINGSIDE_FLOOR_Y;
      // Overhead steel ribs intersecting over the ring
      for (let i = 0; i < 6; i++) {
        const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? darkSteelMat : chainMat);
        rib.position.set(0, floorBase + 0.1, 0);
        rib.rotation.y = (i * Math.PI) / 6;
        this.matchStructuresGroup.add(rib);
      }

      // Lower & mid steel perimeter rings
      for (const ry of [2.1, 3.85]) {
        const ring = new THREE.Mesh(ringCapGeo, darkSteelMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, floorBase + ry, 0);
        this.matchStructuresGroup.add(ring);
      }

      // 4 Polycarbonate Corner Pods around ringside
      const podCoords: Array<[number, number]> = [
        [-4.5, -4.5],
        [4.5, -4.5],
        [-4.5, 4.5],
        [4.5, 4.5],
      ];
      for (const [px, pz] of podCoords) {
        const podGlass = new THREE.Mesh(podFrameGeo, podGlassMat);
        podGlass.position.set(px, floorBase + 1.32, pz);
        const podTop = new THREE.Mesh(podCapGeo, darkSteelMat);
        podTop.position.set(px, floorBase + 2.65, pz);
        const podStrip = new THREE.Mesh(podCapGeo, podEmissiveMat);
        podStrip.scale.set(0.92, 0.4, 0.92);
        podStrip.position.set(px, floorBase + 0.08, pz);
        this.matchStructuresGroup.add(podGlass, podTop, podStrip);
      }
    }
  }

  public clearActors(): void {
    for (const actor of [this.player, this.opponent, ...this.extraActors, this.referee]) {
      if (!actor) continue;
      if (actor.heldWeapon) {
        actor.detachWeapon();
      }
      this.actorsGroup.remove(actor.group);
      actor.dispose();
    }
    this.player = null;
    this.opponent = null;
    this.extraActors = [];
    this.referee = null;
    this.teamByActorId.clear();
    this.eliminatedIds.clear();
    this.aiDecisionTimers.clear();
    this.deps.weapons.resetAll();
    this.clearMatchStructures();
  }

  private spawnFighter(profile: WrestlerProfile, slotId: string): WrestlerActor {
    const actor = new WrestlerActor(
      profile,
      slotId,
      this.deps.assetManager,
      this.deps.textures.contactShadowMap,
    );
    this.actorsGroup.add(actor.group);
    return actor;
  }

  private allActiveFighters(): WrestlerActor[] {
    const list: WrestlerActor[] = [];
    if (this.player && !this.eliminatedIds.has(this.player.id)) list.push(this.player);
    if (this.opponent && !this.eliminatedIds.has(this.opponent.id)) list.push(this.opponent);
    for (const a of this.extraActors) {
      if (!this.eliminatedIds.has(a.id)) list.push(a);
    }
    return list;
  }

  private isHostile(a: WrestlerActor, b: WrestlerActor): boolean {
    if (a.id === b.id) return false;
    if (this.eliminatedIds.has(a.id) || this.eliminatedIds.has(b.id)) return false;
    if (this.matchType === 'tag_team') {
      return (this.teamByActorId.get(a.id) ?? 0) !== (this.teamByActorId.get(b.id) ?? 1);
    }
    return true;
  }

  private findNearestHostile(actor: WrestlerActor): WrestlerActor | null {
    let best: WrestlerActor | null = null;
    let bestDist = Infinity;
    for (const cand of this.allActiveFighters()) {
      if (!this.isHostile(actor, cand)) continue;
      const d = actor.position.distanceTo(cand.position);
      if (d < bestDist) {
        bestDist = d;
        best = cand;
      }
    }
    return best;
  }

  /**
   * Starts a full PPV / Exhibition multi-wrestler or 1v1 match with arena theming & structures.
   */
  public startPPVMatch(options: PPVMatchStartOptions): void {
    const {
      wrestlerIds,
      matchType,
      ppvEventId,
      playEntrances = true,
      playerHpBonus = 0,
      includeInRingAnnounceTable = matchType === 'no_dq',
    } = options;

    this.clearActors();
    this.matchType = matchType;
    this.ppvEventId = ppvEventId;
    const ev = getPPVEventById(ppvEventId);
    this.ppvEventName = ev.name;
    this.deps.applyPPVEvent?.(ppvEventId);

    this.winnerName = null;
    this.matchTimer = 0;
    this.pinCount = 0;
    this.pinInitiator = null;
    this.pinTarget = null;
    this.skipRequested = false;

    const matchDef = MATCH_TYPE_DEFS.find((m) => m.id === matchType) ?? MATCH_TYPE_DEFS[0];
    const pickedIds = [...wrestlerIds];
    for (const r of WRESTLER_ROSTER) {
      if (pickedIds.length >= matchDef.minWrestlers) break;
      if (!pickedIds.includes(r.id)) pickedIds.push(r.id);
    }
    while (pickedIds.length < matchDef.minWrestlers) {
      pickedIds.push(WRESTLER_ROSTER[pickedIds.length % WRESTLER_ROSTER.length].id);
    }
    const clampedIds = pickedIds.slice(0, matchDef.maxWrestlers);

    const p1Profile = getWrestlerProfile(clampedIds[0]);
    const p2Profile = getWrestlerProfile(clampedIds[1]);

    this.player = this.spawnFighter(p1Profile, 'match_player');
    this.player.resetStats(playerHpBonus);
    this.teamByActorId.set(this.player.id, 0);

    this.opponent = this.spawnFighter(p2Profile, 'match_opponent');
    this.opponent.resetStats(0);
    this.teamByActorId.set(this.opponent.id, matchType === 'tag_team' ? 0 : 1);

    for (let i = 2; i < clampedIds.length; i++) {
      const prof = getWrestlerProfile(clampedIds[i]);
      const extra = this.spawnFighter(prof, `match_extra_${i}`);
      extra.resetStats(0);
      this.teamByActorId.set(extra.id, matchType === 'tag_team' ? 1 : i);
      this.extraActors.push(extra);
    }

    this.referee = this.spawnFighter(REFEREE_PROFILE, 'match_referee');
    this.referee.insideRing = true;
    this.referee.position.copy(ARENA_COORDINATES.spawns.referee.position);
    this.referee.rotationY = ARENA_COORDINATES.spawns.referee.rotationY;
    this.referee.update(0.016);

    this.buildMatchStructures(matchType, includeInRingAnnounceTable);

    if (playEntrances) {
      this.placeSecondaryParticipantsInRing();
      this.beginWrestlerEntrance(this.player, p2Profile.id, matchType);
    } else {
      this.placeWrestlersInRingStart();
    }
  }

  /**
   * Starts a 1v1 exhibition match (preserved API for Story & quick-launch compatibility).
   */
  public startExhibitionMatch(
    playerId: string,
    opponentId: string,
    matchType: MatchType,
    playEntrances = true,
    playerHpBonus = 0,
  ): void {
    this.startPPVMatch({
      wrestlerIds: [playerId, opponentId],
      matchType,
      ppvEventId: matchType === 'championship' ? 'apex_wrestlemania' : this.ppvEventId || 'apex_weekly',
      playEntrances,
      playerHpBonus,
    });
  }

  private placeSecondaryParticipantsInRing(): void {
    const slots: Array<[number, number, number]> = [
      [1.8, -1.8, -Math.PI * 0.75],
      [-1.8, 1.8, Math.PI * 0.25],
      [1.8, 1.8, -Math.PI * 0.25],
      [-2.1, -2.1, Math.PI * 0.75],
      [0.0, 2.2, Math.PI],
    ];
    const others = [this.opponent, ...this.extraActors].filter((x): x is WrestlerActor => Boolean(x));
    others.forEach((actor, idx) => {
      const [sx, sz, yaw] = slots[idx % slots.length];
      actor.insideRing = true;
      actor.position.set(sx, ARENA_CONSTANTS.CANVAS_Y, sz);
      actor.rotationY = yaw;
      actor.setAction('none', 0);
      actor.update(0.016);
    });
  }

  /**
   * Launches an immediate Backstage Brawl anywhere in the backstage or world zones!
   */
  public startBackstageBrawl(
    playerId: string,
    opponentId: string,
    spawnPos: THREE.Vector3,
    playerHpBonus = 0,
  ): void {
    this.clearActors();
    this.matchType = 'falls_count_anywhere';
    this.winnerName = null;
    this.matchTimer = 0;
    this.pinCount = 0;
    this.pinInitiator = null;
    this.pinTarget = null;

    const p1Profile = getWrestlerProfile(playerId);
    const p2Profile = getWrestlerProfile(opponentId);

    this.player = this.spawnFighter(p1Profile, 'brawl_player');
    this.player.resetStats(playerHpBonus);
    this.player.insideRing = false;
    this.player.position.copy(spawnPos);
    this.player.position.y = getArenaGroundHeightAt(spawnPos.x, spawnPos.z, false);
    this.player.rotationY = 0;
    this.teamByActorId.set(this.player.id, 0);

    this.opponent = this.spawnFighter(p2Profile, 'brawl_opponent');
    this.opponent.insideRing = false;
    this.opponent.position.set(spawnPos.x + 1.8, 0.01, spawnPos.z - 0.5);
    this.deps.backstage.resolveMovementCollision(this.opponent.position, 0.45);
    this.opponent.position.y = getArenaGroundHeightAt(
      this.opponent.position.x,
      this.opponent.position.z,
      false,
    );
    this.opponent.rotationY = -Math.PI / 2;
    this.teamByActorId.set(this.opponent.id, 1);

    this.setPhase('brawl');
    this.showBanner(`BACKSTAGE BRAWL · ${p1Profile.name.toUpperCase()} vs ${p2Profile.name.toUpperCase()}`, 3.2);
    this.deps.crowd.setExcitement(0.65);
    this.deps.titantron.resetToDefaultBranding();
    this.deps.setWrestlerLightingTint?.(null);
    this.emitHUDNow();
  }

  /**
   * Free-roam Story Mode backstage controller.
   */
  public enterBackstageRoam(playerId: string, spawnPos: THREE.Vector3, playerHpBonus = 0): void {
    this.clearActors();
    this.winnerName = null;
    this.pinCount = 0;
    this.pinInitiator = null;
    this.pinTarget = null;

    const p1Profile = getWrestlerProfile(playerId);
    this.player = this.spawnFighter(p1Profile, 'story_player');
    this.player.resetStats(playerHpBonus);
    this.player.insideRing = false;
    this.player.position.copy(spawnPos);
    this.player.position.y = getArenaGroundHeightAt(spawnPos.x, spawnPos.z, false);
    this.player.rotationY = Math.PI;

    this.deps.titantron.resetToDefaultBranding();
    this.deps.setWrestlerLightingTint?.(null);
    this.deps.assetManager.audio.fadeOutChannel('entrance', 0.4);
    this.setPhase('backstage');
    this.emitHUDNow();
  }

  public exitToInspector(): void {
    this.clearActors();
    this.entrance = null;
    this.deps.titantron.resetToDefaultBranding();
    this.deps.setWrestlerLightingTint?.(null);
    this.deps.assetManager.audio.fadeOutChannel('entrance', 0.35);
    this.setPhase('inspector');
    this.emitHUDNow();
  }

  public skipEntrance(): void {
    if (this.phase === 'entrance') {
      this.skipRequested = true;
    }
  }

  private beginWrestlerEntrance(actor: WrestlerActor, opponentId: string, matchType: MatchType): void {
    actor.insideRing = false;
    actor.position.set(0, ARENA_CONSTANTS.STAGE_DECK_Y, -28.6);
    actor.rotationY = 0;
    actor.setAction('entrance_walk', 99);

    this.entranceStageTimer = 0;
    this.entrance = {
      active: true,
      wrestlerId: actor.profile.id,
      wrestlerName: actor.profile.name,
      nickname: actor.profile.nickname,
      stage: 'gorilla',
      progress: 0,
      opponentId,
      matchType,
    };

    this.deps.titantron.activateWrestlerBranding(actor.profile);
    this.deps.setWrestlerLightingTint?.(actor.profile.colors.lightColor);
    this.deps.crowd.setExcitement(actor.profile.entrance.crowdPopIntensity);
    void this.deps.assetManager.audio.play(actor.profile.entrance.musicKey, { fadeInDuration: 0.4 });
    this.deps.assetManager.audio.triggerCrowdEvent('entrance');
    this.showBanner(`MAKING HIS/HER WAY TO THE RING · ${actor.profile.name.toUpperCase()}`, 3.5);
    this.setPhase('entrance');
    this.emitHUDNow();
  }

  private placeWrestlersInRingStart(): void {
    if (!this.player || !this.opponent) return;
    this.entrance = null;

    this.player.insideRing = true;
    this.player.position.copy(ARENA_COORDINATES.spawns.wrestler1.position);
    this.player.rotationY = ARENA_COORDINATES.spawns.wrestler1.rotationY;
    this.player.setAction('none', 0);

    this.placeSecondaryParticipantsInRing();

    this.deps.assetManager.audio.fadeOutChannel('entrance', 1.1);
    this.deps.titantron.resetToDefaultBranding();
    this.deps.setWrestlerLightingTint?.(null);
    this.deps.crowd.setExcitement(0.55);
    void this.deps.assetManager.audio.play('ring_bell_start', {
      position: ARENA_COORDINATES.ring.center,
    });
    this.showBanner(`${this.ppvEventName.toUpperCase()} · BELL HAS RUNG`, 2.6);
    this.setPhase('match');
    this.emitHUDNow();
  }

  private setPhase(next: GameModePhase): void {
    this.phase = next;
    this.deps.onPhaseChange?.(next);
  }

  private showBanner(text: string, duration = 2.4): void {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  public update(dt: number): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = null;
    }

    if (this.beltRewardMesh) {
      this.beltRewardMesh.rotation.y += dt * 1.15;
    }

    if (this.phase === 'entrance') {
      this.updateEntrance(dt);
    } else if (this.phase === 'backstage') {
      this.updateBackstageRoam(dt);
    } else if (this.phase === 'match' || this.phase === 'brawl') {
      this.matchTimer += dt;
      this.updateCombat(dt);
    }

    this.player?.update(dt);
    this.opponent?.update(dt);
    for (const extra of this.extraActors) {
      extra.update(dt);
    }
    this.referee?.update(dt);
    this.deps.backstage.updateProps(dt);

    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.08 && this.phase !== 'inspector') {
      this.hudThrottleTimer = 0;
      this.emitHUDNow();
    }
  }

  private updateEntrance(dt: number): void {
    if (!this.player || !this.entrance) return;

    if (this.skipRequested) {
      this.skipRequested = false;
      this.placeWrestlersInRingStart();
      return;
    }

    const activeActor = this.player;
    const speed = activeActor.profile.entrance.walkSpeed;
    this.entranceStageTimer += dt;

    if (this.entrance.stage === 'gorilla') {
      activeActor.position.z = Math.min(-23.8, activeActor.position.z + speed * dt);
      activeActor.position.y = getArenaGroundHeightAt(activeActor.position.x, activeActor.position.z, false);
      if (activeActor.position.z >= -23.9) {
        this.entrance.stage = 'ramp';
        this.entranceStageTimer = 0;
      }
    } else if (this.entrance.stage === 'ramp') {
      activeActor.position.z = Math.min(-5.6, activeActor.position.z + speed * 1.15 * dt);
      activeActor.position.y = getArenaGroundHeightAt(activeActor.position.x, activeActor.position.z, false);
      if (activeActor.position.z >= -5.65) {
        this.entrance.stage = 'ringside';
        this.entranceStageTimer = 0;
      }
    } else if (this.entrance.stage === 'ringside') {
      const targetX = -1.6;
      const targetZ = 0;
      _dirVec.set(targetX - activeActor.position.x, 0, targetZ - activeActor.position.z);
      const dist = _dirVec.length();
      if (dist > 0.25) {
        _dirVec.normalize();
        activeActor.position.x += _dirVec.x * speed * 1.15 * dt;
        activeActor.position.z += _dirVec.z * speed * 1.15 * dt;
        activeActor.rotationY = Math.atan2(_dirVec.x, _dirVec.z);
        activeActor.insideRing =
          Math.abs(activeActor.position.x) < 3.25 && Math.abs(activeActor.position.z) < 3.25;
        activeActor.position.y = getArenaGroundHeightAt(
          activeActor.position.x,
          activeActor.position.z,
          activeActor.insideRing,
        );
      } else {
        this.entrance.stage = 'ring_pose';
        this.entranceStageTimer = 0;
        activeActor.insideRing = true;
        activeActor.position.y = ARENA_CONSTANTS.CANVAS_Y;
        activeActor.rotationY = 0;
        activeActor.setAction('taunt', activeActor.profile.entrance.tauntDuration);
      }
    } else if (this.entrance.stage === 'ring_pose') {
      if (this.entranceStageTimer >= activeActor.profile.entrance.tauntDuration) {
        this.placeWrestlersInRingStart();
        return;
      }
    }

    const totalWalkSpan = 28.6 - -1.6;
    this.entrance.progress = THREE.MathUtils.clamp((activeActor.position.z + 28.6) / totalWalkSpan, 0, 1);
  }

  private updateBackstageRoam(dt: number): void {
    if (!this.player) return;
    if (this.player.activeAction === 'drive') {
      this.player.isMoving = false;
      this.player.isRunning = false;
      return;
    }

    if (this.player.isSeated) {
      if (Math.hypot(this.input.moveX, this.input.moveZ) > 0.22) {
        this.player.isSeated = false;
        this.player.setAction('none', 0);
      } else {
        this.player.isMoving = false;
        return;
      }
    }

    this.driveActorMovement(this.player, this.input.moveX, this.input.moveZ, this.input.sprint, dt, false);

    if (this.consumeEdge('taunt') && !this.player.carriedPropMesh) {
      this.player.setAction('taunt', 1.2);
    }
  }

  private updateCombat(dt: number): void {
    const p1 = this.player;
    const p2 = this.opponent;
    if (!p1 || !p2) return;

    if (this.winnerName) {
      return;
    }

    if (this.pinInitiator && this.pinTarget) {
      this.updatePinfallCount(dt);
      return;
    }

    // 1. Player controls (unless eliminated)
    const targetForPlayer = this.findNearestHostile(p1) ?? p2;
    if (!this.eliminatedIds.has(p1.id) && !p1.isGrounded && p1.stunTimer <= 0 && p1.activeAction === 'none') {
      this.driveActorMovement(p1, this.input.moveX, this.input.moveZ, this.input.sprint, dt, true);
      this.handlePlayerCombatActions(p1, targetForPlayer, dt);
    } else {
      p1.isMoving = false;
      this.applyVelocityAndBounds(p1, dt);
    }

    // 2. All AI Fighters (primary opponent + any extra Triple Threat / 4-Way / Tag / Chamber fighters)
    const aiFighters = [p2, ...this.extraActors];
    for (const ai of aiFighters) {
      if (this.eliminatedIds.has(ai.id)) continue;
      const aiTarget = this.findNearestHostile(ai);
      if (aiTarget) {
        this.updateAIOpponent(ai, aiTarget, dt);
      }
    }

    // 3. Referee tracks action
    if (this.referee && this.phase === 'match') {
      const midX = (p1.position.x + targetForPlayer.position.x) * 0.5;
      const midZ = (p1.position.z + targetForPlayer.position.z) * 0.5 - 1.4;
      _dirVec.set(midX - this.referee.position.x, 0, midZ - this.referee.position.z);
      if (_dirVec.length() > 0.6) {
        _dirVec.normalize();
        this.referee.position.x = THREE.MathUtils.clamp(this.referee.position.x + _dirVec.x * 2.1 * dt, -2.9, 2.9);
        this.referee.position.z = THREE.MathUtils.clamp(this.referee.position.z + _dirVec.z * 2.1 * dt, -2.9, 2.9);
        this.referee.rotationY = Math.atan2(
          p1.position.x - this.referee.position.x,
          p1.position.z - this.referee.position.z,
        );
        this.referee.isMoving = true;
      } else {
        this.referee.isMoving = false;
      }
      this.referee.position.y = ARENA_CONSTANTS.CANVAS_Y;
    }

    // 4. Knockdown recovery timers & Soft-body separation across all active actors
    const active = this.allActiveFighters();
    for (const fighter of active) {
      if (fighter.isGrounded && fighter.stunTimer <= 0) {
        fighter.isGrounded = false;
        fighter.setAction('none', 0);
      }
    }

    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        const dx = b.position.x - a.position.x;
        const dz = b.position.z - a.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.001 && dist < 0.72 && Math.abs(a.position.y - b.position.y) < 0.7) {
          const push = (0.72 - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.position.x -= nx * push;
          a.position.z -= nz * push;
          b.position.x += nx * push;
          b.position.z += nz * push;
        }
      }
    }
  }

  private driveActorMovement(
    actor: WrestlerActor,
    inX: number,
    inZ: number,
    sprint: boolean,
    dt: number,
    faceOpponent: boolean,
  ): void {
    const mag = Math.hypot(inX, inZ);
    if (mag > 0.08) {
      const nx = inX / Math.max(1, mag);
      const nz = inZ / Math.max(1, mag);
      const canSprint = sprint && actor.stamina > 8;
      actor.isRunning = canSprint;
      actor.isMoving = true;

      if (canSprint) {
        actor.stamina = Math.max(0, actor.stamina - 14 * dt);
      }
      const baseSpeed = 2.6 + (actor.profile.stats.speed - 75) * 0.035;
      const speed = baseSpeed * (canSprint ? 1.58 : 1.0);

      actor.position.x += nx * speed * dt;
      actor.position.z += nz * speed * dt;
      actor.rotationY = Math.atan2(nx, nz);
    } else {
      actor.isRunning = false;
      actor.isMoving = false;
      if (faceOpponent && actor === this.player) {
        const target = this.findNearestHostile(actor);
        if (target) {
          actor.rotationY = Math.atan2(
            target.position.x - actor.position.x,
            target.position.z - actor.position.z,
          );
        }
      }
    }

    this.applyVelocityAndBounds(actor, dt);
  }

  private applyVelocityAndBounds(actor: WrestlerActor, dt: number): void {
    if (actor.velocity.lengthSq() > 0.001) {
      actor.position.addScaledVector(actor.velocity, dt);
      actor.velocity.multiplyScalar(Math.exp(-5.0 * dt));

      if (actor.insideRing) {
        const hitEast = actor.position.x >= 3.06;
        const hitWest = actor.position.x <= -3.06;
        const hitSouth = actor.position.z >= 3.06;
        const hitNorth = actor.position.z <= -3.06;

        if (hitEast || hitWest || hitSouth || hitNorth) {
          let side: RingSide = 'south';
          const imp = new THREE.Vector3();
          if (hitEast) {
            side = 'east';
            imp.set(3.4, -0.35, 0);
            actor.velocity.x = -Math.abs(actor.velocity.x) * 0.78;
            actor.position.x = 3.02;
          } else if (hitWest) {
            side = 'west';
            imp.set(-3.4, -0.35, 0);
            actor.velocity.x = Math.abs(actor.velocity.x) * 0.78;
            actor.position.x = -3.02;
          }
          if (hitSouth) {
            side = 'south';
            imp.set(0, -0.35, 3.4);
            actor.velocity.z = -Math.abs(actor.velocity.z) * 0.78;
            actor.position.z = 3.02;
          } else if (hitNorth) {
            side = 'north';
            imp.set(0, -0.35, -3.4);
            actor.velocity.z = Math.abs(actor.velocity.z) * 0.78;
            actor.position.z = -3.02;
          }
          this.deps.deformRope(side, 2, 0.5, imp);
          this.deps.deformRope(side, 1, 0.5, imp);
          void this.deps.assetManager.audio.play('rope_bounce', { position: actor.position });
        }
      } else if (actor.position.z < -30.2) {
        for (const prop of this.deps.backstage.props) {
          const d = Math.hypot(actor.position.x - prop.position.x, actor.position.z - prop.position.z);
          if (d < prop.radius + 0.55 && actor.velocity.length() > 1.8) {
            prop.velocity.copy(actor.velocity).multiplyScalar(0.65);
            actor.velocity.multiplyScalar(-0.3);
            actor.hp = Math.max(0, actor.hp - 9);
            actor.stunTimer = Math.max(actor.stunTimer, 1.2);
            void this.deps.assetManager.audio.play('mat_slam_heavy', { position: actor.position });
            this.showBanner(`CRASHED INTO ${prop.label.toUpperCase()}!`, 1.8);
          }
        }
      }

      if (actor.stunTimer > 0 && actor.velocity.length() > 4.2) {
        this.checkTableBreakNear(actor.position, actor);
      }
    }

    if (this.deps.isExternalZone?.()) {
      this.deps.resolveExternalMovement?.(actor.position, 0.45);
      actor.position.y = 0.02;
      return;
    }

    if (actor.insideRing) {
      actor.position.x = THREE.MathUtils.clamp(actor.position.x, -3.04, 3.04);
      actor.position.z = THREE.MathUtils.clamp(actor.position.z, -3.04, 3.04);
    } else if (actor.position.z <= -30.5) {
      actor.position.x = THREE.MathUtils.clamp(actor.position.x, -40.4, 40.4);
      actor.position.z = THREE.MathUtils.clamp(actor.position.z, -58.4, -30.5);
      this.deps.backstage.resolveMovementCollision(actor.position, 0.44);
    } else {
      const onRampOrStage = actor.position.z < -6.6;
      if (onRampOrStage) {
        const maxX = actor.position.z < -21.6 ? 15.2 : 2.05;
        actor.position.x = THREE.MathUtils.clamp(actor.position.x, -maxX, maxX);
        actor.position.z = THREE.MathUtils.clamp(actor.position.z, -31.0, 6.4);
      } else {
        const bound = this.matchType === 'elimination_chamber' ? 5.2 : 6.35;
        actor.position.x = THREE.MathUtils.clamp(actor.position.x, -bound, bound);
        actor.position.z = THREE.MathUtils.clamp(actor.position.z, -bound, bound);
        if (Math.abs(actor.position.x) < 3.55 && Math.abs(actor.position.z) < 3.55) {
          const penX = 3.55 - Math.abs(actor.position.x);
          const penZ = 3.55 - Math.abs(actor.position.z);
          if (penX < penZ) {
            actor.position.x = Math.sign(actor.position.x || 1) * 3.55;
          } else {
            actor.position.z = Math.sign(actor.position.z || 1) * 3.55;
          }
        }
      }
    }

    actor.position.y = getArenaGroundHeightAt(actor.position.x, actor.position.z, actor.insideRing);
  }

  private consumeEdge(key: keyof typeof this.edgeLatch): boolean {
    const cur = this.input[key];
    const prev = this.edgeLatch[key];
    this.edgeLatch[key] = cur;
    return cur && !prev;
  }

  private handlePlayerCombatActions(p1: WrestlerActor, p2: WrestlerActor, dt: number): void {
    const dist = p1.position.distanceTo(p2.position);

    // Ladder Match: Climb & unhook gold belt near ring center while holding or tapping [E]
    if (this.phase === 'match' && this.matchType === 'ladder' && p1.insideRing) {
      const centerDist = Math.hypot(p1.position.x, p1.position.z);
      if (centerDist < 1.35 && this.input.weaponAction) {
        const oppClose = this.allActiveFighters().some(
          (f) => f !== p1 && !f.isGrounded && f.position.distanceTo(p1.position) < 1.35,
        );
        if (!oppClose) {
          this.ladderProgress = Math.min(100, this.ladderProgress + 34 * dt);
          p1.setAction('taunt', 0.2);
          if (this.ladderProgress >= 100) {
            this.declareWinner(p1, p2, 'LADDER CHAMPIONSHIP RETRIEVAL');
            return;
          }
        } else {
          this.showBanner('KNOCK DOWN OPPONENTS BEFORE CLIMBING!', 1.4);
        }
      } else if (!this.input.weaponAction && this.ladderProgress > 0) {
        this.ladderProgress = Math.max(0, this.ladderProgress - 12 * dt);
      }
    }

    if (this.consumeEdge('taunt')) {
      p1.setAction('taunt', 1.1);
      p1.momentum = Math.min(100, p1.momentum + 14);
      this.deps.crowd.setExcitement(0.8);
      return;
    }

    if (this.consumeEdge('finisher') && p1.momentum >= 100 && dist < 2.2 && !p2.isGrounded) {
      this.executeFinisher(p1, p2);
      return;
    }

    if (this.consumeEdge('punch')) {
      if (p1.heldWeapon) {
        this.executeStrike(p1, p2, true);
      } else {
        this.executeStrike(p1, p2, false, 'punch');
      }
      return;
    }

    if (this.consumeEdge('kick')) {
      this.executeStrike(p1, p2, false, 'kick');
      return;
    }

    if (this.consumeEdge('grapple') && dist < 1.9 && !p2.isGrounded) {
      if (p1.isRunning || Math.hypot(this.input.moveX, this.input.moveZ) > 0.5) {
        this.executeIrishWhip(p1, p2);
      } else {
        this.executeHeavySlam(p1, p2);
      }
      return;
    }

    if (this.consumeEdge('weaponAction')) {
      this.handleWeaponOrRingTransition(p1, p2);
      return;
    }

    if (this.consumeEdge('pin')) {
      this.tryStartPin(p1, p2);
    }
  }

  private handleWeaponOrRingTransition(actor: WrestlerActor, nearestHostile: WrestlerActor): void {
    // Steel Cage Escape Check when near cage wall & an opponent is weakened/stunned
    if (this.phase === 'match' && this.matchType === 'steel_cage' && actor.insideRing) {
      const edgeDist = Math.max(Math.abs(actor.position.x), Math.abs(actor.position.z));
      if (edgeDist > 2.35) {
        const stunned = nearestHostile.isGrounded || nearestHostile.hp < nearestHostile.maxHp * 0.45;
        if (stunned) {
          this.declareWinner(actor, nearestHostile, 'STEEL CAGE ESCAPE');
          return;
        }
        this.showBanner('WEAKEN OR STUN OPPONENT BELOW 45% HP TO ESCAPE CAGE!', 1.8);
        return;
      }
    }

    if (this.matchType === 'ladder' && Math.hypot(actor.position.x, actor.position.z) < 1.35) {
      return;
    }

    if (actor.heldWeapon) {
      const w = actor.detachWeapon()!;
      _tmpVec.set(
        actor.position.x + Math.sin(actor.rotationY) * 1.05,
        actor.position.y,
        actor.position.z + Math.cos(actor.rotationY) * 1.05,
      );
      if (actor.insideRing) {
        _tmpVec.x = THREE.MathUtils.clamp(_tmpVec.x, -2.35, 2.35);
        _tmpVec.z = THREE.MathUtils.clamp(_tmpVec.z, -2.35, 2.35);
      }
      _tmpVec.y = getArenaGroundHeightAt(_tmpVec.x, _tmpVec.z, actor.insideRing);
      this.deps.weapons.dropWeapon(w, _tmpVec, actor.rotationY);
      this.showBanner(`SET DOWN ${w.label.toUpperCase()}`, 1.4);
      return;
    }

    const nearWeapon = this.deps.weapons.findNearestRetrievable(actor.position, 2.35);
    if (actor.id === this.player?.id && this.isNearAnnounceFixture(actor.position, nearWeapon)) {
      (this.onUnderRingPickerRequest ?? this.deps.onOpenUnderRingPicker)?.();
      return;
    }

    if (nearWeapon && nearWeapon.kind !== 'announce_table' && (!actor.insideRing || nearWeapon.state === 'world')) {
      this.deps.weapons.retrieveWeapon(nearWeapon, actor.id);
      actor.attachWeapon(nearWeapon);
      this.showBanner(
        nearWeapon.isTable || nearWeapon.isLadder
          ? `CARRYING ${nearWeapon.label.toUpperCase()}`
          : `EQUIPPED ${nearWeapon.label.toUpperCase()}`,
        1.5,
      );
      return;
    }

    if (this.phase === 'match' && this.matchType !== 'steel_cage') {
      if (actor.insideRing) {
        const edgeDist = Math.max(Math.abs(actor.position.x), Math.abs(actor.position.z));
        if (edgeDist > 2.35) {
          actor.insideRing = false;
          if (Math.abs(actor.position.x) > Math.abs(actor.position.z)) {
            actor.position.x = Math.sign(actor.position.x) * 3.75;
          } else {
            actor.position.z = Math.sign(actor.position.z) * 3.75;
          }
          actor.position.y = getArenaGroundHeightAt(actor.position.x, actor.position.z, false);
        }
      } else {
        const nearRingApron =
          Math.abs(actor.position.x) <= 4.35 && Math.abs(actor.position.z) <= 4.35;
        if (nearRingApron) {
          actor.insideRing = true;
          actor.position.x = THREE.MathUtils.clamp(actor.position.x, -2.75, 2.75);
          actor.position.z = THREE.MathUtils.clamp(actor.position.z, -2.75, 2.75);
          actor.position.y = ARENA_CONSTANTS.CANVAS_Y;
        }
      }
    }
  }

  public pullWeaponFromUnderRing(kind: WeaponKind): void {
    if (!this.player) return;
    if (this.player.heldWeapon) {
      const prev = this.player.detachWeapon()!;
      this.deps.weapons.dropWeapon(prev, this.player.position.clone(), this.player.rotationY);
    }

    const def = UNDER_RING_WEAPON_CATALOG.find((c) => c.kind === kind) ?? UNDER_RING_WEAPON_CATALOG[0];
    if (!def.isBreakableTable && !def.isLadder) {
      const entity = this.deps.weapons.spawnFromUnderRing(
        kind,
        this.player.position,
        this.player.rotationY,
        'held',
      );
      this.deps.weapons.retrieveWeapon(entity, this.player.id);
      this.player.attachWeapon(entity);
      this.showBanner(`PULLED ${entity.label.toUpperCase()}`, 1.7);
    } else {
      const dropPos = new THREE.Vector3(
        this.player.position.x + Math.sin(this.player.rotationY) * 1.35,
        this.player.position.y,
        this.player.position.z + Math.cos(this.player.rotationY) * 1.35,
      );
      if (this.player.insideRing) {
        dropPos.x = THREE.MathUtils.clamp(dropPos.x, -2.25, 2.25);
        dropPos.z = THREE.MathUtils.clamp(dropPos.z, -2.25, 2.25);
      } else {
        dropPos.x = THREE.MathUtils.clamp(dropPos.x, -5.8, 5.8);
        dropPos.z = THREE.MathUtils.clamp(dropPos.z, -5.8, 5.8);
      }
      dropPos.y = getArenaGroundHeightAt(dropPos.x, dropPos.z, this.player.insideRing);
      this.deps.weapons.spawnFromUnderRing(kind, dropPos, this.player.rotationY, 'world');
      this.showBanner(`SET ${def.label.toUpperCase()}!`, 1.8);
    }
    this.emitHUDNow();
  }

  private isNearAnnounceFixture(pos: THREE.Vector3, nearWeapon: WeaponEntity | null): boolean {
    if (nearWeapon?.kind === 'announce_table') return true;
    const desk = ARENA_COORDINATES.commentaryArea.deskPosition;
    if (Math.hypot(pos.x - desk.x, pos.z - desk.z) < 2.65 && Math.abs(pos.y - desk.y) < 1.2) {
      return true;
    }
    return this.deps.weapons.weapons.some(
      (w) =>
        w.kind === 'announce_table' &&
        w.state === 'world' &&
        Math.abs(w.position.y - pos.y) < 1.2 &&
        Math.hypot(w.position.x - pos.x, w.position.z - pos.z) < 2.45,
    );
  }

  private executeStrike(
    attacker: WrestlerActor,
    defender: WrestlerActor,
    isWeapon: boolean,
    kind: 'punch' | 'kick' = 'punch',
  ): void {
    attacker.rotationY = Math.atan2(
      defender.position.x - attacker.position.x,
      defender.position.z - attacker.position.z,
    );
    attacker.setAction(isWeapon ? 'weapon_swing' : kind, isWeapon ? 0.42 : 0.34);

    const reach = isWeapon ? 2.1 : 1.55;
    const dist = attacker.position.distanceTo(defender.position);
    if (dist > reach || defender.invulnTimer > 0) return;

    const baseDmg = isWeapon
      ? attacker.heldWeapon!.damage
      : (kind === 'kick' ? 9 : 6) * (attacker.profile.stats.strikePower / 88);

    defender.hp = Math.max(0, defender.hp - baseDmg);
    defender.stunTimer = isWeapon ? 0.85 : 0.38;
    attacker.momentum = Math.min(100, attacker.momentum + (isWeapon ? 18 : 11));

    _dirVec.subVectors(defender.position, attacker.position).setY(0).normalize();
    defender.velocity.copy(_dirVec).multiplyScalar(isWeapon ? 5.2 : 2.6);

    const audioKey = isWeapon
      ? attacker.heldWeapon!.audioKey
      : kind === 'kick'
        ? 'strike_kick'
        : 'strike_punch';
    void this.deps.assetManager.audio.play(audioKey, { position: defender.position });

    if (isWeapon && attacker.heldWeapon) {
      attacker.heldWeapon.durability -= 1;
      this.deps.crowd.setExcitement(0.88);
      if (attacker.heldWeapon.durability <= 0) {
        const broken = attacker.detachWeapon()!;
        this.deps.weapons.dropWeapon(broken, defender.position, attacker.rotationY);
        this.showBanner(`${broken.label.toUpperCase()} BROKE!`, 1.6);
      }
    }

    if (defender.hp <= 0) {
      this.knockDownActor(defender, 4.5);
      if (this.phase === 'brawl') {
        this.declareWinner(attacker, defender);
      }
    }
  }

  private executeIrishWhip(attacker: WrestlerActor, defender: WrestlerActor): void {
    attacker.setAction('irish_whip', 0.48);
    attacker.momentum = Math.min(100, attacker.momentum + 14);
    const dir = new THREE.Vector3(
      Math.sin(attacker.rotationY),
      0,
      Math.cos(attacker.rotationY),
    ).normalize();
    defender.velocity.copy(dir).multiplyScalar(8.6);
    defender.stunTimer = 0.9;
    this.showBanner('IRISH WHIP!', 1.2);
  }

  private executeHeavySlam(attacker: WrestlerActor, defender: WrestlerActor): void {
    attacker.rotationY = Math.atan2(
      defender.position.x - attacker.position.x,
      defender.position.z - attacker.position.z,
    );
    attacker.setAction('heavy_slam', 0.65);
    const dmg = 16 * (attacker.profile.stats.grapplePower / 88);
    defender.hp = Math.max(0, defender.hp - dmg);
    attacker.momentum = Math.min(100, attacker.momentum + 22);
    this.knockDownActor(defender, 2.2);

    this.checkTableBreakNear(defender.position, defender);

    void this.deps.assetManager.audio.play('mat_slam_heavy', { position: defender.position });
    this.deps.assetManager.audio.triggerCrowdEvent('heavy_attack');
    this.deps.crowd.setExcitement(0.92);

    if (defender.hp <= 0 && this.phase === 'brawl') {
      this.declareWinner(attacker, defender);
    }
  }

  private executeFinisher(attacker: WrestlerActor, defender: WrestlerActor): void {
    attacker.momentum = 0;
    attacker.rotationY = Math.atan2(
      defender.position.x - attacker.position.x,
      defender.position.z - attacker.position.z,
    );
    attacker.setAction('finisher', 0.85);
    defender.hp = Math.max(0, defender.hp - 30);
    this.knockDownActor(defender, 4.2);
    this.checkTableBreakNear(defender.position, defender);

    void this.deps.assetManager.audio.play('mat_slam_heavy', { position: defender.position });
    void this.deps.assetManager.audio.play('commentary_big_move');
    this.deps.assetManager.audio.triggerCrowdEvent('heavy_attack');
    this.deps.crowd.setExcitement(1.0);
    this.showBanner(`FINISHER · ${attacker.profile.finisherName.toUpperCase()}!`, 2.6);

    if (defender.hp <= 0 && this.phase === 'brawl') {
      this.declareWinner(attacker, defender);
    }
  }

  private checkTableBreakNear(pos: THREE.Vector3, victim: WrestlerActor): void {
    for (const w of this.deps.weapons.weapons) {
      if (!w.isTable || w.state !== 'world') continue;
      if (Math.abs(w.position.y - pos.y) > 1.3) continue;
      if (Math.hypot(w.position.x - pos.x, w.position.z - pos.z) < 1.75) {
        const isAnnounce = w.kind === 'announce_table';
        this.deps.weapons.breakTable(w);
        victim.hp = Math.max(0, victim.hp - (isAnnounce ? 28 : 22));
        victim.stunTimer = Math.max(victim.stunTimer, 4.0);
        victim.velocity.multiplyScalar(0.15);
        this.knockDownActor(victim, 3.6);
        this.showBanner(
          isAnnounce ? 'THROUGH THE ANNOUNCE TABLE!!' : 'THROUGH THE WOODEN TABLE!!',
          2.5,
        );
        void this.deps.assetManager.audio.play('mat_slam_heavy', { position: pos });
        this.deps.crowd.setExcitement(1.0);
        break;
      }
    }
  }

  private knockDownActor(actor: WrestlerActor, stunDuration: number): void {
    actor.isGrounded = true;
    actor.stunTimer = stunDuration;
    actor.setAction('knockdown', stunDuration);
  }

  private tryStartPin(initiator: WrestlerActor, target: WrestlerActor): void {
    if (!target.isGrounded && target.hp > 18) return;
    if (initiator.position.distanceTo(target.position) > 2.0) return;

    if (this.phase === 'match' && this.matchType !== 'falls_count_anywhere') {
      if (!initiator.insideRing || !target.insideRing) {
        this.showBanner('PIN MUST BE INSIDE THE RING!', 1.5);
        return;
      }
    }

    target.isGrounded = true;
    target.setAction('pinned', 4.5);
    initiator.setAction('pin_attempt', 4.5);
    this.pinInitiator = initiator;
    this.pinTarget = target;
    this.pinCount = 0;
    this.pinTimer = 0.55;
    this.showBanner('PIN ATTEMPT!', 1.2);
  }

  private updatePinfallCount(dt: number): void {
    const initiator = this.pinInitiator!;
    const target = this.pinTarget!;
    this.pinTimer += dt;

    if (this.pinTimer >= 1.05) {
      this.pinTimer = 0;
      this.pinCount += 1;
      this.showBanner(`COUNT · ${this.pinCount}!`, 1.0);

      if (this.pinCount === 2) {
        this.deps.assetManager.audio.triggerCrowdEvent('near_fall');
        this.deps.crowd.setExcitement(0.95);
        const kickoutChance = target.hp <= 0 ? 0.04 : THREE.MathUtils.clamp(target.hp / 38, 0.25, 0.96);
        if (Math.random() < kickoutChance) {
          this.pinInitiator = null;
          this.pinTarget = null;
          this.pinCount = 0;
          target.isGrounded = false;
          target.stunTimer = 0;
          target.invulnTimer = 0.8;
          target.setAction('kickout', 0.55);
          initiator.setAction('none', 0);
          this.deps.assetManager.audio.triggerCrowdEvent('kickout');
          this.showBanner(`${target.profile.name.toUpperCase()} KICKS OUT AT TWO!`, 2.0);
          return;
        }
      }

      if (this.pinCount >= 3) {
        this.handlePinEliminationOrWin(initiator, target);
      }
    }
  }

  private handlePinEliminationOrWin(initiator: WrestlerActor, target: WrestlerActor): void {
    if (this.matchType === 'elimination_chamber') {
      this.eliminatedIds.add(target.id);
      target.group.visible = false;
      this.pinInitiator = null;
      this.pinTarget = null;
      this.pinCount = 0;
      initiator.setAction('none', 0);

      const remaining = this.allActiveFighters();
      if (remaining.length <= 1) {
        this.declareWinner(remaining[0] ?? initiator, target, 'ELIMINATION CHAMBER SURVIVOR');
      } else {
        this.showBanner(`${target.profile.name.toUpperCase()} ELIMINATED! (${remaining.length} LEFT)`, 2.5);
        this.deps.crowd.setExcitement(0.96);
      }
      return;
    }

    this.declareWinner(initiator, target);
  }

  private declareWinner(winner: WrestlerActor, loser: WrestlerActor, method?: string): void {
    this.pinInitiator = null;
    this.pinTarget = null;
    this.winnerName = winner.profile.name;
    if (method === 'STEEL CAGE ESCAPE' && this.cageDoorPivot) {
      this.cageDoorPivot.rotation.y = 1.42;
    }
    winner.setAction('victory', 99);
    loser.isGrounded = true;
    loser.setAction('knockdown', 99);

    this.deps.crowd.setExcitement(1.0);
    void this.deps.assetManager.audio.play('ring_bell_end', { position: ARENA_COORDINATES.ring.center });
    void this.deps.assetManager.audio.play('victory_theme', { fadeInDuration: 0.3 });
    this.deps.assetManager.audio.triggerCrowdEvent('victory');
    this.deps.titantron.activateWrestlerBranding(winner.profile);
    this.showBanner(
      method ? `${method} · ${winner.profile.name.toUpperCase()}!` : `WINNER · ${winner.profile.name.toUpperCase()}!`,
      6.0,
    );
    this.deps.onMatchEnded?.(winner.profile.id, loser.profile.id, this.matchType);
    this.emitHUDNow();
  }

  private updateAIOpponent(ai: WrestlerActor, target: WrestlerActor, dt: number): void {
    if (ai.isGrounded || ai.stunTimer > 0 || ai.activeAction !== 'none') {
      ai.isMoving = false;
      this.applyVelocityAndBounds(ai, dt);
      return;
    }

    if (this.phase === 'match' && this.matchType !== 'steel_cage' && ai.insideRing !== target.insideRing) {
      if (ai.insideRing) {
        ai.insideRing = false;
        ai.position.set(0, ARENA_CONSTANTS.RINGSIDE_FLOOR_Y, 3.8);
      } else if (Math.abs(ai.position.x) < 4.4 && Math.abs(ai.position.z) < 4.4) {
        ai.insideRing = true;
        ai.position.set(0, ARENA_CONSTANTS.CANVAS_Y, 2.2);
      }
    }

    _dirVec.subVectors(target.position, ai.position).setY(0);
    const dist = _dirVec.length();
    if (dist > 0.01) {
      _dirVec.normalize();
      ai.rotationY = Math.atan2(_dirVec.x, _dirVec.z);
    }

    let timer = (this.aiDecisionTimers.get(ai.id) ?? 0.6) - dt;
    if (dist > 1.45) {
      this.driveActorMovement(ai, _dirVec.x, _dirVec.z, dist > 3.2, dt, false);
    } else {
      ai.isMoving = false;
      this.applyVelocityAndBounds(ai, dt);
      if (timer <= 0) {
        timer = 0.85 + Math.random() * 0.7;
        if (target.isGrounded && target.hp < 26) {
          this.tryStartPin(ai, target);
        } else if (ai.momentum >= 100 && !target.isGrounded) {
          this.executeFinisher(ai, target);
        } else if (Math.random() < 0.28) {
          this.executeHeavySlam(ai, target);
        } else {
          this.executeStrike(ai, target, Boolean(ai.heldWeapon), Math.random() < 0.5 ? 'punch' : 'kick');
        }
      }
    }
    this.aiDecisionTimers.set(ai.id, timer);
  }

  public getNearbyWeaponPrompt(): WeaponEntity | null {
    if (!this.player || this.player.heldWeapon) return null;
    return this.deps.weapons.findNearestRetrievable(this.player.position, 2.35);
  }

  private computeSpecialPrompt(p1: WrestlerActor | null, p2: WrestlerActor | null): string | null {
    if (!p1 || this.phase !== 'match') return null;
    if (this.matchType === 'ladder' && p1.insideRing && Math.hypot(p1.position.x, p1.position.z) < 1.35) {
      return `Hold [E] Climb Ladder & Unhook Belt (${Math.round(this.ladderProgress)}%)`;
    }
    if (
      this.matchType === 'steel_cage' &&
      p1.insideRing &&
      Math.max(Math.abs(p1.position.x), Math.abs(p1.position.z)) > 2.35
    ) {
      const target = p2 ? this.findNearestHostile(p1) ?? p2 : null;
      const canEscape = target && (target.isGrounded || target.hp < target.maxHp * 0.45);
      return canEscape ? '[E] Escape Steel Cage to Win!' : 'Weaken Rival < 45% HP to Escape Cage';
    }
    if (this.isNearAnnounceFixture(p1.position, this.getNearbyWeaponPrompt())) {
      return '[E] / [U] Under-Ring Weapons Stash (10 Options)';
    }
    return null;
  }

  public emitHUDNow(): void {
    const p1 = this.player;
    const p2 = this.opponent;
    const nearWep = this.getNearbyWeaponPrompt();
    const canClimb =
      this.phase === 'match' &&
      this.matchType !== 'steel_cage' &&
      Boolean(p1) &&
      (p1!.insideRing
        ? Math.max(Math.abs(p1!.position.x), Math.abs(p1!.position.z)) > 2.35
        : Math.abs(p1!.position.x) <= 4.35 && Math.abs(p1!.position.z) <= 4.35);

    const nearUnderRingStash =
      (this.phase === 'match' || this.phase === 'brawl') &&
      Boolean(p1) &&
      ((!p1!.insideRing && Math.max(Math.abs(p1!.position.x), Math.abs(p1!.position.z)) <= 4.75) ||
        this.isNearAnnounceFixture(p1!.position, nearWep));

    this.deps.onHUDUpdate?.({
      phase: this.phase,
      matchType: this.matchType,
      ppvEventName: this.ppvEventName,
      participantCount: 2 + this.extraActors.length,
      ladderProgress: Math.round(this.ladderProgress),
      specialPrompt: this.computeSpecialPrompt(p1, p2),
      matchTimer: this.matchTimer,
      pinCount: this.pinCount,
      pinActive: Boolean(this.pinInitiator),
      winnerName: this.winnerName,
      bannerText: this.bannerText,
      player: p1
        ? {
            id: p1.profile.id,
            name: p1.profile.name,
            hp: Math.round(p1.hp),
            maxHp: p1.maxHp,
            stamina: Math.round(p1.stamina),
            momentum: Math.round(p1.momentum),
            heldWeaponLabel: p1.heldWeapon?.label ?? null,
            nearbyWeaponLabel:
              nearWep && nearWep.kind !== 'announce_table' ? nearWep.label : null,
            nearUnderRingStash,
            canEnterExitRing: canClimb,
          }
        : null,
      opponent: p2
        ? {
            id: p2.profile.id,
            name: p2.profile.name,
            hp: Math.round(p2.hp),
            maxHp: p2.maxHp,
            stamina: Math.round(p2.stamina),
            momentum: Math.round(p2.momentum),
            heldWeaponLabel: p2.heldWeapon?.label ?? null,
          }
        : null,
      extraOpponents: this.extraActors.map((a) => ({
        id: a.id,
        name: a.profile.name,
        hp: Math.round(a.hp),
        maxHp: a.maxHp,
        team: this.teamByActorId.get(a.id) ?? 1,
        eliminated: this.eliminatedIds.has(a.id),
      })),
      entrance: this.entrance ? { ...this.entrance } : null,
    });
  }

  public dispose(): void {
    this.clearActors();
    this.deps.scene.remove(this.actorsGroup);
    this.deps.scene.remove(this.matchStructuresGroup);
  }
}
