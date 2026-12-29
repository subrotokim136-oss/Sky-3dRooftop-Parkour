import * as THREE from 'three';
import { getSoloChaseWorld } from './soloChaseWorlds';
import {
  CORNER_SIZE,
  LANE_WIDTH,
  sampleSegment,
} from './trackData';
import type { ProceduralTextureSet } from './textures';
import type {
  ActiveProjectile,
  ActiveSlimeTrap,
  ActiveTrain,
  LandmarkType,
  ObstacleDef,
  TrackData,
  TrackSegment,
  WorldConfig,
} from './types';
import { getWorldConfig } from './worldsData';

export interface WorldTourVisualTheme {
  trainColor: number;
  trainAccent: number;
  landmarkType: LandmarkType;
}

export interface WorldVisualHandles {
  worldGroup: THREE.Group;
  skyDome: THREE.Mesh;
  cloudsGroup: THREE.Group;
  coinInstancedMesh: THREE.InstancedMesh;
  mysteryBoxInstancedMesh: THREE.InstancedMesh;
  chevronSignMaterials: THREE.MeshStandardMaterial[];
  speedRampMaterial: THREE.MeshStandardMaterial;
  buntingFlags: THREE.Mesh[];
  sceneryGroup: THREE.Group;
  updateVisuals: (
    elapsed: number,
    dt: number,
    collectedCoins: Set<number>,
    boxCooldowns: Map<number, number>,
    projectiles: ActiveProjectile[],
    slimeTraps: ActiveSlimeTrap[],
    trains: ActiveTrain[],
    cameraPos: THREE.Vector3,
    coinScale?: number,
  ) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();

function makeTiledBoxGeometry(
  width: number,
  height: number,
  depth: number,
  vRepeat: number,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, uv.getY(i) * vRepeat);
  }
  uv.needsUpdate = true;
  return geo;
}

