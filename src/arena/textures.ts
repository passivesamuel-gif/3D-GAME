import { THREE } from '../engine';

export interface ArenaThemeConfig {
  primaryHex: string;
  secondaryHex: string;
  eventTitle: string;
  subtitle: string;
}

export interface ArenaTextures {
  canvasMap: THREE.CanvasTexture;
  canvasBump: THREE.CanvasTexture;
  canvasRoughness: THREE.CanvasTexture;
  diamondPlateMap: THREE.CanvasTexture;
  diamondPlateBump: THREE.CanvasTexture;
  ringsideMatMap: THREE.CanvasTexture;
  ringsideMatBump: THREE.CanvasTexture;
  apronLedMap: THREE.CanvasTexture;
  titantronMap: THREE.CanvasTexture;
  sideScreenMap: THREE.CanvasTexture;
  verticalBladeMap: THREE.CanvasTexture;
  barricadeLedMap: THREE.CanvasTexture;
  ribbonLedMap: THREE.CanvasTexture;
  monitorFeedMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  setArenaTheme: (theme: ArenaThemeConfig) => void;
  getArenaTheme: () => ArenaThemeConfig;
  updateAnimatedTextures: (elapsed: number) => void;
  dispose: () => void;
}

function createCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureColorTexture(tex: THREE.CanvasTexture, anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function configureDataTexture(tex: THREE.CanvasTexture, anisotropy: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createArenaTextures(maxAnisotropy: number): ArenaTextures {
  const aniso = Math.min(maxAnisotropy || 4, 8);
  const allTextures: THREE.Texture[] = [];

  // 1. Wrestling Ring Canvas (Clean white cotton-duck weave, edge stitching, subtle panel seams, defined borders)
  const [canvasColorEl, cCtx] = createCanvas(1024, 1024);
  cCtx.fillStyle = '#f2f3ef';
  cCtx.fillRect(0, 0, 1024, 1024);

  // Subtle radial overhead spotlight falloff baked very lightly for natural textile depth
  const centerGrad = cCtx.createRadialGradient(512, 512, 80, 512, 512, 680);
  centerGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
  centerGrad.addColorStop(0.7, 'rgba(235,238,234,0.0)');
  centerGrad.addColorStop(1, 'rgba(205,210,206,0.22)');
  cCtx.fillStyle = centerGrad;
  cCtx.fillRect(0, 0, 1024, 1024);

  // Heavy fabric weave pattern
  cCtx.strokeStyle = 'rgba(180, 186, 182, 0.22)';
  cCtx.lineWidth = 1;
  for (let i = 0; i < 1024; i += 4) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, 1024);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(1024, i);
    cCtx.stroke();
  }

  // Subtle sewn canvas panel lines
  cCtx.strokeStyle = 'rgba(155, 162, 158, 0.26)';
  cCtx.lineWidth = 2;
  for (const pos of [256, 512, 768]) {
    cCtx.beginPath();
    cCtx.moveTo(pos, 52);
    cCtx.lineTo(pos, 972);
    cCtx.stroke();
  }

  // Subtle center championship watermark ring
  cCtx.save();
  cCtx.translate(512, 512);
  cCtx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
  cCtx.lineWidth = 6;
  cCtx.beginPath();
  cCtx.arc(0, 0, 155, 0, Math.PI * 2);
  cCtx.stroke();
  cCtx.strokeStyle = 'rgba(30, 36, 42, 0.08)';
  cCtx.lineWidth = 2;
  cCtx.beginPath();
  cCtx.arc(0, 0, 174, 0, Math.PI * 2);
  cCtx.stroke();
  cCtx.restore();

  // Defined ring canvas outer border tape & edge stitching
  cCtx.strokeStyle = '#11161a';
  cCtx.lineWidth = 34;
  cCtx.strokeRect(17, 17, 990, 990);

  // Emerald inner border pinstripe
  cCtx.strokeStyle = '#10b981';
  cCtx.lineWidth = 4;
  cCtx.strokeRect(44, 44, 936, 936);

  // Visible white/silver perimeter stitching
  cCtx.save();
  cCtx.strokeStyle = 'rgba(240, 244, 242, 0.65)';
  cCtx.lineWidth = 2;
  cCtx.setLineDash([7, 6]);
  cCtx.strokeRect(32, 32, 960, 960);
  cCtx.strokeStyle = 'rgba(120, 128, 132, 0.45)';
  cCtx.strokeRect(54, 54, 916, 916);
  cCtx.restore();

  // Corner reinforcement patches
  const cornerCoords = [
    [0, 0],
    [1024 - 92, 0],
    [0, 1024 - 92],
    [1024 - 92, 1024 - 92],
  ];
  for (const [cx, cy] of cornerCoords) {
    cCtx.fillStyle = '#0d1114';
    cCtx.fillRect(cx, cy, 92, 92);
    cCtx.strokeStyle = '#10b981';
    cCtx.lineWidth = 3;
    cCtx.strokeRect(cx + 6, cy + 6, 80, 80);
  }

  const canvasMap = configureColorTexture(new THREE.CanvasTexture(canvasColorEl), aniso);
  allTextures.push(canvasMap);

  // Ring Canvas Bump Map (fabric weave + stitching relief)
  const [canvasBumpEl, cbCtx] = createCanvas(512, 512);
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    for (let x = 0; x < 512; x += 2) {
      const weave = ((x + y) % 4 === 0 ? 22 : -18) + (Math.random() * 14 - 7);
      const val = Math.max(0, Math.min(255, 128 + weave));
      cbCtx.fillStyle = `rgb(${val},${val},${val})`;
      cbCtx.fillRect(x, y, 2, 2);
    }
  }
  cbCtx.strokeStyle = '#c8c8c8';
  cbCtx.lineWidth = 2;
  cbCtx.setLineDash([4, 3]);
  cbCtx.strokeRect(18, 18, 476, 476);
  const canvasBump = configureDataTexture(new THREE.CanvasTexture(canvasBumpEl), aniso);
  allTextures.push(canvasBump);

  // Ring Canvas Roughness Map (slightly rougher in weave crevices, subtle center compression)
  const [canvasRoughEl, crCtx] = createCanvas(512, 512);
  crCtx.fillStyle = '#d4d4d4';
  crCtx.fillRect(0, 0, 512, 512);
  const rGrad = crCtx.createRadialGradient(256, 256, 40, 256, 256, 300);
  rGrad.addColorStop(0, 'rgba(185,185,185,0.4)');
  rGrad.addColorStop(1, 'rgba(230,230,230,0.0)');
  crCtx.fillStyle = rGrad;
  crCtx.fillRect(0, 0, 512, 512);
  const canvasRoughness = configureDataTexture(new THREE.CanvasTexture(canvasRoughEl), aniso);
  allTextures.push(canvasRoughness);

  // 2. Diamond-Plate Steel Texture + Bump Map
  const [dpColorEl, dpCtx] = createCanvas(256, 256);
  dpCtx.fillStyle = '#8d969f';
  dpCtx.fillRect(0, 0, 256, 256);
  const [dpBumpEl, dpbCtx] = createCanvas(256, 256);
  dpbCtx.fillStyle = '#555555';
  dpbCtx.fillRect(0, 0, 256, 256);

  const cell = 32;
  for (let gy = 0; gy < 256; gy += cell) {
    for (let gx = 0; gx < 256; gx += cell) {
      const odd = ((gx / cell) + (gy / cell)) % 2 === 1;
      const angle = odd ? Math.PI / 4 : -Math.PI / 4;

      for (const [ctx, fill] of [
        [dpCtx, '#cfd8e3'],
        [dpbCtx, '#f0f0f0'],
      ] as const) {
        ctx.save();
        ctx.translate(gx + cell / 2, gy + cell / 2);
        ctx.rotate(angle);
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  const diamondPlateMap = configureColorTexture(new THREE.CanvasTexture(dpColorEl), aniso, 2, 2);
  const diamondPlateBump = configureDataTexture(new THREE.CanvasTexture(dpBumpEl), aniso, 2, 2);
  allTextures.push(diamondPlateMap, diamondPlateBump);

  // 3. Padded Ringside Mat Texture + Bump
  const [matEl, mCtx] = createCanvas(512, 512);
  mCtx.fillStyle = '#14181d';
  mCtx.fillRect(0, 0, 512, 512);
  // Subtle rubber tile grid
  mCtx.strokeStyle = '#0b0e11';
  mCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    mCtx.beginPath();
    mCtx.moveTo(i, 0);
    mCtx.lineTo(i, 512);
    mCtx.stroke();
    mCtx.beginPath();
    mCtx.moveTo(0, i);
    mCtx.lineTo(512, i);
    mCtx.stroke();
  }
  const [matBumpEl, mbCtx] = createCanvas(256, 256);
  mbCtx.fillStyle = '#7c7c7c';
  mbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 100 + Math.floor(Math.random() * 55);
    mbCtx.fillStyle = `rgb(${v},${v},${v})`;
    mbCtx.fillRect(x, y, 2, 2);
  }
  const ringsideMatMap = configureColorTexture(new THREE.CanvasTexture(matEl), aniso, 8, 8);
  const ringsideMatBump = configureDataTexture(new THREE.CanvasTexture(matBumpEl), aniso, 8, 8);
  allTextures.push(ringsideMatMap, ringsideMatBump);

  // 4. Animated LED Ring Apron Texture (Black + Emerald Green + Metallic Silver)
  const [apronEl, aCtx] = createCanvas(1024, 192);
  const apronLedMap = configureColorTexture(new THREE.CanvasTexture(apronEl), aniso);
  allTextures.push(apronLedMap);

  // 5. Animated Central Titantron Texture
  const [titanEl, tCtx] = createCanvas(1024, 512);
  const titantronMap = configureColorTexture(new THREE.CanvasTexture(titanEl), aniso);
  allTextures.push(titantronMap);

  // 6. Animated Side Wing Screen Texture
  const [sideEl, sCtx] = createCanvas(512, 256);
  const sideScreenMap = configureColorTexture(new THREE.CanvasTexture(sideEl), aniso);
  allTextures.push(sideScreenMap);

  // 7. Animated Vertical LED Blade Panel Texture
  const [bladeEl, bCtx] = createCanvas(128, 512);
  const verticalBladeMap = configureColorTexture(new THREE.CanvasTexture(bladeEl), aniso);
  allTextures.push(verticalBladeMap);

  // 8. Barricade LED Advertising Ribbon Texture
  const [barricadeEl, barCtx] = createCanvas(1024, 128);
  const barricadeLedMap = configureColorTexture(new THREE.CanvasTexture(barricadeEl), aniso);
  allTextures.push(barricadeLedMap);

  // 9. Upper Arena Bowl LED Ribbon Texture
  const [ribbonEl, ribCtx] = createCanvas(1024, 64);
  const ribbonLedMap = configureColorTexture(new THREE.CanvasTexture(ribbonEl), aniso, 6, 1);
  allTextures.push(ribbonLedMap);

  // 10. Commentary Monitor Feed Texture
  const [monEl, monCtx] = createCanvas(256, 160);
  monCtx.fillStyle = '#070c10';
  monCtx.fillRect(0, 0, 256, 160);
  monCtx.strokeStyle = '#10b981';
  monCtx.lineWidth = 2;
  monCtx.strokeRect(8, 8, 240, 144);
  // Mini ring diagram in monitor
  monCtx.fillStyle = '#0f1b17';
  monCtx.fillRect(20, 24, 110, 110);
  monCtx.strokeStyle = '#34d399';
  monCtx.strokeRect(35, 39, 80, 80);
  monCtx.fillStyle = '#d1fae5';
  monCtx.font = 'bold 12px monospace';
  monCtx.fillText('CAM-A LIVE', 142, 42);
  monCtx.fillStyle = '#10b981';
  monCtx.fillRect(142, 54, 92, 6);
  monCtx.fillStyle = '#94a3b8';
  monCtx.fillRect(142, 70, 74, 5);
  monCtx.fillRect(142, 82, 86, 5);
  monCtx.fillStyle = '#10b981';
  monCtx.fillText('BROADCAST ON', 142, 122);
  const monitorFeedMap = configureColorTexture(new THREE.CanvasTexture(monEl), aniso);
  allTextures.push(monitorFeedMap);

  // 11. Soft Radial Contact Shadow Texture
  const [shadowEl, shCtx] = createCanvas(256, 256);
  const shGrad = shCtx.createRadialGradient(128, 128, 10, 128, 128, 128);
  shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  shGrad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shadowEl);
  contactShadowMap.needsUpdate = true;
  allTextures.push(contactShadowMap);

  let activeTheme: ArenaThemeConfig = {
    primaryHex: '#10b981',
    secondaryHex: '#cbd5e1',
    eventTitle: 'APEX WRESTLING',
    subtitle: 'MONDAY NIGHT CHAMPIONSHIP SERIES',
  };

  function drawApron(phase: number) {
    const pHex = activeTheme.primaryHex;
    aCtx.fillStyle = '#05080a';
    aCtx.fillRect(0, 0, 1024, 192);

    const railGrad = aCtx.createLinearGradient(0, 0, 0, 18);
    railGrad.addColorStop(0, '#5a636c');
    railGrad.addColorStop(0.5, '#d0d8e0');
    railGrad.addColorStop(1, '#3a4148');
    aCtx.fillStyle = railGrad;
    aCtx.fillRect(0, 0, 1024, 14);
    aCtx.fillRect(0, 178, 1024, 14);

    const sweepX = ((phase * 180) % 1424) - 200;
    const sweep = aCtx.createLinearGradient(sweepX - 180, 0, sweepX + 180, 0);
    sweep.addColorStop(0, 'rgba(0,0,0,0)');
    sweep.addColorStop(0.5, `${pHex}44`);
    sweep.addColorStop(1, 'rgba(0,0,0,0)');
    aCtx.fillStyle = sweep;
    aCtx.fillRect(0, 14, 1024, 164);

    for (let i = 0; i < 6; i++) {
      const alpha = 0.35 + 0.22 * Math.sin(phase * 2.4 - i * 0.55);
      aCtx.save();
      aCtx.globalAlpha = alpha;
      aCtx.fillStyle = pHex;
      const lx = 36 + i * 32;
      aCtx.beginPath();
      aCtx.moveTo(lx, 34);
      aCtx.lineTo(lx + 18, 34);
      aCtx.lineTo(lx + 38, 96);
      aCtx.lineTo(lx + 18, 158);
      aCtx.lineTo(lx, 158);
      aCtx.lineTo(lx + 20, 96);
      aCtx.closePath();
      aCtx.fill();

      const rx = 988 - i * 32;
      aCtx.beginPath();
      aCtx.moveTo(rx, 34);
      aCtx.lineTo(rx - 18, 34);
      aCtx.lineTo(rx - 38, 96);
      aCtx.lineTo(rx - 18, 158);
      aCtx.lineTo(rx, 158);
      aCtx.lineTo(rx - 20, 96);
      aCtx.closePath();
      aCtx.fill();
      aCtx.restore();
    }

    aCtx.fillStyle = '#090e12';
    aCtx.fillRect(240, 32, 544, 128);
    aCtx.strokeStyle = pHex;
    aCtx.lineWidth = 3;
    aCtx.strokeRect(240, 32, 544, 128);

    aCtx.fillStyle = '#f8fafc';
    aCtx.font = '900 44px Impact, "Arial Black", sans-serif';
    aCtx.textAlign = 'center';
    aCtx.textBaseline = 'middle';
    aCtx.fillText(activeTheme.eventTitle.toUpperCase().slice(0, 22), 512, 84);

    aCtx.fillStyle = pHex;
    aCtx.font = '800 18px Arial, sans-serif';
    aCtx.fillText(activeTheme.subtitle.toUpperCase().slice(0, 38), 512, 134);

    aCtx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 16; y < 176; y += 6) {
      aCtx.fillRect(0, y, 1024, 2);
    }

    apronLedMap.needsUpdate = true;
  }

  function drawTitantron(phase: number) {
    const pHex = activeTheme.primaryHex;
    const sHex = activeTheme.secondaryHex;

    const bg = tCtx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#040709');
    bg.addColorStop(0.55, '#0b1218');
    bg.addColorStop(1, '#040709');
    tCtx.fillStyle = bg;
    tCtx.fillRect(0, 0, 1024, 512);

    tCtx.save();
    tCtx.globalAlpha = 0.24;
    tCtx.strokeStyle = pHex;
    tCtx.lineWidth = 2;
    for (let i = -8; i <= 8; i++) {
      tCtx.beginPath();
      tCtx.moveTo(512 + i * 24, 290);
      tCtx.lineTo(512 + i * 115, 512);
      tCtx.stroke();
    }
    for (let r = 0; r < 6; r++) {
      const y = 300 + Math.pow(r / 5, 1.5) * 200;
      tCtx.beginPath();
      tCtx.moveTo(0, y);
      tCtx.lineTo(1024, y);
      tCtx.stroke();
    }
    tCtx.restore();

    const flare = (Math.sin(phase * 1.4) * 0.5 + 0.5) * 260;
    const rad = tCtx.createRadialGradient(512, 235, 20, 512, 235, 340 + flare * 0.35);
    rad.addColorStop(0, `${pHex}66`);
    rad.addColorStop(0.55, `${pHex}1e`);
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    tCtx.fillStyle = rad;
    tCtx.fillRect(0, 0, 1024, 512);

    tCtx.fillStyle = sHex;
    tCtx.fillRect(36, 28, 952, 6);
    tCtx.fillRect(36, 478, 952, 6);
    tCtx.fillStyle = pHex;
    tCtx.fillRect(36, 40, 260, 4);
    tCtx.fillRect(728, 40, 260, 4);

    tCtx.textAlign = 'center';
    tCtx.textBaseline = 'middle';
    tCtx.fillStyle = '#f8fafc';
    const titleUpper = activeTheme.eventTitle.toUpperCase();
    tCtx.font = titleUpper.length > 16 ? '900 80px Impact, "Arial Black", sans-serif' : '900 100px Impact, "Arial Black", sans-serif';
    tCtx.fillText(titleUpper, 512, 200);

    tCtx.fillStyle = pHex;
    tCtx.font = '800 30px Arial, sans-serif';
    tCtx.fillText(activeTheme.subtitle.toUpperCase(), 512, 274);

    for (let i = 0; i < 32; i++) {
      const h = 14 + Math.abs(Math.sin(phase * 3.1 + i * 0.42)) * 46;
      const x = 96 + i * 26;
      tCtx.fillStyle = i % 3 === 0 ? sHex : pHex;
      tCtx.fillRect(x, 456 - h, 16, h);
    }

    tCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 0; y < 512; y += 6) {
      tCtx.fillRect(0, y, 1024, 2);
    }

    titantronMap.needsUpdate = true;
  }

  function drawSideScreens(phase: number) {
    const pHex = activeTheme.primaryHex;
    const sHex = activeTheme.secondaryHex;

    sCtx.fillStyle = '#05080a';
    sCtx.fillRect(0, 0, 512, 256);
    sCtx.strokeStyle = pHex;
    sCtx.lineWidth = 4;
    sCtx.strokeRect(10, 10, 492, 236);

    const pulse = 0.5 + 0.5 * Math.sin(phase * 2.2);
    sCtx.save();
    sCtx.globalAlpha = 0.16 + 0.14 * pulse;
    sCtx.fillStyle = pHex;
    for (let i = 0; i < 8; i++) {
      const x = ((i * 75 + phase * 60) % 580) - 60;
      sCtx.beginPath();
      sCtx.moveTo(x, 20);
      sCtx.lineTo(x + 36, 20);
      sCtx.lineTo(x + 8, 236);
      sCtx.lineTo(x - 28, 236);
      sCtx.closePath();
      sCtx.fill();
    }
    sCtx.restore();
    sCtx.fillStyle = '#e2e8f0';
    sCtx.font = '900 40px Impact, sans-serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText(activeTheme.eventTitle.toUpperCase().slice(0, 18), 256, 114);
    sCtx.fillStyle = pHex;
    sCtx.font = '700 20px Arial, sans-serif';
    sCtx.fillText('HD STADIUM BROADCAST', 256, 160);
    sideScreenMap.needsUpdate = true;

    bCtx.fillStyle = '#040709';
    bCtx.fillRect(0, 0, 128, 512);
    for (let y = 0; y < 512; y += 24) {
      const wave = Math.sin(phase * 3.2 - y * 0.03) * 0.5 + 0.5;
      bCtx.fillStyle = wave > 0.65 ? pHex : wave > 0.3 ? `${pHex}88` : '#0f172a';
      bCtx.fillRect(14, y + 4, 100, 14);
    }
    bCtx.strokeStyle = sHex;
    bCtx.lineWidth = 4;
    bCtx.strokeRect(4, 4, 120, 504);
    verticalBladeMap.needsUpdate = true;

    barCtx.fillStyle = '#050709';
    barCtx.fillRect(0, 0, 1024, 128);
    barCtx.fillStyle = pHex;
    barCtx.fillRect(0, 10, 1024, 5);
    barCtx.fillRect(0, 113, 1024, 5);
    const offset = (phase * 130) % 512;
    for (let x = -512; x < 1536; x += 512) {
      barCtx.fillStyle = '#e2e8f0';
      barCtx.font = '900 38px Impact, sans-serif';
      barCtx.textAlign = 'left';
      barCtx.textBaseline = 'middle';
      barCtx.fillText(activeTheme.eventTitle.toUpperCase().slice(0, 18), x + offset, 66);
      barCtx.fillStyle = pHex;
      barCtx.fillRect(x + offset + 335, 52, 128, 28);
      barCtx.fillStyle = '#040709';
      barCtx.font = '900 18px Arial, sans-serif';
      barCtx.fillText('LIVE EVENT', x + offset + 350, 67);
    }
    barricadeLedMap.needsUpdate = true;

    ribCtx.fillStyle = '#05080a';
    ribCtx.fillRect(0, 0, 1024, 64);
    ribCtx.fillStyle = pHex;
    ribCtx.fillRect(0, 4, 1024, 4);
    ribCtx.fillRect(0, 56, 1024, 4);
    for (let i = 0; i < 16; i++) {
      const active = Math.sin(phase * 2.5 + i * 0.6) > 0;
      ribCtx.fillStyle = active ? pHex : '#111827';
      ribCtx.fillRect(12 + i * 64, 16, 44, 32);
    }
    ribbonLedMap.needsUpdate = true;
  }

  // Initial draw
  drawApron(0);
  drawTitantron(0);
  drawSideScreens(0);

  let lastAnimTime = -1;

  function setArenaTheme(theme: ArenaThemeConfig) {
    activeTheme = { ...theme };
    lastAnimTime = -1;
    drawApron(0);
    drawTitantron(0);
    drawSideScreens(0);
  }

  function getArenaTheme(): ArenaThemeConfig {
    return { ...activeTheme };
  }

  function updateAnimatedTextures(elapsed: number) {
    if (lastAnimTime >= 0 && elapsed - lastAnimTime < 0.066) {
      return;
    }
    lastAnimTime = elapsed;
    drawApron(elapsed);
    drawTitantron(elapsed);
    drawSideScreens(elapsed);
  }

  function dispose() {
    for (const tex of allTextures) {
      tex.dispose();
    }
  }

  return {
    canvasMap,
    canvasBump,
    canvasRoughness,
    diamondPlateMap,
    diamondPlateBump,
    ringsideMatMap,
    ringsideMatBump,
    apronLedMap,
    titantronMap,
    sideScreenMap,
    verticalBladeMap,
    barricadeLedMap,
    ribbonLedMap,
    monitorFeedMap,
    contactShadowMap,
    setArenaTheme,
    getArenaTheme,
    updateAnimatedTextures,
    dispose,
  };
}
