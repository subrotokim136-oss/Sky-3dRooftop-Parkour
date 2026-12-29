import * as THREE from 'three';
import type { ParkourCourseData } from './courseGenerator';
import type { ParkourLocationConfig } from './locationsData';
import type { ActionParkourState } from './physics';

export interface BuiltActionParkourWorld {
  group: THREE.Group;
  skyDome: THREE.Mesh;
  update: (state: ActionParkourState, elapsed: number, dt: number, cameraPos: THREE.Vector3) => void;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function buildTopTexture(loc: ParkourLocationConfig): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = loc.platformTop;
  ctx.fillRect(0, 0, 256, 256);

  // Lush organic mottled turf / stone grain without harsh diagonal tiling stripes
  const base = new THREE.Color(loc.platformTop);
  const dark = base.clone().multiplyScalar(0.84);
  const bright = base.clone().lerp(new THREE.Color(0xffffff), 0.22);

  for (let i = 0; i < 240; i++) {
    const x = (i * 73 + (i % 5) * 19) % 256;
    const y = (i * 139 + (i % 7) * 11) % 256;
    const r = 6 + (i % 14);
    ctx.fillStyle = i % 2 === 0 ? `#${bright.getHexString()}` : `#${dark.getHexString()}`;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = `#${bright.getHexString()}`;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWoodPlankTexture(loc: ParkourLocationConfig): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = loc.bridgeWood;
  ctx.fillRect(0, 0, 256, 256);

  const plankH = 42;
  for (let y = 0; y < 256; y += plankH) {
    // Rich wood plank tone variation + warm fiber streaks
    ctx.fillStyle = y % (plankH * 2) === 0 ? 'rgba(0,0,0,0.12)' : 'rgba(255,235,200,0.08)';
    ctx.fillRect(0, y, 256, plankH - 4);
    for (let g = 0; g < 8; g++) {
      ctx.fillStyle = g % 2 === 0 ? 'rgba(0,0,0,0.1)' : 'rgba(255,220,170,0.06)';
      ctx.fillRect(0, y + 4 + g * 4, 256, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, y + plankH - 4, 256, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, y, 256, 2);
    // Iron bolts
    for (const bx of [18, 238]) {
      ctx.fillStyle = 'rgba(18,16,14,0.88)';
      ctx.beginPath();
      ctx.arc(bx, y + plankH * 0.48, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.arc(bx - 1.2, y + plankH * 0.48 - 1.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildWallRunTexture(loc: ParkourLocationConfig): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = loc.wallColor;
  ctx.fillRect(0, 0, 512, 256);

  // Masonry stone blocks
  ctx.strokeStyle = 'rgba(0,0,0,0.32)';
  ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    const off = row % 2 === 0 ? 0 : 64;
    for (let x = -64; x < 576; x += 128) {
      ctx.strokeRect(x + off, y, 128, 64);
    }
  }

  // Bold glowing wall-run chevron speed stripes so walls read IMMEDIATELY as runnable!
  const midY = 128;
  ctx.fillStyle = loc.wallAccent;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, midY - 36, 512, 72);
  ctx.globalAlpha = 0.92;
  ctx.strokeStyle = loc.wallAccent;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let x = 32; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, midY - 28);
    ctx.lineTo(x + 36, midY);
    ctx.lineTo(x, midY + 28);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates iconic grinning crescent moon (Location #1 Haunted Moon Castle),
 * jack-o'-lantern moon (Location #28), blood moon (Location #24), or solar eclipse (Location #19).
 */
type SkyHeroKind =
  | 'grinning'
  | 'pumpkin'
  | 'blood'
  | 'eclipse'
  | 'sun'
  | 'cyber_moon'
  | 'crater_moon'
  | 'arabian_crescent'
  | 'swamp_crescent'
  | 'fairy_crescent'
  | 'dragon_moon'
  | 'amethyst_orb'
  | 'atlantis_pearl'
  | 'prism_halo';

function buildMoonSpriteTexture(kind: SkyHeroKind, sunTint = '#ffae2b'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  if (kind === 'grinning') {
    const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 240);
    grad.addColorStop(0, 'rgba(255, 224, 110, 0.52)');
    grad.addColorStop(0.55, 'rgba(186, 120, 255, 0.22)');
    grad.addColorStop(1, 'rgba(186, 120, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.save();
    ctx.fillStyle = '#ffe27a';
    ctx.shadowColor = '#ffae2b';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(cx, cy, 148, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(cx + 68, cy - 28, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#2d0f4a';
    ctx.beginPath();
    ctx.moveTo(cx - 88, cy - 42);
    ctx.lineTo(cx - 46, cy - 72);
    ctx.lineTo(cx - 26, cy - 28);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff8a1f';
    ctx.beginPath();
    ctx.arc(cx - 56, cy - 44, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2b0d47';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - 18, cy + 16, 86, 0.65, 2.45);
    ctx.stroke();

    ctx.fillStyle = '#ff9d1c';
    for (let a = 0.85; a <= 2.25; a += 0.34) {
      const tx = cx - 18 + Math.cos(a) * 86;
      const ty = cy + 16 + Math.sin(a) * 86;
      ctx.beginPath();
      ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'pumpkin') {
    const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 240);
    grad.addColorStop(0, 'rgba(255, 138, 20, 0.65)');
    grad.addColorStop(1, 'rgba(255, 100, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#ff8a1c';
    ctx.beginPath();
    ctx.arc(cx, cy, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe966';
    ctx.beginPath();
    ctx.moveTo(cx - 75, cy - 18); ctx.lineTo(cx - 42, cy - 72); ctx.lineTo(cx - 12, cy - 18); ctx.closePath();
    ctx.moveTo(cx + 12, cy - 18); ctx.lineTo(cx + 42, cy - 72); ctx.lineTo(cx + 75, cy - 18); ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 88, cy + 32);
    ctx.lineTo(cx - 48, cy + 76);
    ctx.lineTo(cx - 18, cy + 48);
    ctx.lineTo(cx, cy + 78);
    ctx.lineTo(cx + 22, cy + 48);
    ctx.lineTo(cx + 52, cy + 76);
    ctx.lineTo(cx + 88, cy + 32);
    ctx.lineTo(cx + 52, cy + 48);
    ctx.lineTo(cx, cy + 36);
    ctx.lineTo(cx - 52, cy + 48);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'blood') {
    const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 244);
    grad.addColorStop(0, 'rgba(255, 56, 66, 0.78)');
    grad.addColorStop(1, 'rgba(180, 12, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#e0242e';
    ctx.beginPath();
    ctx.arc(cx, cy, 148, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(110, 8, 16, 0.38)';
    ctx.beginPath();
    ctx.arc(cx - 42, cy - 28, 34, 0, Math.PI * 2);
    ctx.arc(cx + 48, cy + 32, 42, 0, Math.PI * 2);
    ctx.arc(cx + 28, cy - 64, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'eclipse') {
    const grad = ctx.createRadialGradient(cx, cy, 105, cx, cy, 248);
    grad.addColorStop(0, 'rgba(255, 168, 56, 0.95)');
    grad.addColorStop(0.55, 'rgba(66, 178, 255, 0.5)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#070a14';
    ctx.beginPath();
    ctx.arc(cx, cy, 124, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'cyber_moon') {
    const grad = ctx.createRadialGradient(cx, cy, 85, cx, cy, 244);
    grad.addColorStop(0, 'rgba(0, 242, 255, 0.72)');
    grad.addColorStop(0.5, 'rgba(255, 42, 212, 0.32)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createLinearGradient(0, cy - 140, 0, cy + 140);
    g.addColorStop(0, '#9bfaff');
    g.addColorStop(0.55, '#00e5ff');
    g.addColorStop(1, '#ff2ad4');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 145, cy - 145, 290, 290);
    // Synthwave horizontal scan bands
    ctx.fillStyle = 'rgba(10, 8, 36, 0.78)';
    for (let y = cy + 20; y < cy + 145; y += 22) {
      ctx.fillRect(cx - 150, y, 300, (y - cy) * 0.09);
    }
    ctx.restore();
  } else if (kind === 'dragon_moon') {
    const grad = ctx.createRadialGradient(cx, cy, 70, cx, cy, 244);
    grad.addColorStop(0, 'rgba(255, 90, 24, 0.85)');
    grad.addColorStop(0.55, 'rgba(210, 30, 12, 0.32)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#ff6a14';
    ctx.beginPath();
    ctx.arc(cx, cy, 138, 0, Math.PI * 2);
    ctx.fill();
    // Slit dragon pupil ember glow!
    ctx.fillStyle = '#fff08a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 28, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#260705';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 12, 74, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'arabian_crescent' || kind === 'swamp_crescent' || kind === 'fairy_crescent') {
    const coreCol = kind === 'arabian_crescent' ? '#ffe066' : kind === 'swamp_crescent' ? '#a6ff4d' : '#ffef99';
    const glowCol = kind === 'arabian_crescent' ? 'rgba(255,204,51,0.58)' : kind === 'swamp_crescent' ? 'rgba(122,255,48,0.58)' : 'rgba(100,255,218,0.52)';
    const grad = ctx.createRadialGradient(cx, cy, 75, cx, cy, 240);
    grad.addColorStop(0, glowCol);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.save();
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.arc(cx, cy, 144, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(cx + 62, cy - 26, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (kind === 'arabian_crescent') {
      // Glowing 5-point star cradled in the crescent
      ctx.fillStyle = '#fff8c2';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 34 : 14;
        const px = cx + 62 + Math.cos(ang) * r;
        const py = cy - 16 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'amethyst_orb' || kind === 'atlantis_pearl' || kind === 'prism_halo') {
    const inner = kind === 'amethyst_orb' ? '#f5b8ff' : kind === 'atlantis_pearl' ? '#c2fbff' : '#ffffff';
    const mid = kind === 'amethyst_orb' ? 'rgba(186,85,255,0.68)' : kind === 'atlantis_pearl' ? 'rgba(56,242,255,0.62)' : 'rgba(255,102,224,0.6)';
    const outer = kind === 'prism_halo' ? 'rgba(64,255,220,0.28)' : 'rgba(80,20,160,0)';
    const grad = ctx.createRadialGradient(cx, cy, 35, cx, cy, 244);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.45, mid);
    grad.addColorStop(0.75, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = inner;
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(cx, cy, 134, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (kind === 'crater_moon') {
    const grad = ctx.createRadialGradient(cx, cy, 85, cx, cy, 242);
    grad.addColorStop(0, 'rgba(220, 238, 255, 0.58)');
    grad.addColorStop(0.55, 'rgba(148, 190, 230, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#e8f1fa';
    ctx.beginPath();
    ctx.arc(cx, cy, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(140, 162, 190, 0.34)';
    ctx.beginPath();
    ctx.arc(cx - 46, cy - 34, 28, 0, Math.PI * 2);
    ctx.arc(cx + 38, cy + 28, 36, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy - 58, 18, 0, Math.PI * 2);
    ctx.arc(cx - 28, cy + 56, 20, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Radiant Daytime / Sunset Sun Disc with warm layered halo
    const grad = ctx.createRadialGradient(cx, cy, 32, cx, cy, 248);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.32, '#fff5b8');
    grad.addColorStop(0.56, sunTint);
    grad.addColorStop(0.84, 'rgba(255, 190, 64, 0.24)');
    grad.addColorStop(1, 'rgba(255, 160, 40, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSunRaysTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.translate(256, 256);
  const rays = 14;
  for (let i = 0; i < rays; i++) {
    ctx.save();
    ctx.rotate((i / rays) * Math.PI * 2);
    const g = ctx.createLinearGradient(0, 0, 0, -250);
    g.addColorStop(0, 'rgba(255, 250, 210, 0.42)');
    g.addColorStop(1, 'rgba(255, 220, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(38, -250);
    ctx.lineTo(-38, -250);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildPaleDayCrescentTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = 'rgba(240, 248, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(164, 102, 74, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSoftCloudTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  const puffs: Array<[number, number, number, number]> = [
    [130, 152, 82, 0.62],
    [210, 120, 96, 0.82],
    [298, 114, 102, 0.88],
    [376, 148, 78, 0.62],
    [256, 168, 120, 0.72],
  ];
  for (const [px, py, pr, a] of puffs) {
    const g = ctx.createRadialGradient(px, py - pr * 0.14, pr * 0.12, px, py, pr);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.62, `rgba(245,248,255,${a * 0.62})`);
    g.addColorStop(1, 'rgba(245,248,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAuroraCurtainTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  ctx.clearRect(0, 0, 512, 192);
  for (let x = 0; x < 512; x += 4) {
    const u = x / 512;
    const edgeFade = Math.sin(u * Math.PI);
    const wave = 0.5 + 0.5 * Math.sin(u * 14.0) * Math.cos(u * 5.0);
    const g = ctx.createLinearGradient(0, 192, 0, 0);
    g.addColorStop(0, 'rgba(56, 255, 200, 0)');
    g.addColorStop(0.32, `rgba(56, 255, 200, ${0.42 * edgeFade * (0.55 + 0.45 * wave)})`);
    g.addColorStop(0.68, `rgba(110, 210, 255, ${0.26 * edgeFade * (0.55 + 0.45 * wave)})`);
    g.addColorStop(1, 'rgba(180, 120, 255, 0)');
    ctx.fillStyle = g;
    const topShift = Math.sin(u * 9.0) * 18;
    ctx.fillRect(x, 12 + topShift, 4, 168);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildActionParkourWorld(course: ParkourCourseData): BuiltActionParkourWorld {
  const loc = course.location;
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // === 1. GLSL Atmospheric Gradient Sky Dome + Stars (60 FPS!) ===
  const skyUniforms = {
    uTopColor: { value: new THREE.Color(loc.skyTop) },
    uMidColor: { value: new THREE.Color(loc.skyMid) },
    uHorizonColor: { value: new THREE.Color(loc.skyHorizon) },
    uIsNight: { value: loc.isNight ? 1.0 : 0.0 },
    uTime: { value: 0 },
  };
  const skyGeo = trackGeo(new THREE.SphereGeometry(380, 28, 20));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform float uIsNight;
        uniform float uTime;
        varying vec3 vWorldDir;
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        void main() {
          float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
          float skyH = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, skyH));
          col = mix(col, uTopColor, smoothstep(0.28, 0.85, skyH));
          if (uIsNight > 0.5 && vWorldDir.y > 0.04) {
            vec2 starGrid = vWorldDir.xz / max(0.24, vWorldDir.y + 0.35) * 32.0;
            vec2 cell = floor(starGrid);
            vec2 f = fract(starGrid) - 0.5;
            float rnd = hash(cell);
            if (rnd > 0.968) {
              vec2 off = vec2(hash(cell + 13.7), hash(cell + 29.3)) - 0.5;
              float d = length(f - off * 0.45);
              float core = smoothstep(0.11, 0.015, d);
              float tw = 0.55 + 0.45 * sin(uTime * 2.4 + rnd * 90.0);
              col += vec3(0.95, 0.93, 1.0) * core * tw * smoothstep(0.04, 0.24, vWorldDir.y);
            }
          }
          // Subtle horizon mist glow below equator
          if (vWorldDir.y < 0.0) {
            col = mix(uHorizonColor, uTopColor * 0.45, smoothstep(0.0, -0.45, vWorldDir.y));
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  group.add(skyDome);

  // === 2. Giant Iconic Sky Landmark anchored far ahead along -Z ===
  const landmarkGroup = new THREE.Group();
  landmarkGroup.position.set(0, course.goalY + 26, course.goalZ - 95);
  group.add(landmarkGroup);

  // Moon / Sun / Eclipse / Planet hero sky disc for EVERY SINGLE ONE of the 30 stages!
  let sunRaySprite: THREE.Sprite | null = null;
  let rotatingGears: Array<{ mesh: THREE.Object3D; speed: number }> = [];
  let prismHaloMesh: THREE.Object3D | null = null;
  let auroraMesh: THREE.Mesh | null = null;

  const moonKind: SkyHeroKind | null =
    loc.landmark === 'grinning_moon_castle'
      ? 'grinning'
      : loc.landmark === 'jack_o_lantern_moon'
        ? 'pumpkin'
        : loc.landmark === 'blood_moon'
          ? 'blood'
          : loc.landmark === 'solar_eclipse'
            ? 'eclipse'
            : loc.landmark === 'cyber_skyline'
              ? 'cyber_moon'
              : loc.landmark === 'pirate_fleet' || loc.landmark === 'ghost_moon'
                ? 'crater_moon'
                : loc.landmark === 'arabian_palace'
                  ? 'arabian_crescent'
                  : loc.landmark === 'swamp_moon'
                    ? 'swamp_crescent'
                    : loc.landmark === 'fairy_shrooms'
                      ? 'fairy_crescent'
                      : loc.landmark === 'dragon_fortress'
                        ? 'dragon_moon'
                        : loc.landmark === 'crystal_cavern'
                          ? 'amethyst_orb'
                          : loc.landmark === 'atlantis_dome'
                            ? 'atlantis_pearl'
                            : loc.landmark === 'prism_nebula'
                              ? 'prism_halo'
                              : !loc.isNight
                                ? 'sun'
                                : null;

  if (moonKind) {
    const isDaySun = moonKind === 'sun';
    const sunTint =
      loc.landmark === 'volcano'
        ? 'rgba(255, 110, 32, 0.88)'
        : loc.landmark === 'sakura_pagoda' || loc.landmark === 'candy_towers'
          ? 'rgba(255, 185, 210, 0.85)'
          : loc.landmark === 'aurora_peaks' || loc.landmark === 'fjord_mountains'
            ? 'rgba(190, 240, 255, 0.88)'
            : 'rgba(255, 210, 75, 0.88)';
    if (isDaySun) {
      const rayTex = trackTex(buildSunRaysTexture());
      const rayMat = trackMat(
        new THREE.SpriteMaterial({
          map: rayTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          fog: false,
          depthWrite: false,
        }),
      );
      sunRaySprite = new THREE.Sprite(rayMat);
      sunRaySprite.scale.set(170, 170, 1);
      sunRaySprite.position.set(48, 52, -16);
      landmarkGroup.add(sunRaySprite);

      // Subtle daytime pale crescent moon on the opposite upper sky side for signature depth!
      const dayMoonTex = trackTex(buildPaleDayCrescentTexture());
      const dayMoon = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: dayMoonTex, transparent: true, opacity: 0.62, fog: false, depthWrite: false })),
      );
      dayMoon.scale.set(34, 34, 1);
      dayMoon.position.set(-62, 52, -16);
      landmarkGroup.add(dayMoon);
    }

    const tex = trackTex(buildMoonSpriteTexture(moonKind, sunTint));
    const sm = trackMat(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        fog: false,
        depthWrite: false,
        blending: isDaySun ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    );
    const heroSprite = new THREE.Sprite(sm);
    const sSize =
      moonKind === 'grinning' || moonKind === 'blood' || moonKind === 'pumpkin'
        ? 94
        : isDaySun
          ? 88
          : 82;
    heroSprite.scale.set(sSize, sSize, 1);
    const heroX =
      loc.landmark === 'grinning_moon_castle'
        ? -40
        : isDaySun
          ? 48
          : loc.landmark === 'blood_moon'
            ? 0
            : loc.landmark === 'arabian_palace'
              ? -44
              : -38;
    const heroY =
      loc.landmark === 'grinning_moon_castle'
        ? 38
        : isDaySun
          ? 52
          : loc.landmark === 'blood_moon'
            ? 28
            : 44;
    heroSprite.position.set(heroX, heroY, -14);
    landmarkGroup.add(heroSprite);
  }

  // Towering bespoke 3D silhouette landmark for EVERY SINGLE ONE of the 30 Parkour biomes!
  const addCastleSilhouette = (baseColor: number, winColor: number, yOff = -28) => {
    const castleMat = trackMat(new THREE.MeshBasicMaterial({ color: baseColor, fog: true }));
    const winMat = trackMat(new THREE.MeshBasicMaterial({ color: winColor, fog: false }));
    const specs: Array<[number, number, number, number, number]> = [
      [0, 0, 26, 48, 22],
      [-22, -6, 16, 42, 16],
      [22, -4, 16, 52, 16],
      [-38, -10, 12, 30, 12],
      [38, -10, 12, 34, 12],
    ];
    for (const [tx, ty, tw, th, td] of specs) {
      const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, th, td)), castleMat);
      tower.position.set(tx, yOff + ty + th * 0.5, 0);
      landmarkGroup.add(tower);
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(tw * 0.65, tw * 1.15, 6)), castleMat);
      spire.position.set(tx, yOff + ty + th + tw * 0.56, 0);
      landmarkGroup.add(spire);
      for (let r = 0; r < 3; r++) {
        const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw * 0.22, 4.6, 0.8)), winMat);
        win.position.set(tx + (r === 1 ? 0 : (r === 0 ? -1 : 1) * tw * 0.22), yOff + ty + th * (0.34 + (r % 2) * 0.28), td * 0.5 + 0.3);
        landmarkGroup.add(win);
      }
    }
  };

  const addToriiGate = (x: number, y: number, z: number, scale: number, colHex: number) => {
    const tMat = trackMat(new THREE.MeshBasicMaterial({ color: colHex, fog: false }));
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    for (const sx of [-10, 10]) {
      const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 28, 2.6)), tMat);
      p.position.set(sx, 14, 0);
      g.add(p);
    }
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(32, 3.0, 3.4)), tMat);
    top.position.set(0, 27, 0);
    g.add(top);
    const mid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 2.2, 2.6)), tMat);
    mid.position.set(0, 21.5, 0);
    g.add(mid);
    landmarkGroup.add(g);
  };

  const addToothedGear = (x: number, y: number, z: number, radius: number, teeth: number, colHex: number, speed: number) => {
    const gMat = trackMat(new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.42, metalness: 0.72 }));
    const gg = new THREE.Group();
    gg.position.set(x, y, z);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(radius, radius * 0.16, 8, 24)), gMat);
    gg.add(rim);
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 2.6, 12)), gMat);
    hub.rotation.x = Math.PI / 2;
    gg.add(hub);
    for (let i = 0; i < teeth; i++) {
      const ang = (i / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(radius * 0.22, radius * 0.34, 2.2)), gMat);
      tooth.position.set(Math.cos(ang) * radius * 1.12, Math.sin(ang) * radius * 1.12, 0);
      tooth.rotation.z = ang - Math.PI / 2;
      gg.add(tooth);
    }
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(radius * 1.9, radius * 0.14, 1.4)), gMat);
      spoke.rotation.z = (s * Math.PI) / 4;
      gg.add(spoke);
    }
    landmarkGroup.add(gg);
    rotatingGears.push({ mesh: gg, speed });
  };

  if (loc.landmark === 'grinning_moon_castle') {
    addCastleSilhouette(0x1e0e33, 0xff8a1c, -30);
  } else if (loc.landmark === 'dragon_fortress') {
    addCastleSilhouette(0x1a0b0d, 0xff5a14, -30);
    // Horned dragon spire wings
    const hornMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x291114, fog: true }));
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8, 54, 5)), hornMat);
      horn.position.set(side * 34, 18, -4);
      horn.rotation.z = side * -0.45;
      landmarkGroup.add(horn);
    }
  } else if (loc.landmark === 'ghost_moon' || loc.landmark === 'jack_o_lantern_moon') {
    addCastleSilhouette(loc.landmark === 'jack_o_lantern_moon' ? 0x2b122e : 0x242d38, 0xff9d24, -30);
    // Twisted dead autumn trees flanking the village
    const treeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1a0d1c, fog: true }));
    for (const side of [-1, 1]) {
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 3.6, 40, 6)), treeMat);
      trunk.position.set(side * 48, -10, 4);
      trunk.rotation.z = side * 0.18;
      landmarkGroup.add(trunk);
      const b1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 2.2, 2.2)), treeMat);
      b1.position.set(side * 40, 4, 4);
      b1.rotation.z = side * -0.55;
      landmarkGroup.add(b1);
    }
  } else if (loc.landmark === 'celestial_citadel') {
    addCastleSilhouette(0xfbf7eb, 0xffd838, -26);
    // Soaring golden halo arch behind the heavenly citadel
    const halo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(46, 2.2, 10, 36)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffe866, fog: false, transparent: true, opacity: 0.72 })),
    );
    halo.position.set(0, 12, -8);
    landmarkGroup.add(halo);
  } else if (loc.landmark === 'volcano' || loc.landmark === 'tropical_volcano') {
    const vCol = loc.landmark === 'tropical_volcano' ? 0x2e5e3b : 0x2b1514;
    const vMat = trackMat(new THREE.MeshBasicMaterial({ color: vCol, fog: true }));
    const vCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(72, 74, 12)), vMat);
    vCone.position.set(0, -10, 0);
    landmarkGroup.add(vCone);
    const lavaGlow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(15, 16)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xff6a14, fog: false, side: THREE.DoubleSide })),
    );
    lavaGlow.rotation.x = -Math.PI / 2;
    lavaGlow.position.set(0, 27.5, 0);
    landmarkGroup.add(lavaGlow);
    // Glowing lava streak & rising ash/smoke puffs
    const smokeMat = trackMat(new THREE.MeshBasicMaterial({ color: loc.landmark === 'tropical_volcano' ? 0xe6f0f2 : 0x4d2822, transparent: true, opacity: 0.55, fog: true }));
    for (let si = 0; si < 4; si++) {
      const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(11 + si * 4, 10, 8)), smokeMat);
      puff.position.set(si * 8 - 4, 34 + si * 10, -4);
      landmarkGroup.add(puff);
    }
    if (loc.landmark === 'tropical_volcano') {
      const pMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x26733b, fog: true }));
      for (const side of [-1, 1]) {
        const isle = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(28, 22, 7)), pMat);
        isle.position.set(side * 52, -20, 6);
        landmarkGroup.add(isle);
      }
    }
  } else if (loc.landmark === 'aurora_peaks' || loc.landmark === 'fjord_mountains') {
    const peakMat = trackMat(new THREE.MeshBasicMaterial({ color: loc.landmark === 'aurora_peaks' ? 0x62a8d9 : 0x4a6375, fog: true }));
    const snowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf0f9ff, fog: false }));
    const peaks: Array<[number, number, number]> = [
      [-46, 56, 26], [-18, 72, 28], [16, 66, 26], [48, 54, 24],
    ];
    for (const [px, ph, pr] of peaks) {
      const m = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(pr, ph, 6)), peakMat);
      m.position.set(px, -28 + ph * 0.5, 0);
      landmarkGroup.add(m);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(pr * 0.44, ph * 0.36, 6)), snowMat);
      cap.position.set(px, -28 + ph * 0.82, 0);
      landmarkGroup.add(cap);
    }
    if (loc.landmark === 'aurora_peaks') {
      const aTex = trackTex(buildAuroraCurtainTexture());
      auroraMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(210, 42, 16, 1)),
        trackMat(new THREE.MeshBasicMaterial({ map: aTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })),
      );
      auroraMesh.position.set(-8, 48, -10);
      auroraMesh.rotation.z = -0.06;
      landmarkGroup.add(auroraMesh);
    }
  } else if (loc.landmark === 'pyramid_sunset' || loc.landmark === 'jungle_pyramid') {
    const pCol = loc.landmark === 'pyramid_sunset' ? 0xc98c42 : 0x3b633c;
    const pMat = trackMat(new THREE.MeshBasicMaterial({ color: pCol, fog: true }));
    const goldMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd84d, fog: false }));
    const specs: Array<[number, number, number, number]> = [
      [0, 58, 54, 0], [-42, 40, 38, -8], [44, 36, 34, -6],
    ];
    for (const [px, ph, pr, pz] of specs) {
      const pMain = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(pr, ph, 4)), pMat);
      pMain.rotation.y = Math.PI / 4;
      pMain.position.set(px, -28 + ph * 0.5, pz);
      landmarkGroup.add(pMain);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(pr * 0.22, ph * 0.22, 4)), goldMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(px, -28 + ph * 0.9, pz);
      landmarkGroup.add(cap);
    }
    if (loc.landmark === 'jungle_pyramid') {
      const wfMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x42e8ff, transparent: true, opacity: 0.72, fog: false }));
      for (const sx of [-12, 12]) {
        const wf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5, 36, 1.5)), wfMat);
        wf.position.set(sx, -10, 26);
        landmarkGroup.add(wf);
      }
    }
  } else if (loc.landmark === 'sun_temple' || loc.landmark === 'colosseum_clouds') {
    const mMat = trackMat(new THREE.MeshBasicMaterial({ color: loc.landmark === 'sun_temple' ? 0xf5f2e8 : 0xe3cfab, fog: true }));
    const gMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd43b, fog: false }));
    if (loc.landmark === 'sun_temple') {
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(74, 8, 22)), mMat);
      base.position.set(0, -24, 0);
      landmarkGroup.add(base);
      for (let i = -3; i <= 3; i++) {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.8, 34, 10)), mMat);
        col.position.set(i * 10, -3, 0);
        landmarkGroup.add(col);
      }
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(44, 16, 4)), gMat);
      roof.scale.set(1.25, 1, 0.45);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 22, 0);
      landmarkGroup.add(roof);
    } else {
      const ring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(48, 42, 34, 20, 1, true)), trackMat(new THREE.MeshBasicMaterial({ color: 0xd9c298, side: THREE.DoubleSide, fog: true })));
      ring.position.set(0, -11, 0);
      landmarkGroup.add(ring);
      const archMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x5c4b34, fog: true }));
      for (let a = -3; a <= 3; a++) {
        const arch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6, 12, 2)), archMat);
        arch.position.set(a * 11, -12, 44);
        landmarkGroup.add(arch);
      }
    }
  } else if (loc.landmark === 'pirate_fleet') {
    const hullMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x2b1b12, fog: true }));
    const sailMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xd9c8a9, transparent: true, opacity: 0.72, side: THREE.DoubleSide, fog: true }));
    for (const [gx, gz, sc] of [[-28, 0, 1.0], [26, -6, 0.85]] as Array<[number, number, number]>) {
      const g = new THREE.Group();
      g.position.set(gx, -22, gz);
      g.scale.setScalar(sc);
      const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 12, 12)), hullMat);
      g.add(hull);
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.4, 48, 8)), hullMat);
      mast.position.set(0, 24, 0);
      g.add(mast);
      const sail = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(24, 22)), sailMat);
      sail.position.set(0, 28, 4);
      g.add(sail);
      landmarkGroup.add(g);
    }
  } else if (loc.landmark === 'sakura_pagoda' || loc.landmark === 'blood_moon') {
    const isBlood = loc.landmark === 'blood_moon';
    const wallHex = isBlood ? 0x241216 : 0xb82828;
    const roofHex = isBlood ? 0x12080a : 0x2b1c26;
    const wMat = trackMat(new THREE.MeshBasicMaterial({ color: wallHex, fog: true }));
    const rMat = trackMat(new THREE.MeshBasicMaterial({ color: roofHex, fog: true }));
    for (let t = 0; t < 4; t++) {
      const w = 34 - t * 6.5;
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 10, w * 0.65)), wMat);
      box.position.set(isBlood ? 32 : 0, -22 + t * 12, 0);
      landmarkGroup.add(box);
      const eave = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(w * 0.82, 7.5, 4)), rMat);
      eave.rotation.y = Math.PI / 4;
      eave.position.set(isBlood ? 32 : 0, -14.5 + t * 12, 0);
      landmarkGroup.add(eave);
    }
    addToriiGate(isBlood ? -10 : -34, -26, 8, isBlood ? 1.35 : 0.95, isBlood ? 0xe0242e : 0xff4252);
  } else if (loc.landmark === 'candy_towers') {
    const stickMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
    const swirls = [0xff4f9a, 0x38f2e2, 0xffd84d];
    for (const [lx, lh, cIdx] of [[-38, 44, 0], [0, 56, 1], [38, 42, 2]] as Array<[number, number, number]>) {
      const stick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 2.0, lh, 8)), stickMat);
      stick.position.set(lx, -28 + lh * 0.5, 0);
      landmarkGroup.add(stick);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(16, 16, 4.5, 20)), trackMat(new THREE.MeshBasicMaterial({ color: swirls[cIdx], fog: false })));
      disc.rotation.x = Math.PI / 2;
      disc.position.set(lx, -28 + lh, 0);
      landmarkGroup.add(disc);
    }
  } else if (loc.landmark === 'atlantis_dome') {
    const domeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38f2ff, transparent: true, opacity: 0.42, fog: true }));
    const baseMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1a5678, fog: true }));
    for (const [dx, r] of [[-34, 18], [0, 28], [34, 16]] as Array<[number, number]>) {
      const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), domeMat);
      dome.position.set(dx, -22, 0);
      landmarkGroup.add(dome);
      const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 1.4, 8, 24)), baseMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(dx, -22, 0);
      landmarkGroup.add(ring);
    }
  } else if (loc.landmark === 'clockwork_gears') {
    addToothedGear(-30, 0, 0, 24, 12, 0xd49c42, 0.35);
    addToothedGear(16, -6, 2, 30, 14, 0xb87333, -0.26);
    addToothedGear(48, 20, -4, 18, 10, 0xffd166, 0.48);
  } else if (loc.landmark === 'twin_planets' || loc.landmark === 'earth_orbital') {
    const planetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: loc.landmark === 'earth_orbital' ? 0x1c7ed6 : 0xa64cff,
        emissive: loc.landmark === 'earth_orbital' ? 0x0b3a66 : 0x4b1280,
        emissiveIntensity: 0.52,
        roughness: 0.6,
      }),
    );
    const planet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(40, 24, 20)), planetMat);
    planet.position.set(0, 12, -10);
    landmarkGroup.add(planet);
    if (loc.landmark === 'twin_planets') {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(48, 66, 32)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x4affd5, side: THREE.DoubleSide, transparent: true, opacity: 0.58 })),
      );
      ring.rotation.set(Math.PI * 0.42, 0.2, 0.15);
      ring.position.set(0, 12, -10);
      landmarkGroup.add(ring);
      const mini = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(14, 16, 12)), trackMat(new THREE.MeshBasicMaterial({ color: 0x38f2ff, fog: false })));
      mini.position.set(52, 36, -6);
      landmarkGroup.add(mini);
    } else {
      const limb = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(42, 1.8, 10, 36)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x5ce8ff, transparent: true, opacity: 0.65, fog: false })),
      );
      limb.position.set(0, 12, -10);
      landmarkGroup.add(limb);
    }
  } else if (loc.landmark === 'mesa_sunset') {
    const mMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xa64224, fog: true }));
    for (const [mx, mw, mh] of [[-44, 34, 34], [0, 42, 46], [46, 32, 30]] as Array<[number, number, number]>) {
      const mesa = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(mw * 0.5, mw * 0.66, mh, 7)), mMat);
      mesa.position.set(mx, -28 + mh * 0.5, 0);
      landmarkGroup.add(mesa);
    }
  } else if (loc.landmark === 'crystal_cavern' || loc.landmark === 'prism_nebula') {
    const colors = loc.landmark === 'prism_nebula' ? [0xff52c8, 0x4affea, 0xffe047, 0x8c3dff] : [0xd966ff, 0xa64cff, 0xff66f2, 0x7038ff];
    const g = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      const h = 36 + (3 - Math.abs(i)) * 12;
      const c = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(10, 0)),
        trackMat(new THREE.MeshBasicMaterial({ color: colors[(i + 6) % colors.length], transparent: true, opacity: 0.85, fog: false })),
      );
      c.scale.set(0.7, h / 18, 0.7);
      c.position.set(i * 18, -10, 0);
      c.rotation.z = i * -0.14;
      g.add(c);
    }
    if (loc.landmark === 'prism_nebula') {
      const pRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(42, 2.4, 10, 32)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x4affea, transparent: true, opacity: 0.72, fog: false })),
      );
      pRing.position.set(0, 14, -8);
      g.add(pRing);
      prismHaloMesh = pRing;
    }
    landmarkGroup.add(g);
  } else if (loc.landmark === 'toy_shelves') {
    const cols = [0xff4f4f, 0x2563eb, 0xfacc15, 0x22c55e];
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 20, 18)), trackMat(new THREE.MeshBasicMaterial({ color: cols[i], fog: true })));
      b.position.set((i - 1.5) * 26, -18 + (i % 2) * 18, 0);
      landmarkGroup.add(b);
    }
    const rBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8, 9, 36, 12)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })));
    rBody.position.set(0, 12, -4);
    landmarkGroup.add(rBody);
    const rCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(8.5, 16, 12)), trackMat(new THREE.MeshBasicMaterial({ color: 0xff3b4e, fog: false })));
    rCone.position.set(0, 38, -4);
    landmarkGroup.add(rCone);
  } else if (loc.landmark === 'solar_eclipse') {
    const iceMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x62b8ff, fog: true }));
    const fireMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff5a14, fog: true }));
    const leftPeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(34, 66, 6)), iceMat);
    leftPeak.position.set(-42, 4, 0);
    landmarkGroup.add(leftPeak);
    const rightPeak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(34, 66, 6)), fireMat);
    rightPeak.position.set(42, 4, 0);
    landmarkGroup.add(rightPeak);
  } else if (loc.landmark === 'arabian_palace') {
    const pMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x2e3c70, fog: true }));
    const dMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd147, fog: false }));
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(68, 28, 20)), pMat);
    body.position.set(0, -14, 0);
    landmarkGroup.add(body);
    for (const [dx, r] of [[-22, 12], [0, 18], [22, 12]] as Array<[number, number]>) {
      const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 16, 12)), dMat);
      dome.scale.set(1, 1.15, 1);
      dome.position.set(dx, 2 + r * 0.4, 0);
      landmarkGroup.add(dome);
    }
    for (const mx of [-42, 42]) {
      const minaret = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 4.2, 58, 10)), pMat);
      minaret.position.set(mx, 2, 0);
      landmarkGroup.add(minaret);
      const top = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.5, 12, 8)), dMat);
      top.position.set(mx, 36, 0);
      landmarkGroup.add(top);
    }
  } else if (loc.landmark === 'swamp_moon') {
    const tMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x162b19, fog: true }));
    const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xa6ff38, fog: false }));
    for (const side of [-1, 1]) {
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3, 5.5, 48, 7)), tMat);
      trunk.position.set(side * 34, -8, 0);
      trunk.rotation.z = side * 0.22;
      landmarkGroup.add(trunk);
      const canopy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(18, 10, 8)), tMat);
      canopy.scale.set(1.4, 0.7, 1);
      canopy.position.set(side * 28, 14, 0);
      landmarkGroup.add(canopy);
    }
    for (const ex of [-14, -9, 12, 17]) {
      const eye = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.4, 8)), eyeMat);
      eye.position.set(ex, -14, 10);
      landmarkGroup.add(eye);
    }
  } else if (loc.landmark === 'fairy_shrooms') {
    const stemMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xd9ccb2, fog: true }));
    const capColors = [0xff528f, 0x4affd5, 0xffe047];
    for (const [mx, mh, cr, cIdx] of [[-36, 32, 20, 0], [0, 48, 28, 1], [36, 28, 18, 2]] as Array<[number, number, number, number]>) {
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(cr * 0.28, cr * 0.36, mh, 10)), stemMat);
      stem.position.set(mx, -28 + mh * 0.5, 0);
      landmarkGroup.add(stem);
      const cap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(cr, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        trackMat(new THREE.MeshBasicMaterial({ color: capColors[cIdx], fog: false })),
      );
      cap.position.set(mx, -28 + mh, 0);
      landmarkGroup.add(cap);
    }
  } else if (loc.landmark === 'cyber_skyline') {
    const bMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0b1026, fog: true }));
    const nMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x00f2ff, fog: false }));
    const mMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff2ad4, fog: false }));
    for (let i = -3; i <= 3; i++) {
      const h = 42 + Math.abs(i % 3) * 18;
      const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, h, 14)), bMat);
      b.position.set(i * 22, -26 + h * 0.5, 0);
      landmarkGroup.add(b);
      const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, h * 0.82, 0.6)), i % 2 === 0 ? nMat : mMat);
      strip.position.set(i * 22, -26 + h * 0.5, 7.3);
      landmarkGroup.add(strip);
      if (i % 2 !== 0) {
        const bill = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 7)), i > 0 ? mMat : nMat);
        bill.position.set(i * 22, -26 + h + 8, 2);
        landmarkGroup.add(bill);
      }
    }
  }

  // Soft billowing painted cloud sprites tinted harmoniously to each biome's horizon (zero flat polygon ovals!)
  const cloudGroup = new THREE.Group();
  const cloudTex = trackTex(buildSoftCloudTexture());
  const cloudTint = new THREE.Color(loc.isNight ? loc.skyHorizon : '#ffffff').lerp(
    new THREE.Color(loc.skyHorizon),
    loc.isNight ? 0.55 : 0.22,
  );
  const cloudSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: cloudTex,
      color: cloudTint,
      transparent: true,
      opacity: loc.isNight ? 0.24 : 0.76,
      depthWrite: false,
      fog: true,
    }),
  );
  for (let ci = 0; ci < 18; ci++) {
    const side = ci % 2 === 0 ? -1 : 1;
    const cx = side * (32 + ((ci * 37) % 62));
    const cy = 22 + ((ci * 17) % 34);
    const cz = -28 - ci * ((course.totalLength + 95) / 18);
    const cs = new THREE.Sprite(cloudSpriteMat);
    const w = 32 + (ci % 3) * 14;
    cs.scale.set(w, w * 0.44, 1);
    cs.position.set(cx, cy, cz);
    cloudGroup.add(cs);
  }
  group.add(cloudGroup);

  // Distant atmospheric side rock spires / silhouettes framing the sky chasm
  const spireGeo = trackGeo(new THREE.ConeGeometry(10, 44, 6));
  const spireMat = trackMat(new THREE.MeshStandardMaterial({ color: new THREE.Color(loc.platformSide), roughness: 0.9 }));
  const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, 24);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = -12 - i * (course.totalLength / 24);
    const x = side * (26 + ((i * 19) % 28));
    const scaleY = 0.7 + ((i * 13) % 10) * 0.14;
    dummy.position.set(x, -26 + (i % 5) * 4, z);
    dummy.rotation.set(0, i * 0.8, 0);
    dummy.scale.set(0.9 + (i % 3) * 0.35, scaleY, 0.9 + (i % 3) * 0.35);
    dummy.updateMatrix();
    spireInst.setMatrixAt(i, dummy.matrix);
  }
  spireInst.instanceMatrix.needsUpdate = true;
  group.add(spireInst);

  // === 3. Procedural Platform Textures & InstancedMesh Islands / Plank Bridges ===
  const topTex = trackTex(buildTopTexture(loc));
  const woodTex = trackTex(buildWoodPlankTexture(loc));
  const wallTex = trackTex(buildWallRunTexture(loc));

  const islandPlatforms = course.platforms.filter((p) => p.kind === 'island' || p.kind === 'goal_deck');
  const bridgePlatforms = course.platforms.filter((p) => p.kind === 'bridge_plank');

  const topCapMat = trackMat(
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.78, metalness: 0.05 }),
  );
  const rockSideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(loc.platformSide), roughness: 0.92, metalness: 0.04 }),
  );
  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));

  if (islandPlatforms.length > 0) {
    const caps = new THREE.InstancedMesh(unitBoxGeo, topCapMat, islandPlatforms.length);
    const sides = new THREE.InstancedMesh(unitBoxGeo, rockSideMat, islandPlatforms.length);
    const cragGeo = trackGeo(new THREE.ConeGeometry(0.55, 1, 7));
    cragGeo.rotateX(Math.PI);
    const crags = new THREE.InstancedMesh(cragGeo, rockSideMat, islandPlatforms.length);
    caps.receiveShadow = true;
    sides.receiveShadow = true;
    islandPlatforms.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - 0.16, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.width + 0.35, 0.32, p.depth + 0.35);
      dummy.updateMatrix();
      caps.setMatrixAt(idx, dummy.matrix);

      // Upper beveled rock skirt
      const skirtH = Math.min(2.6, p.height * 0.38);
      dummy.position.set(p.x, p.y - 0.32 - skirtH * 0.5, p.z);
      dummy.scale.set(p.width * 0.94, skirtH, p.depth * 0.94);
      dummy.updateMatrix();
      sides.setMatrixAt(idx, dummy.matrix);

      // Sculpted tapered floating rock crag underneath!
      const cragH = p.height * 0.92;
      dummy.position.set(p.x, p.y - 0.32 - skirtH - cragH * 0.5, p.z);
      dummy.rotation.set(0, idx * 0.9, 0);
      dummy.scale.set(p.width * 0.92, cragH, p.depth * 0.92);
      dummy.updateMatrix();
      crags.setMatrixAt(idx, dummy.matrix);
    });
    caps.instanceMatrix.needsUpdate = true;
    sides.instanceMatrix.needsUpdate = true;
    crags.instanceMatrix.needsUpdate = true;
    group.add(caps, sides, crags);
  }

  // Wooden Plank Bridges
  if (bridgePlatforms.length > 0) {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78, metalness: 0.08 }));
    const bridges = new THREE.InstancedMesh(unitBoxGeo, woodMat, bridgePlatforms.length);
    bridges.receiveShadow = true;
    bridgePlatforms.forEach((p, idx) => {
      dummy.position.set(p.x, p.y - p.height * 0.5, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.width, p.height, p.depth);
      dummy.updateMatrix();
      bridges.setMatrixAt(idx, dummy.matrix);
    });
    bridges.instanceMatrix.needsUpdate = true;
    group.add(bridges);
  }

  // Glowing Jump Takeoff Strips at the far (-Z) lip of EVERY island & plank so jump timing reads instantly!
  const takeoffPlatforms = course.platforms.filter((p) => p.kind !== 'goal_deck');
  const takeoffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(loc.crystalColor),
      emissive: new THREE.Color(loc.crystalColor),
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.3,
    }),
  );
  if (takeoffPlatforms.length > 0) {
    const strips = new THREE.InstancedMesh(unitBoxGeo, takeoffMat, takeoffPlatforms.length);
    takeoffPlatforms.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + 0.025, p.z - p.depth * 0.5 + 0.28);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(p.width * 0.92, 0.06, 0.36);
      dummy.updateMatrix();
      strips.setMatrixAt(idx, dummy.matrix);
    });
    strips.instanceMatrix.needsUpdate = true;
    group.add(strips);
  }

  // === 4. Vertical Wall-Run Corridors with glowing directional chevron strips ===
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.12 }),
  );
  const wallAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(loc.wallAccent),
      emissive: new THREE.Color(loc.wallAccent),
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
  );
  for (const w of course.walls) {
    const len = Math.abs(w.zStart - w.zEnd);
    const height = w.yTop - w.yBottom;
    const centerZ = (w.zStart + w.zEnd) * 0.5;
    const centerX = w.side === 'left' ? w.x - w.thickness * 0.5 : w.x + w.thickness * 0.5;
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w.thickness, height, len)), wallMat);
    mesh.position.set(centerX, (w.yBottom + w.yTop) * 0.5, centerZ);
    group.add(mesh);

    // Top & bottom glowing guide rails on the runnable inner face!
    const innerX = w.x + (w.side === 'left' ? 0.06 : -0.06);
    const topStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.24, len)), wallAccentMat);
    topStrip.position.set(innerX, w.yTop - 0.35, centerZ);
    group.add(topStrip);
    const midStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.18, len)), wallAccentMat);
    midStrip.position.set(innerX, w.yBottom + height * 0.5, centerZ);
    group.add(midStrip);
  }

  // === 5. Low Slide Tunnels (overhead wooden bridges / arches / stone beams with clear SLIDE signifier!) ===
  const beamMat = trackMat(
    new THREE.MeshStandardMaterial({ map: woodTex, color: new THREE.Color(loc.beamColor), roughness: 0.72, metalness: 0.14 }),
  );
  const beamWarnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(loc.bounceColor),
      emissive: new THREE.Color(loc.bounceColor),
      emissiveIntensity: 1.05,
    }),
  );
  const chevronGeo = trackGeo(new THREE.ConeGeometry(0.45, 0.55, 3));
  chevronGeo.rotateX(Math.PI);
  for (const b of course.beams) {
    const beamY = b.supportY + b.yClearance + b.beamHeight * 0.5;
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width, b.beamHeight, b.depth)), beamMat);
    beam.position.set(b.x, beamY, b.z);
    group.add(beam);
    // Low warning stripe facing approaching player so Slide cue pops immediately!
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.width, 0.22, 0.18)), beamWarnMat);
    strip.position.set(b.x, b.supportY + b.yClearance + 0.11, b.z + b.depth * 0.5 + 0.06);
    group.add(strip);
    // Downward glowing chevron pointers shouting "SLIDE UNDER!"
    for (const cx of [-b.width * 0.25, 0, b.width * 0.25]) {
      const arrow = new THREE.Mesh(chevronGeo, beamWarnMat);
      arrow.position.set(b.x + cx, beamY + 0.08, b.z + b.depth * 0.5 + 0.22);
      group.add(arrow);
    }
    // Left & right support pillars sitting flush on platform
    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.58, b.yClearance + b.beamHeight, b.depth * 0.88)),
        beamMat,
      );
      pillar.position.set(b.x + s * (b.width * 0.5 - 0.18), b.supportY + (b.yClearance + b.beamHeight) * 0.5, b.z);
      group.add(pillar);
    }
  }

  // === 6. Bouncy Jump Pads (pulsing concentric energy rings + rising holographic launch ring!) ===
  const padEntries: THREE.Mesh[] = [];
  const padHaloEntries: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  const padBaseMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a2135, roughness: 0.4, metalness: 0.72 }),
  );
  const padGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(loc.bounceColor),
      emissive: new THREE.Color(loc.bounceColor),
      emissiveIntensity: 1.35,
      roughness: 0.18,
    }),
  );
  for (const pad of course.bouncePads) {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(pad.radius, pad.radius * 1.15, 0.26, 20)), padBaseMat);
    base.position.set(pad.x, pad.y + 0.13, pad.z);
    group.add(base);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(pad.radius * 0.74, 0.15, 10, 24)), padGlowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(pad.x, pad.y + 0.28, pad.z);
    group.add(ring);
    padEntries.push(ring);

    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(pad.radius * 0.62, 0.06, 8, 24)), padGlowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(pad.x, pad.y + 0.8, pad.z);
    group.add(halo);
    padHaloEntries.push({ mesh: halo, baseY: pad.y + 0.35 });
  }

  // === 7. Instanced Glowing Emerald / Energy Crystals ===
  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.46, 0));
  crystalGeo.scale(0.75, 1.38, 0.75);
  const crystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(loc.crystalColor),
      emissive: new THREE.Color(loc.crystalColor),
      emissiveIntensity: 1.1,
      roughness: 0.12,
      metalness: 0.35,
    }),
  );
  const crystalMesh = new THREE.InstancedMesh(crystalGeo, crystalMat, Math.max(1, course.crystals.length));
  crystalMesh.count = course.crystals.length;
  crystalMesh.frustumCulled = false;
  group.add(crystalMesh);

  // === 8. Checkpoints (every ~20% — turn bright emerald-gold when passed!) ===
  const cpGems: Array<{ id: number; mat: THREE.MeshStandardMaterial; mesh: THREE.Mesh }> = [];
  const cpPillarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(loc.wallColor), roughness: 0.65, metalness: 0.25 }),
  );
  for (const cp of course.checkpoints) {
    const gemMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(loc.checkpointColor),
        emissive: new THREE.Color(loc.checkpointColor),
        emissiveIntensity: 0.9,
        roughness: 0.2,
      }),
    );
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 4.8, 0.55)), cpPillarMat);
      p.position.set(cp.x + s * (cp.width * 0.44), cp.y + 2.4, cp.z);
      group.add(p);
    }
    const crossbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(cp.width * 0.94, 0.36, 0.36)), gemMat);
    crossbar.position.set(cp.x, cp.y + 4.75, cp.z);
    group.add(crossbar);
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.55, 0)), gemMat);
    gem.position.set(cp.x, cp.y + 5.65, cp.z);
    group.add(gem);
    cpGems.push({ id: cp.id, mat: gemMat, mesh: gem });
  }

  // === 9. Towering Glowing Landmark Goal Portal (visible far ahead from start!) ===
  const goalGroup = new THREE.Group();
  goalGroup.position.set(course.goalX, course.goalY, course.goalZ);
  const goalFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: new THREE.Color(loc.platformSide), roughness: 0.55, metalness: 0.45 }),
  );
  const goalGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(loc.goalColor),
      emissive: new THREE.Color(loc.goalColor),
      emissiveIntensity: 1.4,
      roughness: 0.15,
    }),
  );
  for (const s of [-1, 1]) {
    const spire = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 12.5, 2.2)), goalFrameMat);
    spire.position.set(s * 4.4, 6.25, 0);
    goalGroup.add(spire);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.5, 4.2, 6)), goalGlowMat);
    cap.position.set(s * 4.4, 14.5, 0);
    goalGroup.add(cap);
  }
  const goalArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 1.4, 2.0)), goalGlowMat);
  goalArch.position.set(0, 12.1, 0);
  goalGroup.add(goalArch);
  const portalDisc = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.4, 0.34, 12, 28)),
    goalGlowMat,
  );
  portalDisc.position.set(0, 4.6, 0);
  goalGroup.add(portalDisc);
  const skyBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 2.8, 92, 14, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(loc.goalColor),
        transparent: true,
        opacity: loc.isNight ? 0.24 : 0.16,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  skyBeam.position.set(0, 48, 0);
  goalGroup.add(skyBeam);
  group.add(goalGroup);

  // === 10. Ambient Biome Particles (embers / snow / rain / petals / fireflies / sparkles) ===
  const particleCount = 180;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 60;
    pPos[i * 3 + 1] = Math.random() * 24 - 2;
    pPos[i * 3 + 2] = -Math.random() * course.totalLength;
  }
  const pGeo = trackGeo(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const [pCanvas, pCtx] = makeCanvas(64, 64);
  const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  pGrad.addColorStop(0, 'rgba(255,255,255,1)');
  pGrad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  pGrad.addColorStop(1, 'rgba(255,255,255,0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const pTex = trackTex(new THREE.CanvasTexture(pCanvas));

  const pMat = trackMat(
    new THREE.PointsMaterial({
      color: new THREE.Color(loc.ambientColor),
      map: pTex,
      size: loc.ambient === 'rain' ? 0.36 : 0.72,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const ambientPoints = new THREE.Points(pGeo, pMat);
  ambientPoints.frustumCulled = false;
  group.add(ambientPoints);

  return {
    group,
    skyDome,
    update(state, elapsed, dt, cameraPos) {
      skyUniforms.uTime.value = elapsed;
      skyDome.position.copy(cameraPos);
      landmarkGroup.position.x = cameraPos.x * 0.65;
      if (sunRaySprite) {
        sunRaySprite.material.rotation = elapsed * 0.08;
      }
      for (const g of rotatingGears) {
        g.mesh.rotation.z = elapsed * g.speed;
      }
      if (prismHaloMesh) {
        prismHaloMesh.rotation.z = elapsed * 0.45;
      }
      if (auroraMesh) {
        (auroraMesh.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(elapsed * 1.4) * 0.08;
      }

      // Animate scrolling wall-run chevrons forward & pulse jump takeoff edge strips!
      wallTex.offset.x = (wallTex.offset.x - dt * 1.65) % 1;
      takeoffMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 6.0) * 0.35;

      // Animate glowing emerald/energy crystals
      crystalMat.emissiveIntensity = 0.95 + Math.sin(elapsed * 5.2) * 0.25;
      for (let i = 0; i < course.crystals.length; i++) {
        const c = course.crystals[i];
        if (state.collectedCrystalIds.has(c.id)) {
          dummy.position.set(c.x, -500, c.z);
          dummy.scale.setScalar(0.0001);
        } else {
          dummy.position.set(c.x, c.y + Math.sin(elapsed * 4.0 + i * 0.7) * 0.16, c.z);
          dummy.rotation.set(0, elapsed * 3.0 + i * 0.5, 0);
          dummy.scale.setScalar(1);
        }
        dummy.updateMatrix();
        crystalMesh.setMatrixAt(i, dummy.matrix);
      }
      crystalMesh.instanceMatrix.needsUpdate = true;

      // Pulse bounce pads + animate rising launch halo ring!
      for (let i = 0; i < padEntries.length; i++) {
        const sc = 0.95 + Math.sin(elapsed * 6.5 + i) * 0.1;
        padEntries[i].scale.set(sc, sc, 1);
      }
      for (let i = 0; i < padHaloEntries.length; i++) {
        const phase = (elapsed * 1.8 + i * 0.37) % 1;
        padHaloEntries[i].mesh.position.y = padHaloEntries[i].baseY + phase * 2.2;
        const hSc = 0.85 + phase * 0.45;
        padHaloEntries[i].mesh.scale.set(hSc, hSc, 1);
      }

      // Spin checkpoint gems & flip color to emerald-gold when passed
      for (const cp of cpGems) {
        cp.mesh.rotation.y = elapsed * 2.8;
        if (state.reachedCheckpointIds.has(cp.id)) {
          cp.mat.color.setHex(0x4dff88);
          cp.mat.emissive.setHex(0x22ff66);
          cp.mat.emissiveIntensity = 1.6;
        }
      }

      // Spin goal portal ring
      portalDisc.rotation.z = elapsed * 1.4;

      // Gentle ambient drift
      const posAttr = pGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const fallSpeed =
        loc.ambient === 'rain' ? -18 : loc.ambient === 'embers' || loc.ambient === 'bubbles' ? 2.6 : -1.4;
      for (let i = 0; i < particleCount; i++) {
        arr[i * 3 + 1] += fallSpeed * dt;
        if (arr[i * 3 + 1] < -2) arr[i * 3 + 1] = 22;
        if (arr[i * 3 + 1] > 22) arr[i * 3 + 1] = -2;
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
