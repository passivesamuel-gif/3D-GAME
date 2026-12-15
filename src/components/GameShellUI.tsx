import React, { useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Camera,
  CarFront,
  ChevronRight,
  Clapperboard,
  Compass,
  FastForward,
  FileText,
  Globe,
  Hammer,
  Lightbulb,
  MapPin,
  MonitorPlay,
  RotateCcw,
  Smartphone,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { UNDER_RING_WEAPON_CATALOG, UnderRingWeaponOption } from '../arena/buildWeapons';
import { ArenaController } from '../arena/WrestlingArenaScene';
import { BACKSTAGE_ROOMS, BackstageRoomId } from '../backstage/buildBackstage';
import { WRESTLER_ROSTER } from '../entrances/wrestlerProfiles';
import { CombatHUDState, MATCH_TYPE_DEFS, MatchType } from '../gameplay/CombatEngine';
import { StorySnapshot } from '../story/StoryManager';
import { getRegisteredVehicles } from '../vehicles/vehicleCatalog';
import { WORLD_LOCATIONS } from '../world/WorldManager';
import { DevReportModal } from './DevReportModal';
import { GameControllerOverlay } from './GameControllerOverlay';
import { PPVMatchModal } from './PPVMatchModal';
import { PhoneModal } from './PhoneModal';
import { RelationshipsModal } from './RelationshipsModal';
import { StoryCreatorModal } from './StoryCreatorModal';
import { VehicleGarageModal } from './VehicleGarageModal';

interface GameShellUIProps {
  controller: ArenaController | null;
  combatHud: CombatHUDState | null;
  storySnap: StorySnapshot | null;
  onOpenTitantronStudio: (wrestlerId?: string) => void;
}

export function GameShellUI({
  controller,
  combatHud,
  storySnap,
  onOpenTitantronStudio,
}: GameShellUIProps) {
  const [ppvModalOpen, setPpvModalOpen] = useState(false);
  const [storyStartOpen, setStoryStartOpen] = useState(false);
  const [backstageMapOpen, setBackstageMapOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [relationshipsOpen, setRelationshipsOpen] = useState(false);
  const [storyCreatorOpen, setStoryCreatorOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [garageCount, setGarageCount] = useState(() => getRegisteredVehicles().length);
  const [reportOpen, setReportOpen] = useState(false);
  const [underRingOpen, setUnderRingOpen] = useState(false);
  const [controllerVisible, setControllerVisible] = useState(true);

  const [bookingOpponent, setBookingOpponent] = useState(WRESTLER_ROSTER[1].id);
  const [bookingType, setBookingType] = useState<MatchType>('singles');

  const phase = combatHud?.phase ?? 'inspector';
  const vehicleHud = storySnap?.vehicleHud;
  const isDriving = Boolean(vehicleHud?.inVehicle);

  const handleStartStory = (chosenId: string) => {
    if (!controller) return;
    setStoryStartOpen(false);
    controller.story.startNewCareer(chosenId);
  };

  const handleExitToInspector = () => {
    if (!controller) return;
    controller.story.stopCareer();
    controller.combat.exitToInspector();
  };

  const anyModalBlockingPad = Boolean(
    ppvModalOpen ||
      storyStartOpen ||
      backstageMapOpen ||
      phoneOpen ||
      relationshipsOpen ||
      storyCreatorOpen ||
      garageOpen ||
      reportOpen ||
      underRingOpen ||
      storySnap?.dialogue ||
      storySnap?.inspectModal ||
      storySnap?.bookingPanelOpen ||
      storySnap?.cinematicState?.active ||
      storySnap?.moralChoiceModal ||
      storySnap?.endingSummary ||
      combatHud?.winnerName,
  );

  useEffect(() => {
    if (!controller) return;
    controller.combat.onUnderRingPickerRequest = () => setUnderRingOpen(true);
    return () => {
      controller.combat.onUnderRingPickerRequest = undefined;
    };
  }, [controller]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Escape' && underRingOpen) {
        setUnderRingOpen(false);
        return;
      }
      if (
        (e.key === 'u' || e.key === 'U') &&
        (phase === 'match' || phase === 'brawl') &&
        combatHud?.player?.nearUnderRingStash &&
        !anyModalBlockingPad
      ) {
        e.preventDefault();
        setUnderRingOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, combatHud?.player?.nearUnderRingStash, anyModalBlockingPad, underRingOpen]);

  return (
    <>
      {/* Top Broadcast Mode Switcher Bar */}
      <div className="fixed top-3 right-3 z-30 flex flex-wrap items-center gap-1.5">
        {phase !== 'inspector' && (
          <button
            type="button"
            onClick={handleExitToInspector}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 bg-[#080d11]/95 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            Arena Inspector
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setPpvModalOpen(true);
            setStoryStartOpen(false);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-emerald-500/60 bg-emerald-500 text-slate-950 hover:bg-emerald-400 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Swords className="w-3.5 h-3.5" />
          Play Match
        </button>

        <button
          type="button"
          onClick={() => {
            setStoryStartOpen((v) => !v);
            setPpvModalOpen(false);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-emerald-500/40 bg-[#080d11]/95 text-emerald-300 hover:bg-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Briefcase className="w-3.5 h-3.5" />
          Story Mode
        </button>

        <button
          type="button"
          onClick={() => {
            setStoryCreatorOpen(true);
            setStoryStartOpen(false);
            setPpvModalOpen(false);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-sky-500/40 bg-[#080d11]/95 text-sky-300 hover:bg-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Clapperboard className="w-3.5 h-3.5" />
          Story Creator
        </button>

        <button
          type="button"
          onClick={() => {
            setGarageOpen(true);
            setPpvModalOpen(false);
            setStoryStartOpen(false);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-amber-500/40 bg-[#080d11]/95 text-amber-300 hover:bg-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <CarFront className="w-3.5 h-3.5" />
          Garage ({garageCount})
        </button>

        <button
          type="button"
          onClick={() => onOpenTitantronStudio(storySnap?.playerId ?? WRESTLER_ROSTER[0].id)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 bg-[#080d11]/95 text-slate-200 hover:bg-slate-800 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
        >
          <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
          Titantron 9:16
        </button>

        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-700 bg-[#080d11]/95 text-slate-300 hover:bg-slate-800 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-sky-400" />
          World Report
        </button>
      </div>

      <PPVMatchModal
        open={ppvModalOpen}
        controller={controller}
        onClose={() => setPpvModalOpen(false)}
        onOpenTitantronStudio={(wId) => {
          setPpvModalOpen(false);
          onOpenTitantronStudio(wId);
        }}
      />

      <PhoneModal
        open={phoneOpen}
        controller={controller}
        storySnap={storySnap}
        onClose={() => setPhoneOpen(false)}
      />

      <RelationshipsModal
        open={relationshipsOpen}
        controller={controller}
        storySnap={storySnap}
        onClose={() => setRelationshipsOpen(false)}
      />

      <StoryCreatorModal
        open={storyCreatorOpen}
        controller={controller}
        onClose={() => setStoryCreatorOpen(false)}
      />

      <VehicleGarageModal
        open={garageOpen}
        controller={controller}
        onClose={() => setGarageOpen(false)}
        onVehiclesChanged={setGarageCount}
      />

      <DevReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />

      {/* Story Career Superstar Selection */}
      {storyStartOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider">APEX Story Mode</h2>
              </div>
              <button
                type="button"
                onClick={() => setStoryStartOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-300">
                Choose your superstar to roam all 11 backstage facilities, cut promos, confront rivals in corridors, book title matches, and walk out through Gorilla.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WRESTLER_ROSTER.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleStartStory(w.id)}
                    className="p-3 rounded border border-slate-700 bg-slate-900 hover:border-emerald-400 hover:bg-emerald-950/30 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-white">{w.name}</span>
                      <span className="text-[11px] font-semibold text-emerald-400 tabular-nums">
                        OVR {w.stats.overall}
                      </span>
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
                      {w.nickname}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">{w.bio}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Entrance Lower-Third Broadcast Overlay */}
      {phase === 'entrance' && combatHud?.entrance && (
        <div className="fixed bottom-8 left-6 right-6 z-20 flex items-end justify-between pointer-events-none">
          <div className="rounded border border-emerald-500/60 border-t-2 bg-[#070b0f]/95 px-5 py-3 shadow-2xl max-w-md">
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              {combatHud.entrance.nickname}
            </div>
            <div className="text-2xl font-black uppercase tracking-tight text-white">
              {combatHud.entrance.wrestlerName}
            </div>
          </div>
          <button
            type="button"
            onClick={() => controller?.combat.skipEntrance()}
            className="pointer-events-auto flex items-center gap-1.5 px-4 py-2 rounded border border-slate-700 bg-[#080d11]/95 hover:bg-slate-800 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5 text-emerald-400" />
            Skip Entrance
          </button>
        </div>
      )}

      {/* Cinematic Cutscene Letterbox Caption Bar */}
      {storySnap?.cinematicState?.active && (
        <div className="fixed inset-x-0 bottom-6 z-35 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-2xl rounded-lg border border-emerald-500/50 bg-[#070b0f]/95 p-4 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              <span>
                {storySnap.cinematicState.episodeTitle} · Shot {storySnap.cinematicState.shotIndex + 1}/{storySnap.cinematicState.totalShots} ({storySnap.cinematicState.cameraMode.replace('_', ' ')})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => controller?.story.cinematic.nextShot()}
                  className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => controller?.story.cinematic.skip()}
                  className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
                >
                  Skip Scene
                </button>
              </div>
            </div>
            <div className="text-sm font-black text-white">{storySnap.cinematicState.speakerName}</div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {storySnap.cinematicState.line}
            </p>
          </div>
        </div>
      )}

      {/* Moral Choice Branching Modal */}
      {storySnap?.moralChoiceModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-lg border border-emerald-500/60 bg-[#080d12] p-5 text-slate-100 shadow-2xl space-y-3.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              {storySnap.moralChoiceModal.episodeTitle} · Story Decision
            </div>
            <div className="text-base font-bold text-white">{storySnap.moralChoiceModal.prompt}</div>
            <div className="space-y-2 pt-1">
              {storySnap.moralChoiceModal.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => controller?.story.chooseMoralDecision(opt.id)}
                  className={`w-full p-3 rounded border text-left cursor-pointer ${
                    opt.moralAlignment === 'ruthless'
                      ? 'border-rose-500/50 bg-rose-950/40 hover:bg-rose-900/50'
                      : 'border-emerald-500/50 bg-slate-900 hover:bg-emerald-950/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>{opt.label}</span>
                    <span className="text-[10px] uppercase text-amber-300">{opt.moralAlignment}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{opt.consequenceText}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Story Ending & Legacy Summary Modal */}
      {storySnap?.endingSummary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-lg border border-amber-400/60 bg-[#080d12] p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
              APEX Story Legacy · {storySnap.endingSummary.alignmentLabel}
            </div>
            <div className="text-2xl font-black text-white">{storySnap.endingSummary.title}</div>
            <p className="text-xs text-slate-300 leading-relaxed">{storySnap.endingSummary.summary}</p>
            <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-900/90 p-3 rounded border border-slate-800 tabular-nums">
              <div>Record: {storySnap.endingSummary.wins}W - {storySnap.endingSummary.losses}L</div>
              <div>Honor / Ruthless: {storySnap.endingSummary.honorScore} / {storySnap.endingSummary.ruthlessScore}</div>
              <div>Allies: {storySnap.endingSummary.keyAllies.join(', ') || 'None yet'}</div>
              <div>Rivals: {storySnap.endingSummary.keyRivals.join(', ') || 'None yet'}</div>
            </div>
            <button
              type="button"
              onClick={() => controller?.story.closeEndingSummary()}
              className="w-full py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Continue Career
            </button>
          </div>
        </div>
      )}

      {/* Story Mode Backstage HUD */}
      {phase === 'backstage' && storySnap?.active && (
        <>
          {/* Right Career Status Card */}
          <div className="fixed top-14 right-3 z-20 w-72 rounded border border-slate-700 bg-[#080d11]/95 p-3 text-xs text-slate-200 shadow-xl space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <div>
                <div className="font-bold text-emerald-400 uppercase tracking-wider text-[11px]">
                  Week {storySnap.week} · Rank #{storySnap.contenderRank}
                </div>
                <div className="font-semibold text-white">{storySnap.playerName}</div>
              </div>
              <div className="text-right tabular-nums text-[11px] text-slate-400">
                <div>{storySnap.wins}W - {storySnap.losses}L</div>
                {storySnap.trainingBoostHp > 0 && (
                  <div className="text-emerald-400">+{storySnap.trainingBoostHp} HP Gym</div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-sky-300">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="font-semibold truncate">
                {storySnap.activeZone === 'arena_backstage'
                  ? storySnap.currentRoom?.name ?? 'Stage Corridor'
                  : WORLD_LOCATIONS.find((l) => l.id === storySnap.activeZone)?.name}
              </span>
            </div>

            {storySnap.carriedPropLabel && (
              <div className="flex items-center justify-between rounded bg-amber-950/50 border border-amber-500/40 px-2.5 py-1 text-[11px] text-amber-300">
                <span className="truncate">Carrying: {storySnap.carriedPropLabel}</span>
                <button
                  type="button"
                  onClick={() => controller?.story.throwCarriedProp()}
                  className="ml-2 font-bold underline cursor-pointer shrink-0"
                >
                  Throw (T)
                </button>
              </div>
            )}

            <div className="text-[11px] text-slate-300 leading-snug bg-slate-900/90 rounded p-2 border border-slate-800">
              {storySnap.objectiveText}
            </div>

            {storySnap.activeBookedMatch && (
              <div className="rounded bg-emerald-950/50 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] text-emerald-300">
                Booked: vs {storySnap.activeBookedMatch.opponentName} ({storySnap.activeBookedMatch.matchType.replace(/_/g, ' ')})
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => setBackstageMapOpen(true)}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                World Map
              </button>
              <button
                type="button"
                onClick={() => controller?.story.setBookingPanelOpen(true)}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                Match Card
              </button>
              <button
                type="button"
                onClick={() => setPhoneOpen(true)}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-sky-500/40 bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-sky-300 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Phone ({storySnap.unreadPhoneCount})
              </button>
              <button
                type="button"
                onClick={() => setRelationshipsOpen(true)}
                className="flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-amber-500/40 bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-amber-300 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                Roster &amp; Memory
              </button>
            </div>
          </div>

          {/* Active Vehicle Speedometer & Cockpit Controls */}
          {isDriving && vehicleHud && (
            <div className="fixed top-14 left-3 z-20 rounded border border-emerald-500/50 bg-[#080d11]/95 px-4 py-2.5 text-xs text-slate-100 shadow-2xl space-y-2 w-64">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {vehicleHud.brand}
                  </div>
                  <div className="font-bold text-white text-sm">{vehicleHud.vehicleName}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-xl font-black text-emerald-400 leading-none">
                    {vehicleHud.speedMph}
                  </div>
                  <div className="text-[10px] text-slate-400">MPH · GEAR {vehicleHud.gear}</div>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                <span>Damage: {vehicleHud.damagePercent}%</span>
                <span className="text-sky-300">
                  {vehicleHud.parkedBay ? `Parked: ${vehicleHud.parkedBay}` : `Cam: ${vehicleHud.cameraMode}`}
                </span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    controller?.vehicles.cycleCameraMode();
                    controller?.story.emitSnapshot();
                  }}
                  className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  <Camera className="w-3 h-3 text-emerald-400" />
                  Cam (C)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    controller?.vehicles.toggleHeadlights();
                    controller?.story.emitSnapshot();
                  }}
                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    vehicleHud.headlightsOn
                      ? 'bg-amber-500/20 border border-amber-400/50 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <Lightbulb className="w-3 h-3" />
                  Lights (L)
                </button>
              </div>
            </div>
          )}

          {/* Context-Sensitive Interact Button */}
          {storySnap.nearbyInteraction && !storySnap.dialogue && !storySnap.inspectModal && !storySnap.bookingPanelOpen && (
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => controller?.story.interactNearby()}
                className="flex items-center gap-2 px-4 py-2 rounded-md border border-emerald-400 bg-[#080d11]/95 hover:bg-emerald-950 text-xs font-bold text-emerald-300 shadow-2xl cursor-pointer whitespace-nowrap"
              >
                <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-mono">E</span>
                <span>{storySnap.nearbyInteraction.label}</span>
              </button>
              {storySnap.nearbyInteraction.secondaryLabel && (
                <button
                  type="button"
                  onClick={() => {
                    if (storySnap.carriedPropLabel) {
                      controller?.story.throwCarriedProp();
                    } else {
                      controller?.story.knockNearbyDoor();
                    }
                  }}
                  className="px-3 py-2 rounded-md border border-amber-400/60 bg-[#080d11]/95 hover:bg-amber-950 text-xs font-bold text-amber-300 shadow-2xl cursor-pointer whitespace-nowrap"
                >
                  {storySnap.nearbyInteraction.secondaryLabel}
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* World & Backstage Fast Travel Modal (4 Connected World Zones + 15 Backstage Rooms) */}
      {backstageMapOpen && storySnap && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-3xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider">
                  APEX Connected World &amp; Backstage Directory
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBackstageMapOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  City &amp; Stadium World Zones
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WORLD_LOCATIONS.map((loc) => {
                    const isZoneHere = storySnap.activeZone === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          void controller?.story.travelToWorldZone(loc.id);
                          setBackstageMapOpen(false);
                        }}
                        className={`p-3 rounded border text-left transition-colors cursor-pointer ${
                          isZoneHere
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-slate-700 bg-slate-900 hover:border-emerald-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{loc.name}</span>
                          {loc.supportsVehicles && (
                            <span className="text-[10px] font-semibold uppercase text-amber-300">
                              Vehicles
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">{loc.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-2">
                  Backstage Complex ({BACKSTAGE_ROOMS.length} Connected Rooms)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {BACKSTAGE_ROOMS.map((room) => {
                    const isHere =
                      storySnap.activeZone === 'arena_backstage' &&
                      storySnap.currentRoom?.id === room.id;
                    const roomNpcs = storySnap.npcs.filter((n) => n.roomId === room.id);
                    return (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => {
                          controller?.story.teleportToRoom(room.id as BackstageRoomId);
                          setBackstageMapOpen(false);
                        }}
                        className={`p-2.5 rounded border text-left transition-colors cursor-pointer ${
                          isHere
                            ? 'border-emerald-400 bg-emerald-500/15'
                            : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-white">{room.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">{room.description}</div>
                        {roomNpcs.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {roomNpcs.map((n) => (
                              <span
                                key={n.id}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-medium"
                              >
                                <Users className="w-2.5 h-2.5" />
                                {n.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inspect / Readable Document / Security Console Modal */}
      {storySnap?.inspectModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-lg border border-sky-500/50 bg-[#080d12] text-slate-100 shadow-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  {storySnap.inspectModal.subtitle}
                </div>
                <div className="text-base font-bold text-white">{storySnap.inspectModal.title}</div>
              </div>
              <button
                type="button"
                onClick={() => controller?.story.closeInspectModal()}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed bg-slate-900/90 rounded p-3 border border-slate-800">
              {storySnap.inspectModal.body}
            </p>
            <button
              type="button"
              onClick={() => controller?.story.closeInspectModal()}
              className="w-full py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Story Dialogue & Confrontation Modal */}
      {storySnap?.dialogue && (
        <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-lg rounded-lg border border-emerald-500/50 bg-[#080d12] text-slate-100 shadow-2xl p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-emerald-400 font-bold">
                <span>{storySnap.dialogue.roomName}</span>
                <span>{storySnap.dialogue.speakerRole}</span>
              </div>
              <div className="text-lg font-bold text-white mt-0.5">{storySnap.dialogue.speakerName}</div>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed bg-slate-900/80 rounded p-3 border border-slate-800">
              {storySnap.dialogue.text}
            </p>
            <div className="space-y-1.5">
              {storySnap.dialogue.choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => controller?.story.handleDialogueChoice(c.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded border text-xs font-semibold cursor-pointer ${
                    c.tone === 'brawl'
                      ? 'border-rose-500/60 bg-rose-950/60 text-rose-200 hover:bg-rose-900/70'
                      : c.tone === 'book'
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <span>{c.label}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Match-Booking Office Terminal Modal */}
      {storySnap?.bookingPanelOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider">Official Match-Booking Terminal</h2>
              </div>
              <button
                type="button"
                onClick={() => controller?.story.setBookingPanelOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Scheduled Card Offers (Week {storySnap.week})
                </div>
                <div className="space-y-2">
                  {storySnap.bookedMatches.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 bg-slate-900 p-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">
                          vs {m.opponentName}{' '}
                          {m.titleOnTheLine && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                              TITLE MATCH
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 uppercase">
                          {m.matchType.replace(/_/g, ' ')} · Status: {m.status}
                        </div>
                      </div>
                      {m.status === 'offered' && (
                        <button
                          type="button"
                          onClick={() => controller?.story.bookCustomMatch(m.opponentId, m.matchType, m.id)}
                          className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                        >
                          Accept &amp; Book
                        </button>
                      )}
                      {m.status === 'booked' && (
                        <span className="px-2.5 py-1 rounded bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-semibold">
                          Locked In — Head to Gorilla
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Issue Custom Challenge
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Opponent</label>
                    <select
                      value={bookingOpponent}
                      onChange={(e) => setBookingOpponent(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                    >
                      {WRESTLER_ROSTER.filter((w) => w.id !== storySnap.playerId).map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} (OVR {w.stats.overall})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Match Type</label>
                    <select
                      value={bookingType}
                      onChange={(e) => setBookingType(e.target.value as MatchType)}
                      className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                    >
                      {MATCH_TYPE_DEFS.map((mt) => (
                        <option key={mt.id} value={mt.id}>
                          {mt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="text-[11px] text-slate-400">
                    Rivalry Heat:{' '}
                    {storySnap.rivalries.find((r) => r.wrestlerId === bookingOpponent)?.heat ?? 20}%
                  </div>
                  <button
                    type="button"
                    onClick={() => controller?.story.bookCustomMatch(bookingOpponent, bookingType)}
                    className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer"
                  >
                    Sign Match Contract
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Match & Backstage Brawl Combat HUD */}
      {(phase === 'match' || phase === 'brawl') && combatHud?.player && combatHud?.opponent && (
        <>
          {/* Top Health, Stamina & Momentum Bars */}
          <div className="fixed top-14 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-3 pointer-events-none">
            {/* Player Meter */}
            <div className="w-[min(320px,44vw)] rounded border border-slate-700 bg-[#080d11]/95 p-2.5 shadow-xl">
              <div className="flex items-center justify-between text-xs font-bold text-white mb-1">
                <span>{combatHud.player.name}</span>
                <span className="tabular-nums text-emerald-400">
                  {combatHud.player.hp}/{combatHud.player.maxHp}
                </span>
              </div>
              <div className="h-2.5 w-full rounded bg-slate-800 overflow-hidden mb-1.5">
                <div
                  className="h-full bg-emerald-500 transition-all duration-100"
                  style={{ width: `${(combatHud.player.hp / combatHud.player.maxHp) * 100}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] text-slate-400 mb-0.5">STAMINA</div>
                  <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${combatHud.player.stamina}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 mb-0.5">
                    {combatHud.player.momentum >= 100 ? 'FINISHER READY (F)' : 'MOMENTUM'}
                  </div>
                  <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full ${
                        combatHud.player.momentum >= 100 ? 'bg-amber-400' : 'bg-amber-500/80'
                      }`}
                      style={{ width: `${combatHud.player.momentum}%` }}
                    />
                  </div>
                </div>
              </div>
              {combatHud.player.heldWeaponLabel && (
                <div className="mt-1.5 text-[10px] font-semibold text-amber-300 uppercase">
                  Equipped: {combatHud.player.heldWeaponLabel}
                </div>
              )}
            </div>

            {/* Center Timer / PPV Event / Pinfall Indicator */}
            <div className="rounded border border-slate-700 bg-[#080d11]/95 px-3 py-1.5 text-center shadow-xl">
              <div className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">
                {combatHud.ppvEventName}
              </div>
              <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                {phase === 'brawl' ? 'BACKSTAGE BRAWL' : combatHud.matchType.replace(/_/g, ' ')}
              </div>
              <div className="text-sm font-bold text-white tabular-nums">
                {Math.floor(combatHud.matchTimer / 60)}:
                {String(Math.floor(combatHud.matchTimer % 60)).padStart(2, '0')}
              </div>
              {combatHud.pinActive && (
                <div className="text-xs font-black text-amber-400 mt-0.5">
                  COUNT: {combatHud.pinCount}
                </div>
              )}
              {combatHud.matchType === 'ladder' && combatHud.ladderProgress > 0 && (
                <div className="mt-1 w-28 mx-auto">
                  <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${combatHud.ladderProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Opponent Meter */}
            <div className="w-[min(320px,44vw)] rounded border border-slate-700 bg-[#080d11]/95 p-2.5 shadow-xl space-y-1.5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-white mb-1">
                  <span>{combatHud.opponent.name}</span>
                  <span className="tabular-nums text-sky-400">
                    {combatHud.opponent.hp}/{combatHud.opponent.maxHp}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded bg-slate-800 overflow-hidden mb-1.5">
                  <div
                    className="h-full bg-sky-500 transition-all duration-100"
                    style={{ width: `${(combatHud.opponent.hp / combatHud.opponent.maxHp) * 100}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-[10px] text-slate-400 mb-0.5">STAMINA</div>
                    <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${combatHud.opponent.stamina}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 mb-0.5">MOMENTUM</div>
                    <div className="h-1.5 rounded bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-500/80"
                        style={{ width: `${combatHud.opponent.momentum}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              {combatHud.extraOpponents.length > 0 && (
                <div className="border-t border-slate-800 pt-1 space-y-1">
                  {combatHud.extraOpponents.map((eo) => (
                    <div key={eo.id} className="flex items-center justify-between gap-2 text-[10px]">
                      <span className={eo.eliminated ? 'text-slate-500 line-through' : 'text-slate-200 font-semibold'}>
                        {eo.name}
                      </span>
                      <span className="tabular-nums text-sky-300">
                        {eo.eliminated ? 'OUT' : `${eo.hp}/${eo.maxHp}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Center Callout Banner */}
          {combatHud.bannerText && !combatHud.winnerName && (
            <div className="fixed top-36 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <div className="rounded border border-emerald-400/60 bg-[#080d11]/95 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-emerald-300 shadow-2xl">
                {combatHud.bannerText}
              </div>
            </div>
          )}

          {/* Contextual Weapon / Apron / Cage / Ladder / Under-Ring Stash Prompt */}
          {!combatHud.winnerName &&
            (combatHud.specialPrompt ||
              combatHud.player.nearbyWeaponLabel ||
              combatHud.player.canEnterExitRing ||
              combatHud.player.nearUnderRingStash) && (
              <div className="fixed bottom-48 sm:bottom-44 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 pointer-events-none">
                {(combatHud.specialPrompt ||
                  combatHud.player.nearbyWeaponLabel ||
                  combatHud.player.canEnterExitRing) && (
                  <div className="rounded border border-amber-400/50 bg-[#080d11]/95 px-3 py-1 text-[11px] font-semibold text-amber-300 whitespace-nowrap">
                    {combatHud.specialPrompt
                      ? combatHud.specialPrompt
                      : combatHud.player.nearbyWeaponLabel
                        ? `[E] Grab ${combatHud.player.nearbyWeaponLabel}`
                        : '[E] Climb In / Out of Ring'}
                  </div>
                )}
                {combatHud.player.nearUnderRingStash && (
                  <button
                    type="button"
                    onClick={() => setUnderRingOpen(true)}
                    className="pointer-events-auto flex items-center gap-1.5 rounded border border-emerald-400/70 bg-[#080d11]/95 hover:bg-emerald-950 px-3 py-1 text-[11px] font-bold text-emerald-300 shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    <Hammer className="w-3.5 h-3.5 text-emerald-400" />
                    [U] Under-Ring Weapons ({UNDER_RING_WEAPON_CATALOG.length})
                  </button>
                )}
              </div>
            )}

          {/* 10-Option Under-Ring Weapons & Props Picker Modal */}
          {underRingOpen && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
              <div className="w-full max-w-2xl rounded-lg border border-emerald-500/50 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
                <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Hammer className="w-4 h-4 text-emerald-400" />
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      Under-Ring Weapons &amp; Match Props ({UNDER_RING_WEAPON_CATALOG.length} Options)
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUnderRingOpen(false)}
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 overflow-y-auto space-y-4">
                  {(
                    [
                      { key: 'strike', heading: 'Strike Weapons (Equip Directly)' },
                      { key: 'table', heading: 'Breakable Folding Tables (Snap Into Two Halves)' },
                      { key: 'ladder', heading: 'Aluminum A-Frame Ladders (6-Step & 10-Step)' },
                      { key: 'announce', heading: 'Breakable Broadcast Announce Table' },
                    ] as const
                  ).map((section) => {
                    const items = UNDER_RING_WEAPON_CATALOG.filter(
                      (item) => item.category === section.key,
                    );
                    return (
                      <div key={section.key} className="space-y-2">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                          {section.heading}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {items.map((opt: UnderRingWeaponOption) => (
                            <button
                              key={opt.kind}
                              type="button"
                              onClick={() => {
                                controller?.combat.pullWeaponFromUnderRing(opt.kind);
                                setUnderRingOpen(false);
                              }}
                              className="p-3 rounded border border-slate-800 bg-slate-900 hover:border-emerald-400 hover:bg-emerald-500/10 text-left transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-white">{opt.label}</span>
                                <span className="text-[10px] font-semibold tabular-nums text-amber-300 shrink-0">
                                  DMG {opt.damage}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 mt-1">{opt.summary}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Winner Post-Match Banner */}
          {combatHud.winnerName && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
              <div className="w-full max-w-md rounded-lg border border-emerald-400 bg-[#080d12] p-6 text-center shadow-2xl space-y-4">
                <div className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                  {combatHud.ppvEventName} · Official Result
                </div>
                <div className="text-2xl font-black uppercase text-white">
                  {combatHud.winnerName} Wins!
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {storySnap?.active ? (
                    <button
                      type="button"
                      onClick={() => controller?.story.returnToBackstageAfterMatch()}
                      className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      Return to Backstage
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPpvModalOpen(true)}
                      className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-slate-950 cursor-pointer"
                    >
                      New PPV Match
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExitToInspector}
                    className="px-4 py-2 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Arena Inspector
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Full Virtual & Hardware Game Controller (Active in Match, Brawl, Backstage, and Driving) */}
      {(phase === 'match' || phase === 'brawl' || phase === 'backstage') && !anyModalBlockingPad && (
        <GameControllerOverlay
          visible={controllerVisible}
          onToggleVisible={() => setControllerVisible((v) => !v)}
          controller={controller}
          phase={phase}
          isDriving={isDriving}
          storyActive={Boolean(storySnap?.active)}
          finisherReady={(combatHud?.player?.momentum ?? 0) >= 100}
          onOpenWorldMap={() => setBackstageMapOpen(true)}
          onOpenPhone={() => setPhoneOpen(true)}
          onOpenRelationships={() => setRelationshipsOpen(true)}
          onOpenMatchSetup={() => setPpvModalOpen(true)}
        />
      )}
    </>
  );
}
