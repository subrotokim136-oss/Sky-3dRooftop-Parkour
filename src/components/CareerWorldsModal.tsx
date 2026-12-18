import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CAREER_STAGES_PER_WORLD,
  CAREER_WORLDS_100,
  type CareerWorldStagesMap,
  countTotalUnlockedCareerStages,
  getCareerWorldUnlockCost,
  getWorldHighestUnlockedStage,
  isCareerWorldUnlocked,
} from '../game/careerData';
import { getStageObstacleStyles } from '../game/trackData';
import { GoldCoinIcon, LockIcon, MapIcon } from './Icons';

interface CareerWorldsModalProps {
  walletCoins: number;
  unlockedStageIndex: number;
  worldStagesMap: CareerWorldStagesMap;
  onPlayStage: (worldId: number, stageNum: number) => void;
  onUnlockWorld: (
    worldId: number,
  ) => { ok: boolean; worldName: string; neededCoins?: number; cost?: number };
  onClose: () => void;
}

const TIER_RANGES = [
  { label: 'Worlds 1–25', min: 1, max: 25 },
  { label: 'Worlds 26–50', min: 26, max: 50 },
  { label: 'Worlds 51–75', min: 51, max: 75 },
  { label: 'Worlds 76–100', min: 76, max: 100 },
];

interface ToastState {
  kind: 'success' | 'error';
  message: string;
}

