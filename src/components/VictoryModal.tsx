import React, { useState } from 'react';
import {
  getChampionshipPointsForRank,
  overallStandingsToPodiumStandings,
} from '../game/championshipScoring';
import type { HudSnapshot } from '../game/types';
import { GlobeIcon, GoldCoinIcon, HomeIcon, StarIcon, TrophyIcon } from './Icons';

interface VictoryModalProps {
  hud: HudSnapshot;
  walletCoins: number;
  onPlayAgain: () => void;
  onNextStage: () => void;
  onOpenStageSelect: () => void;
  onGoHome: () => void;
}

function ordinal(rank: number): string {
  if (rank === 1) return '1ST';
  if (rank === 2) return '2ND';
  if (rank === 3) return '3RD';
  return `${rank}TH`;
}

function medalBg(rank: number): string {
  if (rank === 1) return 'bg-[#facc15] text-[#0f172a]';
  if (rank === 2) return 'bg-[#e2e8f0] text-[#0f172a]';
  if (rank === 3) return 'bg-[#fb923c] text-white';
  return 'bg-[#cbd5e1] text-[#334155]';
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  hud,
  walletCoins,
  onPlayAgain,
  onNextStage,
  onOpenStageSelect,
  onGoHome,
}) => {
  const [inspect3DPodium, setInspect3DPodium] = useState(false);

  const isChampionship = hud.mode === 'championship';
  const isWorldTour = hud.mode === 'world_tour';
  const isEndless = hud.mode === 'endless';
  const isCareerSolo = hud.mode === 'career_100';
  const isSoloRun = isEndless || isCareerSolo;
  const showStarsSection = isWorldTour || isEndless || isCareerSolo;
  const showRacePodium = !isSoloRun && hud.standings.length > 1;

  const overallList = hud.championshipOverall;
  const isChampionshipFinale =
    isChampionship && hud.championshipRound >= 3 && overallList.length > 0;
  const playerOverall = overallList.find((o) => o.isPlayer);
  const overallWinner = overallList[0];
  const roundPointsEarned = getChampionshipPointsForRank(hud.rank);

  // On Round 3 Grand Finale, 2-1-3 podium showcases overall cumulative points winners;
  // on Rounds 1 & 2, 2-1-3 podium showcases that round's top 3 racers.
  const podiumSource = isChampionshipFinale
    ? overallStandingsToPodiumStandings(overallList, hud.standings)
    : hud.standings;

  const firstWinner = podiumSource.find((s) => s.rank === 1) ?? podiumSource[0];
  const secondWinner = podiumSource.find((s) => s.rank === 2);
  const thirdWinner = podiumSource.find((s) => s.rank === 3);

  const overallById = new Map(overallList.map((o) => [o.id, o]));

  const championship213 = [
    secondWinner
      ? {
          entry: secondWinner,
          stepCls: 'min-h-[78px] bg-[#e2e8f0] justify-between',
          tag: '2ND · MEDAL',
        }
      : null,
    firstWinner
      ? {
          entry: firstWinner,
          stepCls: 'min-h-[96px] bg-[#fef08a] justify-between',
          tag: isChampionshipFinale ? 'CHAMPION · TROPHY' : '1ST · TROPHY',
        }
      : null,
    thirdWinner
      ? {
          entry: thirdWinner,
          stepCls: 'min-h-[66px] bg-[#fed7aa] justify-between',
          tag: '3RD · MEDAL',
        }
      : null,
  ].filter(Boolean) as Array<{
    entry: NonNullable<typeof firstWinner>;
    stepCls: string;
    tag: string;
  }>;

  const canAdvance = isWorldTour
    ? hud.cityId < 50
    : isEndless
      ? false
      : isCareerSolo
        ? hud.worldId < 100 || hud.careerStage < 10
        : isChampionship; // All 3 rounds advance cleanly R1 -> R2 -> R3 -> New Tournament R1

  const nextLabel = isWorldTour
    ? `NEXT CITY (#${hud.cityId + 1}) →`
    : hud.mode === 'championship'
      ? hud.championshipRound < 3
        ? `NEXT ROUND (R${hud.championshipRound + 1}) →`
        : 'NEW CHAMPIONSHIP (R1) →'
      : hud.careerStage < 10
        ? `NEXT STAGE (W${hud.worldId}·S${hud.careerStage + 1}) →`
        : `NEXT WORLD (W${hud.worldId + 1}·S1) →`;

  if (isChampionship && inspect3DPodium) {
    return (
      <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 pointer-events-none">
        <button
          type="button"
          onClick={() => setInspect3DPodium(false)}
          className="arcade-btn pointer-events-auto cursor-pointer px-5 py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] font-display text-sm sm:text-base font-bold border-[3px] border-[#0f172a]"
        >
          SHOW RESULTS & PODIUM PANEL
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
      className={`fixed inset-0 z-30 flex justify-center ${
        isChampionship
          ? 'bg-[rgba(15,23,42,0.18)] items-end p-2.5 sm:p-4 pointer-events-none'
          : 'bg-[rgba(15,23,42,0.62)] items-center p-3 sm:p-4'
      }`}
    >
      <div
        className={`arcade-panel pointer-events-auto w-full bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl text-[#0f172a] ${
          isChampionship
            ? 'max-w-xl max-h-[60vh] overflow-y-auto p-3 sm:p-4'
            : 'max-w-md max-h-[94vh] overflow-y-auto p-4 sm:p-6'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <TrophyIcon className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
            <div className="min-w-0">
              <h2
                id="victory-modal-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-wide leading-tight truncate"
              >
                {isWorldTour
                  ? `${ordinal(hud.rank)} • CITY CLEARED!`
                  : isCareerSolo
                    ? 'ESCAPED! STAGE CLEARED!'
                    : isEndless
                      ? 'RUN COMPLETE!'
                      : isChampionshipFinale
                        ? playerOverall?.overallRank === 1
                          ? `CHAMPION! (${playerOverall.totalPoints} PTS)`
                          : `${overallWinner?.name.toUpperCase() ?? 'WINNER'} WINS CUP (${overallWinner?.totalPoints ?? 0} PTS)`
                        : `${ordinal(hud.rank)} IN ROUND ${hud.championshipRound}!`}
              </h2>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b] truncate">
                {isWorldTour
                  ? `${hud.cityFlag} #${hud.cityId} ${hud.cityName} — ${hud.citySubtitle}`
                  : isEndless
                    ? `Endless Mode · Reached ${hud.cityFlag} ${hud.cityName}`
                    : isCareerSolo
                      ? `Solo Parkour · World ${hud.worldId} · Stage ${hud.careerStage} — ${hud.worldName}`
                      : isChampionshipFinale
                        ? `Final Points (R1+R2+R3) · Round 3: +${roundPointsEarned} PTS`
                        : `Championship R${hud.championshipRound}/3 · +${roundPointsEarned} PTS`}
              </p>
            </div>
          </div>

          {isChampionship && (
            <button
              type="button"
              onClick={() => setInspect3DPodium(true)}
              className="arcade-btn cursor-pointer shrink-0 px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#e2e8f0] text-[#0f172a] font-display text-[11px] font-bold border-2 border-[#0f172a]"
            >
              3D PODIUM
            </button>
          )}
        </div>

        {/* 1–3 Star Showcase (World Tour, Parkour Challenge Solo & Endless) */}
        {showStarsSection && (
          <div className="mt-3.5 flex flex-col items-center">
            <div className="flex items-center justify-center gap-2" aria-label={`Earned ${hud.starsEarned} of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <StarIcon
                  key={n}
                  filled={hud.starsEarned >= n}
                  className={n === 2 ? 'w-12 h-12 -mt-2' : 'w-10 h-10'}
                />
              ))}
            </div>

            {isWorldTour && hud.cityId < 50 && (
              <div className="mt-2.5 w-full bg-[#dcfce7] border-2 border-[#16a34a] rounded-xl px-3 py-1.5 text-center text-xs font-extrabold text-[#15803d]">
                CITY #{hud.cityId + 1} UNLOCKED IN WORLD TOUR!
              </div>
            )}

            {isCareerSolo && canAdvance && (
              <div className="mt-2.5 w-full bg-[#dcfce7] border-2 border-[#16a34a] rounded-xl px-3 py-1.5 text-center text-xs font-extrabold text-[#15803d]">
                {hud.careerStage < 10
                  ? `WORLD ${hud.worldId} · STAGE ${hud.careerStage + 1} UNLOCKED!`
                  : `WORLD ${hud.worldId + 1} UNLOCKED!`}
              </div>
            )}

            {isSoloRun && (
              <div className="mt-3 w-full grid grid-cols-2 gap-2">
                <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
                  <div className="text-[10px] font-extrabold text-[#64748b] uppercase">
                    {isEndless ? 'Distance' : 'Time'}
                  </div>
                  <div className="font-num text-lg font-extrabold text-[#0f172a]">
                    {isEndless ? `${hud.endlessDistance}m` : `${hud.elapsedTime.toFixed(1)}s`}
                  </div>
                </div>
                <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
                  <div className="text-[10px] font-extrabold text-[#64748b] uppercase">
                    {isEndless ? 'Locations' : 'Star Bonus'}
                  </div>
                  <div className="font-num text-lg font-extrabold text-[#d97706]">
                    {isEndless ? `${hud.endlessLap}` : `+${hud.rewardCoins}`}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Race Championship 2 - 1 - 3 Visual Podium + 3-Round Points Leaderboard */}
        {isChampionship && showRacePodium && (
          <div className="mt-2.5 space-y-2" aria-label="Championship 2-1-3 Winners Podium">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 items-end">
              {championship213.map(({ entry, stepCls, tag }) => {
                const overallRec = overallById.get(entry.id);
                const roundPts = getChampionshipPointsForRank(entry.rank);
                return (
                  <div
                    key={entry.id}
                    data-podium-rank={entry.rank}
                    className={`flex flex-col rounded-xl border-2 border-[#0f172a] p-2 text-center shadow-[0_2px_0_#0f172a] ${stepCls} ${
                      entry.isPlayer ? 'ring-2 ring-[#ef4444]' : ''
                    }`}
                  >
                    <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#334155] whitespace-nowrap">
                      {tag}
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-[#0f172a] shrink-0"
                        style={{ backgroundColor: entry.accentColor }}
                      />
                      <span className="font-display text-xs sm:text-sm font-bold truncate">
                        {entry.name} {entry.isPlayer ? '(YOU)' : ''}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-center gap-1.5 text-[10px] font-extrabold">
                      <span className="font-num text-[#0f172a]">
                        {isChampionshipFinale
                          ? `${overallRec?.totalPoints ?? entry.rewardCoins} PTS`
                          : `+${roundPts} PTS`}
                      </span>
                      {!isChampionshipFinale && overallRec && (
                        <span className="font-num text-[#475569]">
                          ({overallRec.totalPoints})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Round-by-Round Championship Points Table (25 / 20 / 15 / 10 per round) */}
            {overallList.length > 0 && (
              <div
                data-testid="championship-points-table"
                className="bg-white border-2 border-[#0f172a] rounded-xl overflow-hidden text-[11px]"
              >
                <div className="grid grid-cols-[26px_1fr_34px_34px_34px_52px] items-center bg-[#e2e8f0] px-2 py-1 font-extrabold text-[#334155] border-b border-[#cbd5e1]">
                  <span>#</span>
                  <span>RACER</span>
                  <span className="text-center">R1</span>
                  <span className="text-center">R2</span>
                  <span className="text-center">R3</span>
                  <span className="text-right">TOTAL</span>
                </div>
                {overallList.map((row) => (
                  <div
                    key={row.id}
                    className={`grid grid-cols-[26px_1fr_34px_34px_34px_52px] items-center px-2 py-1 border-b last:border-b-0 border-[#e2e8f0] ${
                      row.isPlayer ? 'bg-[#fef9c3] font-extrabold' : 'font-bold'
                    }`}
                  >
                    <span className="font-num text-[#475569]">{row.overallRank}</span>
                    <span className="flex items-center gap-1 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full border border-[#0f172a] shrink-0"
                        style={{ backgroundColor: row.accentColor }}
                      />
                      <span className="truncate">
                        {row.name}
                        {row.isPlayer ? ' (YOU)' : ''}
                      </span>
                    </span>
                    <span className="font-num text-center text-[#475569]">
                      {row.roundPoints[0] ?? '—'}
                    </span>
                    <span className="font-num text-center text-[#475569]">
                      {row.roundPoints[1] ?? '—'}
                    </span>
                    <span className="font-num text-center text-[#475569]">
                      {row.roundPoints[2] ?? '—'}
                    </span>
                    <span className="font-num text-right font-extrabold text-[#0f172a]">
                      {row.totalPoints}p
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* World Tour Standings List */}
        {!isChampionship && showRacePodium && (
          <div className="mt-3.5 space-y-1.5" aria-label="Race Results Podium">
            {hud.standings.map((entry) => (
              <div
                key={entry.id}
                className={`flex items-center justify-between rounded-xl px-2.5 py-2 border-2 border-[#0f172a] ${
                  entry.isPlayer ? 'bg-[#fef9c3] shadow-[0_2px_0_#0f172a]' : 'bg-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-display text-xs font-bold px-2 py-0.5 rounded-md border border-[#0f172a] shrink-0 ${medalBg(entry.rank)}`}
                  >
                    {ordinal(entry.rank)}
                  </span>
                  <span
                    className="w-3 h-3 rounded-full border border-[#0f172a] shrink-0"
                    style={{ backgroundColor: entry.accentColor }}
                  />
                  <span className="font-display text-sm font-bold truncate">
                    {entry.name} {entry.isPlayer ? '(YOU)' : ''}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-num text-xs font-bold text-[#64748b]">
                    {entry.finishTime.toFixed(1)}s
                  </span>
                  <span className="font-num text-xs font-extrabold text-[#d97706] flex items-center gap-0.5">
                    <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                    +{entry.rewardCoins}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Coin Reward & Main Wallet Balance */}
        <div className="mt-2.5 bg-[#0f172a] text-white rounded-xl px-3 py-2 flex items-center justify-between text-xs font-bold">
          <span className="text-[#cbd5e1]">STAGE:</span>
          <span className="font-num text-sm font-extrabold text-[#fde047] flex items-center gap-1">
            <GoldCoinIcon className="w-4 h-4 shrink-0" />
            +{hud.coins}
          </span>
          <span className="text-[#94a3b8]">WALLET:</span>
          <span className="font-num text-sm font-extrabold text-white">
            {walletCoins.toLocaleString()}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-2.5 flex flex-col gap-1.5">
          {canAdvance && (
            <button
              type="button"
              data-next-world="true"
              onClick={onNextStage}
              className="arcade-btn cursor-pointer w-full py-2.5 rounded-2xl bg-[#14b8a6] hover:bg-[#2dd4bf] text-white font-display text-base sm:text-lg font-bold tracking-wide border-[3px] border-[#0f172a]"
            >
              {nextLabel}
            </button>
          )}

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="arcade-btn cursor-pointer py-2 rounded-2xl bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] font-display text-xs sm:text-sm font-bold tracking-wide border-[3px] border-[#0f172a]"
            >
              {isSoloRun ? 'RETRY' : 'RACE AGAIN'}
            </button>

            <button
              type="button"
              onClick={onOpenStageSelect}
              className="arcade-btn cursor-pointer py-2 rounded-2xl bg-white hover:bg-[#e2e8f0] text-[#0f172a] font-display text-xs sm:text-sm font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-1"
            >
              <GlobeIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{isWorldTour ? '50 CITIES' : 'STAGES'}</span>
            </button>

            <button
              type="button"
              data-testid="go-home-btn"
              onClick={onGoHome}
              className="arcade-btn cursor-pointer py-2 rounded-2xl bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] font-display text-xs sm:text-sm font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-1"
            >
              <HomeIcon className="w-3.5 h-3.5 shrink-0" />
              <span>HOME</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
