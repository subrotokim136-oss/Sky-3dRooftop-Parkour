import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  AudioIcon,
  GiftIcon,
  GlobeIcon,
  GoldCoinIcon,
  InfinityIcon,
  LockIcon,
  RunnerSprintIcon,
  SettingsGearIcon,
  ShirtIcon,
  TrophyIcon,
} from './Icons';
import endlessModePoster from '../assets/images/endless_mode_poster_1797308729302.jpg';
import parkourChallengePoster from '../assets/images/parkour_challenge_poster_1797308734686.jpg';
import raceChampionshipPoster from '../assets/images/race_championship_poster_1797308731679.jpg';
import worldTourPoster from '../assets/images/world_tour_poster_1797308727244.jpg';

interface TitleScreenProps {
  walletCoins: number;
  totalWorldTourStars: number;
  unlockedWorldTourCity: number;
  championshipRound: number;
  championshipCups: number;
  careerUnlockedWorld: number;
  careerClearedStages: number;
  parkourClearedCount?: number;
  bestEndlessScore: number;
  bestEndlessDistance: number;
  equippedSkinName: string;
  muted: boolean;
  dailyRewardAvailable: boolean;
  activeIndex: number;
  onChangeActiveIndex: (nextIndex: number) => void;
  onToggleAudio: () => void;
  onOpenSettings: () => void;
  onOpenWorldTour: () => void;
  onOpenChampionship: () => void;
  onOpenCareer100: () => void;
  onStartEndless: () => void;
  onOpenSkinShop: () => void;
  onOpenDailyReward: () => void;
  worldTourUnlocked: boolean;
  championshipUnlocked: boolean;
  worldTourUnlockCost: number;
  championshipUnlockCost: number;
  onUnlockWorldTour: () => { ok: boolean; neededCoins?: number };
  onUnlockChampionship: () => { ok: boolean; neededCoins?: number };
}

