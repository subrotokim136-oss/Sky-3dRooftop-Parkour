export type GamePhase = 'title' | 'intro' | 'countdown' | 'playing' | 'paused' | 'victory' | 'captured';

export type PodiumRole = 'none' | 'podium_1st' | 'podium_2nd' | 'podium_3rd';

import type { ChampionshipOverallStanding } from './championshipScoring';

export type GameMode = 'world_tour' | 'championship' | 'endless' | 'career_100';

export type CountdownStep = 3 | 2 | 1 | 'GO' | null;

export type CameraMode = 'close' | 'far' | 'pov';

export type CaptureReason = 'stumble_caught' | 'crash' | 'fall' | 'missed_turn' | 'train';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type SegmentType =
  | 'straight'
  | 'corner_left'
  | 'corner_right'
  | 's_bend'
  | 'bridge'
  | 'finish';

export type ObstacleKind = 'pipe' | 'ac_unit' | 'gap' | 'ramp';

export type BlockerVisualStyle =
  | 'ac_unit'
  | 'traffic_barrier'
  | 'crate_stack'
  | 'neon_pylon'
  | 'crystal_spire'
  | 'totem_drum'
  | 'hay_bale'
  | 'ice_cube'
  | 'cactus_pod'
  | 'lava_rock'
  | 'lantern_post';

export type OverheadVisualStyle =
  | 'hazard_pipe'
  | 'laser_gate'
  | 'billboard_arch'
  | 'timber_beam'
  | 'neon_tube'
  | 'vine_arch'
  | 'candy_bar'
  | 'ice_bridge'
  | 'torii_beam';

export type ObstacleVisualStyle = BlockerVisualStyle | OverheadVisualStyle;

export type LaneIndex = -2 | -1 | 0 | 1 | 2;

export type PowerUpKind =
  | 'nitro'
  | 'magnet'
  | 'jetpack'
  | 'shield'
  | 'rocket'
  | 'freeze'
  | 'slime';

export type RunnerId = 'player' | 'rival_1' | 'rival_2' | 'rival_3' | 'rival_4';

export type LandmarkType =
  | 'tower'
  | 'arch'
  | 'pyramid'
  | 'bridge'
  | 'torii'
  | 'dome'
  | 'colosseum'
  | 'supertree'
  | 'windmill'
  | 'palace'
  | 'festival';

export type WorldTourRegion = 'Asia' | 'Europe' | 'Americas' | 'Africa & Oceania';

export interface CharacterStyle {
  topColor: number;
  topAccent: number;
  sleeveColor: number;
  pantsColor: number;
  shoeColor: number;
  shoeToeColor: number;
  skinColor: number;
  hairColor: number;
  headGear: 'cap_headphones' | 'ponytail' | 'twin_buns_visor' | 'spiky_goggles' | 'beanie';
  hasBackpack: boolean;
  backpackPrimary: number;
  backpackSecondary: number;
  accentStripe?: number;
}

export interface SkinDef {
  id: string;
  name: string;
  tagline: string;
  price: number;
  badgeColor: string;
  previewPrimary: string;
  previewSecondary: string;
  previewAccent: string;
  style: CharacterStyle;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ObstacleDef {
  id: string;
  segmentIndex: number;
  kind: ObstacleKind;
  localS: number;
  length: number;
  lanes: LaneIndex[];
  boostSpeed?: number;
  visualStyle?: ObstacleVisualStyle;
}

export interface CoinDef {
  id: number;
  segmentIndex: number;
  localS: number;
  lane: LaneIndex;
  height: number;
  worldPos: Vec3;
}

export interface MysteryBoxDef {
  id: number;
  segmentIndex: number;
  localS: number;
  lane: LaneIndex;
  worldPos: Vec3;
  /** When set (e.g. Solo Parkour Challenge), renders and grants this exact pickup directly */
  fixedItem?: 'jetpack' | 'magnet';
}

export interface TrackSegment {
  index: number;
  type: SegmentType;
  startPos: Vec3;
  endPos: Vec3;
  startYaw: number;
  exitYaw: number;
  length: number;
  width: number;
  sBendShift: number;
  sStart: number;
  sEnd: number;
  cornerCenter?: Vec3;
  turnDir?: 'left' | 'right';
}

export interface TrackData {
  worldId: number;
  stageNum?: number;
  segments: TrackSegment[];
  obstacles: ObstacleDef[];
  coins: CoinDef[];
  mysteryBoxes: MysteryBoxDef[];
  totalLength: number;
  finishS: number;
  isWorldTour?: boolean;
  isSoloParkour?: boolean;
}

export interface SampledPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  forwardX: number;
  forwardZ: number;
  rightX: number;
  rightZ: number;
}

