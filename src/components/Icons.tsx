import React from 'react';
import type { PowerUpKind } from '../game/types';

export const SunlitCityDashLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 600 156"
    className={className}
    role="img"
    aria-label="Sky Rooftop Parkour"
  >
    <defs>
      <linearGradient id="sunlitGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fff7d6" />
        <stop offset="52%" stopColor="#facc15" />
        <stop offset="100%" stopColor="#f97316" />
      </linearGradient>
      <linearGradient id="dashGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#99f6e4" />
        <stop offset="55%" stopColor="#14b8a6" />
        <stop offset="100%" stopColor="#0f766e" />
      </linearGradient>
    </defs>

    <path
      d="M28 72 L86 58 L72 76 L104 72 L70 90 L38 88 Z"
      fill="#facc15"
      stroke="#0f172a"
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path
      d="M572 72 L514 58 L528 76 L496 72 L530 90 L562 88 Z"
      fill="#facc15"
      stroke="#0f172a"
      strokeWidth="5"
      strokeLinejoin="round"
    />

    <text
      x="300"
      y="70"
      textAnchor="middle"
      fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
      fontWeight="700"
      fontSize="58"
      letterSpacing="2"
      fill="url(#sunlitGrad)"
      stroke="#0f172a"
      strokeWidth="12"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    >
      SKY ROOFTOP
    </text>

    <text
      x="300"
      y="134"
      textAnchor="middle"
      fontFamily="Fredoka, Plus Jakarta Sans, sans-serif"
      fontWeight="700"
      fontSize="60"
      letterSpacing="5"
      fill="url(#dashGrad)"
      stroke="#0f172a"
      strokeWidth="12"
      strokeLinejoin="round"
      paintOrder="stroke fill"
    >
      PARKOUR
    </text>
  </svg>
);

export const SkylineRushLogo = SunlitCityDashLogo;

export const StarIcon: React.FC<{ filled?: boolean; className?: string }> = ({
  filled = true,
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.4 L14.9 8.3 L21.4 9.2 L16.7 13.8 L17.8 20.3 L12 17.2 L6.2 20.3 L7.3 13.8 L2.6 9.2 L9.1 8.3 Z"
      fill={filled ? '#facc15' : '#cbd5e1'}
      stroke="#0f172a"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

export const InfinityIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M18.2 8.5 C20.3 8.5 21.8 10 21.8 12 C21.8 14 20.3 15.5 18.2 15.5 C15.2 15.5 13.4 8.5 5.8 8.5 C3.7 8.5 2.2 10 2.2 12 C2.2 14 3.7 15.5 5.8 15.5 C13.4 15.5 15.2 8.5 18.2 8.5 Z"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MapIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M3.5 6.5 L9 4.2 L15 6.8 L20.5 4.5 V17.5 L15 19.8 L9 17.2 L3.5 19.5 Z"
      fill="#86efac"
      stroke="#0f172a"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path d="M9 4.2 V17.2 M15 6.8 V19.8" stroke="#0f172a" strokeWidth="1.8" />
  </svg>
);

export const ShirtIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M8.5 4 L4 7.2 L6.5 10.6 L8.2 9.4 V20 H15.8 V9.4 L17.5 10.6 L20 7.2 L15.5 4 C14.5 5.6 13.4 6.2 12 6.2 C10.6 6.2 9.5 5.6 8.5 4 Z"
      fill="#f472b6"
      stroke="#0f172a"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
  </svg>
);

export const GiftIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <rect x="4" y="10" width="16" height="10.5" rx="2" fill="#facc15" stroke="#0f172a" strokeWidth="2.1" />
    <rect x="3" y="7" width="18" height="4" rx="1.5" fill="#fb923c" stroke="#0f172a" strokeWidth="2.1" />
    <path d="M12 7 V20.5" stroke="#ef4444" strokeWidth="2.8" />
    <path
      d="M12 7 C10 4 6.8 4 6.8 5.8 C6.8 7 9.5 7 12 7 Z M12 7 C14 4 17.2 4 17.2 5.8 C17.2 7 14.5 7 12 7 Z"
      fill="#ef4444"
      stroke="#0f172a"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