interface ModeCardConfig {
  id: 'world_tour' | 'championship' | 'parkour' | 'endless';
  badge: string;
  title: string;
  subtitle: string;
  progressText: string;
  ctaLabel: string;
  ctaTestId: string;
  posterSrc: string;
  posterAlt: string;
  fallbackGradient: string;
  glowShadow: string;
  borderAccent: string;
  badgeBg: string;
  ctaBg: string;
  ctaGlow: string;
  icon: React.ReactNode;
  locked?: boolean;
  unlockCost?: number;
  onPlay: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  walletCoins,
  totalWorldTourStars,
  unlockedWorldTourCity,
  championshipRound,
  championshipCups,
  careerUnlockedWorld,
  careerClearedStages,
  parkourClearedCount = 0,
  bestEndlessScore,
  bestEndlessDistance,
  equippedSkinName,
  muted,
  dailyRewardAvailable,
  activeIndex,
  onChangeActiveIndex,
  onToggleAudio,
  onOpenSettings,
  onOpenWorldTour,
  onOpenChampionship,
  onOpenCareer100,
  onStartEndless,
  onOpenSkinShop,
  onOpenDailyReward,
  worldTourUnlocked,
  championshipUnlocked,
  worldTourUnlockCost,
  championshipUnlockCost,
  onUnlockWorldTour,
  onUnlockChampionship,
}) => {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [unlockToast, setUnlockToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showUnlockToast = (kind: 'ok' | 'err', text: string) => {
    setUnlockToast({ kind, text });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setUnlockToast(null), 2600);
  };

  const handleLockedModeTap = (
    cardId: 'world_tour' | 'championship',
    label: string,
    unlockFn: () => { ok: boolean; neededCoins?: number },
    openFn: () => void,
  ) => {
    const res = unlockFn();
    if (res.ok) {
      showUnlockToast('ok', `${label} unlocked!`);
      openFn();
    } else {
      setShakingCardId(null);
      window.requestAnimationFrame(() => setShakingCardId(cardId));
      window.setTimeout(() => setShakingCardId(null), 420);
      showUnlockToast(
        'err',
        `Need ${(res.neededCoins ?? 0).toLocaleString()} more coins to unlock ${label}!`,
      );
    }
  };

  const pointerStartXRef = useRef<number | null>(null);
  const draggedDistanceRef = useRef(0);

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const cupTierName =
    championshipCups >= 3
      ? 'Champion Cup'
      : championshipCups === 2
        ? 'Gold Cup'
        : championshipCups === 1
          ? 'Silver Cup'
          : `Round ${championshipRound}/3`;

  const cards: ModeCardConfig[] = [
    {
      id: 'world_tour',
      badge: '50 CITIES • 4-PLAYER RACE',
      title: 'WORLD TOUR',
      subtitle: '4-player global parkour race with city trains',
      progressText: worldTourUnlocked
        ? `City ${unlockedWorldTourCity}/50 • ★ ${totalWorldTourStars}/150`
        : `Locked • ${worldTourUnlockCost.toLocaleString()} Coins`,
      ctaLabel: worldTourUnlocked ? 'PLAY WORLD TOUR' : `UNLOCK · ${worldTourUnlockCost.toLocaleString()}`,
      ctaTestId: 'mode-world-tour-btn',
      posterSrc: worldTourPoster,
      posterAlt: 'Sunset city skyline with global landmarks and elevated subway bullet train tracks',
      fallbackGradient: 'linear-gradient(160deg, #f97316 0%, #7c3aed 55%, #0f172a 100%)',
      glowShadow: '0 18px 44px rgba(16, 185, 129, 0.48), 0 0 0 2px rgba(52, 211, 153, 0.9)',
      borderAccent: worldTourUnlocked ? 'border-[#34d399]' : 'border-[#facc15]',
      badgeBg: 'bg-[#10b981] text-[#052e16]',
      ctaBg: worldTourUnlocked
        ? 'bg-gradient-to-b from-[#4ade80] to-[#16a34a] hover:from-[#86efac] hover:to-[#22c55e] text-[#052e16]'
        : 'bg-gradient-to-b from-[#fde047] to-[#f59e0b] hover:from-[#fef08a] hover:to-[#fbbf24] text-[#0f172a]',
      ctaGlow: worldTourUnlocked
        ? 'shadow-[0_4px_0_#052e16,0_0_24px_rgba(34,197,94,0.65)]'
        : 'shadow-[0_4px_0_#7c2d12,0_0_24px_rgba(250,204,21,0.55)]',
      icon: <GlobeIcon className="w-6 h-6 shrink-0" />,
      locked: !worldTourUnlocked,
      unlockCost: worldTourUnlockCost,
      onPlay: worldTourUnlocked
        ? onOpenWorldTour
        : () => handleLockedModeTap('world_tour', 'World Tour', onUnlockWorldTour, onOpenWorldTour),
    },
    {
      id: 'championship',
      badge: '4-PLAYER TOURNAMENT',
      title: 'RACE CHAMPIONSHIP',
      subtitle: '3-Round Points Cup (25/20/15/10)',
      progressText: championshipUnlocked
        ? `${cupTierName} • 🏆 ${championshipCups} ${championshipCups === 1 ? 'Trophy' : 'Trophies'}`
        : `Locked • ${championshipUnlockCost.toLocaleString()} Coins`,
      ctaLabel: championshipUnlocked ? 'ENTER RACE' : `UNLOCK · ${championshipUnlockCost.toLocaleString()}`,
      ctaTestId: 'mode-championship-btn',
      posterSrc: raceChampionshipPoster,
      posterAlt: 'Five cartoon parkour runners racing toward a checkered finish arch with fireworks and power-ups',
      fallbackGradient: 'linear-gradient(160deg, #f59e0b 0%, #ea580c 52%, #1e1b4b 100%)',
      glowShadow: '0 18px 44px rgba(245, 158, 11, 0.5), 0 0 0 2px rgba(251, 191, 36, 0.92)',
      borderAccent: 'border-[#fbbf24]',
      badgeBg: 'bg-[#facc15] text-[#422006]',
      ctaBg: championshipUnlocked
        ? 'bg-gradient-to-b from-[#fde047] to-[#f97316] hover:from-[#fef08a] hover:to-[#fb923c] text-[#0f172a]'
        : 'bg-gradient-to-b from-[#fde047] to-[#f59e0b] hover:from-[#fef08a] hover:to-[#fbbf24] text-[#0f172a]',
      ctaGlow: 'shadow-[0_4px_0_#7c2d12,0_0_24px_rgba(249,115,22,0.65)]',
      icon: <TrophyIcon className="w-6 h-6 shrink-0" />,
      locked: !championshipUnlocked,
      unlockCost: championshipUnlockCost,
      onPlay: championshipUnlocked
        ? onOpenChampionship
        : () => handleLockedModeTap('championship', 'Race Championship', onUnlockChampionship, onOpenChampionship),
    },
    {
      id: 'parkour',
      badge: 'FREE • 30 LOCATIONS',
      title: 'PARKOUR CHALLENGE',
      subtitle: 'First-person wall-run & slide parkour',
      progressText: `FREE • ${parkourClearedCount}/30 Locations`,
      ctaLabel: 'PLAY PARKOUR',
      ctaTestId: 'mode-career-btn',
      posterSrc: parkourChallengePoster,
      posterAlt: 'Sunlit winding rooftop parkour track with 90-degree corners, speed ramps, and wooden sky bridges',
      fallbackGradient: 'linear-gradient(160deg, #06b6d4 0%, #2563eb 55%, #0f172a 100%)',
      glowShadow: '0 18px 44px rgba(56, 189, 248, 0.5), 0 0 0 2px rgba(56, 189, 248, 0.92)',
      borderAccent: 'border-[#38bdf8]',
      badgeBg: 'bg-[#38bdf8] text-[#082f49]',
      ctaBg: 'bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:from-[#7dd3fc] hover:to-[#0ea5e9] text-white',
      ctaGlow: 'shadow-[0_4px_0_#082f49,0_0_24px_rgba(14,165,233,0.65)]',
      icon: <RunnerSprintIcon className="w-6 h-6 shrink-0" />,
      onPlay: onOpenCareer100,
    },
    {
      id: 'endless',
      badge: 'FREE • NON-STOP ACTION',
      title: 'ENDLESS MODE',
      subtitle: 'Looping worlds & high-score chase',
      progressText: `FREE • Best ${bestEndlessScore.toLocaleString()} pts • ${bestEndlessDistance}m`,
      ctaLabel: 'RUN ENDLESS',
      ctaTestId: 'mode-endless-btn',
      posterSrc: endlessModePoster,
      posterAlt: 'Glowing interdimensional portal blending sunlit rooftops, metro train tracks, shark ocean bridge, and jungle ruins',
      fallbackGradient: 'linear-gradient(160deg, #fb7185 0%, #e11d48 52%, #1e1b4b 100%)',
      glowShadow: '0 18px 44px rgba(244, 63, 94, 0.5), 0 0 0 2px rgba(251, 113, 133, 0.92)',
      borderAccent: 'border-[#fb7185]',
      badgeBg: 'bg-[#fb7185] text-[#4c0519]',
      ctaBg: 'bg-gradient-to-b from-[#fb7185] to-[#e11d48] hover:from-[#fda4af] hover:to-[#f43f5e] text-white',
      ctaGlow: 'shadow-[0_4px_0_#4c0519,0_0_24px_rgba(244,63,94,0.65)]',
      icon: <InfinityIcon className="w-6 h-6 shrink-0 text-[#fda4af]" />,
      onPlay: onStartEndless,
    },
  ];

  const goPrev = useCallback(() => {
    onChangeActiveIndex(Math.max(0, activeIndex - 1));
  }, [activeIndex, onChangeActiveIndex]);

  const goNext = useCallback(() => {
    onChangeActiveIndex(Math.min(cards.length - 1, activeIndex + 1));
  }, [activeIndex, cards.length, onChangeActiveIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goPrev, goNext]);

  // Responsive 9:16 card dimensions so active card sits dead-center and adjacent cards peek cleanly on mobile & desktop
  const isCompactMobile = viewport.w < 640;
  const chromeHeight = isCompactMobile ? 182 : 196;
  const availableH = Math.max(300, viewport.h - chromeHeight);
  const maxCardH = isCompactMobile ? Math.min(480, availableH) : Math.min(545, availableH);
  const rawCardW = Math.round(maxCardH * (9 / 16));
  const cardW = Math.min(rawCardW, Math.round(viewport.w * (isCompactMobile ? 0.68 : 0.28)));
  const cardH = Math.round(cardW * (16 / 9));
  const cardGap = isCompactMobile ? 12 : 20;
  const stride = cardW + cardGap;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    pointerStartXRef.current = e.clientX;
    draggedDistanceRef.current = 0;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    draggedDistanceRef.current = Math.abs(dx);
    setDragOffset(dx);
  };

  const finishDrag = () => {
    if (pointerStartXRef.current === null) return;
    const threshold = Math.max(44, cardW * 0.18);
    if (dragOffset <= -threshold && activeIndex < cards.length - 1) {
      onChangeActiveIndex(Math.min(cards.length - 1, activeIndex + 1));
    } else if (dragOffset >= threshold && activeIndex > 0) {
      onChangeActiveIndex(Math.max(0, activeIndex - 1));
    }
    pointerStartXRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  return (
    <div
      data-testid="lobby-screen"
      className="fixed inset-0 z-20 flex flex-col justify-between select-none overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(15, 23, 42, 0.34) 0%, rgba(10, 15, 30, 0.72) 100%)',
      }}
    >
      {/* 1. Clean & Minimal Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-4 pb-1 flex items-center justify-between gap-2 shrink-0">
        {/* Top-Left: Bold Stylized Game Logo */}
        <div className="flex items-center min-w-0 flex-1 pr-1">
          <h1 className="font-display font-bold tracking-wide leading-[1.05] text-[15px] min-[400px]:text-[17px] sm:text-[25px] drop-shadow-[0_3px_0_#0f172a]">
            <span className="text-[#facc15] block sm:inline">SKY ROOFTOP</span>{' '}
            <span className="text-[#2dd4bf] block sm:inline">PARKOUR</span>
          </h1>
        </div>

        {/* Top-Right: Golden Coin Wallet Pill + Compact Audio & Settings Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            data-testid="wallet-balance"
            aria-label={`Coin Wallet ${walletCoins}`}
            className="flex items-center gap-1.5 bg-[rgba(15,23,42,0.88)] border-2 border-[#facc15] rounded-full px-2.5 sm:px-3.5 h-10 sm:h-11 shadow-[0_3px_0_#0f172a]"
          >
            <GoldCoinIcon className="w-5 h-5 shrink-0" />
            <span className="font-num text-sm sm:text-base font-extrabold text-[#fde047] tabular-nums leading-none">
              {walletCoins.toLocaleString()}
            </span>
          </div>

          <button
            type="button"
            data-testid="lobby-audio-btn"
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={onToggleAudio}
            className="arcade-btn cursor-pointer min-w-[44px] min-h-[44px] rounded-2xl bg-[rgba(15,23,42,0.88)] hover:bg-[#1e293b] border-2 border-[#334155] flex items-center justify-center"
          >
            <AudioIcon muted={muted} waveColor="#f8fafc" className="w-5 h-5" />
          </button>

          <button
            type="button"
            data-testid="lobby-settings-btn"
            aria-label="Open Game Settings"
            onClick={onOpenSettings}
            className="arcade-btn cursor-pointer min-w-[44px] min-h-[44px] rounded-2xl bg-[rgba(15,23,42,0.88)] hover:bg-[#1e293b] border-2 border-[#334155] flex items-center justify-center"
          >
            <SettingsGearIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Inline Unlock Toast */}
      {unlockToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="lobby-unlock-toast"
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl border-2 border-[#0f172a] font-display text-xs sm:text-sm font-bold shadow-[0_4px_0_#0f172a] whitespace-nowrap ${
            unlockToast.kind === 'ok' ? 'bg-[#22c55e] text-white' : 'bg-[#ef4444] text-white'
          }`}
        >
          {unlockToast.text}
        </div>
      )}

      {/* 2. Centerpiece: Horizontal Swipeable 9:16 Mode Card Carousel */}
      <section
        aria-label="Game Modes Carousel"
        className="relative flex-1 flex flex-col items-center justify-center min-h-0 w-full overflow-hidden"
      >
        {/* Left & Right Arrow Indicators */}
        <button
          type="button"
          data-testid="carousel-prev-btn"
          aria-label="Previous game mode"
          disabled={activeIndex === 0}
          onClick={goPrev}
          className={`hidden sm:flex absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full border-2 border-white/30 bg-[rgba(15,23,42,0.82)] text-white items-center justify-center shadow-lg transition-all ${
            activeIndex === 0
              ? 'opacity-30 cursor-not-allowed'
              : 'cursor-pointer hover:bg-[#0f172a] hover:scale-105'
          }`}
        >
          <ArrowLeftIcon className="w-6 h-6" />
        </button>

        <button
          type="button"
          data-testid="carousel-next-btn"
          aria-label="Next game mode"
          disabled={activeIndex === cards.length - 1}
          onClick={goNext}
          className={`hidden sm:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full border-2 border-white/30 bg-[rgba(15,23,42,0.82)] text-white items-center justify-center shadow-lg transition-all ${
            activeIndex === cards.length - 1
              ? 'opacity-30 cursor-not-allowed'
              : 'cursor-pointer hover:bg-[#0f172a] hover:scale-105'
          }`}
        >
          <ArrowRightIcon className="w-6 h-6" />
        </button>

        {/* Swipeable Horizontal Track */}
        <div
          data-testid="mode-carousel-track"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="relative w-full overflow-visible touch-pan-y cursor-grab active:cursor-grabbing"
          style={{ height: `${cardH + 16}px` }}
        >
          <div
            className="flex items-center h-full will-change-transform"
            style={{
              gap: `${cardGap}px`,
              transform: `translate3d(calc(50% - ${cardW / 2}px - ${activeIndex * stride}px + ${dragOffset}px), 0, 0)`,
              transition: isDragging
                ? 'none'
                : 'transform 340ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {cards.map((card, idx) => {
              const isActive = idx === activeIndex;
              return (
                <article
                  key={card.id}
                  data-testid={`mode-card-${card.id}`}
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => {
                    if (!isActive && draggedDistanceRef.current < 12) {
                      onChangeActiveIndex(idx);
                    }
                  }}
                  style={{
                    width: `${cardW}px`,
                    height: `${cardH}px`,
                    background: card.fallbackGradient,
                    boxShadow: isActive
                      ? card.glowShadow
                      : '0 10px 26px rgba(0, 0, 0, 0.45)',
                  }}
                  className={`relative shrink-0 rounded-[26px] overflow-hidden border-[3px] transition-all duration-300 ${
                    isActive
                      ? `${card.borderAccent} scale-100 opacity-100 z-20`
                      : 'border-white/25 scale-[0.88] opacity-80 z-10 cursor-pointer hover:opacity-95'
                  }`}
                >
                  {/* Full-Bleed 9:16 Poster Art */}
                  <img
                    src={card.posterSrc}
                    alt={card.posterAlt}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />

                  {/* Top & Bottom Measured Contrast Scrims */}
                  <div
                    className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#050a18]/85 via-[#050a18]/40 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-[#050a18] via-[rgba(5,10,24,0.88)] to-transparent pointer-events-none"
                    aria-hidden="true"
                  />

                  {/* Card Content Overlay */}
                  <div className="relative z-10 h-full flex flex-col justify-between p-3.5 sm:p-4">
                    {/* Top Mode Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-display text-[10px] sm:text-[11px] font-bold tracking-wider border border-black/40 shadow-[0_2px_6px_rgba(0,0,0,0.45)] whitespace-nowrap ${card.badgeBg}`}
                      >
                        {card.badge}
                      </span>
                      {card.locked && (
                        <span
                          aria-label="Locked mode"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[rgba(5,10,24,0.92)] border border-[#facc15] text-[#fde047] text-[10px] font-extrabold font-num shadow-sm"
                        >
                          <LockIcon className="w-3 h-3" />
                          {(card.unlockCost ?? 0).toLocaleString()}
                        </span>
                      )}
                    </div>

                    {/* Bottom Title, Subtitle, Progress Pill & Primary Glowing CTA */}
                    <div className="flex flex-col gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          {card.icon}
                          <h2 className="font-display text-[20px] sm:text-[23px] font-bold text-white leading-tight tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.92)]">
                            {card.title}
                          </h2>
                        </div>
                        <p className="text-[12px] sm:text-[13px] font-bold text-[#f8fafc] leading-snug tracking-[0.015em] mt-1 line-clamp-2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                          {card.subtitle}
                        </p>
                      </div>

                      {/* Progress Pill */}
                      <div className="inline-flex items-center self-start bg-[rgba(5,10,24,0.9)] border border-white/30 rounded-full px-2.5 py-1 text-[11px] font-extrabold text-[#fef08a] font-num tabular-nums shadow-sm">
                        {card.progressText}
                      </div>

                      {/* Big Glowing CTA Button */}
                      <button
                        type="button"
                        data-testid={card.ctaTestId}
                        data-start={card.id === 'world_tour' ? 'true' : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isActive) {
                            onChangeActiveIndex(idx);
                            return;
                          }
                          card.onPlay();
                        }}
                        className={`w-full min-h-[46px] sm:min-h-[50px] rounded-2xl border-2 border-[#0f172a] font-display text-sm sm:text-base font-bold tracking-wide transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${card.ctaBg} ${card.ctaGlow} ${
                          shakingCardId === card.id ? 'animate-btn-shake' : ''
                        }`}
                      >
                        {card.locked && <GoldCoinIcon className="w-4 h-4 shrink-0" />}
                        <span>{card.ctaLabel}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* 3a. Carousel Indicator Dots + Compact Mobile Swipe Chevrons */}
        <div className="flex items-center justify-center gap-3 mt-2.5 sm:mt-3 shrink-0">
          <button
            type="button"
            aria-label="Previous mode"
            disabled={activeIndex === 0}
            onClick={goPrev}
            className={`sm:hidden w-8 h-8 rounded-full bg-[rgba(15,23,42,0.78)] border border-white/25 text-white flex items-center justify-center ${
              activeIndex === 0 ? 'opacity-30' : 'active:scale-95'
            }`}
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>

          <div
            role="tablist"
            aria-label="Select mode card"
            className="flex items-center gap-2"
          >
            {cards.map((card, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={card.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`View ${card.title}`}
                  data-testid={`carousel-dot-${idx}`}
                  onClick={() => onChangeActiveIndex(idx)}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    selected
                      ? 'w-7 bg-[#facc15] shadow-[0_0_10px_rgba(250,204,21,0.75)]'
                      : 'w-2.5 bg-white/40 hover:bg-white/70'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Next mode"
            disabled={activeIndex === cards.length - 1}
            onClick={goNext}
            className={`sm:hidden w-8 h-8 rounded-full bg-[rgba(15,23,42,0.78)] border border-white/25 text-white flex items-center justify-center ${
              activeIndex === cards.length - 1 ? 'opacity-30' : 'active:scale-95'
            }`}
          >
            <ArrowRightIcon className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3b. Floating Bottom Navigation Dock */}
      <footer className="w-full px-3.5 pb-3 sm:pb-4 pt-1 flex justify-center shrink-0">
        <nav
          aria-label="Lobby Quick Actions"
          className="flex items-center gap-2 sm:gap-3 bg-[rgba(15,23,42,0.9)] border-2 border-white/20 rounded-2xl p-1.5 shadow-[0_6px_20px_rgba(0,0,0,0.45)]"
        >
          <button
            type="button"
            data-testid="mode-skin-shop-btn"
            onClick={onOpenSkinShop}
            className="arcade-btn cursor-pointer min-h-[44px] px-4 sm:px-5 py-1.5 rounded-xl bg-[#f8fafc] hover:bg-white text-[#0f172a] border-2 border-[#0f172a] flex items-center gap-2 whitespace-nowrap"
          >
            <ShirtIcon className="w-5 h-5 shrink-0" />
            <div className="text-left leading-tight">
              <div className="font-display text-xs sm:text-sm font-bold">Skin Shop</div>
              <div className="text-[10px] font-bold text-[#64748b] max-w-[96px] truncate">
                {equippedSkinName}
              </div>
            </div>
          </button>

          <button
            type="button"
            data-testid="daily-reward-btn"
            onClick={onOpenDailyReward}
            className={`arcade-btn cursor-pointer min-h-[44px] px-4 sm:px-5 py-1.5 rounded-xl border-2 border-[#0f172a] flex items-center gap-2 whitespace-nowrap ${
              dailyRewardAvailable
                ? 'bg-gradient-to-b from-[#fde047] to-[#f59e0b] hover:from-[#fef08a] hover:to-[#fbbf24] text-[#0f172a]'
                : 'bg-[#1e293b] hover:bg-[#334155] text-white'
            }`}
          >
            <GiftIcon className="w-5 h-5 shrink-0" />
            <div className="text-left leading-tight">
              <div className="font-display text-xs sm:text-sm font-bold">
                Daily Reward
              </div>
              <div
                className={`text-[10px] font-extrabold ${
                  dailyRewardAvailable ? 'text-[#7c2d12]' : 'text-[#94a3b8]'
                }`}
              >
                {dailyRewardAvailable ? 'Free Spin Ready' : 'Claimed Today'}
              </div>
            </div>
          </button>
        </nav>
      </footer>
    </div>
  );
};