export interface ActiveProjectile {
  id: number;
  kind: 'rocket' | 'freeze';
  ownerId: RunnerId;
  targetId: RunnerId | null;
  segmentIndex: number;
  localS: number;
  lateralOffset: number;
  speed: number;
  ttl: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  yaw: number;
}

export interface ActiveSlimeTrap {
  id: number;
  ownerId: RunnerId;
  segmentIndex: number;
  localS: number;
  lateralOffset: number;
  ttl: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  yaw: number;
}

export interface ActiveTrain {
  id: number;
  segmentIndex: number;
  localS: number;
  minS: number;
  maxS: number;
  lane: LaneIndex;
  length: number;
  speed: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  yaw: number;
}

export interface RunnerState {
  id: RunnerId;
  name: string;
  isPlayer: boolean;
  accentColor: string;
  segmentIndex: number;
  localS: number;
  globalS: number;
  progress: number;
  targetLane: LaneIndex;
  /** Subtle extra lateral shift for AI overtaking side-by-side comfortably */
  laneBias: number;
  /** Assigned starting column offset so AI stays spread across lanes off the line */
  preferredLaneOffset: number;
  lateralOffset: number;
  lateralVelocity: number;
  y: number;
  vy: number;
  grounded: boolean;
  jumpsUsed: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  dblJumpBufferTimer: number;
  turnBufferDir: 'left' | 'right' | null;
  turnBufferTimer: number;
  slideTimer: number;
  speed: number;
  boostTimer: number;
  respawnTimer: number;
  flipProgress: number;
  turnBank: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  yaw: number;
  distanceRun: number;
  coinCount: number;
  respawnCount: number;
  activeTurnPrompt: 'left' | 'right' | null;
  overGap: boolean;
  lastSafeSegment: number;
  lastSafeLocalS: number;
  lastSafeLane: LaneIndex;

  // Power-ups & combat status
  heldItem: PowerUpKind | null;
  nitroTimer: number;
  magnetTimer: number;
  jetpackTimer: number;
  shieldActive: boolean;
  stunTimer: number;
  frozenTimer: number;
  slimeSlowTimer: number;
  spinAngle: number;

  // Race finishing
  finished: boolean;
  finishTime: number | null;
  rank: number;

  // AI parameters
  aiBaseSpeedFactor: number;
  aiItemUseDelay: number;
  aiLaneCooldown: number;
  aiSkill: number;
}

export interface RaceStanding {
  id: RunnerId;
  name: string;
  isPlayer: boolean;
  accentColor: string;
  rank: number;
  finishTime: number;
  coins: number;
  rewardCoins: number;
}

export interface ParkourChaseState {
  active: boolean;
  introTimer: number;
  introDuration: number;
  snatchTriggered: boolean;
  shoutTriggered: boolean;
  relicHeldBy: 'guard' | 'player';
  chaserSegmentIndex: number;
  chaserLocalS: number;
  chaserGlobalS: number;
  chaserLateralOffset: number;
  chaserY: number;
  chaserVy: number;
  chaserGrounded: boolean;
  chaserSlideTimer: number;
  chaserYaw: number;
  chaserWorldX: number;
  chaserWorldY: number;
  chaserWorldZ: number;
  chaserSpeed: number;
  gapMeters: number;
  dangerLevel: number;
  stumbleTimer: number;
  capturedReason: CaptureReason | null;
  captureAnimTimer: number;
  escapedAtFinish: boolean;
}

export type PlayerActionEvent =
  | { type: 'lane_switch'; runnerId: RunnerId; dir: -1 | 1 }
  | { type: 'turn_90'; runnerId: RunnerId; dir: 'left' | 'right' }
  | { type: 'jump'; runnerId: RunnerId }
  | { type: 'double_jump'; runnerId: RunnerId }
  | { type: 'slide'; runnerId: RunnerId }
  | { type: 'land'; runnerId: RunnerId }
  | { type: 'coin'; runnerId: RunnerId; coinId: number; x: number; y: number; z: number }
  | { type: 'speed_boost'; runnerId: RunnerId }
  | { type: 'respawn'; runnerId: RunnerId; reason: 'fall' | 'obstacle' | 'missed_turn' | 'train' }
  | { type: 'pickup_item'; runnerId: RunnerId; item: PowerUpKind; x: number; y: number; z: number }
  | { type: 'use_item'; runnerId: RunnerId; item: PowerUpKind; x: number; y: number; z: number }
  | { type: 'shield_block'; runnerId: RunnerId; x: number; y: number; z: number }
  | { type: 'projectile_hit'; kind: 'rocket' | 'freeze'; targetId: RunnerId; x: number; y: number; z: number }
  | { type: 'slime_hit'; targetId: RunnerId; x: number; y: number; z: number }
  | { type: 'countdown_tick'; value: 3 | 2 | 1 }
  | { type: 'race_start' }
  | { type: 'endless_lap'; lap: number }
  | { type: 'snatch_relic'; x: number; y: number; z: number }
  | { type: 'guard_shout'; x: number; y: number; z: number }
  | { type: 'stumble'; runnerId: RunnerId; gapMeters: number }
  | { type: 'captured'; reason: CaptureReason; x: number; y: number; z: number }
  | { type: 'chase_escape'; x: number; y: number; z: number }
  | { type: 'victory'; playerRank: number; rewardCoins: number; starsEarned: number };

