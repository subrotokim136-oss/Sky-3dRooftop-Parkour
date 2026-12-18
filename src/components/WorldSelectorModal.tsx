import React from 'react';
import { WORLDS_DATA } from '../game/worldsData';
import { GlobeIcon, LockIcon } from './Icons';

interface WorldSelectorModalProps {
  currentWorldId: number;
  unlockedWorld: number;
  onSelectWorld: (worldId: number) => void;
  onClose: () => void;
}

export const WorldSelectorModal: React.FC<WorldSelectorModalProps> = ({
  currentWorldId,
  unlockedWorld,
  onSelectWorld,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="worlds-modal-title"
      className="fixed inset-0 z-40 bg-[rgba(15,23,42,0.72)] flex items-center justify-center p-3 sm:p-5"
    >
      <div className="arcade-panel w-full max-w-2xl max-h-[86vh] flex flex-col bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl p-4 sm:p-6 text-[#0f172a]">
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#e2e8f0] shrink-0">
          <div className="flex items-center gap-2">
            <GlobeIcon className="w-6 h-6 shrink-0" />
            <div>
              <h2
                id="worlds-modal-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-wide leading-tight"
              >
                WORLDS (1–50)
              </h2>
              <p className="text-[11px] sm:text-xs font-bold text-[#64748b]">
                Unlocked {unlockedWorld} / 50 · Finish Top 3 to unlock next world
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="arcade-btn cursor-pointer bg-[#e2e8f0] hover:bg-white text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1.5 font-display text-sm font-bold"
          >
            CLOSE
          </button>
        </div>

        <div className="mt-3 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {WORLDS_DATA.map((w) => {
            const isUnlocked = w.id <= unlockedWorld;
            const isCurrent = w.id === currentWorldId;

            return (
              <button
                key={w.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onSelectWorld(w.id)}
                className={`text-left rounded-2xl border-2 border-[#0f172a] p-2.5 flex flex-col justify-between transition-transform ${
                  isUnlocked
                    ? isCurrent
                      ? 'bg-[#fef9c3] shadow-[0_3px_0_#0f172a] cursor-pointer'
                      : 'bg-white hover:bg-[#f1f5f9] shadow-[0_3px_0_#0f172a] cursor-pointer active:translate-y-0.5'
                    : 'bg-[#e2e8f0] opacity-75 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white border border-[#0f172a]"
                    style={{ backgroundColor: w.accentHex }}
                  >
                    W{w.id}
                  </span>
                  {isUnlocked ? (
                    <span
                      className={`text-[10px] font-extrabold uppercase ${
                        isCurrent ? 'text-[#0f766e]' : 'text-[#64748b]'
                      }`}
                    >
                      {isCurrent ? 'ACTIVE' : 'PLAY'}
                    </span>
                  ) : (
                    <LockIcon className="w-4 h-4 shrink-0" />
                  )}
                </div>

                <div className="mt-2 font-display text-xs sm:text-sm font-bold leading-snug text-[#0f172a] line-clamp-2">
                  {w.name}
                </div>

                <div className="mt-2 h-2 w-full rounded-full overflow-hidden flex border border-[#0f172a]/30">
                  <div className="flex-1" style={{ backgroundColor: w.deckBase }} />
                  <div className="flex-1" style={{ backgroundColor: w.accentHex }} />
                  <div className="flex-1" style={{ backgroundColor: w.obstaclePrimary }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
