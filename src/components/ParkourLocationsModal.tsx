import React, { useMemo, useState } from 'react';
import { PARKOUR_LOCATIONS, type ParkourLocationConfig } from '../game/actionParkour/locationsData';
import { GoldCoinIcon } from './Icons';

interface ParkourLocationsModalProps {
  walletCoins: number;
  clearedLocations: number[];
  onPlayLocation: (locationId: number) => void;
  onClose: () => void;
}

type DiffFilter = 'all' | 'easy' | 'medium' | 'hard' | 'boss';

const FILTERS: Array<{ id: DiffFilter; label: string }> = [
  { id: 'all', label: 'All (30)' },
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
  { id: 'boss', label: 'Boss' },
];

function renderLandmarkGlyph(loc: ParkourLocationConfig): string {
  switch (loc.landmark) {
    case 'grinning_moon_castle':
      return '🌙';
    case 'volcano':
    case 'tropical_volcano':
      return '🌋';
    case 'cyber_skyline':
      return '🌆';
    case 'aurora_peaks':
      return '❄️';
    case 'pyramid_sunset':
    case 'jungle_pyramid':
      return '🔺';
    case 'sun_temple':
      return '☀️';
    case 'pirate_fleet':
      return '🏴‍☠️';
    case 'sakura_pagoda':
      return '🌸';
    case 'candy_towers':
      return '🍭';
    case 'atlantis_dome':
      return '🔱';
    case 'clockwork_gears':
      return '⚙️';
    case 'twin_planets':
      return '🪐';
    case 'mesa_sunset':
      return '🏜️';
    case 'fjord_mountains':
      return '⛰️';
    case 'crystal_cavern':
      return '💎';
    case 'ghost_moon':
      return '👻';
    case 'toy_shelves':
      return '🧸';
    case 'solar_eclipse':
      return '🌘';
    case 'arabian_palace':
      return '🕌';
    case 'dragon_fortress':
      return '🐉';
    case 'prism_nebula':
      return '🌈';
    case 'swamp_moon':
      return '🌿';
    case 'blood_moon':
      return '🩸';
    case 'earth_orbital':
      return '🌍';
    case 'fairy_shrooms':
      return '🍄';
    case 'colosseum_clouds':
      return '🏛️';
    case 'jack_o_lantern_moon':
      return '🎃';
    case 'celestial_citadel':
      return '👑';
    default:
      return '🏰';
  }
}

