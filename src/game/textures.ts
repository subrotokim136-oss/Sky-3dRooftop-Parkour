import * as THREE from 'three';
import type { WorldConfig } from './types';
import { getWorldConfig } from './worldsData';

export interface ProceduralTextureSet {
  rooftopDeck: THREE.CanvasTexture;
  rooftopBump: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  hazardPipe: THREE.CanvasTexture;
  speedRamp: THREE.CanvasTexture;
  chevronLeft: THREE.CanvasTexture;
  chevronRight: THREE.CanvasTexture;
  checkeredBanner: THREE.CanvasTexture;
  startLineBanner: THREE.CanvasTexture;
  mysteryCube: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  sunbeam: THREE.CanvasTexture;
  acUnitMetal: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  barrierStripe: THREE.CanvasTexture;
  coinFace: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finishColorTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeat = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function createDeckTexture(world: WorldConfig, anisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S, S);
  ctx.fillStyle = world.deckBase;
  ctx.fillRect(0, 0, S, S);

  if (world.deckPattern === 'chess') {
    const sq = S / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? world.deckBase : world.deckSeam;
        ctx.fillRect(c * sq, r * sq, sq, sq);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(c * sq, r * sq, sq, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(c * sq, r * sq + sq - 3, sq, 3);
      }
    }
  } else if (world.deckPattern === 'rainbow') {
    const colors = ['#f43f5e', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    const bandW = S / colors.length;
    colors.forEach((col, i) => {
      const grad = ctx.createLinearGradient(i * bandW, 0, (i + 1) * bandW, 0);
      grad.addColorStop(0, col);
      grad.addColorStop(0.5, col);
      grad.addColorStop(1, 'rgba(255,255,255,0.18)');
      ctx.fillStyle = col;
      ctx.fillRect(i * bandW, 0, bandW + 2, S);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(i * bandW + 4, 0, 10, S);
    });
    for (let y = 0; y < S; y += 64) {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, y, S, 4);
      ctx.fillStyle = 'rgba(15,23,42,0.14)';
      ctx.fillRect(0, y + 4, S, 2);
    }
  } else if (world.deckPattern === 'candy') {
    ctx.fillStyle = world.deckSeam;
    for (let y = -256; y < S + 256; y += 84) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y + 128);
      ctx.lineTo(S, y + 168);
      ctx.lineTo(0, y + 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y + 128);
      ctx.lineTo(S, y + 136);
      ctx.lineTo(0, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = world.deckSeam;
    }
  } else if (world.deckPattern === 'neon' || world.deckPattern === 'pixel') {
    // Rich dark cyber highway with glowing circuit grid & luminous lane sheen
    const bgGrad = ctx.createLinearGradient(0, 0, S, 0);
    bgGrad.addColorStop(0, world.deckSeam);
    bgGrad.addColorStop(0.5, world.deckBase);
    bgGrad.addColorStop(1, world.deckSeam);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = world.deckLane;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 2;
    for (let g = 0; g < S; g += 64) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(S, g);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, S);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = world.deckStripe;
    ctx.lineWidth = 3;
    for (let g = 32; g < S; g += 128) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(S, g);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Glossy diagonal tech reflections
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let d = -S; d < S * 2; d += 180) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 52, 0);
      ctx.lineTo(d - 78, S);
      ctx.lineTo(d - 130, S);
      ctx.closePath();
      ctx.fill();
    }
  } else if (world.deckPattern === 'lava') {
    // Dark volcanic basalt slabs with glowing magma fissures
    ctx.fillStyle = world.deckSeam;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) {
      const x = (i * 173 + 29) % S;
      const y = (i * 257 + 13) % S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,140,40,0.07)' : 'rgba(0,0,0,0.28)';
      ctx.fillRect(x, y, 4, 4);
    }
    for (let row = 0; row < 4; row++) {
      const y = 52 + row * 124;
      ctx.strokeStyle = 'rgba(251,146,60,0.35)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(140, y + 26);
      ctx.lineTo(290, y - 18);
      ctx.lineTo(498, y + 14);
      ctx.stroke();
      ctx.strokeStyle = world.deckStripe;
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  } else if (world.deckPattern === 'asphalt') {
    // AAA Urban Highway Tarmac — rich charcoal asphalt base, worn tire tracks, fine aggregate grain & tar seams
    const rawCol = new THREE.Color(world.deckBase);
    const rawLum = 0.299 * rawCol.r + 0.587 * rawCol.g + 0.114 * rawCol.b;
    const baseCol = rawCol.multiplyScalar(rawLum > 0.45 ? 0.56 : 0.84);
    ctx.fillStyle = `#${baseCol.getHexString()}`;
    ctx.fillRect(0, 0, S, S);

    // Subtle longitudinal asphalt wear bands along each of the 5 lanes
    const laneSpan = (S - 72) / 5;
    for (let l = 0; l < 5; l++) {
      const cx = 36 + laneSpan * (l + 0.5);
      const trackGrad = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      trackGrad.addColorStop(0, 'rgba(0,0,0,0)');
      trackGrad.addColorStop(0.28, 'rgba(255,255,255,0.06)');
      trackGrad.addColorStop(0.5, 'rgba(0,0,0,0.09)');
      trackGrad.addColorStop(0.72, 'rgba(255,255,255,0.06)');
      trackGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = trackGrad;
      ctx.fillRect(cx - 28, 0, 56, S);
    }

    // Subtle horizontal road expansion tar strips
    for (let y = 0; y < S; y += 128) {
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.fillRect(0, y, S, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, y + 5, S, 2);
    }

    // Dense mineral asphalt grit speckles
    for (let i = 0; i < 3200; i++) {
      const x = (i * 193 + 17) % S;
      const y = (i * 311 + 41) % S;
      const sz = (i % 3) === 0 ? 3 : 2;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';
      ctx.fillRect(x, y, sz, sz);
    }
  } else if (world.deckPattern === 'stone') {
    // AAA European Cobblestone Avenue (Paris, Rome, Kyoto, Prague, etc.)
    ctx.fillStyle = world.deckSeam;
    ctx.fillRect(0, 0, S, S);
    const rows = 12;
    const rowH = S / rows;
    for (let r = 0; r < rows; r++) {
      const cols = r % 2 === 0 ? 6 : 7;
      const cellW = S / cols;
      const offsetX = r % 2 === 0 ? 0 : -cellW * 0.5;
      for (let c = 0; c <= cols; c++) {
        const x = offsetX + c * cellW + 3;
        const y = r * rowH + 3;
        const hash = (r * 37 + c * 73) % 11;
        ctx.fillStyle = world.deckBase;
        ctx.fillRect(x, y, cellW - 6, rowH - 6);
        // Individual stone warm/cool hue variation
        ctx.fillStyle =
          hash < 4
            ? 'rgba(255,248,235,0.14)'
            : hash < 8
              ? 'rgba(30,28,26,0.1)'
              : 'rgba(148,163,184,0.14)';
        ctx.fillRect(x, y, cellW - 6, rowH - 6);
        // Beveled sunlit top edge & bottom mortar shadow
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(x, y, cellW - 6, 3);
        ctx.fillStyle = 'rgba(15,23,42,0.22)';
        ctx.fillRect(x, y + rowH - 9, cellW - 6, 3);
      }
    }
  } else if (world.deckPattern === 'sand') {
    // Sunlit Sandstone Desert Plaza with wind-carved sand ripples
    ctx.fillStyle = world.deckBase;
    ctx.fillRect(0, 0, S, S);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 4; c++) {
        const x = c * 128 + (r % 2 === 0 ? 0 : 64);
        const y = r * 64;
        ctx.strokeStyle = world.deckSeam;
        ctx.lineWidth = 3;
        ctx.strokeRect(x % S, y, 128, 64);
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,245,214,0.13)' : 'rgba(120,72,20,0.08)';
        ctx.fillRect((x % S) + 3, y + 3, 122, 58);
      }
    }
    // Wind-blown golden sand ripple waves
    ctx.strokeStyle = 'rgba(255,251,235,0.28)';
    ctx.lineWidth = 5;
    for (let wy = 24; wy < S; wy += 64) {
      ctx.beginPath();
      for (let wx = 0; wx <= S; wx += 32) {
        const yy = wy + Math.sin((wx / S) * Math.PI * 4 + wy) * 8;
        if (wx === 0) ctx.moveTo(wx, yy);
        else ctx.lineTo(wx, yy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 1600; i++) {
      const x = (i * 149 + 7) % S;
      const y = (i * 227 + 19) % S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,220,0.2)' : 'rgba(120,53,15,0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (world.deckPattern === 'ice') {
    // Glossy Glacial Ice Panels with crystalline cracks & frosty highlights
    const grad = ctx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.5, world.deckBase);
    grad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 4;
    for (let g = 0; g < S; g += 128) {
      ctx.strokeRect(g + 2, 2, 124, 124);
      ctx.strokeRect(g + 2, 130, 124, 124);
      ctx.strokeRect(g + 2, 258, 124, 124);
      ctx.strokeRect(g + 2, 386, 124, 124);
    }
    // Crisp crystalline refraction streaks
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    for (let d = -S; d < S * 2; d += 140) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 28, 0);
      ctx.lineTo(d - 120, S);
      ctx.lineTo(d - 148, S);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(14,165,233,0.38)';
    ctx.lineWidth = 2;
    for (let f = 0; f < 8; f++) {
      const fx = (f * 89 + 30) % S;
      const fy = (f * 137 + 20) % S;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 34, fy + 22);
      ctx.lineTo(fx + 18, fy + 56);
      ctx.stroke();
    }
  } else if (world.deckPattern === 'glass') {
    // Sleek Sky-Bridge Glass Panels with brushed steel mullions & specular reflections
    const grad = ctx.createLinearGradient(0, 0, S, 0);
    grad.addColorStop(0, world.deckSeam);
    grad.addColorStop(0.5, world.deckBase);
    grad.addColorStop(1, world.deckSeam);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
    for (let d = -S; d < S * 2; d += 150) {
      ctx.fillStyle = 'rgba(255,255,255,0.19)';
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + 44, 0);
      ctx.lineTo(d - 140, S);
      ctx.lineTo(d - 184, S);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(226,232,240,0.65)';
    ctx.lineWidth = 5;
    for (let g = 0; g < S; g += 128) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(S, g);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, S);
      ctx.stroke();
    }
  } else if (world.deckPattern === 'wood') {
    // Weathered Timber Boardwalk Planks with wood grain & iron rivets
    const plankH = S / 8;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      ctx.fillStyle = world.deckBase;
      ctx.fillRect(0, y + 3, S, plankH - 6);
      ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,12,6,0.1)';
      ctx.fillRect(0, y + 3, S, plankH - 6);
      ctx.fillStyle = 'rgba(30,18,8,0.16)';
      for (let g = 0; g < 4; g++) {
        ctx.fillRect(0, y + 10 + g * 12, S, 2);
      }
      ctx.fillStyle = world.deckSeam;
      ctx.fillRect(0, y, S, 4);
      for (const nx of [44, 168, 344, 468]) {
        ctx.beginPath();
        ctx.arc(nx, y + plankH / 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Architectural Poured Concrete Rooftop Tiles with beveled expansion seams & fine aggregate
    const tileRows = 4;
    const tileCols = 4;
    const tileW = S / tileCols;
    const tileH = S / tileRows;
    for (let r = 0; r < tileRows; r++) {
      for (let c = 0; c < tileCols; c++) {
        const tx = c * tileW;
        const ty = r * tileH;
        const hash = (r * 17 + c * 31) % 7;
        ctx.fillStyle =
          hash % 2 === 0 ? 'rgba(255,255,255,0.075)' : 'rgba(15,23,42,0.065)';
        ctx.fillRect(tx + 4, ty + 4, tileW - 8, tileH - 8);
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(tx + 4, ty + 4, tileW - 8, 4);
        ctx.fillRect(tx + 4, ty + 4, 4, tileH - 8);
        ctx.fillStyle = 'rgba(15,23,42,0.18)';
        ctx.fillRect(tx + 4, ty + tileH - 8, tileW - 8, 4);
      }
    }
    ctx.strokeStyle = world.deckSeam;
    ctx.lineWidth = 5;
    for (let g = 0; g < S; g += 128) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(S, g);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, S);
      ctx.stroke();
    }
    for (let i = 0; i < 1400; i++) {
      const x = (i * 179 + 13) % S;
      const y = (i * 293 + 7) % S;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.14)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Crisp AAA Curb / Alternating Rumble Shoulder Stripes along road edges
  ctx.fillStyle = world.deckStripe;
  ctx.fillRect(0, 0, 26, S);
  ctx.fillRect(S - 26, 0, 26, S);
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  for (let ry = 0; ry < S; ry += 64) {
    ctx.fillRect(0, ry, 26, 28);
    ctx.fillRect(S - 26, ry, 26, 28);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(26, 0, 8, S);
  ctx.fillRect(S - 34, 0, 8, S);

  // Subtle shoulder edge AO vignette for grounded 3D curb depth
  const leftAO = ctx.createLinearGradient(34, 0, 68, 0);
  leftAO.addColorStop(0, 'rgba(15,23,42,0.22)');
  leftAO.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = leftAO;
  ctx.fillRect(34, 0, 34, S);
  const rightAO = ctx.createLinearGradient(S - 34, 0, S - 68, 0);
  rightAO.addColorStop(0, 'rgba(15,23,42,0.22)');
  rightAO.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = rightAO;
  ctx.fillRect(S - 68, 0, 34, S);

  // Razor-sharp 5-lane highway dashes (4 evenly spaced lines between edge lines)
  ctx.fillStyle = world.deckLane;
  const innerStart = 34;
  const innerSpan = S - 68;
  for (let div = 1; div <= 4; div++) {
    const laneX = Math.round(innerStart + (innerSpan * div) / 5);
    for (let y = 16; y < S; y += 96) {
      ctx.fillRect(laneX - 4, y, 8, 56);
    }
  }

  return finishColorTex(canvas, anisotropy, true);
}

