import { StoryEpisodeDef } from './storyTypes';

const EPISODES_STORAGE_KEY = 'apex_story_creator_episodes_v1';

export const BUILT_IN_STORY_EPISODES: StoryEpisodeDef[] = [
  {
    id: 'ep_locker_confrontation',
    title: 'Locker Room Tension',
    synopsis: 'Apex Challenger corners Samstar outside the General Locker Room over tonight’s main event spot.',
    zone: 'arena_backstage',
    roomId: 'general_locker',
    castIds: ['samstar', 'apex_challenger'],
    shots: [
      {
        id: 's1',
        cameraMode: 'wide',
        zoom: 1.0,
        speakerId: 'apex_challenger',
        speakerName: 'Apex Challenger',
        line: '"Enjoy that main event graphic while it lasts. Everybody backstage knows whose face sells out the building."',
        animation: 'taunt',
        durationSec: 4.5,
      },
      {
        id: 's2',
        cameraMode: 'over_shoulder',
        zoom: 1.15,
        speakerId: 'samstar',
        speakerName: 'Samstar',
        line: '"You want the spot? Earn it under the stadium lights instead of blocking locker room doorways."',
        animation: 'none',
        durationSec: 4.5,
      },
      {
        id: 's3',
        cameraMode: 'close_up',
        zoom: 1.25,
        speakerId: 'apex_challenger',
        speakerName: 'Apex Challenger',
        line: '"Careful. One wrong step in this corridor and you won’t even make your entrance walk."',
        animation: 'punch',
        durationSec: 4.0,
      },
    ],
    decisionPrompt: 'How do you answer Apex Challenger’s backstage threat?',
    decisions: [
      {
        id: 'd_clean',
        label: 'Walk away calmly and sign a clean No-DQ match',
        moralAlignment: 'honorable',
        consequenceText: 'Respect rises across the locker room; match signed for tonight!',
        relationshipDelta: { respect: 12, rivalry: 14 },
        targetActorId: 'apex_challenger',
        launchMatchType: 'no_dq',
      },
      {
        id: 'd_brawl',
        label: 'Drop your bag and start a Backstage Brawl right now',
        moralAlignment: 'ruthless',
        consequenceText: 'Security scrambles as punches fly down the locker hallway!',
        relationshipDelta: { trust: -15, rivalry: 25, resentment: 18 },
        targetActorId: 'apex_challenger',
        launchBrawl: true,
      },
    ],
    endingSummary: 'Your backstage response sets the tone for tonight’s APEX Championship chase.',
  },
  {
    id: 'ep_parking_ambush',
    title: 'Parking Garage Ambush',
    synopsis: 'A late arrival in the Arena Parking Lot turns into a cold-blooded VIP garage ambush.',
    zone: 'parking_streets',
    roomId: null,
    castIds: ['marcus_cage', 'samstar'],
    shots: [
      {
        id: 'p1',
        cameraMode: 'tracking',
        zoom: 1.0,
        speakerId: 'marcus_cage',
        speakerName: 'Marcus Cage',
        line: '"Long walk from the VIP lot to Gorilla, isn’t it? Nowhere for officials to step in out here."',
        animation: 'taunt',
        durationSec: 4.5,
      },
      {
        id: 'p2',
        cameraMode: 'close_up',
        zoom: 1.2,
        speakerId: 'samstar',
        speakerName: 'Samstar',
        line: '"If you came out to the concrete looking for a fight, Cage, swing first."',
        animation: 'none',
        durationSec: 4.0,
      },
    ],
    decisionPrompt: 'Marcus Cage blocks the garage ramp. Make your call:',
    decisions: [
      {
        id: 'd_street_fight',
        label: 'Throw down on the parking asphalt!',
        moralAlignment: 'ruthless',
        consequenceText: 'Tires screech nearby as an unsanctioned parking lot brawl erupts!',
        relationshipDelta: { rivalry: 24, respect: 8 },
        targetActorId: 'marcus_cage',
        launchBrawl: true,
      },
      {
        id: 'd_cage_match',
        label: 'Demand a Steel Cage Match tonight instead',
        moralAlignment: 'honorable',
        consequenceText: 'GM Sterling locks in a Steel Cage clash for tonight’s broadcast.',
        relationshipDelta: { respect: 14, rivalry: 16 },
        targetActorId: 'marcus_cage',
        launchMatchType: 'steel_cage',
      },
    ],
    endingSummary: 'The parking garage incident shook the entire pre-show broadcast.',
  },
  {
    id: 'ep_contract_betrayal',
    title: 'Main Event Contract Signing',
    synopsis: 'GM Victor Sterling hosts a tense contract signing that threatens to erupt before the ink dries.',
    zone: 'arena_backstage',
    roomId: 'gm_office',
    castIds: ['gm_vance', 'rhea_vance', 'samstar'],
    shots: [
      {
        id: 'c1',
        cameraMode: 'wide',
        zoom: 1.0,
        speakerId: 'gm_vance',
        speakerName: 'Victor Sterling',
        line: '"Two contracts on my desk. Sign cleanly—because tonight the Championship hangs above a Ladder."',
        animation: 'none',
        durationSec: 4.8,
      },
      {
        id: 'c2',
        cameraMode: 'over_shoulder',
        zoom: 1.15,
        speakerId: 'rhea_vance',
        speakerName: 'Rhea Vance',
        line: '"No politics, no interference. May the better athlete climb first."',
        animation: 'taunt',
        durationSec: 4.2,
      },
    ],
    decisionPrompt: 'Sign the Championship Ladder contract cleanly or flip the table?',
    decisions: [
      {
        id: 'd_sign_clean',
        label: 'Shake hands & sign for a Ladder Match',
        moralAlignment: 'honorable',
        consequenceText: 'High mutual respect earned—the Ladder Match is official!',
        relationshipDelta: { trust: 14, respect: 16, loyalty: 10 },
        targetActorId: 'rhea_vance',
        launchMatchType: 'ladder',
      },
      {
        id: 'd_ambush_signing',
        label: 'Attack before the ink dries!',
        moralAlignment: 'ruthless',
        consequenceText: 'Trust shattered! GM Sterling threatens suspension as chaos breaks out.',
        relationshipDelta: { trust: -28, loyalty: -20, resentment: 26, rivalry: 22 },
        targetActorId: 'rhea_vance',
        launchBrawl: true,
      },
    ],
    endingSummary: 'The Main Event contract signing redefined every alliance backstage.',
  },
  {
    id: 'ep_hospital_visit',
    title: 'Hospital Recovery & Vow',
    synopsis: 'After a brutal PPV war, recovery at APEX General Hospital reveals who truly stands by your side.',
    zone: 'hospital',
    roomId: null,
    castIds: ['rhea_vance', 'samstar'],
    shots: [
      {
        id: 'h1',
        cameraMode: 'wide',
        zoom: 1.0,
        speakerId: 'rhea_vance',
        speakerName: 'Rhea Vance',
        line: '"Doctors cleared your shoulder ten minutes ago. Half the roster thought you were done for the season."',
        animation: 'none',
        durationSec: 4.6,
      },
      {
        id: 'h2',
        cameraMode: 'close_up',
        zoom: 1.2,
        speakerId: 'samstar',
        speakerName: 'Samstar',
        line: '"I’m not leaving this city until I reclaim the APEX Championship."',
        animation: 'taunt',
        durationSec: 4.0,
      },
    ],
    decisionPrompt: 'Form a Championship pact with Rhea Vance?',
    decisions: [
      {
        id: 'd_pact',
        label: 'Form a Tag Team & mutual Championship Pact',
        moralAlignment: 'honorable',
        consequenceText: 'A powerful alliance is forged outside APEX General Hospital!',
        relationshipDelta: { trust: 18, friendship: 16, loyalty: 18 },
        targetActorId: 'rhea_vance',
        launchMatchType: 'tag_team',
      },
      {
        id: 'd_solo',
        label: 'Decline help — chase singles gold alone',
        moralAlignment: 'pragmatic',
        consequenceText: 'You walk back toward the arena on your own terms.',
        relationshipDelta: { respect: 6, friendship: -4 },
        targetActorId: 'rhea_vance',
        launchMatchType: 'championship',
      },
    ],
    endingSummary: 'Medical clearance marks the start of your comeback chapter.',
  },
];

