import React from 'react';
import type { AudioSettings, GameMode, GraphicsQuality } from '../game/types';
import { GlobeIcon, HomeIcon } from './Icons';

interface PauseSettingsModalProps {
  mode: GameMode;
  stageLabel: string;
  audioSettings: AudioSettings;
  graphicsQuality: GraphicsQuality;
  showOnScreenButtons: boolean;
  onChangeAudio: (next: AudioSettings) => void;
  onChangeQuality: (quality: GraphicsQuality) => void;
  onToggleOnScreenButtons: () => void;
  onOpenStageSelect: () => void;
  onFinishEndless?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onGoHome: () => void;
}

const QUALITIES: { value: GraphicsQuality; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const PauseSettingsModal: React.FC<PauseSettingsModalProps> = ({
  mode,
  stageLabel,
  audioSettings,
  graphicsQuality,
  showOnScreenButtons,
  onChangeAudio,
  onChangeQuality,
  onToggleOnScreenButtons,
  onOpenStageSelect,
  onFinishEndless,
  onResume,
  onRestart,
  onGoHome,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-30 bg-[rgba(15,23,42,0.62)] flex items-center justify-center p-4"
    >
      <div className="arcade-panel w-full max-w-sm bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl p-5 sm:p-6 text-[#0f172a]">
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#e2e8f0]">
          <h2 id="pause-modal-title" className="font-display text-2xl font-bold tracking-wide">
            PAUSED
          </h2>
          <span className="text-[11px] font-bold text-[#64748b] uppercase tracking-wider truncate">
            {stageLabel}
          </span>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="sfx-slider" className="text-sm font-bold text-[#1e293b]">
                Sound Effects
              </label>
              <span className="font-num text-xs font-bold text-[#475569]">
                {Math.round(audioSettings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              id="sfx-slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(audioSettings.sfxVolume * 100)}
              onChange={(e) =>
                onChangeAudio({
                  ...audioSettings,
                  muted: false,
                  sfxVolume: Number(e.target.value) / 100,
                })
              }
              className="parkour-slider w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="music-slider" className="text-sm font-bold text-[#1e293b]">
                Music
              </label>
              <span className="font-num text-xs font-bold text-[#475569]">
                {Math.round(audioSettings.musicVolume * 100)}%
              </span>
            </div>
            <input
              id="music-slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(audioSettings.musicVolume * 100)}
              onChange={(e) =>
                onChangeAudio({
                  ...audioSettings,
                  muted: false,
                  musicVolume: Number(e.target.value) / 100,
                })
              }
              className="parkour-slider w-full"
            />
          </div>

          <div>
            <div className="text-sm font-bold text-[#1e293b] mb-2">Graphics Quality</div>
            <div role="group" aria-label="Graphics Quality" className="grid grid-cols-3 gap-2">
              {QUALITIES.map((q) => {
                const active = graphicsQuality === q.value;
                return (
                  <button
                    key={q.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeQuality(q.value)}
                    className={`cursor-pointer py-2 px-3 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#14b8a6] text-white shadow-[0_2px_0_#0f172a]'
                        : 'bg-white text-[#334155] hover:bg-[#e2e8f0]'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div>
              <div className="text-sm font-bold text-[#1e293b]">On-Screen Buttons</div>
              <div className="text-[11px] font-bold text-[#64748b]">
                Bottom touch controls (tap + swipe)
              </div>
            </div>
            <button
              type="button"
              data-testid="toggle-onscreen-buttons"
              aria-pressed={showOnScreenButtons}
              onClick={onToggleOnScreenButtons}
              className={`cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] whitespace-nowrap transition-colors ${
                showOnScreenButtons
                  ? 'bg-[#14b8a6] text-white shadow-[0_2px_0_#0f172a]'
                  : 'bg-[#e2e8f0] text-[#334155]'
              }`}
            >
              {showOnScreenButtons ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="arcade-btn cursor-pointer w-full py-3 rounded-2xl bg-[#14b8a6] hover:bg-[#2dd4bf] text-white font-display text-lg font-bold tracking-wide border-[3px] border-[#0f172a]"
          >
            RESUME
          </button>

          {mode === 'endless' && onFinishEndless && (
            <button
              type="button"
              onClick={onFinishEndless}
              className="arcade-btn cursor-pointer w-full py-2.5 rounded-2xl bg-[#f97316] hover:bg-[#fb923c] text-white font-display text-sm font-bold tracking-wide border-[3px] border-[#0f172a]"
            >
              FINISH &amp; BANK COINS
            </button>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="arcade-btn cursor-pointer py-2.5 rounded-2xl bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] font-display text-sm font-bold tracking-wide border-[3px] border-[#0f172a]"
            >
              RESTART
            </button>

            <button
              type="button"
              onClick={onOpenStageSelect}
              className="arcade-btn cursor-pointer py-2.5 rounded-2xl bg-white hover:bg-[#e2e8f0] text-[#0f172a] font-display text-sm font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-1.5"
            >
              <GlobeIcon className="w-4 h-4 shrink-0" />
              <span>{mode === 'world_tour' ? '50 CITIES' : 'STAGES'}</span>
            </button>
          </div>

          <button
            type="button"
            data-testid="pause-go-home-btn"
            onClick={onGoHome}
            className="arcade-btn cursor-pointer w-full py-2.5 rounded-2xl bg-[#e2e8f0] hover:bg-[#cbd5e1] text-[#0f172a] font-display text-sm font-bold tracking-wide border-[3px] border-[#0f172a] flex items-center justify-center gap-2"
          >
            <HomeIcon className="w-4 h-4 shrink-0" />
            <span>GO TO HOME SCREEN</span>
          </button>
        </div>
      </div>
    </div>
  );
};
