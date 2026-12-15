import React, { useEffect, useRef, useState } from 'react';
import { MonitorPlay, RotateCcw, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import { WRESTLER_ROSTER } from '../entrances/wrestlerProfiles';
import {
  TitantronCropSpec,
  TitantronManager,
  renderMediaTo916Canvas,
} from '../titantron/TitantronManager';

interface TitantronCropperModalProps {
  open: boolean;
  initialWrestlerId?: string;
  titantron: TitantronManager | null;
  onClose: () => void;
}

export function TitantronCropperModal({
  open,
  initialWrestlerId,
  titantron,
  onClose,
}: TitantronCropperModalProps) {
  const [selectedId, setSelectedId] = useState(initialWrestlerId || WRESTLER_ROSTER[0].id);
  const [mediaKind, setMediaKind] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [crop, setCrop] = useState<TitantronCropSpec>({ zoom: 1, panX: 0, panY: 0 });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const sourceVideoRef = useRef<HTMLVideoElement | null>(null);
  const draggingRef = useRef<{ active: boolean; startX: number; startY: number; basePanX: number; basePanY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    basePanX: 0,
    basePanY: 0,
  });

  useEffect(() => {
    if (initialWrestlerId) setSelectedId(initialWrestlerId);
  }, [initialWrestlerId]);

  // Load existing registered media when switching wrestlers
  useEffect(() => {
    if (!open || !titantron) return;
    const existing = titantron.getRegisteredMedia(selectedId);
    if (existing) {
      setMediaKind(existing.kind);
      setMediaUrl(existing.sourceUrl);
      setCrop(existing.crop);
      setNaturalSize({ w: existing.naturalWidth, h: existing.naturalHeight });
      sourceImgRef.current = existing.imageEl ?? null;
      sourceVideoRef.current = existing.videoEl ?? null;
      setStatusMsg('Loaded registered 9:16 Titantron');
    } else {
      setMediaUrl(null);
      setCrop({ zoom: 1, panX: 0, panY: 0 });
      setNaturalSize({ w: 0, h: 0 });
      sourceImgRef.current = null;
      sourceVideoRef.current = null;
      setStatusMsg(null);
    }
  }, [open, selectedId, titantron]);

  // Live 9:16 preview render loop
  useEffect(() => {
    if (!open || !mediaUrl) return;
    let raf = 0;

    const drawFrame = () => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        if (mediaKind === 'image' && sourceImgRef.current?.complete) {
          const img = sourceImgRef.current;
          renderMediaTo916Canvas(
            img,
            img.naturalWidth || img.width,
            img.naturalHeight || img.height,
            crop,
            canvas,
          );
        } else if (mediaKind === 'video' && sourceVideoRef.current && sourceVideoRef.current.readyState >= 2) {
          const vid = sourceVideoRef.current;
          renderMediaTo916Canvas(
            vid,
            vid.videoWidth || 576,
            vid.videoHeight || 1024,
            crop,
            canvas,
          );
        }
      }
      if (mediaKind === 'video') {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    return () => cancelAnimationFrame(raf);
  }, [open, mediaUrl, mediaKind, crop, naturalSize]);

  if (!open) return null;

  const selectedProfile =
    WRESTLER_ROSTER.find((w) => w.id === selectedId) ?? WRESTLER_ROSTER[0];

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith('video/');
    setMediaKind(isVideo ? 'video' : 'image');
    setMediaUrl(objectUrl);
    setCrop({ zoom: 1, panX: 0, panY: 0 });
    setStatusMsg(null);

    if (isVideo) {
      const vid = document.createElement('video');
      vid.src = objectUrl;
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.onloadedmetadata = () => {
        sourceVideoRef.current = vid;
        sourceImgRef.current = null;
        setNaturalSize({ w: vid.videoWidth || 576, h: vid.videoHeight || 1024 });
        void vid.play().catch(() => {});
      };
    } else {
      const img = new Image();
      img.onload = () => {
        sourceImgRef.current = img;
        sourceVideoRef.current = null;
        setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      };
      img.src = objectUrl;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      basePanX: crop.panX,
      basePanY: crop.panY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current.active) return;
    const dx = (e.clientX - draggingRef.current.startX) / 140;
    const dy = (e.clientY - draggingRef.current.startY) / 220;
    setCrop((prev) => ({
      ...prev,
      panX: Math.max(-1, Math.min(1, draggingRef.current.basePanX + dx)),
      panY: Math.max(-1, Math.min(1, draggingRef.current.basePanY + dy)),
    }));
  };

  const handlePointerUp = () => {
    draggingRef.current.active = false;
  };

  const handleApplyAndPreview = (previewOnArena: boolean) => {
    if (!titantron || !mediaUrl) return;
    const el = mediaKind === 'video' ? sourceVideoRef.current : sourceImgRef.current;
    if (!el) return;

    titantron.setCustomTitantronMedia(selectedId, mediaKind, mediaUrl, crop, el);
    if (previewOnArena) {
      titantron.activateWrestlerBranding(selectedProfile);
      setStatusMsg(`9:16 graphic applied and live on Stadium Titantron for ${selectedProfile.name}`);
    } else {
      setStatusMsg(`Saved 9:16 Titantron for ${selectedProfile.name}`);
    }
  };

  const handleClear = () => {
    titantron?.clearCustomTitantronMedia(selectedId);
    setMediaUrl(null);
    sourceImgRef.current = null;
    sourceVideoRef.current = null;
    setStatusMsg('Cleared custom media (reverted to default graphics)');
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-3xl rounded-lg border border-slate-700 bg-[#080d12] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400">
              Titantron 9:16 Studio &amp; Cropper
            </h2>
            <p className="text-xs text-slate-400">
              Upload per-wrestler images or looping videos. Aspect ratio is preserved with drag-to-position and zoom (zero stretching).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close Titantron Studio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5">
          {/* Left: Wrestler Selection, Upload & Crop Sliders */}
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Superstar Profile
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {WRESTLER_ROSTER.map((w) => {
                  const active = w.id === selectedId;
                  const hasCustom = titantron?.hasCustomMedia(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedId(w.id)}
                      className={`px-3 py-2 rounded border text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/15 text-white font-semibold'
                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="truncate">{w.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {hasCustom ? 'Custom 9:16 Ready' : 'Default Title Card'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Upload Image or Video Loop
              </label>
              <label className="flex items-center justify-center gap-2 rounded border border-dashed border-emerald-500/50 bg-emerald-950/20 px-4 py-3 text-xs font-medium text-emerald-300 hover:bg-emerald-950/40 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Select PNG / JPG / WEBP / MP4 / WEBM</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </label>
              {naturalSize.w > 0 && (
                <div className="mt-1.5 text-[11px] text-slate-400 tabular-nums">
                  Source resolution: {naturalSize.w} × {naturalSize.h}px · Output: 576 × 1024px (9:16)
                </div>
              )}
            </div>

            {/* Crop Controls */}
            <div className="space-y-3 rounded border border-slate-800 bg-slate-900/70 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-300">
                  <ZoomIn className="w-3.5 h-3.5 text-emerald-400" />
                  Crop Zoom
                </span>
                <span className="tabular-nums text-emerald-400">{crop.zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={2.8}
                step={0.02}
                value={crop.zoom}
                disabled={!mediaUrl}
                onChange={(e) => setCrop((p) => ({ ...p, zoom: Number(e.target.value) }))}
                className="w-full accent-emerald-500 cursor-pointer"
              />

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Horizontal Pan</span>
                    <span className="tabular-nums">{Math.round(crop.panX * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={crop.panX}
                    disabled={!mediaUrl}
                    onChange={(e) => setCrop((p) => ({ ...p, panX: Number(e.target.value) }))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Vertical Pan</span>
                    <span className="tabular-nums">{Math.round(crop.panY * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.02}
                    value={crop.panY}
                    disabled={!mediaUrl}
                    onChange={(e) => setCrop((p) => ({ ...p, panY: Number(e.target.value) }))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={!mediaUrl}
                  onClick={() => setCrop({ zoom: 1, panX: 0, panY: 0 })}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Center Frame
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-950 text-xs text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Reset Default
                </button>
              </div>
            </div>

            {statusMsg && (
              <div className="rounded border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-300">
                {statusMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={!mediaUrl}
                onClick={() => handleApplyAndPreview(false)}
                className="px-3.5 py-2 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-white cursor-pointer"
              >
                Save to Profile
              </button>
              <button
                type="button"
                disabled={!mediaUrl}
                onClick={() => handleApplyAndPreview(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-xs font-bold text-slate-950 cursor-pointer"
              >
                <MonitorPlay className="w-3.5 h-3.5" />
                Apply &amp; Preview on Arena Tron
              </button>
            </div>
          </div>

          {/* Right: Live 9:16 Preview Viewport */}
          <div className="flex flex-col items-center justify-center rounded border border-slate-800 bg-[#040608] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              9:16 Titantron Safe Preview (Drag to Position)
            </div>
            <div className="relative h-[360px] aspect-[9/16] rounded border-2 border-emerald-500/70 bg-slate-950 overflow-hidden shadow-lg">
              {mediaUrl ? (
                <canvas
                  ref={previewCanvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="w-full h-full object-contain cursor-grab active:cursor-grabbing touch-none"
                />
              ) : (
                <div className="flex flex-col items-center justify-center h-full px-4 text-center text-xs text-slate-500">
                  <div className="font-bold text-slate-300 mb-1">{selectedProfile.name}</div>
                  <div>No custom image or video loaded yet. Upload media to frame cleanly at 9:16.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
