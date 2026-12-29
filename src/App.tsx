import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionParkourView } from './components/ActionParkourView';
import { CapturedModal } from './components/CapturedModal';
import { ChampionshipModal } from './components/ChampionshipModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { ParkourLocationsModal } from './components/ParkourLocationsModal';
import { GameHud } from './components/GameHud';
import { HowToPlayModal } from './components/HowToPlayModal';
import {
  LOADING_SCREEN_ARTWORK_URL,
  LoadingScreen,
} from './components/LoadingScreen';
import { LobbySettingsModal } from './components/LobbySettingsModal';
import { PauseSettingsModal } from './components/PauseSettingsModal';
import { SkinShopModal } from './components/SkinShopModal';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import { WorldTourModal } from './components/WorldTourModal';
import {
  CAREER_STAGES_PER_WORLD,
  CAREER_TOTAL_STAGES,
  CAREER_TOTAL_WORLDS,
  CAREER_WORLDS_100,
  type CareerWorldStagesMap,
  careerStageToGlobalIndex,
  countTotalUnlockedCareerStages,
  tryUnlockCareerWorldWithCoins,
} from './game/careerData';
import {
  type ChampionshipTournamentState,
  computeChampionshipOverallStandings,
  createEmptyChampionshipTournament,
  recordChampionshipRoundResult,
} from './game/championshipScoring';
import { ParkourGameEngine } from './game/gameEngine';
import {
  CHAMPIONSHIP_UNLOCK_COST,
  WORLD_TOUR_UNLOCK_COST,
  isPreviewUnlockAllActive,
  tryUnlockModeWithCoins,
} from './game/previewAccess';
import { SKINS_DATA, getSkinById } from './game/skinsData';
import {
  runStartupLoadPipeline,
  type StartupLoadSnapshot,
} from './game/startupLoader';
import type {
  AudioSettings,
  CameraMode,
  GameMode,
  GraphicsQuality,
  HudSnapshot,
} from './game/types';
import { getWorldTourCity } from './game/worldTourData';
import { getWorldConfig } from './game/worldsData';

const STORAGE_WALLET_COINS = 'sunlit_dash_wallet_coins';
const STORAGE_WT_UNLOCKED_CITY = 'sunlit_dash_wt_unlocked_city';
const STORAGE_WT_STARS = 'sunlit_dash_wt_stars';
const STORAGE_OWNED_SKINS = 'sunlit_dash_owned_skins';
const STORAGE_EQUIPPED_SKIN = 'sunlit_dash_equipped_skin';
const STORAGE_CAREER_UNLOCKED_STAGE = 'sunlit_dash_career_stage';
const STORAGE_CAREER_WORLD_STAGES = 'sunlit_dash_career_world_stages';
const STORAGE_CHAMPIONSHIP_ROUND = 'sunlit_dash_champ_round';
const STORAGE_CHAMPIONSHIP_CUPS = 'sunlit_dash_champ_cups';
const STORAGE_CHAMPIONSHIP_TOURNAMENT = 'sunlit_dash_champ_tournament';
const STORAGE_BEST_ENDLESS = 'sunlit_dash_best_endless';
const STORAGE_BEST_ENDLESS_SCORE = 'sunlit_dash_best_endless_score';
const STORAGE_DAILY_SPIN_DATE = 'sunlit_dash_daily_spin_date';
const STORAGE_DAILY_SPIN_REWARD = 'sunlit_dash_daily_spin_reward';
const STORAGE_ONSCREEN_BUTTONS = 'sunlit_dash_onscreen_buttons';
const STORAGE_WT_MODE_UNLOCKED = 'sunlit_dash_wt_mode_unlocked';
const STORAGE_CHAMP_MODE_UNLOCKED = 'sunlit_dash_champ_mode_unlocked';
const STORAGE_PARKOUR_CLEARED_LOCS = 'skyline_parkour_cleared_locs_v1';