export const ParkourLocationsModal: React.FC<ParkourLocationsModalProps> = ({
  walletCoins,
  clearedLocations,
  onPlayLocation,
  onClose,
}) => {
  const [filter, setFilter] = useState<DiffFilter>('all');
  const [selectedId, setSelectedId] = useState<number>(1);
  const clearedSet = useMemo(() => new Set(clearedLocations), [clearedLocations]);

  const filtered = useMemo(() => {
    if (filter === 'all') return PARKOUR_LOCATIONS;
    if (filter === 'easy') return PARKOUR_LOCATIONS.filter((l) => l.difficulty <= 2);
    if (filter === 'medium') return PARKOUR_LOCATIONS.filter((l) => l.difficulty === 3);
    if (filter === 'hard') return PARKOUR_LOCATIONS.filter((l) => l.difficulty === 4);
    return PARKOUR_LOCATIONS.filter((l) => l.difficulty === 5 || l.id === 30);
  }, [filter]);

  const selected = PARKOUR_LOCATIONS[selectedId - 1] ?? PARKOUR_LOCATIONS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="parkour-locations-title"
      data-testid="parkour-locations-modal"
      className="fixed inset-0 z-40 bg-[rgba(8,5,20,0.82)] backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-[rgba(15,12,34,0.92)] border border-[rgba(168,125,255,0.42)] rounded-3xl flex flex-col overflow-hidden text-white shadow-[0_24px_70px_rgba(0,0,0,0.72)]">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-gradient-to-r from-[#241046] via-[#1a1338] to-[#0f172a] border-b border-[rgba(255,255,255,0.12)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="parkour-locations-title"
              className="font-display text-base sm:text-xl font-bold tracking-wide text-white truncate"
            >
              SELECT LOCATION (1–30)
            </h2>
            <p className="text-[11px] sm:text-xs font-medium text-[#c4b5fd] truncate">
              First-Person Wall-Run & Slide Parkour · {clearedSet.size} / 30 Cleared · Free Access
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-[rgba(15,23,42,0.8)] border border-[rgba(250,204,21,0.55)] rounded-full px-2.5 py-1">
              <GoldCoinIcon className="w-4 h-4 shrink-0" />
              <span className="font-num text-xs sm:text-sm font-extrabold text-[#fde047] tabular-nums">
                {walletCoins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Location Selector"
              className="cursor-pointer bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.2)] text-white border border-[rgba(255,255,255,0.24)] rounded-xl px-3 py-1.5 text-xs sm:text-sm font-bold transition-colors"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* Filter Row */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-[rgba(10,8,24,0.65)] border-b border-[rgba(255,255,255,0.08)] flex items-center gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`cursor-pointer px-3 py-1 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                filter === f.id
                  ? 'bg-[#7c3aed] border-[#c4b5fd] text-white shadow-[0_0_16px_rgba(124,58,237,0.45)]'
                  : 'bg-[rgba(255,255,255,0.06)] border-[rgba(255,255,255,0.12)] text-[#cbd5e1] hover:bg-[rgba(255,255,255,0.14)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 30 Locations Grid */}
        <div className="p-3 sm:p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {filtered.map((loc) => {
            const isSelected = loc.id === selected.id;
            const isCleared = clearedSet.has(loc.id);
            return (
              <button
                key={loc.id}
                type="button"
                data-testid={`parkour-loc-${loc.id}`}
                onClick={() => setSelectedId(loc.id)}
                onDoubleClick={() => onPlayLocation(loc.id)}
                className={`group cursor-pointer text-left rounded-2xl overflow-hidden border transition-all flex flex-col min-h-[126px] ${
                  isSelected
                    ? 'border-[#38ff8c] ring-2 ring-[rgba(56,255,140,0.55)] scale-[1.02] bg-[rgba(36,20,70,0.92)]'
                    : 'border-[rgba(255,255,255,0.14)] hover:border-[rgba(196,181,253,0.6)] bg-[rgba(22,17,44,0.82)]'
                }`}
              >
                {/* Procedural biome sky preview swatch */}
                <div
                  className="relative shrink-0 h-16 sm:h-[74px] w-full flex items-center justify-center overflow-hidden"
                  style={{
                    background: `linear-gradient(180deg, ${loc.skyTop} 0%, ${loc.skyMid} 58%, ${loc.skyHorizon} 100%)`,
                  }}
                >
                  <span className="text-2xl sm:text-3xl drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] group-hover:scale-110 transition-transform">
                    {renderLandmarkGlyph(loc)}
                  </span>
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[rgba(0,0,0,0.58)] text-[10px] font-extrabold text-white">
                    #{loc.id}
                  </span>
                  {isCleared && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#16a34a] text-[10px] font-extrabold text-white">
                      ✓
                    </span>
                  )}
                  {/* Mini cliff/grass stripe hinting ground palette */}
                  <div
                    className="absolute bottom-0 inset-x-0 h-2"
                    style={{
                      background: `linear-gradient(90deg, ${loc.platformTop} 0%, ${loc.wallAccent} 50%, ${loc.platformTop} 100%)`,
                    }}
                  />
                </div>

                <div className="p-2 flex-1 flex flex-col justify-between gap-1">
                  <div className="text-[11px] sm:text-xs font-bold text-white leading-tight line-clamp-2">
                    {loc.name}
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <span
                      className="text-[9px] font-bold uppercase tracking-wide"
                      style={{ color: loc.crystalColor }}
                    >
                      {loc.id === 1 ? 'DEFAULT' : loc.badge}
                    </span>
                    <span className="text-[9px] text-[#facc15] tracking-tighter">
                      {'★'.repeat(loc.difficulty)}
                      <span className="text-[rgba(255,255,255,0.2)]">
                        {'★'.repeat(5 - loc.difficulty)}
                      </span>
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Location Quick Launch Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-[rgba(10,8,26,0.92)] border-t border-[rgba(255,255,255,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-display font-bold text-white truncate">
              #{selected.id} · {selected.name}
            </div>
            <div className="text-[11px] text-[#cbd5e1] truncate">
              {selected.tagline} · {selected.courseLengthMeters}m · Gravity {Math.round(selected.gravityScale * 100)}%
            </div>
          </div>

          <button
            type="button"
            data-testid="parkour-play-location-btn"
            onClick={() => onPlayLocation(selected.id)}
            className="cursor-pointer shrink-0 bg-gradient-to-r from-[#10b981] to-[#22d3ee] hover:from-[#34d399] hover:to-[#67e8f9] text-[#052e16] font-display text-sm sm:text-base font-extrabold tracking-wide px-6 py-2.5 rounded-2xl shadow-[0_0_24px_rgba(16,185,129,0.5)] transition-transform active:scale-95"
          >
            PLAY #{selected.id}
          </button>
        </div>
      </div>
    </div>
  );
};
