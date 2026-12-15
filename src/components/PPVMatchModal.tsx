import React, { useMemo, useState } from 'react';
import { Award, Check, ChevronLeft, ChevronRight, MonitorPlay, Play, Plus, Swords, Trash2, X } from 'lucide-react';
import {
  PPVEventConfig,
  deleteCustomPPVEvent,
  getAllPPVEvents,
  getPPVPosterDataUrl,
  saveCustomPPVEvent,
} from '../arena/ppvEvents';
import { ArenaController } from '../arena/WrestlingArenaScene';
import { WRESTLER_ROSTER } from '../entrances/wrestlerProfiles';
import { MATCH_TYPE_DEFS, MatchType } from '../gameplay/CombatEngine';

interface PPVMatchModalProps {
  open: boolean;
  controller: ArenaController | null;
  onClose: () => void;
  onOpenTitantronStudio: (wrestlerId: string) => void;
}

export function PPVMatchModal({
  open,
  controller,
  onClose,
  onOpenTitantronStudio,
}: PPVMatchModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedWrestlers, setSelectedWrestlers] = useState<string[]>([
    WRESTLER_ROSTER[0].id,
    WRESTLER_ROSTER[1].id,
  ]);
  const [matchType, setMatchType] = useState<MatchType>('no_dq');
  const [ppvEvents, setPpvEvents] = useState<PPVEventConfig[]>(() => getAllPPVEvents());
  const [selectedPpvId, setSelectedPpvId] = useState<string>('apex_wrestlemania');
  const [playEntrances, setPlayEntrances] = useState(true);
  const [inRingAnnounceTable, setInRingAnnounceTable] = useState(true);

  const [builderOpen, setBuilderOpen] = useState(false);
  const [customName, setCustomName] = useState('APEX Cyber Sunday');
  const [customTagline, setCustomTagline] = useState('FAN-VOTED CHAMPIONSHIP SHOWDOWN');
  const [customPrimary, setCustomPrimary] = useState('#10b981');
  const [customSecondary, setCustomSecondary] = useState('#f8fafc');
  const [customMood, setCustomMood] = useState<'weekly' | 'ple'>('ple');

  const compatibleTypes = useMemo(() => {
    const count = selectedWrestlers.length;
    return MATCH_TYPE_DEFS.filter((def) => count >= def.minWrestlers && count <= def.maxWrestlers);
  }, [selectedWrestlers.length]);

  const activeMatchDef = useMemo(() => {
    return (
      compatibleTypes.find((d) => d.id === matchType) ??
      compatibleTypes[0] ??
      MATCH_TYPE_DEFS[0]
    );
  }, [compatibleTypes, matchType]);

  const selectedPpv = useMemo(() => {
    return ppvEvents.find((e) => e.id === selectedPpvId) ?? ppvEvents[0];
  }, [ppvEvents, selectedPpvId]);

  if (!open) return null;

  const toggleWrestler = (id: string) => {
    setSelectedWrestlers((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) return prev;
        return prev.filter((w) => w !== id);
      }
      if (prev.length >= 6) return prev;
      return [...prev, id];
    });
  };

  const handleStepTo2 = () => {
    const firstValid = compatibleTypes[0];
    if (firstValid && !compatibleTypes.some((d) => d.id === matchType)) {
      setMatchType(firstValid.id);
    }
    setStep(2);
  };

  const handleSaveCustomPPV = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const id = `custom_${Date.now()}`;
    const nextList = saveCustomPPVEvent({
      id,
      name: customName.trim(),
      tagline: customTagline.trim() || 'APEX PREMIUM LIVE EVENT',
      venueSubtitle: `${customName.trim().toUpperCase()} STADIUM`,
      primaryHex: customPrimary,
      secondaryHex: customSecondary,
      lightingMood: customMood,
      badgeText: 'CUSTOM PLE',
      isCustom: true,
    });
    setPpvEvents(nextList);
    setSelectedPpvId(id);
    setBuilderOpen(false);
    controller?.applyPPVEvent(id);
  };

  const handleDeleteCustom = (id: string) => {
    const next = deleteCustomPPVEvent(id);
    setPpvEvents(next);
    if (selectedPpvId === id) {
      setSelectedPpvId(next[0].id);
    }
  };

  const handleLaunchMatch = () => {
    if (!controller) return;
    controller.story.stopCareer();
    onClose();
    controller.combat.startPPVMatch({
      wrestlerIds: selectedWrestlers,
      matchType: activeMatchDef.id,
      ppvEventId: selectedPpv.id,
      playEntrances,
      includeInRingAnnounceTable: inRingAnnounceTable,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-3xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <Swords className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider">
              PPV &amp; Exhibition Match Setup
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1 text-[11px] font-semibold">
              {[
                { n: 1, label: '1. Wrestlers' },
                { n: 2, label: '2. Match Type' },
                { n: 3, label: '3. PPV Event' },
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => {
                    if (s.n === 2) handleStepTo2();
                    else setStep(s.n as 1 | 2 | 3);
                  }}
                  className={`px-2 py-1 rounded cursor-pointer whitespace-nowrap shrink-0 ${
                    step === s.n
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {step === 1 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Select Superstars (2 to 4 from Roster)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    First selected superstar is your playable wrestler. Compatible match types unlock automatically.
                  </div>
                </div>
                <div className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-semibold tabular-nums">
                  {selectedWrestlers.length} Selected
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WRESTLER_ROSTER.map((w) => {
                  const idx = selectedWrestlers.indexOf(w.id);
                  const isSelected = idx >= 0;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleWrestler(w.id)}
                      className={`p-3 rounded border text-left cursor-pointer transition-colors ${
                        isSelected
                          ? idx === 0
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-sky-400 bg-sky-500/15'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-white">{w.name}</span>
                        <span className="text-[11px] font-bold tabular-nums text-emerald-400">
                          {isSelected ? (idx === 0 ? 'PLAYER 1' : `SLOT #${idx + 1}`) : `OVR ${w.stats.overall}`}
                        </span>
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
                        {w.nickname} · {w.finisherName}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded border border-slate-800 bg-slate-900/70 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">
                  Match Order:{' '}
                  <strong className="text-white">
                    {selectedWrestlers.map((id) => WRESTLER_ROSTER.find((w) => w.id === id)?.name).join(' vs ')}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => onOpenTitantronStudio(selectedWrestlers[0])}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-700 bg-slate-950 hover:bg-slate-800 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
                  Customize 9:16 Tron
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Compatible Match Stipulations ({compatibleTypes.length} Available for {selectedWrestlers.length} Superstars)
                </div>
                <div className="text-[11px] text-slate-400">
                  Select rules, ringside structures (Steel Cage, Ladder, Elimination Chamber), or Tag Team formatting.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MATCH_TYPE_DEFS.map((mt) => {
                  const compatible =
                    selectedWrestlers.length >= mt.minWrestlers &&
                    selectedWrestlers.length <= mt.maxWrestlers;
                  const active = activeMatchDef.id === mt.id;
                  return (
                    <button
                      key={mt.id}
                      type="button"
                      disabled={!compatible}
                      onClick={() => setMatchType(mt.id)}
                      className={`p-3 rounded border text-left transition-colors ${
                        !compatible
                          ? 'border-slate-900 bg-slate-950/60 text-slate-600 cursor-not-allowed'
                          : active
                            ? 'border-emerald-400 bg-emerald-500/15 text-white cursor-pointer'
                            : 'border-slate-800 bg-slate-900 text-slate-200 hover:border-slate-600 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{mt.label}</span>
                        <span className="text-[10px] font-semibold tabular-nums text-slate-400">
                          {mt.minWrestlers === mt.maxWrestlers
                            ? `${mt.minWrestlers} Wrestlers`
                            : `${mt.minWrestlers}-${mt.maxWrestlers} Wrestlers`}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">{mt.description}</div>
                    </button>
                  );
                })}
              </div>

              <label className="flex items-start gap-2.5 rounded border border-emerald-500/35 bg-slate-900/80 p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={inRingAnnounceTable}
                  onChange={(e) => setInRingAnnounceTable(e.target.checked)}
                  className="mt-0.5 accent-emerald-500"
                />
                <div>
                  <div className="font-bold text-white">
                    Place Breakable Announce Table Inside Ring
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Walk up to the announce table inside the ring [E] to pick from 10 under-ring weapons, or slam rivals through it to snap it in two.
                  </div>
                </div>
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Select Pay-Per-View Event &amp; Live Arena Branding
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Previewing a PPV updates Titantron screens, Apron LEDs, Barricades, and Arena Lighting live.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBuilderOpen((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {builderOpen ? 'Close Custom PPV Form' : 'Create Custom PPV'}
                </button>
              </div>

              {builderOpen && (
                <form
                  onSubmit={handleSaveCustomPPV}
                  className="rounded border border-emerald-500/40 bg-slate-900/90 p-3.5 space-y-3 text-xs"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] uppercase text-slate-400 mb-1">Event Name</label>
                      <input
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-slate-400 mb-1">Broadcast Tagline</label>
                      <input
                        type="text"
                        value={customTagline}
                        onChange={(e) => setCustomTagline(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 items-end">
                    <div>
                      <label className="block text-[10px] uppercase text-slate-400 mb-1">Primary Color</label>
                      <input
                        type="color"
                        value={customPrimary}
                        onChange={(e) => setCustomPrimary(e.target.value)}
                        className="w-full h-8 rounded border border-slate-700 bg-slate-950 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-slate-400 mb-1">Secondary Color</label>
                      <input
                        type="color"
                        value={customSecondary}
                        onChange={(e) => setCustomSecondary(e.target.value)}
                        className="w-full h-8 rounded border border-slate-700 bg-slate-950 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-slate-400 mb-1">Lighting Mood</label>
                      <select
                        value={customMood}
                        onChange={(e) => setCustomMood(e.target.value as 'weekly' | 'ple')}
                        className="w-full h-8 rounded border border-slate-700 bg-slate-950 px-2 text-white"
                      >
                        <option value="ple">Dramatic PLE</option>
                        <option value="weekly">Bright Weekly TV</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                    >
                      Save &amp; Apply Custom PPV
                    </button>
                  </div>
                </form>
              )}

              {/* Selected Event Poster Preview */}
              <div className="rounded border border-slate-800 bg-slate-950 p-3 flex flex-col sm:flex-row gap-3 items-center">
                <img
                  src={getPPVPosterDataUrl(selectedPpv)}
                  alt={selectedPpv.name}
                  className="w-full sm:w-56 h-26 object-cover rounded border border-slate-700"
                />
                <div className="flex-1 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {selectedPpv.badgeText} · {selectedPpv.lightingMood.toUpperCase()} LIGHTING
                  </div>
                  <div className="text-base font-black text-white uppercase">{selectedPpv.name}</div>
                  <div className="text-xs text-slate-300">{selectedPpv.tagline}</div>
                  <div className="text-[11px] text-slate-400 pt-1">
                    Stipulation: <span className="text-white font-semibold">{activeMatchDef.label}</span>
                  </div>
                </div>
              </div>

              {/* PPV Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {ppvEvents.map((ev) => {
                  const active = ev.id === selectedPpv.id;
                  return (
                    <div
                      key={ev.id}
                      onClick={() => {
                        setSelectedPpvId(ev.id);
                        controller?.applyPPVEvent(ev.id);
                      }}
                      className={`p-2.5 rounded border text-left cursor-pointer transition-colors ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/15'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0 border border-white/20"
                            style={{ backgroundColor: ev.primaryHex }}
                          />
                          <span className="text-xs font-bold text-white truncate">{ev.name}</span>
                        </div>
                        {ev.isCustom ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustom(ev.id);
                            }}
                            className="text-slate-500 hover:text-rose-400 cursor-pointer"
                            title="Delete Custom PPV"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        ) : active ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : null}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 truncate">{ev.tagline}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-5 py-3 bg-[#060a0e]">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={playEntrances}
              onChange={(e) => setPlayEntrances(e.target.checked)}
              className="accent-emerald-500"
            />
            Broadcast Entrance &amp; 9:16 Titantron
          </label>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((step - 1) as 1 | 2)}
                className="flex items-center gap-1 px-3 py-2 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
            {step === 1 && (
              <button
                type="button"
                onClick={handleStepTo2}
                className="flex items-center gap-1 px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
              >
                Next: Match Type
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex items-center gap-1 px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
              >
                Next: Choose PPV
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
            {step === 3 && (
              <button
                type="button"
                onClick={handleLaunchMatch}
                className="flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                <Award className="w-3.5 h-3.5" />
                Start {selectedPpv.name}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
