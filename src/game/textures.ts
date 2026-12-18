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
  } else if (world.deckPattern === 'rainbow') {
    const colors = ['#f43f5e', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
    const bandW = 256 / colors.length;
    colors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(i * bandW, 0, bandW + 1, 256);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let y = 0; y < 256; y += 64) ctx.fillRect(0, y, 256, 4);
  } else if (world.deckPattern === 'candy') {
    ctx.fillStyle = world.deckSeam;
    for (let y = -128; y < 384; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + 64);
      ctx.lineTo(256, y + 84);
      ctx.lineTo(0, y + 20);
      ctx.closePath();
      ctx.fill();
    }
  } else if (world.deckPattern === 'neon' || world.deckPattern === 'pixel') {
    ctx.strokeStyle = world.deckSeam;
    ctx.lineWidth = 3;
    for (let g = 0; g < 256; g += 32) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(256, g);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 256);
      ctx.stroke();
    }
  } else if (world.deckPattern === 'lava') {
    ctx.strokeStyle = world.deckStripe;
    ctx.lineWidth = 4;
    for (let y = 24; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(90, y + 14);
      ctx.lineTo(170, y - 10);
      ctx.lineTo(240, y + 8);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = world.deckSeam;
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let i = 0; i < 320; i++) {
      const x = (i * 89) % 256;
      const y = (i * 151) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Side safety stripes
  ctx.fillStyle = world.deckStripe;
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(242, 0, 14, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 0, 4, 256);
  ctx.fillRect(238, 0, 4, 256);

  // Crisp 5-lane dashed dividers (4 evenly spaced dashed lines inside the safety stripes)
  ctx.fillStyle = world.deckLane;
  const innerStart = 18;
  const innerSpan = 220;
  for (let div = 1; div <= 4; div++) {
    const laneX = Math.round(innerStart + (innerSpan * div) / 5);
    for (let y = 8; y < 256; y += 48) {
      ctx.fillRect(laneX - 2, y, 4, 30);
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
    ctx.fillStyle = y % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 128, 15);
  }
  ctx.fillStyle = '#0c243c';
  ctx.fillRect(18, 0, 92, 256);

  for (let i = 0; i < 4; i++) {
    const cy = 37 + i * 62;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(32, cy + 22);
    ctx.lineTo(64, cy - 11);
    ctx.lineTo(96, cy + 22);
    ctx.stroke();

    ctx.strokeStyle = '#e0f2fe';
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
  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = trimColor;
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 128, 4);
  }
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 9 + col * 29;
      const wy = 9 + row * 32;
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx - 1, wy - 1, 21, 20);
      ctx.fillStyle = windowColor;
      ctx.fillRect(wx, wy, 19, 18);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 10, wy);
      ctx.lineTo(wx, wy + 11);
      ctx.closePath();
      ctx.fill();
    }
  }
  return finishColorTex(canvas, anisotropy, true);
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
    buildingFacades,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
