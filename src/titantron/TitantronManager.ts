import { ArenaTextures } from '../arena/textures';
import { WrestlerProfile, getWrestlerProfile } from '../entrances/wrestlerProfiles';

export interface TitantronCropSpec {
  /** Zoom multiplier >= coverFit so image fills 9:16 cleanly without stretching */
  zoom: number;
  /** Normalized pan offset X in [-1, 1] */
  panX: number;
  /** Normalized pan offset Y in [-1, 1] */
  panY: number;
}

export interface TitantronMediaEntry {
  wrestlerId: string;
  kind: 'image' | 'video';
  sourceUrl: string;
  crop: TitantronCropSpec;
  naturalWidth: number;
  naturalHeight: number;
  /** Pre-rendered 9:16 (576x1024) canvas holding aspect-accurate cropped source */
  portraitCanvas: HTMLCanvasElement;
  imageEl?: HTMLImageElement;
  videoEl?: HTMLVideoElement;
  logoEl?: HTMLImageElement;
}

const PORTRAIT_W = 576;
const PORTRAIT_H = 1024; // Exact 9:16 portrait canvas

/**
 * Renders any source image or video frame onto a 576x1024 (9:16) canvas
 * strictly preserving aspect ratio via cover-fit + user pan/zoom (never stretching).
 */
export function renderMediaTo916Canvas(
  source: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  crop: TitantronCropSpec,
  targetCanvas: HTMLCanvasElement,
): void {
  targetCanvas.width = PORTRAIT_W;
  targetCanvas.height = PORTRAIT_H;
  const ctx = targetCanvas.getContext('2d');
  if (!ctx || srcW <= 0 || srcH <= 0) return;

  ctx.fillStyle = '#05080b';
  ctx.fillRect(0, 0, PORTRAIT_W, PORTRAIT_H);

  // Compute uniform scale so image covers 9:16 without distortion, multiplied by user zoom
  const coverScale = Math.max(PORTRAIT_W / srcW, PORTRAIT_H / srcH);
  const effectiveScale = coverScale * Math.max(1, crop.zoom);

  const drawW = srcW * effectiveScale;
  const drawH = srcH * effectiveScale;

  const maxShiftX = Math.max(0, (drawW - PORTRAIT_W) * 0.5);
  const maxShiftY = Math.max(0, (drawH - PORTRAIT_H) * 0.5);

  const dx = (PORTRAIT_W - drawW) * 0.5 + crop.panX * maxShiftX;
  const dy = (PORTRAIT_H - drawH) * 0.5 + crop.panY * maxShiftY;

  ctx.drawImage(source, dx, dy, drawW, drawH);
}

/**
 * Manages per-wrestler 9:16 Titantron images/videos and composites them across
 * every stadium LED display (main Titantron, side screens, vertical blades,
 * ring apron LEDs, barricade LEDs, and upper bowl ribbon) without stretching.
 */
export class TitantronManager {
  private readonly textures: ArenaTextures;
  private readonly mediaByWrestler = new Map<string, TitantronMediaEntry>();
  private readonly logoCache = new Map<string, HTMLImageElement>();
  private activeWrestler: WrestlerProfile | null = null;
  private lastDrawTime = -1;

  // Offscreen contexts backing the ArenaTextures CanvasTextures
  private readonly titanCanvas: HTMLCanvasElement;
  private readonly titanCtx: CanvasRenderingContext2D;
  private readonly sideCanvas: HTMLCanvasElement;
  private readonly sideCtx: CanvasRenderingContext2D;
  private readonly bladeCanvas: HTMLCanvasElement;
  private readonly bladeCtx: CanvasRenderingContext2D;
  private readonly apronCanvas: HTMLCanvasElement;
  private readonly apronCtx: CanvasRenderingContext2D;
  private readonly barricadeCanvas: HTMLCanvasElement;
  private readonly barricadeCtx: CanvasRenderingContext2D;
  private readonly ribbonCanvas: HTMLCanvasElement;
  private readonly ribbonCtx: CanvasRenderingContext2D;

