import React, { useState } from 'react';
import { Clapperboard, Play, Plus, Save, Trash2, X } from 'lucide-react';
import { ArenaController } from '../arena/WrestlingArenaScene';
import { BACKSTAGE_ROOMS, BackstageRoomId } from '../backstage/buildBackstage';
import { GM_PROFILE, WRESTLER_ROSTER } from '../entrances/wrestlerProfiles';
import { ActorAction } from '../gameplay/WrestlerActor';
import { MatchType } from '../gameplay/CombatEngine';
import {
  deleteStoryCreatorEpisode,
  getAllStoryEpisodes,
  saveStoryCreatorEpisode,
} from '../story/StoryCreatorStorage';
import { CinematicCameraMode, CinematicShotDef, StoryEpisodeDef } from '../story/storyTypes';
import { WorldZoneId } from '../world/InteractionFramework';
import { WORLD_LOCATIONS } from '../world/WorldManager';

interface StoryCreatorModalProps {
  open: boolean;
  controller: ArenaController | null;
  onClose: () => void;
}

const CAST_OPTIONS = [...WRESTLER_ROSTER, GM_PROFILE];
const CAMERA_MODES: CinematicCameraMode[] = ['wide', 'close_up', 'over_shoulder', 'tracking'];
const ACTION_OPTIONS: ActorAction[] = ['none', 'taunt', 'punch', 'kick', 'phone_call', 'sit', 'victory'];

