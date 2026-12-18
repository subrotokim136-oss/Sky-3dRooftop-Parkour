import React, { useMemo, useState } from 'react';
import type { WorldTourRegion } from '../game/types';
import { WORLD_TOUR_50 } from '../game/worldTourData';
import { GlobeIcon, GoldCoinIcon, LockIcon, StarIcon } from './Icons';

interface WorldTourModalProps {
  unlockedCity: number;
  cityStars: Record<number, number>;
  walletCoins: number;
  onPlayCity: (cityId: number) => void;
  onClose: () => void;
}

const REGIONS: Array<'All' | WorldTourRegion> = [
  'All',
  'Asia',
  'Europe',
  'Americas',
  'Africa & Oceania',
];

export const WorldTourModal: React.FC<WorldTourModalProps> = ({
  unlockedCity,
  cityStars,
  walletCoins,
  onPlayCity,
  onClose,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<'All' | WorldTourRegion>('All');

  const totalStars = useMemo(
    () => Object.values(cityStars).reduce((sum, s) => sum + Math.min(3, Math.max(0, s)), 0),
    [cityStars],
  );

  const visibleCities = useMemo(
    () =>
      selectedRegion === 'All'
        ? WORLD_TOUR_50
        : WORLD_TOUR_50.filter((c) => c.region === selectedRegion),
    [selectedRegion],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-tour-modal-title"
      data-testid="world-tour-modal"
      className="fixed inset-0 z-40 bg-[rgba(15,23,42,0.72)] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-2xl max-h-[92vh] bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl flex flex-col overflow-hidden text-[#0f172a]">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <GlobeIcon className="w-7 h-7 shrink-0" />
            <div className="min-w-0">
              <h2
                id="world-tour-modal-title"
                className="font-display text-lg sm:text-xl font-bold tracking-wide leading-tight truncate"
              >
                WORLD TOUR (50 CITIES)
              </h2>
              <div className="flex items-center gap-3 mt-0.5 text-[11px] font-bold text-[#cbd5e1]">
                <span className="flex items-center gap-1 text-[#fde047]">
                  <StarIcon filled className="w-3.5 h-3.5 shrink-0" />
                  {totalStars} / 150 Stars
                </span>
                <span className="flex items-center gap-1 text-[#fde047]">
                  <GoldCoinIcon className="w-3.5 h-3.5 shrink-0" />
                  {walletCoins.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close World Tour"
            className="arcade-btn cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1.5 font-display text-sm font-bold shrink-0"
          >
            CLOSE
          </button>
        </div>

        {/* Region Filter Tabs */}
        <div className="shrink-0 px-3 sm:px-4 py-2.5 bg-[#e2e8f0] border-b-2 border-[#cbd5e1] flex items-center gap-1.5 overflow-x-auto">
          {REGIONS.map((region) => {
            const active = selectedRegion === region;
            return (
              <button
                key={region}
                type="button"
                onClick={() => setSelectedRegion(region)}
                className={`cursor-pointer px-2.5 py-1 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#14b8a6] text-white shadow-[0_2px_0_#0f172a]'
                    : 'bg-white text-[#334155] hover:bg-[#f1f5f9]'
                }`}
              >
                {region}
              </button>
            );
          })}
        </div>

        {/* Scrollable 50-City List */}
        <div className="p-3 sm:p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {visibleCities.map((city) => {
            const unlocked = city.id <= unlockedCity;
            const stars = Math.min(3, Math.max(0, cityStars[city.id] ?? 0));
            return (
              <div
                key={city.id}
                data-testid={`city-card-${city.id}`}
                className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                  unlocked
                    ? 'bg-white border-[#0f172a] shadow-[0_3px_0_#0f172a]'
                    : 'bg-[#e2e8f0] border-[#94a3b8] opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl border-2 border-[#0f172a] flex items-center justify-center text-xl shrink-0"
                      style={{ backgroundColor: unlocked ? `${city.accentHex}26` : '#cbd5e1' }}
                      aria-hidden="true"
                    >
                      {city.flag}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-num text-[11px] font-extrabold text-[#64748b]">
                          #{city.id}
                        </span>
                        <span className="font-display text-sm sm:text-base font-bold text-[#0f172a] truncate">
                          {city.name}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-[#475569] leading-snug line-clamp-1">
                        {city.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e2e8f0]">
                  {/* 0/3 Star Progress */}
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${stars} of 3 stars`}
                  >
                    {[1, 2, 3].map((n) => (
                      <StarIcon key={n} filled={stars >= n} className="w-4 h-4" />
                    ))}
                    <span className="font-num text-[11px] font-extrabold text-[#475569] ml-1">
                      {stars}/3
                    </span>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      data-testid={`play-city-${city.id}`}
                      onClick={() => onPlayCity(city.id)}
                      className="arcade-btn cursor-pointer bg-[#14b8a6] hover:bg-[#2dd4bf] text-white border-2 border-[#0f172a] rounded-xl px-3.5 py-1 font-display text-xs font-bold tracking-wide"
                    >
                      PLAY
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 text-[11px] font-extrabold text-[#64748b] px-2 py-1">
                      <LockIcon className="w-3.5 h-3.5" />
                      <span>Clear #{city.id - 1}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
