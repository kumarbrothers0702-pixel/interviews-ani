import * as THREE from 'three';
import { CoinId } from './types';

function configureColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.needsUpdate = true;
  return tex;
}

function configureLinearTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  wrap: THREE.Wrapping = THREE.ClampToEdgeWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.needsUpdate = true;
  return tex;
}

export function createCoinFaceTexture(coinId: CoinId, anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  // Lustrous brushed gold coin face matching studio reference lighting
  const bg = ctx.createRadialGradient(cx * 0.72, cy * 0.68, 18, cx, cy, size * 0.54);
  bg.addColorStop(0, '#FFF1AE');
  bg.addColorStop(0.32, '#F7CE5B');
  bg.addColorStop(0.72, '#D9A02E');
  bg.addColorStop(0.95, '#AC7616');
  bg.addColorStop(1, '#7D510B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric lathe brushing sheen
  ctx.strokeStyle = 'rgba(255, 248, 214, 0.16)';
  ctx.lineWidth = 1.6;
  for (let r = 30; r < 245; r += 4.5) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Raised double bevel outer border
  ctx.strokeStyle = '#6E4609';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FFF0B0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 216, 0, Math.PI * 2);
  ctx.stroke();

  // Inner engraved ring
  ctx.strokeStyle = 'rgba(116, 74, 10, 0.6)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 192, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle beaded rim ticks
  ctx.fillStyle = '#855710';
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // High-contrast crisp dark engraved numeral (100% identical styling across all 9 coins)
  const label = String(coinId);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 242px "Plus Jakarta Sans", Arial, sans-serif';

  ctx.fillStyle = 'rgba(255, 245, 196, 0.75)';
  ctx.fillText(label, cx + 4, cy + 16);

  ctx.fillStyle = '#241808';
  ctx.fillText(label, cx, cy + 12);

  return configureColorTexture(canvas, anisotropy);
}

export function createCoinEdgeBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#525252';
  ctx.fillRect(0, 0, w, h);

  const ridges = 72;
  const ridgeW = w / ridges;
  for (let i = 0; i < ridges; i++) {
    ctx.fillStyle = '#EFEFEF';
    ctx.fillRect(i * ridgeW, 0, ridgeW * 0.48, h);
  }
  return configureLinearTexture(canvas, anisotropy, THREE.RepeatWrapping);
}

export function createExecutiveWalnutTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  cCtx.fillStyle = '#332116';
  cCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.04) * 0.5 + Math.cos(y * 0.015) * 0.5;
    const tone = (rand() - 0.5) * 14 + wave * 16;
    const r = Math.min(255, Math.max(0, Math.round(56 + tone * 1.1)));
    const g = Math.min(255, Math.max(0, Math.round(36 + tone * 0.78)));
    const b = Math.min(255, Math.max(0, Math.round(24 + tone * 0.55)));
    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, y, w, 2);

    const rv = Math.min(220, Math.max(62, Math.round(98 - tone * 1.2)));
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, w, 2);

    const bv = Math.min(200, Math.max(70, Math.round(128 + tone * 1.5)));
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, w, 2);
  }

  // Deep organic wood pores
  cCtx.fillStyle = 'rgba(18, 10, 5, 0.24)';
  bCtx.fillStyle = 'rgba(40, 40, 40, 0.3)';
  for (let i = 0; i < 820; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 35 + rand() * 160;
    cCtx.fillRect(x, y, len, 1 + (rand() > 0.7 ? 1 : 0));
    bCtx.fillRect(x, y, len, 1);
  }

  return {
    map: configureColorTexture(cCanvas, anisotropy, THREE.RepeatWrapping),
    roughnessMap: configureLinearTexture(rCanvas, anisotropy, THREE.RepeatWrapping),
    bumpMap: configureLinearTexture(bCanvas, anisotropy, THREE.RepeatWrapping),
  };
}

