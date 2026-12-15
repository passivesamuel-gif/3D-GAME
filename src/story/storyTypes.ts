import { BackstageRoomId } from '../backstage/buildBackstage';
import { ActorAction } from '../gameplay/WrestlerActor';
import { MatchType } from '../gameplay/CombatEngine';
import { WorldZoneId } from '../world/InteractionFramework';

export type PersonalityTrait =
  | 'loyal'
  | 'ambitious'
  | 'arrogant'
  | 'manipulative'
  | 'honest'
  | 'jealous'
  | 'kind'
  | 'aggressive'
  | 'cowardly'
  | 'courageous'
  | 'selfish'
  | 'humble';

export const PERSONALITY_TRAITS: PersonalityTrait[] = [
  'loyal',
  'ambitious',
  'arrogant',
  'manipulative',
  'honest',
  'jealous',
  'kind',
  'aggressive',
  'cowardly',
  'courageous',
  'selfish',
  'humble',
];

export type CharacterMood = 'calm' | 'focused' | 'fired_up' | 'furious' | 'anxious' | 'guarded' | 'proud';

export type CharacterStatus = 'active' | 'injured' | 'suspended';

export interface CharacterDossier {
  id: string;
  name: string;
  roleTitle: string;
  traits: PersonalityTrait[];
  background: string;
  goals: string[];
  motivations: string[];
  strengths: string[];
  weaknesses: string[];
  fears: string[];
  secrets: string[];
  revealedSecrets: string[];
  mood: CharacterMood;
  status: CharacterStatus;
  injuryWeeksRemaining: number;
  currentZone: WorldZoneId;
  currentRoomId: BackstageRoomId | null;
  currentActivity: string;
}

export interface RelationshipAxes {
  trust: number;
  friendship: number;
  respect: number;
  loyalty: number;
  rivalry: number;
  jealousy: number;
  resentment: number;
  fear: number;
}

export type RelationshipDelta = Partial<RelationshipAxes>;

export interface MemoryEntry {
  id: string;
  week: number;
  subjectId: string;
  subjectName: string;
  category: 'dialogue' | 'betrayal' | 'alliance' | 'brawl' | 'match' | 'secret' | 'medical' | 'moral';
  summary: string;
  impactScore: number;
}

export type DialogueTone =
  | 'respect'
  | 'argue'
  | 'negotiate'
  | 'apologize'
  | 'threaten'
  | 'lie'
  | 'reveal_secret'
  | 'ask_help'
  | 'challenge';

export type SchedulePhaseOfDay = 'arrival' | 'pre_show' | 'showtime' | 'post_show';

export interface PhoneReplyOption {
  id: string;
  label: string;
  tone: DialogueTone;
  responseText: string;
  relationshipDelta?: RelationshipDelta;
  triggerBrawl?: boolean;
  triggerMatchType?: MatchType;
  unlockMissionId?: string;
}

export interface PhoneMessage {
  id: string;
  week: number;
  senderId: string;
  senderName: string;
  category: 'text' | 'call' | 'threat' | 'secret' | 'gm_alert' | 'medical_alert';
  subject: string;
  body: string;
  read: boolean;
  replied: boolean;
  replyOptions?: PhoneReplyOption[];
}

export type MissionCategory = 'main' | 'side' | 'optional' | 'hidden' | 'timed';

export interface StoryMission {
  id: string;
  title: string;
  category: MissionCategory;
  description: string;
  currentStage: number;
  stages: string[];
  completed: boolean;
  failed: boolean;
  expiresAtWeek?: number;
  rewardText: string;
}

export type CinematicCameraMode = 'close_up' | 'wide' | 'over_shoulder' | 'tracking';

export interface CinematicShotDef {
  id: string;
  cameraMode: CinematicCameraMode;
  zoom: number;
  speakerId: string;
  speakerName: string;
  line: string;
  animation: ActorAction;
  targetAnimation?: ActorAction;
  durationSec: number;
  musicKey?: string;
  sfxKey?: string;
}

export interface StoryDecisionBranch {
  id: string;
  label: string;
  moralAlignment: 'honorable' | 'ruthless' | 'pragmatic';
  consequenceText: string;
  relationshipDelta?: RelationshipDelta;
  targetActorId?: string;
  unlockMissionTitle?: string;
  launchMatchType?: MatchType;
  launchBrawl?: boolean;
}

export interface StoryEpisodeDef {
  id: string;
  title: string;
  synopsis: string;
  zone: WorldZoneId;
  roomId: BackstageRoomId | null;
  castIds: string[];
  shots: CinematicShotDef[];
  decisionPrompt: string;
  decisions: StoryDecisionBranch[];
  endingSummary: string;
  isCustom?: boolean;
}

export interface MoralChoiceModalState {
  episodeTitle: string;
  prompt: string;
  targetActorId: string;
  options: StoryDecisionBranch[];
}

export interface StoryEndingSummary {
  title: string;
  alignmentLabel: string;
  summary: string;
  wins: number;
  losses: number;
  honorScore: number;
  ruthlessScore: number;
  keyAllies: string[];
  keyRivals: string[];
}
