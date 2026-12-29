import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ParkourAudioEngine } from './audio';
import {
  computeBreathingIntervalSec,
  computeExertionLevel,
  getAdventureBiomeForWorld,
  shouldTriggerReelSlowMo,
} from './adventureBiomes';
import { CAREER_WORLDS_100, getCareerWorldConfig } from './careerData';
import {
  type ChampionshipOverallStanding,
  type ChampionshipTournamentState,
  computeChampionshipOverallStandings,
  createEmptyChampionshipTournament,
  overallStandingsToPodiumStandings,
  recordChampionshipRoundResult,
} from './championshipScoring';
import type { RunnerCharacterRig } from './characterMesh';
import {
  createGoldenRelicProp,
  createPovHandsRig,
  createPursuerRig,
  type GoldenRelicHandle,
  type PovHandsRigHandle,
  type PursuerRigHandle,
} from './chaseVisuals';
import { FloatingTextPool, ParticlePool } from './particles';
import { createPointerSwipeTracker, type SwipeAction } from './swipeInput';
import {
  ENDLESS_LOCATION_INTERVAL_SEC,
  JETPACK_DURATION,
  MAGNET_DURATION,
  NITRO_DURATION,
  RUNNER_ROSTER,
  createEmptyInput,
  createInitialRaceState,
  stepRaceSimulation,
  type SimInput,
} from './simulation';
import { SKINS_DATA, getSkinById } from './skinsData';
import { SOLO_CHASE_WORLDS, getSoloChaseWorld } from './soloChaseWorlds';
import { preloadImageAsset, type StartupLoadStep } from './startupLoader';
import { createExplorerCharacter } from './explorerMesh';
import {
  computeChampionshipPodiumLayout,
  createChampionshipPodiumVisuals,
  type ChampionshipPodiumLayout,
  type PodiumVisualsHandle,
} from './podiumCelebration';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildWorldTourTrack, buildWorldTrack, forwardFromYaw, rightFromYaw, sampleSegment } from './trackData';
import type {
  AudioSettings,
  CameraMode,
  CountdownStep,
  GameMode,
  GamePhase,
  GraphicsQuality,
  HudSnapshot,
  PowerUpKind,
  RaceSimState,
  RaceStanding,
  RunnerId,
  TrackData,
  WorldConfig,
  WorldTourCity,
} from './types';
import {
  buildThemedWorld,
  type WorldTourVisualTheme,
  type WorldVisualHandles,
} from './worldBuilder';
import { WORLD_TOUR_50, getWorldTourCity } from './worldTourData';
import { WORLDS_DATA, getWorldConfig } from './worldsData';

export interface GameEngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onProgressBarRef?: (progress01: number) => void;
}