export const SettingsGearIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M12 3.2 L13.8 5.2 L16.5 4.9 L17.4 7.4 L19.8 8.8 L19.2 11.4 L20.8 13.6 L19 15.6 L19.2 18.3 L16.6 19 L15.1 21.2 L12.5 20.5 L10.2 21.8 L8.4 19.8 L5.7 20 L4.9 17.4 L2.6 16 L3.3 13.4 L1.8 11.2 L3.6 9.2 L3.4 6.5 L6 5.8 L7.5 3.6 L10.1 4.3 Z"
      fill="#e2e8f0"
      stroke="#0f172a"
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <circle cx="11.4" cy="12.5" r="3.4" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
  </svg>
);

export const RunnerSprintIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="15.5" cy="5.2" r="2.3" fill="#fde047" stroke="#0f172a" strokeWidth="1.9" />
    <path
      d="M7.5 11 L11.5 8.5 L15 10.5 L18.5 9.2 M12.2 10 L10.4 14.5 L14.5 16.2 L13.2 20.8 M10.4 14.5 L6.2 17.8"
      stroke="#ffffff"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <circle cx="14" cy="14" r="12" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
    <circle cx="14" cy="14" r="8.5" fill="#fde047" stroke="#d97706" strokeWidth="1.5" />
    <path d="M14 7.5 L15.7 11.4 L19.8 11.8 L16.7 14.5 L17.6 18.6 L14 16.4 L10.4 18.6 L11.3 14.5 L8.2 11.8 L12.3 11.4 Z" fill="#f59e0b" />
    <path d="M8.5 8.5 A7 7 0 0 1 16 6.5" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
  </svg>
);

export const CheckeredFlagIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M4 3 V21" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="6" y="4" width="14" height="10" rx="1.5" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
    <rect x="6" y="4" width="4.6" height="5" fill="#0f172a" />
    <rect x="15.2" y="4" width="4.8" height="5" fill="#0f172a" />
    <rect x="10.6" y="9" width="4.6" height="5" fill="#0f172a" />
  </svg>
);

export const CameraIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <rect x="3" y="7" width="13" height="10" rx="2.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.2" />
    <path d="M16 10.5 L21 7.5 V16.5 L16 13.5 Z" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
    <circle cx="9.5" cy="12" r="2.2" fill="#0f172a" />
  </svg>
);

export const AudioIcon: React.FC<{
  muted: boolean;
  className?: string;
  waveColor?: string;
}> = ({
  muted,
  className = 'w-4 h-4',
  waveColor = '#0f172a',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M4 9.5 H8 L13.5 5 V19 L8 14.5 H4 Z"
      fill={muted ? '#94a3b8' : '#facc15'}
      stroke="#0f172a"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M17 9 L21 15 M21 9 L17 15" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
    ) : (
      <>
        <path d="M16.5 9.2 A4.2 4.2 0 0 1 16.5 14.8" stroke={waveColor} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M19.2 6.8 A7.2 7.2 0 0 1 19.2 17.2" stroke={waveColor} strokeWidth="2.2" strokeLinecap="round" />
      </>
    )}
  </svg>
);

export const PauseIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="5" y="4" width="5" height="16" rx="1.8" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
    <rect x="14" y="4" width="5" height="16" rx="1.8" fill="#ffffff" stroke="#0f172a" strokeWidth="2.2" />
  </svg>
);

