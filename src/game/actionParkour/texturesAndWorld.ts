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
function buildMoonSpriteTexture(kind: 'grinning' | 'pumpkin' | 'blood' | 'eclipse' | 'sun'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  if (kind === 'grinning') {
    // Glowing purple-gold aura
    const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 240);
    grad.addColorStop(0, 'rgba(255, 224, 110, 0.52)');
    grad.addColorStop(0.55, 'rgba(186, 120, 255, 0.22)');
    grad.addColorStop(1, 'rgba(186, 120, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Big warm luminous moon disc carved into a grinning crescent!
    ctx.save();
    ctx.fillStyle = '#ffe27a';
    ctx.shadowColor = '#ffae2b';
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.arc(cx, cy, 148, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Carve crescent notch using destination-out
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(cx + 68, cy - 28, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mischievous glowing eyes & wide toothy Halloween grin!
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

    // Grinning mouth arc with jagged teeth silhouette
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
    // Carved jack-o'-lantern eyes & grin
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
    const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 240);
    grad.addColorStop(0, 'rgba(255, 56, 66, 0.72)');
    grad.addColorStop(1, 'rgba(180, 12, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#e0242e';
    ctx.beginPath();
    ctx.arc(cx, cy, 148, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 10, 18, 0.35)';
    ctx.beginPath();
    ctx.arc(cx - 38, cy - 28, 34, 0, Math.PI * 2);
    ctx.arc(cx + 48, cy + 32, 42, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'eclipse') {
    const grad = ctx.createRadialGradient(cx, cy, 105, cx, cy, 245);
    grad.addColorStop(0, 'rgba(255, 168, 56, 0.9)');
    grad.addColorStop(0.55, 'rgba(66, 178, 255, 0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#070a14';
    ctx.beginPath();
    ctx.arc(cx, cy, 124, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(cx, cy, 70, cx, cy, 245);
    grad.addColorStop(0, '#fff7cc');
    grad.addColorStop(0.45, 'rgba(255, 224, 102, 0.75)');
    grad.addColorStop(1, 'rgba(255, 196, 56, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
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

  // Moon / Sun / Eclipse / Planet hero sky disc
  const moonKind =
    loc.landmark === 'grinning_moon_castle'
      ? 'grinning'
      : loc.landmark === 'jack_o_lantern_moon'
        ? 'pumpkin'
        : loc.landmark === 'blood_moon'
          ? 'blood'
          : loc.landmark === 'solar_eclipse'
            ? 'eclipse'
            : !loc.isNight
              ? 'sun'
              : null;

  if (moonKind) {
    const tex = trackTex(buildMoonSpriteTexture(moonKind));
    const sm = trackMat(
      new THREE.SpriteMaterial({ map: tex, transparent: true, fog: false, depthWrite: false }),
    );
    const moonSprite = new THREE.Sprite(sm);
    moonSprite.scale.set(moonKind === 'grinning' ? 92 : 76, moonKind === 'grinning' ? 92 : 76, 1);
    moonSprite.position.set(loc.landmark === 'grinning_moon_castle' ? -40 : 18, loc.landmark === 'grinning_moon_castle' ? 38 : 26, -12);
    landmarkGroup.add(moonSprite);
  }

  // Towering background silhouette castle / monument / volcano / pyramids / cyber towers!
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
      // Glowing arched gothic windows!
      for (let r = 0; r < 3; r++) {
        const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw * 0.22, 4.6, 0.8)), winMat);
        win.position.set(tx + (r === 1 ? 0 : (r === 0 ? -1 : 1) * tw * 0.22), yOff + ty + th * (0.34 + (r % 2) * 0.28), td * 0.5 + 0.3);
        landmarkGroup.add(win);
      }
    }
  };

  if (
    loc.landmark === 'grinning_moon_castle' ||
    loc.landmark === 'dragon_fortress' ||
    loc.landmark === 'ghost_moon' ||
    loc.landmark === 'jack_o_lantern_moon'
  ) {
    addCastleSilhouette(loc.landmark === 'dragon_fortress' ? 0x1a0c0e : 0x1e0e33, 0xff8a1c, -30);
  } else if (loc.landmark === 'celestial_citadel') {
    addCastleSilhouette(0xf7f2e4, 0xffe04d, -26);
  } else if (loc.landmark === 'volcano' || loc.landmark === 'tropical_volcano') {
    const vMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x261515, fog: true }));
    const vCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(68, 72, 10)), vMat);
    vCone.position.set(0, -10, 0);
    landmarkGroup.add(vCone);
    const lavaGlow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(14, 16)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xff5a14, fog: false, side: THREE.DoubleSide })),
    );
    lavaGlow.rotation.x = -Math.PI / 2;
    lavaGlow.position.set(0, 26.5, 0);
    landmarkGroup.add(lavaGlow);
  } else if (loc.landmark === 'pyramid_sunset' || loc.landmark === 'jungle_pyramid') {
    const pMat = trackMat(
      new THREE.MeshBasicMaterial({ color: loc.landmark === 'pyramid_sunset' ? 0xb57c3a : 0x3b593c, fog: true }),
    );
    const pMain = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(54, 56, 4)), pMat);
    pMain.rotation.y = Math.PI / 4;
    pMain.position.set(0, -8, 0);
    landmarkGroup.add(pMain);
  } else if (loc.landmark === 'twin_planets' || loc.landmark === 'earth_orbital') {
    const planetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: loc.landmark === 'earth_orbital' ? 0x1c7ed6 : 0xa64cff,
        emissive: loc.landmark === 'earth_orbital' ? 0x0b3a66 : 0x4b1280,
        emissiveIntensity: 0.45,
        roughness: 0.65,
      }),
    );
    const planet = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(38, 24, 20)), planetMat);
    planet.position.set(0, 12, -10);
    landmarkGroup.add(planet);
    if (loc.landmark === 'twin_planets') {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(46, 62, 32)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0x4affd5, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })),
      );
      ring.rotation.set(Math.PI * 0.42, 0.2, 0.15);
      ring.position.set(0, 12, -10);
      landmarkGroup.add(ring);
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
    }
  } else {
    // Stylized multi-spire scenic monument tinted to biome accent
    addCastleSilhouette(new THREE.Color(loc.platformSide).getHex(), new THREE.Color(loc.goalColor).getHex(), -28);
  }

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
    trackGeo(new THREE.CylinderGeometry(0.95, 2.8, 95, 14, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(loc.goalColor),
        transparent: true,
        opacity: 0.24,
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