  constructor(textures: ArenaTextures) {
    this.textures = textures;
    this.titanCanvas = textures.titantronMap.image as HTMLCanvasElement;
    this.titanCtx = this.titanCanvas.getContext('2d')!;
    this.sideCanvas = textures.sideScreenMap.image as HTMLCanvasElement;
    this.sideCtx = this.sideCanvas.getContext('2d')!;
    this.bladeCanvas = textures.verticalBladeMap.image as HTMLCanvasElement;
    this.bladeCtx = this.bladeCanvas.getContext('2d')!;
    this.apronCanvas = textures.apronLedMap.image as HTMLCanvasElement;
    this.apronCtx = this.apronCanvas.getContext('2d')!;
    this.barricadeCanvas = textures.barricadeLedMap.image as HTMLCanvasElement;
    this.barricadeCtx = this.barricadeCanvas.getContext('2d')!;
    this.ribbonCanvas = textures.ribbonLedMap.image as HTMLCanvasElement;
    this.ribbonCtx = this.ribbonCanvas.getContext('2d')!;
  }

  public getActiveWrestler(): WrestlerProfile | null {
    return this.activeWrestler;
  }

  public getRegisteredMedia(wrestlerId: string): TitantronMediaEntry | undefined {
    return this.mediaByWrestler.get(wrestlerId);
  }

  public hasCustomMedia(wrestlerId: string): boolean {
    return this.mediaByWrestler.has(wrestlerId);
  }

  /**
   * Registers a user-uploaded or local 9:16 prepared image/video for a wrestler.
   */
  public setCustomTitantronMedia(
    wrestlerId: string,
    kind: 'image' | 'video',
    sourceUrl: string,
    crop: TitantronCropSpec,
    element: HTMLImageElement | HTMLVideoElement,
  ): TitantronMediaEntry {
    const existing = this.mediaByWrestler.get(wrestlerId);
    if (existing?.videoEl) {
      existing.videoEl.pause();
    }

    const portraitCanvas = document.createElement('canvas');
    portraitCanvas.width = PORTRAIT_W;
    portraitCanvas.height = PORTRAIT_H;

    const naturalWidth =
      element instanceof HTMLImageElement
        ? element.naturalWidth || element.width
        : element.videoWidth || 576;
    const naturalHeight =
      element instanceof HTMLImageElement
        ? element.naturalHeight || element.height
        : element.videoHeight || 1024;

    renderMediaTo916Canvas(element, naturalWidth, naturalHeight, crop, portraitCanvas);

    if (element instanceof HTMLVideoElement) {
      element.loop = true;
      element.muted = true;
      element.playsInline = true;
      void element.play().catch(() => {
        // Autoplay safety ignored for muted loop
      });
    }

    const entry: TitantronMediaEntry = {
      wrestlerId,
      kind,
      sourceUrl,
      crop,
      naturalWidth,
      naturalHeight,
      portraitCanvas,
      imageEl: element instanceof HTMLImageElement ? element : undefined,
      videoEl: element instanceof HTMLVideoElement ? element : undefined,
    };

    this.mediaByWrestler.set(wrestlerId, entry);
    this.lastDrawTime = -1;
    if (this.activeWrestler?.id === wrestlerId) {
      this.drawAllScreens(0);
    }
    return entry;
  }

  public clearCustomTitantronMedia(wrestlerId: string): void {
    const existing = this.mediaByWrestler.get(wrestlerId);
    if (existing?.videoEl) {
      existing.videoEl.pause();
    }
    this.mediaByWrestler.delete(wrestlerId);
    this.lastDrawTime = -1;
  }

  /**
   * Silently attempts to load optional local Titantron image and wrestler logo from ./assets/...
   * Never crashes or complains if local optional assets aren't yet on disk.
   */
  public preloadProfileGraphics(profile: WrestlerProfile): void {
    if (!this.logoCache.has(profile.id) && profile.logoPath) {
      const img = new Image();
      img.onload = () => {
        this.logoCache.set(profile.id, img);
      };
      img.onerror = () => {
        // Optional local logo not present yet
      };
      img.src = profile.logoPath;
    }

    if (!this.mediaByWrestler.has(profile.id) && profile.entrance.defaultTitantronAsset) {
      const tronImg = new Image();
      tronImg.onload = () => {
        if (!this.mediaByWrestler.has(profile.id)) {
          this.setCustomTitantronMedia(
            profile.id,
            'image',
            profile.entrance.defaultTitantronAsset,
            { zoom: 1, panX: 0, panY: 0 },
            tronImg,
          );
        }
      };
      tronImg.onerror = () => {
        // Optional local default titantron image not placed yet
      };
      tronImg.src = profile.entrance.defaultTitantronAsset;
    }
  }

