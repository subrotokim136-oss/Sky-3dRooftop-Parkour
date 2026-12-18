import type { RaceStanding, RunnerId } from './types';

export const CHAMPIONSHIP_ROUND_POINTS = [25, 20, 15, 10] as const;
export const CHAMPIONSHIP_TOTAL_ROUNDS = 3;

export interface ChampionshipRacerRecord {
  id: RunnerId;
  name: string;
  isPlayer: boolean;
  accentColor: string;
  /** Points earned in Round 1, Round 2, Round 3 (`null` if round not yet raced). */
  roundPoints: [number | null, number | null, number | null];
  /** Rank achieved in Round 1, Round 2, Round 3 (`null` if round not yet raced). */
  roundRanks: [number | null, number | null, number | null];
  /** Finish time recorded in Round 1, Round 2, Round 3. */
  roundTimes: [number | null, number | null, number | null];
}

export interface ChampionshipTournamentState {
  records: Record<string, ChampionshipRacerRecord>;
}

export interface ChampionshipOverallStanding {
  id: RunnerId;
  name: string;
  isPlayer: boolean;
  accentColor: string;
  overallRank: number;
  totalPoints: number;
  roundPoints: [number | null, number | null, number | null];
  roundRanks: [number | null, number | null, number | null];
  totalTime: number;
  bestRoundRank: number;
  lastRoundRank: number;
  firstPlaceWins: number;
}

/**
 * Awards championship points for a single round (Round 1, 2, or 3):
 * 1st = 25, 2nd = 20, 3rd = 15, 4th = 10.
 */
export function getChampionshipPointsForRank(rank: number): number {
  const idx = Math.max(0, Math.floor(rank) - 1);
  if (idx < CHAMPIONSHIP_ROUND_POINTS.length) {
    return CHAMPIONSHIP_ROUND_POINTS[idx];
  }
  return 10;
}

export function createEmptyChampionshipTournament(): ChampionshipTournamentState {
  return { records: {} };
}

/**
 * Records (or replaces, if re-racing) a round's finishing standings for all racers.
 * Safe across Round 1, Round 2, and Round 3 with zero double-counting on retries.
 */
export function recordChampionshipRoundResult(
  prev: ChampionshipTournamentState,
  round: number,
  standings: RaceStanding[],
): ChampionshipTournamentState {
  const roundIdx = Math.max(0, Math.min(CHAMPIONSHIP_TOTAL_ROUNDS - 1, Math.floor(round) - 1));
  const nextRecords: Record<string, ChampionshipRacerRecord> = {};

  for (const [key, rec] of Object.entries(prev.records)) {
    nextRecords[key] = {
      ...rec,
      roundPoints: [...rec.roundPoints] as [number | null, number | null, number | null],
      roundRanks: [...rec.roundRanks] as [number | null, number | null, number | null],
      roundTimes: [...rec.roundTimes] as [number | null, number | null, number | null],
    };
  }

  for (const entry of standings) {
    const existing = nextRecords[entry.id] ?? {
      id: entry.id,
      name: entry.name,
      isPlayer: entry.isPlayer,
      accentColor: entry.accentColor,
      roundPoints: [null, null, null] as [number | null, number | null, number | null],
      roundRanks: [null, null, null] as [number | null, number | null, number | null],
      roundTimes: [null, null, null] as [number | null, number | null, number | null],
    };

    existing.name = entry.name;
    existing.isPlayer = entry.isPlayer;
    existing.accentColor = entry.accentColor;
    existing.roundPoints[roundIdx] = getChampionshipPointsForRank(entry.rank);
    existing.roundRanks[roundIdx] = entry.rank;
    existing.roundTimes[roundIdx] = entry.finishTime;
    nextRecords[entry.id] = existing;
  }

  return { records: nextRecords };
}

/**
 * Computes sorted overall Championship standings across all completed rounds.
 * Whoever has the highest cumulative points wins (tie-broken by most 1st-place wins,
 * best round rank, fastest cumulative time, then player priority).
 */
export function computeChampionshipOverallStandings(
  tournament: ChampionshipTournamentState,
): ChampionshipOverallStanding[] {
  const list = Object.values(tournament.records).map((rec) => {
    let totalPoints = 0;
    let totalTime = 0;
    let bestRoundRank = 99;
    let lastRoundRank = 99;
    let firstPlaceWins = 0;

    for (let i = 0; i < CHAMPIONSHIP_TOTAL_ROUNDS; i++) {
      const pts = rec.roundPoints[i];
      const rnk = rec.roundRanks[i];
      const tm = rec.roundTimes[i];
      if (pts !== null) totalPoints += pts;
      if (tm !== null) totalTime += tm;
      if (rnk !== null) {
        if (rnk < bestRoundRank) bestRoundRank = rnk;
        if (rnk === 1) firstPlaceWins++;
        lastRoundRank = rnk;
      }
    }

    return {
      id: rec.id,
      name: rec.name,
      isPlayer: rec.isPlayer,
      accentColor: rec.accentColor,
      overallRank: 1,
      totalPoints,
      roundPoints: [...rec.roundPoints] as [number | null, number | null, number | null],
      roundRanks: [...rec.roundRanks] as [number | null, number | null, number | null],
      totalTime,
      bestRoundRank,
      lastRoundRank,
      firstPlaceWins,
    };
  });

  list.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.firstPlaceWins !== a.firstPlaceWins) return b.firstPlaceWins - a.firstPlaceWins;
    if (a.bestRoundRank !== b.bestRoundRank) return a.bestRoundRank - b.bestRoundRank;
    if (Math.abs(a.totalTime - b.totalTime) > 0.001) return a.totalTime - b.totalTime;
    if (a.lastRoundRank !== b.lastRoundRank) return a.lastRoundRank - b.lastRoundRank;
    if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  return list.map((item, idx) => ({
    ...item,
    overallRank: idx + 1,
  }));
}

/**
 * Adapts cumulative overall championship standings into `RaceStanding[]` for the 2-1-3 3D Podium
 * at the conclusion of Round 3 (Grand Championship Finale).
 */
export function overallStandingsToPodiumStandings(
  overall: ChampionshipOverallStanding[],
  roundStandings: RaceStanding[],
): RaceStanding[] {
  const byId = new Map(roundStandings.map((s) => [s.id, s]));
  return overall.map((o) => {
    const roundEntry = byId.get(o.id);
    return {
      id: o.id,
      name: o.name,
      isPlayer: o.isPlayer,
      accentColor: o.accentColor,
      rank: o.overallRank,
      finishTime: o.totalTime > 0 ? o.totalTime : (roundEntry?.finishTime ?? 0),
      coins: roundEntry?.coins ?? 0,
      rewardCoins: o.totalPoints,
    };
  });
}