const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3();
const _sunTarget = new THREE.Vector3();

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ParkourGameEngine {
  private container: HTMLElement;
  private callbacks: GameEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  private currentMode: GameMode = 'championship';
  private currentCity: WorldTourCity = getWorldTourCity(1);
  private currentCareerStage = 1;
  private currentChampionshipRound = 1;
  private championshipTournament: ChampionshipTournamentState =
    createEmptyChampionshipTournament();
  private championshipOverall: ChampionshipOverallStanding[] = [];
  private playerSkinId = 'teal_runner';

  private worldConfig: WorldConfig;
  private track!: TrackData;
  private textures!: ProceduralTextureSet;
  private world!: WorldVisualHandles;
  private runnerRigs: Map<RunnerId, RunnerCharacterRig> = new Map();
  private rivalAlphas: Map<RunnerId, number> = new Map();
  private pursuerRig: PursuerRigHandle | null = null;
  private goldenRelic: GoldenRelicHandle | null = null;
  private povHandsRig: PovHandsRigHandle | null = null;
  private podiumVisuals: PodiumVisualsHandle | null = null;
  private podiumLayout: ChampionshipPodiumLayout | null = null;
  private relicOwnerMount: 'none' | 'guard' | 'player' = 'none';
  private particles!: ParticlePool;
  private floatingText!: FloatingTextPool;
  private audio: ParkourAudioEngine;
  private race!: RaceSimState;
  private pendingInput: SimInput = createEmptyInput();

  private cameraMode: CameraMode = 'close';
  private graphicsQuality: GraphicsQuality = 'high';
  private camYaw = 0;
  private camInitialized = false;
  private currentFov = 62;
  private povSlideBlend = 0;
  private camBankRoll = 0;
  private camLandSpring = 0;
  private camLandVel = 0;
  private wasPlayerGrounded = true;
  private coinViewScale = 1.0;
  private trailTimer = 0;
  private doubleJumpTrailTimer = 0;
  private confettiTimer = 0;
  private acrobaticFatigue = 0;
  private breathTimer = 0.28;
  private breathInhaleNext = true;
  private reelTimeScale = 1;
  private reelSlowMoTimer = 0;
  private reelSlowMoCooldown = 0;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private lastHudPush = 0;
  private lastPushedCoins = -1;
  private lastPushedRank = -1;
  private lastPushedPhase: GamePhase = 'title';
  private lastPushedCountdownStep: CountdownStep = null;
  private lastPushedRespawning = false;
  private lastPushedTurn: 'left' | 'right' | null = null;
  private lastPushedItem: PowerUpKind | null = null;
  private lastPushedShield = false;
  private lastPushedCallout: string | null = null;
  private lastPushedStumbling = false;
  private lastPushedDangerBucket = -1;
  private hitFlashSeq = 0;
  private lastPushedHitFlashSeq = 0;
  private lastRewardCoins = 0;

  private pointerTracker = createPointerSwipeTracker();
  private resizeObserver: ResizeObserver | null = null;
  private rendererReady = false;
  private loopStarted = false;
  private phaseBeforePause: 'intro' | 'countdown' | 'playing' = 'playing';

  constructor(
    container: HTMLElement,
    callbacks: GameEngineCallbacks,
    autostart: boolean,
    initialWorldId = 1,
    initialSkinId = 'teal_runner',
    deferInit = false,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.audio = new ParkourAudioEngine();
    this.playerSkinId = initialSkinId;
    this.worldConfig = getWorldConfig(initialWorldId);

    if (!deferInit) {
      this.initRendererAndLighting();
      this.particles = new ParticlePool();
      this.scene.add(this.particles.mesh);
      this.floatingText = new FloatingTextPool();
      this.scene.add(this.floatingText.group);
      this.buildWorldAndRunners(initialWorldId, autostart ? 'countdown' : 'title');
      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }
      this.startRenderLoop();
    }

    if (
      typeof window !== 'undefined' &&
      (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV
    ) {
      (window as unknown as Record<string, unknown>).__parkourEngine = this;
    }
  }

  public debugFinishChampionshipRace(): void {
    if (!this.race || this.race.mode !== 'championship' || this.track.segments.length === 0) return;
    if (this.race.phase === 'countdown') {
      this.race.phase = 'playing';
      this.race.countdownStep = null;
    }
    const finSeg = this.track.segments[this.track.segments.length - 1];
    this.race.player.segmentIndex = finSeg.index;
    this.race.player.localS = 14.5;
    this.race.player.globalS = finSeg.sStart + 14.5;
    const events = stepRaceSimulation(this.race, this.track, createEmptyInput(), 0.05);
    this.handleEvents(events);
    this.updateCamera(0.016, true);
    this.pushHudSnapshot(true);
    this.renderer.render(this.scene, this.camera);
  }

  private initRendererAndLighting(): void {
    if (this.rendererReady) return;
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      this.scene.environmentIntensity = 0.68;
      pmrem.dispose();
    } catch {
      // Fall back gracefully to HemisphereLight + DirectionalLight when PMREM targets are unsupported
      this.scene.environment = null;
    }

    const rect = this.container.getBoundingClientRect();
    const aspect = Math.max(
      0.4,
      (rect.width || window.innerWidth) / Math.max(1, rect.height || window.innerHeight),
    );
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.12, 520);
    this.scene.add(this.camera);
    this.renderer.setSize(
      rect.width || window.innerWidth,
      rect.height || window.innerHeight,
      false,
    );

    this.hemiLight = new THREE.HemisphereLight(0x87dcff, 0xf2b587, 0.98);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d4, 2.05);
    this.sunLight.position.set(28, 48, 24);
    this.sunLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 120;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.85);
    this.rimLight.position.set(-22, 22, -32);
    this.scene.add(this.rimLight);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('pointerup', this.handleWindowPointerUp);
    window.addEventListener('pointercancel', this.handlePointerCancel);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.classList.add('game-canvas-surface');
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.rendererReady = true;
  }

  private startRenderLoop(): void {
    if (this.loopStarted || this.disposed) return;
    this.loopStarted = true;
    this.pushHudSnapshot(true);
    this.lastTimestamp = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  /**
   * Builds real staged startup loading steps (10% -> 25% -> 50% -> 75% -> 90% -> 100%)
   * that progressively load WebGL lighting, world/level data, procedural textures & audio,
   * 3D rooftop level meshes, 3D human athlete models, and compiled GPU shaders before
   * revealing the main menu (never fake progress!).
   */
  public getStartupLoadSteps(opts: {
    autostart: boolean;
    mode?: GameMode | null;
    cityId?: number;
    worldId?: number;
    careerStage?: number;
    splashArtworkUrl?: string;
  }): StartupLoadStep[] {
    const mode: GameMode = opts.autostart && opts.mode ? opts.mode : 'championship';
    const startPhase: GamePhase = !opts.autostart
      ? 'title'
      : mode === 'career_100'
        ? 'intro'
        : 'countdown';
    const targetWorldId =
      mode === 'world_tour' || mode === 'endless'
        ? (opts.cityId ?? 1)
        : (opts.worldId ?? 1);
    const careerStage = opts.careerStage ?? 1;

    let resolvedConfig: WorldConfig = getWorldConfig(1);
    let tourTheme: WorldTourVisualTheme | undefined;

    return [
      {
        id: 'renderer',
        label: 'Initializing 3D graphics & lighting...',
        targetPercent: 10,
        run: async () => {
          if (opts.splashArtworkUrl) {
            await preloadImageAsset(opts.splashArtworkUrl, 450);
          }
          this.initRendererAndLighting();
        },
      },
      {
        id: 'worlds_levels',
        label: 'Loading worlds & parkour courses...',
        targetPercent: 25,
        run: () => {
          // Verify essential world, city, skin & solo-chase catalogs are ready in memory
          if (
            WORLDS_DATA.length === 0 ||
            WORLD_TOUR_50.length === 0 ||
            CAREER_WORLDS_100.length === 0 ||
            SOLO_CHASE_WORLDS.length === 0 ||
            SKINS_DATA.length === 0
          ) {
            throw new Error('World data failed to initialize.');
          }
          this.currentMode = mode;
          this.currentCareerStage = careerStage;
          this.currentChampionshipRound = 1;

          if (mode === 'world_tour' || mode === 'endless') {
            const city = getWorldTourCity(targetWorldId);
            this.currentCity = city;
            resolvedConfig = city.worldConfig;
            tourTheme = {
              trainColor: city.trainColor,
              trainAccent: city.trainAccent,
              landmarkType: city.landmarkType,
            };
            this.track = buildWorldTourTrack(city.id, { endless: mode === 'endless' });
          } else if (mode === 'career_100') {
            resolvedConfig = getCareerWorldConfig(targetWorldId, careerStage);
            this.track = buildWorldTrack(targetWorldId, careerStage, true);
          } else {
            resolvedConfig = getWorldConfig(targetWorldId);
            this.track = buildWorldTrack(targetWorldId, 1, false);
          }
        },
      },
      {
        id: 'textures_audio',
        label: 'Building rooftop textures & sound engine...',
        targetPercent: 50,
        run: () => {
          this.worldConfig = resolvedConfig;
          this.scene.background = new THREE.Color(this.worldConfig.fogColor);
          this.scene.fog = new THREE.Fog(this.worldConfig.fogColor, 118, 360);
          this.hemiLight.color.setHex(this.worldConfig.hemiSky);
          this.hemiLight.groundColor.setHex(this.worldConfig.hemiGround);
          this.hemiLight.intensity = Math.max(1.05, this.worldConfig.hemiIntensity * 1.12);
          this.sunLight.color.setHex(this.worldConfig.sunColor);
          this.sunLight.intensity = Math.max(1.55, this.worldConfig.sunIntensity * 1.15);
          this.rimLight.color
            .set(this.worldConfig.accentHex)
            .lerp(new THREE.Color(0xffffff), 0.25);
          this.rimLight.intensity = 0.85;

          if (this.textures) this.textures.dispose();
          this.textures = createProceduralTextures(
            this.renderer.capabilities.getMaxAnisotropy(),
            this.worldConfig,
            Boolean(this.track.isSoloParkour),
          );
          if (!this.particles) {
            this.particles = new ParticlePool();
            this.scene.add(this.particles.mesh);
          }
          if (!this.floatingText) {
            this.floatingText = new FloatingTextPool();
            this.scene.add(this.floatingText.group);
          }
        },
      },
      {
        id: 'level_geometry',
        label: 'Constructing 3D rooftop skyline...',
        targetPercent: 75,
        run: () => {
          if (this.world) {
            this.scene.remove(this.world.worldGroup);
            this.world.dispose();
          }
          this.world = buildThemedWorld(this.track, this.textures, this.worldConfig, tourTheme);
          this.world.sceneryGroup.visible = this.graphicsQuality !== 'low';
          this.scene.add(this.world.worldGroup);
        },
      },
      {
        id: 'characters_shaders',
        label: 'Loading 3D runners & compiling shaders...',
        targetPercent: 90,
        run: () => {
          this.populateRunnersAndChase(targetWorldId, startPhase, mode);
          if (!this.isSoftwareGl) {
            try {
              this.renderer.compile(this.scene, this.camera);
            } catch {
              // Shader precompilation is an optimization; render() will compile lazily if needed
            }
          }
          this.renderer.render(this.scene, this.camera);
        },
      },
      {
        id: 'finalize',
        label: 'Finalizing startup...',
        targetPercent: 100,
        run: () => {
          this.startRenderLoop();
          // Lazily warm non-essential world track metadata in idle background without blocking startup
          const warmBackground = () => {
            if (this.disposed) return;
            getWorldTourCity(2);
            getSoloChaseWorld(1);
          };
          if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
            (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(
              warmBackground,
            );
          } else {
            setTimeout(warmBackground, 600);
          }
        },
      },
    ];
  }

  private rebuildEnvironmentVisuals(
    config: WorldConfig,
    tourTheme?: WorldTourVisualTheme,
  ): void {
    if (this.world) {
      this.scene.remove(this.world.worldGroup);
      this.world.dispose();
    }
    if (this.textures) {
      this.textures.dispose();
    }

    this.worldConfig = config;
    this.scene.background = new THREE.Color(this.worldConfig.fogColor);
    this.scene.fog = new THREE.Fog(this.worldConfig.fogColor, 118, 360);
    this.hemiLight.color.setHex(this.worldConfig.hemiSky);
    this.hemiLight.groundColor.setHex(this.worldConfig.hemiGround);
    this.hemiLight.intensity = Math.max(1.05, this.worldConfig.hemiIntensity * 1.12);
    this.sunLight.color.setHex(this.worldConfig.sunColor);
    this.sunLight.intensity = Math.max(1.55, this.worldConfig.sunIntensity * 1.15);
    this.rimLight.color
      .set(this.worldConfig.accentHex)
      .lerp(new THREE.Color(0xffffff), 0.25);
    this.rimLight.intensity = 0.85;

    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy(),
      this.worldConfig,
      Boolean(this.track.isSoloParkour),
    );
    this.world = buildThemedWorld(this.track, this.textures, this.worldConfig, tourTheme);
    this.world.sceneryGroup.visible = this.graphicsQuality !== 'low';
    this.scene.add(this.world.worldGroup);
  }

  private disposeChaseVisuals(): void {
    if (this.goldenRelic) {
      this.goldenRelic.group.removeFromParent();
      this.goldenRelic.dispose();
      this.goldenRelic = null;
    }
    if (this.pursuerRig) {
      this.scene.remove(this.pursuerRig.root);
      this.pursuerRig.dispose();
      this.pursuerRig = null;
    }
    if (this.povHandsRig) {
      this.camera.remove(this.povHandsRig.root);
      this.povHandsRig.dispose();
      this.povHandsRig = null;
    }
    this.relicOwnerMount = 'none';
  }

  private disposePodiumVisuals(): void {
    if (this.podiumVisuals) {
      this.scene?.remove(this.podiumVisuals.root);
      this.podiumVisuals.dispose();
      this.podiumVisuals = null;
    }
    this.podiumLayout = null;
    this.runnerRigs.forEach((rig) => {
      rig.setPodiumCelebration?.('none');
      rig.root.visible = true;
    });
  }

  private setupChampionshipPodium(podiumStandings?: RaceStanding[]): void {
    this.disposePodiumVisuals();
    if (this.race.mode !== 'championship' || this.track.segments.length === 0) return;

    const finSeg = this.track.segments[this.track.segments.length - 1];
    const podiumS = Math.min(finSeg.length - 4.0, 25.5);
    const podiumPose = sampleSegment(finSeg, podiumS, 0);

    const visuals = createChampionshipPodiumVisuals();
    visuals.root.position.set(podiumPose.x, podiumPose.y, podiumPose.z);
    visuals.root.rotation.y = podiumPose.yaw;
    this.scene.add(visuals.root);
    this.podiumVisuals = visuals;

    const layout = computeChampionshipPodiumLayout(
      podiumPose,
      podiumStandings && podiumStandings.length > 0 ? podiumStandings : this.race.standings,
    );
    this.podiumLayout = layout;

    for (const slot of layout.slots) {
      const runner = this.race.runners.find((r) => r.id === slot.runnerId);
      const rig = this.runnerRigs.get(slot.runnerId);
      if (runner) {
        runner.worldX = slot.worldX;
        runner.worldZ = slot.worldZ;
        runner.y = slot.stepHeight;
        runner.worldY = finSeg.startPos.y + slot.stepHeight;
        runner.yaw = slot.yaw;
        runner.lateralVelocity = 0;
        runner.turnBank = 0;
        runner.slideTimer = 0;
        runner.flipProgress = 0;
        runner.grounded = true;
        runner.overGap = false;
        runner.respawnTimer = 0;
        runner.nitroTimer = 0;
        runner.boostTimer = 0;
        runner.jetpackTimer = 0;
        runner.magnetTimer = 0;
        runner.shieldActive = false;
        runner.frozenTimer = 0;
        runner.stunTimer = 0;
        runner.slimeSlowTimer = 0;
      }
      if (rig) {
        rig.setOcclusionOpacity?.(1.0);
        rig.root.visible = true;
        rig.setPodiumCelebration?.(slot.role);
        if (runner) {
          rig.update(runner, 'victory', 0.016, this.elapsed);
        }
      }
    }

    for (const hiddenId of layout.hiddenRunnerIds) {
      const rig = this.runnerRigs.get(hiddenId);
      if (rig) {
        rig.setPodiumCelebration?.('none');
        rig.root.visible = false;
      }
    }
  }

  private syncGoldenRelicMount(): void {
    if (!this.goldenRelic || !this.race?.chase) return;
    const desired = this.race.chase.relicHeldBy;
    if (desired === this.relicOwnerMount) return;

    this.goldenRelic.group.removeFromParent();
    if (desired === 'guard' && this.pursuerRig) {
      this.pursuerRig.rightHandMount.add(this.goldenRelic.group);
      this.goldenRelic.group.position.set(0, 0, -0.02);
      this.goldenRelic.group.rotation.set(0.35, 0, 0);
      this.relicOwnerMount = 'guard';
    } else if (desired === 'player') {
      const pRig = this.runnerRigs.get('player');
      if (pRig?.rightHandPivot) {
        pRig.rightHandPivot.add(this.goldenRelic.group);
        this.goldenRelic.group.position.set(0, -0.09, -0.05);
        this.goldenRelic.group.rotation.set(0.45, 0.2, 0);
        this.relicOwnerMount = 'player';
      }
    }
  }

  private syncPovVisibility(): void {
    const phase = this.race?.phase;
    const isPovPhase = phase === 'playing' || phase === 'paused';
    const usePov = this.cameraMode === 'pov' && isPovPhase;
    const isSliding = (this.race?.player?.slideTimer ?? 0) > 0;
    const showFullBodyForSlide = isSliding || this.povSlideBlend > 0.18;

    const playerRig = this.runnerRigs.get('player');
    if (playerRig) {
      playerRig.root.visible = !usePov || showFullBodyForSlide;
    }
    if (this.povHandsRig) {
      this.povHandsRig.root.visible = usePov && !showFullBodyForSlide;
    }
  }

  private buildWorldAndRunners(
    worldId: number,
    phase: GamePhase,
    mode: GameMode = this.currentMode,
    opts?: { cityId?: number; careerStage?: number; championshipRound?: number },
  ): void {
    this.currentMode = mode;
    this.currentCareerStage = opts?.careerStage ?? 1;
    this.currentChampionshipRound = opts?.championshipRound ?? 1;
    const cityId = opts?.cityId ?? worldId;

    let resolvedConfig: WorldConfig;
    let tourTheme: WorldTourVisualTheme | undefined;

    if (mode === 'world_tour' || mode === 'endless') {
      const city = getWorldTourCity(cityId);
      this.currentCity = city;
      resolvedConfig = city.worldConfig;
      tourTheme = {
        trainColor: city.trainColor,
        trainAccent: city.trainAccent,
        landmarkType: city.landmarkType,
      };
      this.track = buildWorldTourTrack(city.id, { endless: mode === 'endless' });
    } else if (mode === 'career_100') {
      resolvedConfig = getCareerWorldConfig(worldId, this.currentCareerStage);
      this.track = buildWorldTrack(worldId, this.currentCareerStage, true);
    } else {
      resolvedConfig = getWorldConfig(worldId);
      this.track = buildWorldTrack(worldId, this.currentChampionshipRound, false);
    }

    this.disposeChaseVisuals();
    this.disposePodiumVisuals();

    // Dispose old runner rigs before swapping textures so shadows stay fresh
    if (this.runnerRigs.size > 0) {
      this.runnerRigs.forEach((rig) => {
        this.scene.remove(rig.root);
        rig.dispose();
      });
      this.runnerRigs.clear();
    }

    this.rebuildEnvironmentVisuals(resolvedConfig, tourTheme);
    this.populateRunnersAndChase(worldId, phase, mode);
  }

  private populateRunnersAndChase(worldId: number, phase: GamePhase, mode: GameMode): void {
    this.disposeChaseVisuals();
    this.disposePodiumVisuals();

    if (this.runnerRigs.size > 0) {
      this.runnerRigs.forEach((rig) => {
        this.scene.remove(rig.root);
        rig.dispose();
      });
      this.runnerRigs.clear();
    }

    const racerCount =
      phase === 'title'
        ? 4
        : mode === 'world_tour' || mode === 'championship'
          ? 4
          : 1;
    this.rivalAlphas.clear();
    const playerSkin = getSkinById(this.playerSkinId);

    const adventureBiome = getAdventureBiomeForWorld(worldId);
    const scarfHex = mode === 'career_100' ? adventureBiome.scarfColor : 0xd93829;
    const useDefaultExplorerPalette = mode === 'career_100' || this.playerSkinId === 'teal_runner';

    const playerMotionCallbacks = {
      onFootstep: (side: 'left' | 'right', speedRatio: number) => {
        this.audio.playBootFootstep(side === 'right', speedRatio);
        if (this.race?.player) {
          const p = this.race.player;
          const sideOff = side === 'left' ? -0.14 : 0.14;
          const rx = Math.cos(p.yaw) * sideOff;
          const rz = -Math.sin(p.yaw) * sideOff;
          this.particles.emitBurst(
            p.worldX + rx,
            p.worldY + 0.06,
            p.worldZ + rz,
            3,
            0xd6cbb8,
            1.9,
            0.55,
            6.5,
          );
        }
      },
      onSlideDust: () => {
        if (this.race?.player) {
          const p = this.race.player;
          this.particles.emitBurst(
            p.worldX,
            p.worldY + 0.09,
            p.worldZ,
            4,
            0xd6cbb8,
            2.8,
            0.75,
            6.0,
          );
        }
      },
    };

    for (let i = 0; i < racerCount; i++) {
      const roster = RUNNER_ROSTER[i];
      const rig = createExplorerCharacter(
        this.textures.contactShadow,
        scarfHex,
        roster.isPlayer ? playerMotionCallbacks : undefined,
        {
          runnerId: roster.id,
          style: roster.isPlayer ? playerSkin.style : undefined,
          useDefaultExplorerPalette: roster.isPlayer ? useDefaultExplorerPalette : false,
          casualOutdoorSolo: roster.isPlayer && mode === 'career_100',
          showPlayerIndicator: roster.isPlayer && racerCount > 1,
        },
      );
      this.runnerRigs.set(roster.id, rig);
      this.scene.add(rig.root);
    }

    this.race = createInitialRaceState(this.track, phase, racerCount, {
      mode: phase === 'title' ? 'championship' : mode,
      cityId: this.currentCity.id,
      careerStage: this.currentCareerStage,
      championshipRound: this.currentChampionshipRound,
    });

    // Instantiate per-world Chaser & Snatched Item for Solo Parkour
    const soloWorld = mode === 'career_100' ? getSoloChaseWorld(worldId) : undefined;
    if (mode === 'career_100' && phase !== 'title' && this.race.chase && soloWorld) {
      this.pursuerRig = createPursuerRig(
        this.textures.contactShadow,
        {
          onFootstep: (side, proximity01) => {
            this.audio.playPursuerFootstep(proximity01, side === 'right');
          },
        },
        soloWorld.chaserTheme,
      );
      this.scene.add(this.pursuerRig.root);
      this.goldenRelic = createGoldenRelicProp(1.06, soloWorld);
      this.syncGoldenRelicMount();
      this.pursuerRig.update(this.race.chase, this.race.phase, 0.016, this.elapsed);
    }

    // Create First-Person POV Hands Rig for EVERY game mode (matched to player matte-white runner)
    if (phase !== 'title') {
      this.povHandsRig = createPovHandsRig(soloWorld, playerSkin.style.topColor);
      this.camera.add(this.povHandsRig.root);
    }

    this.lastRewardCoins = 0;
    this.pendingInput = createEmptyInput();
    this.camYaw = this.race.player.yaw;
    this.camInitialized = false;
    this.povSlideBlend = 0;
    this.camBankRoll = 0;
    this.camLandSpring = 0;
    this.camLandVel = 0;
    this.wasPlayerGrounded = true;
    this.coinViewScale = this.cameraMode === 'pov' ? 0.48 : 1.0;
    this.confettiTimer = 0;
    this.acrobaticFatigue = 0;
    this.breathTimer = 0.25;
    this.breathInhaleNext = true;
    this.reelTimeScale = 1;
    this.reelSlowMoTimer = 0;
    this.reelSlowMoCooldown = 0;

    for (const r of this.race.runners) {
      this.runnerRigs.get(r.id)?.update(r, this.race.phase, 0.016, this.elapsed);
    }
    this.syncPovVisibility();
    this.updateCamera(1.0, true);
    this.syncBodyState();
  }

  public loadWorld(worldId: number, startImmediately = true): void {
    this.audio.unlock();
    this.audio.stopMusic();
    const targetMode: GameMode = this.currentMode === 'career_100' ? 'career_100' : 'championship';
    const startPhase: GamePhase = !startImmediately
      ? 'title'
      : targetMode === 'career_100'
        ? 'intro'
        : 'countdown';
    this.buildWorldAndRunners(worldId, startPhase, targetMode);
    this.pushHudSnapshot(true);
    this.renderer.render(this.scene, this.camera);
  }

  public setChampionshipTournament(tournament: ChampionshipTournamentState): void {
    this.championshipTournament = tournament;
    this.championshipOverall = computeChampionshipOverallStandings(tournament);
  }

  public startMode(
    mode: GameMode,
    opts?: {
      cityId?: number;
      worldId?: number;
      careerStage?: number;
      championshipRound?: number;
      championshipTournament?: ChampionshipTournamentState;
    },
  ): void {
    this.audio.unlock();
    this.audio.stopMusic();
    if (opts?.championshipTournament) {
      this.setChampionshipTournament(opts.championshipTournament);
    } else if (mode === 'championship' && (opts?.championshipRound ?? 1) === 1) {
      this.setChampionshipTournament(createEmptyChampionshipTournament());
    }
    const targetWorldId =
      mode === 'world_tour' || mode === 'endless'
        ? (opts?.cityId ?? 1)
        : (opts?.worldId ?? 1);
    const startPhase: GamePhase = mode === 'career_100' ? 'intro' : 'countdown';
    this.buildWorldAndRunners(targetWorldId, startPhase, mode, opts);
    this.pushHudSnapshot(true);
    this.renderer.render(this.scene, this.camera);
  }

  public setPlayerSkin(skinId: string): void {
    this.playerSkinId = skinId;
    if (!this.textures || !this.race) return;
    const oldRig = this.runnerRigs.get('player');
    if (oldRig) {
      this.scene.remove(oldRig.root);
      oldRig.dispose();
    }
    const adventureBiome = getAdventureBiomeForWorld(this.worldConfig.id);
    const scarfHex = this.currentMode === 'career_100' ? adventureBiome.scarfColor : 0xd93829;
    const newRig = createExplorerCharacter(
      this.textures.contactShadow,
      scarfHex,
      {
        onFootstep: (side, speedRatio) => {
          this.audio.playBootFootstep(side === 'right', speedRatio);
        },
      },
      {
        runnerId: 'player',
        style: getSkinById(skinId).style,
        useDefaultExplorerPalette:
          this.currentMode === 'career_100' || skinId === 'teal_runner',
        casualOutdoorSolo: this.currentMode === 'career_100',
        showPlayerIndicator: this.race.runners.length > 1,
      },
    );
    this.runnerRigs.set('player', newRig);
    this.scene.add(newRig.root);
    if (this.podiumLayout) {
      const playerSlot = this.podiumLayout.slots.find((s) => s.runnerId === 'player');
      if (playerSlot) {
        newRig.setPodiumCelebration?.(playerSlot.role);
        newRig.root.visible = true;
      } else {
        newRig.root.visible = false;
      }
    }
    if (this.relicOwnerMount === 'player') {
      this.relicOwnerMount = 'none';
      this.syncGoldenRelicMount();
    }
    this.syncPovVisibility();
    newRig.update(this.race.player, this.race.phase, 0.016, this.elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  public finishEndlessRun(): void {
    if (this.race.mode !== 'endless') return;
    this.audio.stopMusic();
    this.audio.playVictory();
    const distBonus = Math.floor(this.race.endlessDistance / 20);
    this.lastRewardCoins = distBonus;
    this.race.player.coinCount += distBonus;
    this.race.starsEarned =
      this.race.endlessDistance >= 1200 ? 3 : this.race.endlessDistance >= 500 ? 2 : 1;
    this.race.phase = 'victory';
    this.syncBodyState();
    this.pushHudSnapshot(true);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleContextMenu = (e: Event) => {
    e.preventDefault();
  };

  private handleWindowBlur = () => {
    this.pendingInput = createEmptyInput();
    this.pointerTracker.cancel();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.pendingInput = createEmptyInput();
      this.pointerTracker.cancel();
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private dispatchSwipeAction(action: SwipeAction): void {
    if (!action) return;
    if (action === 'left') this.triggerLeft();
    else if (action === 'right') this.triggerRight();
    else if (action === 'jump') this.triggerJump();
    else if (action === 'double_jump') this.triggerDoubleJump();
    else if (action === 'slide') this.triggerSlide();
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.race.phase !== 'playing') return;
    const started = this.pointerTracker.start(
      e.pointerId,
      e.pointerType,
      e.clientX,
      e.clientY,
      e.button,
    );
    if (!started) return;
    this.audio.unlock();
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore environments where pointer capture is unavailable
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerTracker.isActive() || this.race.phase !== 'playing') return;
    const p = this.race.player;
    const action = this.pointerTracker.move(
      e.pointerId,
      e.clientX,
      e.clientY,
      p.grounded || p.coyoteTimer > 0,
    );
    if (action) {
      this.dispatchSwipeAction(action);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.pointerTracker.getActivePointerId() !== e.pointerId) return;
    if (this.race.phase === 'playing') {
      const p = this.race.player;
      const action = this.pointerTracker.end(
        e.pointerId,
        e.clientX,
        e.clientY,
        p.grounded || p.coyoteTimer > 0,
      );
      this.dispatchSwipeAction(action);
    } else {
      this.pointerTracker.cancel(e.pointerId);
    }
    try {
      if (this.renderer.domElement.hasPointerCapture(e.pointerId)) {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore environments where pointer capture is unavailable
    }
  };

  private handleWindowPointerUp = (e: PointerEvent) => {
    if (this.pointerTracker.getActivePointerId() === e.pointerId) {
      this.handlePointerUp(e);
    }
  };

  private handlePointerCancel = (e: PointerEvent) => {
    this.pointerTracker.cancel(e.pointerId);
  };

  public startGame(): void {
    this.startMode('world_tour', { cityId: this.currentCity.id });
  }

  public pauseGame(): void {
    if (
      this.race.phase !== 'playing' &&
      this.race.phase !== 'countdown' &&
      this.race.phase !== 'intro'
    ) {
      return;
    }
    this.phaseBeforePause = this.race.phase;
    this.race.phase = 'paused';
    this.pendingInput = createEmptyInput();
    this.pointerTracker.cancel();
    this.audio.stopMusic();
    this.syncBodyState();
    this.pushHudSnapshot(true);
  }

  public resumeGame(): void {
    if (this.race.phase !== 'paused') return;
    this.audio.unlock();
    this.race.phase = this.phaseBeforePause;
    this.pendingInput = createEmptyInput();
    this.lastTimestamp = performance.now();
    if (this.race.phase === 'playing') {
      this.audio.startMusic();
    }
    this.syncBodyState();
    this.pushHudSnapshot(true);
  }

  public restartGame(): void {
    this.audio.unlock();
    this.audio.stopMusic();
    const startPhase: GamePhase = this.currentMode === 'career_100' ? 'intro' : 'countdown';
    this.buildWorldAndRunners(this.worldConfig.id, startPhase, this.currentMode, {
      cityId: this.currentCity.id,
      careerStage: this.currentCareerStage,
      championshipRound: this.currentChampionshipRound,
    });
    this.pushHudSnapshot(true);
    this.renderer.render(this.scene, this.camera);
  }

  public goToHome(): void {
    this.audio.stopMusic();
    this.buildWorldAndRunners(1, 'title', 'championship');
    this.pushHudSnapshot(true);
    this.renderer.render(this.scene, this.camera);
  }

  public triggerLeft(): void {
    this.audio.unlock();
    if (this.race.phase === 'playing') this.pendingInput.leftJustPressed = true;
  }

  public triggerRight(): void {
    this.audio.unlock();
    if (this.race.phase === 'playing') this.pendingInput.rightJustPressed = true;
  }

  public triggerJump(): void {
    this.audio.unlock();
    if (this.race.phase === 'playing') this.pendingInput.jumpJustPressed = true;
  }

  public triggerDoubleJump(): void {
    this.audio.unlock();
    if (this.race.phase === 'playing') this.pendingInput.doubleJumpJustPressed = true;
  }

  public triggerSlide(): void {
    this.audio.unlock();
    if (this.race.phase === 'playing') this.pendingInput.slideJustPressed = true;
  }

  public triggerUseItem(): void {
    this.audio.unlock();
    if (this.race.phase === 'playing') this.pendingInput.useItemJustPressed = true;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.syncPovVisibility();
    this.syncBodyState();
  }

  public setAudioSettings(settings: AudioSettings): void {
    this.audio.updateSettings(settings);
  }

  public playWorldUnlock(): void {
    this.audio.unlock();
    this.audio.playWorldUnlock();
  }

  public playErrorBuzz(): void {
    this.audio.unlock();
    this.audio.playErrorBuzz();
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    if (!this.isSoftwareGl) {
      const maxDpr = window.devicePixelRatio || 1;
      const dpr =
        quality === 'high'
          ? Math.min(maxDpr, 2)
          : quality === 'medium'
            ? Math.min(maxDpr, 1.35)
            : 1;
      this.renderer.setPixelRatio(dpr);
      const enableShadows = quality !== 'low';
      this.renderer.shadowMap.enabled = enableShadows;
      this.sunLight.castShadow = enableShadows;
    }
    this.world.sceneryGroup.visible = quality !== 'low';
    this.handleResize();
  }

  public getPhase(): GamePhase {
    return this.race.phase;
  }

  public getWorldId(): number {
    return this.worldConfig.id;
  }

  private syncBodyState(): void {
    if (typeof document === 'undefined') return;
    const mapped =
      this.race.phase === 'victory' || this.race.phase === 'captured'
        ? 'gameover'
        : this.race.phase;
    document.body.dataset.state = mapped;
    document.body.dataset.phase = this.race.phase;
    document.body.dataset.world = String(this.worldConfig.id);
    document.body.dataset.camera = this.cameraMode;
  }

  private getActiveEffect(): HudSnapshot['activeEffect'] {
    const p = this.race.player;
    if (p.nitroTimer > 0) return { kind: 'nitro', remaining: p.nitroTimer, duration: NITRO_DURATION };
    if (p.jetpackTimer > 0) return { kind: 'jetpack', remaining: p.jetpackTimer, duration: JETPACK_DURATION };
    if (p.magnetTimer > 0) return { kind: 'magnet', remaining: p.magnetTimer, duration: MAGNET_DURATION };
    return null;
  }

  private pushHudSnapshot(force = false): void {
    const p = this.race.player;
    const chase = this.race.chase;
    const respawning = p.respawnTimer > 0 && !(chase && chase.stumbleTimer > 0);
    const boostActive = p.boostTimer > 0 || p.nitroTimer > 0;
    const stumbling = Boolean(chase && chase.stumbleTimer > 0);
    const dangerBucket = chase ? Math.round(chase.dangerLevel * 10) : 0;

    this.callbacks.onProgressBarRef?.(p.progress);

    const discreteChanged =
      force ||
      p.coinCount !== this.lastPushedCoins ||
      p.rank !== this.lastPushedRank ||
      this.race.phase !== this.lastPushedPhase ||
      this.race.countdownStep !== this.lastPushedCountdownStep ||
      respawning !== this.lastPushedRespawning ||
      p.activeTurnPrompt !== this.lastPushedTurn ||
      p.heldItem !== this.lastPushedItem ||
      p.shieldActive !== this.lastPushedShield ||
      this.race.statusCallout !== this.lastPushedCallout ||
      stumbling !== this.lastPushedStumbling ||
      dangerBucket !== this.lastPushedDangerBucket ||
      this.hitFlashSeq !== this.lastPushedHitFlashSeq;

    const now = performance.now();
    if (!discreteChanged && now - this.lastHudPush < 160) return;

    this.lastHudPush = now;
    this.lastPushedCoins = p.coinCount;
    this.lastPushedRank = p.rank;
    this.lastPushedPhase = this.race.phase;
    this.lastPushedCountdownStep = this.race.countdownStep;
    this.lastPushedRespawning = respawning;
    this.lastPushedTurn = p.activeTurnPrompt;
    this.lastPushedItem = p.heldItem;
    this.lastPushedShield = p.shieldActive;
    this.lastPushedCallout = this.race.statusCallout;
    this.lastPushedStumbling = stumbling;
    this.lastPushedDangerBucket = dangerBucket;
    this.lastPushedHitFlashSeq = this.hitFlashSeq;

    this.callbacks.onHudUpdate({
      mode: this.race.mode,
      worldId: this.worldConfig.id,
      worldName: this.worldConfig.name,
      cityId: this.currentCity.id,
      cityName: this.currentCity.name,
      cityFlag: this.currentCity.flag,
      citySubtitle: this.currentCity.subtitle,
      careerStage: this.currentCareerStage,
      championshipRound: this.currentChampionshipRound,
      phase: this.race.phase,
      countdownStep: this.race.countdownStep,
      progress: p.progress,
      coins: p.coinCount,
      totalCoins: this.track.coins.length,
      respawning,
      activeTurnPrompt: p.activeTurnPrompt,
      boostActive,
      elapsedTime: this.race.elapsedTime,
      respawnCount: p.respawnCount,
      speed: p.speed,
      rank: p.rank,
      totalRunners: this.race.runners.length,
      heldItem: p.heldItem,
      activeEffect: this.getActiveEffect(),
      jetpackRemaining: p.jetpackTimer,
      magnetRemaining: p.magnetTimer,
      shieldActive: p.shieldActive,
      frozen: p.frozenTimer > 0,
      stunned: p.stunTimer > 0,
      slimed: p.slimeSlowTimer > 0,
      statusCallout: this.race.statusCallout,
      standings: this.race.standings,
      championshipOverall: this.championshipOverall,
      rewardCoins: this.lastRewardCoins,
      starsEarned: this.race.starsEarned,
      unlockedNextWorld:
        this.race.phase === 'victory' &&
        (this.race.mode === 'world_tour'
          ? this.currentCity.id < WORLD_TOUR_50.length
          : this.race.mode === 'career_100'
            ? this.currentCareerStage < 10 || this.worldConfig.id < 100
            : this.currentChampionshipRound < 3),
      endlessDistance: Math.floor(this.race.endlessDistance),
      endlessLap: this.race.endlessLap,
      endlessNextLocationIn:
        this.race.mode === 'endless'
          ? Math.max(
              0,
              ENDLESS_LOCATION_INTERVAL_SEC -
                (this.race.elapsedTime % ENDLESS_LOCATION_INTERVAL_SEC),
            )
          : 0,
      chaseActive: Boolean(chase?.active),
      chaseIntroProgress: chase ? Math.min(1, chase.introTimer / Math.max(0.01, chase.introDuration)) : 1,
      chaserGapMeters: chase ? chase.gapMeters : 99,
      chaserDanger: chase ? chase.dangerLevel : 0,
      stumbling,
      capturedReason: chase?.capturedReason ?? this.race.endlessCapturedReason ?? null,
      relicHeldBy: chase?.relicHeldBy ?? 'player',
      chaserName: getSoloChaseWorld(this.worldConfig.id).chaserName,
      snatchItem: getSoloChaseWorld(this.worldConfig.id).snatchItem,
      hitFlashSeq: this.hitFlashSeq,
    });
  }

  private emitConfettiAt(x: number, y: number, z: number): void {
    const colors = [0xfacc15, 0x14b8a6, 0xef4444, 0xec4899, 0x38bdf8, 0xa855f7];
    for (let i = 0; i < 4; i++) {
      const col = colors[(Math.floor(this.elapsed * 10) + i) % colors.length];
      this.particles.emitBurst(
        x + (Math.random() - 0.5) * 4.5,
        y + 2.5 + Math.random() * 1.5,
        z + (Math.random() - 0.5) * 3.0,
        12,
        col,
        6.2,
        1.25,
        4.2,
      );
    }
  }

  private handleEvents(events: ReturnType<typeof stepRaceSimulation>): void {
    const p = this.race.player;
    for (const ev of events) {
      const isPlayer = 'runnerId' in ev ? ev.runnerId === 'player' : false;
      switch (ev.type) {
        case 'coin':
          if (isPlayer) {
            this.audio.playCoin();
            this.particles.emitSparkleBurst(ev.x, ev.y, ev.z);
            this.floatingText?.spawn(ev.x, ev.y + 0.42, ev.z);
          } else {
            this.particles.emitBurst(ev.x, ev.y, ev.z, 5, 0xfacc15, 3.4, 0.85, 5.5);
          }
          break;
        case 'jump':
          if (isPlayer) {
            this.audio.playJump();
            if (this.race.mode === 'career_100') {
              this.audio.playExertionGrunt(false);
              this.acrobaticFatigue = Math.min(0.45, this.acrobaticFatigue + 0.22);
            }
            this.particles.emitBurst(p.worldX, p.worldY + 0.12, p.worldZ, 8, 0xe2e8f0, 3.0, 0.9, 7.5);
            this.particles.emitBurst(p.worldX, p.worldY + 0.15, p.worldZ, 5, 0x5eead4, 3.5, 0.8, 7.0);
          }
          break;
        case 'double_jump':
          if (isPlayer) {
            this.audio.playDoubleJump();
            if (this.race.mode === 'career_100') {
              this.audio.playExertionGrunt(true);
              this.acrobaticFatigue = Math.min(0.45, this.acrobaticFatigue + 0.32);
            }
            this.doubleJumpTrailTimer = 0.32;
            this.particles.emitRingBurst(p.worldX, p.worldY + 0.18, p.worldZ, 14, 0x38bdf8, 0xfef08a, 4.8, 0.95);
          }
          break;
        case 'slide':
          if (isPlayer) {
            this.audio.playSlide();
            if (this.race.mode === 'career_100') {
              this.acrobaticFatigue = Math.min(0.45, this.acrobaticFatigue + 0.16);
            }
            this.particles.emitBurst(p.worldX, p.worldY + 0.15, p.worldZ, 7, 0xfb923c, 3.5, 0.85, 7.0);
          }
          break;
        case 'land':
          if (isPlayer) {
            if (this.race.mode === 'career_100') {
              this.audio.playHeavyLandExhale();
              this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.26);
            } else {
              this.audio.playLand();
            }
            this.particles.emitBurst(p.worldX, p.worldY + 0.08, p.worldZ, 5, 0xe2e8f0, 2.6, 0.75, 9.0);
          }
          break;
        case 'lane_switch':
          if (isPlayer) this.audio.playLaneSwitch();
          break;
        case 'turn_90':
          if (isPlayer) {
            this.audio.playTurn90();
            this.particles.emitBurst(p.worldX, p.worldY + 0.2, p.worldZ, 10, 0xfbbf24, 4.4, 1.0, 7.0);
          }
          break;
        case 'speed_boost':
          if (isPlayer) {
            this.audio.playSpeedBoost();
            this.particles.emitBurst(p.worldX, p.worldY + 0.4, p.worldZ, 12, 0x38bdf8, 5.2, 1.15, 4.0);
          }
          break;
        case 'respawn':
          if (isPlayer) {
            this.audio.playRespawn();
            this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.65);
            this.hitFlashSeq++;
            this.particles.emitBurst(p.worldX, p.worldY + 0.9, p.worldZ, 14, 0xffffff, 5.0, 1.1, 6.0);
          }
          break;
        case 'pickup_item':
          if (isPlayer) this.audio.playPickupItem();
          this.particles.emitBurst(ev.x, ev.y, ev.z, 12, 0xfde047, 5.0, 1.1, 5.0);
          break;
        case 'use_item':
          if (isPlayer) this.audio.playUsePowerUp(ev.item);
          this.particles.emitBurst(
            ev.x,
            ev.y,
            ev.z,
            12,
            ev.item === 'nitro'
              ? 0xf97316
              : ev.item === 'freeze'
                ? 0x38bdf8
                : ev.item === 'slime'
                  ? 0x65a30d
                  : 0xfacc15,
            5.0,
            1.1,
            5.5,
          );
          break;
        case 'shield_block':
          if (isPlayer) this.audio.playShieldBlock();
          this.particles.emitBurst(ev.x, ev.y, ev.z, 16, 0x38bdf8, 6.0, 1.2, 5.0);
          break;
        case 'projectile_hit':
          if (ev.targetId === 'player') {
            this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.72);
            this.hitFlashSeq++;
          }
          if (ev.kind === 'rocket') {
            this.audio.playExplosion();
            this.particles.emitBurst(ev.x, ev.y, ev.z, 20, 0xf97316, 6.8, 1.35, 6.0);
            this.particles.emitBurst(ev.x, ev.y, ev.z, 12, 0xfef08a, 5.4, 1.15, 5.0);
          } else {
            this.audio.playFreezeHit();
            this.particles.emitBurst(ev.x, ev.y, ev.z, 20, 0x7dd3fc, 5.8, 1.2, 6.0);
          }
          break;
        case 'slime_hit':
          if (ev.targetId === 'player') {
            this.audio.playSlimeHit();
            this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.42);
            this.hitFlashSeq++;
          }
          this.particles.emitBurst(ev.x, ev.y, ev.z, 14, 0x84cc16, 4.8, 1.1, 7.5);
          break;
        case 'countdown_tick':
          this.audio.playCountdownBeep(ev.value === 1);
          break;
        case 'race_start':
          this.audio.playRefereeWhistle();
          this.audio.startMusic();
          this.syncBodyState();
          // Launch dust puff under every active runner's shoes simultaneously
          for (const r of this.race.runners) {
            this.particles.emitBurst(r.worldX, r.worldY + 0.14, r.worldZ + 0.32, 10, 0xf1f5f9, 4.2, 0.95, 5.5);
            this.particles.emitBurst(r.worldX, r.worldY + 0.1, r.worldZ + 0.42, 5, 0xfde68a, 3.4, 0.85, 6.5);
          }
          break;
        case 'endless_lap': {
          const nextCityIdx = (this.currentCity.id % WORLD_TOUR_50.length) + 1;
          const nextCity = getWorldTourCity(nextCityIdx);
          this.currentCity = nextCity;
          this.race.cityId = nextCity.id;
          this.race.statusCallout = `${nextCity.flag} ${nextCity.name.toUpperCase()}!`;
          this.race.statusCalloutTimer = 2.0;
          this.rebuildEnvironmentVisuals(nextCity.worldConfig, {
            trainColor: nextCity.trainColor,
            trainAccent: nextCity.trainAccent,
            landmarkType: nextCity.landmarkType,
          });
          this.audio.playSpeedBoost();
          this.emitConfettiAt(p.worldX, p.worldY, p.worldZ);
          this.pushHudSnapshot(true);
          break;
        }
        case 'snatch_relic':
          this.audio.playSnatchWhoosh();
          this.syncGoldenRelicMount();
          this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.25);
          this.particles.emitBurst(ev.x, ev.y, ev.z, 16, 0xfacc15, 5.5, 1.15, 4.5);
          this.particles.emitBurst(ev.x, ev.y, ev.z, 8, 0x38bdf8, 4.6, 1.0, 4.0);
          break;
        case 'guard_shout':
          this.audio.playGuardShoutAlert();
          this.particles.emitBurst(ev.x, ev.y + 0.3, ev.z, 10, 0xef4444, 4.4, 1.0, 4.0);
          break;
        case 'stumble':
          this.audio.playStumbleImpact();
          this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.62);
          this.hitFlashSeq++;
          this.acrobaticFatigue = Math.min(0.55, this.acrobaticFatigue + 0.35);
          this.particles.emitBurst(p.worldX, p.worldY + 0.2, p.worldZ, 12, 0xd6cbb8, 4.6, 1.0, 7.0);
          this.particles.emitBurst(p.worldX, p.worldY + 0.5, p.worldZ, 6, 0xef4444, 4.0, 0.9, 5.0);
          break;
        case 'captured':
          this.audio.stopMusic();
          if (ev.reason === 'crash' || ev.reason === 'train') {
            this.audio.playStumbleImpact();
            this.race.cameraTrauma = Math.max(this.race.cameraTrauma, 0.85);
            this.hitFlashSeq++;
          }
          this.audio.playBustedSting();
          this.syncGoldenRelicMount();
          this.syncPovVisibility();
          this.syncBodyState();
          this.particles.emitBurst(ev.x, ev.y, ev.z, 16, 0xef4444, 5.4, 1.15, 5.0);
          this.pushHudSnapshot(true);
          break;
        case 'chase_escape':
          this.reelSlowMoTimer = 0.55;
          this.particles.emitBurst(ev.x, ev.y + 0.5, ev.z, 18, 0xfacc15, 6.2, 1.2, 4.0);
          break;
        case 'victory':
          this.lastRewardCoins = ev.rewardCoins;
          this.audio.stopMusic();
          this.audio.playVictory();
          if (this.race.mode === 'career_100') {
            this.audio.playRelievedBreath();
          } else if (this.race.mode === 'championship') {
            this.championshipTournament = recordChampionshipRoundResult(
              this.championshipTournament,
              this.currentChampionshipRound,
              this.race.standings,
            );
            this.championshipOverall = computeChampionshipOverallStandings(
              this.championshipTournament,
            );
            const podiumStandings =
              this.currentChampionshipRound >= 3
                ? overallStandingsToPodiumStandings(
                    this.championshipOverall,
                    this.race.standings,
                  )
                : this.race.standings;
            this.setupChampionshipPodium(podiumStandings);
            this.updateCamera(0.016, true);
          }
          this.syncPovVisibility();
          this.syncBodyState();
          if (this.podiumLayout) {
            this.emitConfettiAt(
              this.podiumLayout.centerX,
              this.podiumLayout.centerY + 1.4,
              this.podiumLayout.centerZ,
            );
          } else {
            this.emitConfettiAt(p.worldX, p.worldY, p.worldZ);
          }
          break;
      }
    }
  }

  private updateCamera(dt: number, snap = false): void {
    const isPortrait = this.camera.aspect < 0.85;
    const p = this.race.player;

    if (this.race.phase === 'title') {
      const sway = Math.sin(this.elapsed * 0.55) * 0.7;
      // Frame all 4 human athletes lined up proudly on the extra-wide 5-lane road
      _camDesired.set(
        sway,
        3.25,
        -(isPortrait ? 9.8 : 7.6),
      );
      _camLookTarget.set(0, 1.45, 0.35);
      const targetFov = isPortrait ? 66 : 55;
      this.currentFov += (targetFov - this.currentFov) * (snap ? 1 : 1 - Math.exp(-6 * dt));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();

      if (snap || !this.camInitialized) {
        this.camera.position.copy(_camDesired);
        _camLookCurrent.copy(_camLookTarget);
        this.camInitialized = true;
      } else {
        const f = 1 - Math.exp(-4.5 * dt);
        this.camera.position.lerp(_camDesired, f);
        _camLookCurrent.lerp(_camLookTarget, f);
      }
      this.camera.lookAt(_camLookCurrent);
      return;
    }

    if (this.race.phase === 'countdown') {
      // Dramatic hero framing behind crouched human athletes on the extra-wide 5-lane START line
      const zoomT = Math.min(1, this.race.countdownTimer / 2.4);
      const isSoloExplorer = this.race.mode === 'career_100';
      const isMultiRace = this.race.runners.length > 1;
      const distBack = isSoloExplorer
        ? (isPortrait ? 6.8 : 5.3) - zoomT * 0.65
        : isMultiRace
          ? (isPortrait ? 14.8 : 9.6) - zoomT * 0.95
          : (isPortrait ? 10.6 : 8.2) - zoomT * 0.9;
      const heightUp = isSoloExplorer
        ? (isPortrait ? 3.25 : 2.65) - zoomT * 0.2
        : isMultiRace
          ? (isPortrait ? 5.35 : 4.25) - zoomT * 0.2
          : (isPortrait ? 4.8 : 3.9) - zoomT * 0.25;
      _camDesired.set(isSoloExplorer ? 0.36 : 0, heightUp, distBack);
      _camLookTarget.set(0, isSoloExplorer ? 1.32 : 1.35, isMultiRace ? -10.5 : -8.5);

      const targetFov = isSoloExplorer
        ? (isPortrait ? 68 : 58)
        : isMultiRace
          ? (isPortrait ? 75 : 64)
          : isPortrait
            ? 72
            : 63;
      this.currentFov += (targetFov - this.currentFov) * (snap ? 1 : 1 - Math.exp(-7 * dt));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();

      if (snap || !this.camInitialized) {
        this.camera.position.copy(_camDesired);
        _camLookCurrent.copy(_camLookTarget);
        this.camInitialized = true;
      } else {
        const f = 1 - Math.exp(-6.5 * dt);
        this.camera.position.lerp(_camDesired, f);
        _camLookCurrent.lerp(_camLookTarget, f);
      }
      this.camera.lookAt(_camLookCurrent);
      return;
    }

    if (this.race.phase === 'intro' && this.race.chase) {
      // Viral-reel dynamic 1.5s Snatch & Run intro camera:
      // Starts front-side framing the Guard holding the glowing Golden Phone as Player blurs past & snatches it,
      // then whips smoothly behind the Player onto the parkour track!
      const chase = this.race.chase;
      const t = Math.min(1, chase.introTimer / Math.max(0.01, chase.introDuration));
      const introStartZ = isPortrait ? -10.8 : -8.8;
      if (t < 0.62) {
        const focusT = t / 0.62;
        _camDesired.set(
          -0.65 + focusT * 1.15,
          2.28 + focusT * 0.42,
          introStartZ + focusT * 2.4,
        );
        _camLookTarget.set(
          chase.chaserWorldX * 0.58 + p.worldX * 0.42,
          1.32,
          chase.chaserWorldZ * 0.55 + p.worldZ * 0.45,
        );
      } else {
        const whipT = (t - 0.62) / 0.38;
        const fwdIntro = forwardFromYaw(p.yaw);
        const endDist = 4.6 + (isPortrait ? 5.6 : 4.4);
        const endHeight = isPortrait ? 4.35 : 3.65;
        const startX = 0.5;
        const startY = 2.7;
        const startZ = introStartZ + 2.4;
        const endX = p.worldX - fwdIntro.x * endDist - 0.15;
        const endY = p.worldY + endHeight;
        const endZ = p.worldZ - fwdIntro.z * endDist;
        _camDesired.set(
          startX + (endX - startX) * whipT,
          startY + (endY - startY) * whipT,
          startZ + (endZ - startZ) * whipT,
        );
        _camLookTarget.set(
          p.worldX + fwdIntro.x * (2.5 + whipT * 6.5),
          1.45,
          p.worldZ + fwdIntro.z * (2.5 + whipT * 6.5),
        );
      }
      const targetFov = isPortrait ? 70 : 60;
      this.currentFov += (targetFov - this.currentFov) * (snap ? 1 : 1 - Math.exp(-9 * dt));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();

      if (snap || !this.camInitialized) {
        this.camera.position.copy(_camDesired);
        _camLookCurrent.copy(_camLookTarget);
        this.camInitialized = true;
      } else {
        const f = 1 - Math.exp(-12 * dt);
        this.camera.position.lerp(_camDesired, f);
        _camLookCurrent.lerp(_camLookTarget, f);
      }
      this.camera.lookAt(_camLookCurrent);
      return;
    }

    if (this.race.phase === 'captured' && this.race.chase) {
      // Dramatic low-angle Dutch orbit framing the kneeling Player & Guard holding up the recovered Golden Relic!
      const chase = this.race.chase;
      const orbitAngle = p.yaw + 0.72 + Math.sin(this.elapsed * 0.85) * 0.35;
      const midX = (p.worldX + chase.chaserWorldX) * 0.5;
      const midZ = (p.worldZ + chase.chaserWorldZ) * 0.5;
      const dist = isPortrait ? 4.9 : 4.1;
      _camDesired.set(
        midX + Math.sin(orbitAngle) * dist,
        p.worldY + 1.95,
        midZ + Math.cos(orbitAngle) * dist,
      );
      _camLookTarget.set(midX, p.worldY + 1.15, midZ);
      const targetFov = isPortrait ? 62 : 54;
      this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-7 * dt));
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();

      const f = 1 - Math.exp(-8 * dt);
      this.camera.position.lerp(_camDesired, f);
      _camLookCurrent.lerp(_camLookTarget, f);
      this.camera.lookAt(_camLookCurrent);
      return;
    }

    if (this.race.phase === 'victory') {
      if (this.race.mode === 'championship' && this.podiumLayout) {
        const fwd = forwardFromYaw(this.podiumLayout.podiumYaw);
        const rgt = rightFromYaw(this.podiumLayout.podiumYaw);
        const camDist = isPortrait ? 11.4 : 8.2;
        const gentleSway = Math.sin(this.elapsed * 0.55) * (isPortrait ? 0.28 : 0.65);
        _camDesired.set(
          this.podiumLayout.centerX - fwd.x * camDist + rgt.x * gentleSway,
          this.podiumLayout.centerY + (isPortrait ? 3.15 : 2.7),
          this.podiumLayout.centerZ - fwd.z * camDist + rgt.z * gentleSway,
        );
        // Aim slightly lower so the 2-1-3 Championship Podium sits in the clear upper viewport above the results card
        _camLookTarget.set(
          this.podiumLayout.centerX,
          this.podiumLayout.centerY + (isPortrait ? 0.22 : 0.85),
          this.podiumLayout.centerZ,
        );
        const targetFov = isPortrait ? 68 : 54;
        this.currentFov += (targetFov - this.currentFov) * (snap ? 1 : 1 - Math.exp(-6 * dt));
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
        const f = snap ? 1 : 1 - Math.exp(-7 * dt);
        this.camera.position.lerp(_camDesired, f);
        _camLookCurrent.lerp(_camLookTarget, f);
        this.camera.lookAt(_camLookCurrent);
        return;
      }

      const orbitAngle = this.elapsed * 0.75;
      _camDesired.set(
        p.worldX + Math.sin(orbitAngle) * 7.2,
        p.worldY + 3.5,
        p.worldZ + Math.cos(orbitAngle) * 7.2,
      );
      _camLookTarget.set(p.worldX, p.worldY + 1.15, p.worldZ);
      const f = 1 - Math.exp(-5 * dt);
      this.camera.position.lerp(_camDesired, f);
      _camLookCurrent.lerp(_camLookTarget, f);
      this.camera.lookAt(_camLookCurrent);
      return;
    }

    const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
    const yawDiff = shortestAngleDiff(this.camYaw, p.yaw);
    if (snap || !this.camInitialized) {
      this.camYaw = p.yaw;
    } else {
      this.camYaw += yawDiff * (1 - Math.exp(-10.5 * safeDt));
    }

    // Smooth damped landing bounce spring for AAA+ parkour impact feel
    const isGroundedNow = p.grounded && !p.overGap && p.jetpackTimer <= 0;
    if (!this.wasPlayerGrounded && isGroundedNow && this.race.phase === 'playing') {
      this.camLandVel = Math.min(2.4, Math.max(0.65, Math.abs(p.vy) * 0.16));
    }
    this.wasPlayerGrounded = isGroundedNow;
    const springOmega = 16;
    const springZeta = 0.72;
    const springAccel = -springOmega * springOmega * this.camLandSpring - 2 * springZeta * springOmega * this.camLandVel;
    this.camLandVel += springAccel * safeDt;
    this.camLandSpring = Math.max(-0.08, Math.min(0.24, this.camLandSpring + this.camLandVel * safeDt));

    const fwd = forwardFromYaw(this.camYaw);
    const rightX = -fwd.z;
    const rightZ = fwd.x;
    const isReelSolo = this.race.mode === 'career_100';

    // First-Person POV Action Camera in ALL modes — pulls back smoothly to a 3/4 low hero angle when sliding to reveal the FULL character body!
    const isPovActivePhase =
      this.race.phase === 'playing' || this.race.phase === 'paused';
    if (this.cameraMode === 'pov' && isPovActivePhase) {
      const isSliding = p.slideTimer > 0 && this.race.phase === 'playing';
      const targetSlideBlend = isSliding ? 1 : 0;
      if (snap || !this.camInitialized) {
        this.povSlideBlend = targetSlideBlend;
      } else {
        const slideLambda = isSliding ? 14.5 : 8.5;
        this.povSlideBlend += (targetSlideBlend - this.povSlideBlend) * (1 - Math.exp(-slideLambda * safeDt));
      }
      // Smoothstep easing for ultra-fluid cinema transition between 1P eye view & full-body slide angle
      const t = Math.max(0, Math.min(1, this.povSlideBlend));
      const slideEase = t * t * (3 - 2 * t);
      this.syncPovVisibility();

      const runWeight = p.grounded && !isSliding && this.race.phase === 'playing' ? 1 : 0;
      const strideSpeed = 14.2 + Math.min(6, Math.max(0, (p.speed - 14) * 0.5));
      const headBob = runWeight * Math.sin(this.elapsed * strideSpeed) * 0.056 * (1 - slideEase);
      const swayBob = runWeight * Math.cos(this.elapsed * strideSpeed * 0.5) * 0.038 * (1 - slideEase);

      // Anchor A: Eye-level First-Person POV (172cm runner eye height ~1.56m)
      const fpvPosX = p.worldX + fwd.x * 0.28 + rightX * swayBob;
      const fpvPosY = p.worldY + 1.56 + headBob - this.camLandSpring * 0.9;
      const fpvPosZ = p.worldZ + fwd.z * 0.28 + rightZ * swayBob;
      const pitchDrop = p.vy < -5.5 ? -0.78 : p.vy > 4 ? 0.22 : 0;
      const fpvLookX = p.worldX + fwd.x * 15.5;
      const fpvLookY = p.worldY + 1.06 + pitchDrop - this.camLandSpring * 0.55;
      const fpvLookZ = p.worldZ + fwd.z * 15.5;

      // Anchor B: Low 3/4 Right-Flank Hero Cam revealing the FULL sliding character head-to-boots
      const slideBack = isPortrait ? 4.35 : 3.55;
      const slideSide = isPortrait ? 1.25 : 1.55;
      const slideUp = isPortrait ? 1.48 : 1.24;
      const slidePosX = p.worldX - fwd.x * slideBack + rightX * slideSide;
      const slidePosY = Math.max(-0.4, p.worldY) + slideUp;
      const slidePosZ = p.worldZ - fwd.z * slideBack + rightZ * slideSide;
      const slideLookX = p.worldX + fwd.x * 0.95;
      const slideLookY = Math.max(-0.4, p.worldY) + 0.48;
      const slideLookZ = p.worldZ + fwd.z * 0.95;

      _camDesired.set(
        fpvPosX + (slidePosX - fpvPosX) * slideEase,
        fpvPosY + (slidePosY - fpvPosY) * slideEase,
        fpvPosZ + (slidePosZ - fpvPosZ) * slideEase,
      );
      _camLookTarget.set(
        fpvLookX + (slideLookX - fpvLookX) * slideEase,
        fpvLookY + (slideLookY - fpvLookY) * slideEase,
        fpvLookZ + (slideLookZ - fpvLookZ) * slideEase,
      );

      const povBaseFov = isPortrait ? 85 : 78;
      const fovBoost = p.nitroTimer > 0 ? 11.5 : p.boostTimer > 0 || p.jetpackTimer > 0 ? 8.5 : 0;
      const slideFov = -10.5 * slideEase; // Tighter dramatic lens during full-body slide shot
      const targetFov = povBaseFov + fovBoost + slideFov;
      this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-10 * safeDt));
      if (Math.abs(this.camera.fov - this.currentFov) > 0.04) {
        this.camera.fov = this.currentFov;
        this.camera.updateProjectionMatrix();
      }

      if (snap || !this.camInitialized) {
        this.camera.position.copy(_camDesired);
        _camLookCurrent.copy(_camLookTarget);
        this.camInitialized = true;
      } else {
        // High responsiveness in 1P, ultra-silky cinema follow during full-body slide pullback
        const posLambda = 24 - 8 * slideEase;
        const lookLambda = 22 - 6 * slideEase;
        this.camera.position.lerp(_camDesired, 1 - Math.exp(-posLambda * safeDt));
        _camLookCurrent.lerp(_camLookTarget, 1 - Math.exp(-lookLambda * safeDt));
      }

      if (this.race.cameraTrauma > 0.005) {
        const shake = this.race.cameraTrauma * this.race.cameraTrauma * 0.24;
        this.camera.position.x += (Math.random() - 0.5) * shake;
        this.camera.position.y += (Math.random() - 0.5) * shake;
      }

      this.camera.lookAt(_camLookCurrent);
      const targetBank = Math.max(-0.12, Math.min(0.12, -p.lateralVelocity * 0.0115)) * (1 - slideEase * 0.55);
      this.camBankRoll += (targetBank - this.camBankRoll) * (1 - Math.exp(-12 * safeDt));
      this.camera.rotation.z += this.camBankRoll;
      return;
    }

    // Smoothly reset slide blend when leaving POV
    this.povSlideBlend = 0;

    const isClose = this.cameraMode === 'close';
    const isMultiRace = this.race.runners.length > 1;
    const slowMoPull = isReelSolo ? (1 - this.reelTimeScale) * 2.0 : 0;
    const chaseGap = this.race.chase?.gapMeters ?? 4.35;
    const distBack = isReelSolo
      ? chaseGap +
        (isClose ? (isPortrait ? 5.6 : 4.4) : isPortrait ? 7.2 : 5.8) -
        slowMoPull * 0.45
      : isMultiRace
        ? (isClose ? 8.8 : 12.2) + (isPortrait ? 2.5 : 0)
        : (isClose ? 7.4 : 11.2) + (isPortrait ? 2.0 : 0);
    const heightUp = isReelSolo
      ? (isClose ? (isPortrait ? 4.35 : 3.65) : isPortrait ? 5.65 : 4.75) -
        slowMoPull * 0.22
      : isMultiRace
        ? (isClose ? 4.55 : 6.1) + (isPortrait ? 0.95 : 0)
        : (isClose ? 3.85 : 5.5) + (isPortrait ? 0.75 : 0);
    const shoulderOffset = isReelSolo ? (isClose ? -0.15 : -0.1) : 0;
    const lookAhead = isReelSolo
      ? isClose
        ? 6.2
        : 8.4
      : isMultiRace
        ? isClose
          ? 10.6
          : 12.8
        : isClose
          ? 8.2
          : 10.8;

    const camTrackY = Math.max(-0.5, p.worldY * (isReelSolo ? 0.55 : 0.52));

    _camDesired.set(
      p.worldX - fwd.x * distBack + rightX * shoulderOffset,
      camTrackY + heightUp - this.camLandSpring * 0.45,
      p.worldZ - fwd.z * distBack + rightZ * shoulderOffset,
    );

    _camLookTarget.set(
      p.worldX + fwd.x * lookAhead + rightX * (shoulderOffset * 0.35),
      camTrackY + (isReelSolo ? 0.92 : 1.4) - this.camLandSpring * 0.25,
      p.worldZ + fwd.z * lookAhead + rightZ * (shoulderOffset * 0.35),
    );

    const baseFov = (isClose ? 64 : 69) + (isPortrait ? 9 : 0) + (isReelSolo ? 2 : 0);
    const slowMoFov = isReelSolo ? -(1 - this.reelTimeScale) * 8.5 : 0;
    const slideFov = p.slideTimer > 0 ? 2.4 : 0;
    const fovBoost = p.nitroTimer > 0 ? 12.0 : p.boostTimer > 0 || p.jetpackTimer > 0 ? 7.5 : 0;
    const targetFov = baseFov + fovBoost + slowMoFov + slideFov;
    this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-9 * safeDt));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.04) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    if (snap || !this.camInitialized) {
      this.camera.position.copy(_camDesired);
      _camLookCurrent.copy(_camLookTarget);
      this.camInitialized = true;
    } else {
      const posFactor = 1 - Math.exp(-(isReelSolo ? 16.0 : 14.0) * safeDt);
      const lookFactor = 1 - Math.exp(-(isReelSolo ? 18.0 : 16.5) * safeDt);
      this.camera.position.lerp(_camDesired, posFactor);
      _camLookCurrent.lerp(_camLookTarget, lookFactor);
    }

    if (this.race.cameraTrauma > 0.005) {
      const shake = this.race.cameraTrauma * this.race.cameraTrauma * 0.36;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
    } else if (
      isReelSolo &&
      this.race.phase === 'playing' &&
      p.respawnTimer <= 0 &&
      (p.speed >= 19.2 || p.boostTimer > 0 || p.jetpackTimer > 0)
    ) {
      // Energetic micro speed-shake when sprinting at peak momentum
      const sprintMag = p.jetpackTimer > 0 ? 0.038 : p.boostTimer > 0 ? 0.045 : 0.022;
      this.camera.position.x += Math.sin(this.elapsed * 32) * sprintMag;
      this.camera.position.y += Math.cos(this.elapsed * 38) * sprintMag * 0.8;
    }

    this.camera.lookAt(_camLookCurrent);
    // Subtle arcade-parkour bank roll on sharp lane dodges in 3rd-person too
    const targetBank3P = Math.max(-0.045, Math.min(0.045, -p.lateralVelocity * 0.0042));
    this.camBankRoll += (targetBank3P - this.camBankRoll) * (1 - Math.exp(-10 * safeDt));
    this.camera.rotation.z += this.camBankRoll;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 100);
      }
    };
    this.frameId = window.setTimeout(poll, 8);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.race.phase !== 'paused') {
      this.elapsed += dt;

      let simDt = dt;
      if (this.race.phase === 'intro') {
        this.pendingInput = createEmptyInput();
        const introDt = Math.min(Math.max(rawDt, 0.001), 0.16);
        const events = stepRaceSimulation(this.race, this.track, createEmptyInput(), introDt);
        this.handleEvents(events);
        this.syncPovVisibility();
      } else if (this.race.phase === 'captured') {
        this.pendingInput = createEmptyInput();
        const events = stepRaceSimulation(this.race, this.track, createEmptyInput(), dt);
        this.handleEvents(events);
      } else if (this.race.phase === 'countdown') {
        this.pendingInput = createEmptyInput();
        const countdownDt = Math.min(Math.max(rawDt, 0.001), 0.45);
        const events = stepRaceSimulation(this.race, this.track, createEmptyInput(), countdownDt);
        this.handleEvents(events);
      } else if (this.race.phase === 'playing') {
        if (this.race.mode === 'career_100') {
          const p = this.race.player;
          this.acrobaticFatigue = Math.max(0, this.acrobaticFatigue - dt * 0.14);
          if (this.reelSlowMoCooldown > 0) this.reelSlowMoCooldown = Math.max(0, this.reelSlowMoCooldown - dt);
          if (this.reelSlowMoTimer > 0) this.reelSlowMoTimer = Math.max(0, this.reelSlowMoTimer - dt);

          if (
            this.reelSlowMoCooldown <= 0 &&
            shouldTriggerReelSlowMo(
              p.overGap,
              p.grounded,
              p.y,
              p.jetpackTimer > 0,
              p.progress,
            )
          ) {
            this.reelSlowMoTimer = 0.45;
            this.reelSlowMoCooldown = 2.4;
          }

          const targetScale = this.reelSlowMoTimer > 0 ? 0.48 : 1.0;
          this.reelTimeScale += (targetScale - this.reelTimeScale) * (1 - Math.exp(-12 * dt));
          simDt = dt * this.reelTimeScale;

          // Dynamic human breathing & panting ("hafani awaj") — intensifies dramatically when Guard is within 3m!
          const chaserDanger = this.race.chase?.dangerLevel ?? 0;
          if (p.respawnTimer <= 0 || (this.race.chase && this.race.chase.stumbleTimer > 0)) {
            const baseExertion = computeExertionLevel(
              p.progress,
              p.speed / 18.5,
              this.acrobaticFatigue,
            );
            const exertion = Math.min(1, baseExertion + chaserDanger * 0.48);
            this.breathTimer -= dt;
            if (this.breathTimer <= 0) {
              this.audio.playBreathCycle(exertion, this.breathInhaleNext);
              this.breathInhaleNext = !this.breathInhaleNext;
              this.breathTimer = computeBreathingIntervalSec(exertion) * 0.5;
            }
          }
        } else {
          this.reelTimeScale = 1;
        }

        const inputCopy = { ...this.pendingInput };
        this.pendingInput = createEmptyInput();
        const events = stepRaceSimulation(this.race, this.track, inputCopy, simDt);
        this.handleEvents(events);

        // Continuous particle trails for nitro, jetpack & Double Jump aerial trail
        if (this.doubleJumpTrailTimer > 0) {
          this.doubleJumpTrailTimer = Math.max(0, this.doubleJumpTrailTimer - simDt);
        }
        this.trailTimer += simDt;
        if (this.trailTimer >= 0.045) {
          this.trailTimer = 0;
          if (this.doubleJumpTrailTimer > 0) {
            const pr = this.race.player;
            this.particles.emitBurst(pr.worldX, pr.worldY + 0.3, pr.worldZ, 2, 0x38bdf8, 1.8, 0.72, 1.5);
            this.particles.emitBurst(pr.worldX, pr.worldY + 0.2, pr.worldZ, 1, 0xfef08a, 1.4, 0.62, 1.0);
          }
          for (const r of this.race.runners) {
            if (r.nitroTimer > 0) {
              this.particles.emitBurst(r.worldX, r.worldY + 0.55, r.worldZ, 2, 0xf97316, 2.2, 0.9, 2.0);
            } else if (r.jetpackTimer > 0) {
              this.particles.emitBurst(r.worldX, r.worldY + 0.35, r.worldZ, 2, 0xfacc15, 2.0, 0.85, 6.0);
            }
          }
        }
      } else if (this.race.phase === 'victory') {
        this.reelTimeScale = 1;
        this.podiumVisuals?.update(this.elapsed);
        this.confettiTimer += dt;
        if (this.confettiTimer >= 0.55) {
          this.confettiTimer = 0;
          if (this.podiumLayout) {
            this.emitConfettiAt(
              this.podiumLayout.centerX,
              this.podiumLayout.centerY + 1.4,
              this.podiumLayout.centerZ,
            );
          } else {
            const p = this.race.player;
            this.emitConfettiAt(p.worldX, p.worldY, p.worldZ);
          }
        }
      }

      for (const r of this.race.runners) {
        this.runnerRigs.get(r.id)?.update(r, this.race.phase, simDt, this.elapsed);
      }

      // Update Solo Parkour Guard Pursuer & Golden Relic shimmer
      if (this.race.chase) {
        this.syncGoldenRelicMount();
        this.pursuerRig?.update(this.race.chase, this.race.phase, simDt, this.elapsed);
        this.goldenRelic?.update(this.elapsed);
      }

      // Update First-Person POV Hands in ALL modes when visible
      if (this.povHandsRig && this.povHandsRig.root.visible) {
        this.povHandsRig.update(
          this.race.player,
          this.race.chase,
          this.race.phase,
          simDt,
          this.elapsed,
        );
      }

      // Smoothly fade any AI rival directly in front of the player so obstacles, ramps & Mystery Boxes stay clearly visible
      if (this.race.runners.length > 1) {
        const playerRunner = this.race.player;
        const fadeFactor = 1 - Math.exp(-14 * dt);
        for (const r of this.race.runners) {
          if (r.isPlayer) continue;
          const rig = this.runnerRigs.get(r.id);
          if (!rig?.setOcclusionOpacity) continue;
          const deltaS = r.globalS - playerRunner.globalS;
          const latDiff = Math.abs(r.lateralOffset - playerRunner.lateralOffset);
          const yDiff = Math.abs(r.y - playerRunner.y);
          const isOccluding =
            this.race.phase === 'playing' &&
            !r.finished &&
            deltaS > 0.25 &&
            deltaS < 13.0 &&
            latDiff < 2.25 &&
            yDiff < 1.85;
          const targetAlpha = isOccluding ? 0.32 : 1.0;
          const curAlpha = this.rivalAlphas.get(r.id) ?? 1.0;
          const nextAlpha = curAlpha + (targetAlpha - curAlpha) * fadeFactor;
          this.rivalAlphas.set(r.id, nextAlpha);
          rig.setOcclusionOpacity(nextAlpha);
        }
      }

      this.particles.update(simDt);
      this.floatingText?.update(dt);
      this.updateCamera(dt, false);
      const isPovCoins = this.cameraMode === 'pov' && this.race.phase === 'playing';
      const targetCoinScale = isPovCoins ? 0.48 : 1.0;
      this.coinViewScale += (targetCoinScale - this.coinViewScale) * (1 - Math.exp(-12 * dt));
      this.world.updateVisuals(
        this.elapsed,
        dt,
        this.race.collectedCoins,
        this.race.boxCooldowns,
        this.race.projectiles,
        this.race.slimeTraps,
        this.race.trains,
        this.camera.position,
        this.coinViewScale,
      );

      const p = this.race.player;
      _sunTarget.set(p.worldX, 0, p.worldZ);
      this.sunLight.target.position.copy(_sunTarget);
      this.sunLight.position.set(p.worldX + 24, 44, p.worldZ + 20);

      if (
        this.race.phase === 'intro' ||
        this.race.phase === 'countdown' ||
        this.race.phase === 'playing' ||
        this.race.phase === 'victory' ||
        this.race.phase === 'captured'
      ) {
        this.pushHudSnapshot(false);
      }
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('pointerup', this.handleWindowPointerUp);
    window.removeEventListener('pointercancel', this.handlePointerCancel);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
      this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
      this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
      this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerCancel);
      this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    }
    this.audio.dispose();
    this.disposeChaseVisuals();
    this.disposePodiumVisuals();
    this.runnerRigs.forEach((rig) => rig.dispose());
    this.runnerRigs.clear();
    if (this.world) this.world.dispose();
    if (this.particles) this.particles.dispose();
    if (this.floatingText) this.floatingText.dispose();
    if (this.textures) this.textures.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