function createAdventureStoneDeckTexture(
  world: WorldConfig,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = world.deckBase;
  ctx.fillRect(0, 0, 256, 256);

  if (world.deckPattern === 'chess') {
    const sq = 32;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? world.deckBase : world.deckSeam;
        ctx.fillRect(c * sq, r * sq, sq, sq);
      }
    }
  } else if (world.deckPattern === 'wood') {
    const plankH = 32;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      ctx.fillStyle = world.deckBase;
      ctx.fillRect(0, y + 2, 256, plankH - 3);
      ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y + 2, 256, plankH - 3);
      ctx.fillStyle = world.deckSeam;
      ctx.fillRect(0, y, 256, 2);
    }
  } else if (world.deckPattern === 'stone') {
    ctx.fillStyle = world.deckSeam;
    ctx.fillRect(0, 0, 256, 256);
    const rows = 6;
    const rowH = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = r % 2 === 0 ? 3 : 4;
      const cellW = 256 / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * cellW + 2;
        const y = r * rowH + 2;
        ctx.fillStyle = world.deckBase;
        ctx.fillRect(x, y, cellW - 4, rowH - 4);
        const shade = ((r * 13 + c * 29) & 5) - 2;
        ctx.fillStyle =
          shade > 0 ? `rgba(255,255,255,${shade * 0.025})` : `rgba(20,18,14,${Math.abs(shade) * 0.03})`;
        ctx.fillRect(x, y, cellW - 4, rowH - 4);
      }
    }
  } else {
    // Realistic sun-baked weathered poured concrete slabs (Dam Spillway, Urban Canal, Construction)
    ctx.strokeStyle = world.deckSeam;
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    // Subtle sun-bleached weathered concrete patches
    for (let p = 0; p < 18; p++) {
      const px = (p * 67 + 19) % 256;
      const py = (p * 113 + 31) % 256;
      const rad = 18 + (p % 4) * 10;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,250,240,0.09)' : 'rgba(65,58,48,0.07)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine hairline concrete cracks
    ctx.strokeStyle = 'rgba(55,50,42,0.22)';
    ctx.lineWidth = 1;
    for (let c = 0; c < 4; c++) {
      const sx = 24 + c * 62;
      const sy = 14 + (c % 2) * 110;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 18, sy + 24);
      ctx.lineTo(sx + 11, sy + 52);
      ctx.stroke();
    }
  }

  // Fine mineral concrete / grit speckles
  for (let i = 0; i < 850; i++) {
    const x = (i * 73 + 17) % 256;
    const y = (i * 139 + 41) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(35,32,26,0.12)';
    ctx.fillRect(x, y, (i % 2) + 1, (i % 2) + 1);
  }

  // Subtle chamfered concrete slab edge shading
  for (let side = 0; side < 2; side++) {
    const grad = ctx.createLinearGradient(
      side === 0 ? 0 : 256,
      0,
      side === 0 ? 16 : 240,
      0,
    );
    grad.addColorStop(0, 'rgba(50,45,38,0.28)');
    grad.addColorStop(1, 'rgba(50,45,38,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(side === 0 ? 0 : 240, 0, 16, 256);
  }

  // Faint weathered lane expansion joints so 3-lane gameplay stays natural yet crystal clear
  const laneX1 = Math.round(256 * (1 / 3));
  const laneX2 = Math.round(256 * (2 / 3));
  ctx.fillStyle = 'rgba(70,64,54,0.24)';
  for (let y = 10; y < 256; y += 56) {
    ctx.fillRect(laneX1 - 1, y, 2, 26);
    ctx.fillRect(laneX2 - 1, y, 2, 26);
  }

  return finishColorTex(canvas, anisotropy, true);
}

