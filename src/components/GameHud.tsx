import React from 'react';
import type { CameraMode, HudSnapshot, PowerUpKind } from '../game/types';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  AudioIcon,
  CameraIcon,
  CheckeredFlagIcon,
  GlobeIcon,
  GoldCoinIcon,
  PauseIcon,
  PowerUpIcon,
} from './Icons';

interface GameHudProps {
  hud: HudSnapshot;
  progressFillRef: React.RefObject<HTMLDivElement | null>;
  cameraMode: CameraMode;
  muted: boolean;
  showOnScreenButtons?: boolean;
  onToggleCamera: () => void;
  onToggleAudio: () => void;
  onPause: () => void;
  onLeft: () => void;
  onRight: () => void;
  onSlide: () => void;
  onJump: () => void;
  onDoubleJump: () => void;
  onUseItem: () => void;
}

const ITEM_META: Record<PowerUpKind, { label: string; bg: string; text: string }> = {
  nitro: { label: 'NITRO', bg: 'bg-[#f97316] hover:bg-[#fb923c]', text: 'text-white' },
  magnet: { label: 'MAGNET', bg: 'bg-[#eab308] hover:bg-[#facc15]', text: 'text-[#0f172a]' },
  jetpack: { label: 'JETPACK', bg: 'bg-[#0ea5e9] hover:bg-[#38bdf8]', text: 'text-white' },
  shield: { label: 'SHIELD', bg: 'bg-[#38bdf8] hover:bg-[#7dd3fc]', text: 'text-[#0f172a]' },
  rocket: { label: 'ROCKET', bg: 'bg-[#ef4444] hover:bg-[#f87171]', text: 'text-white' },
  freeze: { label: 'FREEZE', bg: 'bg-[#06b6d4] hover:bg-[#22d3ee]', text: 'text-white' },
  slime: { label: 'SLIME', bg: 'bg-[#84cc16] hover:bg-[#a3e635]', text: 'text-[#0f172a]' },
};

function ordinal(rank: number): string {
  if (rank === 1) return '1st';
  if (rank === 2) return '2nd';
  if (rank === 3) return '3rd';
  return `${rank}th`;
}

