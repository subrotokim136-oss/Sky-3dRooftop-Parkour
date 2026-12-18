import React from 'react';
import type { StartupLoadSnapshot } from '../game/startupLoader';

export const LOADING_SCREEN_ARTWORK_URL =
  './assets/aistudio/file_00000000ce688211bf290957766d9ae5_513616f3.png';

interface LoadingScreenProps {
  snapshot: StartupLoadSnapshot;
  fadingOut: boolean;
  onRetry: () => void;
}

/**
 * Full-screen mobile-responsive startup loading screen modeled directly after the
 * 3D Rooftop Parkour artwork reference. Renders the exact rooftop artwork + title
 * seamlessly while overlaying a matching concrete rooftop deck over the static
 * bottom strip so our live 0%-100% yellow progress bar, percentage readout,
 * "Please wait..." notice, and retry controls render crisply with zero ghosting.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  snapshot,
  fadingOut,
  onRetry,
}) => {
  const clampedPercent = Math.max(0, Math.min(100, Math.round(snapshot.percent)));
  const isError = snapshot.status === 'error';

  return (
    <div
      data-testid="startup-loading-screen"
      data-loading-status={snapshot.status}
      data-loading-percent={clampedPercent}
      role="status"
      aria-live="polite"
      aria-label={`Loading Sky Rooftop Parkour: ${clampedPercent}%`}
      className={`fixed inset-0 z-50 overflow-hidden select-none bg-[#2394f5] transition-opacity duration-300 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Extended sunlit rooftop sky ambiance on wide desktop viewports so there are NEVER black bars */}
      <img
        src={LOADING_SCREEN_ARTWORK_URL}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center scale-150 blur-2xl brightness-95 saturate-115 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[rgba(18,136,240,0.48)] via-[rgba(35,148,245,0.28)] to-[rgba(15,36,84,0.58)] pointer-events-none"
      />

      {/* Centered full-height artwork stage (fills 100% of mobile portrait screens edge-to-edge) */}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        <div className="relative h-full w-full max-w-[540px] sm:aspect-[9/16] sm:w-auto sm:max-w-full overflow-hidden shadow-[0_0_64px_rgba(10,31,82,0.58)]">
          {/* Exact 3D Rooftop Parkour reference artwork (Title, Flags, Skyline, Helicopter, Coins, Crates, Boost Pad) */}
          <img
            src={LOADING_SCREEN_ARTWORK_URL}
            alt="Sky Rooftop Parkour"
            draggable={false}
            className="w-full h-full object-cover object-top select-none pointer-events-none"
          />

          {/* Seamless perspective-matched concrete rooftop deck mask covering ONLY the lower ~31% static strip */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[31.5%] pointer-events-none flex flex-col"
          >
            {/* Soft sunlit blend right below the glowing cyan chevron boost pad */}
            <div className="h-7 w-full bg-gradient-to-b from-transparent via-[rgba(202,208,230,0.82)] to-[#c7cde2]" />

            {/* Sunlit lavender-grey rooftop concrete slab matching the artwork perspective */}
            <div className="relative flex-1 bg-gradient-to-b from-[#c7cde2] via-[#bcc3dd] to-[#aeb6d6] border-b-[5px] border-[#d6dbf0] shadow-[inset_0_-6px_12px_rgba(88,101,142,0.22)]">
              {/* Subtle perspective concrete tile seams matching the rooftop platform */}
              <div className="absolute inset-x-0 top-[24%] h-[2px] bg-[rgba(105,116,156,0.28)]" />
              <div className="absolute inset-x-0 top-[64%] h-[2px] bg-[rgba(105,116,156,0.24)]" />
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-[rgba(105,116,156,0.20)]" />
              <div className="absolute inset-y-0 left-[17%] w-[2px] bg-[rgba(105,116,156,0.18)] -skew-x-12" />
              <div className="absolute inset-y-0 right-[17%] w-[2px] bg-[rgba(105,116,156,0.18)] skew-x-12" />
            </div>

            {/* Concrete roof fascia overhang + bright blue building window strip matching reference bottom */}
            <div className="h-[20%] bg-gradient-to-b from-[#8995bd] to-[#68749e] border-t-[3px] border-[#5f6b94] px-5 pt-2.5 flex gap-2.5 items-stretch">
              <div className="flex-1 bg-gradient-to-b from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] border-t-[3px] border-x-[3px] border-[#1e293b] rounded-t-sm shadow-[inset_0_4px_10px_rgba(15,23,42,0.35)]" />
              <div className="flex-1 bg-gradient-to-b from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] border-t-[3px] border-x-[3px] border-[#1e293b] rounded-t-sm shadow-[inset_0_4px_10px_rgba(15,23,42,0.35)]" />
              <div className="flex-1 bg-gradient-to-b from-[#1d4ed8] via-[#2563eb] to-[#38bdf8] border-t-[3px] border-x-[3px] border-[#1e293b] rounded-t-sm shadow-[inset_0_4px_10px_rgba(15,23,42,0.35)]" />
            </div>
          </div>

          {/* Live Dynamic Loading UI Overlay (Loading..., Glossy Yellow Progress Bar, 0%-100%, Please wait / Retry) */}
          <div className="absolute inset-x-0 bottom-[8%] z-20 px-6 sm:px-8 flex flex-col items-center">
            {isError ? (
              <div
                data-testid="loading-error-panel"
                className="w-full max-w-[340px] bg-[rgba(15,23,42,0.92)] border-[3px] border-[#facc15] rounded-2xl p-4 text-center shadow-[0_8px_24px_rgba(10,31,82,0.65)]"
              >
                <div className="font-display text-lg font-bold text-[#fde047] tracking-wide">
                  LOADING INTERRUPTED
                </div>
                <p className="mt-1 text-xs font-bold text-[#e2e8f0] leading-snug">
                  {snapshot.errorMessage || 'Could not initialize 3D resources.'}
                </p>
                <button
                  type="button"
                  data-testid="loading-retry-btn"
                  onClick={onRetry}
                  className="mt-3 arcade-btn cursor-pointer w-full py-2.5 rounded-xl bg-gradient-to-b from-[#fde047] to-[#f59e0b] hover:from-[#fef08a] hover:to-[#fbbf24] text-[#0f172a] border-2 border-[#0f172a] font-display text-base font-black tracking-wide"
                >
                  RETRY LOADING
                </button>
              </div>
            ) : (
              <>
                {/* Crisp Bold White "Loading..." Heading matching reference */}
                <div
                  data-testid="loading-heading"
                  className="font-display text-[32px] sm:text-[36px] font-black tracking-wide text-white leading-none"
                  style={{
                    WebkitTextStroke: '2.5px #0d2359',
                    paintOrder: 'stroke fill',
                    textShadow: '0 4px 0 #0d2359, 0 6px 12px rgba(13, 35, 89, 0.45)',
                  }}
                >
                  Loading...
                </div>

                {/* Glossy Yellow Progress Bar inside Deep Navy Pill Frame */}
                <div
                  role="progressbar"
                  aria-valuenow={clampedPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  data-testid="loading-progress-bar"
                  className="mt-2.5 w-full max-w-[360px] h-8 sm:h-9 rounded-full bg-[#0a2360] p-[3.5px] border-[3px] border-white shadow-[0_0_0_2.5px_#0b1f4d,0_6px_14px_rgba(11,31,77,0.52)]"
                >
                  <div className="relative w-full h-full rounded-full bg-[#071c4d] overflow-hidden">
                    <div
                      data-testid="loading-progress-fill"
                      className="relative h-full rounded-full transition-[width] duration-200 ease-out"
                      style={{
                        width: `${clampedPercent}%`,
                        minWidth: clampedPercent > 0 ? '18px' : '0px',
                        background:
                          'linear-gradient(180deg, #fff56e 0%, #ffdf1a 46%, #f59e0b 100%)',
                        boxShadow:
                          clampedPercent > 0
                            ? '0 0 12px rgba(250, 204, 21, 0.85), inset 0 -2px 3px rgba(180, 83, 9, 0.45)'
                            : 'none',
                      }}
                    >
                      {/* Glossy top highlight strip matching reference pill bar */}
                      <div className="absolute inset-x-2 top-[2px] h-[36%] rounded-full bg-gradient-to-b from-[rgba(255,255,255,0.78)] to-[rgba(255,255,255,0.08)]" />
                    </div>
                  </div>
                </div>

                {/* Live Percentage Display (0% -> 100%) directly beneath progress bar */}
                <div
                  data-testid="loading-percentage"
                  className="mt-2 font-display text-[30px] sm:text-[34px] font-black tracking-wide text-white leading-none tabular-nums"
                  style={{
                    WebkitTextStroke: '2.5px #0d2359',
                    paintOrder: 'stroke fill',
                    textShadow: '0 4px 0 #0d2359, 0 6px 12px rgba(13, 35, 89, 0.45)',
                  }}
                >
                  {clampedPercent}%
                </div>

                {/* Optional "Please wait..." notice when loading takes extra time on slower mobile devices */}
                {snapshot.pleaseWait && (
                  <div
                    data-testid="loading-please-wait"
                    className="mt-1 text-xs font-extrabold tracking-wide text-white bg-[rgba(13,35,89,0.78)] border border-[rgba(255,255,255,0.45)] rounded-full px-3 py-0.5 shadow-sm"
                  >
                    Please wait... {snapshot.stageLabel}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