function createRooftopBumpTexture(
  anisotropy: number,
  isAdventureBiome = false,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  if (isAdventureBiome) {
    // Realistic weathered concrete & aggregate surface micro-grain
    for (let i = 0; i < 850; i++) {
      const x = (i * 47 + 9) % 128;
      const y = (i * 83 + 23) % 128;
      const v = 106 + ((i * 17) % 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 450; i++) {
      const x = (i * 53) % 128;
      const y = (i * 97) % 128;
      const v = 112 + (i % 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = '#585858';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = anisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createWoodPlankTexture(world: WorldConfig, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = world.bridgeAccent;
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    ctx.fillStyle = world.bridgeBase;
    ctx.fillRect(2, y + 2, 252, plankH - 4);
    ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(2, y + 2, 252, plankH - 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let g = 0; g < 3; g++) {
      ctx.fillRect(4, y + 6 + g * 8, 248, 1.5);
    }
    ctx.fillStyle = world.bridgeAccent;
    for (const nx of [14, 85, 171, 242]) {
      ctx.beginPath();
      ctx.arc(nx, y + plankH / 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finishColorTex(canvas, anisotropy, true);
}

function createHazardPipeTexture(world: WorldConfig, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = world.obstaclePrimary;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = world.obstacleSecondary;
  const stripeW = 24;
  for (let x = -128; x < 384; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW + 90, 128);
    ctx.lineTo(x + 90, 128);
    ctx.closePath();
    ctx.fill();
  }
  return finishColorTex(canvas, anisotropy, true);
}

function createSpeedRampTexture(world: WorldConfig, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = world.bridgeBase;
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 128, 15);
  }
  // Glowing neon side strips for clear high-speed visual pop
  ctx.fillStyle = '#06b6d4';
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(114, 0, 14, 256);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(4, 0, 4, 256);
  ctx.fillRect(120, 0, 4, 256);

  ctx.fillStyle = '#0a2540';
  ctx.fillRect(18, 0, 92, 256);

  for (let i = 0; i < 4; i++) {
    const cy = 37 + i * 62;
    ctx.strokeStyle = 'rgba(56,189,248,0.45)';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(32, cy + 22);
    ctx.lineTo(64, cy - 11);
    ctx.lineTo(96, cy + 22);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(32, cy + 22);
    ctx.lineTo(64, cy - 11);
    ctx.lineTo(96, cy + 22);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(32, cy + 22);
    ctx.lineTo(64, cy - 11);
    ctx.lineTo(96, cy + 22);
    ctx.stroke();
  }
  return finishColorTex(canvas, anisotropy, true);
}

function createChevronSignTexture(
  dir: 'left' | 'right',
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 9;
  ctx.strokeRect(6, 6, 244, 116);

  const sign = dir === 'right' ? 1 : -1;
  for (const cx of [64, 128, 192]) {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - sign * 18, 31);
    ctx.lineTo(cx + sign * 18, 64);
    ctx.lineTo(cx - sign * 18, 97);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - sign * 18, 31);
    ctx.lineTo(cx + sign * 18, 64);
    ctx.lineTo(cx - sign * 18, 97);
    ctx.stroke();
  }
  return finishColorTex(canvas, anisotropy, false);
}

function createCheckeredBannerTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  const sq = 16;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 16; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111827';
      ctx.fillRect(c * sq, r * sq, sq, sq);
    }
  }
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 5);
  ctx.fillRect(0, 59, 256, 5);
  return finishColorTex(canvas, anisotropy, false);
}

function createStartLineTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  // Crisp white painted road base
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);

  // Top and bottom white-and-black checkered racing borders (exact 1:1 squares)
  const sq = 16;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 32; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(col * sq, row * sq, sq, sq);
      ctx.fillRect(col * sq, 128 - (row + 1) * sq, sq, sq);
    }
  }

  // Dark framing divider lines
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 32, 512, 3);
  ctx.fillRect(0, 93, 512, 3);

  // Bold painted athletic "START" lettering with crisp proportions
  ctx.font = '900 54px Fredoka, Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('S T A R T', 256, 65);

  return finishColorTex(canvas, anisotropy, false);
}

function createMysteryCubeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createLinearGradient(0, 0, 128, 128);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.5, '#f59e0b');
  grad.addColorStop(1, '#ea580c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Glossy cartoon frame
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);

  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 4;
  ctx.strokeRect(13, 13, 102, 102);

  // Corner bolts
  ctx.fillStyle = '#ffffff';
  for (const [bx, by] of [[22, 22], [106, 22], [22, 106], [106, 106]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold "?" icon
  ctx.font = 'bold 78px Fredoka, Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#0f172a';
  ctx.strokeText('?', 64, 68);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', 64, 68);

  return finishColorTex(canvas, anisotropy, false);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createBuildingFacadeTexture(
  wallColor: string,
  trimColor: string,
  windowColor: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 256);

  // Architectural floor spandrel bands + subtle vertical piers
  ctx.fillStyle = trimColor;
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 256, 6);
  }
  ctx.fillStyle = 'rgba(15,23,42,0.12)';
  for (let x = 0; x < 256; x += 64) {
    ctx.fillRect(x, 0, 3, 256);
  }

  // Sunlit reflective glass window curtain grid with varied sky/office panes
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 6; col++) {
      const wx = 8 + col * 41;
      const wy = 9 + row * 32;
      const ww = 33;
      const wh = 19;
      const h = (row * 19 + col * 37) % 11;

      // Recessed dark window frame
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      // Glass tint gradient
      const paneGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      if (h === 0 || h === 5) {
        // Warm sunlit interior reflection
        paneGrad.addColorStop(0, '#fef3c7');
        paneGrad.addColorStop(1, '#fbbf24');
      } else if (h % 3 === 0) {
        // Deep crisp sky-blue tinted glass
        paneGrad.addColorStop(0, '#38bdf8');
        paneGrad.addColorStop(1, '#0c4a6e');
      } else {
        paneGrad.addColorStop(0, windowColor);
        paneGrad.addColorStop(1, '#1e3a5f');
      }
      ctx.fillStyle = paneGrad;
      ctx.fillRect(wx, wy, ww, wh);

      // Crisp diagonal glass sky glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 15, wy);
      ctx.lineTo(wx, wy + 15);
      ctx.closePath();
      ctx.fill();

      // Center vertical mullion
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
    }
  }
  return finishColorTex(canvas, anisotropy, true);
}

function createAcUnitMetalTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  // Brushed industrial aluminum base
  const metalGrad = ctx.createLinearGradient(0, 0, 0, 256);
  metalGrad.addColorStop(0, '#e2e8f0');
  metalGrad.addColorStop(0.5, '#cbd5e1');
  metalGrad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = metalGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal brushed metal streaks
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.06)';
    ctx.fillRect(0, y, 256, 1);
  }

  // Outer panel seam & rivets
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 240);
  ctx.fillStyle = '#334155';
  for (const [rx, ry] of [
    [20, 20],
    [128, 20],
    [236, 20],
    [20, 236],
    [128, 236],
    [236, 236],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Recessed circular industrial fan housing (left side)
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(92, 134, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Fan blades
  ctx.fillStyle = '#475569';
  for (let b = 0; b < 5; b++) {
    ctx.save();
    ctx.translate(92, 134);
    ctx.rotate((b * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(26, 0, 24, 10, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Protective grille rings + crossbars
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (const rad of [22, 42, 58]) {
    ctx.beginPath();
    ctx.arc(92, 134, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(92, 134, 12, 0, Math.PI * 2);
  ctx.fill();

  // Side horizontal louver vents (right side)
  ctx.fillStyle = '#334155';
  ctx.fillRect(174, 72, 58, 122);
  for (let ly = 80; ly < 188; ly += 12) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(178, ly, 50, 5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(178, ly + 5, 50, 3);
  }

  // Crisp top yellow/black hazard decal strip
  ctx.fillStyle = '#facc15';
  ctx.fillRect(28, 30, 200, 18);
  ctx.fillStyle = '#0f172a';
  for (let sx = 20; sx < 240; sx += 24) {
    ctx.beginPath();
    ctx.moveTo(sx, 30);
    ctx.lineTo(sx + 12, 30);
    ctx.lineTo(sx + 2, 48);
    ctx.lineTo(sx - 10, 48);
    ctx.closePath();
    ctx.fill();
  }
  // Re-clip frame cleanly
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 240);

  return finishColorTex(canvas, anisotropy, false);
}

function createCrateWoodTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal wooden slats with warm grain variation
  const slatH = 42;
  for (let r = 0; r < 6; r++) {
    const y = r * slatH;
    ctx.fillStyle = r % 2 === 0 ? '#d97706' : '#c2690a';
    ctx.fillRect(0, y + 2, 256, slatH - 4);
    ctx.fillStyle = 'rgba(120,53,15,0.28)';
    for (let g = 0; g < 3; g++) {
      ctx.fillRect(0, y + 10 + g * 10, 256, 2);
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, y, 256, 3);
  }

  // Diagonal shipping cross-brace
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(240, 240);
  ctx.stroke();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(240, 240);
  ctx.stroke();

  // Outer frame border & corner iron nails
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, 230, 230);
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 16;
  ctx.strokeRect(13, 13, 230, 230);

  ctx.fillStyle = '#334155';
  for (const [nx, ny] of [
    [16, 16],
    [240, 16],
    [16, 240],
    [240, 240],
    [128, 16],
    [128, 240],
    [16, 128],
    [240, 128],
  ]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishColorTex(canvas, anisotropy, false);
}

function createBarrierStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0f172a';
  const stripeW = 32;
  for (let x = -128; x < 384; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW + 76, 128);
    ctx.lineTo(x + 76, 128);
    ctx.closePath();
    ctx.fill();
  }
  // Crisp reflective top & bottom lip highlights
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, 0, 256, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 118, 256, 10);
  return finishColorTex(canvas, anisotropy, true);
}

function createCoinFaceTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(48, 42, 8, 64, 64, 64);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.32, '#facc15');
  grad.addColorStop(0.75, '#f59e0b');
  grad.addColorStop(1, '#b45309');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Embossed inner coin ring
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Embossed central star emblem
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 30 : 14;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = 64 + Math.cos(ang) * r;
    const py = 64 + Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return finishColorTex(canvas, anisotropy, false);
}

function createAdventureRockTexture(
  stoneBase: string,
  stoneDark: string,
  _mossOrAccent: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 256);
  // Warm weathered concrete retaining wall base
  ctx.fillStyle = stoneBase;
  ctx.fillRect(0, 0, 128, 256);

  // Horizontal poured-concrete formwork lift seams & panel joints
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, y, 128, 30);
    ctx.fillStyle = 'rgba(45,40,34,0.22)';
    ctx.fillRect(0, y + 30, 128, 2);
  }
  // Vertical panel seams & formwork tie-holes
  ctx.fillStyle = 'rgba(45,40,34,0.16)';
  ctx.fillRect(63, 0, 2, 256);
  for (let y = 16; y < 256; y += 32) {
    for (const tx of [20, 44, 84, 108]) {
      ctx.beginPath();
      ctx.arc(tx, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fine mineral grain & weathering streaks
  for (let i = 0; i < 420; i++) {
    const x = (i * 41) % 128;
    const y = (i * 89) % 256;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(30,26,22,0.1)';
    ctx.fillRect(x, y, 2, 3);
  }

  // Realistic dark damp waterline stain band near the bottom of concrete walls & blocks!
  const waterStain = ctx.createLinearGradient(0, 162, 0, 256);
  waterStain.addColorStop(0, 'rgba(35,34,26,0)');
  waterStain.addColorStop(0.28, 'rgba(44,44,32,0.34)');
  waterStain.addColorStop(1, 'rgba(28,32,22,0.62)');
  ctx.fillStyle = waterStain;
  ctx.fillRect(0, 162, 128, 94);
  void stoneDark;

  return finishColorTex(canvas, anisotropy, true);
}

function createSunbeamTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(64, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.58, 'rgba(255, 255, 255, 0.28)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  // Soft lateral vignette so beams have feathered volumetric edges
  const sideGrad = ctx.createLinearGradient(0, 0, 64, 0);
  sideGrad.addColorStop(0, 'rgba(0,0,0,1)');
  sideGrad.addColorStop(0.32, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(0.68, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, 64, 256);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(
  maxAnisotropy: number,
  world: WorldConfig = getWorldConfig(1),
  isAdventureBiome = false,
): ProceduralTextureSet {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  const rooftopDeck = isAdventureBiome
    ? createAdventureStoneDeckTexture(world, aniso)
    : createDeckTexture(world, aniso);
  const rooftopBump = createRooftopBumpTexture(aniso, isAdventureBiome);
  const woodPlank = createWoodPlankTexture(world, aniso);
  const hazardPipe = createHazardPipeTexture(world, aniso);
  const speedRamp = createSpeedRampTexture(world, aniso);
  const chevronLeft = createChevronSignTexture('left', aniso);
  const chevronRight = createChevronSignTexture('right', aniso);
  const checkeredBanner = createCheckeredBannerTexture(aniso);
  const startLineBanner = createStartLineTexture(aniso);
  const mysteryCube = createMysteryCubeTexture(aniso);
  const contactShadow = createContactShadowTexture();
  const sunbeam = createSunbeamTexture();
  const acUnitMetal = createAcUnitMetalTexture(aniso);
  const crateWood = createCrateWoodTexture(aniso);
  const barrierStripe = createBarrierStripeTexture(aniso);
  const coinFace = createCoinFaceTexture(aniso);

  const buildingFacades = world.facadePalettes.map(([wall, trim, win]) =>
    isAdventureBiome
      ? createAdventureRockTexture(wall, trim, win, aniso)
      : createBuildingFacadeTexture(wall, trim, win, aniso),
  );

  const all = [
    rooftopDeck,
    rooftopBump,
    woodPlank,
    hazardPipe,
    speedRamp,
    chevronLeft,
    chevronRight,
    checkeredBanner,
    startLineBanner,
    mysteryCube,
    contactShadow,
    sunbeam,
    acUnitMetal,
    crateWood,
    barrierStripe,
    coinFace,
    ...buildingFacades,
  ];

  return {
    rooftopDeck,
    rooftopBump,
    woodPlank,
    hazardPipe,
    speedRamp,
    chevronLeft,
    chevronRight,
    checkeredBanner,
    startLineBanner,
    mysteryCube,
    contactShadow,
    sunbeam,
    acUnitMetal,
    crateWood,
    barrierStripe,
    coinFace,
    buildingFacades,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