export function createCoinTrayTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Brushed gunmetal anodized aluminum finish
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2C3542');
  grad.addColorStop(0.5, '#1D242E');
  grad.addColorStop(1, '#121820');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal metal brushing
  let seed = 3191;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 650; i++) {
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(0, y, w, 1);
  }

  // Chamfered perimeter rim highlight
  ctx.strokeStyle = 'rgba(130, 172, 210, 0.32)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Corner hex bolts
  const bolts = [
    [36, 36],
    [w - 36, 36],
    [36, h - 36],
    [w - 36, h - 36],
  ];
  bolts.forEach(([bx, by]) => {
    ctx.fillStyle = '#0D1219';
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(170, 198, 224, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // 9 subtle recessed circular coin wells (1-9 resting positions)
  const padX = 96;
  const usableW = w - padX * 2;
  const stepX = usableW / 9;
  for (let i = 0; i < 9; i++) {
    const cx = padX + stepX * i + stepX / 2;
    const cy = h / 2;
    const wellGrad = ctx.createRadialGradient(cx, cy - 8, 12, cx, cy, 66);
    wellGrad.addColorStop(0, '#0C1118');
    wellGrad.addColorStop(0.75, '#161C24');
    wellGrad.addColorStop(1, '#26303D');
    ctx.fillStyle = wellGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(120, 175, 220, 0.25)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createCitySkylineTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Deep nocturnal atmospheric twilight sky
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#081326');
  sky.addColorStop(0.45, '#11223D');
  sky.addColorStop(0.78, '#1B3454');
  sky.addColorStop(1, '#0F1B2E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft city horizon glow
  const glow = ctx.createRadialGradient(w * 0.55, h * 0.85, 20, w * 0.55, h * 0.85, w * 0.65);
  glow.addColorStop(0, 'rgba(62, 134, 210, 0.34)');
  glow.addColorStop(0.45, 'rgba(220, 148, 72, 0.14)');
  glow.addColorStop(1, 'rgba(10, 20, 36, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  let seed = 9051;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Far & mid skyscraper silhouettes with soft bokeh lit windows
  for (let layer = 0; layer < 2; layer++) {
    let x = -20;
    while (x < w + 40) {
      const bw = 44 + rand() * 88;
      const bh = (layer === 0 ? 180 : 110) + rand() * (layer === 0 ? 340 : 250);
      const y = h - bh;
      ctx.fillStyle = layer === 0 ? '#0A1527' : '#060C18';
      ctx.fillRect(x, y, bw, bh);

      // Soft warm/cool glowing window specks
      const cols = Math.floor((bw - 14) / 11);
      const rows = Math.floor((bh - 20) / 15);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rand() > 0.78) {
            const warm = rand() > 0.42;
            const alpha = 0.25 + rand() * 0.55;
            ctx.fillStyle = warm
              ? `rgba(255, 206, 128, ${alpha})`
              : `rgba(128, 214, 255, ${alpha})`;
            ctx.fillRect(x + 8 + c * 11, y + 12 + r * 15, 5, 7);
          }
        }
      }
      x += bw + 4 + rand() * 18;
    }
  }

  // Soft foreground bokeh lights
  for (let i = 0; i < 42; i++) {
    const bx = rand() * w;
    const by = h * (0.45 + rand() * 0.52);
    const br = 8 + rand() * 24;
    const warm = rand() > 0.48;
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bg.addColorStop(0, warm ? 'rgba(255, 200, 115, 0.22)' : 'rgba(72, 198, 255, 0.24)');
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createBlueprintBoardTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, 'rgba(14, 52, 84, 0.92)');
  bg.addColorStop(1, 'rgba(8, 28, 48, 0.95)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Fine blueprint grid
  ctx.strokeStyle = 'rgba(72, 202, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Luminous outer bezel frame
  ctx.strokeStyle = 'rgba(82, 212, 255, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // Schematic balance scale icon (purely decorative architectural wireframe)
  ctx.strokeStyle = '#7CE4FF';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Pedestal base
  ctx.beginPath();
  ctx.moveTo(156, 360);
  ctx.lineTo(356, 360);
  ctx.moveTo(256, 360);
  ctx.lineTo(256, 150);
  ctx.stroke();

  // Tilted schematic beam
  ctx.beginPath();
  ctx.moveTo(116, 186);
  ctx.lineTo(396, 160);
  ctx.stroke();

  // Left & right schematic pans
  ctx.beginPath();
  ctx.moveTo(116, 186);
  ctx.lineTo(82, 270);
  ctx.lineTo(150, 270);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(396, 160);
  ctx.lineTo(362, 244);
  ctx.lineTo(430, 244);
  ctx.closePath();
  ctx.stroke();

  // Fulcrum circle
  ctx.fillStyle = '#0D3354';
  ctx.beginPath();
  ctx.arc(256, 173, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Decorative schematic circles grid at bottom (generic coin array diagram)
  ctx.strokeStyle = 'rgba(124, 228, 255, 0.78)';
  ctx.lineWidth = 4;
  ctx.strokeRect(118, 424, 276, 148);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(176 + c * 80, 466 + r * 64, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return configureColorTexture(canvas, anisotropy);
}

export function createBookSpineTexture(
  title: string,
  baseHex: string,
  accentHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 140;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(0.5, accentHex);
  grad.addColorStop(1, baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle leather grain speckles
  let seed = title.length * 733;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Gold foil spine bands
  ctx.fillStyle = '#D9AF5B';
  ctx.fillRect(42, 0, 7, h);
  ctx.fillRect(w - 49, 0, 7, h);
  ctx.fillRect(56, 0, 2, h);
  ctx.fillRect(w - 58, 0, 2, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 44px "Plus Jakarta Sans", Georgia, serif';
  ctx.fillStyle = '#F5E4B8';
  ctx.fillText(title, w / 2, h / 2 + 2);

  return configureColorTexture(canvas, anisotropy);
}

export function createPageEdgeTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#E8E0CC';
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 114, 86, 0.25)' : 'rgba(255, 252, 240, 0.3)';
    ctx.fillRect(0, y, w, 1.5);
  }
  return configureColorTexture(canvas, anisotropy);
}

export function createBrandLogoTexture(
  bgColor: string,
  fgColor: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, size, size);

  // Clean geometric stylized "P" emblem
  ctx.strokeStyle = fgColor;
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(92, 192);
  ctx.lineTo(92, 66);
  ctx.lineTo(148, 66);
  ctx.arc(148, 106, 40, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(92, 146);
  ctx.stroke();

  return configureColorTexture(canvas, anisotropy);
}

export function createLeatherChairTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#4B2816';
  ctx.fillRect(0, 0, size, size);

  // Subtle tufted executive leather diamond quilting
  const step = 128;
  ctx.strokeStyle = 'rgba(22, 10, 4, 0.55)';
  ctx.lineWidth = 4;
  for (let y = -step; y < size + step; y += step) {
    for (let x = -step; x < size + step; x += step) {
      const grad = ctx.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 72);
      grad.addColorStop(0, 'rgba(138, 76, 42, 0.35)');
      grad.addColorStop(1, 'rgba(26, 12, 6, 0.25)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x + 64, y + 64, 70, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, y + 64);
      ctx.lineTo(x + 64, y);
      ctx.lineTo(x + 128, y + 64);
      ctx.lineTo(x + 64, y + 128);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#200E06';
      ctx.beginPath();
      ctx.arc(x + 64, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureColorTexture(canvas, anisotropy, THREE.RepeatWrapping);
}

export function createCyanRingGlowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const outerGlow = ctx.createRadialGradient(cx, cy, 80, cx, cy, 248);
  outerGlow.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
  outerGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.48)');
  outerGlow.addColorStop(0.76, 'rgba(125, 224, 255, 0.92)');
  outerGlow.addColorStop(0.84, 'rgba(56, 189, 248, 0.28)');
  outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = outerGlow;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