function rankBadgeColor(rank: number): string {
  if (rank === 1) return 'bg-[#facc15] text-[#0f172a]';
  if (rank === 2) return 'bg-[#e2e8f0] text-[#0f172a]';
  if (rank === 3) return 'bg-[#fb923c] text-white';
  return 'bg-[#334155] text-white';
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  progressFillRef,
  cameraMode,
  muted,
  showOnScreenButtons = true,
  onToggleCamera,
  onToggleAudio,
  onPause,
  onLeft,
  onRight,
  onSlide,
  onJump,
  onDoubleJump,
  onUseItem,
}) => {
  const turnLeftActive = hud.activeTurnPrompt === 'left';
  const turnRightActive = hud.activeTurnPrompt === 'right';
  const heldMeta = hud.heldItem ? ITEM_META[hud.heldItem] : null;
  const controlsLocked = hud.phase === 'countdown' || hud.phase === 'intro';
  const isSoloChase = hud.mode === 'career_100';
  const showReelWindStreaks =
    hud.phase === 'playing' &&
    !hud.respawning &&
    (hud.speed >= 23.5 || hud.boostActive || hud.jetpackRemaining > 0);
  const showProximityDanger =
    hud.chaseActive &&
    hud.phase === 'playing' &&
    hud.chaserDanger > 0.04;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-[max(0.625rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] sm:pt-[max(1rem,env(safe-area-inset-top))] sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))]">
      {/* Quick Collision Hit-Flash Overlay (zero 60Hz re-renders; keyed on discrete hitFlashSeq) */}
      {hud.hitFlashSeq > 0 && hud.phase === 'playing' && (
        <div
          key={`hit-${hud.hitFlashSeq}`}
          data-testid="hit-flash-overlay"
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-20 animate-hit-flash bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.55)_0%,rgba(239,68,68,0.72)_100%)]"
        />
      )}
      {/* Bottom-edge Red Proximity Danger Vignette when Guard is within 3m! */}
      {showProximityDanger && (
        <div
          data-testid="chaser-danger-pulse"
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 h-44 sm:h-52 pointer-events-none z-0 transition-opacity duration-150"
          style={{
            opacity: Math.min(0.95, 0.35 + hud.chaserDanger * 0.65),
            background:
              'linear-gradient(to top, rgba(220, 38, 38, 0.72) 0%, rgba(220, 38, 38, 0.28) 46%, rgba(220, 38, 38, 0) 100%)',
          }}
        />
      )}
      {/* Subtle High-Speed Edge Wind Streaks across all modes */}
      {showReelWindStreaks && (
        <svg
          data-testid="reel-wind-streaks"
          viewBox="0 0 390 844"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="fixed inset-0 w-full h-full pointer-events-none z-0 opacity-65"
        >
          <g stroke="rgba(255,255,255,0.42)" strokeLinecap="round">
            <line x1="2" y1="90" x2="26" y2="210" strokeWidth="2.2" />
            <line x1="12" y1="245" x2="34" y2="380" strokeWidth="1.6" />
            <line x1="4" y1="415" x2="28" y2="545" strokeWidth="2.4" />
            <line x1="16" y1="585" x2="38" y2="695" strokeWidth="1.5" />
            <line x1="388" y1="105" x2="364" y2="228" strokeWidth="2.2" />
            <line x1="378" y1="265" x2="356" y2="395" strokeWidth="1.6" />
            <line x1="386" y1="435" x2="362" y2="565" strokeWidth="2.4" />
            <line x1="374" y1="600" x2="352" y2="710" strokeWidth="1.5" />
          </g>
        </svg>
      )}
      {/* Top Bar */}
      <div className="relative z-10 flex items-start justify-between gap-1.5 sm:gap-3 w-full">
        {/* Top-left: Mode/City Title + Progress Bar + Rank/Distance + Coins */}
        <div
          className={`flex flex-col gap-1.5 min-w-0 flex-1 ${
            isSoloChase ? 'max-w-[238px] sm:max-w-[310px]' : 'max-w-[220px] sm:max-w-[336px]'
          }`}
        >
          {isSoloChase ? (
            <div className="flex flex-col items-start">
              <div className="w-full bg-[rgba(22,33,52,0.84)] border border-[rgba(203,213,225,0.42)] rounded-xl px-2 sm:px-3 py-1.5 sm:py-2 shadow-[0_4px_12px_rgba(15,23,42,0.45)]">
                <div className="text-[8.5px] sm:text-xs font-extrabold tracking-tight sm:tracking-wide text-white leading-tight whitespace-nowrap truncate">
                  WORLD {hud.worldId} — {hud.worldName.toUpperCase()} CHASE
                </div>

                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="relative flex-1 h-2.5 sm:h-3 bg-[rgba(15,23,42,0.75)] border border-[rgba(203,213,225,0.35)] rounded-full overflow-hidden">
                    <div
                      ref={progressFillRef}
                      className="h-full bg-gradient-to-r from-[#f59e0b] via-[#facc15] to-[#fef08a] origin-left will-change-transform rounded-full"
                      style={{ transform: `scaleX(${Math.max(0.04, hud.progress)})` }}
                    />
                  </div>
                </div>
              </div>

              <div className="-mt-0.5 flex items-center gap-2 pl-0.5">
                <div
                  className="bg-[rgba(22,33,52,0.86)] border border-[rgba(203,213,225,0.38)] border-t-0 rounded-b-xl px-2.5 py-1 flex items-center gap-1.5 shadow-[0_3px_8px_rgba(15,23,42,0.4)]"
                  aria-label={`Coins ${hud.coins}`}
                >
                  <GoldCoinIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span
                    data-testid="coin-counter"
                    className="font-num text-sm sm:text-base font-extrabold text-white leading-none"
                  >
                    ×{hud.coins}
                  </span>
                </div>

                <span
                  data-testid="mode-badge"
                  className="bg-[#dc2626] border border-[#991b1b] text-white font-display text-[10px] sm:text-xs font-black tracking-wider px-2 py-0.5 rounded-sm -skew-x-12 shadow-[0_2px_6px_rgba(15,23,42,0.45)] whitespace-nowrap"
                >
                  <span className="inline-block skew-x-12">CHASED!</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="bg-[rgba(12,10,28,0.74)] border border-[rgba(255,255,255,0.2)] rounded-2xl px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-[0_6px_22px_rgba(0,0,0,0.45)]">
              <div className="text-[9px] sm:text-[11px] font-extrabold tracking-wide text-[#e9d5ff] leading-tight whitespace-nowrap truncate">
                {hud.mode === 'world_tour'
                  ? `${hud.cityFlag} CITY #${hud.cityId} — ${hud.cityName.toUpperCase()}`
                  : hud.mode === 'endless'
                    ? `ENDLESS · ${hud.cityFlag} ${hud.cityName.toUpperCase()}`
                    : `CHAMPIONSHIP R${hud.championshipRound}/3 — ${hud.worldName.toUpperCase()}`}
              </div>

              <div className="mt-1 sm:mt-1.5 flex items-center gap-1.5 sm:gap-2">
                <div className="relative flex-1 h-2 sm:h-2.5 bg-[rgba(255,255,255,0.14)] border border-[rgba(255,255,255,0.12)] rounded-full overflow-hidden">
                  <div
                    ref={progressFillRef}
                    className={`h-full origin-left will-change-transform rounded-full ${
                      hud.mode === 'endless'
                        ? 'bg-gradient-to-r from-[#f59e0b] to-[#fde047]'
                        : 'bg-gradient-to-r from-[#38ff8c] to-[#22d3ee]'
                    }`}
                    style={{ transform: `scaleX(${Math.max(0.02, hud.progress)})` }}
                  />
                </div>
                {hud.mode === 'endless' ? (
                  <GlobeIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#fde047]" />
                ) : (
                  <CheckeredFlagIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                )}
              </div>

              <div className="mt-1 sm:mt-1.5 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  {hud.mode === 'endless' ? (
                    <span
                      data-testid="endless-distance-badge"
                      className="font-num text-[11px] sm:text-xs font-extrabold px-1.5 py-0.5 rounded-md border border-[#0f172a] leading-none whitespace-nowrap bg-[#f97316] text-white"
                    >
                      {hud.endlessDistance}m
                    </span>
                  ) : hud.totalRunners > 1 ? (
                    <span
                      data-testid="rank-badge"
                      aria-label={`Rank ${ordinal(hud.rank)} of ${hud.totalRunners}`}
                      className={`font-display text-[11px] sm:text-xs font-bold px-1.5 py-0.5 rounded-md border border-[#0f172a] leading-none whitespace-nowrap ${rankBadgeColor(hud.rank)}`}
                    >
                      {ordinal(hud.rank)} / {hud.totalRunners}
                    </span>
                  ) : (
                    <span
                      data-testid="mode-badge"
                      className="font-display text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 rounded-md border border-[#0f172a] leading-none whitespace-nowrap text-white bg-[#14b8a6]"
                    >
                      TOUR
                    </span>
                  )}

                  <div className="flex items-center gap-1" aria-label={`Coins ${hud.coins}`}>
                    <GoldCoinIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span
                      data-testid="coin-counter"
                      className="font-num text-xs sm:text-base font-bold text-white leading-none"
                    >
                      {hud.coins}
                    </span>
                  </div>
                </div>

                <span
                  data-testid={hud.mode === 'endless' ? 'endless-location-timer' : undefined}
                  className="font-num text-[10px] sm:text-[11px] font-bold text-[#94a3b8]"
                >
                  {hud.mode === 'endless'
                    ? `NEXT ${Math.max(1, Math.ceil(hud.endlessNextLocationIn))}s`
                    : `${Math.round(hud.progress * 100)}%`}
                </span>
              </div>
            </div>
          )}

          {/* Active Power-Up Status Bar */}
          {hud.mode === 'career_100'
            ? (hud.jetpackRemaining > 0 || hud.magnetRemaining > 0) && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {hud.jetpackRemaining > 0 && (
                    <div
                      data-testid="active-jetpack-pill"
                      className="bg-[rgba(15,23,42,0.88)] border-2 border-[#38bdf8] rounded-lg px-2 py-1 flex items-center gap-1.5"
                    >
                      <PowerUpIcon kind="jetpack" className="w-4 h-4 shrink-0" />
                      <span className="text-[10px] font-extrabold text-white tracking-wide">
                        SKY FLY
                      </span>
                      <span className="font-num text-[10px] font-bold text-[#38bdf8]">
                        {hud.jetpackRemaining.toFixed(1)}s
                      </span>
                    </div>
                  )}
                  {hud.magnetRemaining > 0 && (
                    <div
                      data-testid="active-magnet-pill"
                      className="bg-[rgba(15,23,42,0.88)] border-2 border-[#facc15] rounded-lg px-2 py-1 flex items-center gap-1.5"
                    >
                      <PowerUpIcon kind="magnet" className="w-4 h-4 shrink-0" />
                      <span className="text-[10px] font-extrabold text-white tracking-wide">
                        MAGNET
                      </span>
                      <span className="font-num text-[10px] font-bold text-[#fde047]">
                        {hud.magnetRemaining.toFixed(1)}s
                      </span>
                    </div>
                  )}
                </div>
              )
            : (hud.activeEffect || hud.shieldActive) && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {hud.activeEffect && (
                    <div className="bg-[rgba(15,23,42,0.88)] border-2 border-[#facc15] rounded-lg px-2 py-1 flex items-center gap-1.5">
                      <PowerUpIcon kind={hud.activeEffect.kind} className="w-4 h-4 shrink-0" />
                      <span className="text-[10px] font-extrabold text-white tracking-wide">
                        {ITEM_META[hud.activeEffect.kind].label}
                      </span>
                      <span className="font-num text-[10px] font-bold text-[#fde047]">
                        {hud.activeEffect.remaining.toFixed(1)}s
                      </span>
                    </div>
                  )}
                  {hud.shieldActive && (
                    <div className="bg-[rgba(14,165,233,0.9)] border-2 border-[#0f172a] rounded-lg px-2 py-1 flex items-center gap-1">
                      <PowerUpIcon kind="shield" className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[10px] font-extrabold text-white">SHIELD ON</span>
                    </div>
                  )}
                </div>
              )}
        </div>

        {/* Top-right Compact Buttons: Cam, Audio, Pause */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="camera-toggle-btn"
            aria-label={`Camera angle: ${cameraMode}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            className={
              isSoloChase
                ? `cursor-pointer border rounded-lg px-1.5 sm:px-2.5 py-1.5 flex items-center justify-center gap-1 min-h-[32px] shadow-[0_2px_6px_rgba(15,23,42,0.4)] transition-colors ${
                    cameraMode === 'pov'
                      ? 'bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-[#0f172a]'
                      : 'bg-[rgba(22,33,52,0.82)] hover:bg-[rgba(30,41,59,0.94)] text-white border-[rgba(203,213,225,0.42)]'
                  }`
                : `cursor-pointer border rounded-xl px-2 sm:px-2.5 py-1.5 flex flex-col items-center justify-center min-w-[44px] sm:min-w-[58px] min-h-[40px] shadow-[0_4px_14px_rgba(0,0,0,0.4)] transition-colors ${
                    cameraMode === 'pov'
                      ? 'bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-[#fef08a]'
                      : 'bg-[rgba(15,18,38,0.78)] hover:bg-[rgba(30,36,68,0.92)] text-white border-[rgba(255,255,255,0.28)]'
                  }`
            }
          >
            <CameraIcon className={isSoloChase ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4'} />
            <span
              className={
                isSoloChase
                  ? 'text-[9.5px] sm:text-xs font-bold leading-none whitespace-nowrap'
                  : 'text-[9px] sm:text-[10px] font-extrabold leading-none mt-0.5 whitespace-nowrap'
              }
            >
              {cameraMode === 'pov' ? '1P FPV' : cameraMode === 'close' ? 'Cam 1' : 'Cam 2'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAudio();
            }}
            className={
              isSoloChase
                ? `cursor-pointer border rounded-lg px-1.5 sm:px-2.5 py-1.5 flex items-center justify-center gap-1 min-h-[32px] shadow-[0_2px_6px_rgba(15,23,42,0.4)] transition-colors ${
                    muted
                      ? 'bg-[rgba(51,65,85,0.84)] text-[#cbd5e1] border-[rgba(148,163,184,0.35)]'
                      : 'bg-[rgba(22,33,52,0.82)] hover:bg-[rgba(30,41,59,0.94)] text-white border-[rgba(203,213,225,0.42)]'
                  }`
                : `cursor-pointer border rounded-xl px-2 sm:px-2.5 py-1.5 flex flex-col items-center justify-center min-w-[44px] sm:min-w-[58px] min-h-[40px] shadow-[0_4px_14px_rgba(0,0,0,0.4)] transition-colors ${
                    muted
                      ? 'bg-[rgba(30,36,64,0.72)] text-[#94a3b8] border-[rgba(255,255,255,0.18)]'
                      : 'bg-[rgba(15,18,38,0.78)] hover:bg-[rgba(30,36,68,0.92)] text-white border-[rgba(255,255,255,0.28)]'
                  }`
            }
          >
            <AudioIcon muted={muted} waveColor={muted ? undefined : '#f8fafc'} className={isSoloChase ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4'} />
            <span
              className={
                isSoloChase
                  ? 'text-[9.5px] sm:text-xs font-bold leading-none whitespace-nowrap'
                  : 'text-[9px] sm:text-[10px] font-extrabold leading-none mt-0.5 whitespace-nowrap'
              }
            >
              {muted ? 'Muted' : 'Audio'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause and settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className={
              isSoloChase
                ? 'cursor-pointer bg-[rgba(22,33,52,0.82)] hover:bg-[rgba(30,41,59,0.94)] text-white border border-[rgba(203,213,225,0.42)] rounded-lg px-1.5 sm:px-2.5 py-1.5 flex items-center justify-center gap-1 min-h-[32px] shadow-[0_2px_6px_rgba(15,23,42,0.4)] transition-colors'
                : 'cursor-pointer bg-[rgba(234,88,12,0.82)] hover:bg-[rgba(249,115,22,0.94)] text-white border border-[#fdba74] rounded-xl px-2 sm:px-2.5 py-1.5 flex flex-col items-center justify-center min-w-[44px] sm:min-w-[58px] min-h-[40px] shadow-[0_4px_16px_rgba(234,88,12,0.38)] transition-colors'
            }
          >
            <PauseIcon className={isSoloChase ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0' : 'w-4 h-4'} />
            <span
              className={
                isSoloChase
                  ? 'text-[9.5px] sm:text-xs font-bold leading-none whitespace-nowrap'
                  : 'text-[9px] sm:text-[10px] font-extrabold leading-none mt-0.5 whitespace-nowrap'
              }
            >
              Pause
            </span>
          </button>
        </div>
      </div>

      {/* Center Callouts & 3-2-1-GO Athletic Start Countdown */}
      <div className="flex flex-col items-center justify-center gap-2 my-auto pointer-events-none">
        {hud.countdownStep !== null && (
          <div
            key={String(hud.countdownStep)}
            data-testid="countdown-overlay"
            aria-live="assertive"
            className="relative -mt-28 sm:-mt-24 flex flex-col items-center justify-center select-none"
          >
            {hud.countdownStep === 'GO' ? (
              <div className="relative flex items-center justify-center">
                {/* Radiating Speed Lines Burst behind GO! */}
                <svg
                  viewBox="0 0 360 220"
                  className="animate-speed-lines absolute w-[320px] h-[196px] sm:w-[440px] sm:h-[260px]"
                  aria-hidden="true"
                >
                  <g strokeLinecap="round">
                    <line x1="180" y1="110" x2="20" y2="28" stroke="#38bdf8" strokeWidth="6" />
                    <line x1="180" y1="110" x2="340" y2="28" stroke="#fde047" strokeWidth="6" />
                    <line x1="180" y1="110" x2="12" y2="110" stroke="#fde047" strokeWidth="7" />
                    <line x1="180" y1="110" x2="348" y2="110" stroke="#38bdf8" strokeWidth="7" />
                    <line x1="180" y1="110" x2="26" y2="192" stroke="#22d3ee" strokeWidth="6" />
                    <line x1="180" y1="110" x2="334" y2="192" stroke="#facc15" strokeWidth="6" />
                    <line x1="180" y1="110" x2="105" y2="12" stroke="#ffffff" strokeWidth="5" />
                    <line x1="180" y1="110" x2="255" y2="12" stroke="#ffffff" strokeWidth="5" />
                    <line x1="180" y1="110" x2="105" y2="208" stroke="#38bdf8" strokeWidth="5" />
                    <line x1="180" y1="110" x2="255" y2="208" stroke="#fde047" strokeWidth="5" />
                  </g>
                </svg>

                <svg
                  viewBox="0 0 320 150"
                  className="animate-go-burst w-[240px] h-[112px] sm:w-[340px] sm:h-[160px] drop-shadow-[0_12px_20px_rgba(15,23,42,0.55)]"
                  role="img"
                  aria-label="GO!"
                >
                  <defs>
                    <linearGradient id="goGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="50%" stopColor="#facc15" />
                      <stop offset="100%" stopColor="#22d3ee" />
                    </linearGradient>
                  </defs>
                  {/* 3D Extrusion Layer */}
                  <text
                    x="160"
                    y="112"
                    textAnchor="middle"
                    className="font-display font-black"
                    fontSize="112"
                    fill="#0f172a"
                    stroke="#0f172a"
                    strokeWidth="22"
                    strokeLinejoin="round"
                  >
                    GO!
                  </text>
                  <text
                    x="160"
                    y="102"
                    textAnchor="middle"
                    className="font-display font-black"
                    fontSize="112"
                    fill="url(#goGrad)"
                    stroke="#ffffff"
                    strokeWidth="5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    GO!
                  </text>
                </svg>
              </div>
            ) : (
              <div className="animate-countdown-pop flex flex-col items-center">
                <svg
                  viewBox="0 0 180 155"
                  className="w-[148px] h-[126px] sm:w-[196px] sm:h-[166px] drop-shadow-[0_12px_18px_rgba(15,23,42,0.52)]"
                  role="img"
                  aria-label={`Countdown ${hud.countdownStep}`}
                >
                  <defs>
                    <linearGradient id="cd3" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fb923c" />
                      <stop offset="100%" stopColor="#ef4444" />
                    </linearGradient>
                    <linearGradient id="cd2" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="100%" stopColor="#eab308" />
                    </linearGradient>
                    <linearGradient id="cd1" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#86efac" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                  </defs>
                  {/* Deep 3D Extruded Backing */}
                  <text
                    x="90"
                    y="124"
                    textAnchor="middle"
                    className="font-display font-black"
                    fontSize="126"
                    fill="#0f172a"
                    stroke="#0f172a"
                    strokeWidth="22"
                    strokeLinejoin="round"
                  >
                    {hud.countdownStep}
                  </text>
                  {/* Main Vibrant Face */}
                  <text
                    x="90"
                    y="114"
                    textAnchor="middle"
                    className="font-display font-black"
                    fontSize="126"
                    fill={
                      hud.countdownStep === 3
                        ? 'url(#cd3)'
                        : hud.countdownStep === 2
                          ? 'url(#cd2)'
                          : 'url(#cd1)'
                    }
                    stroke="#ffffff"
                    strokeWidth="5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    {hud.countdownStep}
                  </text>
                </svg>
                <div className="-mt-3 bg-[rgba(15,23,42,0.88)] border-2 border-[#0f172a] rounded-xl px-4 py-1 shadow-[0_3px_0_#0f172a]">
                  <span className="font-display text-xs sm:text-sm font-bold tracking-widest text-white uppercase">
                    {hud.countdownStep === 3
                      ? 'ON YOUR MARKS'
                      : hud.countdownStep === 2
                        ? 'GET SET'
                        : 'READY...'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {hud.phase === 'intro' && (
          <div
            data-testid="snatch-intro-banner"
            className="bg-[rgba(15,23,42,0.9)] border-2 border-[#facc15] rounded-2xl px-5 py-2 shadow-[0_4px_0_#0f172a]"
          >
            <span className="font-display text-sm sm:text-lg font-black tracking-wider text-[#fde047]">
              {hud.relicHeldBy === 'player'
                ? `SNATCHED ${hud.snatchItem.toUpperCase()}! RUN!`
                : `SNATCH THE ${hud.snatchItem.toUpperCase()}!`}
            </span>
          </div>
        )}

        {hud.respawning && (
          <div
            data-testid="respawning-banner"
            className="bg-[rgba(15,23,42,0.88)] border-2 border-[#facc15] rounded-xl px-5 py-2 shadow-[0_4px_0_#0f172a]"
          >
            <span className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#fde047]">
              RESPAWNING...
            </span>
          </div>
        )}

        {!hud.respawning && hud.phase !== 'intro' && hud.statusCallout && (
          <div
            className={`border-2 rounded-xl px-4 py-1.5 shadow-[0_3px_0_#0f172a] ${
              hud.stumbling
                ? 'bg-[rgba(220,38,38,0.94)] border-[#fde047]'
                : 'bg-[rgba(15,23,42,0.88)] border-[#38bdf8]'
            }`}
          >
            <span className="font-display text-sm sm:text-base font-bold tracking-wider text-white">
              {hud.statusCallout}
            </span>
          </div>
        )}

        {!hud.respawning && hud.activeTurnPrompt && (
          <div
            data-testid="turn-prompt"
            className="bg-[rgba(249,115,22,0.92)] border-2 border-[#0f172a] rounded-xl px-4 py-1.5 shadow-[0_3px_0_#0f172a]"
          >
            <span className="font-display text-sm sm:text-base font-bold tracking-wider text-white">
              {hud.activeTurnPrompt === 'left' ? '← TURN LEFT!' : 'TURN RIGHT! →'}
            </span>
          </div>
        )}

        {showProximityDanger && !hud.stumbling && (
          <div
            data-testid="guard-close-warning"
            className="bg-[rgba(220,38,38,0.92)] border-2 border-[#0f172a] rounded-xl px-3.5 py-1 shadow-[0_3px_0_#0f172a]"
          >
            <span className="font-display text-xs sm:text-sm font-black tracking-wider text-white">
              {hud.chaserName.toUpperCase()} BEHIND YOU · {hud.chaserGapMeters.toFixed(1)}m
            </span>
          </div>
        )}
      </div>

      {/* Bottom Controls: Hidden by default for clean mobile view (toggle in Settings/Pause) */}
      {showOnScreenButtons ? (
      <div
        data-testid="onscreen-controls-bar"
        className={`flex items-end justify-between gap-2 w-full pb-1 sm:pb-2 transition-opacity duration-200 ${
          controlsLocked ? 'opacity-55 pointer-events-none' : ''
        }`}
      >
        {/* Bottom-left: Left & Right Lane/Turn Controls */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Move or turn left"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.blur();
              onLeft();
            }}
            className={
              isSoloChase
                ? `game-control-btn cursor-pointer w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-xl border-2 flex items-center justify-center shadow-[0_4px_10px_rgba(15,23,42,0.5)] transition-transform active:scale-95 ${
                    turnLeftActive
                      ? 'bg-[#facc15] text-[#0f172a] border-white ring-2 ring-white'
                      : 'bg-[rgba(29,43,64,0.84)] hover:bg-[rgba(39,56,82,0.94)] text-white border-[rgba(203,213,225,0.52)]'
                  }`
                : `game-control-btn cursor-pointer w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-2xl border-2 flex items-center justify-center shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition-transform active:scale-95 ${
                    turnLeftActive
                      ? 'bg-[#facc15] text-[#0f172a] border-[#fef08a] ring-2 ring-white'
                      : 'bg-[rgba(12,10,30,0.68)] hover:bg-[rgba(28,24,58,0.88)] text-white border-[rgba(255,255,255,0.28)]'
                  }`
            }
          >
            <ArrowLeftIcon className="w-7 h-7 sm:w-8 sm:h-8" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Move or turn right"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.blur();
              onRight();
            }}
            className={
              isSoloChase
                ? `game-control-btn cursor-pointer w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-xl border-2 flex items-center justify-center shadow-[0_4px_10px_rgba(15,23,42,0.5)] transition-transform active:scale-95 ${
                    turnRightActive
                      ? 'bg-[#facc15] text-[#0f172a] border-white ring-2 ring-white'
                      : 'bg-[rgba(29,43,64,0.84)] hover:bg-[rgba(39,56,82,0.94)] text-white border-[rgba(203,213,225,0.52)]'
                  }`
                : `game-control-btn cursor-pointer w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-2xl border-2 flex items-center justify-center shadow-[0_6px_22px_rgba(0,0,0,0.45)] transition-transform active:scale-95 ${
                    turnRightActive
                      ? 'bg-[#facc15] text-[#0f172a] border-[#fef08a] ring-2 ring-white'
                      : 'bg-[rgba(12,10,30,0.68)] hover:bg-[rgba(28,24,58,0.88)] text-white border-[rgba(255,255,255,0.28)]'
                  }`
            }
          >
            <ArrowRightIcon className="w-7 h-7 sm:w-8 sm:h-8" />
          </button>
        </div>

        {/* Bottom-right: Reference L-shaped SLIDE over JUMP + DBL JUMP for Solo Chase, or standard row for Race modes */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {isSoloChase ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Slide"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.blur();
                  onSlide();
                }}
                className="game-control-btn cursor-pointer bg-gradient-to-b from-[#fb923c] to-[#ea580c] hover:from-[#fdba74] hover:to-[#f97316] text-white border-2 border-[#fed7aa] rounded-xl w-[72px] h-[56px] sm:w-[88px] sm:h-[64px] shadow-[0_4px_12px_rgba(15,23,42,0.55)] flex items-center justify-center transition-transform active:scale-95"
              >
                <span className="font-display text-xs sm:text-sm font-black tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] whitespace-nowrap">
                  SLIDE
                </span>
              </button>

              <div className="flex items-end gap-2 sm:gap-2.5">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Jump"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onJump();
                  }}
                  className="game-control-btn cursor-pointer bg-gradient-to-b from-[#38bdf8] to-[#0284c7] hover:from-[#7dd3fc] hover:to-[#0ea5e9] text-white border-2 border-[#bae6fd] rounded-xl w-[72px] h-[64px] sm:w-[88px] sm:h-[74px] shadow-[0_4px_12px_rgba(15,23,42,0.55)] flex items-center justify-center transition-transform active:scale-95"
                >
                  <span className="font-display text-xs sm:text-sm font-black tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] whitespace-nowrap">
                    JUMP
                  </span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Double Jump"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onDoubleJump();
                  }}
                  className="game-control-btn cursor-pointer bg-gradient-to-b from-[#facc15] to-[#d97706] hover:from-[#fde047] hover:to-[#f59e0b] text-white border-2 border-[#fef08a] rounded-xl w-[72px] h-[64px] sm:w-[88px] sm:h-[74px] shadow-[0_4px_12px_rgba(15,23,42,0.55)] flex flex-col items-center justify-center leading-tight transition-transform active:scale-95"
                >
                  <span className="font-display text-xs sm:text-sm font-black tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]">
                    DBL
                  </span>
                  <span className="font-display text-xs sm:text-sm font-black tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]">
                    JUMP
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              {hud.mode !== 'endless' && (
                <button
                  type="button"
                  tabIndex={-1}
                  disabled={!hud.heldItem}
                  aria-label={hud.heldItem ? `Use item: ${ITEM_META[hud.heldItem].label}` : 'Item slot empty'}
                  data-testid="use-item-btn"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    if (hud.heldItem) onUseItem();
                  }}
                  className={`game-control-btn rounded-2xl border-2 px-3 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2 transition-colors shadow-[0_6px_20px_rgba(0,0,0,0.45)] ${
                    hud.heldItem && heldMeta
                      ? `cursor-pointer ${heldMeta.bg} ${heldMeta.text} border-white ring-2 ring-white`
                      : 'bg-[rgba(12,10,30,0.68)] border-[rgba(255,255,255,0.22)] text-[#cbd5e1] cursor-default'
                  }`}
                >
                  {hud.heldItem && heldMeta ? (
                    <>
                      <PowerUpIcon kind={hud.heldItem} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                      <div className="flex flex-col items-start leading-none">
                        <span className="font-display text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap">
                          USE ITEM
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-extrabold opacity-90 whitespace-nowrap">
                          {heldMeta.label}
                        </span>
                      </div>
                    </>
                  ) : (
                    <span className="font-display text-[11px] sm:text-xs font-bold tracking-wide whitespace-nowrap">
                      ? USE ITEM
                    </span>
                  )}
                </button>
              )}

              <div className="flex items-end gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Slide"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onSlide();
                  }}
                  className="game-control-btn cursor-pointer bg-[rgba(234,88,12,0.88)] hover:bg-[rgba(249,115,22,0.96)] active:scale-95 text-white border-2 border-[#fdba74] rounded-2xl px-2.5 sm:px-4 h-14 sm:h-[72px] min-w-[58px] sm:min-w-[82px] shadow-[0_6px_22px_rgba(234,88,12,0.45)] flex flex-col items-center justify-center transition-transform"
                >
                  <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    SLIDE
                  </span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Jump"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onJump();
                  }}
                  className="game-control-btn cursor-pointer bg-[rgba(16,185,129,0.88)] hover:bg-[rgba(52,211,153,0.96)] active:scale-95 text-white border-2 border-[#6ee7b7] rounded-2xl px-2.5 sm:px-4 h-14 sm:h-[72px] min-w-[58px] sm:min-w-[82px] shadow-[0_6px_24px_rgba(16,185,129,0.48)] flex flex-col items-center justify-center transition-transform"
                >
                  <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    JUMP
                  </span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Double Jump"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.blur();
                    onDoubleJump();
                  }}
                  className="game-control-btn cursor-pointer bg-[rgba(14,165,233,0.9)] hover:bg-[rgba(56,189,248,0.96)] active:scale-95 text-white border-2 border-[#bae6fd] rounded-2xl px-2.5 sm:px-4 h-14 sm:h-[72px] min-w-[68px] sm:min-w-[92px] shadow-[0_6px_24px_rgba(14,165,233,0.45)] flex flex-col items-center justify-center transition-transform"
                >
                  <span className="font-display text-[11px] sm:text-sm font-extrabold tracking-wide whitespace-nowrap leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                    DBL JUMP
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      ) : (
        <div className="flex items-end justify-end w-full pb-1 sm:pb-2">
          {!isSoloChase && hud.mode !== 'endless' && hud.heldItem && heldMeta && (
            <button
              type="button"
              tabIndex={-1}
              aria-label={`Use item: ${heldMeta.label}`}
              data-testid="use-item-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.blur();
                onUseItem();
              }}
              className={`game-control-btn pointer-events-auto arcade-btn cursor-pointer rounded-2xl border-[3px] border-[#0f172a] px-3.5 py-2 flex items-center gap-2 ring-2 ring-white ${heldMeta.bg} ${heldMeta.text}`}
            >
              <PowerUpIcon kind={hud.heldItem} className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <div className="flex flex-col items-start leading-none">
                <span className="font-display text-xs sm:text-sm font-bold tracking-wide whitespace-nowrap">
                  USE ITEM
                </span>
                <span className="text-[9px] sm:text-[10px] font-extrabold opacity-90 whitespace-nowrap">
                  {heldMeta.label}
                </span>
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
