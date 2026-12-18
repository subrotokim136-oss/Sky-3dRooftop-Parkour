import { SOLO_CHASE_WORLDS, getSoloChaseWorld } from './soloChaseWorlds';
import type { WorldConfig } from './types';
import { getWorldConfig } from './worldsData';

export interface CareerWorldEntry {
  worldId: number;
  name: string;
  accentHex: string;
  tier: 'Standard' | 'Pro' | 'Master' | 'Legend';
  stagesCount: number;
  snatchItem: string;
  chaserName: string;
  courseTheme: string;
}

const MASTER_PREFIXES = [
  'Pro',
  'Elite',
  'Sunset',
  'Golden',
  'Apex',
  'Extreme',
  'Grand',
  'Master',
  'Turbo',
  'Legend',
];

export const CAREER_TOTAL_WORLDS = 100;
export const CAREER_STAGES_PER_WORLD = 10;
export const CAREER_TOTAL_STAGES = CAREER_TOTAL_WORLDS * CAREER_STAGES_PER_WORLD;

export const CAREER_WORLDS_100: CareerWorldEntry[] = Array.from(
  { length: CAREER_TOTAL_WORLDS },
  (_, idx) => {
    const worldId = idx + 1;
    const solo = SOLO_CHASE_WORLDS[idx % SOLO_CHASE_WORLDS.length];
    const name =
      worldId <= 50
        ? solo.name
        : `${MASTER_PREFIXES[(worldId - 51) % MASTER_PREFIXES.length]} ${solo.name}`;
    const tier: CareerWorldEntry['tier'] =
      worldId <= 25
        ? 'Standard'
        : worldId <= 50
          ? 'Pro'
          : worldId <= 75
            ? 'Master'
            : 'Legend';
    return {
      worldId,
      name,
      accentHex: solo.accentHex,
      tier,
      stagesCount: CAREER_STAGES_PER_WORLD,
      snatchItem: solo.snatchItem,
      chaserName: solo.chaserName,
      courseTheme: solo.courseTheme,
    };
  },
);

export function getCareerWorldConfig(worldId: number, stageNum = 1): WorldConfig {
  const clampedWorld = Math.max(1, Math.min(CAREER_TOTAL_WORLDS, Math.floor(worldId)));
  const clampedStage = Math.max(1, Math.min(CAREER_STAGES_PER_WORLD, Math.floor(stageNum)));
  const baseId = ((clampedWorld - 1) % 50) + 1;
  const base = getWorldConfig(baseId);
  const solo = getSoloChaseWorld(clampedWorld);
  const stageSpeedBump = (clampedStage - 1) * 0.012 + (clampedWorld > 50 ? 0.08 : 0);

  return {
    ...base,
    id: clampedWorld,
    name: clampedWorld <= 50 ? solo.name : `${MASTER_PREFIXES[(clampedWorld - 51) % MASTER_PREFIXES.length]} ${solo.name}`,
    accentHex: solo.accentHex,
    skyTop: solo.skyTop,
    skyMid: solo.skyMid,
    skyHorizon: solo.skyHorizon,
    fogColor: solo.fogColor,
    sunColor: solo.sunColor,
    sunIntensity: solo.sunIntensity,
    hemiSky: solo.hemiSky,
    hemiGround: solo.hemiGround,
    hemiIntensity: 1.05,
    deckBase: solo.deckBase,
    deckSeam: solo.deckSeam,
    deckStripe: solo.deckStripe,
    deckLane: solo.deckLane,
    deckPattern: solo.deckPattern,
    bridgeBase: solo.bridgeBase,
    bridgeAccent: solo.bridgeAccent,
    parapetColor: solo.wallColor,
    parapetCapColor: solo.wallTrimColor,
    obstaclePrimary: '#c97b36',
    obstacleSecondary: '#57534e',
    acColor: solo.blockPrimary,
    acAccent: solo.wallTrimColor,
    sceneryStyle: solo.sceneryStyle,
    groundColor: solo.bedColor,
    cloudColor: 0xf4f7fb,
    speedScale: Number(Math.min(1.42, base.speedScale + stageSpeedBump).toFixed(3)),
  };
}

