import React from 'react';
import type { AudioSettings, GraphicsQuality } from '../game/types';
import { SettingsGearIcon } from './Icons';

interface LobbySettingsModalProps {
  audioSettings: AudioSettings;
  graphicsQuality: GraphicsQuality;
  showOnScreenButtons: boolean;
  onChangeAudio: (next: AudioSettings) => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onToggleOnScreenButtons: () => void;
  onClose: () => void;
}

export const LobbySettingsModal: React.FC<LobbySettingsModalProps> = ({
  audioSettings,
  graphicsQuality,
  showOnScreenButtons,
  onChangeAudio,
  onChangeQuality,
  onToggleOnScreenButtons,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lobby-settings-title"
      data-testid="lobby-settings-modal"
      className="fixed inset-0 z-40 bg-[rgba(10,16,32,0.74)] flex items-center justify-center p-3 sm:p-4"
    >
      <div className="arcade-panel w-full max-w-sm bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl overflow-hidden text-[#0f172a]">
        <div className="px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SettingsGearIcon className="w-6 h-6 shrink-0" />
            <h2
              id="lobby-settings-title"
              className="font-display text-lg font-bold tracking-wide"
            >
              GAME SETTINGS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="arcade-btn cursor-pointer bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-2 border-[#0f172a] rounded-xl px-3 py-1 font-display text-sm font-bold"
          >
            DONE
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Audio Controls */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl p-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-[#0f172a]">Master Audio</span>
              <button
                type="button"
                onClick={() =>
                  onChangeAudio({ ...audioSettings, muted: !audioSettings.muted })
                }
                className={`cursor-pointer px-3 py-1 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] ${
                  audioSettings.muted
                    ? 'bg-[#ef4444] text-white'
                    : 'bg-[#22c55e] text-white'
                }`}
              >
                {audioSettings.muted ? 'MUTED' : 'SOUND ON'}
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between text-xs font-bold text-[#475569]">
                <span>SFX Volume</span>
                <span className="font-num">{Math.round(audioSettings.sfxVolume * 100)}%</span>
              </div>
              <input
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
                className="w-full accent-[#14b8a6]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between text-xs font-bold text-[#475569]">
                <span>Music Volume</span>
                <span className="font-num">{Math.round(audioSettings.musicVolume * 100)}%</span>
              </div>
              <input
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
                className="w-full accent-[#f97316]"
              />
            </label>
          </div>

          {/* Graphics Quality */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm font-bold">3D Graphics</div>
              <div className="text-[11px] font-bold text-[#64748b]">
                Shadows & detail quality
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {(['high', 'low'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeQuality(q)}
                  className={`cursor-pointer px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] uppercase ${
                    graphicsQuality === q
                      ? 'bg-[#14b8a6] text-white'
                      : 'bg-[#e2e8f0] text-[#334155]'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* On-Screen Buttons Toggle */}
          <div className="bg-white border-2 border-[#0f172a] rounded-2xl p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="font-display text-sm font-bold">On-Screen Buttons</div>
              <div className="text-[11px] font-bold text-[#64748b]">
                Swipe works anytime; show tap buttons
              </div>
            </div>
            <button
              type="button"
              data-testid="toggle-onscreen-buttons"
              aria-pressed={showOnScreenButtons}
              onClick={onToggleOnScreenButtons}
              className={`cursor-pointer px-3.5 py-1.5 rounded-xl text-xs font-extrabold border-2 border-[#0f172a] whitespace-nowrap ${
                showOnScreenButtons
                  ? 'bg-[#14b8a6] text-white'
                  : 'bg-[#e2e8f0] text-[#334155]'
              }`}
            >
              {showOnScreenButtons ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