export interface RaceSimState {
  mode: GameMode;
  worldId: number;
  cityId: number;
  careerStage: number;
  championshipRound: number;
  phase: GamePhase;
  elapsedTime: number;
  countdownTimer: number;
  countdownStep: CountdownStep;
  countdownEmitted: number;
  goBannerTimer: number;
  raceTimeSinceGo: number;
  hitstopTimer: number;
  cameraTrauma: number;
  runners: RunnerState[];
  player: RunnerState;
  collectedCoins: Set<number>;
  boxCooldowns: Map<number, number>;
  projectiles: ActiveProjectile[];
  slimeTraps: ActiveSlimeTrap[];
  trains: ActiveTrain[];
  nextEntityId: number;
  standings: RaceStanding[];
  statusCallout: string | null;
  statusCalloutTimer: number;
  rngState: number;
  endlessLap: number;
  endlessDistance: number;
  endlessCapturedReason: CaptureReason | null;
  starsEarned: number;
  chase?: ParkourChaseState;
}

export interface HudSnapshot {
  mode: GameMode;
  worldId: number;
  worldName: string;
  cityId: number;
  cityName: string;
  cityFlag: string;
  citySubtitle: string;
  careerStage: number;
  championshipRound: number;
  phase: GamePhase;
  countdownStep: CountdownStep;
  progress: number;
  coins: number;
  totalCoins: number;
  respawning: boolean;
  activeTurnPrompt: 'left' | 'right' | null;
  boostActive: boolean;
  elapsedTime: number;
  respawnCount: number;
  speed: number;
  // Race & Power-up fields
  rank: number;
  totalRunners: number;
  heldItem: PowerUpKind | null;
  activeEffect: { kind: PowerUpKind; remaining: number; duration: number } | null;
  jetpackRemaining: number;
  magnetRemaining: number;
  shieldActive: boolean;
  frozen: boolean;
  stunned: boolean;
  slimed: boolean;
  statusCallout: string | null;
  standings: RaceStanding[];
  championshipOverall: ChampionshipOverallStanding[];
  rewardCoins: number;
  starsEarned: number;
  unlockedNextWorld: boolean;
  endlessDistance: number;
  endlessLap: number;
  endlessNextLocationIn: number;
  // Solo Parkour Snatch & Chase fields
  chaseActive: boolean;
  chaseIntroProgress: number;
  chaserGapMeters: number;
  chaserDanger: number;
  stumbling: boolean;
  capturedReason: CaptureReason | null;
  relicHeldBy: 'guard' | 'player';
  chaserName: string;
  snatchItem: string;
  hitFlashSeq: number;
}

export interface WorldTourCity {
  id: number;
  name: string;
  country: string;
  flag: string;
  region: WorldTourRegion;
  subtitle: string;
  accentHex: string;
  trainColor: number;
  trainAccent: number;
  landmarkType: LandmarkType;
  worldConfig: WorldConfig;
}

export interface AudioSettings {
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
}

export type DeckPattern =
  | 'concrete'
  | 'glass'
  | 'asphalt'
  | 'candy'
  | 'ice'
  | 'lava'
  | 'wood'
  | 'neon'
  | 'sand'
  | 'chess'
  | 'pixel'
  | 'rainbow'
  | 'stone';

export type SceneryStyle =
  | 'city'
  | 'cyber'
  | 'nature'
  | 'volcano'
  | 'glacier'
  | 'desert'
  | 'candy'
  | 'ocean'
  | 'space'
  | 'temple'
  | 'spooky'
  | 'toy'
  | 'arcade'
  | 'castle'
  | 'sakura'
  | 'origami'
  | 'cosmic';

export interface WorldConfig {
  id: number;
  name: string;
  accentHex: string;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  deckBase: string;
  deckSeam: string;
  deckStripe: string;
  deckLane: string;
  deckPattern: DeckPattern;
  bridgeBase: string;
  bridgeAccent: string;
  parapetColor: number;
  parapetCapColor: number;
  obstaclePrimary: string;
  obstacleSecondary: string;
  acColor: number;
  acAccent: number;
  sceneryStyle: SceneryStyle;
  facadePalettes: [string, string, string][];
  groundColor: number;
  cloudColor: number;
  speedScale: number;
}