export function careerStageToGlobalIndex(worldId: number, stageNum: number): number {
  return (Math.max(1, worldId) - 1) * CAREER_STAGES_PER_WORLD + Math.max(1, stageNum);
}

/** Progressive coin unlock pricing: World 1 is free, World 2 = 500, World 3 = 1,000, +500 per world. */
export function getCareerWorldUnlockCost(worldId: number): number {
  const clamped = Math.max(1, Math.min(CAREER_TOTAL_WORLDS, Math.floor(worldId)));
  if (clamped <= 1) return 0;
  return (clamped - 1) * 500;
}

/** Maps worldId (1..100) -> highest unlocked stage inside that world (1..10). */
export type CareerWorldStagesMap = Record<number, number>;

export function getWorldHighestUnlockedStage(
  worldId: number,
  linearUnlockedStage: number,
  worldStagesMap: CareerWorldStagesMap,
): number {
  const clampedWorld = Math.max(1, Math.min(CAREER_TOTAL_WORLDS, Math.floor(worldId)));
  const firstGlobalStage = (clampedWorld - 1) * CAREER_STAGES_PER_WORLD + 1;
  let linearStage = 0;
  if (clampedWorld === 1) {
    linearStage = Math.max(1, Math.min(CAREER_STAGES_PER_WORLD, linearUnlockedStage));
  } else if (linearUnlockedStage >= firstGlobalStage) {
    linearStage = Math.min(
      CAREER_STAGES_PER_WORLD,
      linearUnlockedStage - firstGlobalStage + 1,
    );
  }
  const mapStage = Math.max(
    0,
    Math.min(CAREER_STAGES_PER_WORLD, Math.floor(worldStagesMap[clampedWorld] ?? 0)),
  );
  return Math.max(linearStage, mapStage);
}

export function isCareerWorldUnlocked(
  worldId: number,
  linearUnlockedStage: number,
  worldStagesMap: CareerWorldStagesMap,
): boolean {
  return getWorldHighestUnlockedStage(worldId, linearUnlockedStage, worldStagesMap) >= 1;
}

export function countTotalUnlockedCareerStages(
  linearUnlockedStage: number,
  worldStagesMap: CareerWorldStagesMap,
): number {
  let total = 0;
  for (let w = 1; w <= CAREER_TOTAL_WORLDS; w++) {
    total += getWorldHighestUnlockedStage(w, linearUnlockedStage, worldStagesMap);
  }
  return total;
}

export type CareerUnlockResult =
  | {
      ok: true;
      cost: number;
      newWalletCoins: number;
      nextWorldStagesMap: CareerWorldStagesMap;
    }
  | {
      ok: false;
      reason: 'already_unlocked' | 'insufficient_coins';
      cost: number;
      neededCoins: number;
    };

export function tryUnlockCareerWorldWithCoins(
  walletCoins: number,
  worldId: number,
  linearUnlockedStage: number,
  worldStagesMap: CareerWorldStagesMap,
): CareerUnlockResult {
  const clampedWorld = Math.max(1, Math.min(CAREER_TOTAL_WORLDS, Math.floor(worldId)));
  const cost = getCareerWorldUnlockCost(clampedWorld);

  if (isCareerWorldUnlocked(clampedWorld, linearUnlockedStage, worldStagesMap)) {
    return { ok: false, reason: 'already_unlocked', cost, neededCoins: 0 };
  }

  if (walletCoins < cost) {
    return {
      ok: false,
      reason: 'insufficient_coins',
      cost,
      neededCoins: cost - walletCoins,
    };
  }

  return {
    ok: true,
    cost,
    newWalletCoins: walletCoins - cost,
    nextWorldStagesMap: {
      ...worldStagesMap,
      [clampedWorld]: Math.max(1, worldStagesMap[clampedWorld] ?? 0),
    },
  };
}

