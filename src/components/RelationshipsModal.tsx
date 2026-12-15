import React, { useState } from 'react';
import { Brain, Clock, Eye, HeartHandshake, MapPin, Shield, Users, X } from 'lucide-react';
import { ArenaController } from '../arena/WrestlingArenaScene';
import { BACKSTAGE_ROOMS } from '../backstage/buildBackstage';
import { StorySnapshot } from '../story/StoryManager';
import { WORLD_LOCATIONS } from '../world/WorldManager';

interface RelationshipsModalProps {
  open: boolean;
  controller: ArenaController | null;
  storySnap: StorySnapshot | null;
  onClose: () => void;
}

export function RelationshipsModal({ open, controller, storySnap, onClose }: RelationshipsModalProps) {
  const [tab, setTab] = useState<'roster' | 'memories'>('roster');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!open || !storySnap) return null;

  const activeDossier =
    storySnap.dossiers.find((d) => d.id === selectedId) ?? storySnap.dossiers[0] ?? null;
  const activeRel = activeDossier
    ? storySnap.relationships.find((r) => r.id === activeDossier.id)?.axes ?? null
    : null;

  const formatLocation = (zone: string, roomId: string | null) => {
    if (zone === 'arena_backstage' && roomId) {
      return BACKSTAGE_ROOMS.find((r) => r.id === roomId)?.name ?? 'Backstage';
    }
    return WORLD_LOCATIONS.find((l) => l.id === zone)?.name ?? zone;
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Roster Dossiers, 8-Axis Relationships &amp; Memory
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => controller?.story.advanceSchedulePhase()}
              className="flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-sky-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Clock className="w-3 h-3" />
              Phase: {storySnap.phaseOfDay.replace('_', ' ').toUpperCase()} (Advance)
            </button>
            <button
              type="button"
              onClick={() => setTab('roster')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                tab === 'roster' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              Roster Profiles
            </button>
            <button
              type="button"
              onClick={() => setTab('memories')}
              className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                tab === 'memories' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              Memory Log ({storySnap.memories.length})
            </button>
            <button
              type="button"
              onClick={() => {
                controller?.story.evaluateStoryEnding();
                onClose();
              }}
              className="px-2.5 py-1 rounded border border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] font-bold text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              Legacy Summary
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {tab === 'roster' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Left Roster Selector */}
              <div className="space-y-1.5">
                {storySnap.dossiers.map((d) => {
                  const selected = activeDossier?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSelectedId(d.id)}
                      className={`w-full p-2.5 rounded border text-left cursor-pointer ${
                        selected
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{d.name}</span>
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            d.status === 'injured'
                              ? 'text-rose-400'
                              : d.status === 'suspended'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                          }`}
                        >
                          {d.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                        {formatLocation(d.currentZone, d.currentRoomId)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Dossier + 8-Axis Relationships */}
              {activeDossier && (
                <div className="md:col-span-2 space-y-4">
                  <div className="rounded border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                      <div>
                        <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                          {activeDossier.roleTitle} · Mood: {activeDossier.mood.replace('_', ' ')}
                        </div>
                        <div className="text-lg font-black text-white">{activeDossier.name}</div>
                      </div>
                      <div className="text-right text-[11px] text-sky-300">
                        <div className="font-semibold">
                          {formatLocation(activeDossier.currentZone, activeDossier.currentRoomId)}
                        </div>
                        <div className="text-slate-400">{activeDossier.currentActivity}</div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300">{activeDossier.background}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeDossier.traits.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-semibold uppercase text-slate-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-[11px]">
                      <div className="space-y-1">
                        <div className="font-bold text-emerald-400 uppercase">Goals &amp; Motivations</div>
                        {activeDossier.goals.map((g) => (
                          <div key={g} className="text-slate-300">· {g}</div>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <div className="font-bold text-amber-300 uppercase">Fears &amp; Weaknesses</div>
                        {activeDossier.fears.map((f) => (
                          <div key={f} className="text-slate-300">· {f}</div>
                        ))}
                      </div>
                    </div>

                    {activeDossier.revealedSecrets.length > 0 && (
                      <div className="rounded border border-amber-500/40 bg-amber-950/30 p-2.5 text-[11px] text-amber-200">
                        <span className="font-bold uppercase mr-1">
                          <Eye className="inline w-3.5 h-3.5 mr-1" />
                          Exposed Secret:
                        </span>
                        {activeDossier.revealedSecrets.join(' · ')}
                      </div>
                    )}
                  </div>

                  {activeRel && (
                    <div className="rounded border border-slate-800 bg-slate-900/80 p-4 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                        <HeartHandshake className="w-4 h-4" />
                        8-Axis Relationship Standing
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        {(
                          [
                            ['Trust', activeRel.trust, 'bg-emerald-500'],
                            ['Friendship', activeRel.friendship, 'bg-sky-400'],
                            ['Respect', activeRel.respect, 'bg-teal-400'],
                            ['Loyalty', activeRel.loyalty, 'bg-indigo-400'],
                            ['Rivalry', activeRel.rivalry, 'bg-rose-500'],
                            ['Jealousy', activeRel.jealousy, 'bg-amber-400'],
                            ['Resentment', activeRel.resentment, 'bg-orange-500'],
                            ['Fear', activeRel.fear, 'bg-purple-400'],
                          ] as const
                        ).map(([label, val, barColor]) => (
                          <div key={label} className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-300">{label}</span>
                              <span className="font-bold tabular-nums text-white">{val}%</span>
                            </div>
                            <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                              <div className={`h-full ${barColor}`} style={{ width: `${val}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {storySnap.memories.map((mem) => (
                <div
                  key={mem.id}
                  className="flex items-start justify-between gap-3 rounded border border-slate-800 bg-slate-900/80 p-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <Brain className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                        Week {mem.week} · {mem.subjectName} · {mem.category}
                      </div>
                      <div className="text-slate-200 mt-0.5">{mem.summary}</div>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold tabular-nums shrink-0 ${
                      mem.impactScore >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {mem.impactScore >= 0 ? `+${mem.impactScore}` : mem.impactScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