  public activateWrestlerBranding(wrestlerOrId: WrestlerProfile | string): void {
    const profile =
      typeof wrestlerOrId === 'string' ? getWrestlerProfile(wrestlerOrId) : wrestlerOrId;
    this.activeWrestler = profile;
    this.preloadProfileGraphics(profile);
    const media = this.mediaByWrestler.get(profile.id);
    if (media?.videoEl) {
      media.videoEl.currentTime = 0;
      void media.videoEl.play().catch(() => {});
    }
    this.lastDrawTime = -1;
    this.drawAllScreens(0);
  }

  public resetToDefaultBranding(): void {
    if (this.activeWrestler) {
      const prev = this.mediaByWrestler.get(this.activeWrestler.id);
      if (prev?.videoEl) {
        prev.videoEl.pause();
      }
    }
    this.activeWrestler = null;
    this.lastDrawTime = -1;
  }

  public update(elapsed: number): void {
    if (!this.activeWrestler) {
      this.textures.updateAnimatedTextures(elapsed);
      return;
    }

    const media = this.mediaByWrestler.get(this.activeWrestler.id);
    const hasVideo = Boolean(media?.videoEl && media.videoEl.readyState >= 2);
    const minInterval = hasVideo ? 0.033 : 0.066;

    if (this.lastDrawTime >= 0 && elapsed - this.lastDrawTime < minInterval) {
      return;
    }
    this.lastDrawTime = elapsed;

    if (hasVideo && media?.videoEl) {
      renderMediaTo916Canvas(
        media.videoEl,
        media.videoEl.videoWidth || PORTRAIT_W,
        media.videoEl.videoHeight || PORTRAIT_H,
        media.crop,
        media.portraitCanvas,
      );
    }

    this.drawAllScreens(elapsed);
  }