export function StoryCreatorModal({ open, controller, onClose }: StoryCreatorModalProps) {
  const [episodes, setEpisodes] = useState<StoryEpisodeDef[]>(() => getAllStoryEpisodes());
  const [selectedEpId, setSelectedEpId] = useState<string>(episodes[0]?.id ?? '');

  // Editable form state for creating / editing custom episodes
  const [title, setTitle] = useState('Midnight Parking Lot Confrontation');
  const [synopsis, setSynopsis] = useState('Two rivals clash outside the arena before security intervenes.');
  const [zone, setZone] = useState<WorldZoneId>('arena_backstage');
  const [roomId, setRoomId] = useState<BackstageRoomId>('general_locker');
  const [castIds, setCastIds] = useState<string[]>(['samstar', 'apex_challenger']);
  const [shots, setShots] = useState<CinematicShotDef[]>([
    {
      id: 'shot_1',
      cameraMode: 'wide',
      zoom: 1.0,
      speakerId: 'apex_challenger',
      speakerName: 'Apex Challenger',
      line: '"Step into the ring tonight and prove you deserve that championship graphic."',
      animation: 'taunt',
      durationSec: 4.5,
    },
    {
      id: 'shot_2',
      cameraMode: 'close_up',
      zoom: 1.2,
      speakerId: 'samstar',
      speakerName: 'Samstar',
      line: '"Sign the Steel Cage contract and find out."',
      animation: 'none',
      durationSec: 4.0,
    },
  ]);
  const [decisionPrompt, setDecisionPrompt] = useState('Choose how the scene resolves:');
  const [matchFollowUp, setMatchFollowUp] = useState<MatchType>('steel_cage');
  const [endingSummary, setEndingSummary] = useState('A defining chapter in your custom APEX rivalry.');

  if (!open) return null;

  const toggleCast = (id: string) => {
    setCastIds((prev) => {
      if (prev.includes(id)) {
        return prev.length <= 2 ? prev : prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const addShot = () => {
    const spk = CAST_OPTIONS.find((c) => castIds.includes(c.id)) ?? CAST_OPTIONS[0];
    setShots((prev) => [
      ...prev,
      {
        id: `shot_${Date.now()}`,
        cameraMode: 'over_shoulder',
        zoom: 1.0,
        speakerId: spk.id,
        speakerName: spk.name,
        line: '"New scene dialogue line..."',
        animation: 'taunt',
        durationSec: 4.0,
      },
    ]);
  };

  const updateShot = (idx: number, patch: Partial<CinematicShotDef>) => {
    setShots((prev) =>
      prev.map((s, i) => {
        if (i !== idx) return s;
        const next = { ...s, ...patch };
        if (patch.speakerId) {
          next.speakerName = CAST_OPTIONS.find((c) => c.id === patch.speakerId)?.name ?? s.speakerName;
        }
        return next;
      }),
    );
  };

  const handleSaveEpisode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || shots.length === 0) return;
    const id = `custom_ep_${Date.now()}`;
    const rivalId = castIds.find((c) => c !== 'samstar') ?? 'apex_challenger';
    const newEp: StoryEpisodeDef = {
      id,
      title: title.trim(),
      synopsis: synopsis.trim(),
      zone,
      roomId: zone === 'arena_backstage' ? roomId : null,
      castIds,
      shots,
      decisionPrompt: decisionPrompt.trim() || 'How does the confrontation end?',
      decisions: [
        {
          id: 'd_match',
          label: `Launch ${matchFollowUp.replace(/_/g, ' ').toUpperCase()} Match`,
          moralAlignment: 'honorable',
          consequenceText: 'Official bout signed under arena lights!',
          relationshipDelta: { respect: 10, rivalry: 15 },
          targetActorId: rivalId,
          launchMatchType: matchFollowUp,
        },
        {
          id: 'd_brawl',
          label: 'Trigger Immediate Brawl!',
          moralAlignment: 'ruthless',
          consequenceText: 'Chaos erupts right on location!',
          relationshipDelta: { rivalry: 22, trust: -15 },
          targetActorId: rivalId,
          launchBrawl: true,
        },
      ],
      endingSummary: endingSummary.trim(),
      isCustom: true,
    };

    const next = saveStoryCreatorEpisode(newEp);
    setEpisodes(next);
    setSelectedEpId(id);
  };

  const handlePlayEpisode = (epId: string) => {
    if (!controller) return;
    onClose();
    controller.story.playStoryEpisode(epId);
  };

  const handleDeleteEpisode = (epId: string) => {
    const next = deleteStoryCreatorEpisode(epId);
    setEpisodes(next);
    if (selectedEpId === epId) {
      setSelectedEpId(next[0]?.id ?? '');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-4xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
          <div className="flex items-center gap-2">
            <Clapperboard className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold uppercase tracking-wider">APEX Story Creator</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Left: Playable Episodes Library */}
          <div className="lg:col-span-2 space-y-2.5 border-r border-slate-800/80 pr-0 lg:pr-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Playable Story Episodes ({episodes.length})
            </div>
            <div className="space-y-2">
              {episodes.map((ep) => (
                <div
                  key={ep.id}
                  onClick={() => setSelectedEpId(ep.id)}
                  className={`rounded border p-2.5 text-xs cursor-pointer transition-colors ${
                    selectedEpId === ep.id
                      ? 'border-emerald-400 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-900 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white truncate">{ep.title}</span>
                    {ep.isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteEpisode(ep.id);
                        }}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{ep.synopsis}</p>
                  <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-800/70">
                    <span className="text-[10px] text-sky-300 tabular-nums">
                      {ep.shots.length} Shots · {ep.castIds.length} Cast
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayEpisode(ep.id);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      Play Episode
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Custom Episode Builder */}
          <form onSubmit={handleSaveEpisode} className="lg:col-span-3 space-y-3 text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              Build Custom Playable Episode
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">Episode Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">Follow-Up Match Type</label>
                <select
                  value={matchFollowUp}
                  onChange={(e) => setMatchFollowUp(e.target.value as MatchType)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                >
                  <option value="singles">Singles Match</option>
                  <option value="no_dq">No Disqualification</option>
                  <option value="steel_cage">Steel Cage Match</option>
                  <option value="ladder">Ladder Match</option>
                  <option value="championship">Championship Main Event</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">World Location</label>
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value as WorldZoneId)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                >
                  {WORLD_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>
              {zone === 'arena_backstage' && (
                <div>
                  <label className="block text-[10px] uppercase text-slate-400 mb-1">Backstage Room</label>
                  <select
                    value={roomId}
                    onChange={(e) => setRoomId(e.target.value as BackstageRoomId)}
                    className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                  >
                    {BACKSTAGE_ROOMS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">Cast (Select 2+)</label>
              <div className="flex flex-wrap gap-1.5">
                {CAST_OPTIONS.map((c) => {
                  const active = castIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCast(c.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scene Timeline Builder */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] uppercase text-slate-400 font-bold">
                  Camera &amp; Dialogue Shots ({shots.length})
                </label>
                <button
                  type="button"
                  onClick={addShot}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-emerald-300 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Shot
                </button>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {shots.map((shot, idx) => (
                  <div
                    key={shot.id}
                    className="rounded border border-slate-800 bg-slate-900/90 p-2.5 space-y-2"
                  >
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={shot.speakerId}
                        onChange={(e) => updateShot(idx, { speakerId: e.target.value })}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white"
                      >
                        {CAST_OPTIONS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={shot.cameraMode}
                        onChange={(e) =>
                          updateShot(idx, { cameraMode: e.target.value as CinematicCameraMode })
                        }
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white"
                      >
                        {CAMERA_MODES.map((m) => (
                          <option key={m} value={m}>
                            Cam: {m.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                      <select
                        value={shot.animation}
                        onChange={(e) => updateShot(idx, { animation: e.target.value as ActorAction })}
                        className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white"
                      >
                        {ACTION_OPTIONS.map((a) => (
                          <option key={a} value={a}>
                            Anim: {a}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={shot.line}
                      onChange={(e) => updateShot(idx, { line: e.target.value })}
                      placeholder="Dialogue caption line..."
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">Synopsis</label>
                <input
                  type="text"
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-slate-400 mb-1">Decision Prompt</label>
                <input
                  type="text"
                  value={decisionPrompt}
                  onChange={(e) => setDecisionPrompt(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Episode
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