export const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M15.5 5 L8 12 L15.5 19"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ArrowRightIcon: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M8.5 5 L16 12 L8.5 19"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const GlobeIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.2" />
    <ellipse cx="12" cy="12" rx="4.5" ry="9.5" stroke="#0f172a" strokeWidth="1.8" />
    <path d="M3 12 H21 M4.5 7.5 H19.5 M4.5 16.5 H19.5" stroke="#0f172a" strokeWidth="1.6" />
  </svg>
);

export const HomeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M3.5 11 L12 3.8 L20.5 11 V20 A1.5 1.5 0 0 1 19 21.5 H5 A1.5 1.5 0 0 1 3.5 20 V11 Z"
      fill="#fef08a"
      stroke="#0f172a"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M2.2 11.5 L12 3.2 L21.8 11.5"
      stroke="#0f172a"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="9.5" y="14" width="5" height="7.5" rx="1" fill="#14b8a6" stroke="#0f172a" strokeWidth="2" />
  </svg>
);

export const TrophyIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M7 4 H17 V10 C17 13.3 14.8 15.5 12 15.5 C9.2 15.5 7 13.3 7 10 V4 Z"
      fill="#facc15"
      stroke="#0f172a"
      strokeWidth="2.2"
    />
    <path d="M7 6 H4 V9 C4 10.8 5.2 12 7 12 M17 6 H20 V9 C20 10.8 18.8 12 17 12" stroke="#0f172a" strokeWidth="2.2" />
    <path d="M12 15.5 V19 M8 20 H16" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export const LockIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path d="M7 11 V8 A5 5 0 0 1 17 8 V11" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
    <rect x="5" y="11" width="14" height="10" rx="2.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="2.2" />
    <circle cx="12" cy="16" r="1.5" fill="#0f172a" />
  </svg>
);

export const PowerUpIcon: React.FC<{ kind: PowerUpKind; className?: string }> = ({
  kind,
  className = 'w-6 h-6',
}) => {
  switch (kind) {
    case 'nitro':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M13 2 L4 13 H11 L9 22 L20 10 H13 L13 2 Z"
            fill="#facc15"
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'magnet':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M6 5 V12 A6 6 0 0 0 18 12 V5"
            stroke="#ef4444"
            strokeWidth="4.5"
            strokeLinecap="butt"
          />
          <path
            d="M6 5 V12 A6 6 0 0 0 18 12 V5"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <rect x="3.5" y="3.5" width="5" height="3.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="15.5" y="3.5" width="5" height="3.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="1.5" />
        </svg>
      );
    case 'jetpack':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="5" y="4" width="5.5" height="11" rx="2.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <rect x="13.5" y="4" width="5.5" height="11" rx="2.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          <path d="M6 16 L7.8 22 L9.5 16 Z M14.5 16 L16.2 22 L18 16 Z" fill="#f97316" stroke="#0f172a" strokeWidth="1.5" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 2.5 L20 6 V12 C20 17 16.5 20.5 12 22 C7.5 20.5 4 17 4 12 V6 L12 2.5 Z"
            fill="#38bdf8"
            stroke="#0f172a"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M12 5.5 L17 7.8 V12 C17 15.2 14.8 17.6 12 18.8" fill="none" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M14 3 C18 3 21 6 21 10 L13 18 L6 11 L14 3 Z"
            fill="#ef4444"
            stroke="#0f172a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="9" r="2.2" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M6 15 L3 21 L9 18 Z" fill="#f97316" stroke="#0f172a" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'freeze':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#bae6fd" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M12 5 V19 M5 12 H19 M7.2 7.2 L16.8 16.8 M16.8 7.2 L7.2 16.8" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'slime':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 3 C12 3 5 11 5 15.5 C5 19.2 8.1 21.5 12 21.5 C15.9 21.5 19 19.2 19 15.5 C19 11 12 3 12 3 Z"
            fill="#84cc16"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <circle cx="9.5" cy="15.5" r="1.7" fill="#d9f99d" />
          <circle cx="14" cy="17.5" r="1.1" fill="#d9f99d" />
        </svg>
      );
  }
};
