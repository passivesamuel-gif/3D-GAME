import { GM_PROFILE, WRESTLER_ROSTER, getWrestlerProfile } from '../entrances/wrestlerProfiles';
import {
  CharacterDossier,
  CharacterMood,
  DialogueTone,
  MemoryEntry,
  PersonalityTrait,
  RelationshipAxes,
  RelationshipDelta,
} from './storyTypes';

function clampStat(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

const DOSSIER_TEMPLATES: Record<
  string,
  {
    roleTitle: string;
    traits: PersonalityTrait[];
    goals: string[];
    motivations: string[];
    strengths: string[];
    weaknesses: string[];
    fears: string[];
    secrets: string[];
  }
> = {
  samstar: {
    roleTitle: 'Flagship Contender',
    traits: ['loyal', 'courageous', 'ambitious', 'honest'],
    goals: ['Win the APEX World Championship cleanly', 'Protect locker room integrity'],
    motivations: ['Respect of the live crowd', 'Proving technical mastery under pressure'],
    strengths: ['Clutch stamina in main events', 'Unshakeable ring composure'],
    weaknesses: ['Refuses cheap shortcuts when provoked', 'Takes betrayals personally'],
    fears: ['Career-ending shoulder injury', 'Letting down day-one allies'],
    secrets: ['Turned down a secret executive buyout to stay loyal to the roster'],
  },
  apex_challenger: {
    roleTitle: 'Primary Challenger',
    traits: ['arrogant', 'ambitious', 'manipulative', 'aggressive'],
    goals: ['Dethrone every top babyface', 'Control the main-event booking order'],
    motivations: ['Championship gold and prime-time spotlight', 'Total dominance'],
    strengths: ['Devastating heavy strikes', 'Psychological mind games'],
    weaknesses: ['Overconfidence during pinfalls', 'Paranoia over rising challengers'],
    fears: ['Becoming irrelevant off the PLE card', 'Losing cleanly in front of millions'],
    secrets: ['Paid off an anonymous tipster to ambush rivals in the parking lot'],
  },
  rhea_vance: {
    roleTitle: 'High-Voltage Vanguard',
    traits: ['courageous', 'honest', 'humble', 'ambitious'],
    goals: ['Headline an APEX Premium Live Event', 'Win a Steel Cage or Ladder classic'],
    motivations: ['High-risk athleticism', 'Earning respect across every division'],
    strengths: ['Explosive speed and counter-timing', 'Fearless aerial maneuvers'],
    weaknesses: ['Reckless dives when angry', 'Struggles against 2-on-1 ambushes'],
    fears: ['Being sidelined in the medical suite during PLE season'],
    secrets: ['Trained privately with GM Sterling’s former rival before signing with APEX'],
  },
  marcus_cage: {
    roleTitle: 'Concrete Heavyweight',
    traits: ['aggressive', 'jealous', 'selfish', 'cowardly'],
    goals: ['Break rivals through ringside tables', 'Intimidate GM Sterling into title shots'],
    motivations: ['Fear and infamy', 'Destruction'],
    strengths: ['Immense grapple strength', 'Weapon durability'],
    weaknesses: ['Slow recovery on missed finishers', 'Short temper when mocked'],
    fears: ['Being outsmarted in multi-man stipulation matches'],
    secrets: ['Has a hidden suspension warning on file for destroying a backstage interview set'],
  },
  gm_vance: {
    roleTitle: 'General Manager',
    traits: ['manipulative', 'ambitious', 'arrogant', 'loyal'],
    goals: ['Maximize APEX ratings and PPV buyrates', 'Prevent unauthorized backstage brawls'],
    motivations: ['Television ratings and order', 'Boardroom control'],
    strengths: ['Contract authority & security command', 'Master negotiator'],
    weaknesses: ['Folds under undeniable crowd pressure', 'Dislikes chaos outside the ring'],
    fears: ['Sponsor backlash from parking-lot violence'],
    secrets: ['Keeps two unsigned Championship contracts locked inside his office safe'],
  },
};

export class CharacterMemoryEngine {
  public dossiers = new Map<string, CharacterDossier>();
  public relationships = new Map<string, RelationshipAxes>();
  public memories: MemoryEntry[] = [];

  public reset(playerId: string): void {
    this.dossiers.clear();
    this.relationships.clear();
    this.memories = [];

    const rosterAndGm = [...WRESTLER_ROSTER, GM_PROFILE];
    for (const profile of rosterAndGm) {
      const tmpl = DOSSIER_TEMPLATES[profile.id] ?? {
        roleTitle: 'APEX Roster',
        traits: ['ambitious', 'honest'] as PersonalityTrait[],
        goals: ['Climb the APEX rankings'],
        motivations: ['Main-event glory'],
        strengths: ['Versatile ring offense'],
        weaknesses: ['Volatile temper'],
        fears: ['Losing streak'],
        secrets: ['Keeps a private training journal'],
      };

      this.dossiers.set(profile.id, {
        id: profile.id,
        name: profile.name,
        roleTitle: tmpl.roleTitle,
        traits: [...tmpl.traits],
        background: profile.bio,
        goals: [...tmpl.goals],
        motivations: [...tmpl.motivations],
        strengths: [...tmpl.strengths],
        weaknesses: [...tmpl.weaknesses],
        fears: [...tmpl.fears],
        secrets: [...tmpl.secrets],
        revealedSecrets: [],
        mood: profile.alignment === 'heel' ? 'guarded' : 'focused',
        status: 'active',
        injuryWeeksRemaining: 0,
        currentZone: 'arena_backstage',
        currentRoomId: profile.id === GM_PROFILE.id ? 'gm_office' : 'general_locker',
        currentActivity: 'Checking tonight’s run-sheet',
      });

      if (profile.id !== playerId) {
        const isHeel = profile.alignment === 'heel';
        const isAuthority = profile.alignment === 'authority';
        this.relationships.set(profile.id, {
          trust: isHeel ? 24 : isAuthority ? 52 : 64,
          friendship: isHeel ? 18 : isAuthority ? 40 : 58,
          respect: isHeel ? 42 : 68,
          loyalty: isHeel ? 15 : 55,
          rivalry: isHeel ? 56 : isAuthority ? 22 : 20,
          jealousy: isHeel ? 48 : 16,
          resentment: isHeel ? 44 : 12,
          fear: 14,
        });
      }
    }

    const playerName = getWrestlerProfile(playerId).name;
    this.addMemory(1, playerId, 'dialogue', `${playerName} arrived at APEX Arena ready for a championship run.`, 2);
  }

  public getRelationship(actorId: string): RelationshipAxes {
    return (
      this.relationships.get(actorId) ?? {
        trust: 50,
        friendship: 50,
        respect: 50,
        loyalty: 50,
        rivalry: 20,
        jealousy: 15,
        resentment: 15,
        fear: 10,
      }
    );
  }

  public applyRelationshipDelta(
    actorId: string,
    delta: RelationshipDelta,
    week: number,
    reason?: string,
    category: MemoryEntry['category'] = 'dialogue',
  ): RelationshipAxes {
    const cur = this.getRelationship(actorId);
    const dossier = this.dossiers.get(actorId);

    // Personality modifiers shape how strongly each character reacts!
    const traits = dossier?.traits ?? [];
    const trustScale = traits.includes('manipulative') ? 0.75 : traits.includes('loyal') ? 1.2 : 1.0;
    const rivalryScale = traits.includes('aggressive') || traits.includes('jealous') ? 1.25 : 1.0;

    const next: RelationshipAxes = {
      trust: clampStat(cur.trust + (delta.trust ?? 0) * trustScale),
      friendship: clampStat(cur.friendship + (delta.friendship ?? 0)),
      respect: clampStat(cur.respect + (delta.respect ?? 0)),
      loyalty: clampStat(cur.loyalty + (delta.loyalty ?? 0)),
      rivalry: clampStat(cur.rivalry + (delta.rivalry ?? 0) * rivalryScale),
      jealousy: clampStat(cur.jealousy + (delta.jealousy ?? 0)),
      resentment: clampStat(cur.resentment + (delta.resentment ?? 0)),
      fear: clampStat(cur.fear + (delta.fear ?? 0)),
    };
    this.relationships.set(actorId, next);

    if (dossier) {
      dossier.mood = this.deriveMood(next, traits);
    }

    if (reason) {
      const impact =
        (delta.trust ?? 0) +
        (delta.respect ?? 0) +
        (delta.friendship ?? 0) -
        (delta.rivalry ?? 0) -
        (delta.resentment ?? 0);
      this.addMemory(week, actorId, category, reason, impact);
    }
    return next;
  }

  private deriveMood(rel: RelationshipAxes, traits: PersonalityTrait[]): CharacterMood {
    if (rel.rivalry >= 78 || rel.resentment >= 70) return 'furious';
    if (rel.fear >= 65 && traits.includes('cowardly')) return 'anxious';
    if (rel.trust >= 75 && rel.respect >= 75) return 'proud';
    if (rel.rivalry >= 50) return 'fired_up';
    if (rel.trust < 35) return 'guarded';
    return 'calm';
  }

  public evaluateDialogueTone(
    actorId: string,
    tone: DialogueTone,
    week: number,
  ): { replyText: string; triggerBrawl: boolean; revealedSecret?: string } {
    const dossier = this.dossiers.get(actorId);
    const name = dossier?.name ?? getWrestlerProfile(actorId).name;
    const traits = dossier?.traits ?? [];
    const rel = this.getRelationship(actorId);

    switch (tone) {
      case 'respect': {
        this.applyRelationshipDelta(
          actorId,
          { trust: 10, friendship: 9, respect: 12, loyalty: 7, rivalry: -8, resentment: -6 },
          week,
          `Showed respect to ${name} backstage.`,
          'alliance',
        );
        return {
          replyText: traits.includes('arrogant')
            ? `"Glad you finally recognize who runs this locker room. Stay out of my lane and we'll stay civil."`
            : `"I respect your work ethic too. Watch your back tonight—word travels fast down these halls."`,
          triggerBrawl: false,
        };
      }
      case 'argue': {
        this.applyRelationshipDelta(
          actorId,
          { trust: -9, friendship: -10, respect: -4, rivalry: 16, resentment: 14 },
          week,
          `Heated argument backstage with ${name}.`,
          'dialogue',
        );
        const boilOver = rel.rivalry + 16 >= 90 && traits.includes('aggressive');
        return {
          replyText: boilOver
            ? `"Enough talk! You keep running your mouth—let's settle this right on the concrete!"`
            : `"Save the speeches for the commentary booth. When the bell rings, you won't have an excuse."`,
          triggerBrawl: boilOver,
        };
      }
      case 'negotiate': {
        const accepted = rel.trust >= 38 || traits.includes('manipulative');
        this.applyRelationshipDelta(
          actorId,
          accepted ? { trust: 8, loyalty: 10, respect: 6 } : { trust: -4, resentment: 5 },
          week,
          accepted ? `Negotiated a backstage understanding with ${name}.` : `Failed tense negotiation with ${name}.`,
          'dialogue',
        );
        return {
          replyText: accepted
            ? `"Smart business. You cover my flank tonight and I'll remember it when contracts are signed."`
            : `"Why would I cut a deal with someone who hasn't earned my trust?"`,
          triggerBrawl: false,
        };
      }
      case 'apologize': {
        this.applyRelationshipDelta(
          actorId,
          { resentment: -16, rivalry: -10, trust: 7, friendship: 6 },
          week,
          `Offered an apology to ${name}.`,
          'dialogue',
        );
        return {
          replyText: traits.includes('kind') || traits.includes('humble')
            ? `"Takes grit to own up to it. Clean slate—let's keep it professional inside the ring."`
            : `"An apology doesn't erase what happened, but I'll hold off for now."`,
          triggerBrawl: false,
        };
      }
      case 'threaten': {
        const scared = traits.includes('cowardly') && rel.respect >= 45;
        this.applyRelationshipDelta(
          actorId,
          {
            fear: scared ? 22 : 6,
            trust: -14,
            friendship: -12,
            rivalry: scared ? 6 : 22,
            resentment: 16,
          },
          week,
          `Confronted and threatened ${name} backstage.`,
          'dialogue',
        );
        const snap = !scared && (traits.includes('aggressive') || traits.includes('courageous')) && rel.rivalry >= 65;
        return {
          replyText: scared
            ? `"Easy—alright! Keep your head straight, I'm not looking for trouble in the hallway."`
            : snap
              ? `"You think threats rattle me?! Throw the first punch right now!"`
              : `"Careful who you step to. Security isn't around every corner in this building."`,
          triggerBrawl: snap,
        };
      }
      case 'lie': {
        const caught = traits.includes('honest') || rel.trust < 30;
        this.applyRelationshipDelta(
          actorId,
          caught
            ? { trust: -20, respect: -12, resentment: 18, rivalry: 12 }
            : { trust: 5, jealousy: 12 },
          week,
          caught ? `Caught in a backstage lie by ${name}.` : `Bluffed ${name} about rival locker room plans.`,
          'betrayal',
        );
        return {
          replyText: caught
            ? `"Don't play me for a fool—I know exactly what you told GM Sterling five minutes ago."`
            : `"Wait... seriously? If that's true, tonight's main event is about to blow wide open."`,
          triggerBrawl: false,
        };
      }
      case 'reveal_secret': {
        const secret = dossier?.secrets[0] ?? 'Secretly negotiated a title clause.';
        if (dossier && !dossier.revealedSecrets.includes(secret)) {
          dossier.revealedSecrets.push(secret);
        }
        this.applyRelationshipDelta(
          actorId,
          { trust: -16, resentment: 20, fear: 14, rivalry: 18 },
          week,
          `Exposed ${name}'s secret: "${secret}"`,
          'secret',
        );
        return {
          replyText: `"How the hell did you get hold of that?! Keep quiet if you know what's good for your career!"`,
          triggerBrawl: false,
          revealedSecret: secret,
        };
      }
      case 'ask_help': {
        const helps = rel.friendship >= 50 || rel.loyalty >= 52;
        this.applyRelationshipDelta(
          actorId,
          helps ? { loyalty: 12, friendship: 8, trust: 6 } : { respect: -4 },
          week,
          helps ? `Secured ${name}'s alliance for upcoming battles.` : `Asked ${name} for backup, but trust is too low.`,
          'alliance',
        );
        return {
          replyText: helps
            ? `"You've got it. If anyone tries jumping you 2-on-1 at ringside, I'm hitting the ramp."`
            : `"Build some real trust with me first before asking me to put my neck on the line."`,
          triggerBrawl: false,
        };
      }
      case 'challenge': {
        this.applyRelationshipDelta(
          actorId,
          { respect: 8, rivalry: 18 },
          week,
          `Issued an official match challenge to ${name}.`,
          'match',
        );
        return {
          replyText: `"Sign the paperwork at the Match-Booking Terminal or see me at Gorilla—challenge accepted!"`,
          triggerBrawl: false,
        };
      }
    }
  }

  public addMemory(
    week: number,
    subjectId: string,
    category: MemoryEntry['category'],
    summary: string,
    impactScore: number,
  ): void {
    const subjectName = getWrestlerProfile(subjectId).name;
    this.memories.unshift({
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      week,
      subjectId,
      subjectName,
      category,
      summary,
      impactScore,
    });
    if (this.memories.length > 60) {
      this.memories.length = 60;
    }
  }
}
