import * as THREE from 'three';
import type { RunnerCharacterRig } from './characterMesh';
import { createGoldenTrophyProp, createNeckMedalProp } from './podiumCelebration';
import type { CharacterStyle, GamePhase, PodiumRole, RunnerId, RunnerState } from './types';

export interface ExplorerMotionCallbacks {
  onFootstep?: (side: 'left' | 'right', speedRatio: number) => void;
  onSlideDust?: () => void;
}

export interface ExplorerCharacterOptions {
  runnerId?: RunnerId;
  style?: CharacterStyle;
  /** When true, keeps the signature rugged olive-slate & weathered canvas explorer palette. */
  useDefaultExplorerPalette?: boolean;
  /** When true (Solo Parkour Challenge), uses casual outdoor runner look: blue t-shirt, dark navy shorts, compact charcoal backpack, sneakers, no scarf. */
  casualOutdoorSolo?: boolean;
  /** When true (multi-racer Race Mode, Player only), renders a FIFA/eFootball-style floating red downward triangle ("YOU" + ▼) with depthTest:false and a glowing red ground selection ring. */
  showPlayerIndicator?: boolean;
}

interface ExplorerPalette {
  jacketHex: string;
  jacketWeaveHex: string;
  jacketDarkColor: number;
  cargoHex: string;
  cargoWeaveHex: string;
  packHex: string;
  packWeaveHex: string;
  skinColor: number;
  hairColor: number;
  leatherColor: number;
  scarfColor: number;
  headGear: 'explorer' | 'ponytail' | 'twin_buns_visor' | 'spiky_goggles' | 'beanie';
  accentColor: number;
  showBackpack: boolean;
  casualOutdoorSolo?: boolean;
  hasWristWraps?: boolean;
  hasHood?: boolean;
  hasTrackStripes?: boolean;
  sleeveUseDark?: boolean;
  boldKneePads?: boolean;
  kneePadColor?: number;
}

