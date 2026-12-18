import React from 'react';
import type { HudSnapshot } from '../game/types';
import { GlobeIcon, GoldCoinIcon, HomeIcon } from './Icons';

interface CapturedModalProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onOpenStages: () => void;
  onGoHome: () => void;
}

function getCaptureHeadline(reason: HudSnapshot['capturedReason']): string {
  switch (reason) {
    case 'fall':
      return 'SLIPPED OFF THE COURSE!';
    case 'missed_turn':
      return 'MISSED THE CORNER TURN!';
    case 'train':
      return 'HIT BY TRAIN!';
    case 'crash':
      return 'HIT AN OBSTACLE!';
    case 'stumble_caught':
    default:
      return 'CAUGHT!';
  }
}

function getEndlessSubtext(reason: HudSnapshot['capturedReason']): string {
  switch (reason) {
    case 'fall':
      return 'You slipped off the rooftop! No respawns in Endless Mode.';
    case 'missed_turn':
      return 'You overshot the turn! No respawns in Endless Mode.';
    case 'train':
      return 'You collided with a city train! No respawns in Endless Mode.';
    case 'crash':
    default:
      return 'You hit an obstacle! No respawns in Endless Mode.';
  }
}

function getCaptureSubtext(
  reason: HudSnapshot['capturedReason'],
  chaserName: string,
  snatchItem: string,
): string {
  switch (reason) {
    case 'fall':
      return `${chaserName} caught up after your slip and took back the ${snatchItem}.`;
    case 'missed_turn':
      return `You overshot the turn — ${chaserName} grabbed you and recovered the ${snatchItem}.`;
    case 'train':
    case 'crash':
      return `You hit an obstacle — ${chaserName} caught up and took back the ${snatchItem}!`;
    case 'stumble_caught':
    default:
      return `You stumbled while ${chaserName} was right on your heels and lost the ${snatchItem}!`;
  }
}

export const CapturedModal: React.FC<CapturedModalProps> = ({
  hud,
  onRetry,
  onOpenStages,
  onGoHome,
}) => {
  const isEndless = hud.mode === 'endless';
  const pct = Math.min(99, Math.max(0, Math.round(hud.progress * 100)));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="captured-modal-title"
      data-testid="captured-modal"
      className="fixed inset-0 z-30 bg-[rgba(15,23,42,0.68)] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-md max-h-[94vh] overflow-y-auto bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl p-4 sm:p-6 text-[#0f172a]">
        {/* Dramatic Alert Header Badge */}
        <div className="flex flex-col items-center">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-[#dc2626] border-[3px] border-[#0f172a] shadow-[0_4px_0_#0f172a]">
            {isEndless ? (
              <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
                <path
                  d="M12 12 L36 36 M36 12 L12 36"
                  stroke="#ffffff"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
                {/* Smartphone / Snatched Item */}
                <rect
                  x="14"
                  y="7"
                  width="20"
                  height="34"
                  rx="4"
                  fill="#1e293b"
                  stroke="#facc15"
                  strokeWidth="2.5"
                />
                <rect x="17" y="11" width="14" height="24" rx="2" fill="#38bdf8" />
                {/* Red Caught X Slash */}
                <path
                  d="M10 10 L38 38 M38 10 L10 38"
                  stroke="#ffffff"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M10 10 L38 38 M38 10 L10 38"
                  stroke="#dc2626"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>

          <h2
            id="captured-modal-title"
            className="mt-3 font-display text-2xl sm:text-3xl font-black tracking-wide text-[#dc2626] text-center leading-tight"
          >
            {getCaptureHeadline(hud.capturedReason)}
          </h2>

          <p className="mt-1 text-center text-xs font-extrabold uppercase tracking-wider text-[#64748b]">
            {isEndless
              ? `Endless Mode · ${hud.cityFlag} ${hud.cityName} (Location #${hud.endlessLap})`
              : `World ${hud.worldId} · Stage ${hud.careerStage} — ${hud.worldName}`}
          </p>

          <p className="mt-2.5 text-center text-xs sm:text-sm font-bold text-[#334155] leading-snug max-w-xs">
            {isEndless
              ? getEndlessSubtext(hud.capturedReason)
              : getCaptureSubtext(hud.capturedReason, hud.chaserName, hud.snatchItem)}
          </p>
        </div>

        {/* Summary Stats */}
        {isEndless ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-extrabold text-[#64748b] uppercase">Distance</div>
              <div className="font-num text-xl font-black text-[#0f172a]">
                {hud.endlessDistance}m
              </div>
            </div>
            <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-extrabold text-[#64748b] uppercase">
                Time Survived
              </div>
              <div className="font-num text-xl font-black text-[#0f172a]">
                {hud.elapsedTime.toFixed(1)}s
              </div>
            </div>
            <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-extrabold text-[#64748b] uppercase">Locations</div>
              <div className="font-num text-xl font-black text-[#0f172a]">{hud.endlessLap}</div>
            </div>
            <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-extrabold text-[#64748b] uppercase">Coins</div>
              <div className="font-num text-xl font-black text-[#d97706] flex items-center justify-center gap-1">
                <GoldCoinIcon className="w-4 h-4 shrink-0" />
                <span>+{hud.coins}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-extrabold text-[#64748b] uppercase">
                Stage Reached
              </div>
              <div className="font-num text-xl font-black text-[#0f172a]">{pct}%</div>
            </div>
            <div className="bg-white border-2 border-[#0f172a] rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-extrabold text-[#64748b] uppercase">
                Coins Found
              </div>
              <div className="font-num text-xl font-black text-[#d97706] flex items-center justify-center gap-1">
                <GoldCoinIcon className="w-4 h-4 shrink-0" />
                <span>{hud.coins}</span>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            data-testid="retry-stage-btn"
            onClick={onRetry}
            className="arcade-btn cursor-pointer w-full py-3 rounded-2xl bg-[#10b981] hover:bg-[#34d399] text-white font-display text-lg font-bold tracking-wide border-[3px] border-[#0f172a]"
          >
            {isEndless ? 'RUN AGAIN' : 'RETRY STAGE'}
          </button>

          {isEndless ? (
            <button
              type="button"
              data-testid="captured-home-btn"
              onClick={onGoHome}
              className="arcade-btn cursor-pointer w-full py-2.5 rounded-2xl bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] font-display text-sm sm:text-base font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-1.5"
            >
              <HomeIcon className="w-4 h-4 shrink-0" />
              <span>GO TO HOME SCREEN</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenStages}
                className="arcade-btn cursor-pointer py-2.5 rounded-2xl bg-white hover:bg-[#e2e8f0] text-[#0f172a] font-display text-sm sm:text-base font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-1.5"
              >
                <GlobeIcon className="w-4 h-4 shrink-0" />
                <span>STAGES</span>
              </button>

              <button
                type="button"
                data-testid="captured-home-btn"
                onClick={onGoHome}
                className="arcade-btn cursor-pointer py-2.5 rounded-2xl bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] font-display text-sm sm:text-base font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-1.5"
              >
                <HomeIcon className="w-4 h-4 shrink-0" />
                <span>HOME</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