function makeFacadeBoxGeometry(
  width: number,
  height: number,
  depth: number,
  tileW = 14,
  tileH = 14,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  const repX = Math.max(0.5, width / tileW);
  const repZ = Math.max(0.5, depth / tileW);
  const repY = Math.max(0.5, height / tileH);
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) {
      uv.setXY(i, uv.getX(i) * 0.04, uv.getY(i) * 0.04);
    } else if (nx > 0.5) {
      uv.setXY(i, uv.getX(i) * repZ, uv.getY(i) * repY);
    } else {
      uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * repY);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function buildSBendDeckGeometry(
  seg: TrackSegment,
  slices = 28,
  deckWidth = seg.width,
  deckDepth = 0.5,
): THREE.BufferGeometry {
  const halfW = deckWidth * 0.5;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 1. Top surface strip (at pose.y, CCW upward winding for forward = -Z, right = +X)
  for (let i = 0; i <= slices; i++) {
    const s = (i / slices) * seg.length;
    const pose = sampleSegment(seg, s, 0);
    const lx = pose.x - pose.rightX * halfW;
    const lz = pose.z - pose.rightZ * halfW;
    const rx = pose.x + pose.rightX * halfW;
    const rz = pose.z + pose.rightZ * halfW;

    positions.push(lx, pose.y, lz, rx, pose.y, rz);
    normals.push(0, 1, 0, 0, 1, 0);
    const vCoord = s / 8.5;
    uvs.push(0, vCoord, 1, vCoord);
  }
  for (let i = 0; i < slices; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  // 2. Left side vertical skirt (-halfW, outward normal -right)
  const leftBase = positions.length / 3;
  for (let i = 0; i <= slices; i++) {
    const s = (i / slices) * seg.length;
    const pose = sampleSegment(seg, s, 0);
    const lx = pose.x - pose.rightX * halfW;
    const lz = pose.z - pose.rightZ * halfW;
    const vCoord = s / 8.5;
    positions.push(lx, pose.y, lz, lx, pose.y - deckDepth, lz);
    normals.push(-pose.rightX, 0, -pose.rightZ, -pose.rightX, 0, -pose.rightZ);
    uvs.push(0, vCoord, 0.15, vCoord);
  }
  for (let i = 0; i < slices; i++) {
    const a = leftBase + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  // 3. Right side vertical skirt (+halfW, outward normal +right)
  const rightBase = positions.length / 3;
  for (let i = 0; i <= slices; i++) {
    const s = (i / slices) * seg.length;
    const pose = sampleSegment(seg, s, 0);
    const rx = pose.x + pose.rightX * halfW;
    const rz = pose.z + pose.rightZ * halfW;
    const vCoord = s / 8.5;
    positions.push(rx, pose.y, rz, rx, pose.y - deckDepth, rz);
    normals.push(pose.rightX, 0, pose.rightZ, pose.rightX, 0, pose.rightZ);
    uvs.push(0.85, vCoord, 1, vCoord);
  }
  for (let i = 0; i < slices; i++) {
    const a = rightBase + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildSBendCurbGeometry(
  seg: TrackSegment,
  side: -1 | 1,
  slices = 28,
): THREE.BufferGeometry {
  const curbW = 0.45;
  const curbH = 0.52;
  const innerOffset = side * (seg.width * 0.5 - 0.05);
  const outerOffset = side * (seg.width * 0.5 + curbW);

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= slices; i++) {
    const s = (i / slices) * seg.length;
    const pIn = sampleSegment(seg, s, innerOffset);
    const pOut = sampleSegment(seg, s, outerOffset);
    positions.push(
      pIn.x, pIn.y - 0.15, pIn.z,
      pIn.x, pIn.y + curbH, pIn.z,
      pOut.x, pOut.y + curbH, pOut.z,
      pOut.x, pOut.y - 0.15, pOut.z,
    );
  }

  for (let i = 0; i < slices; i++) {
    const base = i * 4;
    const next = base + 4;
    if (side === -1) {
      // Left curb: out - in is along -right
      indices.push(base + 1, next + 1, base + 2, base + 2, next + 1, next + 2);
      indices.push(base + 0, next + 0, base + 1, base + 1, next + 0, next + 1);
      indices.push(base + 2, next + 2, base + 3, base + 3, next + 2, next + 3);
    } else {
      // Right curb: out - in is along +right (reverse winding so normals face outward/upward)
      indices.push(base + 1, base + 2, next + 1, base + 2, next + 2, next + 1);
      indices.push(base + 0, base + 1, next + 0, base + 1, next + 1, next + 0);
      indices.push(base + 2, base + 3, next + 2, base + 3, next + 3, next + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildThemedWorld(
  track: TrackData,
  textures: ProceduralTextureSet,
  worldConfig: WorldConfig = getWorldConfig(track.worldId),
  tourTheme?: WorldTourVisualTheme,
): WorldVisualHandles {
  const worldGroup = new THREE.Group();
  const sceneryGroup = new THREE.Group();
  worldGroup.add(sceneryGroup);
  let windmillBlades: THREE.Group | null = null;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const chevronSignMaterials: THREE.MeshStandardMaterial[] = [];
  const buntingFlags: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. AAA GLSL Atmospheric Sky Dome Shader (smooth zenith -> mid -> horizon + celestial scattering)
  const skyGeo = trackGeo(new THREE.SphereGeometry(360, 28, 20));
  const topCol = new THREE.Color(worldConfig.skyTop);
  const midCol = new THREE.Color(worldConfig.skyMid);
  const horCol = new THREE.Color(worldConfig.skyHorizon);

  // Determine whether this world is a Night/Dusk/Moon-primary sky or a Radiant Sun-primary sky
  const topLum = 0.299 * topCol.r + 0.587 * topCol.g + 0.114 * topCol.b;
  const isNightSky =
    topLum < 0.19 ||
    worldConfig.sceneryStyle === 'cyber' ||
    worldConfig.sceneryStyle === 'cosmic' ||
    worldConfig.sceneryStyle === 'space' ||
    worldConfig.sceneryStyle === 'arcade' ||
    worldConfig.sceneryStyle === 'spooky' ||
    worldConfig.sceneryStyle === 'glacier';

  // Hero celestial position high in the clear upper sky ahead on -Z above clouds & buildings
  const heroCelestialDir = new THREE.Vector3(
    isNightSky ? -0.24 : 0.22,
    isNightSky ? 0.34 : 0.31,
    -0.91,
  ).normalize();

  const accentCol = new THREE.Color(worldConfig.accentHex);
  const skyScatterCol = isNightSky
    ? new THREE.Color(0x93c5fd).lerp(accentCol, 0.28)
    : new THREE.Color(0xffe4a1).lerp(new THREE.Color(worldConfig.sunColor), 0.45);

  const skyUniforms = {
    uTopColor: { value: topCol },
    uMidColor: { value: midCol },
    uHorizonColor: { value: horCol },
    uScatterColor: { value: skyScatterCol },
    uCelestialDir: { value: heroCelestialDir },
    uScatterStrength: { value: isNightSky ? 0.34 : 0.46 },
    uIsNight: { value: isNightSky ? 1.0 : 0.0 },
    uTime: { value: 0 },
  };
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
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
        uniform vec3 uScatterColor;
        uniform vec3 uCelestialDir;
        uniform float uScatterStrength;
        uniform float uIsNight;
        uniform float uTime;
        varying vec3 vWorldDir;
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y, -0.15, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.04, 0.24, h));
          col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
          float glow = pow(max(dot(d, normalize(uCelestialDir)), 0.0), 6.0);
          float tight = pow(max(dot(d, normalize(uCelestialDir)), 0.0), 42.0);
          col += uScatterColor * (glow * uScatterStrength + tight * 0.55);
          // Parkour-Challenge style circular twinkling GLSL stars (zero boxy pixels!)
          if (uIsNight > 0.5 && d.y > 0.04) {
            vec2 starGrid = d.xz / max(0.24, d.y + 0.35) * 32.0;
            vec2 cell = floor(starGrid);
            vec2 f = fract(starGrid) - 0.5;
            float rnd = hash(cell);
            if (rnd > 0.962) {
              vec2 off = vec2(hash(cell + 13.7), hash(cell + 29.3)) - 0.5;
              float dist = length(f - off * 0.45);
              float core = smoothstep(0.11, 0.015, dist);
              float tw = 0.55 + 0.45 * sin(uTime * 2.4 + rnd * 90.0);
              col += vec3(0.95, 0.94, 1.0) * core * tw * smoothstep(0.04, 0.24, d.y);
            }
          }
          // Soft horizon atmospheric haze band
          float band = exp(-abs(h) * 10.0) * 0.22;
          col = mix(col, uHorizonColor, band);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  worldGroup.add(skyDome);

  // Stylized World-Unique Sky Elements (8 distinct sky locations across worlds!)
  const cloudsGroup = new THREE.Group();
  const skyVariantIndex = (() => {
    const s = worldConfig.sceneryStyle;
    if (s === 'cosmic' || s === 'space' || s === 'arcade') return 6; // orbital_planet
    if (s === 'glacier' || s === 'spooky') return 3; // aurora_night
    if (s === 'sakura' || s === 'temple') return 4; // lantern_festival
    if (s === 'nature' || s === 'ocean') return 5; // soaring_flock
    if (s === 'candy' || s === 'toy') return 0; // golden_balloons
    if (s === 'desert' || s === 'volcano') return 7; // sunset_mesa
    if (s === 'castle' || s === 'origami') return 1; // floating_islands
    return ((worldConfig.id - 1) * 3 + 2) % 8;
  })();

  const puffGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const skyLanterns: THREE.Mesh[] = [];
  const skyBirds: THREE.Group[] = [];
  let auroraMesh: THREE.Mesh | null = null;
  let planetGroup: THREE.Group | null = null;
  let sunRaySprite: THREE.Sprite | null = null;
  let starFieldMat: THREE.PointsMaterial | null = null;

  // Helper: procedural radial glow halo sprite texture (zero external assets!)
  const createdSkyTextures: THREE.CanvasTexture[] = [];
  const makeGlowTex = (innerHex: string, midHex: string, withRays = false): THREE.CanvasTexture => {
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!cv) {
      const dummy = new THREE.CanvasTexture({ width: 1, height: 1 } as HTMLCanvasElement);
      createdSkyTextures.push(dummy);
      return dummy;
    }
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
      const cx = 128;
      const cy = 128;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 126);
      grad.addColorStop(0, innerHex);
      grad.addColorStop(0.24, midHex);
      grad.addColorStop(0.55, withRays ? 'rgba(255,214,102,0.18)' : 'rgba(186,230,253,0.14)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      if (withRays) {
        ctx.save();
        ctx.translate(cx, cy);
        for (let r = 0; r < 12; r++) {
          ctx.rotate((Math.PI * 2) / 12);
          const rayGrad = ctx.createLinearGradient(0, 0, 0, 126);
          rayGrad.addColorStop(0, 'rgba(255,250,210,0.42)');
          rayGrad.addColorStop(0.45, 'rgba(253,224,71,0.16)');
          rayGrad.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(-6, 12);
          ctx.lineTo(6, 12);
          ctx.lineTo(18, 126);
          ctx.lineTo(-18, 126);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    createdSkyTextures.push(tex);
    return tex;
  };

  // Helper: procedural luminous cratered Moon texture
  const makeMoonTex = (crescent = false): THREE.CanvasTexture => {
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!cv) {
      const dummy = new THREE.CanvasTexture({ width: 1, height: 1 } as HTMLCanvasElement);
      createdSkyTextures.push(dummy);
      return dummy;
    }
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 256);
      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 128, 114, 0, Math.PI * 2);
      ctx.clip();

      const discGrad = ctx.createRadialGradient(104, 96, 14, 128, 128, 118);
      discGrad.addColorStop(0, '#ffffff');
      discGrad.addColorStop(0.65, '#f1f5f9');
      discGrad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = discGrad;
      ctx.fillRect(0, 0, 256, 256);

      // Crisp lunar maria & subtle craters for authentic Moon appearance
      const craters = [
        [90, 92, 28, 0.3],
        [156, 108, 34, 0.26],
        [118, 160, 24, 0.32],
        [168, 162, 18, 0.22],
        [78, 148, 16, 0.22],
        [136, 70, 14, 0.2],
        [104, 126, 11, 0.28],
      ];
      for (const [cx, cy, rad, alpha] of craters) {
        const cg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, rad);
        cg.addColorStop(0, `rgba(100,116,139,${alpha})`);
        cg.addColorStop(0.8, `rgba(148,163,184,${alpha * 0.5})`);
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (crescent) {
        // Carve out soft translucent shadow lobe for daytime pale crescent moon
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(166, 112, 96, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.94)';
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    createdSkyTextures.push(tex);
    return tex;
  };

  // Camera-tracked Celestial Group: keeps glowing Sun & Moon ALWAYS prominent high in upper sky!
  const celestialGroup = new THREE.Group();
  celestialGroup.renderOrder = -1;
  worldGroup.add(celestialGroup);

  const celestialDist = 250;
  const heroPos = heroCelestialDir.clone().multiplyScalar(celestialDist);

  // Build Radiant Sun ("rod") — blazing golden sun disc sprite (never flat grey!) + warm corona + rotating rays
  const makeSunDiscTex = (): THREE.CanvasTexture => {
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!cv) {
      const dummy = new THREE.CanvasTexture({ width: 1, height: 1 } as HTMLCanvasElement);
      createdSkyTextures.push(dummy);
      return dummy;
    }
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.48, '#fef08a');
      g.addColorStop(0.76, '#f59e0b');
      g.addColorStop(0.92, 'rgba(249,115,22,0.45)');
      g.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    createdSkyTextures.push(tex);
    return tex;
  };

  const buildSunGroup = (pos: THREE.Vector3, radius: number, raySize: number) => {
    const sg = new THREE.Group();
    sg.position.copy(pos);

    const raysMat = trackMat(
      new THREE.SpriteMaterial({
        map: makeGlowTex('rgba(255,244,180,0.65)', 'rgba(249,115,22,0.34)', true),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    );
    sunRaySprite = new THREE.Sprite(raysMat);
    sunRaySprite.scale.set(raySize, raySize, 1);
    sunRaySprite.renderOrder = -3;
    sg.add(sunRaySprite);

    const coronaMat = trackMat(
      new THREE.SpriteMaterial({
        map: makeGlowTex('rgba(255,252,200,0.92)', 'rgba(251,146,60,0.52)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    );
    const corona = new THREE.Sprite(coronaMat);
    corona.scale.set(radius * 5.2, radius * 5.2, 1);
    corona.renderOrder = -2;
    sg.add(corona);

    const coreDisc = new THREE.Sprite(
      trackMat(
        new THREE.SpriteMaterial({
          map: makeSunDiscTex(),
          transparent: true,
          depthWrite: false,
          depthTest: true,
          fog: false,
        }),
      ),
    );
    coreDisc.scale.set(radius * 2.55, radius * 2.55, 1);
    coreDisc.renderOrder = -1;
    sg.add(coreDisc);

    return sg;
  };

  // Build Luminous Cratered Moon ("chad") — big hero on night/dusk skies, delicate crescent in daytime!
  const buildMoonSprite = (pos: THREE.Vector3, size: number, crescent: boolean, haloScale: number) => {
    const mg = new THREE.Group();
    mg.position.copy(pos);

    if (!crescent) {
      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: makeGlowTex('rgba(224,242,254,0.68)', 'rgba(147,197,253,0.3)'),
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          depthTest: false,
          fog: false,
        }),
      );
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(size * haloScale, size * haloScale, 1);
      halo.renderOrder = -2;
      mg.add(halo);
    }

    const moonMat = trackMat(
      new THREE.SpriteMaterial({
        map: makeMoonTex(crescent),
        transparent: true,
        opacity: crescent ? 0.88 : 1.0,
        depthWrite: false,
        depthTest: true,
        fog: false,
      }),
    );
    const moonDisc = new THREE.Sprite(moonMat);
    moonDisc.scale.set(size, size, 1);
    moonDisc.renderOrder = -1;
    mg.add(moonDisc);
    return mg;
  };

  if (skyVariantIndex === 6) {
    // Cosmic / Space: Giant Ringed Planet + Luminous Cratered Moon + Twinkling Stars
    planetGroup = new THREE.Group();
    planetGroup.position.set(-72, 74, -245);
    const planetMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: accentCol.clone().lerp(new THREE.Color(0x93c5fd), 0.35),
        fog: false,
      }),
    );
    const planetBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(24, 18, 14)), planetMat);
    planetGroup.add(planetBody);
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfef08a).lerp(accentCol, 0.35),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        fog: false,
      }),
    );
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(31, 46, 32)), ringMat);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.25;
    planetGroup.add(ring);
    celestialGroup.add(planetGroup);
    celestialGroup.add(buildMoonSprite(new THREE.Vector3(68, 86, -240), 34, false, 3.2));
  } else if (isNightSky) {
    // Night / Dusk / Cyber / Glacier: Big Luminous Cratered Moon ("chad") + Soft Glow Halo
    celestialGroup.add(buildMoonSprite(heroPos, 40, false, 3.6));
    if (skyVariantIndex === 3) {
      const auroraMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0x2dd4bf).lerp(new THREE.Color(worldConfig.accentHex), 0.3),
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
          fog: false,
        }),
      );
      auroraMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 34, 16, 1)), auroraMat);
      auroraMesh.position.set(0, 72, -220);
      celestialGroup.add(auroraMesh);
    }
  } else {
    // Daytime / Golden Hour / Sunset: Blazing Radiant Sun ("rod") + Rotating Rays + High Pale Crescent Moon ("chad")!
    celestialGroup.add(buildSunGroup(heroPos, 17, 138));
    celestialGroup.add(
      buildMoonSprite(new THREE.Vector3(-heroPos.x * 1.15, heroPos.y * 1.08, -242), 24, true, 2.2),
    );
    if (skyVariantIndex === 7) {
      const warmSunB = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(9, 14, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xfb923c, fog: false })),
      );
      warmSunB.position.set(heroPos.x - 32, heroPos.y - 12, -258);
      celestialGroup.add(warmSunB);
    }
  }

  // Soft Circular Radial Bokeh Star Accent Dots (matching Parkour Challenge — zero harsh square pixels!)
  let ambientPointsGeo: THREE.BufferGeometry | null = null;
  let ambientPointsCount = 0;
  let ambientPoints: THREE.Points | null = null;
  let finishPortalDisc: THREE.Mesh | null = null;
  const brightAccentCol = accentCol.clone().lerp(new THREE.Color(0xffffff), 0.24);
  const parkourAccentGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: brightAccentCol,
      emissive: accentCol,
      emissiveIntensity: 1.4,
      roughness: 0.16,
      metalness: 0.25,
    }),
  );
  const parkourDeckTrimGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.045, 1));
  const parkourCapRailGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.1, 1));
  const parkourDashGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: brightAccentCol,
      transparent: true,
      opacity: isNightSky ? 0.55 : 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const parkourDashBarGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.025, 1.35));
  const slideWarnChevronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff9f1c,
      emissive: 0xff8a1c,
      emissiveIntensity: 1.15,
      roughness: 0.22,
    }),
  );
  const slideWarnChevronGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.42, 3));
  slideWarnChevronGeo.rotateX(Math.PI);

  // Soft radial bokeh particle field drifting across the race corridor!
  if (typeof document !== 'undefined') {
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 64;
    pCanvas.height = 64;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      const pGrad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
      pGrad.addColorStop(0, 'rgba(255,255,255,1)');
      pGrad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
      pGrad.addColorStop(1, 'rgba(255,255,255,0)');
      pCtx.fillStyle = pGrad;
      pCtx.fillRect(0, 0, 64, 64);
    }
    const pTex = new THREE.CanvasTexture(pCanvas);
    pTex.colorSpace = THREE.SRGBColorSpace;
    createdSkyTextures.push(pTex);

    ambientPointsCount = 150;
    const pPos = new Float32Array(ambientPointsCount * 3);
    for (let i = 0; i < ambientPointsCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 68;
      pPos[i * 3 + 1] = -2 + Math.random() * 24;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    ambientPointsGeo = trackGeo(new THREE.BufferGeometry());
    ambientPointsGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const ambientMat = trackMat(
      new THREE.PointsMaterial({
        color: isNightSky
          ? accentCol.clone().lerp(new THREE.Color(0xffffff), 0.35)
          : new THREE.Color(0xfff3b0).lerp(accentCol, 0.25),
        map: pTex,
        size: isNightSky ? 0.72 : 0.62,
        transparent: true,
        opacity: isNightSky ? 0.85 : 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ambientPoints = new THREE.Points(ambientPointsGeo, ambientMat);
    ambientPoints.frustumCulled = false;
    worldGroup.add(ambientPoints);

    // Extra twinkling bokeh stars around moon/sky on night/lantern skies (zero square pixels!)
    if (!isNightSky && (skyVariantIndex === 3 || skyVariantIndex === 4 || skyVariantIndex === 6)) {
      const STAR_COUNT = 120;
      const starPositions = new Float32Array(STAR_COUNT * 3);
      for (let si = 0; si < STAR_COUNT; si++) {
        const ang = (si * 2.39996) % (Math.PI * 2);
        const r = 190 + (si % 6) * 20;
        starPositions[si * 3] = Math.cos(ang) * r;
        starPositions[si * 3 + 1] = 28 + ((si * 19) % 120);
        starPositions[si * 3 + 2] = Math.sin(ang) * r;
      }
      const starGeo = trackGeo(new THREE.BufferGeometry());
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starFieldMat = trackMat(
        new THREE.PointsMaterial({
          color: 0xf8fafc,
          map: pTex,
          size: 3.6,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      );
      celestialGroup.add(new THREE.Points(starGeo, starFieldMat));
    }
  }

  // Soft Painterly Radial Billowing Clouds (zero flat polygon blobs!)
  const makeSoftCloudTex = (): THREE.CanvasTexture => {
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!cv) {
      const dummy = new THREE.CanvasTexture({ width: 1, height: 1 } as HTMLCanvasElement);
      createdSkyTextures.push(dummy);
      return dummy;
    }
    cv.width = 512;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    if (ctx) {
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
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    createdSkyTextures.push(tex);
    return tex;
  };
  const softCloudTex = makeSoftCloudTex();
  const cloudCount = skyVariantIndex === 3 || skyVariantIndex === 6 ? 7 : 12;
  for (let c = 0; c < cloudCount; c++) {
    const angle = (c / cloudCount) * Math.PI * 2;
    const radius = 122 + (c % 3) * 48;
    const cMat = trackMat(
      new THREE.SpriteMaterial({
        map: softCloudTex,
        color: worldConfig.cloudColor,
        transparent: true,
        opacity: isNightSky ? 0.42 : 0.78,
        depthWrite: false,
        fog: false,
      }),
    );
    const sp = new THREE.Sprite(cMat);
    const sW = (skyVariantIndex === 7 ? 42 : 34) + (c % 4) * 10;
    const sH = sW * (skyVariantIndex === 7 ? 0.36 : 0.48);
    sp.scale.set(sW, sH, 1);
    sp.position.set(
      28 + Math.cos(angle) * radius,
      36 + (c % 4) * 10,
      -95 + Math.sin(angle) * radius,
    );
    cloudsGroup.add(sp);
  }

  // Signature Animated Sky Props for each sky location!
  if (skyVariantIndex === 0) {
    // Hot Air Balloons
    const balloonColors = [0xef4444, 0xfacc15, 0x38bdf8, 0xf97316, 0xa855f7, 0x10b981];
    const envelopeGeo = trackGeo(new THREE.SphereGeometry(5.5, 12, 10));
    const basketGeo = trackGeo(new THREE.BoxGeometry(2.1, 1.8, 2.1));
    const basketMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x78350f, fog: false }));
    for (let bi = 0; bi < 8; bi++) {
      const ang = (bi / 8) * Math.PI * 2 + 0.3;
      const dist = 105 + (bi % 3) * 35;
      const g = new THREE.Group();
      g.position.set(20 + Math.cos(ang) * dist, 34 + (bi % 4) * 11, -110 + Math.sin(ang) * dist);
      const env = new THREE.Mesh(
        envelopeGeo,
        trackMat(new THREE.MeshBasicMaterial({ color: balloonColors[bi % balloonColors.length], fog: false })),
      );
      env.scale.set(1, 1.24, 1);
      g.add(env);
      const basket = new THREE.Mesh(basketGeo, basketMat);
      basket.position.y = -8.6;
      g.add(basket);
      cloudsGroup.add(g);
    }
  } else if (skyVariantIndex === 1) {
    // Floating Sky Islands
    const rockGeo = trackGeo(new THREE.ConeGeometry(8.5, 14, 7));
    const capGeo = trackGeo(new THREE.CylinderGeometry(8.8, 8.2, 2.4, 7));
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92, flatShading: true, fog: false }));
    const grassCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85, flatShading: true, fog: false }));
    for (let ii = 0; ii < 6; ii++) {
      const ang = (ii / 6) * Math.PI * 2 + 0.4;
      const dist = 120 + (ii % 2) * 38;
      const island = new THREE.Group();
      island.position.set(20 + Math.cos(ang) * dist, 38 + (ii % 3) * 12, -115 + Math.sin(ang) * dist);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.rotation.x = Math.PI;
      rock.position.y = -7;
      island.add(rock);
      const cap = new THREE.Mesh(capGeo, grassCapMat);
      cap.position.y = 1.0;
      island.add(cap);
      cloudsGroup.add(island);
    }
  } else if (skyVariantIndex === 2) {
    // Retro-Futuristic Sky Airships / Blimps
    const hullGeo = trackGeo(new THREE.SphereGeometry(5.5, 14, 10));
    const finGeo = trackGeo(new THREE.BoxGeometry(0.9, 5.2, 6.2));
    const blimpMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25, fog: false }));
    const blimpTrimMat = trackMat(new THREE.MeshBasicMaterial({ color: accentCol, fog: false }));
    for (let ai = 0; ai < 4; ai++) {
      const ang = (ai / 4) * Math.PI * 2 + 0.5;
      const blimp = new THREE.Group();
      blimp.position.set(25 + Math.cos(ang) * 128, 46 + (ai % 2) * 14, -110 + Math.sin(ang) * 128);
      blimp.rotation.y = ang + Math.PI * 0.5;
      const hull = new THREE.Mesh(hullGeo, blimpMat);
      hull.scale.set(0.85, 0.85, 2.35);
      blimp.add(hull);
      const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.4, 2.2)), blimpTrimMat);
      stripe.position.y = -5.2;
      blimp.add(stripe);
      const fin = new THREE.Mesh(finGeo, blimpTrimMat);
      fin.position.set(0, 0, -11);
      blimp.add(fin);
      cloudsGroup.add(blimp);
    }
  } else if (skyVariantIndex === 4) {
    // Floating Glowing Sky Lanterns
    const lanternGeo = trackGeo(new THREE.CylinderGeometry(1.15, 0.82, 2.2, 7));
    const lanternMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92, fog: false }),
    );
    for (let li = 0; li < 22; li++) {
      const ang = (li / 22) * Math.PI * 2;
      const dist = 70 + (li % 4) * 28;
      const m = new THREE.Mesh(lanternGeo, lanternMat);
      m.position.set(Math.cos(ang) * dist, 18 + ((li * 9) % 44), -110 + Math.sin(ang) * dist);
      m.userData.baseY = m.position.y;
      m.userData.phase = li * 0.7;
      skyLanterns.push(m);
      cloudsGroup.add(m);
    }
  } else if (skyVariantIndex === 5) {
    // Soaring V-Formation Bird Flock
    const wingGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.22, 0.9));
    const birdMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a, fog: false }));
    for (let fi = 0; fi < 10; fi++) {
      const bird = new THREE.Group();
      const side = fi % 2 === 0 ? 1 : -1;
      const row = Math.ceil(fi / 2);
      bird.position.set(side * row * 6.5 - 10, 44 + (fi % 3) * 4.5, -105 - row * 4.5);
      const wingL = new THREE.Mesh(wingGeo, birdMat);
      wingL.position.x = -1.6;
      wingL.rotation.z = 0.25;
      const wingR = new THREE.Mesh(wingGeo, birdMat);
      wingR.position.x = 1.6;
      wingR.rotation.z = -0.25;
      bird.add(wingL, wingR);
      bird.userData.wingL = wingL;
      bird.userData.wingR = wingR;
      bird.userData.phase = fi * 0.6;
      skyBirds.push(bird);
      cloudsGroup.add(bird);
    }
  }
  worldGroup.add(cloudsGroup);

  const isAdventure = Boolean(track.isSoloParkour);
  const soloWorld = isAdventure ? getSoloChaseWorld(worldConfig.id) : null;

  // Shared Themed PBR Materials — tuned per deckPattern for authentic AAA surface sheen & grit!
  const deckRoughness = isAdventure
    ? 0.88
    : worldConfig.deckPattern === 'ice'
      ? 0.18
      : worldConfig.deckPattern === 'glass'
        ? 0.16
        : worldConfig.deckPattern === 'neon'
          ? 0.3
          : worldConfig.deckPattern === 'asphalt'
            ? 0.82
            : worldConfig.deckPattern === 'stone' || worldConfig.deckPattern === 'sand'
              ? 0.88
              : 0.72;
  const deckMetalness = isAdventure
    ? 0.02
    : worldConfig.deckPattern === 'glass'
      ? 0.42
      : worldConfig.deckPattern === 'neon'
        ? 0.24
        : worldConfig.deckPattern === 'ice'
          ? 0.16
          : 0.05;
  const deckBumpScale = isAdventure
    ? 0.12
    : worldConfig.deckPattern === 'stone'
      ? 0.16
      : worldConfig.deckPattern === 'asphalt'
        ? 0.13
        : worldConfig.deckPattern === 'wood'
          ? 0.14
          : worldConfig.deckPattern === 'glass' || worldConfig.deckPattern === 'ice'
            ? 0.04
            : 0.08;
  const deckBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isAdventure ? 0xd9cfbe : 0xeef2f7,
      map: textures.rooftopDeck,
      bumpMap: textures.rooftopBump,
      bumpScale: deckBumpScale,
      roughness: deckRoughness,
      metalness: deckMetalness,
      envMapIntensity:
        worldConfig.deckPattern === 'glass' || worldConfig.deckPattern === 'ice' || worldConfig.deckPattern === 'neon'
          ? 1.35
          : 0.85,
    }),
  );
  const groundedWallMat = soloWorld
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: soloWorld.wallColor,
          map: textures.buildingFacades[0],
          bumpMap: textures.rooftopBump,
          bumpScale: 0.06,
          roughness: 0.88,
          metalness: 0.03,
        }),
      )
    : null;
  const groundedBlockSideMat = soloWorld
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: soloWorld.blockPrimary,
          map: textures.buildingFacades[0],
          bumpMap: textures.rooftopBump,
          bumpScale: 0.07,
          roughness: 0.9,
          metalness: 0.03,
        }),
      )
    : null;
  const groundedWetBaseMat = soloWorld
    ? trackMat(
        new THREE.MeshStandardMaterial({
          color: soloWorld.blockWetColor,
          roughness: 0.52,
          metalness: 0.08,
        }),
      )
    : null;
  let shallowWaterMat: THREE.MeshStandardMaterial | null = null;
  const parapetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: worldConfig.parapetColor,
      roughness: 0.68,
      metalness: 0.06,
    }),
  );
  const parapetCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: worldConfig.parapetCapColor,
      roughness: 0.48,
      metalness: 0.1,
    }),
  );
  const woodBridgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodPlank,
      roughness: 0.8,
      metalness: 0.04,
    }),
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: worldConfig.bridgeAccent,
      roughness: 0.84,
      metalness: 0.05,
    }),
  );
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.72,
    }),
  );
  const hazardPipeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.hazardPipe,
      roughness: 0.42,
      metalness: 0.18,
    }),
  );
  const acBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.acUnitMetal,
      roughness: 0.36,
      metalness: 0.56,
    }),
  );
  const acAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: worldConfig.acAccent,
      roughness: 0.42,
      metalness: 0.25,
    }),
  );
  const acGrilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.65,
    }),
  );
  const acCopperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.26,
      metalness: 0.82,
    }),
  );
  const rebarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      roughness: 0.72,
      metalness: 0.58,
    }),
  );
  const speedRampMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.speedRamp,
      emissive: 0x06b6d4,
      emissiveMap: textures.speedRamp,
      emissiveIntensity: 0.92,
      roughness: 0.3,
      metalness: 0.28,
    }),
  );
  const rampGlowRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.05,
      roughness: 0.22,
      metalness: 0.4,
    }),
  );
  const railingMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.34,
      metalness: 0.74,
    }),
  );
  const beaconRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  );
  const turnInlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.75,
      metalness: 0.04,
    }),
  );

  const buildingMaterials = textures.buildingFacades.map((tex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex,
        roughness: 0.42,
        metalness: 0.36,
      }),
    ),
  );

  // Shared low-poly rooftop edge detail geometries (strictly outside playable lane)
  const edgeRailPostGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.08));
  const edgeRailBarGeo = trackGeo(new THREE.BoxGeometry(0.07, 0.07, 1.0));
  const edgeVentBoxGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.86));
  const edgeAntennaGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.05, 3.6, 5));
  const edgeBeaconGeo = trackGeo(new THREE.SphereGeometry(0.09, 6, 6));

  const SOLO_VISUAL_WIDTH = 9.0;
  const SOLO_WALL_OFFSET = SOLO_VISUAL_WIDTH * 0.5 + 6.9; // 11.4m (used by spillway_dam outer walls)
  const SOLO_EDGE_OFFSET = SOLO_VISUAL_WIDTH * 0.5 + 0.55; // 5.05m (crisp low rail/bollard/curb border outside 9.0m deck)
  const isCornerType = (t: TrackSegment['type'] | undefined) =>
    t === 'corner_left' || t === 'corner_right';

  const soloCorridorStyle = soloWorld?.corridorStyle ?? 'spillway_dam';
  const isOpenCorridor = soloCorridorStyle !== 'spillway_dam';
  const soloLampMat =
    soloWorld && (soloCorridorStyle === 'open_highway_rails' || soloCorridorStyle === 'industrial_yard' || soloCorridorStyle === 'ancient_ruins')
      ? trackMat(
          new THREE.MeshBasicMaterial({
            color: soloCorridorStyle === 'ancient_ruins' ? 0xff9f43 : 0xffe8a3,
          }),
        )
      : null;
  const soloIceRailMat =
    soloWorld && soloCorridorStyle === 'glacier_ice_pass'
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xcbeeff,
            emissive: 0x1e6b9e,
            emissiveIntensity: 0.16,
            roughness: 0.18,
            metalness: 0.12,
            transparent: true,
            opacity: 0.88,
          }),
        )
      : null;
  const soloMesaMat =
    soloWorld && soloCorridorStyle === 'desert_mesa'
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: soloWorld.blockPrimary === 0x57534e ? 0x6b5d52 : 0xc86d42,
            roughness: 0.9,
            metalness: 0.02,
            flatShading: true,
          }),
        )
      : null;
  const soloHedgeMat =
    soloWorld && soloCorridorStyle === 'forest_valley'
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x3f7d3a,
            roughness: 0.92,
            metalness: 0.0,
          }),
        )
      : null;
  const soloMarbleMat =
    soloWorld && soloCorridorStyle === 'ancient_ruins'
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xe6dfd1,
            roughness: 0.72,
            metalness: 0.04,
          }),
        )
      : null;
  const soloGoldCapMat =
    soloWorld && soloCorridorStyle === 'harbor_boardwalk'
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xd4a34c,
            roughness: 0.3,
            metalness: 0.75,
          }),
        )
      : null;
  const soloDamCapMat =
    soloWorld && soloCorridorStyle === 'spillway_dam'
      ? trackMat(
          new THREE.MeshStandardMaterial({
            color: soloWorld.wallTrimColor,
            roughness: 0.8,
            metalness: 0.05,
          }),
        )
      : null;

  // Shared micro-geometries for open corridor borders
  const borderPostGeo = trackGeo(new THREE.BoxGeometry(0.16, 1.35, 0.16));
  const lampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 7));
  const lampArmGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.12, 0.12));
  const lampHeadGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.18, 0.32));
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 1.15, 8));
  const bollardCapGeo = trackGeo(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 8));
  const crystalBorderGeo = trackGeo(new THREE.ConeGeometry(0.55, 2.75, 5));
  const columnShaftGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 4.4, 8));
  const columnCapGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.32, 1.06));
  const columnBrokenGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.44, 2.15, 8));
  const brazierBowlGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.24, 0.34, 8));
  const brazierFlameGeo = trackGeo(new THREE.ConeGeometry(0.26, 0.52, 6));
  const cairnBaseGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.78, 1.45, 6));
  const cairnTopGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.52, 0.95, 6));

  /**
   * Builds one side of the Solo Adventure corridor border inside `parent`.
   * Replaces the single repetitive canyon retaining wall with 8 distinct, open-air
   * world architectures matched to `soloWorld.corridorStyle`.
   */
  const addSoloCorridorBorder = (
    parent: THREE.Object3D,
    borderLen: number,
    side: -1 | 1,
    centerZ = 0,
    wallHeight = 11.4,
    includeDetails = true,
  ) => {
    if (!soloWorld || !groundedWallMat || borderLen <= 0.2) return;

    if (soloCorridorStyle === 'spillway_dam') {
      const wallGeo = trackGeo(new THREE.BoxGeometry(2.4, wallHeight, borderLen));
      const wall = new THREE.Mesh(wallGeo, groundedWallMat);
      wall.position.set(side * SOLO_WALL_OFFSET, wallHeight * 0.5 - 1.95, centerZ);
      wall.rotation.z = -side * 0.25;
      wall.receiveShadow = true;
      wall.castShadow = true;
      parent.add(wall);
      if (soloDamCapMat) {
        const cap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.8, 0.45, borderLen)),
          soloDamCapMat,
        );
        const topOffset = Math.sin(0.25) * (wallHeight * 0.5);
        cap.position.set(side * (SOLO_WALL_OFFSET + topOffset), wallHeight - 1.92, centerZ);
        parent.add(cap);
      }
      return;
    }

    const bx = side * SOLO_EDGE_OFFSET;

    if (soloCorridorStyle === 'open_highway_rails') {
      // Sleek double-beam steel highway guardrail + spaced glowing street lamps
      const railGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.22, borderLen));
      for (const ry of [0.58, 0.98]) {
        const rail = new THREE.Mesh(railGeo, steelMat);
        rail.position.set(bx, ry, centerZ);
        rail.castShadow = true;
        parent.add(rail);
      }
      if (includeDetails) {
        const step = 6.0;
        const count = Math.max(1, Math.floor(borderLen / step));
        for (let k = 0; k <= count; k++) {
          const pz = centerZ - borderLen * 0.5 + (k / count) * borderLen;
          const post = new THREE.Mesh(borderPostGeo, steelMat);
          post.position.set(bx + side * 0.08, 0.45, pz);
          parent.add(post);
          if (k % 2 === 1 && borderLen >= 8 && soloLampMat) {
            const pole = new THREE.Mesh(lampPoleGeo, steelMat);
            pole.position.set(bx + side * 0.45, 2.5, pz);
            parent.add(pole);
            const arm = new THREE.Mesh(lampArmGeo, steelMat);
            arm.position.set(bx - side * 0.06, 5.05, pz);
            parent.add(arm);
            const head = new THREE.Mesh(lampHeadGeo, soloLampMat);
            head.position.set(bx - side * 0.55, 4.94, pz);
            parent.add(head);
          }
        }
      }
      return;
    }

    if (soloCorridorStyle === 'forest_valley') {
      // Low mossy earth bank + rustic split-rail timber fence (100% open forest vista)
      const berm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 0.62, borderLen)),
        soloHedgeMat ?? groundedWallMat,
      );
      berm.position.set(bx + side * 0.48, 0.08, centerZ);
      berm.receiveShadow = true;
      parent.add(berm);

      const railGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.14, borderLen));
      for (const ry of [0.68, 1.15]) {
        const rail = new THREE.Mesh(railGeo, woodBridgeMat);
        rail.position.set(bx, ry, centerZ);
        parent.add(rail);
      }
      if (includeDetails) {
        const count = Math.max(1, Math.floor(borderLen / 5.5));
        for (let k = 0; k <= count; k++) {
          const pz = centerZ - borderLen * 0.5 + (k / count) * borderLen;
          const post = new THREE.Mesh(borderPostGeo, darkWoodMat);
          post.position.set(bx, 0.62, pz);
          post.castShadow = true;
          parent.add(post);
        }
      }
      return;
    }

    if (soloCorridorStyle === 'desert_mesa') {
      // Low warm terracotta sandstone curb + spaced eroded sandstone cairn markers
      const curb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 0.78, borderLen)),
        soloMesaMat ?? groundedWallMat,
      );
      curb.position.set(bx + side * 0.25, 0.2, centerZ);
      curb.receiveShadow = true;
      curb.castShadow = true;
      parent.add(curb);
      if (includeDetails && borderLen >= 6) {
        const count = Math.max(1, Math.floor(borderLen / 9.5));
        for (let k = 0; k < count; k++) {
          const pz = centerZ - borderLen * 0.5 + ((k + 0.5) / count) * borderLen;
          const base = new THREE.Mesh(cairnBaseGeo, soloMesaMat ?? groundedWallMat);
          base.position.set(bx + side * 0.65, 0.85, pz);
          base.rotation.y = k * 0.8;
          base.castShadow = true;
          parent.add(base);
          const cap = new THREE.Mesh(cairnTopGeo, soloMesaMat ?? groundedWallMat);
          cap.position.set(bx + side * 0.65, 1.98, pz);
          cap.rotation.y = k * 1.4;
          parent.add(cap);
        }
      }
      return;
    }

    if (soloCorridorStyle === 'harbor_boardwalk') {
      // Open wooden dock curb + brass-capped bollards & draped hemp ropes (wide ocean view!)
      const stringer = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.55, 0.36, borderLen)),
        darkWoodMat,
      );
      stringer.position.set(bx, 0.14, centerZ);
      parent.add(stringer);
      const ropeGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, borderLen, 6));
      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(bx, 0.86, centerZ);
      parent.add(rope);
      if (includeDetails) {
        const count = Math.max(1, Math.floor(borderLen / 5.5));
        for (let k = 0; k <= count; k++) {
          const pz = centerZ - borderLen * 0.5 + (k / count) * borderLen;
          const bollard = new THREE.Mesh(bollardGeo, darkWoodMat);
          bollard.position.set(bx, 0.55, pz);
          bollard.castShadow = true;
          parent.add(bollard);
          if (soloGoldCapMat) {
            const cap = new THREE.Mesh(bollardCapGeo, soloGoldCapMat);
            cap.position.set(bx, 1.15, pz);
            parent.add(cap);
          }
        }
      }
      return;
    }

    if (soloCorridorStyle === 'industrial_yard') {
      // Hazard-striped concrete jersey barrier + tall steel gantry floodlight poles
      const barrier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.92, borderLen)),
        groundedBlockSideMat ?? groundedWallMat,
      );
      barrier.position.set(bx + side * 0.12, 0.34, centerZ);
      barrier.castShadow = true;
      barrier.receiveShadow = true;
      parent.add(barrier);
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.72, 0.22, borderLen)),
        hazardPipeMat,
      );
      stripe.position.set(bx + side * 0.12, 0.88, centerZ);
      parent.add(stripe);
      if (includeDetails && borderLen >= 9 && soloLampMat) {
        const count = Math.max(1, Math.floor(borderLen / 12));
        for (let k = 0; k < count; k++) {
          const pz = centerZ - borderLen * 0.5 + ((k + 0.5) / count) * borderLen;
          const pole = new THREE.Mesh(lampPoleGeo, steelMat);
          pole.scale.set(1.25, 1.08, 1.25);
          pole.position.set(bx + side * 0.52, 2.8, pz);
          parent.add(pole);
          const head = new THREE.Mesh(lampHeadGeo, soloLampMat);
          head.scale.set(1.4, 1.3, 1.8);
          head.position.set(bx + side * 0.18, 5.5, pz);
          parent.add(head);
        }
      }
      return;
    }

    if (soloCorridorStyle === 'glacier_ice_pass') {
      // Frosted snow parapet + translucent crystalline ice spires flanking the road
      const frostBank = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.92, 0.82, borderLen)),
        soloIceRailMat ?? groundedWallMat,
      );
      frostBank.position.set(bx + side * 0.22, 0.26, centerZ);
      parent.add(frostBank);
      if (includeDetails && borderLen >= 5 && soloIceRailMat) {
        const count = Math.max(1, Math.floor(borderLen / 7.5));
        for (let k = 0; k < count; k++) {
          const pz = centerZ - borderLen * 0.5 + ((k + 0.5) / count) * borderLen;
          const spire = new THREE.Mesh(crystalBorderGeo, soloIceRailMat);
          const sc = 0.78 + ((k * 17 + (side > 0 ? 5 : 2)) % 5) * 0.14;
          spire.scale.set(sc, sc, sc);
          spire.position.set(bx + side * 0.75, 1.25 * sc, pz);
          spire.rotation.set((k % 2 === 0 ? 0.12 : -0.1), k * 0.9, -side * 0.18);
          parent.add(spire);
        }
      }
      return;
    }

    // ancient_ruins: carved low marble balustrade + periodic fluted temple columns & glowing braziers
    const balustrade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.72, 0.74, borderLen)),
      soloMarbleMat ?? groundedWallMat,
    );
    balustrade.position.set(bx + side * 0.12, 0.26, centerZ);
    balustrade.receiveShadow = true;
    parent.add(balustrade);
    const coping = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.92, 0.18, borderLen)),
      soloMarbleMat ?? groundedWallMat,
    );
    coping.position.set(bx + side * 0.12, 0.72, centerZ);
    parent.add(coping);
    if (includeDetails && borderLen >= 7) {
      const count = Math.max(1, Math.floor(borderLen / 10));
      for (let k = 0; k < count; k++) {
        const pz = centerZ - borderLen * 0.5 + ((k + 0.5) / count) * borderLen;
        const intact = (k + (side > 0 ? 1 : 0)) % 3 !== 0;
        if (intact) {
          const shaft = new THREE.Mesh(columnShaftGeo, soloMarbleMat ?? groundedWallMat);
          shaft.position.set(bx + side * 0.65, 2.25, pz);
          shaft.castShadow = true;
          parent.add(shaft);
          const cap = new THREE.Mesh(columnCapGeo, soloMarbleMat ?? groundedWallMat);
          cap.position.set(bx + side * 0.65, 4.55, pz);
          parent.add(cap);
          if (soloLampMat && k % 2 === 0) {
            const bowl = new THREE.Mesh(brazierBowlGeo, steelMat);
            bowl.position.set(bx + side * 0.65, 4.86, pz);
            parent.add(bowl);
            const flame = new THREE.Mesh(brazierFlameGeo, soloLampMat);
            flame.position.set(bx + side * 0.65, 5.26, pz);
            parent.add(flame);
          }
        } else {
          const stub = new THREE.Mesh(columnBrokenGeo, soloMarbleMat ?? groundedWallMat);
          stub.position.set(bx + side * 0.65, 1.15, pz);
          stub.castShadow = true;
          parent.add(stub);
        }
      }
    }
  };

  const addStraightRooftopSpan = (
    seg: TrackSegment,
    sStart: number,
    sEnd: number,
    facadeIdx: number,
  ) => {
    const spanLen = sEnd - sStart;
    if (spanLen <= 0.2) return;
    const midS = (sStart + sEnd) * 0.5;
    const pose = sampleSegment(seg, midS, 0);
    const prevSeg = seg.index > 0 ? track.segments[seg.index - 1] : undefined;
    const nextSeg = seg.index < track.segments.length - 1 ? track.segments[seg.index + 1] : undefined;
    const touchesPrevCorner = sStart <= 0.05 && isCornerType(prevSeg?.type);
    const touchesNextCorner = sEnd >= seg.length - 0.05 && isCornerType(nextSeg?.type);

    const spanGroup = new THREE.Group();
    spanGroup.position.set(pose.x, pose.y, pose.z);
    spanGroup.rotation.y = seg.startYaw;

    if (isAdventure && soloWorld && groundedWallMat && groundedBlockSideMat && groundedWetBaseMat) {
      // Grounded outdoor concrete/stone parkour course sitting flush in shallow water/basin (y = -1.85..0)
      const slabHeight = 1.85;
      const visualSlabW = SOLO_VISUAL_WIDTH;
      const topSlab = new THREE.Mesh(
        trackGeo(makeTiledBoxGeometry(visualSlabW, 0.36, spanLen, Math.max(1, spanLen / 7.5))),
        deckBaseMat,
      );
      topSlab.position.set(0, -0.18, 0);
      topSlab.castShadow = true;
      topSlab.receiveShadow = true;
      spanGroup.add(topSlab);

      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(visualSlabW - 0.12, slabHeight - 0.36, spanLen)),
        groundedBlockSideMat,
      );
      plinth.position.set(0, -0.36 - (slabHeight - 0.36) * 0.5, 0);
      plinth.receiveShadow = true;
      spanGroup.add(plinth);

      // Dark damp waterline stain (stopped 0.02m above y=-1.85 cityGround to prevent Z-fighting)
      if (soloWorld.hasWater) {
        const wetSkirt = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(visualSlabW + 0.05, 0.76, spanLen)),
          groundedWetBaseMat,
        );
        wetSkirt.position.set(0, -1.45, 0);
        spanGroup.add(wetSkirt);
      }

      // Trackside corridor border (8 distinct open-air & architectural styles per world)
      const wallTrimStart = touchesPrevCorner ? 0.65 : 0;
      const wallTrimEnd = touchesNextCorner ? 0.65 : 0;
      const wallLen = Math.max(0.4, spanLen - wallTrimStart - wallTrimEnd);
      const wallCenterZ = (wallTrimStart - wallTrimEnd) * 0.5;
      const wallHeight = soloWorld.groundTheme === 'park_grass' ? 5.2 : 11.4;
      const baffleGeo = trackGeo(new THREE.BoxGeometry(1.75, 2.15, 2.05));
      const baffleTopGeo = trackGeo(new THREE.BoxGeometry(1.82, 0.26, 2.12));
      const baffleWetGeo = trackGeo(new THREE.BoxGeometry(1.84, 0.88, 2.14));

      for (const side of [-1, 1] as const) {
        addSoloCorridorBorder(spanGroup, wallLen, side, wallCenterZ, wallHeight, true);

        // Glowing modern Parkour edge energy trim & forward lane speed dashes
        const deckGlowTrim = new THREE.Mesh(parkourDeckTrimGeo, parkourAccentGlowMat);
        deckGlowTrim.scale.set(1, 1, spanLen);
        deckGlowTrim.position.set(side * (visualSlabW * 0.5 - 0.14), 0.024, 0);
        spanGroup.add(deckGlowTrim);

        const dashCount = Math.floor(spanLen / 9);
        for (let di = 0; di < dashCount; di++) {
          const dz = -spanLen * 0.5 + 4.5 + di * 9;
          const dash = new THREE.Mesh(parkourDashBarGeo, parkourDashGlowMat);
          dash.position.set(side * (visualSlabW * 0.175), 0.022, dz);
          spanGroup.add(dash);
        }

        // Weathered spillway baffle blocks strictly on spillway_dam worlds
        if (!isOpenCorridor) {
          const step = 7.8;
          const bzMin = -spanLen * 0.5 + (touchesPrevCorner ? 5.2 : 3.2);
          const bzMax = spanLen * 0.5 - (touchesNextCorner ? 5.2 : 2.6);
          for (let bz = bzMin; bz <= bzMax; bz += step) {
            const bx = side * (visualSlabW * 0.5 + 1.85);
            const blockHScale =
              0.85 + (((Math.abs(Math.round(bz + sStart)) * 17 + (side > 0 ? 3 : 1)) % 5) * 0.14);
            const baffle = new THREE.Mesh(baffleGeo, groundedBlockSideMat);
            baffle.scale.set(1, blockHScale, 1);
            baffle.position.set(bx, -1.85 + 1.075 * blockHScale, bz);
            baffle.castShadow = true;
            baffle.receiveShadow = true;
            spanGroup.add(baffle);

            const bTop = new THREE.Mesh(baffleTopGeo, deckBaseMat);
            bTop.position.set(bx, -1.85 + 2.15 * blockHScale, bz);
            bTop.receiveShadow = true;
            spanGroup.add(bTop);

            if (soloWorld.hasWater) {
              const bWet = new THREE.Mesh(baffleWetGeo, groundedWetBaseMat);
              bWet.position.set(bx, -1.38, bz);
              spanGroup.add(bWet);
            }
          }
        }
      }

      worldGroup.add(spanGroup);
      return;
    }

    const topSlab = new THREE.Mesh(
      trackGeo(makeTiledBoxGeometry(seg.width, 0.5, spanLen, Math.max(1, spanLen / 8.5))),
      deckBaseMat,
    );
    topSlab.position.set(0, -0.25, 0);
    topSlab.receiveShadow = true;
    spanGroup.add(topSlab);

    const towerHeight = 46;
    const bMat = buildingMaterials[facadeIdx % buildingMaterials.length];
    const tower = new THREE.Mesh(
      trackGeo(makeFacadeBoxGeometry(seg.width + 1.4, towerHeight, spanLen, 14, 14)),
      bMat,
    );
    tower.position.set(0, -0.52 - towerHeight * 0.5, 0);
    spanGroup.add(tower);

    const paraGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.58, spanLen));
    const capGeo = trackGeo(new THREE.BoxGeometry(0.52, 0.14, spanLen));
    for (const side of [-1, 1]) {
      const wallX = side * (seg.width * 0.5 + 0.21);
      const wall = new THREE.Mesh(paraGeo, parapetMat);
      wall.position.set(wallX, 0.24, 0);
      wall.castShadow = true;
      wall.receiveShadow = true;
      spanGroup.add(wall);

      const cap = new THREE.Mesh(capGeo, parapetCapMat);
      cap.position.set(wallX, 0.56, 0);
      spanGroup.add(cap);

      // Glowing Parkour-Challenge style dual edge energy rails (raised cap bar + flush deck trim)!
      const glowRail = new THREE.Mesh(parkourCapRailGeo, parkourAccentGlowMat);
      glowRail.scale.set(1, 1, spanLen);
      glowRail.position.set(wallX, 0.65, 0);
      spanGroup.add(glowRail);

      const deckGlowTrim = new THREE.Mesh(parkourDeckTrimGeo, parkourAccentGlowMat);
      deckGlowTrim.scale.set(1, 1, spanLen);
      deckGlowTrim.position.set(side * (seg.width * 0.5 - 0.16), 0.024, 0);
      spanGroup.add(deckGlowTrim);

      // Subtle glowing lane edge speed dashes along straight spans for Parkour forward punch
      const dashCount = Math.floor(spanLen / 9);
      for (let di = 0; di < dashCount; di++) {
        const dz = -spanLen * 0.5 + 4.5 + di * 9;
        const dash = new THREE.Mesh(parkourDashBarGeo, parkourDashGlowMat);
        dash.position.set(side * (seg.width * 0.168), 0.02, dz);
        spanGroup.add(dash);
      }

      // Lightweight rooftop edge details (tubular railing, compact vents, outer antennas)
      const railX = side * (seg.width * 0.5 + 0.24);
      const topBar = new THREE.Mesh(edgeRailBarGeo, railingMetalMat);
      topBar.scale.set(1, 1, Math.max(0.4, spanLen - 0.6));
      topBar.position.set(railX, 1.02, 0);
      spanGroup.add(topBar);

      const postCount = Math.max(2, Math.floor(spanLen / 5.5) + 1);
      for (let pi = 0; pi < postCount; pi++) {
        const pz = -spanLen * 0.5 + 0.5 + (pi / Math.max(1, postCount - 1)) * Math.max(0, spanLen - 1.0);
        const post = new THREE.Mesh(edgeRailPostGeo, railingMetalMat);
        post.position.set(railX, 0.86, pz);
        spanGroup.add(post);

        // Alternate outer low exhaust vent & occasional tall thin antenna safely outside the lane
        if (pi % 3 === 1 && spanLen > 8) {
          const vent = new THREE.Mesh(edgeVentBoxGeo, acBodyMat);
          vent.position.set(side * (seg.width * 0.5 + 0.68), 0.22, pz);
          spanGroup.add(vent);
        } else if (pi === Math.floor(postCount / 2) && (seg.index + (side > 0 ? 1 : 0)) % 2 === 0 && spanLen > 12) {
          const mast = new THREE.Mesh(edgeAntennaGeo, railingMetalMat);
          mast.position.set(side * (seg.width * 0.5 + 0.72), 2.1, pz);
          spanGroup.add(mast);
          const tip = new THREE.Mesh(edgeBeaconGeo, beaconRedMat);
          tip.position.set(side * (seg.width * 0.5 + 0.72), 3.92, pz);
          spanGroup.add(tip);
        }
      }
    }

    worldGroup.add(spanGroup);
  };

  for (const seg of track.segments) {
    const segGaps = track.obstacles
      .filter((o) => o.segmentIndex === seg.index && o.kind === 'gap')
      .sort((a, b) => a.localS - b.localS);
    const effectiveWidth = isAdventure ? SOLO_VISUAL_WIDTH : seg.width;

    if (seg.type === 'straight' || seg.type === 'finish') {
      let curS = seg.index === 0 ? -18.5 : 0;
      let subIdx = seg.index;
      for (const gap of segGaps) {
        addStraightRooftopSpan(seg, curS, gap.localS, subIdx++);
        if (!isAdventure) {
          for (const edgeS of [gap.localS, gap.localS + gap.length]) {
            const edgePose = sampleSegment(seg, edgeS, 0);
            const edgeDir = edgeS === gap.localS ? 1 : -1;
            const rebarGroup = new THREE.Group();
            rebarGroup.position.set(edgePose.x, edgePose.y - 0.18, edgePose.z);
            rebarGroup.rotation.y = seg.startYaw;
            for (let r = -4; r <= 4; r++) {
              const rodLen = 0.65 + ((Math.abs(r) * 37) % 5) * 0.14;
              const rod = new THREE.Mesh(
                trackGeo(new THREE.CylinderGeometry(0.035, 0.035, rodLen, 6)),
                rebarMat,
              );
              rod.rotation.x = Math.PI / 2;
              rod.position.set(r * 1.0, (r % 2) * 0.06, -edgeDir * (rodLen * 0.45));
              rebarGroup.add(rod);
            }
            const warnEdge = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(seg.width, 0.12, 0.44)),
              parkourAccentGlowMat,
            );
            warnEdge.position.set(0, 0.08, edgeDir * 0.22);
            rebarGroup.add(warnEdge);
            worldGroup.add(rebarGroup);
          }
        } else if (soloWorld && groundedWallMat) {
          // Matching corridor border spanning grounded gaps
          const gapMidPose = sampleSegment(seg, gap.localS + gap.length * 0.5, 0);
          const gapWallGroup = new THREE.Group();
          gapWallGroup.position.set(gapMidPose.x, gapMidPose.y, gapMidPose.z);
          gapWallGroup.rotation.y = seg.startYaw;
          const wallHeight = soloWorld.groundTheme === 'park_grass' ? 5.2 : 11.4;
          for (const side of [-1, 1] as const) {
            addSoloCorridorBorder(gapWallGroup, gap.length, side, 0, wallHeight, false);
          }
          // Glowing takeoff & landing edge strips for crisp jump timing
          for (const edgeSign of [-1, 1] as const) {
            const lip = new THREE.Mesh(
              trackGeo(new THREE.BoxGeometry(effectiveWidth, 0.12, 0.42)),
              parkourAccentGlowMat,
            );
            lip.position.set(0, 0.07, edgeSign * (gap.length * 0.5 - 0.21));
            gapWallGroup.add(lip);
          }
          worldGroup.add(gapWallGroup);
        }
        curS = gap.localS + gap.length;
      }
      addStraightRooftopSpan(seg, curS, seg.length, subIdx);

      // Painted White-and-Black Checkered "START" Line at Z = 0
      if (seg.index === 0) {
        const startPose = sampleSegment(seg, 0, 0);
        const startGroup = new THREE.Group();
        startGroup.position.set(startPose.x, startPose.y, startPose.z);
        startGroup.rotation.y = seg.startYaw;

        const startLineMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: textures.startLineBanner,
            roughness: 0.62,
            metalness: 0.04,
          }),
        );
        const startStrip = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(effectiveWidth - 0.24, 2.35)),
          startLineMat,
        );
        startStrip.rotation.x = -Math.PI / 2;
        startStrip.position.set(0, 0.032, 0);
        startStrip.receiveShadow = true;
        startGroup.add(startStrip);

        worldGroup.add(startGroup);
      }

      // Grand Checkered Finish Line Arch
      if (seg.type === 'finish') {
        const archPose = sampleSegment(seg, 12, 0);
        const archGroup = new THREE.Group();
        archGroup.position.set(archPose.x, archPose.y, archPose.z);
        archGroup.rotation.y = seg.startYaw;

        const redMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4, metalness: 0.2 }),
        );
        const whiteMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.1 }),
        );
        const goldMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 }),
        );

        const blockGeo = trackGeo(new THREE.BoxGeometry(0.78, 0.78, 0.78));
        const finialGeo = trackGeo(new THREE.SphereGeometry(0.54, 14, 10));
        for (const side of [-1, 1]) {
          const px = side * (effectiveWidth * 0.5 + 0.2);
          for (let stripe = 0; stripe < 8; stripe++) {
            const block = new THREE.Mesh(blockGeo, stripe % 2 === 0 ? redMat : whiteMat);
            block.position.set(px, 0.39 + stripe * 0.78, 0);
            block.castShadow = true;
            archGroup.add(block);
          }
          const finial = new THREE.Mesh(finialGeo, goldMat);
          finial.position.set(px, 6.65, 0);
          archGroup.add(finial);
        }

        const bannerMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: textures.checkeredBanner,
            roughness: 0.45,
            metalness: 0.1,
          }),
        );
        const banner = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(effectiveWidth + 1.1, 1.55, 0.52)),
          bannerMat,
        );
        banner.position.set(0, 5.45, 0);
        banner.castShadow = true;
        archGroup.add(banner);

        const strip = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(effectiveWidth - 0.2, 2.0)),
          bannerMat,
        );
        strip.rotation.x = -Math.PI / 2;
        strip.position.set(0, 0.03, 0);
        archGroup.add(strip);

        const flagColors = [0xef4444, 0xfacc15, 0x14b8a6, 0x3b82f6, 0xf97316, 0xec4899];
        const flagGeo = trackGeo(new THREE.ConeGeometry(0.3, 0.68, 3));
        const flagCount = isAdventure ? 11 : 15;
        const flagSpan = effectiveWidth * 0.88;
        for (let f = 0; f < flagCount; f++) {
          const fm = trackMat(
            new THREE.MeshStandardMaterial({
              color: flagColors[f % flagColors.length],
              roughness: 0.55,
              metalness: 0.05,
            }),
          );
          const flag = new THREE.Mesh(flagGeo, fm);
          flag.rotation.x = Math.PI;
          const fx = -flagSpan * 0.5 + (f / (flagCount - 1)) * flagSpan;
          flag.position.set(fx, 4.35, 0.28);
          archGroup.add(flag);
          buntingFlags.push(flag);
        }

        // Glowing spinning portal ring & towering sky beam at Finish Arch (all modes!)
        finishPortalDisc = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(effectiveWidth * 0.42, 0.26, 12, 32)),
          parkourAccentGlowMat,
        );
        finishPortalDisc.position.set(0, 3.6, 0.15);
        archGroup.add(finishPortalDisc);

        const goalSkyBeam = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.15, 3.4, 98, 14, 1, true)),
          trackMat(
            new THREE.MeshBasicMaterial({
              color: brightAccentCol,
              transparent: true,
              opacity: isNightSky ? 0.34 : 0.22,
              blending: THREE.AdditiveBlending,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
        goalSkyBeam.position.set(0, 49, 0);
        archGroup.add(goalSkyBeam);

        // Grand City Landmark Topper for World Tour destinations
        if (tourTheme) {
          const lmAccentMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: tourTheme.trainAccent,
              emissive: tourTheme.trainAccent,
              emissiveIntensity: 0.25,
              roughness: 0.35,
              metalness: 0.35,
            }),
          );
          const lmBodyMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: tourTheme.trainColor,
              roughness: 0.42,
              metalness: 0.28,
            }),
          );

          const lm = tourTheme.landmarkType;
          const bannerTopY = 6.22; // Banner sits centered at 5.45 with height 1.55
          const pillarHalfX = effectiveWidth * 0.5 + 0.2;
          if (lm === 'torii') {
            // Vertical connector posts joining arch pillars firmly to both Torii crossbeams
            const postGeo = trackGeo(new THREE.BoxGeometry(0.68, 1.8, 0.68));
            for (const sx of [-pillarHalfX * 0.72, pillarHalfX * 0.72]) {
              const post = new THREE.Mesh(postGeo, redMat);
              post.position.set(sx, bannerTopY + 0.85, 0);
              archGroup.add(post);
            }
            const subBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(effectiveWidth + 2.0, 0.42, 0.68)), redMat);
            subBeam.position.set(0, 6.82, 0);
            archGroup.add(subBeam);
            const topBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(effectiveWidth + 3.6, 0.62, 0.92)), redMat);
            topBeam.position.set(0, 7.62, 0);
            archGroup.add(topBeam);
            const capBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(effectiveWidth + 4.1, 0.24, 1.06)), acGrilleMat);
            capBar.position.set(0, 7.98, 0);
            archGroup.add(capBar);
            // Center tablet plaque tying subBeam and topBeam together
            const tablet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.9, 0.46)), goldMat);
            tablet.position.set(0, 7.22, 0);
            archGroup.add(tablet);
          } else if (lm === 'pyramid') {
            const pedGeo = trackGeo(new THREE.BoxGeometry(3.5, 0.42, 2.2));
            const pyrGeo = trackGeo(new THREE.ConeGeometry(2.05, 3.2, 4));
            for (const sx of [-3.6, 3.6]) {
              const ped = new THREE.Mesh(pedGeo, lmBodyMat);
              ped.position.set(sx, bannerTopY + 0.16, 0);
              archGroup.add(ped);
              const pyr = new THREE.Mesh(pyrGeo, goldMat);
              pyr.position.set(sx, bannerTopY + 0.37 + 1.6, 0);
              pyr.rotation.y = Math.PI / 4;
              archGroup.add(pyr);
            }
          } else if (lm === 'tower') {
            // Solid tapered neck connecting banner top to observation deck & spire
            const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.75, 1.48, 8)), lmBodyMat);
            neck.position.set(0, bannerTopY + 0.72, 0);
            archGroup.add(neck);
            const obsDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.85, 1.45, 0.56, 12)), goldMat);
            obsDeck.position.set(0, bannerTopY + 1.56, 0);
            archGroup.add(obsDeck);
            const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 4.6, 4)), lmAccentMat);
            spire.position.set(0, bannerTopY + 1.82 + 2.3, 0);
            spire.rotation.y = Math.PI / 4;
            archGroup.add(spire);
            const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 8)), beaconRedMat);
            tip.position.set(0, bannerTopY + 6.52, 0);
            archGroup.add(tip);
          } else if (lm === 'dome' || lm === 'palace') {
            // Grounded cylindrical drums supporting half-sphere domes + gold spire finials
            const centerDrum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.48, 1.58, 0.85, 16)), lmBodyMat);
            centerDrum.position.set(0, bannerTopY + 0.4, 0);
            archGroup.add(centerDrum);
            const centerDome = new THREE.Mesh(
              trackGeo(new THREE.SphereGeometry(1.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
              goldMat,
            );
            centerDome.position.set(0, bannerTopY + 0.76, 0);
            archGroup.add(centerDome);
            const centerFinial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.2, 0.9, 6)), goldMat);
            centerFinial.position.set(0, bannerTopY + 2.55, 0);
            archGroup.add(centerFinial);
            const sideDrumGeo = trackGeo(new THREE.CylinderGeometry(1.02, 1.1, 0.7, 14));
            const sideDomeGeo = trackGeo(new THREE.SphereGeometry(1.0, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.56));
            const sideFinialGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.68, 6));
            for (const sx of [-3.8, 3.8]) {
              const sDrum = new THREE.Mesh(sideDrumGeo, lmBodyMat);
              sDrum.position.set(sx, bannerTopY + 0.32, 0);
              archGroup.add(sDrum);
              const sDome = new THREE.Mesh(sideDomeGeo, lmAccentMat);
              sDome.position.set(sx, bannerTopY + 0.62, 0);
              archGroup.add(sDome);
              const sFin = new THREE.Mesh(sideFinialGeo, goldMat);
              sFin.position.set(sx, bannerTopY + 1.9, 0);
              archGroup.add(sFin);
            }
          } else if (lm === 'bridge') {
            const radius = effectiveWidth * 0.48;
            const archRing = new THREE.Mesh(
              trackGeo(new THREE.TorusGeometry(radius, 0.34, 8, 28, Math.PI)),
              lmBodyMat,
            );
            archRing.position.set(0, bannerTopY, 0);
            archGroup.add(archRing);
            // Vertical suspender cables tying bridge arch cleanly down to the banner deck
            for (let c = -3; c <= 3; c++) {
              const cx = (c / 4) * radius;
              const ch = Math.sqrt(Math.max(0.1, radius * radius - cx * cx));
              const cable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, ch, 6)), goldMat);
              cable.position.set(cx, bannerTopY + ch * 0.5, 0);
              archGroup.add(cable);
            }
          } else if (lm === 'windmill') {
            // Sturdy tapered tower rising flush from banner top up to blade hub
            const tower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 1.35, 2.35, 8)), lmBodyMat);
            tower.position.set(0, bannerTopY + 1.15, 0);
            archGroup.add(tower);
            const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.88, 0.9, 8)), redMat);
            cap.position.set(0, bannerTopY + 2.75, 0);
            archGroup.add(cap);
            const axle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 10)), goldMat);
            axle.rotation.x = Math.PI / 2;
            axle.position.set(0, bannerTopY + 2.05, 0.48);
            archGroup.add(axle);

            windmillBlades = new THREE.Group();
            windmillBlades.position.set(0, bannerTopY + 2.05, 0.78);
            const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), goldMat);
            windmillBlades.add(nose);
            const bladeGeo = trackGeo(new THREE.BoxGeometry(0.46, 3.0, 0.12));
            for (let b = 0; b < 4; b++) {
              const blade = new THREE.Mesh(bladeGeo, lmAccentMat);
              blade.rotation.z = (b * Math.PI) / 2;
              blade.position.set(
                Math.sin((b * Math.PI) / 2) * 1.48,
                Math.cos((b * Math.PI) / 2) * 1.48,
                0,
              );
              windmillBlades.add(blade);
            }
            archGroup.add(windmillBlades);
          } else if (lm === 'supertree') {
            const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.62, 1.55, 10));
            const canopyGeo = trackGeo(new THREE.CylinderGeometry(2.4, 0.65, 1.25, 12));
            const rimGeo = trackGeo(new THREE.TorusGeometry(2.38, 0.12, 8, 20));
            for (const sx of [-4.2, 4.2]) {
              const trunk = new THREE.Mesh(trunkGeo, lmBodyMat);
              trunk.position.set(sx, bannerTopY + 0.72, 0);
              archGroup.add(trunk);
              const canopy = new THREE.Mesh(canopyGeo, lmAccentMat);
              canopy.position.set(sx, bannerTopY + 1.95, 0);
              archGroup.add(canopy);
              const rim = new THREE.Mesh(rimGeo, goldMat);
              rim.rotation.x = Math.PI / 2;
              rim.position.set(sx, bannerTopY + 2.55, 0);
              archGroup.add(rim);
            }
          } else {
            // Arch / Colosseum / Festival grounded crown pedestal + floating-free jewel star
            const pedBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.45, 0.62, 8)), lmBodyMat);
            pedBase.position.set(0, bannerTopY + 0.28, 0);
            archGroup.add(pedBase);
            const pedStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.52, 0.95, 8)), goldMat);
            pedStem.position.set(0, bannerTopY + 0.98, 0);
            archGroup.add(pedStem);
            const crown = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.25, 0)), goldMat);
            crown.position.set(0, bannerTopY + 2.15, 0);
            archGroup.add(crown);
            const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.85, 0.14, 8, 24)), lmAccentMat);
            halo.position.set(0, bannerTopY + 2.15, 0);
            archGroup.add(halo);
          }
        }

        worldGroup.add(archGroup);
      }
    } else if (seg.type === 'corner_left' || seg.type === 'corner_right') {
      const center = seg.cornerCenter!;
      const cornerGroup = new THREE.Group();
      cornerGroup.position.set(center.x, center.y, center.z);
      cornerGroup.rotation.y = seg.startYaw;

      const signTex =
        seg.turnDir === 'left' ? textures.chevronLeft : textures.chevronRight;
      const signMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: signTex,
          emissive: 0xff8c00,
          emissiveMap: signTex,
          emissiveIntensity: 0.85,
          roughness: 0.35,
          metalness: 0.1,
        }),
      );
      chevronSignMaterials.push(signMat);

      if (isAdventure && soloWorld && groundedBlockSideMat && groundedWallMat && groundedWetBaseMat) {
        // Grounded disjoint L-junction concrete deck (width = 9.0m, ZERO Z-fighting seams)
        const halfW = SOLO_VISUAL_WIDTH * 0.5;
        const cornerHalf = CORNER_SIZE * 0.5;
        const exitSide = seg.turnDir === 'left' ? -1 : 1;
        const outerSide = -exitSide;

        const entryLen = cornerHalf + halfW; // z in [-4.5, +9.6]
        const entryCenterZ = (cornerHalf - halfW) * 0.5;
        const exitLen = cornerHalf - halfW; // x from exitSide*4.5 to exitSide*9.6
        const exitCenterX = exitSide * (halfW + cornerHalf) * 0.5;

        const entryTop = new THREE.Mesh(
          trackGeo(makeTiledBoxGeometry(SOLO_VISUAL_WIDTH, 0.36, entryLen, Math.max(1, entryLen / 7.5))),
          deckBaseMat,
        );
        entryTop.position.set(0, -0.18, entryCenterZ);
        entryTop.castShadow = true;
        entryTop.receiveShadow = true;
        cornerGroup.add(entryTop);

        const exitTop = new THREE.Mesh(
          trackGeo(makeTiledBoxGeometry(exitLen, 0.36, SOLO_VISUAL_WIDTH, Math.max(1, exitLen / 7.5))),
          deckBaseMat,
        );
        exitTop.position.set(exitCenterX, -0.18, 0);
        exitTop.castShadow = true;
        exitTop.receiveShadow = true;
        cornerGroup.add(exitTop);

        // Grounded concrete plinths underneath both disjoint arms
        const entryPlinth = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(SOLO_VISUAL_WIDTH - 0.12, 1.49, entryLen - 0.06)),
          groundedBlockSideMat,
        );
        entryPlinth.position.set(0, -0.36 - 1.49 * 0.5, entryCenterZ + 0.03);
        entryPlinth.receiveShadow = true;
        cornerGroup.add(entryPlinth);

        const exitPlinthLen = cornerHalf - (halfW - 0.06);
        const exitPlinth = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(exitPlinthLen, 1.49, SOLO_VISUAL_WIDTH - 0.12)),
          groundedBlockSideMat,
        );
        exitPlinth.position.set(exitSide * (halfW - 0.06 + exitPlinthLen * 0.5), -0.36 - 1.49 * 0.5, 0);
        exitPlinth.receiveShadow = true;
        cornerGroup.add(exitPlinth);

        if (soloWorld.hasWater) {
          const entryWet = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(SOLO_VISUAL_WIDTH + 0.05, 0.76, entryLen + 0.025)),
            groundedWetBaseMat,
          );
          entryWet.position.set(0, -1.45, entryCenterZ - 0.0125);
          cornerGroup.add(entryWet);

          const exitWetLen = cornerHalf - (halfW + 0.025);
          const exitWet = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(exitWetLen, 0.76, SOLO_VISUAL_WIDTH + 0.05)),
            groundedWetBaseMat,
          );
          exitWet.position.set(exitSide * (halfW + 0.025 + exitWetLen * 0.5), -1.45, 0);
          cornerGroup.add(exitWet);
        }

        // Grounded concrete pier in the shallow basin supporting the turn chevron sign
        const signZ = -cornerHalf + 1.4;
        const signPier = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(8.6, 1.85, 1.9)),
          groundedBlockSideMat,
        );
        signPier.position.set(0, -0.925, signZ);
        signPier.receiveShadow = true;
        cornerGroup.add(signPier);

        const signGroup = new THREE.Group();
        signGroup.position.set(0, 0, signZ);
        const postGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 4.6, 8));
        for (const sx of [-3.3, 3.3]) {
          const post = new THREE.Mesh(postGeo, steelMat);
          post.position.set(sx, 2.3, 0);
          post.castShadow = true;
          signGroup.add(post);
        }
        const signBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.2, 2.9, 0.36)), steelMat);
        signBox.position.set(0, 3.4, 0);
        signBox.castShadow = true;
        signGroup.add(signBox);
        const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.7, 2.55)), signMat);
        signFace.position.set(0, 3.4, 0.19);
        signGroup.add(signFace);
        cornerGroup.add(signGroup);

        // Matching outer corridor borders framing the L-turn outside edges
        const wallH = soloWorld.groundTheme === 'park_grass' ? 5.2 : 11.4;
        addSoloCorridorBorder(cornerGroup, CORNER_SIZE, outerSide as -1 | 1, 0, wallH, true);

        const outerWallTurnFrame = new THREE.Group();
        outerWallTurnFrame.rotation.y = seg.exitYaw - seg.startYaw;
        addSoloCorridorBorder(outerWallTurnFrame, CORNER_SIZE, outerSide as -1 | 1, 0, wallH, true);
        cornerGroup.add(outerWallTurnFrame);
      } else {
        const pad = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(CORNER_SIZE, 0.5, CORNER_SIZE)),
          parapetMat,
        );
        pad.position.set(0, -0.25, 0);
        pad.receiveShadow = true;
        cornerGroup.add(pad);

        const turnInlay = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(CORNER_SIZE - 1.6, CORNER_SIZE - 1.6)),
          turnInlayMat,
        );
        turnInlay.rotation.x = -Math.PI / 2;
        turnInlay.position.set(0, 0.025, 0);
        turnInlay.receiveShadow = true;
        cornerGroup.add(turnInlay);

        const tower = new THREE.Mesh(
          trackGeo(makeFacadeBoxGeometry(CORNER_SIZE, 46, CORNER_SIZE, 14, 14)),
          buildingMaterials[seg.index % buildingMaterials.length],
        );
        tower.position.set(0, -0.54 - 23, 0);
        tower.receiveShadow = true;
        cornerGroup.add(tower);

        const signGroup = new THREE.Group();
        signGroup.position.set(0, 0, -CORNER_SIZE * 0.5 + 0.4);

        const postGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.2, 4.8, 8));
        for (const sx of [-4.4, 4.4]) {
          const post = new THREE.Mesh(postGeo, steelMat);
          post.position.set(sx, 2.4, 0);
          post.castShadow = true;
          signGroup.add(post);
        }

        const signBox = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(10.8, 3.2, 0.38)),
          steelMat,
        );
        signBox.position.set(0, 3.5, 0);
        signBox.castShadow = true;
        signGroup.add(signBox);

        const signFace = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(10.2, 2.85)),
          signMat,
        );
        signFace.position.set(0, 3.5, 0.2);
        signGroup.add(signFace);

        const outerSide = seg.turnDir === 'left' ? 1 : -1;
        const outerWall = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.45, 0.58, CORNER_SIZE)),
          parapetMat,
        );
        outerWall.position.set(outerSide * (CORNER_SIZE * 0.5 - 0.22), 0.24, 0);
        cornerGroup.add(outerWall);

        const outerCap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.52, 0.14, CORNER_SIZE)),
          parapetCapMat,
        );
        outerCap.position.set(outerSide * (CORNER_SIZE * 0.5 - 0.22), 0.56, 0);
        cornerGroup.add(outerCap);

        const backWall = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(CORNER_SIZE, 0.58, 0.45)),
          parapetMat,
        );
        backWall.position.set(0, 0.24, -CORNER_SIZE * 0.5 + 0.22);
        cornerGroup.add(backWall);

        const backCap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(CORNER_SIZE, 0.14, 0.52)),
          parapetCapMat,
        );
        backCap.position.set(0, 0.56, -CORNER_SIZE * 0.5 + 0.22);
        cornerGroup.add(backCap);

        cornerGroup.add(signGroup);
      }

      worldGroup.add(cornerGroup);
    } else if (seg.type === 'bridge') {
      const midPose = sampleSegment(seg, seg.length * 0.5, 0);
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(midPose.x, midPose.y, midPose.z);
      bridgeGroup.rotation.y = seg.startYaw;

      const prevSeg = seg.index > 0 ? track.segments[seg.index - 1] : undefined;
      const nextSeg = seg.index < track.segments.length - 1 ? track.segments[seg.index + 1] : undefined;
      const trimStart = isCornerType(prevSeg?.type) ? 0.65 : 0;
      const trimEnd = isCornerType(nextSeg?.type) ? 0.65 : 0;

      if (isAdventure && soloWorld && groundedBlockSideMat && groundedWetBaseMat && groundedWallMat) {
        const slab = new THREE.Mesh(
          trackGeo(makeTiledBoxGeometry(SOLO_VISUAL_WIDTH, 0.34, seg.length, Math.max(1, seg.length / 6))),
          soloWorld.deckPattern === 'wood' ? woodBridgeMat : deckBaseMat,
        );
        slab.position.set(0, -0.17, 0);
        slab.castShadow = true;
        slab.receiveShadow = true;
        bridgeGroup.add(slab);

        const pierGeo = trackGeo(new THREE.BoxGeometry(SOLO_VISUAL_WIDTH * 0.92, 1.56, 2.8));
        const pierWetGeo = trackGeo(new THREE.BoxGeometry(SOLO_VISUAL_WIDTH * 0.94, 0.7, 2.88));
        for (let pz = -seg.length * 0.5 + 2.2; pz <= seg.length * 0.5 - 2.2; pz += 4.6) {
          const pier = new THREE.Mesh(pierGeo, groundedBlockSideMat);
          pier.position.set(0, -1.06, pz);
          pier.castShadow = true;
          pier.receiveShadow = true;
          bridgeGroup.add(pier);

          if (soloWorld.hasWater) {
            const pWet = new THREE.Mesh(pierWetGeo, groundedWetBaseMat);
            pWet.position.set(0, -1.46, pz);
            bridgeGroup.add(pWet);
          }
        }

        const wallH = soloWorld.groundTheme === 'park_grass' ? 4.8 : 9.4;
        const wallLen = Math.max(0.4, seg.length - trimStart - trimEnd);
        const wallCenterZ = (trimStart - trimEnd) * 0.5;
        for (const side of [-1, 1] as const) {
          addSoloCorridorBorder(bridgeGroup, wallLen, side, wallCenterZ, wallH, true);
        }

        worldGroup.add(bridgeGroup);
      } else {
        const deck = new THREE.Mesh(
          trackGeo(makeTiledBoxGeometry(seg.width, 0.34, seg.length, Math.max(1, seg.length / 4.2))),
          woodBridgeMat,
        );
        deck.position.set(0, -0.17, 0);
        deck.receiveShadow = true;
        bridgeGroup.add(deck);

        const beamGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.5, seg.length + 0.6));
        for (const bx of [-seg.width * 0.42, 0, seg.width * 0.42]) {
          const beam = new THREE.Mesh(beamGeo, darkWoodMat);
          beam.position.set(bx, -0.54, 0);
          bridgeGroup.add(beam);
        }

        const postGeo = trackGeo(new THREE.BoxGeometry(0.26, 1.18, 0.26));
        const ropeGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, seg.length, 6));

        for (const side of [-1, 1]) {
          const xOff = side * (seg.width * 0.5 - 0.15);
          for (let z = -seg.length * 0.5 + 1.5; z <= seg.length * 0.5 - 1.5; z += 4.5) {
            const post = new THREE.Mesh(postGeo, darkWoodMat);
            post.position.set(xOff, 0.45, z);
            post.castShadow = true;
            bridgeGroup.add(post);
          }
          for (const ry of [0.42, 0.9]) {
            const rope = new THREE.Mesh(ropeGeo, ropeMat);
            rope.rotation.x = Math.PI / 2;
            rope.position.set(xOff, ry, 0);
            bridgeGroup.add(rope);
          }
        }

        worldGroup.add(bridgeGroup);
      }
    } else if (seg.type === 's_bend') {
      const deckDepth = isAdventure ? 0.36 : 0.5;
      const deckGeo = trackGeo(buildSBendDeckGeometry(seg, 28, effectiveWidth, deckDepth));
      const deckMesh = new THREE.Mesh(deckGeo, deckBaseMat);
      deckMesh.receiveShadow = true;
      worldGroup.add(deckMesh);

      if (!isAdventure) {
        const leftCurb = new THREE.Mesh(trackGeo(buildSBendCurbGeometry(seg, -1, 28)), parapetCapMat);
        const rightCurb = new THREE.Mesh(trackGeo(buildSBendCurbGeometry(seg, 1, 28)), parapetCapMat);
        leftCurb.castShadow = true;
        rightCurb.castShadow = true;
        worldGroup.add(leftCurb, rightCurb);
      }

      const subBlocks = 5;
      const bMat =
        isAdventure && groundedBlockSideMat
          ? groundedBlockSideMat
          : buildingMaterials[seg.index % buildingMaterials.length];
      const blockLen = seg.length / subBlocks + 1.2;
      const pHeight = isAdventure ? 1.85 - deckDepth : 46;
      for (let k = 0; k < subBlocks; k++) {
        const s = ((k + 0.5) / subBlocks) * seg.length;
        const p = sampleSegment(seg, s, 0);
        const alt = k % 2;
        const pillarW = isAdventure ? effectiveWidth - 0.14 - alt * 0.04 : effectiveWidth + 1.4 - alt * 0.04;
        const pillarGeo = isAdventure
          ? trackGeo(new THREE.BoxGeometry(pillarW, pHeight, blockLen))
          : trackGeo(makeFacadeBoxGeometry(pillarW, pHeight, blockLen, 14, 14));
        const pillar = new THREE.Mesh(pillarGeo, bMat);
        pillar.position.set(p.x, p.y - deckDepth - pHeight * 0.5 - alt * 0.015, p.z);
        pillar.rotation.y = p.yaw;
        pillar.receiveShadow = true;
        worldGroup.add(pillar);

        if (isAdventure && soloWorld?.hasWater && groundedWetBaseMat) {
          const wet = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(effectiveWidth + 0.04 - alt * 0.02, 0.74, blockLen)),
            groundedWetBaseMat,
          );
          wet.position.set(p.x, p.y - 1.46 - alt * 0.01, p.z);
          wet.rotation.y = p.yaw;
          worldGroup.add(wet);
        }
      }

      // Matching S-bend corridor borders in Solo Adventure mode
      if (isAdventure && soloWorld && groundedWallMat) {
        const wallSlices = 7;
        const wallH = soloWorld.groundTheme === 'park_grass' ? 5.2 : 11.4;
        const wallSliceLen = seg.length / wallSlices + 0.6;
        for (let k = 0; k < wallSlices; k++) {
          const s = ((k + 0.5) / wallSlices) * seg.length;
          const prevC = k === 0 && isCornerType(track.segments[seg.index - 1]?.type);
          const nextC = k === wallSlices - 1 && isCornerType(track.segments[seg.index + 1]?.type);
          if (prevC || nextC) continue;
          const p = sampleSegment(seg, s, 0);
          const sliceHolder = new THREE.Group();
          sliceHolder.position.set(p.x, p.y, p.z);
          sliceHolder.rotation.y = p.yaw;
          for (const side of [-1, 1] as const) {
            addSoloCorridorBorder(sliceHolder, wallSliceLen, side, 0, wallH, k % 2 === 0);
          }
          worldGroup.add(sliceHolder);
        }
      }
    }
  }

  // Shared obstacle sub-geometries & materials (scaled cleanly for wider track)
  const pipeLegGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 1.5, 8));
  const pipeFlangeGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.56, 0.2, 12));
  const pipePlateGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.14, 0.58));
  const acFootGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.14, 1.72));
  const acHousingGeo = trackGeo(new THREE.BoxGeometry(1.88, 1.14, 1.74));
  const acShroudGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 12));
  const acAccentGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.14, 0.16));
  const acCopperGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.82, 6));

  // Additional distinct obstacle materials & shared sub-geometries
  const barrierRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.barrierStripe,
      roughness: 0.36,
      metalness: 0.18,
    }),
  );
  const barrierWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52, metalness: 0.1 }),
  );
  const beaconAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    }),
  );
  const crateWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.crateWood,
      roughness: 0.68,
      metalness: 0.06,
    }),
  );
  const crateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65, metalness: 0.2 }),
  );
  const cyberBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.32, metalness: 0.65 }),
  );
  const cyberGlowCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    }),
  );
  const cyberGlowPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    }),
  );
  const crystalMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.25,
    }),
  );
  const crystalAltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.25,
    }),
  );
  const totemTealMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.52, metalness: 0.08 }),
  );
  const totemGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.5 }),
  );
  const signBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42, metalness: 0.15 }),
  );

  // Shared geometries for new blocker & overhead variants
  const barrierBaseGeo = trackGeo(new THREE.BoxGeometry(1.96, 0.56, 1.38));
  const barrierTopGeo = trackGeo(new THREE.BoxGeometry(1.86, 0.54, 0.62));
  const barrierStripeGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.5, 0.68));
  const beaconGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 8));

  const crateMainGeo = trackGeo(new THREE.BoxGeometry(1.72, 1.02, 1.62));
  const crateTopGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.48, 1.12));
  const crateBandGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.14, 1.68));

  const pylonCoreGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.72, 1.32, 6));
  const pylonRingGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.16, 6));
  const pylonCapGeo = trackGeo(new THREE.OctahedronGeometry(0.34, 0));

  const crystalBaseGeo = trackGeo(new THREE.CylinderGeometry(0.82, 0.96, 0.36, 7));
  const crystalMainGeo = trackGeo(new THREE.ConeGeometry(0.48, 1.34, 5));
  const crystalSideGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.96, 5));

  const totemDrumGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.74, 0.62, 10));
  const totemUpperGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.62, 0.54, 10));
  const totemBandGeo = trackGeo(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 10));

  // Materials & shared geometries for additional themed obstacle styles
  const hayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.92, metalness: 0.02 }),
  );
  const iceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const cactusMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82, metalness: 0.02 }),
  );
  const lavaRockMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9, metalness: 0.05, flatShading: true }),
  );
  const lavaGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.05,
      roughness: 0.3,
    }),
  );
  const vineLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78, metalness: 0.02 }),
  );
  const candyPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.32, metalness: 0.08 }),
  );
  const toriiRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.12 }),
  );

  const hayBaleGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.72, 12));
  const iceCubeGeo = trackGeo(new THREE.BoxGeometry(1.66, 1.24, 1.56));
  const cactusTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.42, 1.48, 8));
  const cactusArmGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.62, 7));
  const lavaRockGeo = trackGeo(new THREE.DodecahedronGeometry(0.84, 0));
  const lanternBodyGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.42, 0.78, 8));

  const buildObstacleMesh = (obs: ObstacleDef) => {
    const seg = track.segments[obs.segmentIndex];
    if (obs.kind === 'gap') return;

    if (obs.kind === 'pipe') {
      const pose = sampleSegment(seg, obs.localS + obs.length * 0.5, 0);
      const pipeGroup = new THREE.Group();
      pipeGroup.position.set(pose.x, pose.y, pose.z);
      pipeGroup.rotation.y = pose.yaw;

      const spanW = (isAdventure ? SOLO_VISUAL_WIDTH : seg.width) - 0.1;
      const oStyle = obs.visualStyle ?? 'hazard_pipe';

      if (oStyle === 'laser_gate') {
        // Futuristic dark steel emitter towers + dual glowing neon laser beams
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.24);
          const tower = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.52, 2.15, 0.62)),
            cyberBodyMat,
          );
          tower.position.set(x, 1.08, 0);
          tower.castShadow = true;
          pipeGroup.add(tower);

          const orb = new THREE.Mesh(pylonCapGeo, cyberGlowPinkMat);
          orb.position.set(x, 2.28, 0);
          pipeGroup.add(orb);
        }
        const beamTop = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.14, spanW - 0.4, 10)),
          cyberGlowPinkMat,
        );
        beamTop.rotation.z = Math.PI / 2;
        beamTop.position.set(0, 1.62, 0);
        pipeGroup.add(beamTop);

        const beamLow = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.11, spanW - 0.4, 10)),
          cyberGlowCyanMat,
        );
        beamLow.rotation.z = Math.PI / 2;
        beamLow.position.set(0, 1.24, 0);
        pipeGroup.add(beamLow);
      } else if (oStyle === 'billboard_arch') {
        // Elevated street sign gantry crossbar with cobalt & amber chevron board
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.2);
          const leg = new THREE.Mesh(pipeLegGeo, steelMat);
          leg.position.set(x, 0.9, 0);
          leg.scale.set(1.2, 1.25, 1.2);
          leg.castShadow = true;
          pipeGroup.add(leg);

          const base = new THREE.Mesh(pipePlateGeo, acGrilleMat);
          base.position.set(x, 0.07, 0);
          pipeGroup.add(base);
        }
        const board = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spanW - 0.2, 0.78, 0.34)),
          signBlueMat,
        );
        board.position.set(0, 1.56, 0);
        board.castShadow = true;
        pipeGroup.add(board);

        const trim = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spanW - 0.1, 0.16, 0.42)),
          beaconAmberMat,
        );
        trim.position.set(0, 1.18, 0);
        pipeGroup.add(trim);
      } else if (oStyle === 'timber_beam') {
        // Heavy carved wood temple/bridge crossbeam with red-gold accent caps
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.24);
          const post = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.46, 1.85, 0.46)),
            crateTrimMat,
          );
          post.position.set(x, 0.92, 0);
          post.castShadow = true;
          pipeGroup.add(post);

          const cap = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.62, 0.22, 0.62)),
            totemGoldMat,
          );
          cap.position.set(x, 1.9, 0);
          pipeGroup.add(cap);
        }
        const log = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spanW + 0.3, 0.62, 0.58)),
          crateWoodMat,
        );
        log.position.set(0, 1.48, 0);
        log.castShadow = true;
        pipeGroup.add(log);

        const bannerSpacing = Math.min(2.4, spanW * 0.3);
        for (const bx of [-bannerSpacing, 0, bannerSpacing]) {
          const banner = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.95, 0.28, 0.64)),
            barrierRedMat,
          );
          banner.position.set(bx, 1.48, 0);
          pipeGroup.add(banner);
        }
      } else if (oStyle === 'neon_tube') {
        // Dual arcade neon light-arch tubes
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.2);
          const leg = new THREE.Mesh(pipeLegGeo, cyberBodyMat);
          leg.position.set(x, 0.85, 0);
          leg.castShadow = true;
          pipeGroup.add(leg);
        }
        const barA = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.22, spanW, 12)),
          cyberGlowCyanMat,
        );
        barA.rotation.z = Math.PI / 2;
        barA.position.set(0, 1.38, 0.14);
        pipeGroup.add(barA);

        const barB = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.18, spanW, 12)),
          beaconAmberMat,
        );
        barB.rotation.z = Math.PI / 2;
        barB.position.set(0, 1.72, -0.1);
        pipeGroup.add(barB);
      } else if (oStyle === 'vine_arch') {
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.22);
          const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 2.0, 8)), crateTrimMat);
          trunk.position.set(x, 1.0, 0);
          pipeGroup.add(trunk);
        }
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, 0.5, 0.5)), crateTrimMat);
        beam.position.set(0, 1.56, 0);
        pipeGroup.add(beam);
        for (let vx = -spanW * 0.42; vx <= spanW * 0.42; vx += 1.4) {
          const leaf = new THREE.Mesh(puffGeo, vineLeafMat);
          leaf.position.set(vx, 1.72 + Math.sin(vx) * 0.12, 0.18);
          leaf.scale.set(0.72, 0.46, 0.48);
          pipeGroup.add(leaf);
        }
      } else if (oStyle === 'candy_bar') {
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.22);
          const stick = new THREE.Mesh(pipeLegGeo, barrierWhiteMat);
          stick.position.set(x, 0.9, 0);
          pipeGroup.add(stick);
        }
        const bar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.38, 0.38, spanW, 12)),
          candyPinkMat,
        );
        bar.rotation.z = Math.PI / 2;
        bar.position.set(0, 1.48, 0);
        pipeGroup.add(bar);
        for (let sx = -spanW * 0.4; sx <= spanW * 0.4; sx += 1.8) {
          const ring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.41, 0.41, 0.34, 12)), barrierWhiteMat);
          ring.rotation.z = Math.PI / 2;
          ring.position.set(sx, 1.48, 0);
          pipeGroup.add(ring);
        }
      } else if (oStyle === 'ice_bridge') {
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.22);
          const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 2.0, 0.62)), iceMat);
          pillar.position.set(x, 1.0, 0);
          pipeGroup.add(pillar);
        }
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, 0.54, 0.58)), iceMat);
        beam.position.set(0, 1.56, 0);
        pipeGroup.add(beam);
      } else if (oStyle === 'torii_beam') {
        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.22);
          const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 2.05, 8)), toriiRedMat);
          pillar.position.set(x, 1.02, 0);
          pipeGroup.add(pillar);
        }
        const lowerBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW + 0.5, 0.36, 0.38)), toriiRedMat);
        lowerBeam.position.set(0, 1.42, 0);
        pipeGroup.add(lowerBeam);
        const topBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW + 1.1, 0.28, 0.56)), cyberBodyMat);
        topBeam.position.set(0, 1.88, 0);
        pipeGroup.add(topBeam);
      } else {
        // Classic Yellow-and-Black Striped Industrial Pipe
        const mainPipe = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.42, 0.42, spanW, 14)),
          hazardPipeMat,
        );
        mainPipe.rotation.z = Math.PI / 2;
        mainPipe.position.set(0, 1.38, 0);
        mainPipe.castShadow = true;
        pipeGroup.add(mainPipe);

        for (const side of [-1, 1]) {
          const x = side * (spanW * 0.5 - 0.16);
          const leg = new THREE.Mesh(pipeLegGeo, steelMat);
          leg.position.set(x, 0.74, 0);
          leg.castShadow = true;
          pipeGroup.add(leg);

          const flange = new THREE.Mesh(pipeFlangeGeo, steelMat);
          flange.rotation.z = Math.PI / 2;
          flange.position.set(side * (spanW * 0.36), 1.38, 0);
          pipeGroup.add(flange);

          const base = new THREE.Mesh(pipePlateGeo, steelMat);
          base.position.set(x, 0.07, 0);
          pipeGroup.add(base);
        }
      }

      // Glowing downward warning chevrons ("SLIDE UNDER!") across all modes
      const chOff = Math.min(2.6, spanW * 0.28);
      for (const cx of [-chOff, 0, chOff]) {
        const ch = new THREE.Mesh(slideWarnChevronGeo, slideWarnChevronMat);
        ch.position.set(cx, 1.98, 0.42);
        pipeGroup.add(ch);
      }

      worldGroup.add(pipeGroup);
    } else if (obs.kind === 'ac_unit') {
      const bStyle = obs.visualStyle ?? 'ac_unit';

      for (const lane of obs.lanes) {
        const pose = sampleSegment(seg, obs.localS + obs.length * 0.5, lane * LANE_WIDTH);
        const obsGroup = new THREE.Group();
        obsGroup.position.set(pose.x, pose.y, pose.z);
        obsGroup.rotation.y = pose.yaw;

        if (bStyle === 'traffic_barrier') {
          const base = new THREE.Mesh(barrierBaseGeo, barrierWhiteMat);
          base.position.set(0, 0.28, 0);
          base.castShadow = true;
          base.receiveShadow = true;
          obsGroup.add(base);

          const top = new THREE.Mesh(barrierTopGeo, barrierRedMat);
          top.position.set(0, 0.82, 0);
          top.castShadow = true;
          obsGroup.add(top);

          for (const sx of [-0.54, 0, 0.54]) {
            const stripe = new THREE.Mesh(barrierStripeGeo, barrierWhiteMat);
            stripe.position.set(sx, 0.82, 0);
            obsGroup.add(stripe);
          }

          for (const bx of [-0.72, 0.72]) {
            const beacon = new THREE.Mesh(beaconGeo, beaconAmberMat);
            beacon.position.set(bx, 1.18, 0);
            obsGroup.add(beacon);
          }
        } else if (bStyle === 'crate_stack') {
          const mainCrate = new THREE.Mesh(crateMainGeo, crateWoodMat);
          mainCrate.position.set(0, 0.51, 0);
          mainCrate.castShadow = true;
          mainCrate.receiveShadow = true;
          obsGroup.add(mainCrate);

          const bandLow = new THREE.Mesh(crateBandGeo, crateTrimMat);
          bandLow.position.set(0, 0.16, 0);
          obsGroup.add(bandLow);

          const bandHigh = new THREE.Mesh(crateBandGeo, crateTrimMat);
          bandHigh.position.set(0, 0.86, 0);
          obsGroup.add(bandHigh);

          const topCrate = new THREE.Mesh(crateTopGeo, crateWoodMat);
          topCrate.position.set(0.12, 1.24, -0.05);
          topCrate.rotation.y = 0.22;
          topCrate.castShadow = true;
          obsGroup.add(topCrate);
        } else if (bStyle === 'neon_pylon') {
          const core = new THREE.Mesh(pylonCoreGeo, cyberBodyMat);
          core.position.set(0, 0.66, 0);
          core.castShadow = true;
          obsGroup.add(core);

          const ring1 = new THREE.Mesh(pylonRingGeo, cyberGlowCyanMat);
          ring1.position.set(0, 0.42, 0);
          obsGroup.add(ring1);

          const ring2 = new THREE.Mesh(pylonRingGeo, cyberGlowPinkMat);
          ring2.position.set(0, 0.94, 0);
          obsGroup.add(ring2);

          const cap = new THREE.Mesh(pylonCapGeo, cyberGlowCyanMat);
          cap.position.set(0, 1.54, 0);
          obsGroup.add(cap);
        } else if (bStyle === 'crystal_spire') {
          const base = new THREE.Mesh(crystalBaseGeo, acGrilleMat);
          base.position.set(0, 0.18, 0);
          obsGroup.add(base);

          const mainShard = new THREE.Mesh(crystalMainGeo, crystalMainMat);
          mainShard.position.set(0, 0.92, 0);
          mainShard.castShadow = true;
          obsGroup.add(mainShard);

          const leftShard = new THREE.Mesh(crystalSideGeo, crystalAltMat);
          leftShard.position.set(-0.48, 0.64, 0.22);
          leftShard.rotation.z = 0.28;
          leftShard.castShadow = true;
          obsGroup.add(leftShard);

          const rightShard = new THREE.Mesh(crystalSideGeo, crystalMainMat);
          rightShard.position.set(0.5, 0.62, -0.18);
          rightShard.rotation.z = -0.3;
          rightShard.castShadow = true;
          obsGroup.add(rightShard);
        } else if (bStyle === 'totem_drum') {
          const drumLow = new THREE.Mesh(totemDrumGeo, totemTealMat);
          drumLow.position.set(0, 0.31, 0);
          drumLow.castShadow = true;
          obsGroup.add(drumLow);

          const band = new THREE.Mesh(totemBandGeo, totemGoldMat);
          band.position.set(0, 0.62, 0);
          obsGroup.add(band);

          const drumHigh = new THREE.Mesh(totemUpperGeo, barrierRedMat);
          drumHigh.position.set(0, 0.96, 0);
          drumHigh.castShadow = true;
          obsGroup.add(drumHigh);

          const crown = new THREE.Mesh(beaconGeo, totemGoldMat);
          crown.position.set(0, 1.32, 0);
          crown.scale.set(2.2, 1.0, 2.2);
          obsGroup.add(crown);
        } else if (bStyle === 'hay_bale') {
          const bale = new THREE.Mesh(hayBaleGeo, hayMat);
          bale.rotation.z = Math.PI / 2;
          bale.position.set(0, 0.68, 0);
          bale.castShadow = true;
          bale.receiveShadow = true;
          obsGroup.add(bale);
          for (const bx of [-0.46, 0.46]) {
            const strap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 12)), crateTrimMat);
            strap.rotation.z = Math.PI / 2;
            strap.position.set(bx, 0.68, 0);
            obsGroup.add(strap);
          }
        } else if (bStyle === 'ice_cube') {
          const block = new THREE.Mesh(iceCubeGeo, iceMat);
          block.position.set(0, 0.62, 0);
          block.castShadow = true;
          obsGroup.add(block);
          const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.18, 1.62)), barrierWhiteMat);
          cap.position.set(0, 1.24, 0);
          obsGroup.add(cap);
        } else if (bStyle === 'cactus_pod') {
          const trunk = new THREE.Mesh(cactusTrunkGeo, cactusMat);
          trunk.position.set(0, 0.74, 0);
          trunk.castShadow = true;
          obsGroup.add(trunk);
          const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
          armL.position.set(-0.46, 0.85, 0);
          armL.rotation.z = Math.PI * 0.3;
          obsGroup.add(armL);
          const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
          armR.position.set(0.46, 0.96, 0);
          armR.rotation.z = -Math.PI * 0.28;
          obsGroup.add(armR);
          const flower = new THREE.Mesh(beaconGeo, candyPinkMat);
          flower.position.set(0, 1.54, 0);
          obsGroup.add(flower);
        } else if (bStyle === 'lava_rock') {
          const rock = new THREE.Mesh(lavaRockGeo, lavaRockMat);
          rock.position.set(0, 0.7, 0);
          rock.scale.set(1.15, 0.92, 1.0);
          rock.castShadow = true;
          obsGroup.add(rock);
          const fissure = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.2, 0.56)), lavaGlowMat);
          fissure.position.set(0, 0.68, 0);
          fissure.rotation.z = 0.24;
          obsGroup.add(fissure);
        } else if (bStyle === 'lantern_post') {
          const base = new THREE.Mesh(crystalBaseGeo, cyberBodyMat);
          base.position.set(0, 0.18, 0);
          obsGroup.add(base);
          const body = new THREE.Mesh(lanternBodyGeo, toriiRedMat);
          body.position.set(0, 0.74, 0);
          body.castShadow = true;
          obsGroup.add(body);
          const glow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.26, 8)), beaconAmberMat);
          glow.position.set(0, 0.74, 0);
          obsGroup.add(glow);
          const hat = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.72, 0.34, 8)), cyberBodyMat);
          hat.position.set(0, 1.28, 0);
          obsGroup.add(hat);
        } else {
          // Classic Rooftop AC Unit
          for (const fx of [-0.68, 0.68]) {
            const foot = new THREE.Mesh(acFootGeo, acGrilleMat);
            foot.position.set(fx, 0.07, 0);
            obsGroup.add(foot);
          }

          const housing = new THREE.Mesh(acHousingGeo, acBodyMat);
          housing.position.set(0, 0.7, 0);
          housing.castShadow = true;
          housing.receiveShadow = true;
          obsGroup.add(housing);

          const shroud = new THREE.Mesh(acShroudGeo, acGrilleMat);
          shroud.position.set(0, 1.32, 0);
          obsGroup.add(shroud);

          const accent = new THREE.Mesh(acAccentGeo, acAccentMat);
          accent.position.set(0, 1.24, 0.84);
          obsGroup.add(accent);

          const pipe = new THREE.Mesh(acCopperGeo, acCopperMat);
          pipe.position.set(0.98, 0.55, -0.2);
          obsGroup.add(pipe);
        }

        worldGroup.add(obsGroup);
      }
    } else if (obs.kind === 'ramp') {
      for (const lane of obs.lanes) {
        const pose = sampleSegment(seg, obs.localS + obs.length * 0.5, lane * LANE_WIDTH);
        const rampGroup = new THREE.Group();
        rampGroup.position.set(pose.x, pose.y, pose.z);
        rampGroup.rotation.y = pose.yaw;

        const rampW = isAdventure ? 2.95 : 3.55;
        const rampL = obs.length;
        const rampH = 1.15;
        const slopeLen = Math.hypot(rampL, rampH);
        const slopeAngle = Math.atan2(rampH, rampL);

        const deck = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(rampW, 0.16, slopeLen)),
          speedRampMaterial,
        );
        deck.position.set(0, rampH * 0.5, 0);
        deck.rotation.x = slopeAngle;
        deck.castShadow = true;
        deck.receiveShadow = true;
        rampGroup.add(deck);

        const railGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.26, slopeLen));
        const strutGeo = trackGeo(new THREE.BoxGeometry(0.18, rampH, 0.24));
        const railMat = rampGlowRailMat;
        for (const side of [-1, 1]) {
          const rail = new THREE.Mesh(railGeo, railMat);
          rail.position.set(side * (rampW * 0.5 + 0.05), rampH * 0.5 + 0.09, 0);
          rail.rotation.x = slopeAngle;
          rampGroup.add(rail);

          const strut = new THREE.Mesh(strutGeo, darkWoodMat);
          strut.position.set(side * (rampW * 0.45), rampH * 0.45, -rampL * 0.44);
          rampGroup.add(strut);
        }

        worldGroup.add(rampGroup);
      }
    }
  };

  for (const obs of track.obstacles) {
    buildObstacleMesh(obs);
  }

  // Instanced Glossy Embossed Golden Coins
  const coinGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.13, 18));
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.coinFace,
      emissive: 0xd97706,
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.9,
    }),
  );
  const coinInstancedMesh = new THREE.InstancedMesh(coinGeo, coinMat, Math.max(1, track.coins.length));
  coinInstancedMesh.frustumCulled = false;
  for (let i = 0; i < track.coins.length; i++) {
    const c = track.coins[i];
    _dummy.position.set(c.worldPos.x, c.worldPos.y, c.worldPos.z);
    _dummy.rotation.set(0, i * 0.35, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    coinInstancedMesh.setMatrixAt(i, _dummy.matrix);
  }
  coinInstancedMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(coinInstancedMesh);

  // Instanced Glowing "?" Mystery Item Cubes (for race/tour modes) & Direct 3D Jetpack/Magnet Pickups (for Solo Parkour Challenge)
  const boxGeo = trackGeo(new THREE.BoxGeometry(1.12, 1.12, 1.12));
  const boxMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.mysteryCube,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.15,
    }),
  );
  const mysteryBoxInstancedMesh = new THREE.InstancedMesh(
    boxGeo,
    boxMat,
    Math.max(1, track.mysteryBoxes.length),
  );
  mysteryBoxInstancedMesh.count = track.mysteryBoxes.length;
  mysteryBoxInstancedMesh.visible = track.mysteryBoxes.length > 0;
  mysteryBoxInstancedMesh.frustumCulled = false;

  // Shared geometries & materials for Direct 3D Jetpack & Coin Magnet Pickups
  const soloPickupGroup = new THREE.Group();
  const soloPickupEntries: { id: number; kind: 'jetpack' | 'magnet'; group: THREE.Group; baseY: number }[] = [];
  const jpPickupTankGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.82, 10));
  const jpPickupWingGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.22, 0.14));
  const jpPickupNozzleGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.44, 8));
  const jpPickupRingGeo = trackGeo(new THREE.TorusGeometry(0.82, 0.06, 8, 22));
  const jpPickupMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.72 }),
  );
  const jpPickupWingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.2,
    }),
  );
  const jpPickupFlameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff7b00 }),
  );
  const jpPickupHaloMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 }),
  );

  const magPickupArchGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.16, 10, 18, Math.PI));
  const magPickupLegGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 10));
  const magPickupTipGeo = trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.24, 10));
  const magPickupRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.2,
    }),
  );
  const magPickupHaloMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8 }),
  );

  for (let i = 0; i < track.mysteryBoxes.length; i++) {
    const b = track.mysteryBoxes[i];
    if (b.fixedItem) {
      // Hide this slot in the "?" cube InstancedMesh and build a crisp 3D Jetpack or Magnet model instead
      _dummy.position.set(b.worldPos.x, -500, b.worldPos.z);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      mysteryBoxInstancedMesh.setMatrixAt(i, _dummy.matrix);

      const g = new THREE.Group();
      g.position.set(b.worldPos.x, b.worldPos.y, b.worldPos.z);
      if (b.fixedItem === 'jetpack') {
        for (const side of [-1, 1]) {
          const tank = new THREE.Mesh(jpPickupTankGeo, jpPickupMetalMat);
          tank.position.set(side * 0.26, 0.08, 0);
          g.add(tank);
          const nozzle = new THREE.Mesh(jpPickupNozzleGeo, jpPickupFlameMat);
          nozzle.rotation.x = Math.PI;
          nozzle.position.set(side * 0.26, -0.5, 0);
          g.add(nozzle);
        }
        const wing = new THREE.Mesh(jpPickupWingGeo, jpPickupWingMat);
        wing.position.set(0, 0.16, -0.06);
        g.add(wing);
        const halo = new THREE.Mesh(jpPickupRingGeo, jpPickupHaloMat);
        halo.rotation.x = Math.PI / 2;
        g.add(halo);
      } else {
        const uArch = new THREE.Mesh(magPickupArchGeo, magPickupRedMat);
        uArch.position.set(0, 0.12, 0);
        g.add(uArch);
        for (const side of [-1, 1]) {
          const leg = new THREE.Mesh(magPickupLegGeo, magPickupRedMat);
          leg.position.set(side * 0.42, -0.09, 0);
          g.add(leg);
          const tip = new THREE.Mesh(magPickupTipGeo, jpPickupMetalMat);
          tip.position.set(side * 0.42, -0.38, 0);
          g.add(tip);
        }
        const halo = new THREE.Mesh(jpPickupRingGeo, magPickupHaloMat);
        halo.rotation.x = Math.PI / 2;
        g.add(halo);
      }
      soloPickupGroup.add(g);
      soloPickupEntries.push({ id: b.id, kind: b.fixedItem, group: g, baseY: b.worldPos.y });
    } else {
      _dummy.position.set(b.worldPos.x, b.worldPos.y, b.worldPos.z);
      _dummy.rotation.set(0.35, i * 0.6, 0.2);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      mysteryBoxInstancedMesh.setMatrixAt(i, _dummy.matrix);
    }
  }
  mysteryBoxInstancedMesh.instanceMatrix.needsUpdate = true;
  if (track.mysteryBoxes.length > 0) {
    worldGroup.add(mysteryBoxInstancedMesh);
  }
  if (soloPickupEntries.length > 0) {
    worldGroup.add(soloPickupGroup);
  }

  // Reusable Pool for Active Projectiles (Rockets + Ice Freeze Balls) & Slime Traps
  const MAX_DYNAMIC = 12;
  const rocketPool: THREE.Group[] = [];
  const freezePool: THREE.Mesh[] = [];
  const slimePool: THREE.Group[] = [];

  const rocketBodyGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 10));
  const rocketTipGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.4, 10));
  const rocketRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4, roughness: 0.3 }),
  );
  const rocketFlameMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  const freezeGeo = trackGeo(new THREE.IcosahedronGeometry(0.46, 1));
  const freezeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.12,
      metalness: 0.2,
    }),
  );
  const slimeDiscGeo = trackGeo(new THREE.CylinderGeometry(1.18, 1.35, 0.08, 14));
  const slimeBubbleGeo = trackGeo(new THREE.SphereGeometry(0.22, 8, 8));
  const slimeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x65a30d,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.4,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );

  for (let i = 0; i < MAX_DYNAMIC; i++) {
    const rGroup = new THREE.Group();
    const body = new THREE.Mesh(rocketBodyGeo, rocketRedMat);
    body.rotation.x = Math.PI / 2;
    rGroup.add(body);
    const tip = new THREE.Mesh(rocketTipGeo, rocketFlameMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.64;
    rGroup.add(tip);
    const tail = new THREE.Mesh(rocketTipGeo, rocketFlameMat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = 0.6;
    rGroup.add(tail);
    rGroup.visible = false;
    worldGroup.add(rGroup);
    rocketPool.push(rGroup);

    const fBall = new THREE.Mesh(freezeGeo, freezeMat);
    fBall.visible = false;
    worldGroup.add(fBall);
    freezePool.push(fBall);

    const sGroup = new THREE.Group();
    const disc = new THREE.Mesh(slimeDiscGeo, slimeMat);
    sGroup.add(disc);
    for (const [bx, bz] of [[-0.4, 0.25], [0.45, -0.2], [0.05, 0.48]]) {
      const bub = new THREE.Mesh(slimeBubbleGeo, slimeMat);
      bub.position.set(bx, 0.14, bz);
      sGroup.add(bub);
    }
    sGroup.visible = false;
    worldGroup.add(sGroup);
    slimePool.push(sGroup);
  }

  // Reusable Pool for Moving City Trains / Trams (World Tour & Endless Modes)
  const MAX_TRAINS = 24;
  const trainPool: THREE.Group[] = [];
  const trainBodyColor = tourTheme?.trainColor ?? 0x0284c7;
  const trainAccentColor = tourTheme?.trainAccent ?? 0xfacc15;
  const trainBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: trainBodyColor,
      roughness: 0.34,
      metalness: 0.24,
    }),
  );
  const trainAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: trainAccentColor,
      roughness: 0.32,
      metalness: 0.3,
    }),
  );
  const trainWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.7,
    }),
  );
  const trainHeadlightMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  const trainBogieMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, metalness: 0.45 }),
  );

  const trainShellGeo = trackGeo(new THREE.BoxGeometry(2.35, 1.72, 11.4));
  const trainRoofGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.22, 11.0));
  const trainStripeGeo = trackGeo(new THREE.BoxGeometry(2.42, 0.32, 11.45));
  const trainWinSideGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.56, 9.6));
  const trainWindshieldGeo = trackGeo(new THREE.BoxGeometry(1.92, 0.68, 0.12));
  const trainLampGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
  const trainUndercarGeo = trackGeo(new THREE.BoxGeometry(2.05, 0.32, 10.6));

  for (let i = 0; i < MAX_TRAINS; i++) {
    const tGroup = new THREE.Group();
    const under = new THREE.Mesh(trainUndercarGeo, trainBogieMat);
    under.position.set(0, 0.16, 0);
    tGroup.add(under);

    const body = new THREE.Mesh(trainShellGeo, trainBodyMat);
    body.position.set(0, 1.12, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    tGroup.add(body);

    const roof = new THREE.Mesh(trainRoofGeo, trainAccentMat);
    roof.position.set(0, 2.02, 0);
    tGroup.add(roof);

    const stripe = new THREE.Mesh(trainStripeGeo, trainAccentMat);
    stripe.position.set(0, 0.82, 0);
    tGroup.add(stripe);

    const sideWin = new THREE.Mesh(trainWinSideGeo, trainWindowMat);
    sideWin.position.set(0, 1.42, 0);
    tGroup.add(sideWin);

    // Front & rear windshields + bright oncoming headlights (+Z faces player)
    for (const endDir of [-1, 1]) {
      const ws = new THREE.Mesh(trainWindshieldGeo, trainWindowMat);
      ws.position.set(0, 1.42, endDir * 5.71);
      tGroup.add(ws);

      for (const lx of [-0.68, 0.68]) {
        const lamp = new THREE.Mesh(trainLampGeo, trainHeadlightMat);
        lamp.position.set(lx, 0.72, endDir * 5.72);
        tGroup.add(lamp);
      }
    }

    tGroup.visible = false;
    worldGroup.add(tGroup);
    trainPool.push(tGroup);
  }

  // Surrounding Grounded Floor (y = -1.85 in Solo Parkour, y = -45 in City Rooftop modes)
  const cityGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2800, 2800)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: isAdventure && soloWorld ? soloWorld.bedColor : worldConfig.groundColor,
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, isAdventure ? -1.85 : -45, -750);
  cityGround.receiveShadow = isAdventure;
  sceneryGroup.add(cityGround);

  // Shallow Reflective Water Basin for Spillway, River, Harbor, Breakwater, Canal & Grand Dam Finale
  if (isAdventure && soloWorld?.hasWater) {
    shallowWaterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: soloWorld.waterColor,
        roughness: 0.18,
        metalness: 0.16,
        transparent: true,
        opacity: soloWorld.waterOpacity,
      }),
    );
    const waterPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2400, 2400)),
      shallowWaterMat,
    );
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.set(0, -1.16, -650);
    waterPlane.receiveShadow = true;
    sceneryGroup.add(waterPlane);
  }

  const buildingBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const roofTrimGeo = trackGeo(new THREE.BoxGeometry(1.04, 0.06, 1.04));
  const spireConeGeo = trackGeo(new THREE.ConeGeometry(0.65, 1.0, 5));
  const sphereGeo = trackGeo(new THREE.SphereGeometry(0.65, 10, 8));
  const waterTankGeo = trackGeo(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 10));
  const waterConeGeo = trackGeo(new THREE.ConeGeometry(1.5, 1.2, 10));

  let seed = 4217 + worldConfig.id * 97;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const isNearTrack = (bx: number, bz: number, halfSpan: number): boolean => {
    for (const seg of track.segments) {
      const steps = Math.max(4, Math.ceil(seg.length / 8));
      const deckHalf = isAdventure ? SOLO_WALL_OFFSET + 2.2 : seg.width * 0.5 + 3.2;
      for (let k = 0; k <= steps; k++) {
        const p = sampleSegment(seg, (k / steps) * seg.length, 0);
        if (Math.abs(bx - p.x) < halfSpan + deckHalf && Math.abs(bz - p.z) < halfSpan + deckHalf) {
          return true;
        }
      }
      if (seg.cornerCenter) {
        if (
          Math.abs(bx - seg.cornerCenter.x) < halfSpan + deckHalf + 2.0 &&
          Math.abs(bz - seg.cornerCenter.z) < halfSpan + deckHalf + 2.0
        ) {
          return true;
        }
      }
    }
    return false;
  };

  const isOnDeckSurface = (px: number, pz: number, margin = 4.9): boolean => {
    for (const seg of track.segments) {
      const steps = Math.max(4, Math.ceil(seg.length / 6));
      for (let k = 0; k <= steps; k++) {
        const p = sampleSegment(seg, (k / steps) * seg.length, 0);
        if (Math.abs(px - p.x) < margin && Math.abs(pz - p.z) < margin) {
          return true;
        }
      }
    }
    return false;
  };

  const style = worldConfig.sceneryStyle;
  let placed = 0;

  if (isAdventure && soloWorld) {
    // Unique Outdoor Scenery & Horizon Landmarks per soloWorld.corridorStyle
    // Eliminates the repetitive "road inside a mountain canyon" look across Parkour Challenge!
    const mountainMatA = trackMat(
      new THREE.MeshStandardMaterial({
        color: soloWorld.mountainColor,
        roughness: 0.94,
        metalness: 0.02,
        flatShading: true,
      }),
    );
    const mountainMatB = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(soloWorld.mountainColor).multiplyScalar(0.82),
        roughness: 0.95,
        metalness: 0.02,
        flatShading: true,
      }),
    );
    const pebbleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(soloWorld.bedColor).lerp(new THREE.Color(0x9ca3af), 0.35),
        roughness: 0.92,
        metalness: 0.02,
        flatShading: true,
      }),
    );
    const treeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color:
          soloCorridorStyle === 'glacier_ice_pass'
            ? 0xdce8f2
            : soloCorridorStyle === 'forest_valley'
              ? 0x2f7a3e
              : 0x4b7740,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    const hillMatA = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4c8a47, roughness: 0.93, metalness: 0.01 }),
    );
    const hillMatB = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b713b, roughness: 0.94, metalness: 0.01 }),
    );
    const barkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92, metalness: 0.02 }),
    );
    const mesaTierMats = [
      trackMat(
        new THREE.MeshStandardMaterial({
          color: soloWorld.blockPrimary === 0x57534e ? 0x574c45 : 0xc25d36,
          roughness: 0.92,
          metalness: 0.02,
          flatShading: true,
        }),
      ),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: soloWorld.blockPrimary === 0x57534e ? 0x736358 : 0xd9874a,
          roughness: 0.9,
          metalness: 0.02,
          flatShading: true,
        }),
      ),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: soloWorld.blockPrimary === 0x57534e ? 0x463d38 : 0x9b4428,
          roughness: 0.94,
          metalness: 0.02,
          flatShading: true,
        }),
      ),
    ];
    const containerMats = [0xd9483b, 0x2563eb, 0xd97706, 0x0f766e, 0x475569].map((c) =>
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.56, metalness: 0.32 })),
    );
    const ruinStoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdfd6c5, roughness: 0.84, metalness: 0.03 }),
    );
    const ruinDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xb5aa96, roughness: 0.88, metalness: 0.03 }),
    );
    const snowHillMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeef6fc, roughness: 0.8, metalness: 0.04 }),
    );
    const glacierCrystalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9be2ff,
        emissive: 0x164e63,
        emissiveIntensity: 0.14,
        roughness: 0.18,
        metalness: 0.18,
      }),
    );
    const sailWhiteMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide }),
    );
    const boatHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c3f24, roughness: 0.78, metalness: 0.05 }),
    );

    const ridgeGeo = trackGeo(new THREE.ConeGeometry(1.0, 1.0, 10, 5));
    const rPos = ridgeGeo.attributes.position;
    for (let vi = 0; vi < rPos.count; vi++) {
      const vx = rPos.getX(vi);
      const vy = rPos.getY(vi);
      const vz = rPos.getZ(vi);
      const ang = Math.atan2(vz, vx);
      const crag = 1 + Math.sin(ang * 3 + vy * 4.5) * 0.18 + Math.cos(ang * 5 - vy * 3.2) * 0.11;
      const peakFlatten = vy > 0.36 ? 0.36 + (vy - 0.36) * 0.42 : vy;
      rPos.setXYZ(vi, vx * crag, peakFlatten, vz * crag);
    }
    ridgeGeo.computeVertexNormals();
    const hillDomeGeo = trackGeo(new THREE.SphereGeometry(1.0, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const pebbleGeo = trackGeo(new THREE.DodecahedronGeometry(0.45, 0));
    const treeCrownGeo = trackGeo(new THREE.ConeGeometry(1.8, 3.6, 7));
    const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 2.2, 7));
    const containerGeo = trackGeo(new THREE.BoxGeometry(6.2, 3.1, 12.2));
    const mesaBaseGeo = trackGeo(new THREE.CylinderGeometry(0.72, 1.0, 0.45, 7));
    const mesaMidGeo = trackGeo(new THREE.CylinderGeometry(0.56, 0.74, 0.35, 7));
    const mesaTopGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.54, 0.24, 7));
    const iceSpireGeo = trackGeo(new THREE.ConeGeometry(1.0, 2.6, 5));
    const sailboatSailGeo = trackGeo(new THREE.ConeGeometry(1.6, 5.2, 3));
    const sailboatHullGeo = trackGeo(new THREE.BoxGeometry(2.1, 0.85, 5.6));
    const obeliskGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.95, 11.5, 4));
    const obeliskTipGeo = trackGeo(new THREE.ConeGeometry(0.36, 1.4, 4));
    const cypressGeo = trackGeo(new THREE.ConeGeometry(1.15, 6.2, 7));

    // Track extreme -Z coordinate so horizon structures NEVER block any playable segment
    let minTrackZ = 0;
    let xAtMinZ = 0;
    for (const seg of track.segments) {
      const steps = Math.max(2, Math.ceil(seg.length / 10));
      for (let k = 0; k <= steps; k++) {
        const p = sampleSegment(seg, (k / steps) * seg.length, 0);
        if (p.z < minTrackZ) {
          minTrackZ = p.z;
          xAtMinZ = p.x;
        }
      }
    }

    const addMesaCluster = (target: THREE.Object3D, x: number, z: number, rad: number, h: number, rot: number) => {
      const g = new THREE.Group();
      g.position.set(x, -1.9, z);
      g.rotation.y = rot;
      const b = new THREE.Mesh(mesaBaseGeo, mesaTierMats[0]);
      b.scale.set(rad, h, rad * 0.82);
      b.position.y = h * 0.22;
      g.add(b);
      const m = new THREE.Mesh(mesaMidGeo, mesaTierMats[1]);
      m.scale.set(rad, h, rad * 0.82);
      m.position.y = h * 0.6;
      g.add(m);
      const t = new THREE.Mesh(mesaTopGeo, mesaTierMats[2]);
      t.scale.set(rad, h, rad * 0.82);
      t.position.y = h * 0.88;
      g.add(t);
      target.add(g);
    };

    const addSailboat = (target: THREE.Object3D, x: number, z: number, yaw: number, scale = 1.0) => {
      const boat = new THREE.Group();
      boat.position.set(x, -1.35, z);
      boat.rotation.y = yaw;
      boat.scale.setScalar(scale);
      const hull = new THREE.Mesh(sailboatHullGeo, boatHullMat);
      hull.position.y = 0.28;
      boat.add(hull);
      const mast = new THREE.Mesh(treeTrunkGeo, barrierWhiteMat);
      mast.scale.set(0.35, 3.0, 0.35);
      mast.position.y = 3.2;
      boat.add(mast);
      const sail = new THREE.Mesh(sailboatSailGeo, sailWhiteMat);
      sail.scale.set(0.28, 1.0, 1.05);
      sail.position.set(0, 3.65, 1.15);
      sail.rotation.x = 0.08;
      boat.add(sail);
      target.add(boat);
    };

    // Place unique corridor-matched flanking scenery along the entire track
    for (let i = 0; i < track.segments.length; i++) {
      const seg = track.segments[i];
      const samples = Math.max(2, Math.floor(seg.length / 24));
      for (let sIdx = 0; sIdx < samples; sIdx++) {
        const s = ((sIdx + 0.5) / samples) * seg.length;
        const pose = sampleSegment(seg, s, 0);
        for (const side of [-1, 1]) {
          if (soloCorridorStyle === 'spillway_dam') {
            // Scattered pebbles in side trench + sunlit canyon ridges
            const px = pose.x + pose.rightX * side * (SOLO_VISUAL_WIDTH * 0.5 + 0.9 + rand() * 1.9);
            const pz = pose.z + pose.rightZ * side * (SOLO_VISUAL_WIDTH * 0.5 + 0.9 + rand() * 1.9);
            if (!isOnDeckSurface(px, pz, SOLO_VISUAL_WIDTH * 0.5 + 0.45)) {
              const peb = new THREE.Mesh(pebbleGeo, pebbleMat);
              peb.position.set(px, -1.62, pz);
              peb.scale.set(0.6 + rand() * 0.8, 0.45 + rand() * 0.4, 0.6 + rand() * 0.8);
              peb.rotation.set(rand(), rand() * Math.PI, rand());
              sceneryGroup.add(peb);
            }
            const dist = 24 + rand() * 24;
            const mx = pose.x + pose.rightX * side * dist;
            const mz = pose.z + pose.rightZ * side * dist;
            const mRad = 14 + rand() * 16;
            if (!isNearTrack(mx, mz, mRad * 1.18)) {
              const mHeight = 16 + rand() * 24;
              const peak = new THREE.Mesh(ridgeGeo, placed % 2 === 0 ? mountainMatA : mountainMatB);
              peak.scale.set(mRad * 1.15, mHeight, mRad * (0.85 + rand() * 0.4));
              peak.position.set(mx, mHeight * 0.44 - 2.2, mz);
              peak.rotation.y = rand() * Math.PI;
              sceneryGroup.add(peak);
            }
          } else if (soloCorridorStyle === 'open_highway_rails') {
            // Open modern city skyline towers flanking the elevated road (NO mountains!)
            const dist = 16 + rand() * 26;
            const bx = pose.x + pose.rightX * side * dist;
            const bz = pose.z + pose.rightZ * side * dist;
            const bw = 9 + rand() * 11;
            const bd = 10 + rand() * 12;
            const bh = 18 + rand() * 38;
            if (!isNearTrack(bx, bz, Math.max(bw, bd) * 0.78 + 3.2)) {
              const tower = new THREE.Mesh(
                trackGeo(makeFacadeBoxGeometry(bw, bh, bd, 12, 12)),
                buildingMaterials[placed % buildingMaterials.length],
              );
              tower.position.set(bx, bh * 0.5 - 2.0, bz);
              tower.rotation.y = pose.yaw;
              tower.castShadow = true;
              tower.receiveShadow = true;
              sceneryGroup.add(tower);
              if (placed % 3 === 0) {
                const spire = new THREE.Mesh(edgeAntennaGeo, steelMat);
                spire.scale.set(1.6, 2.2, 1.6);
                spire.position.set(bx, bh - 2.0 + 3.8, bz);
                sceneryGroup.add(spire);
              }
            }
          } else if (soloCorridorStyle === 'forest_valley') {
            // Rolling lush emerald hills + dense clusters of pine & round broadleaf trees
            const hDist = 26 + rand() * 24;
            const hx = pose.x + pose.rightX * side * hDist;
            const hz = pose.z + pose.rightZ * side * hDist;
            const hRad = 18 + rand() * 18;
            if (!isNearTrack(hx, hz, hRad * 0.92 + 3.5)) {
              const hHeight = 9 + rand() * 13;
              const hill = new THREE.Mesh(hillDomeGeo, placed % 2 === 0 ? hillMatA : hillMatB);
              hill.scale.set(hRad, hHeight, hRad * 0.9);
              hill.position.set(hx, -2.0, hz);
              sceneryGroup.add(hill);
            }
            const tx = pose.x + pose.rightX * side * (9.5 + rand() * 10);
            const tz = pose.z + pose.rightZ * side * (9.5 + rand() * 10);
            if (!isNearTrack(tx, tz, 4.0)) {
              const tree = new THREE.Group();
              tree.position.set(tx, -1.85, tz);
              const ts = 0.95 + rand() * 0.85;
              tree.scale.setScalar(ts);
              const trunk = new THREE.Mesh(treeTrunkGeo, barkMat);
              trunk.position.y = 1.4;
              tree.add(trunk);
              if (placed % 2 === 0) {
                const c1 = new THREE.Mesh(treeCrownGeo, treeMat);
                c1.position.y = 3.6;
                tree.add(c1);
                const c2 = new THREE.Mesh(treeCrownGeo, hillMatA);
                c2.scale.set(0.76, 0.78, 0.76);
                c2.position.y = 5.5;
                tree.add(c2);
              } else {
                const crown = new THREE.Mesh(puffGeo, hillMatA);
                crown.scale.set(2.3, 1.9, 2.3);
                crown.position.y = 3.6;
                tree.add(crown);
              }
              sceneryGroup.add(tree);
            }
          } else if (soloCorridorStyle === 'desert_mesa') {
            // Layered flat-topped terraced red-rock mesas + saguaro cacti
            const mDist = 24 + rand() * 24;
            const mx = pose.x + pose.rightX * side * mDist;
            const mz = pose.z + pose.rightZ * side * mDist;
            const mRad = 12 + rand() * 13;
            if (!isNearTrack(mx, mz, mRad * 1.05 + 3.0)) {
              addMesaCluster(sceneryGroup, mx, mz, mRad, 15 + rand() * 20, rand() * Math.PI);
            }
            if (placed % 2 === 0) {
              const cx = pose.x + pose.rightX * side * (9.2 + rand() * 8);
              const cz = pose.z + pose.rightZ * side * (9.2 + rand() * 8);
              if (!isNearTrack(cx, cz, 3.0)) {
                const cac = new THREE.Mesh(cactusTrunkGeo, cactusMat);
                cac.scale.set(1.5, 2.5, 1.5);
                cac.position.set(cx, 0.0, cz);
                sceneryGroup.add(cac);
              }
            }
          } else if (soloCorridorStyle === 'harbor_boardwalk') {
            // Wide open ocean channel: floating buoys, sailboats & striped coastal lighthouses (ZERO mountains!)
            const ox = pose.x + pose.rightX * side * (11.5 + rand() * 22);
            const oz = pose.z + pose.rightZ * side * (11.5 + rand() * 22);
            if (!isNearTrack(ox, oz, 5.5)) {
              if (placed % 4 === 0) {
                const lh = new THREE.Group();
                lh.position.set(ox, -1.8, oz);
                const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 2.0, 9.2, 8)), barrierWhiteMat);
                base.position.y = 4.6;
                lh.add(base);
                const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.68, 1.82, 2.1, 8)), toriiRedMat);
                band.position.y = 5.4;
                lh.add(band);
                const lamp = new THREE.Mesh(beaconGeo, beaconAmberMat);
                lamp.scale.set(4.0, 4.0, 4.0);
                lamp.position.y = 9.5;
                lh.add(lamp);
                sceneryGroup.add(lh);
              } else if (placed % 2 === 0) {
                addSailboat(sceneryGroup, ox, oz, pose.yaw + (rand() - 0.5) * 0.9, 1.0 + rand() * 0.55);
              } else {
                const buoy = new THREE.Group();
                buoy.position.set(ox, -1.1, oz);
                const body = new THREE.Mesh(
                  trackGeo(new THREE.CylinderGeometry(0.65, 0.85, 1.8, 8)),
                  placed % 3 === 0 ? toriiRedMat : barrierWhiteMat,
                );
                buoy.add(body);
                const top = new THREE.Mesh(beaconGeo, beaconAmberMat);
                top.scale.set(2.0, 2.0, 2.0);
                top.position.y = 1.25;
                buoy.add(top);
                sceneryGroup.add(buoy);
              }
            }
          } else if (soloCorridorStyle === 'industrial_yard') {
            // Stacked ribbed shipping containers, cylindrical silos & steel lattice crane towers
            const ix = pose.x + pose.rightX * side * (13.5 + rand() * 14);
            const iz = pose.z + pose.rightZ * side * (13.5 + rand() * 14);
            if (!isNearTrack(ix, iz, 7.2)) {
              if (placed % 3 === 0) {
                const stack = new THREE.Group();
                stack.position.set(ix, -1.85, iz);
                stack.rotation.y = pose.yaw + (side > 0 ? 0.08 : -0.08);
                const layers = 2 + (placed % 3);
                for (let ly = 0; ly < layers; ly++) {
                  const box = new THREE.Mesh(containerGeo, containerMats[(placed + ly) % containerMats.length]);
                  box.position.y = 1.55 + ly * 3.12;
                  box.castShadow = true;
                  box.receiveShadow = true;
                  stack.add(box);
                }
                sceneryGroup.add(stack);
              } else if (placed % 3 === 1) {
                const siloGroup = new THREE.Group();
                siloGroup.position.set(ix, -1.85, iz);
                const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 12, 12)), steelMat);
                cyl.position.y = 6.0;
                siloGroup.add(cyl);
                const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.75, 2.5, 12)), beaconAmberMat);
                cap.position.y = 13.2;
                siloGroup.add(cap);
                sceneryGroup.add(siloGroup);
              } else {
                const crane = new THREE.Group();
                crane.position.set(ix, -1.85, iz);
                crane.rotation.y = pose.yaw;
                const mast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 24, 1.4)), hazardPipeMat);
                mast.position.y = 12;
                crane.add(mast);
                const jib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 1.1, 1.1)), beaconAmberMat);
                jib.position.set(-side * 5.0, 23.6, 0);
                crane.add(jib);
                sceneryGroup.add(crane);
              }
            }
          } else if (soloCorridorStyle === 'glacier_ice_pass') {
            // Smooth white snow hills + faceted translucent cyan-white glacier ice spires
            const dist = 20 + rand() * 22;
            const gx = pose.x + pose.rightX * side * dist;
            const gz = pose.z + pose.rightZ * side * dist;
            if (!isNearTrack(gx, gz, 9.5)) {
              if (placed % 2 === 0) {
                const spire = new THREE.Mesh(iceSpireGeo, glacierCrystalMat);
                const sw = 3.8 + rand() * 4.5;
                const sh = 7.5 + rand() * 11;
                spire.scale.set(sw, sh, sw * 0.8);
                spire.position.set(gx, sh * 1.1 - 2.0, gz);
                spire.rotation.set((rand() - 0.5) * 0.2, rand() * Math.PI, -side * 0.14);
                sceneryGroup.add(spire);
              } else {
                const drift = new THREE.Mesh(hillDomeGeo, snowHillMat);
                const dr = 14 + rand() * 14;
                drift.scale.set(dr, 7 + rand() * 7, dr * 0.9);
                drift.position.set(gx, -2.0, gz);
                sceneryGroup.add(drift);
              }
            }
            if (placed % 2 === 1) {
              const tx = pose.x + pose.rightX * side * (9.5 + rand() * 7);
              const tz = pose.z + pose.rightZ * side * (9.5 + rand() * 7);
              if (!isNearTrack(tx, tz, 3.5)) {
                const pine = new THREE.Mesh(treeCrownGeo, treeMat);
                pine.scale.set(1.1, 1.85, 1.1);
                pine.position.set(tx, 1.5, tz);
                sceneryGroup.add(pine);
              }
            }
          } else {
            // ancient_ruins: stepped stone ziggurats, obelisks & Mediterranean cypress trees
            const rx = pose.x + pose.rightX * side * (16 + rand() * 20);
            const rz = pose.z + pose.rightZ * side * (16 + rand() * 20);
            if (!isNearTrack(rx, rz, 8.5)) {
              if (placed % 3 === 0) {
                const zig = new THREE.Group();
                zig.position.set(rx, -1.9, rz);
                zig.rotation.y = pose.yaw;
                for (let st = 0; st < 4; st++) {
                  const sSize = 13 - st * 2.6;
                  const block = new THREE.Mesh(
                    trackGeo(new THREE.BoxGeometry(sSize, 3.1, sSize)),
                    st % 2 === 0 ? ruinStoneMat : ruinDarkMat,
                  );
                  block.position.y = 1.55 + st * 3.1;
                  zig.add(block);
                }
                sceneryGroup.add(zig);
              } else if (placed % 3 === 1) {
                const ob = new THREE.Group();
                ob.position.set(rx, -1.9, rz);
                const shaft = new THREE.Mesh(obeliskGeo, ruinStoneMat);
                shaft.position.y = 5.75;
                ob.add(shaft);
                const tip = new THREE.Mesh(obeliskTipGeo, soloLampMat ?? ruinDarkMat);
                tip.position.y = 12.2;
                ob.add(tip);
                sceneryGroup.add(ob);
              } else {
                const cyp = new THREE.Mesh(cypressGeo, hillMatB);
                cyp.scale.setScalar(1.3 + rand() * 0.6);
                cyp.position.set(rx, 2.2, rz);
                sceneryGroup.add(cyp);
              }
            }
          }
          placed++;
        }
      }
    }

    // Unique Horizon Landmark beyond minTrackZ matching soloCorridorStyle
    const horizonGroup = new THREE.Group();
    horizonGroup.position.set(xAtMinZ, -2.0, minTrackZ - 64);
    horizonGroup.rotation.y = 0;

    if (soloCorridorStyle === 'spillway_dam') {
      if (soloWorld.hasDamHorizon && groundedWallMat && groundedBlockSideMat) {
        const damBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(108, 20, 10)), groundedWallMat);
        damBody.position.set(0, 9.5, 0);
        damBody.rotation.x = 0.2;
        horizonGroup.add(damBody);
        const damCrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(112, 2.4, 6.5)), groundedBlockSideMat);
        damCrest.position.set(0, 19.6, -2.0);
        horizonGroup.add(damCrest);
        const buttressGeo = trackGeo(new THREE.BoxGeometry(2.8, 5.4, 5.5));
        for (let bx = -38; bx <= 38; bx += 9.5) {
          const b = new THREE.Mesh(buttressGeo, groundedBlockSideMat);
          b.position.set(bx, 20.4, -1.4);
          horizonGroup.add(b);
        }
      }
      const peakDefs: [number, number, number, number][] = [
        [-64, -14, 44, 42], [-34, -22, 50, 54], [-6, -26, 46, 48],
        [24, -22, 48, 52], [56, -14, 46, 44], [-18, -36, 62, 62], [18, -34, 58, 58],
      ];
      for (let p = 0; p < peakDefs.length; p++) {
        const [px, pz, pr, ph] = peakDefs[p];
        const mPeak = new THREE.Mesh(ridgeGeo, p % 2 === 0 ? mountainMatA : mountainMatB);
        mPeak.scale.set(pr, ph, pr * 0.68);
        mPeak.position.set(px, ph * 0.44, pz);
        mPeak.rotation.y = p * 1.15;
        horizonGroup.add(mPeak);
      }
    } else if (soloCorridorStyle === 'open_highway_rails') {
      // Grand sunlit distant city skyline wall
      const heights = [42, 68, 52, 86, 60, 74, 48, 64, 38];
      for (let h = 0; h < heights.length; h++) {
        const bw = 16;
        const bh = heights[h];
        const tower = new THREE.Mesh(
          trackGeo(makeFacadeBoxGeometry(bw, bh, 16, 12, 12)),
          buildingMaterials[h % buildingMaterials.length],
        );
        tower.position.set((h - 4) * 19, bh * 0.5, -18 - (h % 2) * 14);
        horizonGroup.add(tower);
      }
    } else if (soloCorridorStyle === 'forest_valley') {
      // Rolling emerald horizon hills + grand wooden temple gate silhouette
      for (let h = -3; h <= 3; h++) {
        const r = 34 + (Math.abs(h) % 2) * 12;
        const hill = new THREE.Mesh(hillDomeGeo, Math.abs(h) % 2 === 0 ? hillMatA : hillMatB);
        hill.scale.set(r, 22 + (h === 0 ? 12 : 4), r * 0.72);
        hill.position.set(h * 28, 0, -20);
        horizonGroup.add(hill);
      }
    } else if (soloCorridorStyle === 'desert_mesa') {
      // Iconic giant natural red-rock arch flanked by terraced sandstone mesas
      const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(32, 6.5, 8, 24, Math.PI)), mesaTierMats[0]);
      arch.position.set(0, 2, -16);
      horizonGroup.add(arch);
      addMesaCluster(horizonGroup, -54, -18, 28, 44, 0.4);
      addMesaCluster(horizonGroup, 54, -18, 30, 48, 1.1);
    } else if (soloCorridorStyle === 'harbor_boardwalk') {
      // Grand twin-tower ocean suspension bridge spanning the entire horizon
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(160, 2.4, 8)), steelMat);
      deck.position.set(0, 14, -18);
      horizonGroup.add(deck);
      for (const sx of [-42, 42]) {
        const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 48, 6.5)), toriiRedMat);
        tower.position.set(sx, 24, -18);
        horizonGroup.add(tower);
      }
      const cableArc = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(42, 0.85, 6, 28, Math.PI)), steelMat);
      cableArc.position.set(0, 44, -18);
      cableArc.rotation.z = Math.PI;
      cableArc.scale.set(1, 0.56, 1);
      horizonGroup.add(cableArc);
      addSailboat(horizonGroup, -18, 8, 0.5, 2.0);
      addSailboat(horizonGroup, 22, 12, -0.4, 2.2);
    } else if (soloCorridorStyle === 'industrial_yard') {
      // Distant steel refinery towers, factory smokestacks & massive port cranes
      for (let sx = -56; sx <= 56; sx += 28) {
        const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.0, 4.4, 48, 10)), groundedBlockSideMat ?? steelMat);
        stack.position.set(sx, 24, -20);
        horizonGroup.add(stack);
        const ring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 3.5, 3.2, 10)), toriiRedMat);
        ring.position.set(sx, 41, -20);
        horizonGroup.add(ring);
      }
      const gantry = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(92, 3.0, 4.5)), beaconAmberMat);
      gantry.position.set(0, 32, -8);
      horizonGroup.add(gantry);
    } else if (soloCorridorStyle === 'glacier_ice_pass') {
      // Twin crystalline frost peaks framing a glowing glacier arch
      const iceArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(28, 5.2, 6, 22, Math.PI)), glacierCrystalMat);
      iceArch.position.set(0, 2, -16);
      horizonGroup.add(iceArch);
      for (const [px, ph] of [[-52, 54], [-22, 42], [22, 44], [52, 58]] as [number, number][]) {
        const peak = new THREE.Mesh(iceSpireGeo, px % 4 === 0 ? snowHillMat : glacierCrystalMat);
        peak.scale.set(20, ph * 0.65, 16);
        peak.position.set(px, ph * 0.42, -26);
        horizonGroup.add(peak);
      }
    } else {
      // ancient_ruins: grand multi-arch Roman/temple stone aqueduct across the horizon
      const topBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(132, 4.2, 7.5)), ruinStoneMat);
      topBeam.position.set(0, 26, -18);
      horizonGroup.add(topBeam);
      for (let ax = -56; ax <= 56; ax += 18.6) {
        const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 28, 7.2)), ruinDarkMat);
        pier.position.set(ax, 13, -18);
        horizonGroup.add(pier);
      }
      for (const sx of [-48, 48]) {
        const pyr = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(24, 34, 4)), ruinStoneMat);
        pyr.position.set(sx, 17, -42);
        pyr.rotation.y = Math.PI / 4;
        horizonGroup.add(pyr);
      }
    }

    sceneryGroup.add(horizonGroup);
  } else {
    const facadeGeoCache = new Map<string, THREE.BoxGeometry>();
    const getFacadeGeo = (w: number, h: number, d: number): THREE.BoxGeometry => {
      const qw = Math.max(4, Math.round(w / 2) * 2);
      const qh = Math.max(8, Math.round(h / 4) * 4);
      const qd = Math.max(4, Math.round(d / 2) * 2);
      const key = `${qw}_${qh}_${qd}`;
      let g = facadeGeoCache.get(key);
      if (!g) {
        g = trackGeo(makeFacadeBoxGeometry(qw, qh, qd, 13, 13));
        facadeGeoCache.set(key, g);
      }
      return g;
    };

    const isNaturalPeakStyle =
      style === 'volcano' || style === 'glacier' || style === 'desert' || style === 'origami';
    const isTreeLikeStyle =
      style === 'candy' || style === 'nature' || style === 'sakura';

    const naturalPeakMatA = trackMat(
      new THREE.MeshStandardMaterial({
        color: worldConfig.parapetColor,
        roughness: style === 'glacier' ? 0.32 : 0.9,
        metalness: style === 'glacier' ? 0.14 : 0.03,
        flatShading: true,
      }),
    );
    const naturalPeakMatB = trackMat(
      new THREE.MeshStandardMaterial({
        color: worldConfig.parapetCapColor,
        roughness: style === 'glacier' ? 0.28 : 0.88,
        metalness: style === 'glacier' ? 0.16 : 0.02,
        flatShading: true,
      }),
    );
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: style === 'candy' ? 0xfbcfe8 : 0x6b4f35,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    const tankLegGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.72, 0.16));
    const tankPlatformGeo = trackGeo(new THREE.CylinderGeometry(1.42, 1.42, 0.16, 10));
    const naturalConeGeo = trackGeo(new THREE.ConeGeometry(0.55, 1.0, 6));

    const sampleStep = track.totalLength > 900 ? 48 : 22;
    for (let i = 0; i < track.segments.length; i++) {
      const seg = track.segments[i];
      const samples = Math.max(2, Math.floor(seg.length / sampleStep));
      for (let sIdx = 0; sIdx < samples; sIdx++) {
        const s = ((sIdx + 0.5) / samples) * seg.length;
        const pose = sampleSegment(seg, s, 0);
        for (const side of [-1, 1]) {
          const dist = seg.width * 0.5 + 16 + rand() * 24;
          const bx = pose.x + pose.rightX * side * dist;
          const bz = pose.z + pose.rightZ * side * dist;
          const bw = 9 + rand() * 11;
          const bd = 9 + rand() * 11;
          const clearance = isNaturalPeakStyle
            ? Math.max(bw, bd) * 0.72 + 4.5
            : isTreeLikeStyle
              ? Math.max(bw, bd) * 0.72 + 3.0
              : Math.max(bw, bd) * 0.62 + 3.0;
          if (isNearTrack(bx, bz, clearance)) continue;

          const topY = -4 + rand() * 28;
          const bh = topY + 46;
          const bMat = buildingMaterials[placed % buildingMaterials.length];

          if (isNaturalPeakStyle) {
            const pHeight = bh * 1.15;
            const peak = new THREE.Mesh(
              naturalConeGeo,
              placed % 2 === 0 ? naturalPeakMatA : naturalPeakMatB,
            );
            peak.scale.set(bw * 1.1, pHeight, bd * 1.1);
            peak.position.set(bx, -45.5 + pHeight * 0.5, bz);
            peak.rotation.y = rand() * Math.PI;
            sceneryGroup.add(peak);
          } else if (isTreeLikeStyle) {
            const trunk = new THREE.Mesh(buildingBoxGeo, trunkMat);
            trunk.scale.set(bw * 0.34, bh, bd * 0.34);
            trunk.position.set(bx, -46 + bh * 0.5, bz);
            sceneryGroup.add(trunk);

            const crown = new THREE.Mesh(sphereGeo, placed % 2 === 0 ? parapetCapMat : acAccentMat);
            crown.scale.set(bw * 0.85, bw * 0.74, bd * 0.85);
            crown.position.set(bx, topY + bw * 0.14, bz);
            sceneryGroup.add(crown);
          } else {
            const fGeo = getFacadeGeo(bw, bh, bd);
            const qw = Math.max(4, Math.round(bw / 2) * 2);
            const qh = Math.max(8, Math.round(bh / 4) * 4);
            const qd = Math.max(4, Math.round(bd / 2) * 2);
            const actualTopY = -46 + qh;

            const bldg = new THREE.Mesh(fGeo, bMat);
            bldg.position.set(bx, -46 + qh * 0.5, bz);
            sceneryGroup.add(bldg);

            const cap = new THREE.Mesh(roofTrimGeo, parapetMat);
            cap.scale.set(qw, 10, qd);
            cap.position.set(bx, actualTopY + 0.3, bz);
            sceneryGroup.add(cap);

            if (placed % 4 === 0 && actualTopY > 2) {
              if (style === 'city') {
                // Grounded water tank on 4 steel stilts + support platform resting flush on roof cap
                const roofTopY = actualTopY + 0.6;
                for (const [lx, lz] of [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]]) {
                  const leg = new THREE.Mesh(tankLegGeo, steelMat);
                  leg.position.set(bx + lx, roofTopY + 0.34, bz + lz);
                  sceneryGroup.add(leg);
                }
                const plat = new THREE.Mesh(tankPlatformGeo, steelMat);
                plat.position.set(bx, roofTopY + 0.72, bz);
                sceneryGroup.add(plat);
                const tank = new THREE.Mesh(waterTankGeo, woodBridgeMat);
                tank.position.set(bx, roofTopY + 0.8 + 1.3, bz);
                sceneryGroup.add(tank);
                const roof = new THREE.Mesh(waterConeGeo, parapetCapMat);
                roof.position.set(bx, roofTopY + 0.8 + 2.6 + 0.55, bz);
                sceneryGroup.add(roof);
              } else if (style === 'cyber' || style === 'arcade' || style === 'cosmic' || style === 'space') {
                const holo = new THREE.Mesh(
                  trackGeo(new THREE.TorusGeometry(2.6, 0.32, 6, 18)),
                  placed % 8 === 0 ? cyberGlowCyanMat : cyberGlowPinkMat,
                );
                holo.position.set(bx, actualTopY + 3.8, bz);
                holo.rotation.y = placed * 0.6;
                sceneryGroup.add(holo);
              } else if (style === 'toy') {
                const dome = new THREE.Mesh(sphereGeo, placed % 8 === 0 ? candyPinkMat : beaconAmberMat);
                dome.scale.set(qw * 0.42, qw * 0.36, qd * 0.42);
                dome.position.set(bx, actualTopY + 0.8, bz);
                sceneryGroup.add(dome);
              } else if (style === 'ocean') {
                const beacon = new THREE.Mesh(beaconGeo, beaconAmberMat);
                beacon.scale.set(8, 8, 8);
                beacon.position.set(bx, actualTopY + 1.6, bz);
                sceneryGroup.add(beacon);
              } else {
                const spire = new THREE.Mesh(spireConeGeo, parapetCapMat);
                spire.scale.set(3.2, 8.5, 3.2);
                spire.position.set(bx, actualTopY + 0.6 + 4.15, bz);
                sceneryGroup.add(spire);
              }
            }
          }
          placed++;
        }
      }
    }

    // Hero Backdrop Vista Towers (including behind +Z start line for Title Screen framing)
    const vistaTowers = [
      { x: -20, z: -84, w: 14, h: 68, d: 14, topY: 22, mat: 0 },
      { x: 22, z: -94, w: 15, h: 74, d: 15, topY: 28, mat: 2 },
      { x: -8, z: -138, w: 18, h: 82, d: 16, topY: 36, mat: 1 },
      { x: 48, z: -245, w: 22, h: 86, d: 18, topY: 40, mat: 0 },
      { x: -22, z: 24, w: 13, h: 52, d: 13, topY: 6.5, mat: 0 },
      { x: -5, z: 34, w: 14, h: 54, d: 13, topY: 7.5, mat: 1 },
      { x: 15, z: 26, w: 13, h: 53, d: 13, topY: 7.0, mat: 2 },
      { x: -30, z: 40, w: 15, h: 58, d: 14, topY: 11.5, mat: 1 },
      { x: 28, z: 38, w: 15, h: 58, d: 14, topY: 11.0, mat: 0 },
      { x: 4, z: 50, w: 16, h: 60, d: 14, topY: 12.5, mat: 2 },
    ];
    for (let vi = 0; vi < vistaTowers.length; vi++) {
      const vt = vistaTowers[vi];
      if (isNearTrack(vt.x, vt.z, Math.max(vt.w, vt.d) * 0.6 + 3.5)) continue;
      if (isNaturalPeakStyle) {
        const pH = vt.h * 1.1;
        const peak = new THREE.Mesh(naturalConeGeo, vi % 2 === 0 ? naturalPeakMatA : naturalPeakMatB);
        peak.scale.set(vt.w * 1.2, pH, vt.d * 1.2);
        peak.position.set(vt.x, -45.5 + pH * 0.5, vt.z);
        peak.rotation.y = vi * 0.7;
        sceneryGroup.add(peak);
      } else {
        const qh = Math.max(12, Math.round(vt.h / 4) * 4);
        const qw = Math.max(6, Math.round(vt.w / 2) * 2);
        const qd = Math.max(6, Math.round(vt.d / 2) * 2);
        const actualTopY = -46 + qh;
        const mesh = new THREE.Mesh(
          getFacadeGeo(qw, qh, qd),
          buildingMaterials[vt.mat % buildingMaterials.length],
        );
        mesh.position.set(vt.x, -46 + qh * 0.5, vt.z);
        sceneryGroup.add(mesh);

        const cap = new THREE.Mesh(roofTrimGeo, parapetMat);
        cap.scale.set(qw, 10, qd);
        cap.position.set(vt.x, actualTopY + 0.3, vt.z);
        sceneryGroup.add(cap);
      }
    }

    // Grounded, track-aware distant city skyline silhouette ring (1 single InstancedMesh draw call!)
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const seg of track.segments) {
      const steps = Math.max(2, Math.ceil(seg.length / 24));
      for (let k = 0; k <= steps; k++) {
        const p = sampleSegment(seg, (k / steps) * seg.length, 0);
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }
    }
    const cx = Number.isFinite(minX) ? (minX + maxX) * 0.5 : 0;
    const cz = Number.isFinite(minZ) ? (minZ + maxZ) * 0.5 : -80;
    const trackRadius = Number.isFinite(minX)
      ? Math.max(90, Math.hypot(maxX - minX, maxZ - minZ) * 0.5)
      : 120;

    const SKYLINE_COUNT = 38;
    const skylineColor = new THREE.Color(worldConfig.fogColor).lerp(new THREE.Color(worldConfig.skyTop), 0.26);
    const skylineMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: skylineColor,
        fog: true,
      }),
    );
    const skylineMesh = new THREE.InstancedMesh(buildingBoxGeo, skylineMat, SKYLINE_COUNT);
    const placedMatrices: THREE.Matrix4[] = [];
    const ringBase = Math.max(175, trackRadius + 85);
    for (let i = 0; i < SKYLINE_COUNT; i++) {
      const ang = (i / SKYLINE_COUNT) * Math.PI * 2;
      const dist = ringBase + ((i * 29) % 45);
      const sx = cx + Math.cos(ang) * dist;
      const sz = cz + Math.sin(ang) * dist;
      const sw = 20 + ((i * 13) % 18);
      const sd = 20 + ((i * 19) % 16);
      if (isNearTrack(sx, sz, Math.max(sw, sd) * 0.9 + 24)) continue;
      const sh = 68 + ((i * 37) % 68);
      _dummy.position.set(sx, -46 + sh * 0.5, sz);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.set(sw, sh, sd);
      _dummy.updateMatrix();
      placedMatrices.push(_dummy.matrix.clone());
    }
    skylineMesh.count = placedMatrices.length;
    for (let i = 0; i < placedMatrices.length; i++) {
      skylineMesh.setMatrixAt(i, placedMatrices[i]);
    }
    skylineMesh.instanceMatrix.needsUpdate = true;
    sceneryGroup.add(skylineMesh);
  }

  return {
    worldGroup,
    skyDome,
    cloudsGroup,
    coinInstancedMesh,
    mysteryBoxInstancedMesh,
    chevronSignMaterials,
    speedRampMaterial,
    buntingFlags,
    sceneryGroup,
    updateVisuals(elapsed, dt, collectedCoins, boxCooldowns, projectiles, slimeTraps, trains, cameraPos, coinScale = 1) {
      skyDome.position.copy(cameraPos);
      celestialGroup.position.copy(cameraPos);
      skyUniforms.uTime.value = elapsed;
      parkourAccentGlowMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 5.8) * 0.4;
      if (finishPortalDisc) {
        finishPortalDisc.rotation.z = elapsed * 1.4;
      }
      if (ambientPoints && ambientPointsGeo) {
        ambientPoints.position.set(cameraPos.x, 0, cameraPos.z - 28);
        const posAttr = ambientPointsGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < ambientPointsCount; i++) {
          arr[i * 3 + 1] += (isNightSky ? -0.9 : 0.7) * dt;
          if (arr[i * 3 + 1] < -2) arr[i * 3 + 1] = 22;
          if (arr[i * 3 + 1] > 22) arr[i * 3 + 1] = -2;
        }
        posAttr.needsUpdate = true;
      }
      cloudsGroup.rotation.y = elapsed * (skyVariantIndex === 2 ? 0.014 : 0.008);
      if (sunRaySprite) {
        sunRaySprite.material.rotation = elapsed * 0.08;
      }
      if (starFieldMat) {
        starFieldMat.opacity = 0.78 + Math.sin(elapsed * 2.1) * 0.18;
      }
      if (planetGroup) {
        planetGroup.rotation.y = elapsed * 0.04;
      }
      if (auroraMesh) {
        auroraMesh.position.y = 72 + Math.sin(elapsed * 0.8) * 3.5;
        (auroraMesh.material as THREE.MeshBasicMaterial).opacity =
          0.26 + Math.sin(elapsed * 1.1) * 0.1;
      }
      for (let i = 0; i < skyLanterns.length; i++) {
        const l = skyLanterns[i];
        l.position.y = (l.userData.baseY as number) + Math.sin(elapsed * 1.2 + (l.userData.phase as number)) * 2.8;
      }
      for (let i = 0; i < skyBirds.length; i++) {
        const b = skyBirds[i];
        const flap = Math.sin(elapsed * 6.5 + (b.userData.phase as number)) * 0.42;
        (b.userData.wingL as THREE.Mesh).rotation.z = flap;
        (b.userData.wingR as THREE.Mesh).rotation.z = -flap;
      }
      textures.speedRamp.offset.y = -(elapsed * 1.45) % 1;

      if (windmillBlades) {
        windmillBlades.rotation.z = -elapsed * 1.15;
      }
      if (shallowWaterMat) {
        shallowWaterMat.roughness = 0.16 + Math.sin(elapsed * 2.2) * 0.04;
      }

      const pulse = 0.72 + Math.sin(elapsed * 6.5) * 0.35;
      for (let i = 0; i < chevronSignMaterials.length; i++) {
        chevronSignMaterials[i].emissiveIntensity = pulse;
      }

      for (let i = 0; i < buntingFlags.length; i++) {
        buntingFlags[i].rotation.z = Math.sin(elapsed * 5.2 + i * 0.7) * 0.16;
      }

      // Update coins (glossy spin + subtle bob + shimmer pulse; smaller & lower in 1P FPV for clear road sightlines)
      const clampedCoinScale = Math.max(0.25, Math.min(1.2, coinScale));
      const coinViewDropY = (1 - clampedCoinScale) * 0.44;
      coinMat.emissiveIntensity = 0.34 + Math.sin(elapsed * 5.2) * 0.14;
      for (let i = 0; i < track.coins.length; i++) {
        const c = track.coins[i];
        if (collectedCoins.has(c.id)) {
          _dummy.position.set(c.worldPos.x, -500, c.worldPos.z);
          _dummy.scale.setScalar(0.0001);
        } else {
          const bob = Math.sin(elapsed * 4.4 + i * 0.45) * 0.16 * clampedCoinScale;
          _dummy.position.set(c.worldPos.x, c.worldPos.y - coinViewDropY + bob, c.worldPos.z);
          _dummy.rotation.set(0, elapsed * 3.4 + i * 0.35, 0);
          _dummy.scale.setScalar(clampedCoinScale);
        }
        _dummy.updateMatrix();
        coinInstancedMesh.setMatrixAt(i, _dummy.matrix);
      }
      coinInstancedMesh.instanceMatrix.needsUpdate = true;

      // Update glowing "?" mystery cubes & Direct 3D Jetpack/Magnet Pickups
      boxMat.emissiveIntensity = 0.38 + Math.sin(elapsed * 5.5) * 0.22;
      for (let i = 0; i < track.mysteryBoxes.length; i++) {
        const b = track.mysteryBoxes[i];
        if (b.fixedItem || (boxCooldowns.get(b.id) ?? 0) > 0) {
          _dummy.position.set(b.worldPos.x, -500, b.worldPos.z);
          _dummy.scale.setScalar(0.0001);
        } else {
          const bob = Math.sin(elapsed * 3.6 + i * 0.8) * 0.2;
          _dummy.position.set(b.worldPos.x, b.worldPos.y + bob, b.worldPos.z);
          _dummy.rotation.set(elapsed * 1.4, elapsed * 2.1 + i * 0.5, elapsed * 0.7);
          _dummy.scale.setScalar(1);
        }
        _dummy.updateMatrix();
        mysteryBoxInstancedMesh.setMatrixAt(i, _dummy.matrix);
      }
      mysteryBoxInstancedMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < soloPickupEntries.length; i++) {
        const entry = soloPickupEntries[i];
        const onCooldown = (boxCooldowns.get(entry.id) ?? 0) > 0;
        entry.group.visible = !onCooldown;
        if (!onCooldown) {
          entry.group.position.y = entry.baseY + Math.sin(elapsed * 4.0 + i * 0.9) * 0.24;
          entry.group.rotation.y = elapsed * 2.5 + i * 0.6;
          entry.group.rotation.z = Math.sin(elapsed * 2.2 + i) * 0.14;
        }
      }

      // Sync active projectiles (rockets + freeze balls)
      let rIdx = 0;
      let fIdx = 0;
      for (let i = 0; i < projectiles.length; i++) {
        const p = projectiles[i];
        if (p.kind === 'rocket' && rIdx < MAX_DYNAMIC) {
          const m = rocketPool[rIdx++];
          m.visible = true;
          m.position.set(p.worldX, p.worldY, p.worldZ);
          m.rotation.set(0, p.yaw, elapsed * 8);
        } else if (p.kind === 'freeze' && fIdx < MAX_DYNAMIC) {
          const m = freezePool[fIdx++];
          m.visible = true;
          m.position.set(p.worldX, p.worldY, p.worldZ);
          m.rotation.set(elapsed * 5, elapsed * 6, 0);
        }
      }
      for (let i = rIdx; i < MAX_DYNAMIC; i++) rocketPool[i].visible = false;
      for (let i = fIdx; i < MAX_DYNAMIC; i++) freezePool[i].visible = false;

      // Sync active slime traps
      let sIdx = 0;
      for (let i = 0; i < slimeTraps.length && sIdx < MAX_DYNAMIC; i++) {
        const t = slimeTraps[i];
        const m = slimePool[sIdx++];
        m.visible = true;
        m.position.set(t.worldX, t.worldY, t.worldZ);
        const wobble = 1 + Math.sin(elapsed * 7 + t.id) * 0.06;
        m.scale.set(wobble, 1, wobble);
      }
      for (let i = sIdx; i < MAX_DYNAMIC; i++) slimePool[i].visible = false;

      // Sync moving city trains / trams
      let tIdx = 0;
      for (let i = 0; i < trains.length && tIdx < MAX_TRAINS; i++) {
        const tr = trains[i];
        const m = trainPool[tIdx++];
        m.visible = true;
        m.position.set(tr.worldX, tr.worldY, tr.worldZ);
        m.rotation.set(0, tr.yaw, 0);
      }
      for (let i = tIdx; i < MAX_TRAINS; i++) trainPool[i].visible = false;

      void dt;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      createdSkyTextures.forEach((t) => t.dispose());
    },
  };
}