function hexNumToCss(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

function lightenCss(hexNum: number, factor = 0.16): string {
  const c = new THREE.Color(hexNum).lerp(new THREE.Color(0xffffff), factor);
  return `#${c.getHexString()}`;
}

function resolveExplorerPalette(
  runnerId: RunnerId,
  scarfColorHex: number,
  style?: CharacterStyle,
  useDefaultExplorerPalette = false,
  casualOutdoorSolo = false,
): ExplorerPalette {
  // Racer 2 (Girl — Maya): Sleek pink/white athletic tracksuit, high ponytail, sporty sneakers, wrist wraps
  if (runnerId === 'rival_1') {
    return {
      jacketHex: '#ec4899',
      jacketWeaveHex: '#f472b6',
      jacketDarkColor: 0xffffff,
      cargoHex: '#f8fafc',
      cargoWeaveHex: '#e2e8f0',
      packHex: '#f472b6',
      packWeaveHex: '#fbcfe8',
      skinColor: 0xe2b494,
      hairColor: 0x452412,
      leatherColor: 0xffffff,
      scarfColor: 0xf472b6,
      headGear: 'ponytail',
      accentColor: 0xffffff,
      showBackpack: false,
      hasWristWraps: true,
      hasTrackStripes: true,
      kneePadColor: 0xf472b6,
    };
  }
  // Racer 3 (Girl — Zoe): Yellow/purple urban parkour hoodie, twin buns, visor cap, protective knee pads
  if (runnerId === 'rival_2') {
    return {
      jacketHex: '#eab308',
      jacketWeaveHex: '#facc15',
      jacketDarkColor: 0x6d28d9,
      cargoHex: '#4c1d95',
      cargoWeaveHex: '#5b21b6',
      packHex: '#7c3aed',
      packWeaveHex: '#a78bfa',
      skinColor: 0xdca57c,
      hairColor: 0x1e1429,
      leatherColor: 0x6d28d9,
      scarfColor: 0xfacc15,
      headGear: 'twin_buns_visor',
      accentColor: 0x7c3aed,
      showBackpack: false,
      hasHood: true,
      boldKneePads: true,
      kneePadColor: 0x1e1b4b,
    };
  }
  // Racer 4 (Boy — Blaze): Red/black pro-runner vest, spiky hair, tinted sport goggles, fingerless gloves
  if (runnerId === 'rival_3') {
    return {
      jacketHex: '#dc2626',
      jacketWeaveHex: '#ef4444',
      jacketDarkColor: 0x18181b,
      cargoHex: '#18181b',
      cargoWeaveHex: '#27272a',
      packHex: '#27272a',
      packWeaveHex: '#3f3f46',
      skinColor: 0xd8a07a,
      hairColor: 0x141418,
      leatherColor: 0x991b1b,
      scarfColor: 0xf97316,
      headGear: 'spiky_goggles',
      accentColor: 0x38bdf8,
      showBackpack: false,
      sleeveUseDark: true,
      hasTrackStripes: true,
      kneePadColor: 0x991b1b,
    };
  }
  if (runnerId === 'rival_4') {
    return {
      jacketHex: '#1d4ed8',
      jacketWeaveHex: '#3b82f6',
      jacketDarkColor: 0x15803d,
      cargoHex: '#334155',
      cargoWeaveHex: '#475569',
      packHex: '#16a34a',
      packWeaveHex: '#22c55e',
      skinColor: 0xc9926b,
      hairColor: 0x261a12,
      leatherColor: 0x1e293b,
      scarfColor: 0x22c55e,
      headGear: 'beanie',
      accentColor: 0xfacc15,
      showBackpack: true,
    };
  }

  // Solo Parkour Challenge: Casual outdoor runner matching reference (blue t-shirt, dark navy shorts, charcoal backpack, sneakers, no scarf)
  if (runnerId === 'player' && casualOutdoorSolo) {
    return {
      jacketHex: '#2576d2',
      jacketWeaveHex: '#3b8ee6',
      jacketDarkColor: 0x1d5fa8,
      cargoHex: '#1e293b',
      cargoWeaveHex: '#2b3a4f',
      packHex: '#334155',
      packWeaveHex: '#475569',
      skinColor: 0xdca57c,
      hairColor: 0x3b2416,
      leatherColor: 0x334155,
      scarfColor: scarfColorHex,
      headGear: 'explorer',
      accentColor: 0x38bdf8,
      showBackpack: true,
      casualOutdoorSolo: true,
    };
  }

  // Racer 1 (Player): Teal tactical explorer jacket, cargo pants, fingerless gloves, red scarf & adventure backpack
  if (useDefaultExplorerPalette || !style) {
    return {
      jacketHex: '#0f766e',
      jacketWeaveHex: '#14b8a6',
      jacketDarkColor: 0x115e59,
      cargoHex: '#6b5b45',
      cargoWeaveHex: '#7d6b52',
      packHex: '#8e734f',
      packWeaveHex: '#a38761',
      skinColor: 0xdca57c,
      hairColor: 0x2e1d12,
      leatherColor: 0x4b2d1b,
      scarfColor: scarfColorHex,
      headGear: 'explorer',
      accentColor: 0x2dd4bf,
      showBackpack: true,
    };
  }

  const headGearMap: Record<CharacterStyle['headGear'], ExplorerPalette['headGear']> = {
    cap_headphones: 'explorer',
    ponytail: 'ponytail',
    twin_buns_visor: 'twin_buns_visor',
    spiky_goggles: 'spiky_goggles',
    beanie: 'beanie',
  };

  return {
    jacketHex: hexNumToCss(style.topColor),
    jacketWeaveHex: lightenCss(style.topColor, 0.16),
    jacketDarkColor: style.sleeveColor,
    cargoHex: hexNumToCss(style.pantsColor),
    cargoWeaveHex: lightenCss(style.pantsColor, 0.14),
    packHex: hexNumToCss(style.backpackPrimary),
    packWeaveHex: lightenCss(style.backpackPrimary, 0.16),
    skinColor: style.skinColor,
    hairColor: style.hairColor,
    leatherColor: style.shoeColor,
    scarfColor: style.accentStripe ?? style.topAccent,
    headGear: headGearMap[style.headGear] ?? 'explorer',
    accentColor: style.topAccent,
    showBackpack: style.hasBackpack,
  };
}

/**
 * Generates a crisp procedural woven fabric + subtle wear texture for tactical gear & canvas.
 */
function createWovenFabricTexture(baseHex: string, weaveHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = weaveHex;
  for (let y = 0; y < 64; y += 4) {
    for (let x = (y % 8 === 0 ? 0 : 2); x < 64; x += 4) {
      ctx.fillRect(x, y, 2, 1);
    }
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(1.5, 1.5, 61, 61);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp high-contrast FIFA / eFootball-style overhead player marker texture:
 * bold white "YOU" label with dark drop shadow above a glowing red downward triangle arrow (▼)
 * with white inner rim and dark outer outline for instant readability over bright skies & buildings.
 */
function createPlayerOverheadArrowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 256, 256);

  // 1. Crisp bold "YOU" label above the red arrow
  ctx.save();
  ctx.font = '900 54px "Fredoka", "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.85)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.lineWidth = 11;
  ctx.strokeStyle = '#0f172a';
  ctx.strokeText('YOU', 128, 52);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('YOU', 128, 52);
  ctx.restore();

  // 2. Inverted Red Triangle Arrow (▼) with soft red outer glow + crisp dark/white contrast outlines
  const topY = 98;
  const tipY = 228;
  const leftX = 56;
  const rightX = 200;

  const traceTriangle = (inset = 0) => {
    ctx.beginPath();
    ctx.moveTo(leftX + inset * 1.15, topY + inset * 0.72);
    ctx.lineTo(rightX - inset * 1.15, topY + inset * 0.72);
    ctx.lineTo(128, tipY - inset * 1.45);
    ctx.closePath();
  };

  // Soft glowing red halo behind the triangle
  ctx.save();
  ctx.shadowColor = 'rgba(255, 32, 48, 0.92)';
  ctx.shadowBlur = 24;
  traceTriangle(0);
  ctx.fillStyle = '#ff1f2d';
  ctx.fill();
  ctx.restore();

  // Bold dark outer contrast stroke + crisp white inner outline
  ctx.save();
  ctx.lineJoin = 'round';
  traceTriangle(0);
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  ctx.lineWidth = 9;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Vibrant glowing red gradient fill
  const triGrad = ctx.createLinearGradient(128, topY, 128, tipY);
  triGrad.addColorStop(0, '#ff4d57');
  triGrad.addColorStop(0.45, '#ef1b27');
  triGrad.addColorStop(1, '#b91c1c');
  ctx.fillStyle = triGrad;
  ctx.fill();

  // Specular top sheen highlight
  ctx.beginPath();
  ctx.moveTo(leftX + 20, topY + 11);
  ctx.lineTo(rightX - 20, topY + 11);
  ctx.lineTo(rightX - 30, topY + 26);
  ctx.lineTo(leftX + 30, topY + 26);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds an AAA stylized-realistic 3D Human Parkour Explorer for Solo Parkour Challenge:
 * - Athletic human proportions with full articulated joints (spine, shoulders, elbows, wrists, hips, knees, ankles)
 * - Rugged explorer outfit: tactical olive-slate jacket with rolled sleeves, cargo pants with knee pads,
 *   leather utility belt with brass buckle & pouches, fingerless climbing gloves, worn leather boots,
 *   and a weathered canvas backpack with rolled bedroll & straps
 * - Dynamic textured hair & wind-reactive red/amber adventurer neck scarf
 * - Realistic AAA parkour animations: stride with shoulder sway & foot-plant sync, hurdle-vault jump,
 *   tucked double-jump front-flip, baseball-style ground slide with trailing hand, cliff-edge windmill balance,
 *   and stumble-and-recover combat roll on respawn
 */
export function createExplorerCharacter(
  contactShadowTex: THREE.Texture,
  scarfColorHex = 0xd93829,
  callbacks?: ExplorerMotionCallbacks,
  options?: ExplorerCharacterOptions,
): RunnerCharacterRig {
  const runnerId: RunnerId = options?.runnerId ?? 'player';
  const isCasualSolo = Boolean(options?.casualOutdoorSolo);
  const palette = resolveExplorerPalette(
    runnerId,
    scarfColorHex,
    options?.style,
    options?.useDefaultExplorerPalette ?? false,
    isCasualSolo,
  );

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.MeshStandardMaterial[] = [];
  const vfxMaterials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const makeMat = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(params);
    materials.push(m);
    return m;
  };
  const trackVfxMat = <T extends THREE.Material>(m: T): T => {
    vfxMaterials.push(m);
    return m;
  };

  const jacketTex = createWovenFabricTexture(palette.jacketHex, palette.jacketWeaveHex);
  const canvasTex = createWovenFabricTexture(palette.packHex, palette.packWeaveHex);
  const cargoTex = createWovenFabricTexture(palette.cargoHex, palette.cargoWeaveHex);
  if (jacketTex) textures.push(jacketTex);
  if (canvasTex) textures.push(canvasTex);
  if (cargoTex) textures.push(cargoTex);

  // PBR-tuned materials: smooth skin, woven matte cloth, worn leather, polished metallic brass
  const skinMat = makeMat({
    color: palette.skinColor,
    roughness: 0.54,
    metalness: 0.02,
  });
  const jacketMat = makeMat({
    color: jacketTex ? 0xffffff : new THREE.Color(palette.jacketHex),
    ...(jacketTex ? { map: jacketTex } : {}),
    roughness: 0.84,
    metalness: 0.04,
  });

  const jacketDarkMat = makeMat({
    color: palette.jacketDarkColor,
    roughness: 0.86,
    metalness: 0.05,
  });
  const henleyMat = makeMat({
    color: 0xe6dcc8,
    roughness: 0.82,
    metalness: 0.02,
  });
  const cargoMat = makeMat({
    color: cargoTex ? 0xffffff : new THREE.Color(palette.cargoHex),
    ...(cargoTex ? { map: cargoTex } : {}),
    roughness: 0.88,
    metalness: 0.03,
  });

  const kneePadMat = makeMat({
    color: 0x2d2925,
    roughness: 0.72,
    metalness: 0.1,
  });
  const leatherMat = makeMat({
    color: palette.leatherColor,
    roughness: 0.58,
    metalness: 0.08,
  });
  const darkLeatherMat = makeMat({
    color: 0x281c16,
    roughness: 0.62,
    metalness: 0.08,
  });
  const bootSoleMat = makeMat({
    color: 0x181615,
    roughness: 0.92,
    metalness: 0.04,
  });
  const brassMat = makeMat({
    color: 0xd9a83e,
    roughness: 0.24,
    metalness: 0.88,
  });
  const accentMat = makeMat({
    color: palette.accentColor,
    roughness: 0.42,
    metalness: 0.2,
  });
  const backpackMat = makeMat({
    color: canvasTex ? 0xffffff : new THREE.Color(palette.packHex),
    ...(canvasTex ? { map: canvasTex } : {}),
    roughness: 0.88,
    metalness: 0.03,
  });

  const bedrollMat = makeMat({
    color: 0x56634a,
    roughness: 0.9,
    metalness: 0.02,
  });
  const ropeMat = makeMat({
    color: 0xc2a878,
    roughness: 0.92,
    metalness: 0.02,
  });
  const hairMat = makeMat({
    color: palette.hairColor,
    roughness: 0.66,
    metalness: 0.06,
  });
  const eyeWhiteMat = makeMat({
    color: 0xf8fafc,
    roughness: 0.3,
    metalness: 0.0,
  });
  const irisMat = makeMat({
    color: 0x1f2937,
    roughness: 0.25,
    metalness: 0.05,
  });

  // Rich crimson-amber or outfit-matched adventurer scarf
  const scarfColor =
    runnerId === 'player' && (options?.useDefaultExplorerPalette ?? !options?.style)
      ? new THREE.Color(palette.scarfColor).lerp(new THREE.Color(0xd93f21), 0.45)
      : new THREE.Color(palette.scarfColor);
  const scarfMat = makeMat({
    color: scarfColor,
    roughness: 0.82,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // ── FIFA / eFootball-Style Player Overhead Red Arrow ("YOU" + ▼) & Ground Selection Ring (Player in Race Mode ONLY) ──
  const hasPlayerIndicator = Boolean(options?.showPlayerIndicator) && runnerId === 'player';
  let playerArrowSprite: THREE.Sprite | null = null;
  let playerGroundRingGroup: THREE.Group | null = null;
  let playerRingOuterMat: THREE.MeshBasicMaterial | null = null;
  let playerRingInnerMat: THREE.MeshBasicMaterial | null = null;

  if (hasPlayerIndicator) {
    const arrowTex = createPlayerOverheadArrowTexture();
    if (arrowTex) textures.push(arrowTex);
    const arrowMat = trackVfxMat(
      new THREE.SpriteMaterial({
        ...(arrowTex ? { map: arrowTex } : { color: 0xff2233 }),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    playerArrowSprite = new THREE.Sprite(arrowMat);
    playerArrowSprite.name = 'player_overhead_indicator';
    playerArrowSprite.scale.set(0.92, 0.92, 1);
    playerArrowSprite.position.set(0, 2.55, 0);
    playerArrowSprite.renderOrder = 999;
    root.add(playerArrowSprite);

    playerGroundRingGroup = new THREE.Group();
    playerGroundRingGroup.name = 'player_ground_ring';
    playerGroundRingGroup.position.set(0, 0.048, 0);

    playerRingOuterMat = trackVfxMat(
      new THREE.MeshBasicMaterial({
        color: 0xff2432,
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    );
    const outerRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.56, 0.72, 36)),
      playerRingOuterMat,
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.renderOrder = 10;
    playerGroundRingGroup.add(outerRing);

    playerRingInnerMat = trackVfxMat(
      new THREE.MeshBasicMaterial({
        color: 0xff5a66,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    );
    const innerGlowRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.4, 0.56, 36)),
      playerRingInnerMat,
    );
    innerGlowRing.rotation.x = -Math.PI / 2;
    innerGlowRing.renderOrder = 9;
    playerGroundRingGroup.add(innerGlowRing);

    root.add(playerGroundRingGroup);
  }

  // ── PELVIS, CARGO WAIST & LEATHER UTILITY BELT ──
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.94, 0);
  bodyPivot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.36, 0.17, 0.23)),
    cargoMat,
  );
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvisGroup.add(pelvisMesh);

  // Rugged leather utility belt & pouches (hidden in casual outdoor solo t-shirt/shorts mode)
  if (!isCasualSolo) {
    const beltMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.39, 0.065, 0.255)),
      leatherMat,
    );
    beltMesh.position.set(0, 0.06, 0);
    beltMesh.castShadow = true;
    pelvisGroup.add(beltMesh);

    const buckleOuter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.082, 0.075, 0.024)),
      brassMat,
    );
    buckleOuter.position.set(0, 0.06, -0.132);
    pelvisGroup.add(buckleOuter);

    for (const side of [-1, 1]) {
      const pouch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.07, 0.11, 0.12)),
        darkLeatherMat,
      );
      pouch.position.set(side * 0.215, 0.02, 0.02);
      pouch.castShadow = true;
      pelvisGroup.add(pouch);

      const clasp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.018, 0.024, 0.026)),
        brassMat,
      );
      clasp.position.set(side * 0.252, 0.03, 0.02);
      pelvisGroup.add(clasp);
    }
    const backPouch = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.095, 0.065)),
      leatherMat,
    );
    backPouch.position.set(-0.08, 0.02, 0.145);
    backPouch.castShadow = true;
    pelvisGroup.add(backPouch);

    const carabiner = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.028, 0.007, 6, 12)),
      brassMat,
    );
    carabiner.position.set(0.11, 0.01, 0.14);
    carabiner.rotation.x = 0.2;
    pelvisGroup.add(carabiner);
  }

  // ── ARTICULATED SPINE & TACTICAL EXPLORER JACKET ──
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.0, 0);
  bodyPivot.add(torsoGroup);

  // Athletic tapered lower torso (abdomen)
  const lowerTorso = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.165, 0.145, 0.22, 12)),
    jacketMat,
  );
  lowerTorso.scale.set(1.16, 1.0, 0.78);
  lowerTorso.position.set(0, 0.11, 0);
  lowerTorso.castShadow = true;
  lowerTorso.receiveShadow = true;
  torsoGroup.add(lowerTorso);

  // Broad muscular upper chest in fitted tactical jacket
  const upperChest = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.205, 0.165, 0.31, 14)),
    jacketMat,
  );
  upperChest.scale.set(1.18, 1.0, 0.76);
  upperChest.position.set(0, 0.36, 0);
  upperChest.castShadow = true;
  upperChest.receiveShadow = true;
  torsoGroup.add(upperChest);

  if (!isCasualSolo) {
    // Warm cream henley shirt visible at open front V-neck
    const frontShirt = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.26, 0.04)),
      henleyMat,
    );
    frontShirt.position.set(0, 0.37, -0.145);
    torsoGroup.add(frontShirt);

    // Reinforced leather shoulder patches & standing jacket collar
    for (const side of [-1, 1]) {
      const patch = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.06, 0.19)),
        leatherMat,
      );
      patch.position.set(side * 0.165, 0.49, 0.0);
      patch.rotation.z = -side * 0.18;
      patch.castShadow = true;
      torsoGroup.add(patch);
    }

    const jacketCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.105, 0.125, 0.085, 12, 1, true)),
      jacketDarkMat,
    );
    jacketCollar.position.set(0, 0.525, 0.01);
    torsoGroup.add(jacketCollar);
  } else {
    // Clean crew-neck athletic t-shirt collar
    const teeCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.085, 0.018, 6, 14)),
      jacketDarkMat,
    );
    teeCollar.rotation.x = Math.PI / 2;
    teeCollar.position.set(0, 0.515, 0.0);
    torsoGroup.add(teeCollar);
  }

  // Urban parkour draped hood collar (Zoe)
  if (palette.hasHood) {
    const hoodDrape = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.14)),
      jacketDarkMat,
    );
    hoodDrape.position.set(0, 0.48, 0.14);
    hoodDrape.rotation.x = 0.28;
    hoodDrape.castShadow = true;
    torsoGroup.add(hoodDrape);
  }

  // Sleek athletic tracksuit / pro-runner racing stripes across back & chest (Maya & Blaze)
  if (palette.hasTrackStripes) {
    const backStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.065, 0.04)),
      jacketDarkMat,
    );
    backStripe.position.set(0, 0.41, 0.148);
    torsoGroup.add(backStripe);
    const vTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.035)),
      jacketDarkMat,
    );
    vTrim.position.set(0, 0.25, 0.146);
    torsoGroup.add(vTrim);
  }

  // Cross-chest diagonal leather harness strap + brass chest clip (Explorer mode only)
  const chestStrap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.56, 0.285)),
    leatherMat,
  );
  chestStrap.position.set(0, 0.29, 0);
  chestStrap.rotation.z = 0.58;
  chestStrap.visible = palette.showBackpack && !isCasualSolo;
  torsoGroup.add(chestStrap);

  // ── BACKPACK (HERO VIEW FROM BEHIND!) ──
  const backpackGroup = new THREE.Group();
  backpackGroup.position.set(0, 0.32, isCasualSolo ? 0.18 : 0.195);
  backpackGroup.visible = palette.showBackpack;
  torsoGroup.add(backpackGroup);

  const packBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isCasualSolo ? 0.28 : 0.31, isCasualSolo ? 0.36 : 0.39, isCasualSolo ? 0.14 : 0.16)),
    backpackMat,
  );
  packBody.castShadow = true;
  packBody.receiveShadow = true;
  backpackGroup.add(packBody);

  const packFlap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isCasualSolo ? 0.27 : 0.325, isCasualSolo ? 0.085 : 0.11, isCasualSolo ? 0.15 : 0.175)),
    isCasualSolo ? darkLeatherMat : backpackMat,
  );
  packFlap.position.set(0, 0.15, 0.005);
  packFlap.rotation.x = 0.08;
  packFlap.castShadow = true;
  backpackGroup.add(packFlap);

  const packLowerPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isCasualSolo ? 0.22 : 0.25, 0.13, 0.05)),
    backpackMat,
  );
  packLowerPocket.position.set(0, -0.09, 0.085);
  packLowerPocket.castShadow = true;
  backpackGroup.add(packLowerPocket);

  for (const side of [-1, 1]) {
    if (!isCasualSolo) {
      const vStrap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.036, 0.38, 0.025)),
        leatherMat,
      );
      vStrap.position.set(side * 0.095, 0.01, 0.086);
      backpackGroup.add(vStrap);

      const brassClasp = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.046, 0.036, 0.032)),
        brassMat,
      );
      brassClasp.position.set(side * 0.095, 0.05, 0.092);
      backpackGroup.add(brassClasp);
    }

    const shoulderStrap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.046, 0.42, 0.33)),
      isCasualSolo ? darkLeatherMat : leatherMat,
    );
    shoulderStrap.position.set(side * 0.132, 0.04, -0.165);
    backpackGroup.add(shoulderStrap);
  }

  if (!isCasualSolo) {
    const bedroll = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.35, 10)),
      bedrollMat,
    );
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, 0.25, -0.01);
    bedroll.castShadow = true;
    backpackGroup.add(bedroll);

    for (const side of [-1, 1]) {
      const tieStrap = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.067, 0.067, 0.026, 10)),
        leatherMat,
      );
      tieStrap.rotation.z = Math.PI / 2;
      tieStrap.position.set(side * 0.1, 0.25, -0.01);
      backpackGroup.add(tieStrap);
    }

    const ropeCoil = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.065, 0.019, 7, 14)),
      ropeMat,
    );
    ropeCoil.rotation.y = Math.PI / 2;
    ropeCoil.position.set(0.175, -0.02, 0.01);
    ropeCoil.castShadow = true;
    backpackGroup.add(ropeCoil);

    const canteen = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.042, 0.045, 0.13, 10)),
      brassMat,
    );
    canteen.position.set(-0.18, -0.08, 0.01);
    backpackGroup.add(canteen);
  }

  // ── RED/AMBER ADVENTURER NECK SCARF + FLOWING CLOTH TAILS (hidden in casual outdoor solo mode) ──
  const scarfWrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.105, 0.042, 8, 16)),
    scarfMat,
  );
  scarfWrap.rotation.x = Math.PI / 2 + 0.16;
  scarfWrap.position.set(0, 0.545, 0.01);
  scarfWrap.castShadow = true;
  scarfWrap.visible = !isCasualSolo;
  torsoGroup.add(scarfWrap);

  const scarfKnot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.052, 8, 8)),
    scarfMat,
  );
  scarfKnot.position.set(0.11, 0.56, 0.09);
  scarfKnot.visible = !isCasualSolo;
  torsoGroup.add(scarfKnot);

  const buildScarfTail = (
    linkCount: number,
    linkLen: number,
    widthStart: number,
    offsetX: number,
    offsetY: number,
  ): THREE.Group[] => {
    const pivots: THREE.Group[] = [];
    let parent: THREE.Object3D = torsoGroup;
    for (let i = 0; i < linkCount; i++) {
      const pivot = new THREE.Group();
      if (i === 0) {
        pivot.position.set(offsetX, 0.57 + offsetY, 0.105);
      } else {
        pivot.position.set(0, 0, linkLen);
      }
      const w = widthStart * (1 - i * 0.09);
      const segGeo = trackGeo(new THREE.BoxGeometry(w, 0.018, linkLen * 1.12));
      const segMesh = new THREE.Mesh(segGeo, scarfMat);
      segMesh.position.set(0, 0, linkLen * 0.5);
      segMesh.castShadow = true;
      pivot.add(segMesh);
      parent.add(pivot);
      pivots.push(pivot);
      parent = pivot;
    }
    return pivots;
  };

  const scarfMainChain = isCasualSolo ? [] : buildScarfTail(6, 0.185, 0.125, 0.12, 0.025);
  const scarfSubChain = isCasualSolo ? [] : buildScarfTail(5, 0.16, 0.088, 0.165, -0.005);

  // ── ARTICULATED NECK, SCULPTED HUMAN HEAD & DYNAMIC TEXTURED HAIR ──
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.058, 0.068, 0.11, 10)),
    skinMat,
  );
  neck.position.set(0, 0.04, 0);
  neck.castShadow = true;
  headGroup.add(neck);

  // Sculpted human head (cranium + tapered athletic jawline)
  const cranium = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.135, 16, 14)),
    skinMat,
  );
  cranium.scale.set(0.92, 1.06, 0.98);
  cranium.position.set(0, 0.2, 0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.105, 0.072, 0.11, 10)),
    skinMat,
  );
  jaw.scale.set(0.95, 1.0, 0.92);
  jaw.position.set(0, 0.115, -0.02);
  headGroup.add(jaw);

  // Ears, nose, brow & determined explorer eyes
  const earGeo = trackGeo(new THREE.SphereGeometry(0.032, 8, 8));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.45, 1.0, 0.72);
    ear.position.set(side * 0.125, 0.19, 0.01);
    headGroup.add(ear);

    const eyeWhite = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.022, 8, 8)),
      eyeWhiteMat,
    );
    eyeWhite.position.set(side * 0.044, 0.205, -0.118);
    headGroup.add(eyeWhite);

    const iris = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.013, 8, 8)),
      irisMat,
    );
    iris.position.set(side * 0.044, 0.205, -0.134);
    headGroup.add(iris);

    const brow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.014, 0.018)),
      hairMat,
    );
    brow.position.set(side * 0.046, 0.236, -0.124);
    brow.rotation.z = side * -0.12;
    headGroup.add(brow);
  }

  const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.055, 6)), skinMat);
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, 0.175, -0.136);
  headGroup.add(nose);

  // Dynamic sculpted layered explorer hair crown + wind-reactive hair strands
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.145, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat,
  );
  hairCap.scale.set(0.96, 1.04, 1.04);
  hairCap.position.set(0, 0.222, 0.016);
  hairCap.rotation.x = 0.26;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Swept front adventurer fringe
  const fringe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.21, 0.065, 0.09)),
    hairMat,
  );
  fringe.position.set(-0.01, 0.295, -0.075);
  fringe.rotation.set(0.32, 0.12, -0.1);
  headGroup.add(fringe);

  // Flowing back & nape hair locks (hidden for short neat hair in casualOutdoorSolo mode)
  const hairTailPivots: THREE.Group[] = [];
  if (!isCasualSolo) {
    const lockSpecs = [
      { x: 0, y: 0.2, z: 0.12, w: 0.14, h: 0.16, d: 0.065 },
      { x: -0.085, y: 0.21, z: 0.095, w: 0.085, h: 0.15, d: 0.06 },
      { x: 0.085, y: 0.21, z: 0.095, w: 0.085, h: 0.15, d: 0.06 },
      { x: 0.02, y: 0.285, z: 0.09, w: 0.13, h: 0.11, d: 0.075 },
    ];
    for (const spec of lockSpecs) {
      const hp = new THREE.Group();
      hp.position.set(spec.x, spec.y, spec.z);
      const lockMesh = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(spec.w * 0.55, spec.h, 6)),
        hairMat,
      );
      lockMesh.rotation.x = Math.PI * 0.85;
      lockMesh.position.set(0, -spec.h * 0.35, spec.d * 0.45);
      lockMesh.scale.set(1.15, 1.0, 0.65);
      lockMesh.castShadow = true;
      hp.add(lockMesh);
      headGroup.add(hp);
      hairTailPivots.push(hp);
    }
  }

  // Distinct athletic headgear for Maya, Zoe, Blaze, and special skins
  if (palette.headGear === 'ponytail') {
    // Maya: High sporty ponytail with crisp white athletic tie
    const ponyPivot = new THREE.Group();
    ponyPivot.position.set(0, 0.3, 0.12);
    const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.044, 0.016, 6, 12)), accentMat);
    ponyPivot.add(tie);
    const tailUpper = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), hairMat);
    tailUpper.position.set(0, 0.02, 0.045);
    ponyPivot.add(tailUpper);
    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.072, 0.34, 8)), hairMat);
    tail.rotation.x = Math.PI * 0.84;
    tail.position.set(0, -0.14, 0.11);
    tail.castShadow = true;
    ponyPivot.add(tail);
    headGroup.add(ponyPivot);
    hairTailPivots.push(ponyPivot);
  } else if (palette.headGear === 'twin_buns_visor') {
    // Zoe: Iconic twin high space-buns + purple urban visor cap
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.076, 10, 8)), hairMat);
      bun.position.set(side * 0.125, 0.34, 0.04);
      bun.castShadow = true;
      headGroup.add(bun);
      const bunRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.058, 0.014, 6, 12)), accentMat);
      bunRing.position.set(side * 0.115, 0.32, 0.04);
      bunRing.rotation.z = side * 0.55;
      headGroup.add(bunRing);
    }
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.14, 0.024, 6, 16)),
      accentMat,
    );
    band.rotation.x = Math.PI / 2 - 0.14;
    band.position.set(0, 0.25, 0.0);
    headGroup.add(band);
    const brim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.25, 0.02, 0.13)),
      accentMat,
    );
    brim.position.set(0, 0.255, -0.145);
    brim.rotation.x = 0.14;
    headGroup.add(brim);
  } else if (palette.headGear === 'spiky_goggles') {
    // Blaze: Multi-spike pro-runner hair crown + metallic tinted sport goggles
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.042, 0.14, 6));
    const spikeCoords: [number, number, number, number, number][] = [
      [0, 0.36, -0.02, -0.25, 0],
      [-0.075, 0.34, 0.01, -0.1, 0.38],
      [0.075, 0.34, 0.01, -0.1, -0.38],
      [0, 0.34, 0.08, 0.38, 0],
      [-0.065, 0.31, 0.1, 0.45, 0.28],
      [0.065, 0.31, 0.1, 0.45, -0.28],
      [0, 0.33, -0.09, -0.52, 0],
    ];
    for (const [sx, sy, sz, rx, rz] of spikeCoords) {
      const spike = new THREE.Mesh(spikeGeo, hairMat);
      spike.position.set(sx, sy, sz);
      spike.rotation.set(rx, 0, rz);
      spike.castShadow = true;
      headGroup.add(spike);
    }
    const strap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.142, 0.02, 6, 16)),
      darkLeatherMat,
    );
    strap.rotation.x = Math.PI / 2 - 0.14;
    strap.position.set(0, 0.255, 0.0);
    headGroup.add(strap);
    const tintedLensMat = makeMat({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.82,
    });
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.024, 10)),
        darkLeatherMat,
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(side * 0.054, 0.268, -0.126);
      headGroup.add(rim);
      const lens = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 10)),
        tintedLensMat,
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * 0.054, 0.268, -0.132);
      headGroup.add(lens);
    }
  } else if (palette.headGear === 'beanie') {
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      jacketDarkMat,
    );
    dome.position.set(0, 0.23, 0.01);
    dome.castShadow = true;
    headGroup.add(dome);
    const cuff = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.142, 0.026, 6, 16)),
      accentMat,
    );
    cuff.rotation.x = Math.PI / 2 - 0.1;
    cuff.position.set(0, 0.235, 0.01);
    headGroup.add(cuff);
  }

  // ── ARTICULATED 3-JOINT ARMS (SHOULDER -> ROLLED SLEEVE -> ELBOW -> FOREARM -> WRIST -> GLOVES / WRIST WRAPS) ──
  const sleeveGeo = trackGeo(new THREE.CapsuleGeometry(0.066, 0.17, 6, 10));
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.074, 0.07, 0.055, 10));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.048, 0.2, 6, 10));
  const glovePalmGeo = trackGeo(new THREE.BoxGeometry(0.072, 0.088, 0.054));
  const fingersGeo = trackGeo(new THREE.BoxGeometry(0.064, 0.042, 0.036));
  const watchGeo = trackGeo(new THREE.CylinderGeometry(0.053, 0.053, 0.036, 10));
  const wristWrapGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.052, 0.095, 10));

  const buildExplorerArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.255, 0.46, 0);
    torsoGroup.add(shoulder);

    if (isCasualSolo) {
      // Short-sleeve sky-blue athletic t-shirt + bare athletic upper arm & forearm
      const shortSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.068, 0.064, 0.16, 10)),
        jacketMat,
      );
      shortSleeve.position.set(0, -0.075, 0);
      shortSleeve.castShadow = true;
      shoulder.add(shortSleeve);

      const bareUpper = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.052, 0.13, 6, 10)),
        skinMat,
      );
      bareUpper.position.set(0, -0.2, 0);
      bareUpper.castShadow = true;
      shoulder.add(bareUpper);
    } else {
      // Tactical jacket sleeve (or black compression sleeve for Blaze's pro-runner vest)
      const upperSleeve = new THREE.Mesh(
        sleeveGeo,
        palette.sleeveUseDark ? jacketDarkMat : jacketMat,
      );
      upperSleeve.position.set(0, -0.125, 0);
      upperSleeve.castShadow = true;
      shoulder.add(upperSleeve);

      const rolledCuff = new THREE.Mesh(cuffGeo, jacketDarkMat);
      rolledCuff.position.set(0, -0.235, 0);
      rolledCuff.castShadow = true;
      shoulder.add(rolledCuff);
    }

    // Articulated Elbow + muscular forearm
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.285, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.set(0, -0.135, 0);
    forearm.castShadow = true;
    elbow.add(forearm);

    if (palette.hasWristWraps) {
      // Maya: Sporty white athletic wrist wraps on both arms
      const wrap = new THREE.Mesh(wristWrapGeo, accentMat);
      wrap.position.set(0, -0.215, 0);
      elbow.add(wrap);
    } else if (side === -1 && !isCasualSolo) {
      // Rugged explorer field watch on left wrist
      const watchBand = new THREE.Mesh(watchGeo, darkLeatherMat);
      watchBand.position.set(0, -0.225, 0);
      elbow.add(watchBand);
      const watchDial = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.015, 8)),
        brassMat,
      );
      watchDial.rotation.z = Math.PI / 2;
      watchDial.position.set(-0.052, -0.225, 0);
      elbow.add(watchDial);
    }

    // Articulated Wrist + Hands (bare hands for casual outdoor solo / Maya, fingerless gloves for explorer)
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.265, 0);
    elbow.add(wrist);

    const glovePalm = new THREE.Mesh(
      glovePalmGeo,
      palette.hasWristWraps || isCasualSolo ? skinMat : darkLeatherMat,
    );
    glovePalm.position.set(0, -0.042, 0);
    glovePalm.castShadow = true;
    wrist.add(glovePalm);

    if (!palette.hasWristWraps && !isCasualSolo) {
      const knuckleGuard = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.075, 0.024, 0.024)),
        leatherMat,
      );
      knuckleGuard.position.set(0, -0.068, 0.022);
      wrist.add(knuckleGuard);
    }

    const fingers = new THREE.Mesh(fingersGeo, skinMat);
    fingers.position.set(0, -0.098, -0.004);
    wrist.add(fingers);

    return { shoulder, elbow, wrist };
  };

  const leftArm = buildExplorerArm(-1);
  const rightArm = buildExplorerArm(1);

  // ── ARTICULATED 3-JOINT LEGS (HIP -> CARGO THIGH -> KNEE PAD -> SHIN -> ANKLE -> LEATHER HIKING BOOT) ──
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.088, 0.28, 6, 10));
  const cargoPocketGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.15, 0.12));
  const kneePadGeo = trackGeo(new THREE.SphereGeometry(0.072, 10, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.29, 6, 10));
  const bootShaftGeo = trackGeo(new THREE.CylinderGeometry(0.074, 0.068, 0.14, 10));
  const bootFootGeo = trackGeo(new THREE.BoxGeometry(0.118, 0.095, 0.25));
  const bootToeGeo = trackGeo(new THREE.SphereGeometry(0.058, 10, 8));
  const bootSoleGeo = trackGeo(new THREE.BoxGeometry(0.126, 0.038, 0.27));

  const buildExplorerLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, 0.88, 0);
    bodyPivot.add(hip);

    const thigh = new THREE.Mesh(
      isCasualSolo ? trackGeo(new THREE.CylinderGeometry(0.098, 0.092, 0.27, 10)) : thighGeo,
      cargoMat,
    );
    thigh.position.set(0, isCasualSolo ? -0.14 : -0.2, 0);
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    if (isCasualSolo) {
      // Bare athletic lower thigh peeking beneath navy shorts
      const bareThigh = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.068, 0.14, 6, 10)),
        skinMat,
      );
      bareThigh.position.set(0, -0.31, 0);
      bareThigh.castShadow = true;
      hip.add(bareThigh);
    } else {
      // Stitched outer cargo pocket
      const pocket = new THREE.Mesh(cargoPocketGeo, cargoMat);
      pocket.position.set(side * 0.085, -0.22, 0.01);
      pocket.castShadow = true;
      hip.add(pocket);
    }

    // Articulated Knee
    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    if (!isCasualSolo) {
      const kneePad = new THREE.Mesh(kneePadGeo, palette.boldKneePads ? accentMat : kneePadMat);
      kneePad.scale.set(
        palette.boldKneePads ? 1.15 : 0.95,
        palette.boldKneePads ? 1.2 : 1.05,
        palette.boldKneePads ? 0.88 : 0.72,
      );
      kneePad.position.set(0, 0.01, -0.058);
      kneePad.castShadow = true;
      knee.add(kneePad);
      if (palette.boldKneePads) {
        const kneeStrap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.076, 0.076, 0.06, 10)),
          darkLeatherMat,
        );
        kneeStrap.position.set(0, 0.01, 0);
        knee.add(kneeStrap);
      }
    }

    // Bare athletic calf in shorts mode, or cargo pants shin in explorer/race modes
    const shin = new THREE.Mesh(shinGeo, isCasualSolo ? skinMat : cargoMat);
    shin.position.set(0, -0.19, 0);
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    // Articulated Ankle + Sneakers (casual solo) or Boots (explorer/race)
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.39, 0);
    knee.add(ankle);

    if (isCasualSolo) {
      const sock = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.064, 0.062, 0.09, 10)),
        eyeWhiteMat,
      );
      sock.position.set(0, 0.035, 0);
      ankle.add(sock);

      const sneakerUpper = new THREE.Mesh(bootFootGeo, leatherMat);
      sneakerUpper.position.set(0, -0.03, -0.045);
      sneakerUpper.castShadow = true;
      ankle.add(sneakerUpper);

      const sneakerSole = new THREE.Mesh(bootSoleGeo, eyeWhiteMat);
      sneakerSole.position.set(0, -0.072, -0.05);
      ankle.add(sneakerSole);
    } else {
      const bootShaft = new THREE.Mesh(bootShaftGeo, leatherMat);
      bootShaft.position.set(0, 0.035, 0);
      bootShaft.castShadow = true;
      ankle.add(bootShaft);

      const bootBody = new THREE.Mesh(bootFootGeo, leatherMat);
      bootBody.position.set(0, -0.03, -0.045);
      bootBody.castShadow = true;
      ankle.add(bootBody);

      const bootToe = new THREE.Mesh(bootToeGeo, darkLeatherMat);
      bootToe.scale.set(1.0, 0.78, 1.15);
      bootToe.position.set(0, -0.032, -0.155);
      ankle.add(bootToe);

      const bootSole = new THREE.Mesh(bootSoleGeo, bootSoleMat);
      bootSole.position.set(0, -0.072, -0.05);
      ankle.add(bootSole);

      for (let e = 0; e < 2; e++) {
        const eyelet = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.075, 0.012, 0.014)),
          brassMat,
        );
        eyelet.position.set(0, 0.025 + e * 0.035, -0.072);
        ankle.add(eyelet);
      }
    }

    return { hip, knee, ankle };
  };

  const leftLeg = buildExplorerLeg(-1);
  const rightLeg = buildExplorerLeg(1);

  // ── ALL-MODE POWER-UP VFX: JETPACK, MAGNET, SHIELD, FREEZE, NITRO, STUN ──
  const shieldMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  );
  const shieldWireMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.52,
      wireframe: true,
      depthWrite: false,
    }),
  );
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 1.0, 0);
  shieldGroup.visible = false;
  const shieldGeo = trackGeo(new THREE.IcosahedronGeometry(1.06, 1));
  shieldGroup.add(new THREE.Mesh(shieldGeo, shieldMat));
  shieldGroup.add(new THREE.Mesh(shieldGeo, shieldWireMat));
  bodyPivot.add(shieldGroup);

  const iceMat = trackVfxMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.62,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const iceBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.92, 1.15)), iceMat);
  iceBlock.position.set(0, 0.98, 0);
  iceBlock.visible = false;
  bodyPivot.add(iceBlock);

  const nitroFlameMat = trackVfxMat(
    new THREE.MeshBasicMaterial({ color: 0xff7b00, transparent: true, opacity: 0.9 }),
  );
  const nitroCoreMat = trackVfxMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const nitroGroup = new THREE.Group();
  nitroGroup.position.set(0, 0.85, 0.44);
  nitroGroup.visible = false;
  const nitroConeGeo = trackGeo(new THREE.ConeGeometry(0.22, 1.05, 8));
  const nitroOuter = new THREE.Mesh(nitroConeGeo, nitroFlameMat);
  nitroOuter.rotation.x = Math.PI / 2;
  nitroOuter.position.set(0, 0, 0.42);
  nitroGroup.add(nitroOuter);
  const nitroInner = new THREE.Mesh(nitroConeGeo, nitroCoreMat);
  nitroInner.rotation.x = Math.PI / 2;
  nitroInner.scale.set(0.55, 0.72, 0.55);
  nitroInner.position.set(0, 0, 0.28);
  nitroGroup.add(nitroInner);
  bodyPivot.add(nitroGroup);

  const stunStarMat = trackVfxMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  const stunGroup = new THREE.Group();
  stunGroup.position.set(0, 1.98, 0);
  stunGroup.visible = false;
  const stunStarGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
  for (let s = 0; s < 3; s++) {
    const a = (s * Math.PI * 2) / 3;
    const star = new THREE.Mesh(stunStarGeo, stunStarMat);
    star.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
    stunGroup.add(star);
  }
  bodyPivot.add(stunGroup);

  const jetpackGroup = new THREE.Group();
  jetpackGroup.position.set(0, 0.31, palette.showBackpack ? 0.3 : 0.22);
  jetpackGroup.visible = false;
  const jpMetalMat = trackVfxMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 }),
  );
  const jpFlameMat = trackVfxMat(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 }),
  );
  const jpFlameMeshes: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const tank = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.075, 0.42, 10)),
      jpMetalMat,
    );
    tank.position.set(side * 0.115, 0.03, 0);
    jetpackGroup.add(tank);

    const nozzle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.068, 0.1, 10)),
      darkLeatherMat,
    );
    nozzle.position.set(side * 0.115, -0.22, 0);
    jetpackGroup.add(nozzle);

    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.42, 8)), jpFlameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(side * 0.115, -0.45, 0);
    jetpackGroup.add(flame);
    jpFlameMeshes.push(flame);
  }
  torsoGroup.add(jetpackGroup);

  const magnetRingMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const magnetRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.76, 0.94, 24)),
    magnetRingMat,
  );
  magnetRing.rotation.x = -Math.PI / 2;
  magnetRing.position.set(0, 0.14, 0);
  magnetRing.visible = false;
  root.add(magnetRing);

  // Ground contact shadow disc
  const shadowMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.42, 1.42)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  // Championship Podium Celebration Props (hidden outside championship podium victory)
  const podiumTrophy = createGoldenTrophyProp(trackGeo, trackVfxMat);
  podiumTrophy.position.set(0, 0.88, -0.2);
  podiumTrophy.visible = false;
  torsoGroup.add(podiumTrophy);

  const silverMedal = createNeckMedalProp(2, trackGeo, trackVfxMat);
  silverMedal.position.set(0, 0.43, -0.155);
  silverMedal.visible = false;
  torsoGroup.add(silverMedal);

  const bronzeMedal = createNeckMedalProp(3, trackGeo, trackVfxMat);
  bronzeMedal.position.set(0, 0.43, -0.155);
  bronzeMedal.visible = false;
  torsoGroup.add(bronzeMedal);

  let runCycle = 0;
  let lastFootSign = 0;
  let slideDustAccum = 0;
  let podiumRole: PodiumRole = 'none';

  const rig: RunnerCharacterRig = {
    id: runnerId,
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArmPivot: leftArm.shoulder,
    rightArmPivot: rightArm.shoulder,
    rightHandPivot: rightArm.wrist,
    leftLegPivot: leftLeg.hip,
    rightLegPivot: rightLeg.hip,
    shadowDisc,
    materials,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    wasGrounded: true,
    setPodiumCelebration(role: PodiumRole) {
      podiumRole = role;
      podiumTrophy.visible = role === 'podium_1st';
      silverMedal.visible = role === 'podium_2nd';
      bronzeMedal.visible = role === 'podium_3rd';
    },
    update(state: RunnerState, phase: GamePhase, dt: number, elapsed: number) {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);

      root.position.set(state.worldX, 0, state.worldZ);
      root.rotation.y = state.yaw;

      const onPodium = phase === 'victory' && podiumRole !== 'none';
      if (!onPodium) {
        podiumTrophy.visible = false;
        silverMedal.visible = false;
        bronzeMedal.visible = false;
      } else {
        podiumTrophy.visible = podiumRole === 'podium_1st';
        silverMedal.visible = podiumRole === 'podium_2nd';
        bronzeMedal.visible = podiumRole === 'podium_3rd';
      }

      // Ground contact shadow dynamically tightens & softens with altitude (or rests flush on podium deck)
      const shadowScale = onPodium ? 1.0 : Math.max(0.32, 1.0 - state.y * 0.18);
      shadowDisc.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = onPodium
        ? 0.52
        : state.overGap
          ? 0.08
          : Math.max(0.14, 0.62 - state.y * 0.14);
      shadowDisc.position.y = onPodium ? state.y + 0.025 : 0.04;

      // FIFA / eFootball-style Player Overhead Red Arrow ("YOU" + ▼) & Ground Selection Ring
      if (playerArrowSprite && playerGroundRingGroup && playerRingOuterMat && playerRingInnerMat) {
        const showInPhase = phase !== 'title';
        playerArrowSprite.visible = showInPhase;
        playerGroundRingGroup.visible = showInPhase;
        if (showInPhase) {
          const headTopOffset = onPodium
            ? podiumRole === 'podium_1st'
              ? 3.05
              : 2.58
            : state.slideTimer > 0
              ? 1.88
              : 2.55;
          const bob = Math.sin(elapsed * 5.4) * 0.11;
          playerArrowSprite.position.set(0, state.y + headTopOffset + bob, 0);

          const ringPulse = 1 + Math.sin(elapsed * 4.6) * 0.055;
          playerGroundRingGroup.scale.set(ringPulse, 1, ringPulse);
          playerGroundRingGroup.position.y = onPodium ? state.y + 0.032 : 0.048;
          const ringFade = onPodium
            ? 0.9
            : state.overGap
              ? 0.16
              : Math.max(0.24, 1.0 - state.y * 0.18);
          playerRingOuterMat.opacity = 0.76 * ringFade;
          playerRingInnerMat.opacity = 0.28 * ringFade;
        }
      }

      // Punchy squash-and-stretch feedback on landing, jump takeoff & slide
      if (!rig.wasGrounded && state.grounded) {
        rig.scaleX = 1.16;
        rig.scaleY = 0.81;
        rig.scaleZ = 1.16;
      } else if (rig.wasGrounded && !state.grounded && state.vy > 1) {
        rig.scaleX = 0.89;
        rig.scaleY = 1.14;
        rig.scaleZ = 0.89;
      } else if (state.slideTimer > 0 && state.grounded) {
        rig.scaleX = 1.07;
        rig.scaleY = 0.9;
        rig.scaleZ = 1.07;
      }
      rig.wasGrounded = state.grounded;

      const relax = 1 - Math.exp(-15 * safeDt);
      rig.scaleX += (1 - rig.scaleX) * relax;
      rig.scaleY += (1 - rig.scaleY) * relax;
      rig.scaleZ += (1 - rig.scaleZ) * relax;
      bodyPivot.scale.set(rig.scaleX, rig.scaleY, rig.scaleZ);

      // Blink transparency during respawn invincibility
      const blinkVisible =
        state.respawnTimer <= 0 || Math.floor(state.respawnTimer * 16) % 2 === 0;
      bodyPivot.visible = blinkVisible;

      // All-mode power-up VFX toggles (zero GC)
      shieldGroup.visible = state.shieldActive;
      if (state.shieldActive) {
        shieldGroup.rotation.y = elapsed * 1.9;
        shieldGroup.rotation.x = Math.sin(elapsed * 2.5) * 0.18;
      }

      iceBlock.visible = state.frozenTimer > 0;
      if (state.frozenTimer > 0) {
        iceBlock.rotation.y = Math.sin(elapsed * 28) * 0.06;
      }

      const showNitro = state.nitroTimer > 0 || state.boostTimer > 0;
      nitroGroup.visible = showNitro;
      if (showNitro) {
        const flicker = 0.85 + Math.sin(elapsed * 48) * 0.22;
        nitroGroup.scale.set(1, 1, flicker);
      }

      stunGroup.visible = state.stunTimer > 0;
      if (state.stunTimer > 0) {
        stunGroup.rotation.y = elapsed * 6.5;
      }

      jetpackGroup.visible = state.jetpackTimer > 0;
      if (state.jetpackTimer > 0) {
        for (const fm of jpFlameMeshes) {
          fm.scale.setScalar(0.82 + Math.sin(elapsed * 44) * 0.24);
        }
      }
      magnetRing.visible = state.magnetTimer > 0;
      if (state.magnetTimer > 0) {
        magnetRing.rotation.z = elapsed * 4.2;
        const pulse = 1 + Math.sin(elapsed * 10) * 0.08;
        magnetRing.scale.set(pulse, pulse, 1);
      }

      // Reset articulated joint poses before applying active state
      bodyPivot.position.set(0, state.y, 0);
      bodyPivot.rotation.set(0, 0, 0);
      pelvisGroup.rotation.set(0, 0, 0);
      torsoGroup.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);

      leftArm.shoulder.rotation.set(0, 0, -0.14);
      leftArm.elbow.rotation.set(0.35, 0, 0);
      leftArm.wrist.rotation.set(0, 0, 0);

      rightArm.shoulder.rotation.set(0, 0, 0.14);
      rightArm.elbow.rotation.set(0.35, 0, 0);
      rightArm.wrist.rotation.set(0, 0, 0);

      leftLeg.hip.rotation.set(0, 0, 0);
      leftLeg.knee.rotation.set(0, 0, 0);
      leftLeg.ankle.rotation.set(0, 0, 0);

      rightLeg.hip.rotation.set(0, 0, 0);
      rightLeg.knee.rotation.set(0, 0, 0);
      rightLeg.ankle.rotation.set(0, 0, 0);

      const speedRatio = Math.max(0.6, state.speed / 18.5);
      const isSliding = state.slideTimer > 0;
      const nearEdge =
        state.grounded && !isSliding && Math.abs(state.lateralOffset) > 2.35;

      // Dramatic stumble-and-recover parkour shoulder roll right after respawning!
      const respawnElapsed = 1.5 - state.respawnTimer;
      const inRecoverRoll =
        phase === 'playing' && state.respawnTimer > 0 && respawnElapsed >= 0 && respawnElapsed < 0.52;

      if (phase === 'title') {
        // Heroic athletic lobby stance with gentle breathing & warm-up bounce
        const idle = Math.sin(elapsed * 3.1 + (runnerId === 'player' ? 0 : 1.4));
        bodyPivot.position.y = state.y + Math.abs(idle) * 0.03;
        torsoGroup.rotation.x = -0.06 + idle * 0.02;
        headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.1;
        leftArm.shoulder.rotation.set(0.18, 0, -0.2);
        leftArm.elbow.rotation.x = 0.45;
        rightArm.shoulder.rotation.set(-0.12, 0, 0.2);
        rightArm.elbow.rotation.x = 0.52;
        leftLeg.hip.rotation.x = 0.1;
        rightLeg.hip.rotation.x = -0.1;
      } else if (phase === 'countdown') {
        // Athletic crouched runner's block "Get Set" stance ready to sprint
        const pulse = Math.sin(elapsed * 7.5) * 0.03;
        bodyPivot.position.y = state.y - 0.16 + pulse;
        torsoGroup.rotation.x = -0.68;
        headGroup.rotation.x = 0.56;
        leftLeg.hip.rotation.x = 1.05;
        leftLeg.knee.rotation.x = -1.3;
        leftLeg.ankle.rotation.x = 0.25;
        rightLeg.hip.rotation.x = -0.58;
        rightLeg.knee.rotation.x = -0.78;
        rightLeg.ankle.rotation.x = 0.4;
        leftArm.shoulder.rotation.x = 0.92;
        leftArm.elbow.rotation.x = 0.45;
        rightArm.shoulder.rotation.x = -0.65;
        rightArm.elbow.rotation.x = 1.0;
      } else if (phase === 'captured') {
        // Busted / Caught pose: player dropped to one knee with hands raised in defeat
        bodyPivot.position.y = state.y - 0.34;
        torsoGroup.rotation.x = 0.08 + Math.sin(elapsed * 4.5) * 0.03;
        headGroup.rotation.x = 0.25;
        leftLeg.hip.rotation.x = 1.15;
        leftLeg.knee.rotation.x = -1.65;
        rightLeg.hip.rotation.x = -0.35;
        rightLeg.knee.rotation.x = -1.35;
        leftArm.shoulder.rotation.set(2.1, 0, -0.55);
        leftArm.elbow.rotation.x = 0.72;
        rightArm.shoulder.rotation.set(2.1, 0, 0.55);
        rightArm.elbow.rotation.x = 0.72;
      } else if (phase === 'victory') {
        if (podiumRole === 'podium_1st') {
          // 1st Place Champion: Proudly raising the gleaming 3D Golden Trophy high above head level!
          const liftPulse = Math.sin(elapsed * 4.4);
          const bounce = Math.abs(liftPulse) * 0.075;
          bodyPivot.position.y = state.y + bounce;
          torsoGroup.rotation.x = -0.05 + liftPulse * 0.03;
          headGroup.rotation.x = -0.08 + liftPulse * 0.04;
          headGroup.rotation.y = Math.sin(elapsed * 2.1) * 0.14;
          leftArm.shoulder.rotation.set(2.72 + liftPulse * 0.07, 0, 0.16);
          leftArm.elbow.rotation.x = 0.24;
          rightArm.shoulder.rotation.set(2.72 + liftPulse * 0.07, 0, -0.16);
          rightArm.elbow.rotation.x = 0.24;
          leftLeg.hip.rotation.x = 0.08;
          rightLeg.hip.rotation.x = -0.08;
          podiumTrophy.position.set(0, 0.88 + liftPulse * 0.036, -0.2);
          podiumTrophy.rotation.y = Math.sin(elapsed * 2.1) * 0.12;
        } else if (podiumRole === 'podium_2nd' || podiumRole === 'podium_3rd') {
          // 2nd & 3rd Place Podium Finishers: Wearing Silver/Bronze neck medals and clapping hands ("hath tali")!
          const phaseOffset = podiumRole === 'podium_2nd' ? 0 : 0.75;
          const clapWave = Math.sin(elapsed * 8.6 + phaseOffset);
          const clapOpen = Math.abs(clapWave); // 0 when palms meet sharply, 1 when hands open apart
          const bounce = (1 - clapOpen) * 0.038;
          bodyPivot.position.y = state.y + bounce;
          torsoGroup.rotation.x = -0.04 + clapOpen * 0.025;
          // Joyfully nod & glance slightly toward the 1st-place champion in the center
          headGroup.rotation.x = clapWave * 0.06;
          headGroup.rotation.y = podiumRole === 'podium_2nd' ? -0.18 : 0.18;
          leftArm.shoulder.rotation.set(0.96, 0, 0.48 - clapOpen * 0.26);
          leftArm.elbow.rotation.x = 1.06;
          leftArm.wrist.rotation.y = -0.32;
          rightArm.shoulder.rotation.set(0.96, 0, -0.48 + clapOpen * 0.26);
          rightArm.elbow.rotation.x = 1.06;
          rightArm.wrist.rotation.y = 0.32;
          leftLeg.hip.rotation.x = 0.06;
          leftLeg.knee.rotation.x = -bounce * 1.4;
          rightLeg.hip.rotation.x = -0.06;
          rightLeg.knee.rotation.x = -bounce * 1.4;
        } else {
          // Heroic adventurer victory stance with raised fist & deep breathing chest heave
          const breath = Math.sin(elapsed * 4.2) * 0.03;
          bodyPivot.position.y = state.y + Math.abs(Math.sin(elapsed * 5.2)) * 0.1;
          torsoGroup.rotation.x = -0.06 + breath;
          leftArm.shoulder.rotation.set(0.3, 0, -0.45);
          leftArm.elbow.rotation.x = 0.65;
          rightArm.shoulder.rotation.set(2.45 + Math.sin(elapsed * 6) * 0.16, 0, 0.35);
          rightArm.elbow.rotation.x = 0.4;
          leftLeg.hip.rotation.x = 0.14;
          rightLeg.hip.rotation.x = -0.14;
        }
      } else if (inRecoverRoll) {
        // Dramatic forward parkour stumble-and-recover combat shoulder roll!
        const rollT = respawnElapsed / 0.52;
        bodyPivot.position.y = state.y - 0.28 * Math.sin(rollT * Math.PI);
        bodyPivot.rotation.x = -rollT * Math.PI * 2;
        bodyPivot.rotation.z = 0.28 * Math.sin(rollT * Math.PI);
        torsoGroup.rotation.x = -0.75;
        leftLeg.hip.rotation.x = 1.35;
        leftLeg.knee.rotation.x = -1.75;
        rightLeg.hip.rotation.x = 1.25;
        rightLeg.knee.rotation.x = -1.65;
        leftArm.shoulder.rotation.x = 1.15;
        leftArm.elbow.rotation.x = 1.35;
        rightArm.shoulder.rotation.x = 0.85;
        rightArm.elbow.rotation.x = 1.4;
      } else if (state.jetpackTimer > 0) {
        // Heroic low-altitude aerial soaring flight pose
        const hover = Math.sin(elapsed * 9.5) * 0.08;
        bodyPivot.position.y = state.y + hover;
        torsoGroup.rotation.x = -0.54;
        headGroup.rotation.x = 0.44;
        leftArm.shoulder.rotation.set(-0.32, 0, -0.62);
        leftArm.elbow.rotation.x = 0.52;
        rightArm.shoulder.rotation.set(-0.32, 0, 0.62);
        rightArm.elbow.rotation.x = 0.52;
        leftLeg.hip.rotation.x = -0.22;
        leftLeg.knee.rotation.x = -0.58;
        leftLeg.ankle.rotation.x = -0.35;
        rightLeg.hip.rotation.x = -0.45;
        rightLeg.knee.rotation.x = -0.82;
        rightLeg.ankle.rotation.x = -0.4;
      } else if (isSliding) {
        // Realistic baseball-style leg-extended ground slide with one hand trailing along the stone!
        bodyPivot.position.y = state.y - 0.58;
        bodyPivot.rotation.y = -0.26;
        pelvisGroup.rotation.x = 0.45;
        torsoGroup.rotation.x = 0.54;
        torsoGroup.rotation.y = -0.24;
        headGroup.rotation.x = -0.52;
        headGroup.rotation.y = 0.42;

        // Right leg extended straight forward leading the slide
        rightLeg.hip.rotation.x = 1.38;
        rightLeg.knee.rotation.x = -0.14;
        rightLeg.ankle.rotation.x = -0.38;

        // Left leg tucked tightly underneath
        leftLeg.hip.rotation.x = 0.58;
        leftLeg.knee.rotation.x = -1.82;
        leftLeg.ankle.rotation.x = -0.2;

        // Left hand trailing low along the ground for balance, right arm lifted for counterbalance
        leftArm.shoulder.rotation.set(-0.62, 0, -0.55);
        leftArm.elbow.rotation.x = 0.22;
        leftArm.wrist.rotation.x = -0.55;
        rightArm.shoulder.rotation.set(0.75, 0, 0.72);
        rightArm.elbow.rotation.x = 0.95;

        // Emit rhythmic slide dust kicks
        slideDustAccum += safeDt;
        if (slideDustAccum >= 0.075) {
          slideDustAccum = 0;
          callbacks?.onSlideDust?.();
        }
      } else if (!state.grounded) {
        slideDustAccum = 0;
        if (state.flipProgress > 0 && state.flipProgress < 1) {
          // Dynamic tucked mid-air parkour front-flip / aerial roll on Double Jump!
          bodyPivot.position.y = state.y + 0.1;
          bodyPivot.rotation.x = -state.flipProgress * Math.PI * 2;
          torsoGroup.rotation.x = -0.62;
          headGroup.rotation.x = -0.25;
          leftLeg.hip.rotation.x = 1.48;
          leftLeg.knee.rotation.x = -1.85;
          leftLeg.ankle.rotation.x = -0.3;
          rightLeg.hip.rotation.x = 1.48;
          rightLeg.knee.rotation.x = -1.85;
          rightLeg.ankle.rotation.x = -0.3;
          leftArm.shoulder.rotation.x = 1.05;
          leftArm.elbow.rotation.x = 1.35;
          rightArm.shoulder.rotation.x = 1.05;
          rightArm.elbow.rotation.x = 1.35;
        } else {
          // Athletic hurdle-vault / powerful knee-tuck parkour jump pose
          const rising = state.vy > 0;
          torsoGroup.rotation.x = rising ? -0.36 : -0.2;
          torsoGroup.rotation.y = rising ? 0.16 : 0.06;
          headGroup.rotation.x = 0.24;

          // Lead knee tucked high, trail leg sweeping back for vault clearance
          leftLeg.hip.rotation.x = rising ? 1.24 : 0.76;
          leftLeg.knee.rotation.x = rising ? -1.48 : -0.95;
          leftLeg.ankle.rotation.x = rising ? 0.25 : -0.2;

          rightLeg.hip.rotation.x = rising ? -0.65 : -0.18;
          rightLeg.knee.rotation.x = rising ? -0.88 : -0.5;
          rightLeg.ankle.rotation.x = -0.3;

          // Vaulting hand reach + counter-balancing rear arm
          leftArm.shoulder.rotation.set(rising ? 1.18 : 0.45, 0, -0.28);
          leftArm.elbow.rotation.x = 0.62;
          rightArm.shoulder.rotation.set(rising ? -0.78 : -0.3, 0, 0.46);
          rightArm.elbow.rotation.x = 0.85;
        }
      } else {
        // Natural athletic human sprint cycle with realistic arm pumping, shoulder sway & foot-plant sync
        slideDustAccum = 0;
        runCycle += safeDt * (12.8 + speedRatio * 4.4);
        const s = Math.sin(runCycle);
        const c = Math.cos(runCycle);

        // Detect exact boot-plant moments (left & right stride zero crossings) for audio & dust puffs!
        const footSign = c >= 0 ? 1 : -1;
        if (phase === 'playing' && lastFootSign !== 0 && footSign !== lastFootSign) {
          callbacks?.onFootstep?.(footSign > 0 ? 'left' : 'right', speedRatio);
        }
        lastFootSign = footSign;

        const bounce = Math.abs(c) * 0.1;
        bodyPivot.position.y = state.y + bounce;

        // Forward sprinter lean + organic counter-rotating hip/shoulder sway
        const lean = -0.26 - Math.min(0.16, speedRatio * 0.11);
        torsoGroup.rotation.x = lean;
        torsoGroup.rotation.y = s * 0.2;
        torsoGroup.rotation.z = -s * 0.045;
        pelvisGroup.rotation.y = -s * 0.14;
        headGroup.rotation.x = -lean * 0.82;
        headGroup.rotation.y = -s * 0.12;

        // Realistic 3-joint human running stride (hip drive + knee fold + ankle plantar/dorsiflexion)
        leftLeg.hip.rotation.x = s * 1.08 + 0.12;
        leftLeg.knee.rotation.x = Math.min(0, -0.25 - Math.max(0, -c) * 1.28);
        leftLeg.ankle.rotation.x = s * 0.35 - 0.12;

        rightLeg.hip.rotation.x = -s * 1.08 + 0.12;
        rightLeg.knee.rotation.x = Math.min(0, -0.25 - Math.max(0, c) * 1.28);
        rightLeg.ankle.rotation.x = -s * 0.35 - 0.12;

        if (nearEdge) {
          // Realistic cliff-edge arm windmilling balance recovery!
          const mill = elapsed * 14.5;
          leftArm.shoulder.rotation.set(Math.sin(mill) * 0.9, 0, -1.25 + Math.cos(mill) * 0.32);
          leftArm.elbow.rotation.x = 0.35;
          rightArm.shoulder.rotation.set(Math.cos(mill) * 0.9, 0, 1.25 - Math.sin(mill) * 0.32);
          rightArm.elbow.rotation.x = 0.35;
          torsoGroup.rotation.z = Math.sin(elapsed * 16) * 0.14;
        } else {
          // Powerful bent athletic arm drive opposite the legs
          leftArm.shoulder.rotation.set(-s * 1.02, 0, -0.14);
          leftArm.elbow.rotation.x = 0.98 + Math.max(0, -s) * 0.48;
          leftArm.wrist.rotation.x = 0.1;

          rightArm.shoulder.rotation.set(s * 1.02, 0, 0.14);
          rightArm.elbow.rotation.x = 0.98 + Math.max(0, s) * 0.48;
          rightArm.wrist.rotation.x = 0.1;
        }
      }

      // Dynamic banking into lane switches and 90° cliff turns
      const lateralBank = Math.max(-0.28, Math.min(0.28, -state.lateralVelocity * 0.028));
      bodyPivot.rotation.z += lateralBank + state.turnBank * 0.24;

      // Dynamic wind-reactive explorer hair flutter + stride bounce
      const windIntensity = phase === 'countdown' ? 0.2 : 0.68 + speedRatio * 0.48;
      const waveSpeed = phase === 'countdown' ? 5.2 : 14.8 + speedRatio * 7.2;
      for (let h = 0; h < hairTailPivots.length; h++) {
        const hp = hairTailPivots[h];
        hp.rotation.x =
          0.12 * windIntensity + Math.sin(elapsed * (waveSpeed * 0.9) + h * 1.1) * 0.14 * windIntensity;
        hp.rotation.y = Math.cos(elapsed * (waveSpeed * 0.7) + h * 0.9) * 0.08 * windIntensity;
      }

      // Sleek wind-reactive adventurer scarf: drapes with gravity when stationary, streams horizontally when sprinting
      const isStationary =
        phase === 'countdown' || phase === 'title' || phase === 'victory' || phase === 'captured';
      const torsoPitchComp = -torsoGroup.rotation.x;
      const latWhip = Math.max(-0.26, Math.min(0.26, -state.lateralVelocity * 0.032));
      for (let i = 0; i < scarfMainChain.length; i++) {
        const seg = scarfMainChain[i];
        const phaseShift = i * 0.68;
        const amp = (0.042 + i * 0.018) * (isStationary ? 0.45 : windIntensity);
        seg.rotation.y =
          (i === 0 ? (isStationary ? 0.14 : 0.18) : 0) +
          Math.sin(elapsed * (isStationary ? 2.6 : waveSpeed) - phaseShift) * amp +
          (i === 0 ? latWhip : latWhip * 0.14);
        const basePitch = isStationary
          ? i === 0
            ? torsoPitchComp + 0.92
            : i <= 2
              ? 0.08
              : 0.02
          : i === 0
            ? torsoPitchComp + 0.16
            : -0.02;
        seg.rotation.x =
          basePitch +
          Math.cos(elapsed * (isStationary ? 2.2 : waveSpeed * 0.82) - phaseShift) * (amp * 1.05) +
          (i === 0 && !isStationary ? (state.vy < -2 ? -0.22 : state.vy > 3 ? 0.18 : 0) : 0);
      }
      for (let i = 0; i < scarfSubChain.length; i++) {
        const seg = scarfSubChain[i];
        const phaseShift = i * 0.78 + 1.3;
        const amp = (0.048 + i * 0.02) * (isStationary ? 0.45 : windIntensity);
        seg.rotation.y =
          (i === 0 ? (isStationary ? 0.22 : 0.28) : 0) +
          Math.sin(elapsed * (isStationary ? 2.9 : waveSpeed * 1.06) - phaseShift) * amp +
          (i === 0 ? latWhip * 0.8 : latWhip * 0.12);
        const basePitch = isStationary
          ? i === 0
            ? torsoPitchComp + 0.98
            : i <= 2
              ? 0.07
              : 0.02
          : i === 0
            ? torsoPitchComp + 0.12
            : -0.03;
        seg.rotation.x =
          basePitch +
          Math.sin(elapsed * (isStationary ? 2.4 : waveSpeed * 0.88) - phaseShift) * (amp * 1.02);
      }
    },
    setOcclusionOpacity(alpha: number) {
      const clamped = Math.max(0.22, Math.min(1, alpha));
      const wantTransparent = clamped < 0.98;
      for (let i = 0; i < materials.length; i++) {
        const m = materials[i];
        if (m.transparent !== wantTransparent) {
          m.transparent = wantTransparent;
          m.depthWrite = !wantTransparent;
          m.needsUpdate = true;
        }
        m.opacity = clamped;
      }
      shadowMat.opacity = 0.6 * clamped;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      vfxMaterials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };

  return rig;
}