  private drawAllScreens(phase: number): void {
    const profile = this.activeWrestler;
    if (!profile) return;

    const media = this.mediaByWrestler.get(profile.id);
    const logo = this.logoCache.get(profile.id);
    const primary = profile.colors.primaryHex;
    const secondary = profile.colors.secondaryHex;

    // 1. Main Wide Titantron (1024x512) — preserves 9:16 portrait graphic cleanly without stretching!
    const tCtx = this.titanCtx;
    const tGrad = tCtx.createLinearGradient(0, 0, 1024, 512);
    tGrad.addColorStop(0, '#040609');
    tGrad.addColorStop(0.5, '#0b1219');
    tGrad.addColorStop(1, '#040609');
    tCtx.fillStyle = tGrad;
    tCtx.fillRect(0, 0, 1024, 512);

    // Dynamic energy pulse radial backdrop in wrestler signature color
    const glow = tCtx.createRadialGradient(512, 256, 40, 512, 256, 460);
    glow.addColorStop(0, `${primary}55`);
    glow.addColorStop(0.55, `${primary}18`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    tCtx.fillStyle = glow;
    tCtx.fillRect(0, 0, 1024, 512);

    // Animated diagonal broadcast chevrons behind screens
    const shift = (phase * 110) % 160;
    tCtx.fillStyle = `${primary}24`;
    for (let x = -160; x < 1184; x += 80) {
      tCtx.beginPath();
      tCtx.moveTo(x + shift, 0);
      tCtx.lineTo(x + shift + 32, 0);
      tCtx.lineTo(x + shift - 80, 512);
      tCtx.lineTo(x + shift - 112, 512);
      tCtx.closePath();
      tCtx.fill();
    }

    if (media) {
      // Composite crisp 9:16 portrait frames cleanly on Left & Right wings (270x480 = exact 9:16!)
      // preserving aspect ratio 100% with zero distortion, flanking the superstar nameplate center
      const cardH = 480;
      const cardW = 270; // 270 / 480 = 9 / 16
      const topY = 16;

      for (const cardX of [24, 1024 - 24 - cardW]) {
        tCtx.drawImage(media.portraitCanvas, cardX, topY, cardW, cardH);
        tCtx.strokeStyle = primary;
        tCtx.lineWidth = 4;
        tCtx.strokeRect(cardX, topY, cardW, cardH);
      }

      // Center broadcast nameplate column
      tCtx.fillStyle = 'rgba(6, 10, 14, 0.86)';
      tCtx.fillRect(318, 42, 388, 428);
      tCtx.strokeStyle = primary;
      tCtx.lineWidth = 3;
      tCtx.strokeRect(318, 42, 388, 428);

      if (logo) {
        const aspect = (logo.naturalWidth || 1) / (logo.naturalHeight || 1);
        const lh = 120;
        const lw = Math.min(260, lh * aspect);
        tCtx.drawImage(logo, 512 - lw * 0.5, 68, lw, lh);
      }

      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = primary;
      tCtx.font = '800 18px Arial, sans-serif';
      tCtx.fillText(profile.nickname, 512, logo ? 225 : 155);

      tCtx.fillStyle = '#f8fafc';
      tCtx.font = '900 54px Impact, "Arial Black", sans-serif';
      tCtx.fillText(profile.name.toUpperCase(), 512, logo ? 290 : 240);

      tCtx.fillStyle = secondary;
      tCtx.font = '700 17px Arial, sans-serif';
      tCtx.fillText(profile.entrance.titantronSubtitle, 512, logo ? 350 : 310);

      // Animated equalizer bars
      for (let i = 0; i < 14; i++) {
        const barH = 12 + Math.abs(Math.sin(phase * 4.2 + i * 0.5)) * 42;
        tCtx.fillStyle = i % 2 === 0 ? primary : secondary;
        tCtx.fillRect(346 + i * 24, 444 - barH, 16, barH);
      }
    } else {
      // Clean broadcast typography layout when user has not assigned custom artwork yet
      tCtx.strokeStyle = primary;
      tCtx.lineWidth = 6;
      tCtx.strokeRect(24, 24, 976, 464);

      if (logo) {
        const aspect = (logo.naturalWidth || 1) / (logo.naturalHeight || 1);
        const lh = 128;
        const lw = Math.min(280, lh * aspect);
        tCtx.drawImage(logo, 512 - lw * 0.5, 58, lw, lh);
      }

      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';
      tCtx.fillStyle = primary;
      tCtx.font = '800 26px Arial, sans-serif';
      tCtx.fillText(profile.nickname, 512, logo ? 216 : 155);

      tCtx.fillStyle = '#ffffff';
      tCtx.font = '900 104px Impact, "Arial Black", sans-serif';
      tCtx.fillText(profile.name.toUpperCase(), 512, logo ? 298 : 256);

      tCtx.fillStyle = secondary;
      tCtx.font = '700 24px Arial, sans-serif';
      tCtx.fillText(profile.entrance.titantronSubtitle, 512, logo ? 372 : 345);

      for (let i = 0; i < 30; i++) {
        const barH = 14 + Math.abs(Math.sin(phase * 3.8 + i * 0.45)) * 48;
        tCtx.fillStyle = i % 3 === 0 ? secondary : primary;
        tCtx.fillRect(88 + i * 28, 466 - barH, 18, barH);
      }
    }

    // Subtle LED scanlines
    tCtx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 0; y < 512; y += 6) {
      tCtx.fillRect(0, y, 1024, 2);
    }
    this.textures.titantronMap.needsUpdate = true;

    // 2. Vertical LED Blades (128x512 — tall vertical displays! Fits 9:16 portrait naturally)
    const bCtx = this.bladeCtx;
    bCtx.fillStyle = '#05080b';
    bCtx.fillRect(0, 0, 128, 512);
    if (media) {
      // Draw 9:16 canvas centered vertically at full width (128x228 exact 9:16) mirrored top/bottom or framed
      bCtx.drawImage(media.portraitCanvas, 0, 142, 128, 228);
      for (let y = 0; y < 130; y += 18) {
        const wave = Math.sin(phase * 4 - y * 0.05) * 0.5 + 0.5;
        bCtx.fillStyle = wave > 0.5 ? primary : '#0e1720';
        bCtx.fillRect(10, y + 4, 108, 12);
        bCtx.fillRect(10, 512 - y - 16, 108, 12);
      }
    } else {
      for (let y = 0; y < 512; y += 22) {
        const wave = Math.sin(phase * 3.6 - y * 0.03) * 0.5 + 0.5;
        bCtx.fillStyle = wave > 0.55 ? primary : '#0c141c';
        bCtx.fillRect(14, y + 4, 100, 14);
      }
    }
    bCtx.strokeStyle = primary;
    bCtx.lineWidth = 4;
    bCtx.strokeRect(3, 3, 122, 506);
    this.textures.verticalBladeMap.needsUpdate = true;

    // 3. Side Wing Screens (512x256)
    const sCtx = this.sideCtx;
    sCtx.fillStyle = '#06090d';
    sCtx.fillRect(0, 0, 512, 256);
    sCtx.strokeStyle = primary;
    sCtx.lineWidth = 5;
    sCtx.strokeRect(8, 8, 496, 240);
    if (media) {
      // Exact 9:16 inset box (126x224) on left side of wing screen
      sCtx.drawImage(media.portraitCanvas, 20, 16, 126, 224);
      sCtx.strokeStyle = secondary;
      sCtx.lineWidth = 2;
      sCtx.strokeRect(20, 16, 126, 224);

      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.fillStyle = '#ffffff';
      sCtx.font = '900 44px Impact, sans-serif';
      sCtx.fillText(profile.name.toUpperCase(), 328, 106);
      sCtx.fillStyle = primary;
      sCtx.font = '800 18px Arial, sans-serif';
      sCtx.fillText(profile.nickname, 328, 152);
    } else {
      sCtx.textAlign = 'center';
      sCtx.textBaseline = 'middle';
      sCtx.fillStyle = '#ffffff';
      sCtx.font = '900 54px Impact, sans-serif';
      sCtx.fillText(profile.name.toUpperCase(), 256, 108);
      sCtx.fillStyle = primary;
      sCtx.font = '800 20px Arial, sans-serif';
      sCtx.fillText(profile.nickname, 256, 158);
    }
    this.textures.sideScreenMap.needsUpdate = true;

    // 4. Ring Apron LED (1024x192)
    const aCtx = this.apronCtx;
    aCtx.fillStyle = '#05080a';
    aCtx.fillRect(0, 0, 1024, 192);
    aCtx.fillStyle = primary;
    aCtx.fillRect(0, 0, 1024, 12);
    aCtx.fillRect(0, 180, 1024, 12);

    const sweepX = ((phase * 220) % 1400) - 180;
    const sweep = aCtx.createLinearGradient(sweepX - 160, 0, sweepX + 160, 0);
    sweep.addColorStop(0, 'rgba(0,0,0,0)');
    sweep.addColorStop(0.5, `${primary}66`);
    sweep.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = sweep;
    aCtx.fillRect(0, 12, 1024, 168);

    aCtx.textAlign = 'center';
    aCtx.textBaseline = 'middle';
    aCtx.fillStyle = '#ffffff';
    aCtx.font = '900 66px Impact, sans-serif';
    aCtx.fillText(profile.name.toUpperCase(), 512, 86);
    aCtx.fillStyle = primary;
    aCtx.font = '800 22px Arial, sans-serif';
    aCtx.fillText(profile.nickname, 512, 144);
    this.textures.apronLedMap.needsUpdate = true;

    // 5. Barricade LEDs (1024x128)
    const barCtx = this.barricadeCtx;
    barCtx.fillStyle = '#050709';
    barCtx.fillRect(0, 0, 1024, 128);
    barCtx.fillStyle = primary;
    barCtx.fillRect(0, 8, 1024, 6);
    barCtx.fillRect(0, 114, 1024, 6);
    const barScroll = (phase * 150) % 512;
    for (let x = -512; x < 1536; x += 512) {
      barCtx.textAlign = 'left';
      barCtx.textBaseline = 'middle';
      barCtx.fillStyle = '#f8fafc';
      barCtx.font = '900 44px Impact, sans-serif';
      barCtx.fillText(profile.name.toUpperCase(), x + barScroll, 64);
      barCtx.fillStyle = primary;
      barCtx.font = '800 22px Arial, sans-serif';
      barCtx.fillText('LIVE ENTRANCE', x + barScroll + 310, 65);
    }
    this.textures.barricadeLedMap.needsUpdate = true;

    // 6. Upper Bowl LED Ribbon (1024x64)
    const rCtx = this.ribbonCtx;
    rCtx.fillStyle = '#05080a';
    rCtx.fillRect(0, 0, 1024, 64);
    rCtx.fillStyle = primary;
    rCtx.fillRect(0, 4, 1024, 4);
    rCtx.fillRect(0, 56, 1024, 4);
    for (let i = 0; i < 16; i++) {
      const lit = Math.sin(phase * 3.4 + i * 0.55) > -0.15;
      rCtx.fillStyle = lit ? primary : '#0c161f';
      rCtx.fillRect(10 + i * 64, 16, 46, 32);
    }
    this.textures.ribbonLedMap.needsUpdate = true;
  }

  public dispose(): void {
    for (const entry of this.mediaByWrestler.values()) {
      if (entry.videoEl) {
        entry.videoEl.pause();
        entry.videoEl.src = '';
      }
    }
    this.mediaByWrestler.clear();
    this.logoCache.clear();
  }
}