export const CareerWorldsModal: React.FC<CareerWorldsModalProps> = ({
  walletCoins,
  unlockedStageIndex,
  worldStagesMap,
  onPlayStage,
  onUnlockWorld,
  onClose,
}) => {
  const maxLinearWorld = Math.min(
    100,
    Math.ceil(Math.max(1, unlockedStageIndex) / CAREER_STAGES_PER_WORLD),
  );
  const [tierIdx, setTierIdx] = useState(0);
  const [selectedWorldId, setSelectedWorldId] = useState<number>(maxLinearWorld);
  const [shakingWorldId, setShakingWorldId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const showToast = (next: ToastState) => {
    setToast(next);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  };

  const triggerShake = (worldId: number) => {
    setShakingWorldId(null);
    window.requestAnimationFrame(() => {
      setShakingWorldId(worldId);
    });
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => {
      setShakingWorldId(null);
    }, 420);
  };

  const totalUnlockedStages = useMemo(
    () => countTotalUnlockedCareerStages(unlockedStageIndex, worldStagesMap),
    [unlockedStageIndex, worldStagesMap],
  );

  const range = TIER_RANGES[tierIdx];
  const visibleWorlds = useMemo(
    () => CAREER_WORLDS_100.filter((w) => w.worldId >= range.min && w.worldId <= range.max),
    [range.min, range.max],
  );

  const selectedWorld = CAREER_WORLDS_100[selectedWorldId - 1] ?? CAREER_WORLDS_100[0];
  const selectedWorldMaxStage = getWorldHighestUnlockedStage(
    selectedWorld.worldId,
    unlockedStageIndex,
    worldStagesMap,
  );

  const handleUnlockTap = (worldId: number) => {
    const res = onUnlockWorld(worldId);
    if (res.ok) {
      setSelectedWorldId(worldId);
      showToast({
        kind: 'success',
        message: `World Unlocked! W${worldId}: ${res.worldName}`,
      });
    } else if (res.neededCoins && res.neededCoins > 0) {
      triggerShake(worldId);
      showToast({
        kind: 'error',
        message: `Not enough coins! Need ${res.neededCoins.toLocaleString()} more coins`,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-worlds-title"
      data-testid="career-worlds-modal"
      className="fixed inset-0 z-40 bg-[rgba(15,23,42,0.74)] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="relative arcade-panel w-full max-w-2xl max-h-[92vh] bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl flex flex-col overflow-hidden text-[#0f172a]">
        {/* Header with Golden Coin Balance Pill + CLOSE */}
        <div className="shrink-0 px-3.5 sm:px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <MapIcon className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <h2
                id="career-worlds-title"
                className="font-display text-base sm:text-xl font-bold tracking-wide leading-tight truncate"
              >
                100 WORLDS · 1,000 STAGES
              </h2>
              <p className="text-[11px] font-bold text-[#cbd5e1] truncate">
                {totalUnlockedStages} / 1,000 Stages Unlocked · Parkour Career
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              data-testid="career-wallet-balance"
              aria-label={`Coin Balance ${walletCoins}`}
              className="flex items-center gap-1.5 bg-[#1e293b] border-2 border-[#facc15] rounded-full px-2.5 sm:px-3 py-1 shadow-[0_2px_0_#000]"
            >
              <GoldCoinIcon className="w-4 h-4 shrink-0" />
              <span className="font-num text-xs sm:text-sm font-extrabold text-[#fde047] tabular-nums leading-none">
                {walletCoins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close 100 Worlds"
              className="arcade-btn cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1.5 font-display text-xs sm:text-sm font-bold shrink-0"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* Toast Notification Banner */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            data-testid={toast.kind === 'success' ? 'career-toast-success' : 'career-toast-error'}
            className={`shrink-0 px-4 py-2 text-center font-display text-xs sm:text-sm font-bold tracking-wide border-b-2 border-[#0f172a] ${
              toast.kind === 'success'
                ? 'bg-[#22c55e] text-white'
                : 'bg-[#ef4444] text-white'
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* Tier Tabs */}
        <div className="shrink-0 px-3 sm:px-4 py-2.5 bg-[#e2e8f0] border-b-2 border-[#cbd5e1] flex items-center gap-1.5 overflow-x-auto">
          {TIER_RANGES.map((t, idx) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setTierIdx(idx)}
              className={`cursor-pointer px-2.5 py-1 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] whitespace-nowrap transition-colors ${
                tierIdx === idx
                  ? 'bg-[#14b8a6] text-white shadow-[0_2px_0_#0f172a]'
                  : 'bg-white text-[#334155] hover:bg-[#f1f5f9]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Selected World 10-Stage Picker Strip */}
        <div className="shrink-0 px-3.5 sm:px-4 py-3 bg-[#fefce8] border-b-2 border-[#cbd5e1]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="font-display text-sm sm:text-base font-bold truncate">
              World {selectedWorld.worldId}: {selectedWorld.name}
            </div>
            <span className="text-[11px] font-extrabold text-[#64748b] uppercase whitespace-nowrap">
              {selectedWorld.tier} Tier
            </span>
          </div>
          <div
            data-testid="selected-stage-obstacle-label"
            className="text-[11px] font-bold text-[#0f766e] mb-2 truncate"
          >
            Chaser: {selectedWorld.chaserName} · Snatch: {selectedWorld.snatchItem} ·{' '}
            {getStageObstacleStyles(selectedWorld.worldId, Math.max(1, selectedWorldMaxStage)).label}
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {Array.from({ length: CAREER_STAGES_PER_WORLD }, (_, i) => {
              const stageNum = i + 1;
              const stageUnlocked = stageNum <= selectedWorldMaxStage;
              const isActiveStage = stageNum === selectedWorldMaxStage;
              return (
                <button
                  key={stageNum}
                  type="button"
                  disabled={!stageUnlocked}
                  onClick={() => onPlayStage(selectedWorld.worldId, stageNum)}
                  className={`py-1.5 rounded-xl border-2 text-xs font-display font-bold transition-colors ${
                    isActiveStage
                      ? 'cursor-pointer bg-[#22c55e] hover:bg-[#4ade80] text-white border-[#0f172a] shadow-[0_2px_0_#0f172a]'
                      : stageUnlocked
                        ? 'cursor-pointer bg-[#14b8a6] hover:bg-[#2dd4bf] text-white border-[#0f172a]'
                        : 'cursor-not-allowed bg-[#e2e8f0] text-[#94a3b8] border-[#94a3b8]'
                  }`}
                >
                  S{stageNum}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable World Cards */}
        <div className="p-3 sm:p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {visibleWorlds.map((w) => {
            const highestStage = getWorldHighestUnlockedStage(
              w.worldId,
              unlockedStageIndex,
              worldStagesMap,
            );
            const worldUnlocked = isCareerWorldUnlocked(
              w.worldId,
              unlockedStageIndex,
              worldStagesMap,
            );
            const active = w.worldId === selectedWorldId;
            const unlockCost = getCareerWorldUnlockCost(w.worldId);
            const isShaking = shakingWorldId === w.worldId;

            return (
              <div
                key={w.worldId}
                data-testid={`career-world-card-${w.worldId}`}
                onClick={() => {
                  if (worldUnlocked) setSelectedWorldId(w.worldId);
                }}
                className={`rounded-2xl border-2 p-2.5 flex flex-col justify-between gap-2.5 min-h-[122px] transition-colors ${
                  active && worldUnlocked
                    ? 'bg-[#fef9c3] border-[#0f172a] shadow-[0_3px_0_#0f172a] cursor-pointer'
                    : worldUnlocked
                      ? 'bg-white hover:bg-[#f8fafc] border-[#0f172a] shadow-[0_2px_0_#0f172a] cursor-pointer'
                      : 'bg-[#e2e8f0] border-[#64748b] shadow-[0_2px_0_rgba(15,23,42,0.25)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md border border-[#0f172a] text-white"
                      style={{ backgroundColor: worldUnlocked ? w.accentHex : '#475569' }}
                    >
                      W{w.worldId}
                    </span>
                    {worldUnlocked ? (
                      <span className="font-num text-[10px] font-extrabold text-[#15803d]">
                        S{highestStage}/10
                      </span>
                    ) : (
                      <LockIcon className="w-4 h-4 shrink-0" />
                    )}
                  </div>

                  <div className="mt-1.5 font-display text-xs sm:text-sm font-bold leading-tight line-clamp-2 text-[#0f172a]">
                    {w.name}
                  </div>
                  <div className="mt-0.5 text-[10px] font-bold text-[#475569] truncate">
                    {w.chaserName} · {w.snatchItem}
                  </div>
                </div>

                {worldUnlocked ? (
                  <button
                    type="button"
                    data-testid={`play-world-${w.worldId}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedWorldId(w.worldId);
                      onPlayStage(w.worldId, Math.max(1, highestStage));
                    }}
                    className="arcade-btn cursor-pointer w-full py-1.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-white border-2 border-[#0f172a] font-display text-xs sm:text-[13px] font-bold tracking-wide flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span aria-hidden="true">▶</span>
                    <span>PLAY</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid={`unlock-world-${w.worldId}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUnlockTap(w.worldId);
                    }}
                    className={`arcade-btn cursor-pointer w-full py-1.5 rounded-xl bg-gradient-to-b from-[#fde047] to-[#f59e0b] hover:from-[#fef08a] hover:to-[#fbbf24] text-[#0f172a] border-2 border-[#0f172a] font-display text-[11px] sm:text-xs font-bold tracking-wide flex items-center justify-center gap-1 whitespace-nowrap ${
                      isShaking ? 'animate-btn-shake' : ''
                    }`}
                  >
                    <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-num font-extrabold">
                      {unlockCost.toLocaleString()}
                    </span>
                    <span>UNLOCK</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