export function loadSavedCustomEpisodes(): StoryEpisodeDef[] {
  try {
    const raw = window.localStorage.getItem(EPISODES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoryEpisodeDef[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getAllStoryEpisodes(): StoryEpisodeDef[] {
  const custom = loadSavedCustomEpisodes();
  const merged = [...BUILT_IN_STORY_EPISODES];
  for (const ep of custom) {
    const idx = merged.findIndex((e) => e.id === ep.id);
    if (idx >= 0) merged[idx] = ep;
    else merged.push(ep);
  }
  return merged;
}

export function saveStoryCreatorEpisode(ep: StoryEpisodeDef): StoryEpisodeDef[] {
  const list = loadSavedCustomEpisodes();
  const next: StoryEpisodeDef = { ...ep, isCustom: true };
  const idx = list.findIndex((item) => item.id === next.id);
  if (idx >= 0) list[idx] = next;
  else list.unshift(next);
  try {
    window.localStorage.setItem(EPISODES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage quota warning
  }
  return getAllStoryEpisodes();
}

export function deleteStoryCreatorEpisode(id: string): StoryEpisodeDef[] {
  const list = loadSavedCustomEpisodes().filter((e) => e.id !== id);
  try {
    window.localStorage.setItem(EPISODES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  return getAllStoryEpisodes();
}
