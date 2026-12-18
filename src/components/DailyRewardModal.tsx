import React, { useState } from 'react';
import { GiftIcon, GoldCoinIcon } from './Icons';

interface DailyRewardModalProps {
  walletCoins: number;
  alreadyClaimedToday: boolean;
  lastRewardCoins: number;
  onClaimCoins: (coins: number) => void;
  onClose: () => void;
}

const WHEEL_SLICES = [
  { label: '75', coins: 75, color: '#38bdf8' },
  { label: '150', coins: 150, color: '#14b8a6' },
  { label: '100', coins: 100, color: '#a855f7' },
  { label: '300', coins: 300, color: '#f97316' },
  { label: '125', coins: 125, color: '#ec4899' },
  { label: '500', coins: 500, color: '#facc15' },
];

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  walletCoins,
  alreadyClaimedToday,
  lastRewardCoins,
  onClaimCoins,
  onClose,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [wonCoins, setWonCoins] = useState<number | null>(
    alreadyClaimedToday && lastRewardCoins > 0 ? lastRewardCoins : null,
  );

  const handleSpin = () => {
    if (spinning || alreadyClaimedToday) return;
    const winningIndex = Math.floor(Math.random() * WHEEL_SLICES.length);
    const sliceDeg = 360 / WHEEL_SLICES.length;
    // Align chosen slice center to top pointer (0 deg)
    const targetOffset = 360 - (winningIndex * sliceDeg + sliceDeg / 2);
    const totalSpin = 360 * 5 + targetOffset;

    setSpinning(true);
    setRotationDeg(totalSpin);

    window.setTimeout(() => {
      const reward = WHEEL_SLICES[winningIndex].coins;
      setSpinning(false);
      setWonCoins(reward);
      onClaimCoins(reward);
    }, 2400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-reward-title"
      data-testid="daily-reward-modal"
      className="fixed inset-0 z-40 bg-[rgba(10,16,32,0.76)] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-md bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl overflow-hidden text-[#0f172a]">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <GiftIcon className="w-7 h-7 shrink-0" />
            <div>
              <h2
                id="daily-reward-title"
                className="font-display text-lg sm:text-xl font-bold tracking-wide leading-tight"
              >
                DAILY LUCKY SPIN
              </h2>
              <p className="text-[11px] font-bold text-[#cbd5e1]">
                Spin once every day for bonus wallet coins
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Reward"
            className="arcade-btn cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1.5 font-display text-sm font-bold shrink-0"
          >
            CLOSE
          </button>
        </div>

        {/* Wheel Body */}
        <div className="p-5 flex flex-col items-center gap-4">
          <div className="flex items-center gap-1.5 bg-[#0f172a] text-[#fde047] rounded-xl px-3.5 py-1.5 border-2 border-[#0f172a]">
            <GoldCoinIcon className="w-4 h-4 shrink-0" />
            <span className="font-num text-sm font-extrabold">
              Wallet: {walletCoins.toLocaleString()}
            </span>
          </div>

          <div className="relative w-56 h-56 sm:w-60 sm:h-60 flex items-center justify-center">
            {/* Top Pointer */}
            <div
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[#ef4444] drop-shadow-[0_2px_0_#0f172a]"
              aria-hidden="true"
            />

            {/* Spinning SVG Wheel */}
            <div
              className="w-full h-full rounded-full border-4 border-[#0f172a] shadow-[0_6px_0_#0f172a] overflow-hidden"
              style={{
                transform: `rotate(${rotationDeg}deg)`,
                transition: spinning
                  ? 'transform 2.4s cubic-bezier(0.14, 0.85, 0.22, 1)'
                  : 'none',
              }}
            >
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {WHEEL_SLICES.map((slice, idx) => {
                  const startAngle = (idx * 60 - 90) * (Math.PI / 180);
                  const endAngle = ((idx + 1) * 60 - 90) * (Math.PI / 180);
                  const x1 = 100 + 100 * Math.cos(startAngle);
                  const y1 = 100 + 100 * Math.sin(startAngle);
                  const x2 = 100 + 100 * Math.cos(endAngle);
                  const y2 = 100 + 100 * Math.sin(endAngle);
                  const midAngle = ((idx + 0.5) * 60 - 90) * (Math.PI / 180);
                  const tx = 100 + 62 * Math.cos(midAngle);
                  const ty = 100 + 62 * Math.sin(midAngle);
                  const textRotate = (idx + 0.5) * 60;

                  return (
                    <g key={slice.label}>
                      <path
                        d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                        fill={slice.color}
                        stroke="#0f172a"
                        strokeWidth="2.5"
                      />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${textRotate} ${tx} ${ty})`}
                        fill="#0f172a"
                        fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
                        fontWeight="700"
                        fontSize="17"
                      >
                        +{slice.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="100" cy="100" r="20" fill="#0f172a" />
                <circle cx="100" cy="100" r="12" fill="#facc15" />
              </svg>
            </div>
          </div>

          {wonCoins !== null && !spinning ? (
            <div
              data-testid="daily-reward-result"
              className="w-full rounded-2xl bg-[#fef9c3] border-2 border-[#0f172a] p-3 text-center"
            >
              <div className="font-display text-lg font-bold text-[#0f172a]">
                +{wonCoins} COINS CLAIMED!
              </div>
              <div className="text-xs font-bold text-[#475569] mt-0.5">
                Added to your Main Coin Wallet · Come back tomorrow!
              </div>
            </div>
          ) : (
            <button
              type="button"
              data-testid="spin-daily-wheel-btn"
              disabled={spinning || alreadyClaimedToday}
              onClick={handleSpin}
              className={`arcade-btn w-full py-3 rounded-2xl border-[3px] border-[#0f172a] font-display text-lg font-bold tracking-wide transition-colors ${
                spinning
                  ? 'bg-[#cbd5e1] text-[#475569] cursor-wait'
                  : 'cursor-pointer bg-[#22c55e] hover:bg-[#4ade80] text-white'
              }`}
            >
              {spinning ? 'SPINNING...' : 'SPIN FOR FREE COINS'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
