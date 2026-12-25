import React, { useEffect } from 'react';
import type { GameMode } from '../game/types';
import { ArrowLeftIcon, ArrowRightIcon, GoldCoinIcon } from './Icons';

interface HowToPlayModalProps {
  mode: GameMode;
  stageLabel: string;
  onNext: () => void;
  onBack: () => void;
}

const MODE_TIP: Record<GameMode, string> = {
  world_tour: 'Watch for moving trains & tap ? Mystery Boxes to pass rivals.',
  championship: '3-Round Cup: 1st gets 25 pts, 2nd 20, 3rd 15, 4th 10. Highest total wins!',
  career_100: 'Stay ahead of the chaser, take 90° turns on time, and grab Jetpack or Magnet.',
  endless: 'No respawns! Dodge trains, barriers, and gaps to set a new distance record.',
};

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  mode,
  stageLabel,
  onNext,
  onBack,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onNext();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onNext, onBack]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
      data-testid="how-to-play-modal"
      className="fixed inset-0 z-40 bg-[rgba(10,16,32,0.78)] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-md max-h-[92vh] flex flex-col bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl overflow-hidden text-[#0f172a]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 bg-[#0f172a] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="how-to-play-title"
              className="font-display text-xl sm:text-2xl font-bold tracking-wide leading-tight"
            >
              HOW TO PLAY
            </h2>
            <p className="text-[11px] font-bold text-[#facc15] uppercase tracking-wider truncate">
              {stageLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to menu"
            className="cursor-pointer shrink-0 w-9 h-9 rounded-xl bg-[#334155] hover:bg-[#475569] text-white border-2 border-[#64748b] font-display text-base font-bold flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Manual Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 space-y-2.5 sm:space-y-3">
          {/* Move / Switch Lanes */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl px-3 py-2.5 flex items-center gap-3">
            <div className="shrink-0 flex items-center gap-1">
              <span className="w-8 h-8 rounded-lg bg-[#e2e8f0] border-2 border-[#0f172a] flex items-center justify-center">
                <ArrowLeftIcon className="w-4 h-4 text-[#0f172a]" />
              </span>
              <span className="w-8 h-8 rounded-lg bg-[#e2e8f0] border-2 border-[#0f172a] flex items-center justify-center">
                <ArrowRightIcon className="w-4 h-4 text-[#0f172a]" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-tight">
                Move Lanes &amp; Turn Corners
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-[#475569]">
                Tap ◀ / ▶, swipe Left/Right, or use <span className="font-bold text-[#0f172a]">A / D</span> &amp; Arrow keys
              </div>
            </div>
          </div>

          {/* Jump */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl px-3 py-2.5 flex items-center gap-3">
            <div className="shrink-0 w-[68px] h-9 rounded-lg bg-[#14b8a6] border-2 border-[#0f172a] flex items-center justify-center text-white font-display text-xs font-bold">
              JUMP
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-tight">
                Jump Over Barriers &amp; Gaps
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-[#475569]">
                Tap <span className="font-bold text-[#0f172a]">JUMP</span>, swipe Up, or press <span className="font-bold text-[#0f172a]">Space / W / ↑</span>
              </div>
            </div>
          </div>

          {/* Double Jump */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl px-3 py-2.5 flex items-center gap-3">
            <div className="shrink-0 w-[68px] h-9 rounded-lg bg-[#facc15] border-2 border-[#0f172a] flex items-center justify-center text-[#0f172a] font-display text-[11px] font-bold leading-none text-center">
              DBL<br />JUMP
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-tight">
                Double Jump Mid-Air
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-[#475569]">
                Tap <span className="font-bold text-[#0f172a]">DBL JUMP</span> or swipe Up / press <span className="font-bold text-[#0f172a]">Space</span> again mid-air
              </div>
            </div>
          </div>

          {/* Slide / Fast-Fall */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl px-3 py-2.5 flex items-center gap-3">
            <div className="shrink-0 w-[68px] h-9 rounded-lg bg-[#f97316] border-2 border-[#0f172a] flex items-center justify-center text-white font-display text-xs font-bold">
              SLIDE
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-tight">
                Slide Under Pipes &amp; Fast-Fall
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-[#475569]">
                Tap <span className="font-bold text-[#0f172a]">SLIDE</span>, swipe Down, or press <span className="font-bold text-[#0f172a]">S / ↓</span>
              </div>
            </div>
          </div>

          {/* Coins & Power-Ups */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl px-3 py-2.5 flex items-center gap-3">
            <div className="shrink-0 w-[68px] h-9 rounded-lg bg-[#fef9c3] border-2 border-[#0f172a] flex items-center justify-center gap-1">
              <GoldCoinIcon className="w-5 h-5" />
              <span className="font-display text-sm font-black text-[#0f172a]">?</span>
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-tight">
                Coins, Ramps &amp; Power-Ups
              </div>
              <div className="text-[11px] sm:text-xs font-semibold text-[#475569]">
                Hit glowing ramps for speed; tap <span className="font-bold text-[#0f172a]">USE ITEM</span> (or press <span className="font-bold text-[#0f172a]">F / Q / X</span>) for boosts
              </div>
            </div>
          </div>

          {/* Mode Objective Tip */}
          <div className="bg-[#e0f2fe] border-2 border-[#0284c7] rounded-2xl px-3.5 py-2 text-[11px] sm:text-xs font-bold text-[#0c4a6e] leading-snug">
            {MODE_TIP[mode]}
          </div>
        </div>

        {/* Sticky Bottom NEXT Button to Start Gameplay */}
        <div className="p-3.5 sm:p-4 bg-[#f1f5f9] border-t-2 border-[#cbd5e1] shrink-0">
          <button
            type="button"
            data-testid="how-to-play-next-btn"
            onClick={onNext}
            className="arcade-btn cursor-pointer w-full py-3 rounded-2xl bg-[#14b8a6] hover:bg-[#2dd4bf] text-white font-display text-xl font-bold tracking-wider border-[3px] border-[#0f172a]"
          >
            NEXT →
          </button>
        </div>
      </div>
    </div>
  );
};
