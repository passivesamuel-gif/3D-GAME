import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { LightingPreset } from './arena/arenaConfig';
import { CAMERA_PRESETS, CameraPresetId } from './arena/cameras';
import { ArenaController, mountWrestlingArena } from './arena/WrestlingArenaScene';
import { AssetDiagnostics } from './assetSystem/AssetManager';
import { GameShellUI } from './components/GameShellUI';
import { TitantronCropperModal } from './components/TitantronCropperModal';
import { CombatHUDState } from './gameplay/CombatEngine';
import { StorySnapshot } from './story/StoryManager';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ArenaController | null>(null);

  const [controllerReady, setControllerReady] = useState<ArenaController | null>(null);
  const [activeCam, setActiveCam] = useState<CameraPresetId>('broadcast');
  const [lightingMode, setLightingMode] = useState<LightingPreset>('weekly');
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showAssetsPanel, setShowAssetsPanel] = useState(false);
  const [diagnostics, setDiagnostics] = useState<AssetDiagnostics | null>(null);
  const [combatHud, setCombatHud] = useState<CombatHUDState | null>(null);
  const [storySnap, setStorySnap] = useState<StorySnapshot | null>(null);
  const [tronModal, setTronModal] = useState<{ open: boolean; wrestlerId?: string }>({
    open: false,
  });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const controller = mountWrestlingArena(el);
    controllerRef.current = controller;
    setControllerReady(controller);

    const refreshDiagnostics = () => {
      setDiagnostics(controller.assetManager.getDiagnostics());
    };
    const unsubscribeAssets = controller.assetManager.tracker.subscribe(refreshDiagnostics);
    const unsubscribeCombat = controller.subscribeCombatHUD(setCombatHud);
    const unsubscribeStory = controller.subscribeStory(setStorySnap);
    refreshDiagnostics();

    return () => {
      unsubscribeAssets();
      unsubscribeCombat();
      unsubscribeStory();
      controller.dispose();
      controllerRef.current = null;
      setControllerReady(null);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') {
        setHudCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectCam = (id: CameraPresetId) => {
    setActiveCam(id);
    controllerRef.current?.setCameraPreset(id);
  };

  const handleSelectLighting = (mode: LightingPreset) => {
    setLightingMode(mode);
    controllerRef.current?.setLightingPreset(mode);
  };

  const handleTestRopes = () => {
    controllerRef.current?.triggerRopeDemo();
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    controllerRef.current?.assetManager.audio.setMasterMuted(next);
  };

  const handleRescanAssets = async () => {
    if (!controllerRef.current) return;
    const result = await controllerRef.current.assetManager.preloadAllConfiguredAssets();
    setDiagnostics(result);
  };

  const isInspectorPhase = (combatHud?.phase ?? 'inspector') === 'inspector';

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050708]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal Top-Left Broadcast Environment Stamp */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2.5 px-3 py-1.5 rounded border border-emerald-500/35 bg-[#080d10]/85 text-xs tracking-wider uppercase">
        <span className="font-bold text-emerald-400">APEX WRESTLING</span>
        <span className="text-slate-400">
          {isInspectorPhase
            ? '3D STADIUM & UNIVERSE'
            : storySnap?.activeZone === 'parking_streets'
              ? 'PARKING & STREETS'
              : storySnap?.activeZone === 'hotel_cafe'
                ? 'HOTEL & CAFÉ'
                : storySnap?.activeZone === 'hospital'
                  ? 'SPORTS HOSPITAL'
                  : combatHud?.phase.toUpperCase()}
        </span>
      </div>

      {/* Match, Story Mode, Entrances & Backstage Shell UI */}
      <GameShellUI
        controller={controllerReady}
        combatHud={combatHud}
        storySnap={storySnap}
        onOpenTitantronStudio={(wrestlerId) => setTronModal({ open: true, wrestlerId })}
      />

      {/* 9:16 Titantron Image & Video Cropper Modal */}
      <TitantronCropperModal
        open={tronModal.open}
        initialWrestlerId={tronModal.wrestlerId}
        titantron={controllerReady?.titantron ?? null}
        onClose={() => setTronModal({ open: false })}
      />

      {/* Optional Local Asset Diagnostics Drawer */}
      {showAssetsPanel && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 w-[min(680px,92vw)] max-h-[52vh] overflow-y-auto rounded border border-slate-700 bg-[#080d11]/95 p-4 text-xs text-slate-200 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
            <div>
              <div className="font-semibold text-emerald-400 uppercase tracking-wider">
                Local Asset Registry &amp; Diagnostics
              </div>
              <div className="text-[11px] text-slate-400">
                Relative paths: ./assets/characters/ · ./assets/animations/ · ./assets/vehicles/ · ./assets/environments/ · ./assets/props/ · ./assets/audio/
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRescanAssets}
                className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 cursor-pointer"
              >
                Scan Local Assets
              </button>
              <button
                type="button"
                onClick={() => setShowAssetsPanel(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close asset diagnostics"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 mb-3 text-center">
            <div className="rounded bg-slate-900/90 border border-slate-800 p-2">
              <div className="text-slate-400 text-[10px] uppercase">Characters</div>
              <div className="text-sm font-bold text-white tabular-nums">
                {diagnostics?.counts.charactersCached ?? 0}
              </div>
            </div>
            <div className="rounded bg-slate-900/90 border border-slate-800 p-2">
              <div className="text-slate-400 text-[10px] uppercase">Animations</div>
              <div className="text-sm font-bold text-white tabular-nums">
                {diagnostics?.counts.animationsCached ?? 0}
              </div>
            </div>
            <div className="rounded bg-slate-900/90 border border-slate-800 p-2">
              <div className="text-slate-400 text-[10px] uppercase">Vehicles</div>
              <div className="text-sm font-bold text-white tabular-nums">
                {diagnostics?.counts.vehiclesCached ?? 0}
              </div>
            </div>
            <div className="rounded bg-slate-900/90 border border-slate-800 p-2">
              <div className="text-slate-400 text-[10px] uppercase">Audio Clips</div>
              <div className="text-sm font-bold text-white tabular-nums">
                {diagnostics?.counts.audioCached ?? 0}
              </div>
            </div>
            <div className="rounded bg-slate-900/90 border border-slate-800 p-2">
              <div className="text-slate-400 text-[10px] uppercase">Textures</div>
              <div className="text-sm font-bold text-white tabular-nums">
                {diagnostics?.counts.texturesCached ?? 0}
              </div>
            </div>
          </div>

          {diagnostics && diagnostics.missing.length > 0 ? (
            <div>
              <div className="text-[11px] font-semibold text-amber-400 mb-1.5">
                Optional Local Files Not Found ({diagnostics.missing.length}) — awaiting placement in ./assets/
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {diagnostics.missing.map((item) => (
                  <div
                    key={`${item.category}:${item.path}`}
                    className="flex items-center justify-between gap-2 rounded bg-slate-900/80 px-2.5 py-1 border border-slate-800/80"
                  >
                    <span className="font-mono text-slate-200 truncate">{item.path}</span>
                    <span className="shrink-0 uppercase text-[10px] text-amber-400">
                      {item.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-emerald-400">All configured local assets loaded.</div>
          )}
        </div>
      )}

      {/* Collapsible Bottom Control Dock (visible in Arena Inspector mode) */}
      {isInspectorPhase && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out ${
            hudCollapsed ? 'bottom-3 translate-y-[calc(100%-34px)]' : 'bottom-4 translate-y-0'
          }`}
          style={{ maxWidth: 'min(960px, 96vw)' }}
        >
          <button
            type="button"
            onClick={() => setHudCollapsed((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t border border-b-0 border-slate-700/80 bg-[#0b1014]/95 text-[11px] font-medium tracking-wide text-slate-300 hover:text-emerald-400 transition-colors cursor-pointer"
          >
            {hudCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>

          <div className="w-full rounded border border-slate-700/80 bg-[#080d11]/95 px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                <Camera className="w-3.5 h-3.5 text-emerald-400" />
                Cam
              </span>
              {CAMERA_PRESETS.map((preset) => {
                const isActive = activeCam === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectCam(preset.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded border border-slate-700 bg-slate-900/90 p-0.5">
                <button
                  type="button"
                  onClick={() => handleSelectLighting('weekly')}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    lightingMode === 'weekly'
                      ? 'bg-slate-100 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Weekly TV
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectLighting('ple')}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    lightingMode === 'ple'
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  PLE Mode
                </button>
              </div>

              <button
                type="button"
                onClick={handleTestRopes}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-emerald-500/40 bg-emerald-950/60 text-emerald-300 hover:bg-emerald-900/70 text-xs font-medium transition-colors cursor-pointer"
              >
                <Waves className="w-3.5 h-3.5" />
                Test Ropes
              </button>

              <button
                type="button"
                onClick={() => setShowAssetsPanel((v) => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
                  showAssetsPanel
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950 font-semibold'
                    : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" />
                Assets
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="p-1.5 rounded border border-slate-700 bg-slate-800/90 text-slate-200 hover:bg-slate-700 cursor-pointer"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                title={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
