import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Eye, EyeOff, Keyboard, Menu } from 'lucide-react';
import { CameraPresetId } from '../arena/cameras';
import { ArenaController } from '../arena/WrestlingArenaScene';
import { GameModePhase } from '../gameplay/CombatEngine';

export interface GameControllerOverlayProps {
  visible: boolean;
  onToggleVisible: () => void;
  controller: ArenaController | null;
  phase: GameModePhase;
  isDriving: boolean;
  storyActive: boolean;
  finisherReady: boolean;
  onOpenWorldMap: () => void;
  onOpenPhone: () => void;
  onOpenRelationships: () => void;
  onOpenMatchSetup: () => void;
}

const CAMERA_CYCLE: CameraPresetId[] = ['broadcast', 'hardcam', 'ringClose', 'stageView', 'ringsideDesk', 'overhead'];

export function GameControllerOverlay({
  visible,
  onToggleVisible,
  controller,
  phase,
  isDriving,
  storyActive,
  finisherReady,
  onOpenWorldMap,
  onOpenPhone,
  onOpenRelationships,
  onOpenMatchSetup,
}: GameControllerOverlayProps) {
  const [showHints, setShowHints] = useState(true);
  const [sprintLatched, setSprintLatched] = useState(false);
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeButtons, setActiveButtons] = useState<Record<string, boolean>>({});
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerId = useRef<number | null>(null);
  const cameraIdxRef = useRef(0);

  const markPressed = (key: string, down: boolean) => {
    setActiveButtons((prev) => (prev[key] === down ? prev : { ...prev, [key]: down }));
  };

  const setCombatInput = (
    key: 'punch' | 'kick' | 'grapple' | 'weaponAction' | 'pin' | 'finisher' | 'taunt' | 'sprint',
    down: boolean,
  ) => {
    if (!controller) return;
    controller.combat.input[key] = down;
  };

  const setMoveAxis = (nx: number, nz: number) => {
    if (!controller) return;
    if (isDriving) {
      controller.vehicles.input.steer = nx;
    } else {
      controller.combat.input.moveX = nx;
      controller.combat.input.moveZ = nz;
    }
  };

  // Left Analog Joystick Pointer Tracking (multi-touch safe via setPointerCapture)
  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.34;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 0.01 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 0.01 ? Math.sin(angle) * clamped : 0;
    setStickOffset({ x: ox, y: oy });

    const normX = maxRadius > 0 ? ox / maxRadius : 0;
    const normZ = maxRadius > 0 ? oy / maxRadius : 0;
    if (Math.hypot(normX, normZ) < 0.14) {
      setMoveAxis(0, 0);
    } else {
      setMoveAxis(normX, normZ);
    }
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    stickPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    stickPointerId.current = null;
    setStickOffset({ x: 0, y: 0 });
    setMoveAxis(0, 0);
  };

  // Optional Physical Hardware Gamepad API support (only loops while a controller is connected)
  useEffect(() => {
    if (!controller) return;
    let rafId = 0;
    let connected = false;

    const pollGamepad = () => {
      if (!connected) return;
      const pads = navigator.getGamepads?.() ?? [];
      const gp = pads.find((p) => p && p.connected);
      if (gp) {
        const lx = Math.abs(gp.axes[0] ?? 0) > 0.18 ? gp.axes[0] : 0;
        const ly = Math.abs(gp.axes[1] ?? 0) > 0.18 ? gp.axes[1] : 0;
        if (isDriving) {
          controller.vehicles.input.steer = lx;
          const rt = gp.buttons[7]?.value ?? 0;
          const lt = gp.buttons[6]?.value ?? 0;
          controller.vehicles.input.throttle = rt > 0.1 ? rt : lt > 0.1 ? -lt : -ly;
          controller.vehicles.input.handbrake = Boolean(gp.buttons[1]?.pressed || gp.buttons[5]?.pressed);
        } else {
          controller.combat.input.moveX = lx;
          controller.combat.input.moveZ = ly;
          controller.combat.input.sprint = Boolean(gp.buttons[10]?.pressed || gp.buttons[6]?.pressed);
          controller.combat.input.punch = Boolean(gp.buttons[2]?.pressed);
          controller.combat.input.kick = Boolean(gp.buttons[1]?.pressed);
          controller.combat.input.grapple = Boolean(gp.buttons[3]?.pressed);
          controller.combat.input.weaponAction = Boolean(gp.buttons[0]?.pressed);
          controller.combat.input.pin = Boolean(gp.buttons[5]?.pressed);
          controller.combat.input.finisher = Boolean(gp.buttons[7]?.pressed || gp.buttons[11]?.pressed);
          controller.combat.input.taunt = Boolean(gp.buttons[4]?.pressed);
        }
      }
      rafId = requestAnimationFrame(pollGamepad);
    };

    const onConnect = () => {
      if (!connected) {
        connected = true;
        rafId = requestAnimationFrame(pollGamepad);
      }
    };
    const onDisconnect = () => {
      const pads = navigator.getGamepads?.() ?? [];
      if (!pads.some((p) => p && p.connected)) {
        connected = false;
        cancelAnimationFrame(rafId);
      }
    };

    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);
    return () => {
      connected = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, [controller, isDriving]);

  const handleSelectViewClick = () => {
    if (!controller) return;
    if (isDriving) {
      controller.vehicles.cycleCameraMode();
      controller.story.emitSnapshot();
    } else if (phase === 'inspector') {
      cameraIdxRef.current = (cameraIdxRef.current + 1) % CAMERA_CYCLE.length;
      controller.setCameraPreset(CAMERA_CYCLE[cameraIdxRef.current]);
    } else {
      setShowHints((v) => !v);
    }
  };

  const handleMenuClick = () => {
    if (!controller) return;
    if (phase === 'backstage' && storyActive) {
      controller.story.setBookingPanelOpen(true);
    } else {
      onOpenMatchSetup();
    }
  };

  if (!visible) {
    return (
      <button
        type="button"
        onClick={onToggleVisible}
        className="fixed bottom-3 right-3 z-25 flex items-center gap-1.5 px-3 py-2 rounded-md border border-white/20 bg-[#0b0e12]/90 text-xs font-semibold text-slate-200 hover:text-white shadow-lg cursor-pointer"
      >
        <Eye className="w-3.5 h-3.5 text-amber-400" />
        Show Controller
      </button>
    );
  }

  // Contextual labels for current gameplay mode
  const labels = isDriving
    ? {
        lt: 'Brake/Rev',
        lb: 'Lights',
        rt: 'Gas',
        rb: 'Handbrake',
        ls: 'Cam',
        rs: 'Cam',
        y: 'Exit Car',
        x: 'Lights',
        b: 'Park',
        a: 'Gas',
      }
    : phase === 'backstage'
      ? {
          lt: 'Sprint',
          lb: 'Map',
          rt: 'Phone',
          rb: 'Card',
          ls: 'Sprint',
          rs: 'Roster',
          y: 'Throw',
          x: 'Knock',
          b: 'Taunt',
          a: 'Interact',
        }
      : {
          lt: 'Sprint',
          lb: 'Taunt',
          rt: 'Finisher',
          rb: 'Pin',
          ls: 'Sprint',
          rs: finisherReady ? 'Finisher' : 'Taunt',
          y: 'Grapple',
          x: 'Punch',
          b: 'Kick',
          a: 'Ring/Wep',
        };

  const makeButtonHandlers = (
    btnId: string,
    onDown: () => void,
    onUp?: () => void,
  ) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      markPressed(btnId, true);
      onDown();
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      markPressed(btnId, false);
      onUp?.();
    },
    onPointerLeave: () => {
      if (activeButtons[btnId]) {
        markPressed(btnId, false);
        onUp?.();
      }
    },
    onPointerCancel: () => {
      markPressed(btnId, false);
      onUp?.();
    },
  });

  const padBaseClass =
    'select-none touch-none transition-transform duration-75 flex flex-col items-center justify-center border border-white/25 text-white font-semibold cursor-pointer shadow-[0_0_22px_rgba(255,255,255,0.16)]';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Center Utility Row (View/Select + Menu/Start + Hint/Hide Controls) positioned clear of top Broadcast Bar & Match Timer */}
      <div className="absolute bottom-[132px] sm:bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2.5 sm:gap-5 pointer-events-auto">
        <button
          type="button"
          onClick={handleSelectViewClick}
          title={isDriving ? 'Cycle Camera' : 'Camera / View'}
          className={`${padBaseClass} w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#111317]/85 hover:bg-[#1b1f26] active:scale-95 relative`}
        >
          <span className="absolute inset-0.5 rounded-full border border-white/15 pointer-events-none" />
          <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-200" />
        </button>

        <div className="flex items-center gap-1 rounded-md border border-white/15 bg-[#0b0e12]/85 px-2 py-1">
          <button
            type="button"
            onClick={() => setShowHints((v) => !v)}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            title="Toggle Action Labels"
          >
            <Keyboard className="w-3 h-3 text-amber-400" />
            <span>{showHints ? 'Labels On' : 'Clean Pad'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleVisible}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold text-slate-300 hover:text-white cursor-pointer"
            title="Hide Controller"
          >
            <EyeOff className="w-3 h-3 text-slate-400" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleMenuClick}
          title="Match Card / Menu"
          className={`${padBaseClass} w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#111317]/85 hover:bg-[#1b1f26] active:scale-95 relative`}
        >
          <span className="absolute inset-0.5 rounded-full border border-white/15 pointer-events-none" />
          <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-200" />
        </button>
      </div>

      {/* Upper-Left Diagonal Shoulder Triggers: LT & LB */}
      <div className="flex absolute top-[34%] sm:top-[22%] left-2 sm:left-8 flex-col items-start gap-2 sm:gap-2.5 pointer-events-auto">
        <button
          type="button"
          {...makeButtonHandlers(
            'LT',
            () => {
              if (isDriving && controller) controller.vehicles.input.throttle = -1;
              else setCombatInput('sprint', true);
            },
            () => {
              if (isDriving && controller) controller.vehicles.input.throttle = 0;
              else setCombatInput('sprint', false);
            },
          )}
          className={`${padBaseClass} w-14 h-9 sm:w-18 sm:h-11 rounded-xl -rotate-[38deg] ${
            activeButtons.LT ? 'bg-amber-500/80 scale-95' : 'bg-[#121418]/80'
          }`}
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-wide">LT</span>
          {showHints && <span className="text-[8px] sm:text-[9px] text-amber-300 leading-none">{labels.lt}</span>}
        </button>
        <button
          type="button"
          {...makeButtonHandlers(
            'LB',
            () => {
              if (isDriving && controller) {
                controller.vehicles.toggleHeadlights();
                controller.story.emitSnapshot();
              } else if (phase === 'backstage' && storyActive) {
                onOpenWorldMap();
              } else {
                setCombatInput('taunt', true);
              }
            },
            () => {
              if (!isDriving && phase !== 'backstage') setCombatInput('taunt', false);
            },
          )}
          className={`${padBaseClass} w-14 h-9 sm:w-18 sm:h-11 rounded-xl -rotate-[38deg] translate-x-6 sm:translate-x-10 -translate-y-1 ${
            activeButtons.LB ? 'bg-amber-500/80 scale-95' : 'bg-[#121418]/80'
          }`}
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-wide">LB</span>
          {showHints && <span className="text-[8px] sm:text-[9px] text-slate-300 leading-none">{labels.lb}</span>}
        </button>
      </div>

      {/* Upper-Right Diagonal Shoulder Triggers: RT & RB */}
      <div className="flex absolute top-[34%] sm:top-[22%] right-2 sm:right-8 flex-col items-end gap-2 sm:gap-2.5 pointer-events-auto">
        <button
          type="button"
          {...makeButtonHandlers(
            'RT',
            () => {
              if (isDriving && controller) controller.vehicles.input.throttle = 1;
              else if (phase === 'backstage' && storyActive) onOpenPhone();
              else setCombatInput('finisher', true);
            },
            () => {
              if (isDriving && controller) controller.vehicles.input.throttle = 0;
              else if (phase !== 'backstage') setCombatInput('finisher', false);
            },
          )}
          className={`${padBaseClass} w-14 h-9 sm:w-18 sm:h-11 rounded-xl rotate-[38deg] ${
            activeButtons.RT
              ? 'bg-emerald-500/85 text-slate-950 scale-95'
              : finisherReady && !isDriving && phase !== 'backstage'
                ? 'bg-emerald-600/85 border-emerald-300'
                : 'bg-[#121418]/80'
          }`}
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-wide">RT</span>
          {showHints && <span className="text-[8px] sm:text-[9px] text-emerald-300 leading-none">{labels.rt}</span>}
        </button>
        <button
          type="button"
          {...makeButtonHandlers(
            'RB',
            () => {
              if (isDriving && controller) controller.vehicles.input.handbrake = true;
              else if (phase === 'backstage' && storyActive) controller?.story.setBookingPanelOpen(true);
              else setCombatInput('pin', true);
            },
            () => {
              if (isDriving && controller) controller.vehicles.input.handbrake = false;
              else if (phase !== 'backstage') setCombatInput('pin', false);
            },
          )}
          className={`${padBaseClass} w-14 h-9 sm:w-18 sm:h-11 rounded-xl rotate-[38deg] -translate-x-6 sm:-translate-x-10 -translate-y-1 ${
            activeButtons.RB ? 'bg-amber-500/80 scale-95' : 'bg-[#121418]/80'
          }`}
        >
          <span className="text-[11px] sm:text-xs font-bold tracking-wide">RB</span>
          {showHints && <span className="text-[8px] sm:text-[9px] text-slate-300 leading-none">{labels.rb}</span>}
        </button>
      </div>

      {/* Bottom-Left Cluster: LS + Analog Stick (L) + 4-Way D-Pad */}
      <div className="absolute bottom-3 sm:bottom-4 left-2 sm:left-6 flex items-end gap-2 sm:gap-5 pointer-events-auto">
        <div className="relative flex flex-col items-start">
          {/* LS Shoulder-Click Button */}
          <button
            type="button"
            onClick={() => {
              if (isDriving && controller) {
                controller.vehicles.cycleCameraMode();
                controller.story.emitSnapshot();
              } else {
                const next = !sprintLatched;
                setSprintLatched(next);
                setCombatInput('sprint', next);
              }
            }}
            className={`${padBaseClass} w-9 h-9 sm:w-12 sm:h-12 rounded-full mb-1.5 sm:mb-2 -ml-0.5 sm:-ml-1 ${
              sprintLatched ? 'bg-amber-500/85 text-slate-950 border-amber-300' : 'bg-[#111317]/85'
            }`}
          >
            <span className="text-[10px] sm:text-xs font-bold">LS</span>
            {showHints && <span className="text-[7px] sm:text-[8px] text-slate-300 leading-none">{labels.ls}</span>}
          </button>

          {/* Left Analog Joystick ("L") with Orange Segmented Collar Ring */}
          <div
            ref={stickBaseRef}
            onPointerDown={handleStickPointerDown}
            onPointerMove={handleStickPointerMove}
            onPointerUp={handleStickPointerEnd}
            onPointerCancel={handleStickPointerEnd}
            className="relative w-20 h-20 sm:w-32 sm:h-32 rounded-full bg-[#0d0f13]/85 border-2 border-slate-500/50 shadow-[0_0_26px_rgba(255,255,255,0.16)] flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          >
            {/* Segmented orange collar ring matching controller aesthetic */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="#d97724"
                strokeWidth="3.2"
                strokeDasharray="19 6"
                strokeDashoffset="4"
                opacity="0.92"
              />
            </svg>
            {/* Movable Thumb Cap */}
            <div
              className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-[#52565e]/90 border-2 border-slate-300/40 shadow-inner flex items-center justify-center text-[11px] sm:text-xs font-bold text-slate-100 pointer-events-none"
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            >
              L
            </div>
          </div>
        </div>

        {/* 4-Way D-Pad (Up / Left / Right / Down) */}
        <div className="grid grid-cols-3 gap-0.5 sm:gap-1 w-20 h-20 sm:w-32 sm:h-32 items-center justify-items-center mb-0.5 sm:mb-1">
          <div />
          <button
            type="button"
            {...makeButtonHandlers(
              'd_up',
              () => setMoveAxis(0, -1),
              () => setMoveAxis(0, 0),
            )}
            className={`${padBaseClass} w-6 h-6 sm:w-9 sm:h-9 rounded-md ${
              activeButtons.d_up ? 'bg-amber-500/80' : 'bg-[#121418]/85'
            } border-t-2 border-t-amber-500/80`}
          >
            <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-200" />
          </button>
          <div />
          <button
            type="button"
            {...makeButtonHandlers(
              'd_left',
              () => setMoveAxis(-1, 0),
              () => setMoveAxis(0, 0),
            )}
            className={`${padBaseClass} w-6 h-6 sm:w-9 sm:h-9 rounded-md ${
              activeButtons.d_left ? 'bg-amber-500/80' : 'bg-[#121418]/85'
            } border-l-2 border-l-amber-500/80`}
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-200" />
          </button>
          <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-[#0c0e12]/60 border border-white/10" />
          <button
            type="button"
            {...makeButtonHandlers(
              'd_right',
              () => setMoveAxis(1, 0),
              () => setMoveAxis(0, 0),
            )}
            className={`${padBaseClass} w-6 h-6 sm:w-9 sm:h-9 rounded-md ${
              activeButtons.d_right ? 'bg-amber-500/80' : 'bg-[#121418]/85'
            } border-r-2 border-r-amber-500/80`}
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-200" />
          </button>
          <div />
          <button
            type="button"
            {...makeButtonHandlers(
              'd_down',
              () => setMoveAxis(0, 1),
              () => setMoveAxis(0, 0),
            )}
            className={`${padBaseClass} w-6 h-6 sm:w-9 sm:h-9 rounded-md ${
              activeButtons.d_down ? 'bg-amber-500/80' : 'bg-[#121418]/85'
            } border-b-2 border-b-amber-500/80`}
          >
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-200" />
          </button>
          <div />
        </div>
      </div>

      {/* Bottom-Right Cluster: RS + Diamond Y / X / B / A */}
      <div className="absolute bottom-3 sm:bottom-4 right-2 sm:right-6 flex items-end gap-1.5 sm:gap-3 pointer-events-auto">
        {/* Diamond ABXY Cluster */}
        <div className="grid grid-cols-3 grid-rows-3 gap-1 sm:gap-1.5 w-28 h-28 sm:w-44 sm:h-44 items-center justify-items-center">
          <div />
          {/* Y (Top) */}
          <button
            type="button"
            {...makeButtonHandlers(
              'Y',
              () => {
                if (isDriving) controller?.story.interactNearby();
                else if (phase === 'backstage') {
                  if (controller?.story.getSnapshot().carriedPropLabel) {
                    controller.story.throwCarriedProp();
                  } else {
                    controller?.story.knockNearbyDoor();
                  }
                } else {
                  setCombatInput('grapple', true);
                }
              },
              () => {
                if (!isDriving && phase !== 'backstage') setCombatInput('grapple', false);
              },
            )}
            className={`${padBaseClass} w-9 h-9 sm:w-14 sm:h-14 rounded-full ${
              activeButtons.Y ? 'bg-amber-400 text-slate-950 scale-95' : 'bg-[#111317]/85'
            }`}
          >
            <span className="text-xs sm:text-sm font-bold leading-none">Y</span>
            {showHints && <span className="text-[7px] sm:text-[8px] text-amber-300 mt-0.5 leading-none">{labels.y}</span>}
          </button>
          <div />

          {/* X (Left) */}
          <button
            type="button"
            {...makeButtonHandlers(
              'X',
              () => {
                if (isDriving && controller) {
                  controller.vehicles.toggleHeadlights();
                  controller.story.emitSnapshot();
                } else if (phase === 'backstage') {
                  controller?.story.knockNearbyDoor();
                } else {
                  setCombatInput('punch', true);
                }
              },
              () => {
                if (!isDriving && phase !== 'backstage') setCombatInput('punch', false);
              },
            )}
            className={`${padBaseClass} w-9 h-9 sm:w-14 sm:h-14 rounded-full ${
              activeButtons.X ? 'bg-sky-400 text-slate-950 scale-95' : 'bg-[#111317]/85'
            }`}
          >
            <span className="text-xs sm:text-sm font-bold leading-none">X</span>
            {showHints && <span className="text-[7px] sm:text-[8px] text-sky-300 mt-0.5 leading-none">{labels.x}</span>}
          </button>

          <div />

          {/* B (Right) */}
          <button
            type="button"
            {...makeButtonHandlers(
              'B',
              () => {
                if (isDriving && controller) controller.vehicles.input.handbrake = true;
                else if (phase === 'backstage') setCombatInput('taunt', true);
                else setCombatInput('kick', true);
              },
              () => {
                if (isDriving && controller) controller.vehicles.input.handbrake = false;
                else if (phase === 'backstage') setCombatInput('taunt', false);
                else setCombatInput('kick', false);
              },
            )}
            className={`${padBaseClass} w-9 h-9 sm:w-14 sm:h-14 rounded-full ${
              activeButtons.B ? 'bg-rose-500 text-white scale-95' : 'bg-[#111317]/85'
            }`}
          >
            <span className="text-xs sm:text-sm font-bold leading-none">B</span>
            {showHints && <span className="text-[7px] sm:text-[8px] text-rose-300 mt-0.5 leading-none">{labels.b}</span>}
          </button>

          <div />

          {/* A (Bottom) */}
          <button
            type="button"
            {...makeButtonHandlers(
              'A',
              () => {
                if (isDriving && controller) controller.vehicles.input.throttle = 1;
                else if (phase === 'backstage' && storyActive) controller?.story.interactNearby();
                else setCombatInput('weaponAction', true);
              },
              () => {
                if (isDriving && controller) controller.vehicles.input.throttle = 0;
                else if (phase !== 'backstage') setCombatInput('weaponAction', false);
              },
            )}
            className={`${padBaseClass} w-9 h-9 sm:w-14 sm:h-14 rounded-full ${
              activeButtons.A ? 'bg-emerald-500 text-slate-950 scale-95' : 'bg-[#111317]/85'
            }`}
          >
            <span className="text-xs sm:text-sm font-bold leading-none">A</span>
            {showHints && <span className="text-[7px] sm:text-[8px] text-emerald-300 mt-0.5 leading-none">{labels.a}</span>}
          </button>
          <div />
        </div>

        {/* RS Right-Stick Button */}
        <button
          type="button"
          {...makeButtonHandlers(
            'RS',
            () => {
              if (isDriving && controller) {
                controller.vehicles.cycleCameraMode();
                controller.story.emitSnapshot();
              } else if (phase === 'backstage' && storyActive) {
                onOpenRelationships();
              } else if (finisherReady) {
                setCombatInput('finisher', true);
              } else {
                setCombatInput('taunt', true);
              }
            },
            () => {
              if (!isDriving && phase !== 'backstage') {
                setCombatInput('finisher', false);
                setCombatInput('taunt', false);
              }
            },
          )}
          className={`${padBaseClass} w-9 h-9 sm:w-12 sm:h-12 rounded-full mb-16 sm:mb-24 ${
            activeButtons.RS
              ? 'bg-emerald-400 text-slate-950 scale-95'
              : finisherReady && !isDriving && phase !== 'backstage'
                ? 'bg-emerald-600/85 border-emerald-300'
                : 'bg-[#111317]/85'
          }`}
        >
          <span className="text-[10px] sm:text-xs font-bold">RS</span>
          {showHints && <span className="text-[7px] sm:text-[8px] text-slate-300 leading-none">{labels.rs}</span>}
        </button>
      </div>
    </div>
  );
}
