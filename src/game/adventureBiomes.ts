import type { WorldConfig } from './types';

export type AdventureBiomeId =
  | 'mossy_ruins'
  | 'stone_aqueduct'
  | 'misty_canyon'
  | 'obsidian_ridge'
  | 'snowy_peaks';

export interface AdventureBiomeDef {
  id: AdventureBiomeId;
  title: string;
  scarfColor: number;
  sunbeamColor: number;
  sunbeamOpacity: number;
  foliageColor: number;
  foliageSecondary: number;
  cliffColor: number;
  cliffAccent: number;
  mossOrSnowColor: number;
  hasConifers: boolean;
  hasRuins: boolean;
  hasLavaGlow: boolean;
  worldOverrides: Partial<WorldConfig>;
}

export const ADVENTURE_BIOMES: AdventureBiomeDef[] = [
  {
    id: 'mossy_ruins',
    title: 'Mossy Cliffside Ruins',
    scarfColor: 0xef4444, // Iconic viral crimson headband/scarf
    sunbeamColor: 0xffe8a3,
    sunbeamOpacity: 0.14,
    foliageColor: 0x2d5a34,
    foliageSecondary: 0x457b3b,
    cliffColor: 0x5c635e,
    cliffAccent: 0x3f4742,
    mossOrSnowColor: 0x4b7f3c,
    hasConifers: true,
    hasRuins: true,
    hasLavaGlow: false,
    worldOverrides: {
      skyTop: 0x2b6a8c,
      skyMid: 0x6ea6b5,
      skyHorizon: 0xd9cfa8,
      fogColor: 0xc2c8b4,
      sunColor: 0xfff0c2,
      sunIntensity: 2.35,
      hemiSky: 0x9ec5c8,
      hemiGround: 0x3b4d34,
      hemiIntensity: 1.05,
      deckBase: '#7c8176',
      deckSeam: '#4a5247',
      deckStripe: '#4b7f3c',
      deckLane: 'rgba(226, 232, 214, 0.42)',
      deckPattern: 'stone',
      bridgeBase: '#7a5233',
      bridgeAccent: '#462c18',
      parapetColor: 0x6c7268,
      parapetCapColor: 0x4d773c,
      obstaclePrimary: '#b45309',
      obstacleSecondary: '#292524',
      acColor: 0x666d64,
      acAccent: 0x4d773c,
      sceneryStyle: 'temple',
      groundColor: 0x2c4230,
      cloudColor: 0xf4efe2,
      facadePalettes: [
        ['#6c7268', '#4f574d', '#4d773c'],
        ['#7a7568', '#565347', '#3f6a34'],
        ['#5c655c', '#414941', '#5a8244'],
      ],
    },
  },
  {
    id: 'stone_aqueduct',
    title: 'Ancient Stone Aqueducts',
    scarfColor: 0x06b6d4, // Electric cyan scarf against warm golden stone
    sunbeamColor: 0xffd584,
    sunbeamOpacity: 0.16,
    foliageColor: 0x3b6331,
    foliageSecondary: 0x5c7f3b,
    cliffColor: 0x8f7a62,
    cliffAccent: 0x675542,
    mossOrSnowColor: 0xa89274,
    hasConifers: true,
    hasRuins: true,
    hasLavaGlow: false,
    worldOverrides: {
      skyTop: 0x315c8a,
      skyMid: 0x88a9c4,
      skyHorizon: 0xf0cfa0,
      fogColor: 0xdcc4a2,
      sunColor: 0xffe4aa,
      sunIntensity: 2.45,
      hemiSky: 0xbad0e0,
      hemiGround: 0x6b563c,
      hemiIntensity: 1.0,
      deckBase: '#b59f82',
      deckSeam: '#7d6952',
      deckStripe: '#8f7254',
      deckLane: 'rgba(255, 245, 224, 0.42)',
      deckPattern: 'stone',
      bridgeBase: '#855836',
      bridgeAccent: '#4f311b',
      parapetColor: 0xa68f72,
      parapetCapColor: 0xc9b495,
      obstaclePrimary: '#c2410c',
      obstacleSecondary: '#3b281c',
      acColor: 0x9c8669,
      acAccent: 0x6f5a42,
      sceneryStyle: 'temple',
      groundColor: 0x5d533d,
      cloudColor: 0xfaeedc,
      facadePalettes: [
        ['#b09a7e', '#867158', '#68553f'],
        ['#a28b6f', '#78644d', '#c7b293'],
        ['#99836a', '#6e5c47', '#b59e81'],
      ],
    },
  },
  {
    id: 'misty_canyon',
    title: 'Misty Red Canyons',
    scarfColor: 0xfacc15, // Vibrant gold scarf against terracotta cliffs
    sunbeamColor: 0xffb870,
    sunbeamOpacity: 0.16,
    foliageColor: 0x556b2f,
    foliageSecondary: 0x73823d,
    cliffColor: 0x9e5338,
    cliffAccent: 0x6e3522,
    mossOrSnowColor: 0xc2774e,
    hasConifers: false,
    hasRuins: true,
    hasLavaGlow: false,
    worldOverrides: {
      skyTop: 0x454f7a,
      skyMid: 0xb87a6a,
      skyHorizon: 0xf4bd84,
      fogColor: 0xdca580,
      sunColor: 0xffcf94,
      sunIntensity: 2.5,
      hemiSky: 0xe6b595,
      hemiGround: 0x6e3b25,
      hemiIntensity: 1.0,
      deckBase: '#a8694a',
      deckSeam: '#6b3b27',
      deckStripe: '#c48358',
      deckLane: 'rgba(255, 236, 209, 0.4)',
      deckPattern: 'sand',
      bridgeBase: '#7d4d2c',
      bridgeAccent: '#472814',
      parapetColor: 0x99563b,
      parapetCapColor: 0xc47e56,
      obstaclePrimary: '#ea580c',
      obstacleSecondary: '#3b1d12',
      acColor: 0x8d4c33,
      acAccent: 0xc47d52,
      sceneryStyle: 'desert',
      groundColor: 0x6e3b26,
      cloudColor: 0xfad7b8,
      facadePalettes: [
        ['#a1583c', '#733a25', '#c9855a'],
        ['#8e4c34', '#63301f', '#b56e48'],
        ['#b06647', '#7f432c', '#d4956a'],
      ],
    },
  },
  {
    id: 'obsidian_ridge',
    title: 'Volcanic Obsidian Ridges',
    scarfColor: 0xf97316, // Fiery flame orange scarf over dark basalt
    sunbeamColor: 0xff8c42,
    sunbeamOpacity: 0.14,
    foliageColor: 0x3b2f2f,
    foliageSecondary: 0x523c34,
    cliffColor: 0x2c2a32,
    cliffAccent: 0x1b1920,
    mossOrSnowColor: 0xea580c,
    hasConifers: false,
    hasRuins: true,
    hasLavaGlow: true,
    worldOverrides: {
      skyTop: 0x1e1824,
      skyMid: 0x5c2b29,
      skyHorizon: 0xd96b38,
      fogColor: 0x63322a,
      sunColor: 0xffa066,
      sunIntensity: 2.35,
      hemiSky: 0xc26e52,
      hemiGround: 0x241517,
      hemiIntensity: 0.92,
      deckBase: '#36353d',
      deckSeam: '#1d1c22',
      deckStripe: '#ea580c',
      deckLane: 'rgba(255, 168, 92, 0.45)',
      deckPattern: 'lava',
      bridgeBase: '#4a3228',
      bridgeAccent: '#261812',
      parapetColor: 0x2f2d36,
      parapetCapColor: 0xd9581a,
      obstaclePrimary: '#f97316',
      obstacleSecondary: '#18181b',
      acColor: 0x32303a,
      acAccent: 0xf97316,
      sceneryStyle: 'volcano',
      groundColor: 0x241312,
      cloudColor: 0x7d4c45,
      facadePalettes: [
        ['#34323b', '#201e26', '#d9581a'],
        ['#2c2a33', '#19171e', '#f97316'],
        ['#3d3840', '#252129', '#b84314'],
      ],
    },
  },
  {
    id: 'snowy_peaks',
    title: 'Snowy Alpine Peaks',
    scarfColor: 0xf43f5e, // Crisp crimson-rose scarf standing out against white snow
    sunbeamColor: 0xe0f2fe,
    sunbeamOpacity: 0.14,
    foliageColor: 0x264e44,
    foliageSecondary: 0xdbeafe,
    cliffColor: 0x5c6b7a,
    cliffAccent: 0x3b4856,
    mossOrSnowColor: 0xeaf4fc,
    hasConifers: true,
    hasRuins: true,
    hasLavaGlow: false,
    worldOverrides: {
      skyTop: 0x1e4c7a,
      skyMid: 0x679ec9,
      skyHorizon: 0xdcebf7,
      fogColor: 0xc4d9eb,
      sunColor: 0xfff8eb,
      sunIntensity: 2.35,
      hemiSky: 0xcfe7fa,
      hemiGround: 0x4b5c6e,
      hemiIntensity: 1.12,
      deckBase: '#7b8a99',
      deckSeam: '#4a5866',
      deckStripe: '#e2eef8',
      deckLane: 'rgba(241, 248, 255, 0.5)',
      deckPattern: 'stone',
      bridgeBase: '#6b4d38',
      bridgeAccent: '#3d2a1c',
      parapetColor: 0x667788,
      parapetCapColor: 0xe8f3fc,
      obstaclePrimary: '#0284c7',
      obstacleSecondary: '#1e293b',
      acColor: 0x64748b,
      acAccent: 0xe2f0fc,
      sceneryStyle: 'glacier',
      groundColor: 0x8ea4b8,
      cloudColor: 0xf8fbff,
      facadePalettes: [
        ['#677685', '#475563', '#e6f2fc'],
        ['#5b6a7a', '#3d4a59', '#d8eaf8'],
        ['#738394', '#516070', '#f0f7ff'],
      ],
    },
  },
];

