import React from 'react';
import type { ChampionshipOverallStanding } from '../game/championshipScoring';
import { GoldCoinIcon, TrophyIcon } from './Icons';

interface ChampionshipModalProps {
  currentRound: number;
  cupsWon: number;
  overallStandings: ChampionshipOverallStanding[];
  onStartRound: (round: number, worldId: number) => void;
  onResetTournament: () => void;
  previewUnlockAll?: boolean;
  onClose: () => void;
}

const ROUNDS = [
  {
    round: 1,
    title: 'Round 1 · Rooftop Qualifier',
    worldId: 1,
    worldLabel: 'Sunny City Rooftops',
    rule: '1st: 25 · 2nd: 20 · 3rd: 15 · 4th: 10 pts',
    prize: 100,
  },
  {
    round: 2,
    title: 'Round 2 · Neon Semifinal',
    worldId: 7,
    worldLabel: 'Cyberpunk Neon Metropolis',
    rule: '1st: 25 · 2nd: 20 · 3rd: 15 · 4th: 10 pts',
    prize: 175,
  },
  {
    round: 3,
    title: 'Round 3 · Grand Championship',
    worldId: 28,
    worldLabel: 'Golden Trophy Stadium',
    rule: 'Same 25/20/15/10 pts · Most Total Points Wins!',
    prize: 300,
  },
];

export const ChampionshipModal: React.FC<ChampionshipModalProps> = ({
  currentRound,
  cupsWon,
  overallStandings,
  onStartRound,
  onResetTournament,
  previewUnlockAll = false,
  onClose,
}) => {
  const activeRound = ROUNDS[Math.min(ROUNDS.length - 1, Math.max(0, currentRound - 1))];
  const showRunningStandings = currentRound > 1 && overallStandings.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="championship-modal-title"
      data-testid="championship-modal"
      className="fixed inset-0 z-40 bg-[rgba(15,23,42,0.72)] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl overflow-hidden text-[#0f172a]">
        <div className="px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TrophyIcon className="w-7 h-7 shrink-0" />
            <div>
              <h2
                id="championship-modal-title"
                className="font-display text-lg sm:text-xl font-bold tracking-wide leading-tight"
              >
                CHAMPIONSHIP RACE
              </h2>
              <p className="text-[11px] font-bold text-[#fde047]">
                3-Round Points Cup · {cupsWon} Cup{cupsWon === 1 ? '' : 's'} Won
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="arcade-btn cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1.5 font-display text-xs font-bold"
          >
            CLOSE
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5">
          {/* Official Per-Round Points Rule */}
          <div className="bg-[#0f172a] text-white rounded-2xl px-3 py-2 border-2 border-[#0f172a] text-center">
            <div className="text-[10px] font-extrabold tracking-wider uppercase text-[#94a3b8]">
              Scoring Each Round (R1 · R2 · R3)
            </div>
            <div className="mt-1 flex items-center justify-center gap-2 font-num text-xs font-extrabold">
              <span className="text-[#facc15]">1st: 25</span>
              <span className="text-[#cbd5e1]">2nd: 20</span>
              <span className="text-[#fb923c]">3rd: 15</span>
              <span className="text-[#94a3b8]">4th: 10</span>
            </div>
          </div>

          {ROUNDS.map((r) => {
            const isCurrent = r.round === activeRound.round;
            const isDone = r.round < activeRound.round;
            return (
              <div
                key={r.round}
                className={`rounded-2xl border-2 p-3 flex items-center justify-between gap-2 ${
                  isCurrent
                    ? 'bg-[#fef9c3] border-[#0f172a] shadow-[0_3px_0_#0f172a]'
                    : isDone
                      ? 'bg-[#dcfce7] border-[#16a34a]'
                      : 'bg-white border-[#cbd5e1] opacity-85'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold leading-tight">
                    {r.title}
                  </div>
                  <div className="text-[11px] font-bold text-[#475569] mt-0.5">
                    {r.worldLabel} · {r.rule}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1 font-num text-xs font-extrabold text-[#d97706]">
                    <GoldCoinIcon className="w-4 h-4 shrink-0" />
                    +{r.prize}
                  </div>
                  {previewUnlockAll && (
                    <button
                      type="button"
                      data-testid={`preview-play-round-${r.round}`}
                      onClick={() => onStartRound(r.round, r.worldId)}
                      className="arcade-btn cursor-pointer bg-[#14b8a6] hover:bg-[#2dd4bf] text-white border-2 border-[#0f172a] rounded-xl px-2.5 py-1 font-display text-[11px] font-bold"
                    >
                      PLAY
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {showRunningStandings && (
            <div
              data-testid="championship-modal-standings"
              className="bg-white border-2 border-[#0f172a] rounded-2xl p-2.5"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-display text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                  Current Tournament Points
                </span>
                <button
                  type="button"
                  onClick={onResetTournament}
                  className="cursor-pointer text-[10px] font-extrabold text-[#dc2626] hover:underline"
                >
                  RESET TO R1
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {overallStandings.map((o) => (
                  <div
                    key={o.id}
                    className={`flex items-center justify-between rounded-lg px-2 py-1 border text-[11px] font-bold ${
                      o.isPlayer
                        ? 'bg-[#fef9c3] border-[#0f172a]'
                        : 'bg-[#f1f5f9] border-[#cbd5e1]'
                    }`}
                  >
                    <span className="truncate">
                      #{o.overallRank} {o.name}
                    </span>
                    <span className="font-num font-extrabold text-[#0f172a] ml-1 shrink-0">
                      {o.totalPoints} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            data-testid="start-championship-race-btn"
            onClick={() => onStartRound(activeRound.round, activeRound.worldId)}
            className="arcade-btn cursor-pointer w-full mt-2 py-3 rounded-2xl bg-[#14b8a6] hover:bg-[#2dd4bf] text-white font-display text-lg font-bold tracking-wide border-[3px] border-[#0f172a]"
          >
            RACE ROUND {activeRound.round} →
          </button>
        </div>
      </div>
    </div>
  );
};
