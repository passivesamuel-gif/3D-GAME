import { BACKSTAGE_ROOMS, BackstageRoomId } from '../backstage/buildBackstage';
import { GM_PROFILE } from '../entrances/wrestlerProfiles';
import { WorldZoneId } from '../world/InteractionFramework';
import { CharacterDossier, SchedulePhaseOfDay } from './storyTypes';

export interface ScheduledPlacement {
  actorId: string;
  zone: WorldZoneId;
  roomId: BackstageRoomId | null;
  offsetX: number;
  offsetZ: number;
  yaw: number;
  activity: string;
}

const PHASE_SCHEDULES: Record<
  SchedulePhaseOfDay,
  Record<string, { zone: WorldZoneId; roomId: BackstageRoomId | null; activity: string }>
> = {
  arrival: {
    gm_vance: { zone: 'arena_backstage', roomId: 'gm_office', activity: 'Reviewing tonight’s arrivals' },
    apex_challenger: { zone: 'parking_streets', roomId: null, activity: 'Parking VIP coupe outside arena' },
    rhea_vance: { zone: 'arena_backstage', roomId: 'training_gym', activity: 'Early conditioning warm-up' },
    marcus_cage: { zone: 'arena_backstage', roomId: 'promoter_office', activity: 'Pre-show negotiation & coffee' },
    samstar: { zone: 'arena_backstage', roomId: 'player_locker', activity: 'Unpacking ring gear' },
  },
  pre_show: {
    gm_vance: { zone: 'arena_backstage', roomId: 'gm_office', activity: 'Signing match contracts' },
    apex_challenger: { zone: 'arena_backstage', roomId: 'rival_locker', activity: 'Taping wrists in private locker' },
    rhea_vance: { zone: 'arena_backstage', roomId: 'interview_area', activity: 'Live pre-show broadcast promo' },
    marcus_cage: { zone: 'arena_backstage', roomId: 'training_gym', activity: 'Heavy bag power drills' },
    samstar: { zone: 'arena_backstage', roomId: 'general_locker', activity: 'Pre-match strategy chat' },
  },
  showtime: {
    gm_vance: { zone: 'arena_backstage', roomId: 'gorilla_prep', activity: 'Directing TV cues from Gorilla' },
    apex_challenger: { zone: 'arena_backstage', roomId: 'gorilla_prep', activity: 'Waiting on cue monitor' },
    rhea_vance: { zone: 'arena_backstage', roomId: 'general_locker', activity: 'Watching match monitors' },
    marcus_cage: { zone: 'arena_backstage', roomId: 'rival_locker', activity: 'Preparing for main event run-in' },
    samstar: { zone: 'arena_backstage', roomId: 'interview_area', activity: 'Backstage broadcast standby' },
  },
  post_show: {
    gm_vance: { zone: 'arena_backstage', roomId: 'interview_area', activity: 'Post-show press scrum' },
    apex_challenger: { zone: 'hotel_cafe', roomId: null, activity: 'At Grand Horizon Hotel Bistro' },
    rhea_vance: { zone: 'arena_backstage', roomId: 'medical_room', activity: 'Post-match ice therapy' },
    marcus_cage: { zone: 'parking_streets', roomId: null, activity: 'Heading out to Arena Parking Lot' },
    samstar: { zone: 'arena_backstage', roomId: 'player_locker', activity: 'Post-match recovery' },
  },
};

export class ScheduleAI {
  public phaseOfDay: SchedulePhaseOfDay = 'pre_show';

  public advancePhase(): SchedulePhaseOfDay {
    const order: SchedulePhaseOfDay[] = ['arrival', 'pre_show', 'showtime', 'post_show'];
    const idx = order.indexOf(this.phaseOfDay);
    this.phaseOfDay = order[(idx + 1) % order.length];
    return this.phaseOfDay;
  }

  /**
   * Computes non-duplicated placements across active backstage rooms & world zones.
   * Ensures every character exists in at most ONE location at a time!
   */
  public computePlacements(
    playerId: string,
    dossiers: Map<string, CharacterDossier>,
  ): ScheduledPlacement[] {
    const table = PHASE_SCHEDULES[this.phaseOfDay];
    const seenIds = new Set<string>();
    const usedSlotsPerRoom = new Map<string, number>();
    const results: ScheduledPlacement[] = [];

    for (const [actorId, dossier] of dossiers.entries()) {
      if (actorId === playerId || seenIds.has(actorId)) continue;
      seenIds.add(actorId);

      // Injured characters strictly stay in Medical Room or Hospital!
      if (dossier.status === 'injured') {
        const room: BackstageRoomId = 'medical_room';
        const idx = usedSlotsPerRoom.get(room) ?? 0;
        usedSlotsPerRoom.set(room, idx + 1);
        dossier.currentZone = 'arena_backstage';
        dossier.currentRoomId = room;
        dossier.currentActivity = `Recovering from injury (${dossier.injuryWeeksRemaining}w)`;
        results.push({
          actorId,
          zone: 'arena_backstage',
          roomId: room,
          offsetX: (idx % 2 === 0 ? -1 : 1) * 1.1,
          offsetZ: 0.7,
          yaw: 0,
          activity: dossier.currentActivity,
        });
        continue;
      }

      // Suspended characters stay off-premises at Hotel & Cafe
      if (dossier.status === 'suspended') {
        dossier.currentZone = 'hotel_cafe';
        dossier.currentRoomId = null;
        dossier.currentActivity = 'Serving backstage suspension off-site';
        results.push({
          actorId,
          zone: 'hotel_cafe',
          roomId: null,
          offsetX: 2.5,
          offsetZ: 4.5,
          yaw: 0.4,
          activity: dossier.currentActivity,
        });
        continue;
      }

      const fallbackRoom: BackstageRoomId =
        actorId === GM_PROFILE.id ? 'gm_office' : 'general_locker';
      const entry = table[actorId] ?? {
        zone: 'arena_backstage' as WorldZoneId,
        roomId: fallbackRoom,
        activity: 'Backstage warm-up',
      };

      const slotKey = `${entry.zone}:${entry.roomId ?? 'outdoor'}`;
      const count = usedSlotsPerRoom.get(slotKey) ?? 0;
      usedSlotsPerRoom.set(slotKey, count + 1);

      dossier.currentZone = entry.zone;
      dossier.currentRoomId = entry.roomId;
      dossier.currentActivity = entry.activity;

      const offsets: Array<[number, number, number]> = [
        [0, 1.3, 0],
        [-1.6, 0.9, 0.35],
        [1.6, 0.9, -0.35],
        [0, -1.1, Math.PI],
      ];
      const [ox, oz, yaw] = offsets[count % offsets.length];

      // Ensure room stays valid
      const validRoom =
        entry.roomId && BACKSTAGE_ROOMS.some((r) => r.id === entry.roomId)
          ? entry.roomId
          : 'general_locker';

      results.push({
        actorId,
        zone: entry.zone,
        roomId: entry.zone === 'arena_backstage' ? validRoom : null,
        offsetX: ox,
        offsetZ: oz,
        yaw,
        activity: entry.activity,
      });
    }

    return results;
  }
}