export function getAdventureBiomeForWorld(worldId: number): AdventureBiomeDef {
  const safeId = Math.max(1, Math.floor(worldId));
  return ADVENTURE_BIOMES[(safeId - 1) % ADVENTURE_BIOMES.length];
}

/**
 * Computes the athlete's live physical exertion level (0..1) from stage progress,
 * speed ratio, and recent acrobatic burst load (jumps/double-jumps/slides).
 */
export function computeExertionLevel(
  progress01: number,
  speedRatio: number,
  acrobaticFatigue: number,
): number {
  const p = Math.max(0, Math.min(1, progress01));
  // Light baseline at start, ramping sharply past 50% progress into heavy panting
  const progressLoad = p < 0.45 ? p * 0.45 : 0.2025 + ((p - 0.45) / 0.55) * 0.6;
  const speedLoad = Math.max(0, (speedRatio - 0.85) * 0.35);
  const burstLoad = Math.max(0, Math.min(0.45, acrobaticFatigue));
  return Math.max(0.08, Math.min(1, progressLoad + speedLoad + burstLoad));
}

/**
 * Returns the target interval (in seconds) between rhythmic breathing/panting cycles.
 * Low exertion -> steady ~0.92s athletic breathing.
 * High exertion (50%-100% progress or consecutive jumps) -> rapid ~0.42s huff-puff panting.
 */
export function computeBreathingIntervalSec(exertion01: number): number {
  const e = Math.max(0, Math.min(1, exertion01));
  return Number((0.94 - e * 0.52).toFixed(3));
}

/**
 * Determines whether the Reels-style dramatic slow-motion micro-zoom should engage
 * when soaring across a high-risk cliff gap or crossing the finish line.
 */
export function shouldTriggerReelSlowMo(
  overGap: boolean,
  grounded: boolean,
  playerY: number,
  jetpackActive: boolean,
  progress01: number,
): boolean {
  if (progress01 >= 0.982 && progress01 < 1.0) return true;
  if (overGap && !grounded && !jetpackActive && playerY >= 0.65) return true;
  return false;
}