type ActiveModal =
  | 'none'
  | 'world_tour'
  | 'championship'
  | 'career_100'
  | 'skin_shop'
  | 'settings'
  | 'daily_reward';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readStoredNumber(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const val = Number(raw);
    return Number.isFinite(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object') return fallback;
    if (Array.isArray(fallback) !== Array.isArray(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

function writeStored(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage quota errors
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ParkourGameEngine | null>(null);
  const rewardedCurrentVictoryRef = useRef(false);

  const initialWorld = getWorldConfig(1);
  const initialCity = getWorldTourCity(1);

  const [hud, setHud] = useState<HudSnapshot>({
    mode: 'championship',
    worldId: initialWorld.id,
    worldName: initialWorld.name,
    cityId: initialCity.id,
    cityName: initialCity.name,
    cityFlag: initialCity.flag,
    citySubtitle: initialCity.subtitle,
    careerStage: 1,
    championshipRound: 1,
    phase: 'title',
    countdownStep: null,
    progress: 0,
    coins: 0,
    totalCoins: 100,
    respawning: false,
    activeTurnPrompt: null,
    boostActive: false,
    elapsedTime: 0,
    respawnCount: 0,
    speed: 18.5,
    rank: 1,
    totalRunners: 5,
    heldItem: null,
    activeEffect: null,
    jetpackRemaining: 0,
    magnetRemaining: 0,
    shieldActive: false,
    frozen: false,
    stunned: false,
    slimed: false,
    statusCallout: null,
    standings: [],
    championshipOverall: [],
    rewardCoins: 0,
    starsEarned: 0,
    unlockedNextWorld: false,
    endlessDistance: 0,
    endlessLap: 1,
    endlessNextLocationIn: 0,
    chaseActive: false,
    chaseIntroProgress: 1,
    chaserGapMeters: 99,
    chaserDanger: 0,
    stumbling: false,
    capturedReason: null,
    relicHeldBy: 'player',
    chaserName: 'Man in Bucket Hat',
    snatchItem: 'Smartphone',
    hitFlashSeq: 0,
  });

  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [activeLobbyCard, setActiveLobbyCard] = useState<number>(0);
  const [cameraMode, setCameraMode] = useState<CameraMode>('close');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [showOnScreenButtons, setShowOnScreenButtons] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_ONSCREEN_BUTTONS) !== 'false';
    } catch {
      return true;
    }
  });
  const [pendingStart, setPendingStart] = useState<{
    mode: 'world_tour' | 'championship' | 'endless' | 'career_100';
    stageLabel: string;
    cityId?: number;
    round?: number;
    worldId?: number;
    careerStage?: number;
  } | null>(null);
  const handleToggleOnScreenButtons = useCallback(() => {
    setShowOnScreenButtons((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_ONSCREEN_BUTTONS, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    muted: false,
    sfxVolume: 0.75,
    musicVolume: 0.45,
  });

  // Startup Loading Screen State (shown ONLY on initial game launch / page reload)
  const [loadSnap, setLoadSnap] = useState<StartupLoadSnapshot>({
    status: 'loading',
    percent: 0,
    stageLabel: 'Preparing Sky Rooftop Parkour...',
    pleaseWait: false,
    errorMessage: null,
  });
  const [loadingVisible, setLoadingVisible] = useState<boolean>(true);
  const [loadingFading, setLoadingFading] = useState<boolean>(false);
  const [loadAttempt, setLoadAttempt] = useState<number>(0);
  const bootCompletedRef = useRef<boolean>(false);

  // First-Person Action Parkour (30 Unique Locations)
  const [actionParkourLocId, setActionParkourLocId] = useState<number | null>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get('autostart') === '1' && p.get('mode') === 'action_parkour') {
        const rawLoc = Math.floor(Number(p.get('loc')) || 1);
        return Math.max(1, Math.min(30, rawLoc));
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [clearedParkourLocs, setClearedParkourLocs] = useState<number[]>(() => {
    const raw = readStoredJson<number[]>(STORAGE_PARKOUR_CLEARED_LOCS, []);
    return Array.isArray(raw) ? raw.filter((n) => Number.isInteger(n) && n >= 1 && n <= 30) : [];
  });

  // Persistent Player Progression & Main Coin Wallet
  const [walletCoins, setWalletCoins] = useState<number>(() =>
    Math.max(0, Math.floor(readStoredNumber(STORAGE_WALLET_COINS, 200))),
  );
  const [unlockedWorldTourCity, setUnlockedWorldTourCity] = useState<number>(() =>
    Math.max(1, Math.min(50, Math.floor(readStoredNumber(STORAGE_WT_UNLOCKED_CITY, 1)))),
  );
  const [worldTourModeUnlocked, setWorldTourModeUnlocked] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_WT_MODE_UNLOCKED) === '1';
    } catch {
      return false;
    }
  });
  const [championshipModeUnlocked, setChampionshipModeUnlocked] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_CHAMP_MODE_UNLOCKED) === '1';
    } catch {
      return false;
    }
  });
  const [worldTourStars, setWorldTourStars] = useState<Record<number, number>>(() =>
    readStoredJson<Record<number, number>>(STORAGE_WT_STARS, {}),
  );
  const [ownedSkins, setOwnedSkins] = useState<string[]>(() => {
    const rawList = readStoredJson<string[]>(STORAGE_OWNED_SKINS, ['teal_runner']);
    const valid = rawList.filter((id) => typeof id === 'string' && id.length > 0);
    return valid.includes('teal_runner') ? valid : ['teal_runner', ...valid];
  });
  const [equippedSkin, setEquippedSkin] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_EQUIPPED_SKIN);
      return saved ? getSkinById(saved).id : 'teal_runner';
    } catch {
      return 'teal_runner';
    }
  });
  const [careerUnlockedStage, setCareerUnlockedStage] = useState<number>(() =>
    Math.max(1, Math.min(CAREER_TOTAL_STAGES, Math.floor(readStoredNumber(STORAGE_CAREER_UNLOCKED_STAGE, 1)))),
  );
  const [careerWorldStages, setCareerWorldStages] = useState<CareerWorldStagesMap>(() =>
    readStoredJson<CareerWorldStagesMap>(STORAGE_CAREER_WORLD_STAGES, {}),
  );
  const [championshipRound, setChampionshipRound] = useState<number>(() =>
    Math.max(1, Math.min(3, Math.floor(readStoredNumber(STORAGE_CHAMPIONSHIP_ROUND, 1)))),
  );
  const [championshipCups, setChampionshipCups] = useState<number>(() =>
    Math.max(0, Math.floor(readStoredNumber(STORAGE_CHAMPIONSHIP_CUPS, 0))),
  );
  const [championshipTournament, setChampionshipTournament] =
    useState<ChampionshipTournamentState>(() =>
      readStoredJson<ChampionshipTournamentState>(
        STORAGE_CHAMPIONSHIP_TOURNAMENT,
        createEmptyChampionshipTournament(),
      ),
    );
  const [bestEndlessDistance, setBestEndlessDistance] = useState<number>(() =>
    Math.max(0, Math.floor(readStoredNumber(STORAGE_BEST_ENDLESS, 0))),
  );
  const [bestEndlessScore, setBestEndlessScore] = useState<number>(() =>
    Math.max(0, Math.floor(readStoredNumber(STORAGE_BEST_ENDLESS_SCORE, 0))),
  );
  const [dailySpinDate, setDailySpinDate] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_DAILY_SPIN_DATE) || '';
    } catch {
      return '';
    }
  });
  const [dailySpinReward, setDailySpinReward] = useState<number>(() =>
    Math.max(0, Math.floor(readStoredNumber(STORAGE_DAILY_SPIN_REWARD, 0))),
  );

  const todayKey = getTodayKey();
  const dailyRewardAvailable = dailySpinDate !== todayKey;

  const totalWorldTourStars = useMemo(
    () =>
      Object.values(worldTourStars).reduce(
        (sum, s) => sum + Math.min(3, Math.max(0, Number(s) || 0)),
        0,
      ),
    [worldTourStars],
  );

  const careerUnlockedWorld = useMemo(() => {
    const linearWorld = Math.min(
      100,
      Math.ceil(Math.max(1, careerUnlockedStage) / CAREER_STAGES_PER_WORLD),
    );
    const purchasedMax = Object.entries(careerWorldStages).reduce(
      (maxW, [wKey, stageVal]) =>
        stageVal >= 1 ? Math.max(maxW, Number(wKey) || 1) : maxW,
      1,
    );
    return Math.min(100, Math.max(linearWorld, purchasedMax));
  }, [careerUnlockedStage, careerWorldStages]);

  const careerClearedStages = useMemo(
    () => Math.max(0, countTotalUnlockedCareerStages(careerUnlockedStage, careerWorldStages) - 1),
    [careerUnlockedStage, careerWorldStages],
  );

  const previewUnlockAll = useMemo(() => isPreviewUnlockAllActive(), []);

  const isWorldTourUnlocked = previewUnlockAll || worldTourModeUnlocked;
  const isChampionshipUnlocked = previewUnlockAll || championshipModeUnlocked;

  const effectiveUnlockedWorldTourCity = previewUnlockAll ? 50 : unlockedWorldTourCity;
  const effectiveCareerUnlockedStage = previewUnlockAll
    ? CAREER_TOTAL_STAGES
    : careerUnlockedStage;
  const effectiveCareerWorldStages = useMemo<CareerWorldStagesMap>(() => {
    const next: CareerWorldStagesMap = { ...careerWorldStages };
    for (let w = 1; w <= CAREER_TOTAL_WORLDS; w++) {
      next[w] = Math.max(1, next[w] ?? 0);
    }
    return next;
  }, [careerWorldStages]);
  const effectiveCareerUnlockedWorld = CAREER_TOTAL_WORLDS;
  const effectiveCareerClearedStages = previewUnlockAll
    ? CAREER_TOTAL_STAGES
    : careerClearedStages;
  // All skins are free (0 coins required)
  const effectiveOwnedSkins = useMemo(() => SKINS_DATA.map((s) => s.id), []);

  const championshipModalOverall = useMemo(
    () => computeChampionshipOverallStandings(championshipTournament),
    [championshipTournament],
  );

  const onHudRef = useRef<(snap: HudSnapshot) => void>(() => {});
  onHudRef.current = (snap: HudSnapshot) => {
    setHud(snap);

    const isEndlessGameOver = snap.mode === 'endless' && snap.phase === 'captured';
    if (snap.phase !== 'victory' && !isEndlessGameOver) {
      rewardedCurrentVictoryRef.current = false;
      return;
    }

    if (rewardedCurrentVictoryRef.current) return;
    rewardedCurrentVictoryRef.current = true;

    // 1. Add stage coins (already includes star/podium reward bonus) to Main Coin Wallet
    if (snap.coins > 0) {
      setWalletCoins((prev) => {
        const next = prev + snap.coins;
        writeStored(STORAGE_WALLET_COINS, String(next));
        return next;
      });
    }

    // 2. Mode-specific progression unlocks
    if (snap.mode === 'world_tour') {
      const earned = Math.max(1, Math.min(3, snap.starsEarned || 1));
      setWorldTourStars((prev) => {
        const best = Math.max(prev[snap.cityId] ?? 0, earned);
        const next = { ...prev, [snap.cityId]: best };
        writeStored(STORAGE_WT_STARS, JSON.stringify(next));
        return next;
      });
      if (snap.cityId < 50) {
        setUnlockedWorldTourCity((prev) => {
          const next = Math.min(50, Math.max(prev, snap.cityId + 1));
          writeStored(STORAGE_WT_UNLOCKED_CITY, String(next));
          return next;
        });
      }
    } else if (snap.mode === 'endless') {
      setBestEndlessDistance((prev) => {
        const next = Math.max(prev, snap.endlessDistance);
        writeStored(STORAGE_BEST_ENDLESS, String(next));
        return next;
      });
      const runScore = snap.endlessDistance * 10 + snap.coins * 25;
      setBestEndlessScore((prev) => {
        const next = Math.max(prev, runScore);
        writeStored(STORAGE_BEST_ENDLESS_SCORE, String(next));
        return next;
      });
    } else if (snap.mode === 'career_100') {
      // Solo Parkour Challenge: crossing the finish line always clears & unlocks the next stage
      const currentGlobal = careerStageToGlobalIndex(snap.worldId, snap.careerStage);
      setCareerUnlockedStage((prev) => {
        // Advance linear frontier when completing current frontier stage
        if (currentGlobal >= prev) {
          const next = Math.min(CAREER_TOTAL_STAGES, Math.max(prev, currentGlobal + 1));
          writeStored(STORAGE_CAREER_UNLOCKED_STAGE, String(next));
          return next;
        }
        return prev;
      });
      setCareerWorldStages((prev) => {
        const next = { ...prev };
        if (snap.careerStage < CAREER_STAGES_PER_WORLD) {
          next[snap.worldId] = Math.max(next[snap.worldId] ?? 1, snap.careerStage + 1);
        } else if (snap.worldId < 100) {
          // Clearing Stage 10 unlocks the next world's Stage 1 for free!
          next[snap.worldId] = CAREER_STAGES_PER_WORLD;
          next[snap.worldId + 1] = Math.max(next[snap.worldId + 1] ?? 0, 1);
        }
        writeStored(STORAGE_CAREER_WORLD_STAGES, JSON.stringify(next));
        return next;
      });
    } else if (snap.mode === 'championship') {
      setChampionshipTournament((prev) => {
        const next = recordChampionshipRoundResult(prev, snap.championshipRound, snap.standings);
        writeStored(STORAGE_CHAMPIONSHIP_TOURNAMENT, JSON.stringify(next));
        return next;
      });
      if (snap.championshipRound < 3) {
        const nextRound = snap.championshipRound + 1;
        setChampionshipRound(nextRound);
        writeStored(STORAGE_CHAMPIONSHIP_ROUND, String(nextRound));
      } else {
        const overallChamp = snap.championshipOverall.find((o) => o.overallRank === 1);
        if (overallChamp?.isPlayer) {
          setChampionshipCups((prev) => {
            const next = prev + 1;
            writeStored(STORAGE_CHAMPIONSHIP_CUPS, String(next));
            return next;
          });
        }
        setChampionshipRound(1);
        writeStored(STORAGE_CHAMPIONSHIP_ROUND, '1');
      }
    }
  };

  const handleRetryStartup = useCallback(() => {
    if (bootCompletedRef.current) return;
    setLoadAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    // Prevent duplicate loading screens once initial startup has completed
    if (bootCompletedRef.current) return;
    const mount = canvasMountRef.current;
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const previewPercentRaw = params.get('loadingPreview');
    if (previewPercentRaw !== null) {
      const pct = Math.max(0, Math.min(100, Number(previewPercentRaw) || 0));
      setLoadingVisible(true);
      setLoadingFading(false);
      setLoadSnap({
        status: pct >= 100 ? 'ready' : 'loading',
        percent: pct,
        stageLabel: 'Loading rooftop course & 3D models...',
        pleaseWait: params.get('pleaseWait') === '1',
        errorMessage: null,
      });
      return;
    }

    // When inside Action Parkour (30-location 1P mode), unmount lobby engine so only ONE WebGL context runs at 60 FPS
    if (actionParkourLocId !== null) {
      setLoadingVisible(false);
      setLoadingFading(false);
      return;
    }

    const autostart = params.get('autostart') === '1';
    const initialModeParam = params.get('mode') as GameMode | null;
    const initialCityParam = Math.max(1, Math.min(50, Number(params.get('city')) || 1));
    const stageParam = Math.max(1, Math.min(10, Number(params.get('stage')) || 1));
    const worldParam = Math.max(1, Math.min(100, Number(params.get('world')) || 1));
    const simulateErrorOnce = params.get('simulateLoadError') === '1' && loadAttempt === 0;

    if (bootCompletedRef.current) {
      // Fast silent lobby return when coming back from Action Parkour
      setLoadingVisible(false);
      setLoadingFading(false);
    } else {
      setLoadingVisible(true);
      setLoadingFading(false);
    }
    setLoadSnap({
      status: 'loading',
      percent: 0,
      stageLabel: 'Preparing Sky Rooftop Parkour...',
      pleaseWait: false,
      errorMessage: null,
    });

    const signal = { cancelled: false };
    let holdTimer: number | null = null;
    let fadeTimer: number | null = null;

    const engine = new ParkourGameEngine(
      mount,
      {
        onHudUpdate: (snap) => onHudRef.current(snap),
        onProgressBarRef: (p) => {
          if (progressFillRef.current) {
            progressFillRef.current.style.transform = `scaleX(${Math.max(0.02, Math.min(1, p))})`;
          }
        },
      },
      false,
      1,
      equippedSkin,
      true,
    );
    engine.setChampionshipTournament(championshipTournament);
    engineRef.current = engine;

    const steps = engine.getStartupLoadSteps({
      autostart,
      mode: initialModeParam,
      cityId: initialCityParam,
      worldId: worldParam,
      careerStage: stageParam,
      splashArtworkUrl: LOADING_SCREEN_ARTWORK_URL,
    });

    if (simulateErrorOnce && steps.length >= 3) {
      const targetStep = steps[2];
      steps[2] = {
        ...targetStep,
        run: () => {
          throw new Error('Failed to load rooftop textures. Tap Retry to reload.');
        },
      };
    }

    void runStartupLoadPipeline(
      steps,
      (snap) => {
        if (!signal.cancelled) {
          setLoadSnap(snap);
        }
      },
      signal,
    ).then((ok) => {
      if (signal.cancelled || !ok) return;
      bootCompletedRef.current = true;
      // Hold briefly at 100% so players see completion before smoothly revealing the main menu
      holdTimer = window.setTimeout(() => {
        if (signal.cancelled) return;
        setLoadingFading(true);
        fadeTimer = window.setTimeout(() => {
          if (signal.cancelled) return;
          setLoadingVisible(false);
        }, 320);
      }, 220);
    });

    return () => {
      signal.cancelled = true;
      if (holdTimer !== null) window.clearTimeout(holdTimer);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      engine.dispose();
      if (engineRef.current === engine) {
        engineRef.current = null;
      }
    };
    // Run startup boot sequence on initial mount, explicit Retry clicks, and Action Parkour enter/exit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAttempt, actionParkourLocId !== null]);

  const handleToggleCamera = useCallback(() => {
    setCameraMode((prev) => {
      const next: CameraMode = prev === 'close' ? 'pov' : prev === 'pov' ? 'far' : 'close';
      engineRef.current?.setCameraMode(next);
      return next;
    });
  }, []);

  const handleChangeAudio = useCallback((next: AudioSettings) => {
    setAudioSettings(next);
    engineRef.current?.setAudioSettings(next);
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioSettings((prev) => {
      const next = { ...prev, muted: !prev.muted };
      engineRef.current?.setAudioSettings(next);
      return next;
    });
  }, []);

  const handleChangeQuality = useCallback((q: GraphicsQuality) => {
    setGraphicsQuality(q);
    engineRef.current?.setGraphicsQuality(q);
  }, []);

  const handlePlayWorldTourCity = useCallback((cityId: number) => {
    const city = getWorldTourCity(cityId);
    setActiveModal('none');
    setPendingStart({
      mode: 'world_tour',
      cityId,
      stageLabel: `World Tour • ${city.flag} ${city.name}`,
    });
  }, []);

  const handleStartChampionshipRound = useCallback(
    (round: number, worldId: number) => {
      setActiveModal('none');
      setPendingStart({
        mode: 'championship',
        round,
        worldId,
        stageLabel: `Race Championship • Round ${Math.max(1, round)}/3`,
      });
    },
    [],
  );

  const handleResetChampionshipTournament = useCallback(() => {
    const empty = createEmptyChampionshipTournament();
    setChampionshipTournament(empty);
    setChampionshipRound(1);
    writeStored(STORAGE_CHAMPIONSHIP_TOURNAMENT, JSON.stringify(empty));
    writeStored(STORAGE_CHAMPIONSHIP_ROUND, '1');
    engineRef.current?.setChampionshipTournament(empty);
  }, []);

  const handleStartEndless = useCallback(() => {
    setActiveModal('none');
    setPendingStart({
      mode: 'endless',
      cityId: unlockedWorldTourCity,
      stageLabel: 'Endless Mode',
    });
  }, [unlockedWorldTourCity]);

  const handlePlayCareerStage = useCallback((worldId: number, stageNum: number) => {
    setActiveModal('none');
    setPendingStart({
      mode: 'career_100',
      worldId,
      careerStage: stageNum,
      stageLabel: `Parkour Challenge • World ${worldId} • Stage ${stageNum}`,
    });
  }, []);

  const handleConfirmHowToPlayStart = useCallback(() => {
    if (!pendingStart) return;
    const start = pendingStart;
    setPendingStart(null);
    if (start.mode === 'world_tour') {
      engineRef.current?.startMode('world_tour', { cityId: start.cityId ?? 1 });
    } else if (start.mode === 'championship') {
      const round = start.round ?? 1;
      const worldId = start.worldId ?? 1;
      if (round <= 1) {
        const empty = createEmptyChampionshipTournament();
        setChampionshipTournament(empty);
        setChampionshipRound(1);
        writeStored(STORAGE_CHAMPIONSHIP_TOURNAMENT, JSON.stringify(empty));
        writeStored(STORAGE_CHAMPIONSHIP_ROUND, '1');
        engineRef.current?.startMode('championship', {
          worldId,
          championshipRound: 1,
          championshipTournament: empty,
        });
      } else {
        engineRef.current?.startMode('championship', {
          worldId,
          championshipRound: round,
          championshipTournament,
        });
      }
    } else if (start.mode === 'endless') {
      engineRef.current?.startMode('endless', { cityId: start.cityId ?? unlockedWorldTourCity });
    } else if (start.mode === 'career_100') {
      engineRef.current?.startMode('career_100', {
        worldId: start.worldId ?? 1,
        careerStage: start.careerStage ?? 1,
      });
    }
  }, [pendingStart, championshipTournament, unlockedWorldTourCity]);

  const handleUnlockCareerWorld = useCallback(
    (worldId: number) => {
      const entry = CAREER_WORLDS_100[worldId - 1];
      const worldName = entry?.name ?? `World ${worldId}`;
      if (previewUnlockAll) {
        return { ok: true, worldName, cost: 0 };
      }
      const result = tryUnlockCareerWorldWithCoins(
        walletCoins,
        worldId,
        careerUnlockedStage,
        careerWorldStages,
      );
      if (result.ok) {
        setWalletCoins(result.newWalletCoins);
        setCareerWorldStages(result.nextWorldStagesMap);
        writeStored(STORAGE_WALLET_COINS, String(result.newWalletCoins));
        writeStored(STORAGE_CAREER_WORLD_STAGES, JSON.stringify(result.nextWorldStagesMap));
        engineRef.current?.playWorldUnlock();
        return { ok: true, worldName, cost: result.cost };
      }
      if (result.reason === 'insufficient_coins') {
        engineRef.current?.playErrorBuzz();
      }
      return {
        ok: false,
        worldName,
        neededCoins: result.neededCoins,
        cost: result.cost,
      };
    },
    [previewUnlockAll, walletCoins, careerUnlockedStage, careerWorldStages],
  );

  const handleBuySkin = useCallback(
    (skinId: string, price: number) => {
      if (walletCoins < price || ownedSkins.includes(skinId)) return;
      const nextCoins = walletCoins - price;
      const nextOwned = [...ownedSkins, skinId];
      setWalletCoins(nextCoins);
      setOwnedSkins(nextOwned);
      setEquippedSkin(skinId);
      writeStored(STORAGE_WALLET_COINS, String(nextCoins));
      writeStored(STORAGE_OWNED_SKINS, JSON.stringify(nextOwned));
      writeStored(STORAGE_EQUIPPED_SKIN, skinId);
      engineRef.current?.setPlayerSkin(skinId);
    },
    [walletCoins, ownedSkins],
  );

  const handleEquipSkin = useCallback((skinId: string) => {
    setEquippedSkin(skinId);
    writeStored(STORAGE_EQUIPPED_SKIN, skinId);
    engineRef.current?.setPlayerSkin(skinId);
  }, []);

  const handleUnlockWorldTour = useCallback(() => {
    const res = tryUnlockModeWithCoins(
      walletCoins,
      isWorldTourUnlocked,
      WORLD_TOUR_UNLOCK_COST,
    );
    if (res.ok) {
      setWalletCoins(res.newWalletCoins);
      setWorldTourModeUnlocked(true);
      writeStored(STORAGE_WALLET_COINS, String(res.newWalletCoins));
      writeStored(STORAGE_WT_MODE_UNLOCKED, '1');
      engineRef.current?.playWorldUnlock();
      return { ok: true };
    }
    if (res.reason === 'insufficient_coins') {
      engineRef.current?.playErrorBuzz();
    }
    return { ok: false, neededCoins: res.neededCoins };
  }, [walletCoins, isWorldTourUnlocked]);

  const handleUnlockChampionship = useCallback(() => {
    const res = tryUnlockModeWithCoins(
      walletCoins,
      isChampionshipUnlocked,
      CHAMPIONSHIP_UNLOCK_COST,
    );
    if (res.ok) {
      setWalletCoins(res.newWalletCoins);
      setChampionshipModeUnlocked(true);
      writeStored(STORAGE_WALLET_COINS, String(res.newWalletCoins));
      writeStored(STORAGE_CHAMP_MODE_UNLOCKED, '1');
      engineRef.current?.playWorldUnlock();
      return { ok: true };
    }
    if (res.reason === 'insufficient_coins') {
      engineRef.current?.playErrorBuzz();
    }
    return { ok: false, neededCoins: res.neededCoins };
  }, [walletCoins, isChampionshipUnlocked]);

  const handleClaimDailyReward = useCallback((coins: number) => {
    const today = getTodayKey();
    setDailySpinDate(today);
    setDailySpinReward(coins);
    writeStored(STORAGE_DAILY_SPIN_DATE, today);
    writeStored(STORAGE_DAILY_SPIN_REWARD, String(coins));
    setWalletCoins((prev) => {
      const next = prev + coins;
      writeStored(STORAGE_WALLET_COINS, String(next));
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.resumeGame();
  }, []);

  const handleRestart = useCallback(() => {
    setActiveModal('none');
    engineRef.current?.restartGame();
  }, []);

  const handleGoHome = useCallback(() => {
    setActiveModal('none');
    setCameraMode('close');
    engineRef.current?.setCameraMode('close');
    engineRef.current?.goToHome();
  }, []);

  const handleNextStage = useCallback(() => {
    setActiveModal('none');
    if (hud.mode === 'world_tour') {
      engineRef.current?.startMode('world_tour', { cityId: Math.min(50, hud.cityId + 1) });
    } else if (hud.mode === 'championship') {
      if (hud.championshipRound < 3) {
        const nextRound = hud.championshipRound + 1;
        const roundWorld = nextRound === 2 ? 7 : 28;
        engineRef.current?.startMode('championship', {
          worldId: roundWorld,
          championshipRound: nextRound,
          championshipTournament,
        });
      } else {
        const empty = createEmptyChampionshipTournament();
        setChampionshipTournament(empty);
        setChampionshipRound(1);
        writeStored(STORAGE_CHAMPIONSHIP_TOURNAMENT, JSON.stringify(empty));
        writeStored(STORAGE_CHAMPIONSHIP_ROUND, '1');
        engineRef.current?.startMode('championship', {
          worldId: 1,
          championshipRound: 1,
          championshipTournament: empty,
        });
      }
    } else if (hud.mode === 'career_100') {
      if (hud.careerStage < CAREER_STAGES_PER_WORLD) {
        engineRef.current?.startMode('career_100', {
          worldId: hud.worldId,
          careerStage: hud.careerStage + 1,
        });
      } else {
        engineRef.current?.startMode('career_100', {
          worldId: Math.min(100, hud.worldId + 1),
          careerStage: 1,
        });
      }
    }
  }, [
    hud.mode,
    hud.cityId,
    hud.championshipRound,
    hud.worldId,
    hud.careerStage,
    championshipTournament,
  ]);

  const handleOpenModeStages = useCallback(() => {
    if (hud.mode === 'world_tour' || hud.mode === 'endless') {
      setActiveModal('world_tour');
    } else if (hud.mode === 'championship') {
      setActiveModal('championship');
    } else {
      setActiveModal('career_100');
    }
  }, [hud.mode]);

  const handleCompleteActionParkour = useCallback((locId: number, coinsEarned: number) => {
    setClearedParkourLocs((prev) => {
      if (prev.includes(locId)) return prev;
      const next = [...prev, locId].sort((a, b) => a - b);
      try {
        window.localStorage.setItem(STORAGE_PARKOUR_CLEARED_LOCS, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    if (coinsEarned > 0) {
      setWalletCoins((prev) => {
        const next = prev + Math.floor(coinsEarned);
        try {
          window.localStorage.setItem(STORAGE_WALLET_COINS, String(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || loadingVisible || pendingStart || actionParkourLocId !== null) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const engine = engineRef.current;
      if (!engine) return;

      if (activeModal !== 'none') {
        if (e.code === 'Escape') {
          e.preventDefault();
          setActiveModal('none');
        }
        return;
      }

      const phase = engine.getPhase();

      if (phase === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          if (isWorldTourUnlocked) {
            setActiveModal('world_tour');
          } else {
            setActiveModal('career_100');
          }
        }
        return;
      }

      if (phase === 'victory' || phase === 'captured') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          engine.restartGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (phase === 'playing') engine.pauseGame();
        else if (phase === 'paused') engine.resumeGame();
        return;
      }

      if (phase !== 'playing') return;

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          engine.triggerLeft();
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          engine.triggerRight();
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          engine.triggerJump();
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
        case 'KeyE':
          e.preventDefault();
          engine.triggerDoubleJump();
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          engine.triggerSlide();
          break;
        case 'KeyF':
        case 'KeyQ':
        case 'KeyX':
          e.preventDefault();
          engine.triggerUseItem();
          break;
        case 'KeyC':
          handleToggleCamera();
          break;
        case 'KeyM':
          handleToggleAudio();
          break;
        case 'KeyR':
          engine.restartGame();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleCamera, handleToggleAudio, activeModal, loadingVisible, pendingStart, isWorldTourUnlocked, actionParkourLocId]);

  const pauseStageLabel =
    hud.mode === 'world_tour'
      ? `${hud.cityFlag} #${hud.cityId} ${hud.cityName}`
      : hud.mode === 'endless'
        ? `Endless · ${hud.endlessDistance}m`
        : hud.mode === 'career_100'
          ? `W${hud.worldId}·S${hud.careerStage}`
          : `Champ R${hud.championshipRound}`;

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#64ccf5]">
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-mount"
        className="w-full h-full game-canvas-surface"
      />

      {actionParkourLocId === null && hud.phase === 'title' && activeModal === 'none' && (
        <TitleScreen
          walletCoins={walletCoins}
          totalWorldTourStars={totalWorldTourStars}
          unlockedWorldTourCity={effectiveUnlockedWorldTourCity}
          championshipRound={championshipRound}
          championshipCups={championshipCups}
          careerUnlockedWorld={effectiveCareerUnlockedWorld}
          careerClearedStages={effectiveCareerClearedStages}
          parkourClearedCount={clearedParkourLocs.length}
          bestEndlessScore={bestEndlessScore}
          bestEndlessDistance={bestEndlessDistance}
          equippedSkinName={getSkinById(equippedSkin).name}
          muted={audioSettings.muted}
          dailyRewardAvailable={dailyRewardAvailable}
          activeIndex={activeLobbyCard}
          onChangeActiveIndex={setActiveLobbyCard}
          onToggleAudio={handleToggleAudio}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenWorldTour={() => setActiveModal('world_tour')}
          onOpenChampionship={() => setActiveModal('championship')}
          onOpenCareer100={() => setActiveModal('career_100')}
          onStartEndless={handleStartEndless}
          onOpenSkinShop={() => setActiveModal('skin_shop')}
          onOpenDailyReward={() => setActiveModal('daily_reward')}
          worldTourUnlocked={isWorldTourUnlocked}
          championshipUnlocked={isChampionshipUnlocked}
          worldTourUnlockCost={WORLD_TOUR_UNLOCK_COST}
          championshipUnlockCost={CHAMPIONSHIP_UNLOCK_COST}
          onUnlockWorldTour={handleUnlockWorldTour}
          onUnlockChampionship={handleUnlockChampionship}
        />
      )}

      {actionParkourLocId === null &&
        (hud.phase === 'intro' ||
          hud.phase === 'countdown' ||
          hud.phase === 'playing' ||
          hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          progressFillRef={progressFillRef}
          cameraMode={cameraMode}
          muted={audioSettings.muted}
          showOnScreenButtons={showOnScreenButtons}
          onToggleCamera={handleToggleCamera}
          onToggleAudio={handleToggleAudio}
          onPause={handlePause}
          onLeft={() => engineRef.current?.triggerLeft()}
          onRight={() => engineRef.current?.triggerRight()}
          onSlide={() => engineRef.current?.triggerSlide()}
          onJump={() => engineRef.current?.triggerJump()}
          onDoubleJump={() => engineRef.current?.triggerDoubleJump()}
          onUseItem={() => engineRef.current?.triggerUseItem()}
        />
      )}

      {hud.phase === 'paused' && activeModal === 'none' && (
        <PauseSettingsModal
          mode={hud.mode}
          stageLabel={pauseStageLabel}
          audioSettings={audioSettings}
          graphicsQuality={graphicsQuality}
          showOnScreenButtons={showOnScreenButtons}
          onChangeAudio={handleChangeAudio}
          onChangeQuality={handleChangeQuality}
          onToggleOnScreenButtons={handleToggleOnScreenButtons}
          onOpenStageSelect={handleOpenModeStages}
          onFinishEndless={() => engineRef.current?.finishEndlessRun()}
          onResume={handleResume}
          onRestart={handleRestart}
          onGoHome={handleGoHome}
        />
      )}

      {hud.phase === 'captured' && activeModal === 'none' && (
        <CapturedModal
          hud={hud}
          onRetry={handleRestart}
          onOpenStages={handleOpenModeStages}
          onGoHome={handleGoHome}
        />
      )}

      {hud.phase === 'victory' && activeModal === 'none' && (
        <VictoryModal
          hud={hud}
          walletCoins={walletCoins}
          onPlayAgain={handleRestart}
          onNextStage={handleNextStage}
          onOpenStageSelect={handleOpenModeStages}
          onGoHome={handleGoHome}
        />
      )}

      {activeModal === 'world_tour' && (
        <WorldTourModal
          unlockedCity={effectiveUnlockedWorldTourCity}
          cityStars={worldTourStars}
          walletCoins={walletCoins}
          onPlayCity={handlePlayWorldTourCity}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'championship' && (
        <ChampionshipModal
          currentRound={championshipRound}
          cupsWon={championshipCups}
          overallStandings={championshipModalOverall}
          onStartRound={handleStartChampionshipRound}
          onResetTournament={handleResetChampionshipTournament}
          previewUnlockAll={previewUnlockAll}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'career_100' && actionParkourLocId === null && (
        <ParkourLocationsModal
          walletCoins={walletCoins}
          clearedLocations={clearedParkourLocs}
          onPlayLocation={(locId) => {
            setActiveModal('none');
            setActionParkourLocId(locId);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {actionParkourLocId !== null && (
        <ActionParkourView
          locationId={actionParkourLocId}
          audioSettings={audioSettings}
          showOnScreenButtons={showOnScreenButtons}
          onToggleAudio={handleToggleAudio}
          onCompleteLocation={handleCompleteActionParkour}
          onSelectLocation={(locId) => setActionParkourLocId(locId)}
          onOpenLocationsModal={() => {
            setActionParkourLocId(null);
            setActiveModal('career_100');
          }}
          onExitToLobby={() => {
            setActionParkourLocId(null);
            setActiveModal('none');
          }}
        />
      )}

      {activeModal === 'skin_shop' && (
        <SkinShopModal
          walletCoins={walletCoins}
          ownedSkins={effectiveOwnedSkins}
          equippedSkin={equippedSkin}
          onBuySkin={handleBuySkin}
          onEquipSkin={handleEquipSkin}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <LobbySettingsModal
          audioSettings={audioSettings}
          graphicsQuality={graphicsQuality}
          showOnScreenButtons={showOnScreenButtons}
          onChangeAudio={handleChangeAudio}
          onChangeQuality={handleChangeQuality}
          onToggleOnScreenButtons={handleToggleOnScreenButtons}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'daily_reward' && (
        <DailyRewardModal
          walletCoins={walletCoins}
          alreadyClaimedToday={!dailyRewardAvailable}
          lastRewardCoins={dailySpinReward}
          onClaimCoins={handleClaimDailyReward}
          onClose={() => setActiveModal('none')}
        />
      )}

      {pendingStart && (
        <HowToPlayModal
          mode={pendingStart.mode}
          stageLabel={pendingStart.stageLabel}
          onNext={handleConfirmHowToPlayStart}
          onBack={() => setPendingStart(null)}
        />
      )}

      {loadingVisible && (
        <LoadingScreen
          snapshot={loadSnap}
          fadingOut={loadingFading}
          onRetry={handleRetryStartup}
        />
      )}
    </main>
  );
}
