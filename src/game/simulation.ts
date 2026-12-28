import {
  CORNER_SIZE,
  LANE_WIDTH,
  TRACK_WIDTH,
  computeStartGridOffsets,
  forwardFromYaw,
  rightFromYaw,
  sampleSegment,
  spawnInitialTrainsForTrack,
} from './trackData';
import type {
  ActiveProjectile,
  ActiveSlimeTrap,
  CaptureReason,
  CountdownStep,
  GameMode,
  GamePhase,
  LaneIndex,
  ObstacleDef,
  ParkourChaseState,
  PlayerActionEvent,
  PowerUpKind,
  RaceSimState,
  RaceStanding,
  RunnerId,
  RunnerState,
  TrackData,
  TrackSegment,
} from './types';
import { getCareerWorldConfig } from './careerData';
import {
  computeWorldTourReward,
  computeWorldTourStars,
  getWorldTourCity,
} from './worldTourData';
import { getSoloChaseWorld } from './soloChaseWorlds';
import { getWorldConfig } from './worldsData';

export const BASE_RUN_SPEED = 18.5;
export const GRAVITY = 48.0;
export const JUMP_VELOCITY = 12.2;
export const DOUBLE_JUMP_VELOCITY = 10.6;
export const FAST_FALL_VELOCITY = -24.0;
export const SLIDE_DURATION = 0.65;
export const RESPAWN_INVINCIBILITY_DURATION = 1.5;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.13;
export const TURN_BUFFER_TIME = 0.45;
export const BOOST_DURATION = 1.35;
export const HITSTOP_DURATION = 0.055;

export const NITRO_DURATION = 3.0;
export const MAGNET_DURATION = 5.0;
export const JETPACK_DURATION = 4.0;
export const JETPACK_HOVER_Y = 2.15;
export const STUN_DURATION = 1.5;
export const FREEZE_DURATION = 1.5;
export const SLIME_SLOW_DURATION = 1.35;
export const BOX_COOLDOWN_DURATION = 4.0;
export const COUNTDOWN_STEP_DURATION = 0.8;
export const GO_BANNER_DURATION = 0.55;

export const SNATCH_INTRO_DURATION = 1.5;
export const STUMBLE_DURATION = 0.8;
export const CHASER_DANGER_DIST = 3.0;
export const CHASER_CAPTURE_THRESHOLD = 3.2;
export const CHASER_BASE_DIST = 5.6;
export const CHASER_MAX_SAFE_DIST = 7.8;

export const ALL_POWERUPS: PowerUpKind[] = [
  'nitro',
  'magnet',
  'jetpack',
  'shield',
  'rocket',
  'freeze',
  'slime',
];

export const PARKOUR_SOLO_POWERUPS: readonly ('jetpack' | 'magnet')[] = ['jetpack', 'magnet'];

export const PLACEMENT_REWARDS = [100, 65, 40, 20, 10];

export interface SimInput {
  leftJustPressed: boolean;
  rightJustPressed: boolean;
  jumpJustPressed: boolean;
  doubleJumpJustPressed: boolean;
  slideJustPressed: boolean;
  useItemJustPressed: boolean;
}

export function createEmptyInput(): SimInput {
  return {
    leftJustPressed: false,
    rightJustPressed: false,
    jumpJustPressed: false,
    doubleJumpJustPressed: false,
    slideJustPressed: false,
    useItemJustPressed: false,
  };
}

interface RunnerRosterDef {
  id: RunnerId;
  name: string;
  isPlayer: boolean;
  accentColor: string;
  startLane: LaneIndex;
  startBias: number;
  baseSpeedFactor: number;
  skill: number;
}

export const RUNNER_ROSTER: RunnerRosterDef[] = [
  {
    id: 'player',
    name: 'You',
    isPlayer: true,
    accentColor: '#14b8a6',
    startLane: 0,
    startBias: 0,
    baseSpeedFactor: 1.0,
    skill: 1.0,
  },
  {
    id: 'rival_1',
    name: 'Maya',
    isPlayer: false,
    accentColor: '#ec4899',
    startLane: -1,
    startBias: -0.55,
    baseSpeedFactor: 1.015,
    skill: 0.92,
  },
  {
    id: 'rival_2',
    name: 'Zoe',
    isPlayer: false,
    accentColor: '#a855f7',
    startLane: -1,
    startBias: 1.15,
    baseSpeedFactor: 0.985,
    skill: 0.88,
  },
  {
    id: 'rival_3',
    name: 'Blaze',
    isPlayer: false,
    accentColor: '#ef4444',
    startLane: 1,
    startBias: -1.15,
    baseSpeedFactor: 1.03,
    skill: 0.94,
  },
  {
    id: 'rival_4',
    name: 'Kai',
    isPlayer: false,
    accentColor: '#2563eb',
    startLane: 1,
    startBias: 0.55,
    baseSpeedFactor: 0.965,
    skill: 0.85,
  },
];

function createRunner(
  track: TrackData,
  def: RunnerRosterDef,
  gridXOffset: number,
  phase: GamePhase,
): RunnerState {
  const seg0 = track.segments[0];
  const startLane = def.isPlayer
    ? 0
    : clampLane(Math.round(gridXOffset / LANE_WIDTH));
  const laneBias = gridXOffset - startLane * LANE_WIDTH;
  const pose = sampleSegment(seg0, 0.0, gridXOffset);
  const initialSpeed =
    phase === 'countdown' || phase === 'title' ? 0 : BASE_RUN_SPEED * def.baseSpeedFactor;

  return {
    id: def.id,
    name: def.name,
    isPlayer: def.isPlayer,
    accentColor: def.accentColor,
    segmentIndex: 0,
    localS: 0.0,
    globalS: 0.0,
    progress: 0,
    targetLane: startLane,
    laneBias,
    preferredLaneOffset: gridXOffset,
    lateralOffset: gridXOffset,
    lateralVelocity: 0,
    y: 0,
    vy: 0,
    grounded: true,
    jumpsUsed: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    dblJumpBufferTimer: 0,
    turnBufferDir: null,
    turnBufferTimer: 0,
    slideTimer: 0,
    speed: initialSpeed,
    boostTimer: 0,
    respawnTimer: 0,
    flipProgress: 0,
    turnBank: 0,
    worldX: pose.x,
    worldY: pose.y,
    worldZ: pose.z,
    yaw: pose.yaw,
    distanceRun: 0,
    coinCount: 0,
    respawnCount: 0,
    activeTurnPrompt: null,
    overGap: false,
    lastSafeSegment: 0,
    lastSafeLocalS: 0.5,
    lastSafeLane: startLane,
    heldItem: null,
    nitroTimer: 0,
    magnetTimer: 0,
    jetpackTimer: 0,
    shieldActive: false,
    stunTimer: 0,
    frozenTimer: 0,
    slimeSlowTimer: 0,
    spinAngle: 0,
    finished: false,
    finishTime: null,
    rank: 1,
    aiBaseSpeedFactor: def.baseSpeedFactor,
    aiItemUseDelay: 1.0,
    aiLaneCooldown: 0,
    aiSkill: def.skill,
  };
}

export interface RaceInitOptions {
  mode?: GameMode;
  cityId?: number;
  careerStage?: number;
  championshipRound?: number;
}

export const TRAIN_ROOF_Y = 2.05;
export const ENDLESS_LOCATION_INTERVAL_SEC = 20;

function resolveTrackPositionAtGlobalS(
  track: TrackData,
  globalS: number,
): { segmentIndex: number; localS: number } {
  const clampedS = Math.max(0, globalS);
  for (let i = 0; i < track.segments.length; i++) {
    const seg = track.segments[i];
    if (clampedS <= seg.sEnd || i === track.segments.length - 1) {
      return {
        segmentIndex: i,
        localS: Math.max(0, Math.min(seg.length, clampedS - seg.sStart)),
      };
    }
  }
  return { segmentIndex: 0, localS: 0 };
}

function createInitialParkourChaseState(
  track: TrackData,
  phase: GamePhase,
  player: RunnerState,
): ParkourChaseState {
  const isIntro = phase === 'intro';
  const seg0 = track.segments[0];
  const guardLocalS = isIntro ? 4.2 : Math.max(0, player.localS - CHASER_BASE_DIST);
  const guardLat = isIntro ? 0.72 : player.lateralOffset;
  const guardPose = sampleSegment(seg0, guardLocalS, guardLat);

  if (isIntro) {
    // Player approaches from behind the starting line to snatch the Golden Relic on the run!
    player.localS = -3.8;
    player.globalS = 0;
    player.lateralOffset = 0.25;
    player.speed = BASE_RUN_SPEED * 0.92;
    const pPose = sampleSegment(seg0, player.localS, player.lateralOffset);
    player.worldX = pPose.x;
    player.worldY = pPose.y;
    player.worldZ = pPose.z;
    player.yaw = pPose.yaw;
  }

  return {
    active: true,
    introTimer: isIntro ? 0 : SNATCH_INTRO_DURATION,
    introDuration: SNATCH_INTRO_DURATION,
    snatchTriggered: !isIntro,
    shoutTriggered: !isIntro,
    relicHeldBy: isIntro ? 'guard' : 'player',
    chaserSegmentIndex: 0,
    chaserLocalS: guardLocalS,
    chaserGlobalS: guardLocalS,
    chaserLateralOffset: guardLat,
    chaserY: 0,
    chaserVy: 0,
    chaserGrounded: true,
    chaserSlideTimer: 0,
    chaserYaw: isIntro ? guardPose.yaw + Math.PI * 0.78 : guardPose.yaw,
    chaserWorldX: guardPose.x,
    chaserWorldY: guardPose.y,
    chaserWorldZ: guardPose.z,
    chaserSpeed: isIntro ? 0 : BASE_RUN_SPEED,
    gapMeters: CHASER_BASE_DIST,
    dangerLevel: 0,
    stumbleTimer: 0,
    capturedReason: null,
    captureAnimTimer: 0,
    escapedAtFinish: false,
  };
}

export function createInitialRaceState(
  track: TrackData,
  phase: GamePhase = 'title',
  racerCount = 4,
  options?: RaceInitOptions,
): RaceSimState {
  const mode: GameMode = options?.mode ?? 'championship';
  const defaultCount =
    mode === 'endless' || mode === 'career_100' ? 1 : racerCount;
  const count = Math.max(1, Math.min(RUNNER_ROSTER.length, Math.round(defaultCount)));
  const activeRoster = RUNNER_ROSTER.slice(0, count);
  const gridOffsets = computeStartGridOffsets(count, TRACK_WIDTH);

  // Place player in a central grid slot, and distribute AI rivals symmetrically across remaining columns
  const playerSlot = Math.floor(count / 2);
  const rivalSlots: number[] = [];
  for (let i = 0; i < count; i++) {
    if (i !== playerSlot) rivalSlots.push(i);
  }

  let rivalCursor = 0;
  const runners = activeRoster.map((def) => {
    const slotIdx = def.isPlayer ? playerSlot : rivalSlots[rivalCursor++];
    return createRunner(track, def, gridOffsets[slotIdx], phase);
  });

  const player = runners[0];
  const initialStep: CountdownStep = phase === 'countdown' ? 3 : null;
  const trains = spawnInitialTrainsForTrack(track, mode);
  const chase =
    mode === 'career_100' ? createInitialParkourChaseState(track, phase, player) : undefined;
  const state: RaceSimState = {
    mode,
    worldId: track.worldId,
    cityId: options?.cityId ?? track.worldId,
    careerStage: options?.careerStage ?? 1,
    championshipRound: options?.championshipRound ?? 1,
    phase,
    elapsedTime: 0,
    countdownTimer: 0,
    countdownStep: initialStep,
    countdownEmitted: 0,
    goBannerTimer: 0,
    raceTimeSinceGo: 0,
    hitstopTimer: 0,
    cameraTrauma: 0,
    runners,
    player,
    collectedCoins: new Set<number>(),
    boxCooldowns: new Map<number, number>(),
    projectiles: [],
    slimeTraps: [],
    trains,
    nextEntityId: 1,
    standings: [],
    statusCallout: null,
    statusCalloutTimer: 0,
    rngState: 93821 + track.worldId * 7919,
    endlessLap: 1,
    endlessDistance: 0,
    endlessCapturedReason: null,
    starsEarned: 0,
    chase,
  };
  updateRankings(state, track);
  return state;
}

function nextSimRand(state: RaceSimState): number {
  state.rngState = (state.rngState * 16807) % 2147483647;
  return (state.rngState - 1) / 2147483646;
}

function pickRandomPowerUp(state: RaceSimState, runner: RunnerState): PowerUpKind {
  const r = nextSimRand(state);
  if (state.mode === 'career_100') {
    return PARKOUR_SOLO_POWERUPS[Math.floor(r * PARKOUR_SOLO_POWERUPS.length) % PARKOUR_SOLO_POWERUPS.length];
  }
  // Slight rubber-band weighting by rank
  if (runner.rank === 1) {
    const firstPool: PowerUpKind[] = ['shield', 'slime', 'magnet', 'nitro', 'jetpack', 'freeze', 'rocket'];
    return firstPool[Math.floor(r * firstPool.length) % firstPool.length];
  }
  if (runner.rank >= 4) {
    const backPool: PowerUpKind[] = ['nitro', 'rocket', 'jetpack', 'freeze', 'magnet', 'shield', 'slime'];
    return backPool[Math.floor(r * backPool.length) % backPool.length];
  }
  return ALL_POWERUPS[Math.floor(r * ALL_POWERUPS.length) % ALL_POWERUPS.length];
}

function clampLane(n: number): LaneIndex {
  if (n <= -2) return -2;
  if (n === -1) return -1;
  if (n === 1) return 1;
  if (n >= 2) return 2;
  return 0;
}

function getUpcomingTurnSegment(
  track: TrackData,
  segIndex: number,
  localS: number,
  nitroActive = false,
): { seg: TrackSegment; inZone: boolean; approaching: boolean } | null {
  const cur = track.segments[segIndex];
  if (cur && (cur.type === 'corner_left' || cur.type === 'corner_right')) {
    return {
      seg: cur,
      inZone: localS >= -0.4 && localS <= CORNER_SIZE - 0.35,
      approaching: true,
    };
  }
  const next = track.segments[segIndex + 1];
  if (next && (next.type === 'corner_left' || next.type === 'corner_right')) {
    const distToCorner = cur.length - localS;
    if (distToCorner <= 17.5) {
      return {
        seg: next,
        inZone: distToCorner <= (nitroActive ? 2.4 : 1.4),
        approaching: true,
      };
    }
  }
  return null;
}

function executeCornerTurn(
  runner: RunnerState,
  track: TrackData,
  cornerSeg: TrackSegment,
  events: PlayerActionEvent[],
): void {
  const nextIndex = cornerSeg.index + 1;
  const nextSeg = track.segments[nextIndex];
  if (!nextSeg) return;

  const curSeg = track.segments[runner.segmentIndex];
  const curPose = sampleSegment(curSeg, runner.localS, runner.lateralOffset);

  const nextFwd = forwardFromYaw(nextSeg.startYaw);
  const nextRgt = rightFromYaw(nextSeg.startYaw);

  const dx = curPose.x - nextSeg.startPos.x;
  const dz = curPose.z - nextSeg.startPos.z;

  const projForward = dx * nextFwd.x + dz * nextFwd.z;
  const projRight = dx * nextRgt.x + dz * nextRgt.z;

  const isSolo = Boolean(track.isSoloParkour);
  const maxLat = isSolo ? LANE_WIDTH * 1.15 : LANE_WIDTH * 2.15;
  const clampedRight = Math.max(-maxLat, Math.min(maxLat, projRight));
  const clampedFwd = Math.max(-CORNER_SIZE + 1.2, Math.min(0.8, projForward));

  runner.segmentIndex = nextIndex;
  runner.localS = clampedFwd;
  runner.lateralOffset = clampedRight;
  const rawLane = Math.round(clampedRight / LANE_WIDTH);
  const boundedLane = isSolo ? Math.max(-1, Math.min(1, rawLane)) : rawLane;
  runner.targetLane = clampLane(boundedLane);
  if (runner.isPlayer) runner.laneBias = 0;
  runner.lateralVelocity = 0;
  runner.turnBufferDir = null;
  runner.turnBufferTimer = 0;
  runner.turnBank = cornerSeg.turnDir === 'left' ? 1.0 : -1.0;

  runner.lastSafeSegment = nextIndex;
  runner.lastSafeLocalS = Math.max(1.5, clampedFwd);
  runner.lastSafeLane = runner.targetLane;

  events.push({ type: 'turn_90', runnerId: runner.id, dir: cornerSeg.turnDir! });
}

function findSafeRespawnPoint(
  track: TrackData,
  runner: RunnerState,
  reason: 'fall' | 'obstacle' | 'missed_turn' | 'train',
): { segIndex: number; localS: number; lane: LaneIndex } {
  const curSeg = track.segments[runner.segmentIndex];

  if (reason === 'missed_turn' && curSeg) {
    if (curSeg.type === 'corner_left' || curSeg.type === 'corner_right') {
      const prevIdx = Math.max(0, curSeg.index - 1);
      const prevSeg = track.segments[prevIdx];
      return {
        segIndex: prevIdx,
        localS: Math.max(2, prevSeg.length - 10),
        lane: 0,
      };
    }
  }

  if (curSeg && curSeg.type !== 'corner_left' && curSeg.type !== 'corner_right') {
    let safeS = Math.max(1.5, Math.min(curSeg.length - 4, runner.localS));
    const segGaps = track.obstacles.filter(
      (o) => o.segmentIndex === curSeg.index && o.kind === 'gap',
    );
    for (const gap of segGaps) {
      if (safeS >= gap.localS - 1.5 && safeS <= gap.localS + gap.length + 1.5) {
        safeS = Math.max(1.5, gap.localS - 7.5);
      }
    }
    return {
      segIndex: curSeg.index,
      localS: safeS,
      lane: runner.targetLane,
    };
  }

  return {
    segIndex: runner.lastSafeSegment,
    localS: runner.lastSafeLocalS,
    lane: runner.lastSafeLane,
  };
}

export function triggerRunnerRespawn(
  runner: RunnerState,
  race: RaceSimState,
  track: TrackData,
  reason: 'fall' | 'obstacle' | 'missed_turn' | 'train',
  events: PlayerActionEvent[],
): void {
  const safe = findSafeRespawnPoint(track, runner, reason);
  runner.segmentIndex = safe.segIndex;
  runner.localS = safe.localS;
  runner.targetLane = safe.lane;
  runner.lateralOffset = safe.lane * LANE_WIDTH + runner.laneBias;
  runner.lateralVelocity = 0;
  runner.y = 0;
  runner.vy = 0;
  runner.grounded = true;
  runner.jumpsUsed = 0;
  runner.slideTimer = 0;
  runner.flipProgress = 0;
  runner.boostTimer = 0;
  runner.nitroTimer = 0;
  runner.jetpackTimer = 0;
  runner.stunTimer = 0;
  runner.frozenTimer = 0;
  runner.slimeSlowTimer = 0;
  runner.overGap = false;
  runner.respawnTimer = RESPAWN_INVINCIBILITY_DURATION;
  runner.respawnCount += 1;

  if (runner.isPlayer) {
    race.hitstopTimer = HITSTOP_DURATION;
    race.cameraTrauma = 0.65;
  }

  const pose = sampleSegment(
    track.segments[runner.segmentIndex],
    runner.localS,
    runner.lateralOffset,
  );
  runner.worldX = pose.x;
  runner.worldY = pose.y;
  runner.worldZ = pose.z;
  runner.yaw = pose.yaw;

  events.push({ type: 'respawn', runnerId: runner.id, reason });
}

export function triggerParkourCapture(
  race: RaceSimState,
  track: TrackData,
  reason: CaptureReason,
  events: PlayerActionEvent[],
): void {
  const player = race.player;
  const chase = race.chase;
  if (!chase) return;

  if (reason === 'fall' || reason === 'missed_turn') {
    const safe = findSafeRespawnPoint(track, player, reason);
    player.segmentIndex = safe.segIndex;
    player.localS = safe.localS;
    player.targetLane = safe.lane;
    player.lateralOffset = safe.lane * LANE_WIDTH;
  }

  player.y = 0;
  player.vy = 0;
  player.grounded = true;
  player.slideTimer = 0;
  player.speed = 0;
  player.respawnTimer = 0;

  const seg = track.segments[player.segmentIndex];
  const pPose = sampleSegment(seg, player.localS, player.lateralOffset);
  player.worldX = pPose.x;
  player.worldY = pPose.y;
  player.worldZ = pPose.z;
  player.yaw = pPose.yaw;

  // Guard steps directly over the caught player holding back the Golden Phone / Relic!
  const guardS = Math.min(seg.length - 0.5, player.localS + 1.15);
  const gPose = sampleSegment(seg, guardS, player.lateralOffset + 0.18);
  chase.chaserSegmentIndex = player.segmentIndex;
  chase.chaserLocalS = guardS;
  chase.chaserGlobalS = seg.sStart + guardS;
  chase.chaserLateralOffset = player.lateralOffset + 0.18;
  chase.chaserY = 0;
  chase.chaserVy = 0;
  chase.chaserGrounded = true;
  chase.chaserSlideTimer = 0;
  chase.chaserSpeed = 0;
  chase.chaserWorldX = gPose.x;
  chase.chaserWorldY = gPose.y;
  chase.chaserWorldZ = gPose.z;
  chase.chaserYaw = pPose.yaw + Math.PI * 0.92;
  chase.gapMeters = 0;
  chase.dangerLevel = 1;
  chase.stumbleTimer = 0;
  chase.relicHeldBy = 'guard';
  chase.capturedReason = reason;
  chase.captureAnimTimer = 0;

  race.phase = 'captured';
  race.hitstopTimer = 0;
  race.cameraTrauma = 0.72;
  const soloWorld = getSoloChaseWorld(race.worldId);
  setCallout(race, `CAUGHT BY ${soloWorld.chaserName.toUpperCase()}!`, 2.5);

  events.push({
    type: 'captured',
    reason,
    x: player.worldX,
    y: player.worldY + 1.0,
    z: player.worldZ,
  });
}

function triggerEndlessCrash(
  race: RaceSimState,
  reason: CaptureReason,
  events: PlayerActionEvent[],
): void {
  const player = race.player;
  player.speed = 0;
  player.vy = 0;
  player.slideTimer = 0;
  player.respawnTimer = 0;
  race.endlessDistance = player.distanceRun;
  race.endlessCapturedReason = reason;
  race.phase = 'captured';
  race.hitstopTimer = 0;
  race.cameraTrauma = 0.72;
  const headline =
    reason === 'train'
      ? 'HIT BY TRAIN!'
      : reason === 'fall'
        ? 'FELL OFF THE COURSE!'
        : reason === 'missed_turn'
          ? 'MISSED THE TURN!'
          : 'HIT AN OBSTACLE!';
  setCallout(race, headline, 2.5);

  events.push({
    type: 'captured',
    reason,
    x: player.worldX,
    y: player.worldY + 1.0,
    z: player.worldZ,
  });
}

function handleRunnerHazard(
  runner: RunnerState,
  race: RaceSimState,
  track: TrackData,
  reason: 'fall' | 'obstacle' | 'missed_turn',
  events: PlayerActionEvent[],
): void {
  if (race.mode === 'career_100' && runner.isPlayer && race.chase) {
    // Solo Parkour Challenge: one mistake means immediate loss (no stumble grace, no respawn).
    // Respawn is reserved strictly for the race modes.
    const captureReason: CaptureReason = reason === 'obstacle' ? 'crash' : reason;
    triggerParkourCapture(race, track, captureReason, events);
    return;
  }

  if (race.mode === 'endless' && runner.isPlayer) {
    // Endless Mode: zero respawns — any obstacle hit or fall ends the run immediately.
    const captureReason: CaptureReason = reason === 'obstacle' ? 'crash' : reason;
    triggerEndlessCrash(race, captureReason, events);
    return;
  }

  triggerRunnerRespawn(runner, race, track, reason, events);
}

function isOverGapAt(
  obstacles: ObstacleDef[],
  segIndex: number,
  localS: number,
): boolean {
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    if (obs.segmentIndex === segIndex && obs.kind === 'gap') {
      if (localS >= obs.localS + 0.35 && localS <= obs.localS + obs.length - 0.35) {
        return true;
      }
    }
  }
  return false;
}

function setCallout(race: RaceSimState, text: string, duration = 1.6): void {
  race.statusCallout = text;
  race.statusCalloutTimer = duration;
}

function findNearestRunnerAhead(race: RaceSimState, shooter: RunnerState): RunnerState | null {
  let best: RunnerState | null = null;
  let bestGap = Infinity;
  for (const r of race.runners) {
    if (r.id === shooter.id || r.finished) continue;
    const gap = r.globalS - shooter.globalS;
    if (gap > 1.0 && gap < bestGap) {
      bestGap = gap;
      best = r;
    }
  }
  return best;
}

export function activateRunnerItem(
  runner: RunnerState,
  race: RaceSimState,
  track: TrackData,
  events: PlayerActionEvent[],
): boolean {
  const item = runner.heldItem;
  if (!item) return false;
  runner.heldItem = null;

  events.push({
    type: 'use_item',
    runnerId: runner.id,
    item,
    x: runner.worldX,
    y: runner.worldY + 1.0,
    z: runner.worldZ,
  });

  switch (item) {
    case 'nitro':
      runner.nitroTimer = NITRO_DURATION;
      runner.speed = BASE_RUN_SPEED * 2.0;
      if (runner.isPlayer) setCallout(race, 'NITRO BOOST! 2X SPEED');
      break;
    case 'magnet':
      runner.magnetTimer = MAGNET_DURATION;
      if (runner.isPlayer) setCallout(race, 'COIN MAGNET ACTIVE!');
      break;
    case 'jetpack':
      runner.jetpackTimer = JETPACK_DURATION;
      runner.grounded = false;
      runner.slideTimer = 0;
      runner.vy = 0;
      if (runner.isPlayer) setCallout(race, 'JETPACK ENGAGED!');
      break;
    case 'shield':
      runner.shieldActive = true;
      if (runner.isPlayer) setCallout(race, 'ENERGY SHIELD READY!');
      break;
    case 'rocket':
    case 'freeze': {
      const target = findNearestRunnerAhead(race, runner);
      const seg = track.segments[runner.segmentIndex];
      const spawnS = runner.localS + 1.2;
      const pose = sampleSegment(seg, spawnS, runner.lateralOffset);
      const proj: ActiveProjectile = {
        id: race.nextEntityId++,
        kind: item,
        ownerId: runner.id,
        targetId: target ? target.id : null,
        segmentIndex: runner.segmentIndex,
        localS: spawnS,
        lateralOffset: runner.lateralOffset,
        speed: item === 'rocket' ? 44 : 46,
        ttl: 4.5,
        worldX: pose.x,
        worldY: pose.y + 1.05,
        worldZ: pose.z,
        yaw: pose.yaw,
      };
      race.projectiles.push(proj);
      if (runner.isPlayer) {
        setCallout(
          race,
          item === 'rocket'
            ? target
              ? `ROCKET LOCKED ON ${target.name.toUpperCase()}!`
              : 'ROCKET LAUNCHED!'
            : target
              ? `ICE BALL LOCKED ON ${target.name.toUpperCase()}!`
              : 'ICE BALL LAUNCHED!',
        );
      }
      break;
    }
    case 'slime': {
      const seg = track.segments[runner.segmentIndex];
      const dropS = Math.max(0.5, runner.localS - 1.5);
      const pose = sampleSegment(seg, dropS, runner.lateralOffset);
      const trap: ActiveSlimeTrap = {
        id: race.nextEntityId++,
        ownerId: runner.id,
        segmentIndex: runner.segmentIndex,
        localS: dropS,
        lateralOffset: runner.lateralOffset,
        ttl: 14.0,
        worldX: pose.x,
        worldY: pose.y + 0.04,
        worldZ: pose.z,
        yaw: pose.yaw,
      };
      race.slimeTraps.push(trap);
      if (runner.isPlayer) setCallout(race, 'SLIME TRAP DROPPED!');
      break;
    }
  }

  return true;
}

function computeAiInput(
  ai: RunnerState,
  race: RaceSimState,
  track: TrackData,
  dt: number,
): SimInput {
  const input = createEmptyInput();
  if (ai.finished || ai.stunTimer > 0 || ai.frozenTimer > 0) return input;

  if (ai.aiLaneCooldown > 0) ai.aiLaneCooldown = Math.max(0, ai.aiLaneCooldown - dt);

  // 1. Corner turning
  const turnInfo = getUpcomingTurnSegment(track, ai.segmentIndex, ai.localS, ai.nitroTimer > 0);
  if (turnInfo && turnInfo.inZone && turnInfo.seg.turnDir) {
    // AI turns smoothly near center of corner zone
    const inCorner = ai.segmentIndex === turnInfo.seg.index;
    const readyToTurn = inCorner ? ai.localS >= 2.2 : false;
    if (readyToTurn) {
      if (turnInfo.seg.turnDir === 'left') input.leftJustPressed = true;
      else input.rightJustPressed = true;
      return input;
    }
  }

  // 2. Look ahead for obstacles on current segment
  const seg = track.segments[ai.segmentIndex];
  const lookAheadDist = Math.max(10.5, ai.speed * 0.62);

  for (let i = 0; i < track.obstacles.length; i++) {
    const obs = track.obstacles[i];
    if (obs.segmentIndex !== ai.segmentIndex) continue;
    const dist = obs.localS - ai.localS;

    if (obs.kind === 'gap') {
      if (dist > 0.2 && dist < 3.4 && ai.grounded && ai.jetpackTimer <= 0) {
        input.jumpJustPressed = true;
      } else if (
        !ai.grounded &&
        ai.jumpsUsed === 1 &&
        ai.vy < 1.5 &&
        obs.length > 6.0 &&
        ai.localS > obs.localS + 1.5 &&
        ai.localS < obs.localS + obs.length - 1.2 &&
        ai.jetpackTimer <= 0
      ) {
        input.doubleJumpJustPressed = true;
      }
    } else if (obs.kind === 'pipe') {
      if (dist > 0.4 && dist < 4.8 && ai.slideTimer <= 0 && ai.grounded && ai.jetpackTimer <= 0) {
        // High-skill AI slides reliably; slight chance to slip if distracted
        if (ai.aiSkill > 0.8 || nextSimRand(race) < ai.aiSkill) {
          input.slideJustPressed = true;
        }
      }
      } else if (obs.kind === 'ac_unit') {
      if (
        dist > 0.8 &&
        dist < lookAheadDist &&
        obs.lanes.includes(ai.targetLane) &&
        ai.aiLaneCooldown <= 0 &&
        ai.jetpackTimer <= 0
      ) {
        const safeLanes: LaneIndex[] = ([-2, -1, 0, 1, 2] as LaneIndex[]).filter(
          (l) => !obs.lanes.includes(l),
        );
        if (safeLanes.length > 0) {
          // Pick nearest safe lane
          safeLanes.sort(
            (a, b) => Math.abs(a - ai.targetLane) - Math.abs(b - ai.targetLane),
          );
          const chosen = safeLanes[0];
          if (chosen < ai.targetLane) input.leftJustPressed = true;
          else if (chosen > ai.targetLane) input.rightJustPressed = true;
          ai.aiLaneCooldown = 0.34;
        }
      }
    }
  }

  // 2b. Avoid oncoming city trains in 4-Player World Tour
  if (ai.aiLaneCooldown <= 0 && ai.jetpackTimer <= 0 && ai.y < TRAIN_ROOF_Y - 0.35 && race.trains.length > 0) {
    let trainThreat = false;
    const blockedTrainLanes = new Set<LaneIndex>();
    for (let i = 0; i < race.trains.length; i++) {
      const tr = race.trains[i];
      if (tr.segmentIndex !== ai.segmentIndex) continue;
      const frontDist = (tr.localS - tr.length * 0.5) - ai.localS;
      const rearDist = (tr.localS + tr.length * 0.5) - ai.localS;
      if (rearDist > -1.5 && frontDist < 26.0) {
        blockedTrainLanes.add(tr.lane);
        if (tr.lane === ai.targetLane || Math.abs(tr.lane * LANE_WIDTH - ai.lateralOffset) < 1.65) {
          trainThreat = true;
        }
      }
    }
    if (trainThreat) {
      const safeLanes = ([-2, -1, 0, 1, 2] as LaneIndex[]).filter((l) => !blockedTrainLanes.has(l));
      if (safeLanes.length > 0) {
        safeLanes.sort((a, b) => Math.abs(a - ai.targetLane) - Math.abs(b - ai.targetLane));
        const chosen = safeLanes[0];
        if (chosen < ai.targetLane) input.leftJustPressed = true;
        else if (chosen > ai.targetLane) input.rightJustPressed = true;
        ai.aiLaneCooldown = 0.25;
      }
    }
  }

  // 3. Avoid slime traps ahead
  if (ai.aiLaneCooldown <= 0 && ai.jetpackTimer <= 0) {
    for (let i = 0; i < race.slimeTraps.length; i++) {
      const trap = race.slimeTraps[i];
      if (trap.ownerId === ai.id || trap.segmentIndex !== ai.segmentIndex) continue;
      const dist = trap.localS - ai.localS;
      if (dist > 1.2 && dist < 8.5 && Math.abs(trap.lateralOffset - ai.lateralOffset) < 1.35) {
        if (ai.targetLane < 2) input.rightJustPressed = true;
        else input.leftJustPressed = true;
        ai.aiLaneCooldown = 0.4;
        break;
      }
    }
  }

  // 4b. During opening 5s launch window, return to preferred starting column once clear of obstacles
  if (
    race.raceTimeSinceGo < 5.0 &&
    ai.aiLaneCooldown <= 0 &&
    seg.type !== 'corner_left' &&
    seg.type !== 'corner_right'
  ) {
    const preferredLane = clampLane(Math.round(ai.preferredLaneOffset / LANE_WIDTH));
    if (ai.targetLane !== preferredLane) {
      const blocked = track.obstacles.some(
        (obs) =>
          obs.segmentIndex === ai.segmentIndex &&
          obs.kind === 'ac_unit' &&
          obs.lanes.includes(preferredLane) &&
          obs.localS - ai.localS > -1.5 &&
          obs.localS - ai.localS < lookAheadDist,
      );
      if (!blocked) {
        if (preferredLane < ai.targetLane) input.leftJustPressed = true;
        else if (preferredLane > ai.targetLane) input.rightJustPressed = true;
        ai.aiLaneCooldown = 0.35;
      }
    }
  }

  // 4. Steer slightly for mystery boxes when safe (skip during opening 4.5s launch so runners don't clump)
  if (
    race.raceTimeSinceGo >= 4.5 &&
    ai.heldItem === null &&
    ai.aiLaneCooldown <= 0 &&
    seg.type !== 'corner_left' &&
    seg.type !== 'corner_right'
  ) {
    for (let i = 0; i < track.mysteryBoxes.length; i++) {
      const box = track.mysteryBoxes[i];
      if (box.segmentIndex !== ai.segmentIndex) continue;
      if ((race.boxCooldowns.get(box.id) ?? 0) > 0) continue;
      const dist = box.localS - ai.localS;
      if (dist > 3.0 && dist < 9.5 && box.lane !== ai.targetLane) {
        if (box.lane < ai.targetLane) input.leftJustPressed = true;
        else if (box.lane > ai.targetLane) input.rightJustPressed = true;
        ai.aiLaneCooldown = 0.65;
        break;
      }
    }
  }

  // 5. Intelligent power-up usage
  if (ai.heldItem) {
    ai.aiItemUseDelay -= dt;
    if (ai.aiItemUseDelay <= 0) {
      let shouldFire = true;
      if (ai.heldItem === 'rocket' || ai.heldItem === 'freeze') {
        const ahead = findNearestRunnerAhead(race, ai);
        shouldFire = ahead !== null && ahead.globalS - ai.globalS < 48;
      } else if (ai.heldItem === 'slime') {
        const someoneBehind = race.runners.some(
          (r) => r.id !== ai.id && r.globalS < ai.globalS && ai.globalS - r.globalS < 28,
        );
        shouldFire = someoneBehind;
      }
      if (shouldFire) {
        input.useItemJustPressed = true;
        ai.aiItemUseDelay = 1.1 + nextSimRand(race) * 1.1;
      } else {
        ai.aiItemUseDelay = 0.35;
      }
    }
  }

  return input;
}

function stepSingleRunner(
  runner: RunnerState,
  race: RaceSimState,
  track: TrackData,
  input: SimInput,
  dt: number,
  worldSpeedScale: number,
  events: PlayerActionEvent[],
): void {
  // Timers
  if (runner.respawnTimer > 0) runner.respawnTimer = Math.max(0, runner.respawnTimer - dt);
  if (runner.boostTimer > 0) runner.boostTimer = Math.max(0, runner.boostTimer - dt);
  if (runner.slideTimer > 0) runner.slideTimer = Math.max(0, runner.slideTimer - dt);
  if (runner.nitroTimer > 0) runner.nitroTimer = Math.max(0, runner.nitroTimer - dt);
  if (runner.magnetTimer > 0) runner.magnetTimer = Math.max(0, runner.magnetTimer - dt);
  if (runner.jetpackTimer > 0) runner.jetpackTimer = Math.max(0, runner.jetpackTimer - dt);
  if (runner.stunTimer > 0) runner.stunTimer = Math.max(0, runner.stunTimer - dt);
  if (runner.frozenTimer > 0) runner.frozenTimer = Math.max(0, runner.frozenTimer - dt);
  if (runner.slimeSlowTimer > 0) {
    runner.slimeSlowTimer = Math.max(0, runner.slimeSlowTimer - dt);
    runner.spinAngle += dt * 13.5;
  } else {
    runner.spinAngle *= Math.exp(-12 * dt);
  }

  if (runner.jumpBufferTimer > 0) runner.jumpBufferTimer = Math.max(0, runner.jumpBufferTimer - dt);
  if (runner.dblJumpBufferTimer > 0) runner.dblJumpBufferTimer = Math.max(0, runner.dblJumpBufferTimer - dt);
  if (runner.turnBufferTimer > 0) {
    runner.turnBufferTimer = Math.max(0, runner.turnBufferTimer - dt);
    if (runner.turnBufferTimer === 0) runner.turnBufferDir = null;
  }
  if (runner.flipProgress > 0) {
    runner.flipProgress = Math.min(1, runner.flipProgress + dt * 3.1);
    if (runner.flipProgress >= 1) runner.flipProgress = 0;
  }
  runner.turnBank *= Math.exp(-9.0 * dt);

  if (runner.finished) {
    // Gentle coast after finish line
    runner.speed *= Math.exp(-3.5 * dt);
    const seg = track.segments[runner.segmentIndex];
    runner.localS = Math.min(seg.length - 2.5, runner.localS + runner.speed * dt);
    const pose = sampleSegment(seg, runner.localS, runner.lateralOffset);
    runner.worldX = pose.x;
    runner.worldY = pose.y + runner.y;
    runner.worldZ = pose.z;
    runner.yaw = pose.yaw;
    return;
  }

  const immobilized = runner.frozenTimer > 0 || runner.stunTimer > 0;

  if (input.useItemJustPressed && !immobilized) {
    activateRunnerItem(runner, race, track, events);
  }

  const turnInfo = getUpcomingTurnSegment(
    track,
    runner.segmentIndex,
    runner.localS,
    runner.nitroTimer > 0,
  );
  runner.activeTurnPrompt =
    turnInfo && turnInfo.approaching ? (turnInfo.seg.turnDir ?? null) : null;

  if (!immobilized) {
    const maxLaneBound: LaneIndex = race.mode === 'career_100' ? 1 : 2;
    const minLaneBound: LaneIndex = race.mode === 'career_100' ? -1 : -2;

    if (input.leftJustPressed) {
      if (turnInfo && turnInfo.inZone && turnInfo.seg.turnDir === 'left') {
        executeCornerTurn(runner, track, turnInfo.seg, events);
      } else if (turnInfo && turnInfo.approaching && turnInfo.seg.turnDir === 'left') {
        runner.turnBufferDir = 'left';
        runner.turnBufferTimer = TURN_BUFFER_TIME;
        if (runner.targetLane > minLaneBound) {
          runner.targetLane = clampLane(runner.targetLane - 1);
          if (runner.isPlayer) runner.laneBias = 0;
          events.push({ type: 'lane_switch', runnerId: runner.id, dir: -1 });
        }
      } else if (runner.targetLane > minLaneBound) {
        runner.targetLane = clampLane(runner.targetLane - 1);
        if (runner.isPlayer) runner.laneBias = 0;
        events.push({ type: 'lane_switch', runnerId: runner.id, dir: -1 });
      }
    }

    if (input.rightJustPressed) {
      if (turnInfo && turnInfo.inZone && turnInfo.seg.turnDir === 'right') {
        executeCornerTurn(runner, track, turnInfo.seg, events);
      } else if (turnInfo && turnInfo.approaching && turnInfo.seg.turnDir === 'right') {
        runner.turnBufferDir = 'right';
        runner.turnBufferTimer = TURN_BUFFER_TIME;
        if (runner.targetLane < maxLaneBound) {
          runner.targetLane = clampLane(runner.targetLane + 1);
          if (runner.isPlayer) runner.laneBias = 0;
          events.push({ type: 'lane_switch', runnerId: runner.id, dir: 1 });
        }
      } else if (runner.targetLane < maxLaneBound) {
        runner.targetLane = clampLane(runner.targetLane + 1);
        if (runner.isPlayer) runner.laneBias = 0;
        events.push({ type: 'lane_switch', runnerId: runner.id, dir: 1 });
      }
    }

    if (runner.turnBufferDir) {
      const freshTurn = getUpcomingTurnSegment(
        track,
        runner.segmentIndex,
        runner.localS,
        runner.nitroTimer > 0,
      );
      if (freshTurn && freshTurn.inZone && freshTurn.seg.turnDir === runner.turnBufferDir) {
        executeCornerTurn(runner, track, freshTurn.seg, events);
      }
    }

    if (runner.jetpackTimer <= 0) {
      if (input.jumpJustPressed) {
        if (!runner.grounded && runner.coyoteTimer <= 0 && runner.jumpsUsed === 1) {
          runner.dblJumpBufferTimer = JUMP_BUFFER_TIME;
        } else {
          runner.jumpBufferTimer = JUMP_BUFFER_TIME;
        }
      }

      if (input.doubleJumpJustPressed) {
        if (runner.grounded || runner.coyoteTimer > 0) {
          runner.jumpBufferTimer = JUMP_BUFFER_TIME;
        } else {
          runner.dblJumpBufferTimer = JUMP_BUFFER_TIME;
        }
      }

      if (input.slideJustPressed) {
        runner.slideTimer = SLIDE_DURATION;
        if (!runner.grounded) {
          runner.vy = Math.min(runner.vy, FAST_FALL_VELOCITY);
        }
        events.push({ type: 'slide', runnerId: runner.id });
      }

      if (runner.jumpBufferTimer > 0 && (runner.grounded || runner.coyoteTimer > 0)) {
        runner.vy = JUMP_VELOCITY;
        runner.grounded = false;
        runner.coyoteTimer = 0;
        runner.jumpsUsed = 1;
        runner.jumpBufferTimer = 0;
        runner.slideTimer = 0;
        events.push({ type: 'jump', runnerId: runner.id });
      }

      if (runner.dblJumpBufferTimer > 0 && !runner.grounded && runner.jumpsUsed < 2) {
        runner.vy = DOUBLE_JUMP_VELOCITY;
        runner.jumpsUsed = 2;
        runner.dblJumpBufferTimer = 0;
        runner.slideTimer = 0;
        runner.flipProgress = 0.01;
        events.push({ type: 'double_jump', runnerId: runner.id });
      }
    }
  }

  // Compute target forward speed
  const baseSpeed = BASE_RUN_SPEED * worldSpeedScale;
  let targetSpeed = baseSpeed;

  if (!runner.isPlayer) {
    // AI distinct speed + subtle rubber-banding to keep races close & exciting
    const gapToPlayer = race.player.globalS - runner.globalS;
    const rubberBand = Math.max(-0.08, Math.min(0.09, gapToPlayer * 0.0022));
    targetSpeed = baseSpeed * (runner.aiBaseSpeedFactor + rubberBand);
  }

  if (runner.nitroTimer > 0) {
    targetSpeed = baseSpeed * 2.0;
  } else if (runner.jetpackTimer > 0) {
    targetSpeed = Math.max(targetSpeed, baseSpeed * 1.28);
  } else if (runner.boostTimer > 0) {
    targetSpeed = Math.max(targetSpeed, baseSpeed * 1.38);
  }

  if (runner.respawnTimer > 0) targetSpeed *= 0.92;
  if (race.mode === 'career_100' && runner.isPlayer && race.chase && race.chase.stumbleTimer > 0) {
    targetSpeed *= 0.62;
  }
  if (runner.slimeSlowTimer > 0) targetSpeed *= 0.42;
  if (immobilized) targetSpeed = 0;

  const speedAccel = immobilized ? 22.0 : 8.0;
  runner.speed += (targetSpeed - runner.speed) * (1 - Math.exp(-speedAccel * dt));

  const stepDist = runner.speed * dt;
  runner.localS += stepDist;
  runner.distanceRun += stepDist;

  // Lateral interpolation with multi-runner comfortable spacing
  const curSegForWidth = track.segments[runner.segmentIndex];
  const effectiveSegW = track.isSoloParkour ? 9.0 : curSegForWidth.width;
  const maxSafeLat = effectiveSegW * 0.5 - 0.75;
  const rawTargetLat = runner.targetLane * LANE_WIDTH + runner.laneBias;
  const targetLat = Math.max(-maxSafeLat, Math.min(maxSafeLat, rawTargetLat));
  const prevLat = runner.lateralOffset;
  const latFactor = 1 - Math.exp(-18.0 * dt);
  runner.lateralOffset += (targetLat - runner.lateralOffset) * latFactor;
  runner.lateralVelocity = dt > 0 ? (runner.lateralOffset - prevLat) / dt : 0;

  // Segment transitions
  let seg = track.segments[runner.segmentIndex];
  while (seg && runner.localS >= seg.length) {
    if (seg.type === 'corner_left' || seg.type === 'corner_right') {
      if (runner.respawnTimer <= 0 && runner.jetpackTimer <= 0) {
        handleRunnerHazard(runner, race, track, 'missed_turn', events);
        if (race.phase === 'captured') return;
      } else {
        executeCornerTurn(runner, track, seg, events);
      }
      seg = track.segments[runner.segmentIndex];
      break;
    }

    if (runner.segmentIndex + 1 < track.segments.length) {
      runner.localS -= seg.length;
      runner.segmentIndex += 1;
      seg = track.segments[runner.segmentIndex];
    } else {
      break;
    }
  }

  seg = track.segments[runner.segmentIndex];
  const overGap = isOverGapAt(track.obstacles, runner.segmentIndex, runner.localS);
  runner.overGap = overGap;

  let deckSurfaceY = 0;
  if (runner.jetpackTimer <= 0) {
    for (let i = 0; i < track.obstacles.length; i++) {
      const obs = track.obstacles[i];
      if (obs.segmentIndex === runner.segmentIndex && obs.kind === 'ramp') {
        if (
          runner.localS >= obs.localS &&
          runner.localS <= obs.localS + obs.length &&
          obs.lanes.includes(runner.targetLane)
        ) {
          const rampT = (runner.localS - obs.localS) / obs.length;
          deckSurfaceY = rampT * 1.15;
          if (runner.boostTimer <= 0.2) {
            runner.boostTimer = BOOST_DURATION;
            runner.speed = Math.max(runner.speed, obs.boostSpeed ?? 25.5);
            if (rampT > 0.72 && runner.grounded) {
              runner.vy = Math.max(runner.vy, 9.2);
              runner.grounded = false;
              runner.jumpsUsed = 1;
            }
            events.push({ type: 'speed_boost', runnerId: runner.id });
          }
        }
      }
    }

    // Allow runners to land and run smoothly on top of moving city trains.
    for (let i = 0; i < race.trains.length; i++) {
      const tr = race.trains[i];
      if (tr.segmentIndex !== runner.segmentIndex) continue;
      const halfLen = tr.length * 0.5;
      if (
        runner.localS >= tr.localS - halfLen - 0.35 &&
        runner.localS <= tr.localS + halfLen + 0.35 &&
        Math.abs(runner.lateralOffset - tr.lane * LANE_WIDTH) < 1.25 &&
        runner.y >= TRAIN_ROOF_Y - 0.35
      ) {
        deckSurfaceY = Math.max(deckSurfaceY, TRAIN_ROOF_Y);
      }
    }
  }

  // Vertical Physics (Jetpack vs Grounded vs Airborne)
  if (runner.jetpackTimer > 0) {
    runner.grounded = false;
    runner.vy = 0;
    runner.y += (JETPACK_HOVER_Y - runner.y) * (1 - Math.exp(-10 * dt));
    runner.jumpsUsed = 0;
    runner.coyoteTimer = 0;
  } else {
    if (runner.grounded) {
      if (overGap) {
        runner.grounded = false;
        runner.coyoteTimer = COYOTE_TIME;
      } else {
        runner.y = deckSurfaceY;
        runner.vy = 0;
        runner.jumpsUsed = 0;
        runner.coyoteTimer = COYOTE_TIME;
        if (
          seg.type !== 'corner_left' &&
          seg.type !== 'corner_right' &&
          runner.localS > 1.5 &&
          runner.localS < seg.length - 3
        ) {
          runner.lastSafeSegment = runner.segmentIndex;
          runner.lastSafeLocalS = runner.localS;
          runner.lastSafeLane = runner.targetLane;
        }
      }
    }

    if (!runner.grounded) {
      if (runner.coyoteTimer > 0) {
        runner.coyoteTimer = Math.max(0, runner.coyoteTimer - dt);
      }
      runner.vy -= GRAVITY * dt;
      runner.y += runner.vy * dt;

      if (!overGap && runner.y <= deckSurfaceY && runner.y >= deckSurfaceY - 0.65 && runner.vy <= 0) {
        runner.y = deckSurfaceY;
        runner.vy = 0;
        runner.grounded = true;
        runner.jumpsUsed = 0;
        runner.flipProgress = 0;
        events.push({ type: 'land', runnerId: runner.id });
      } else if (!overGap && runner.y < deckSurfaceY - 0.65) {
        handleRunnerHazard(runner, race, track, 'fall', events);
        if (race.phase === 'captured') return;
        seg = track.segments[runner.segmentIndex];
      }

      if (runner.y < -2.4) {
        handleRunnerHazard(runner, race, track, 'fall', events);
        if (race.phase === 'captured') return;
        seg = track.segments[runner.segmentIndex];
      }
    }
  }

  // Obstacle Collisions (pipes & AC units)
  if (runner.respawnTimer <= 0 && runner.jetpackTimer <= 0) {
    const runnerHeight = runner.slideTimer > 0 ? 0.62 : 1.52;
    const runnerBottom = runner.y;
    const runnerTop = runner.y + runnerHeight;

    for (let i = 0; i < track.obstacles.length; i++) {
      const obs = track.obstacles[i];
      if (obs.segmentIndex !== runner.segmentIndex) continue;
      if (obs.kind === 'gap' || obs.kind === 'ramp') continue;

      const sMin = obs.localS - 0.35;
      const sMax = obs.localS + obs.length + 0.35;
      if (runner.localS < sMin || runner.localS > sMax) continue;

      let hitObstacle = false;
      if (obs.kind === 'pipe') {
        hitObstacle = runnerTop > 0.92 && runnerBottom < 1.85;
      } else if (obs.kind === 'ac_unit') {
        let laneHit = false;
        for (const lane of obs.lanes) {
          if (Math.abs(runner.lateralOffset - lane * LANE_WIDTH) < 1.15) {
            laneHit = true;
            break;
          }
        }
        hitObstacle = laneHit && runnerBottom < 1.15;
      }

      if (hitObstacle) {
        if (runner.shieldActive) {
          runner.shieldActive = false;
          runner.respawnTimer = 0.75; // brief grace blink after shield absorbs hit
          events.push({
            type: 'shield_block',
            runnerId: runner.id,
            x: runner.worldX,
            y: runner.worldY + 1.0,
            z: runner.worldZ,
          });
          if (runner.isPlayer) setCallout(race, 'SHIELD BLOCKED CRASH!');
        } else {
          handleRunnerHazard(runner, race, track, 'obstacle', events);
          if (race.phase === 'captured') return;
        }
        break;
      }
    }
  }

  // Sample world pose
  seg = track.segments[runner.segmentIndex];
  const pose = sampleSegment(seg, runner.localS, runner.lateralOffset);
  runner.worldX = pose.x;
  runner.worldY = pose.y + runner.y;
  runner.worldZ = pose.z;
  runner.yaw = pose.yaw;

  runner.globalS = Math.max(0, seg.sStart + runner.localS);
  runner.progress =
    race.mode === 'endless'
      ? (race.elapsedTime % ENDLESS_LOCATION_INTERVAL_SEC) / ENDLESS_LOCATION_INTERVAL_SEC
      : Math.max(0, Math.min(1, runner.globalS / track.finishS));

  // Mystery Box / Solo Jetpack & Magnet Pickups (disabled in Endless Mode)
  const isSoloAutoPickup = race.mode === 'career_100';
  if (race.mode !== 'endless' && (isSoloAutoPickup || runner.heldItem === null)) {
    for (let i = 0; i < track.mysteryBoxes.length; i++) {
      const box = track.mysteryBoxes[i];
      if (box.segmentIndex !== runner.segmentIndex) continue;
      const cdKey = runner.isPlayer
        ? box.id
        : 10000 + box.id * 10 + race.runners.indexOf(runner);
      if ((race.boxCooldowns.get(cdKey) ?? 0) > 0) continue;
      if (runner.isPlayer && (race.boxCooldowns.get(box.id) ?? 0) > 0) continue;
      const dx = box.worldPos.x - runner.worldX;
      const dz = box.worldPos.z - runner.worldZ;
      if (dx * dx + dz * dz < 2.25 * 2.25) {
        const picked: PowerUpKind = isSoloAutoPickup
          ? (box.fixedItem ?? pickRandomPowerUp(race, runner))
          : pickRandomPowerUp(race, runner);
        race.boxCooldowns.set(cdKey, BOX_COOLDOWN_DURATION);
        events.push({
          type: 'pickup_item',
          runnerId: runner.id,
          item: picked,
          x: box.worldPos.x,
          y: box.worldPos.y,
          z: box.worldPos.z,
        });

        if (isSoloAutoPickup) {
          // Solo Parkour Challenge: auto-activate Jetpack (Sky Fly) or Coin Magnet immediately on touch
          if (picked === 'jetpack') {
            runner.jetpackTimer = JETPACK_DURATION;
            runner.grounded = false;
            runner.slideTimer = 0;
            runner.vy = 0;
            if (runner.isPlayer) setCallout(race, 'SKY FLY JETPACK!');
          } else {
            runner.magnetTimer = MAGNET_DURATION;
            if (runner.isPlayer) setCallout(race, 'COIN MAGNET ACTIVE!');
          }
          events.push({
            type: 'use_item',
            runnerId: runner.id,
            item: picked,
            x: runner.worldX,
            y: runner.worldY + 1.0,
            z: runner.worldZ,
          });
        } else {
          runner.heldItem = picked;
          runner.aiItemUseDelay = 0.8 + nextSimRand(race) * 1.1;
        }
        break;
      }
    }
  }

  // Coin Collection (Player collects coins visually; Magnet pulls across ALL lanes!)
  if (runner.isPlayer) {
    const magnetRadiusSq = runner.magnetTimer > 0 ? 12.0 * 12.0 : 2.15 * 2.15;
    const runnerCenterY = runner.worldY + (runner.slideTimer > 0 ? 0.45 : 0.85);
    for (let i = 0; i < track.coins.length; i++) {
      const coin = track.coins[i];
      if (race.collectedCoins.has(coin.id)) continue;
      if (Math.abs(coin.segmentIndex - runner.segmentIndex) > 1) continue;
      const dx = coin.worldPos.x - runner.worldX;
      const dy = runner.magnetTimer > 0 ? 0 : coin.worldPos.y - runnerCenterY;
      const dz = coin.worldPos.z - runner.worldZ;
      if (dx * dx + dy * dy + dz * dz < magnetRadiusSq) {
        race.collectedCoins.add(coin.id);
        runner.coinCount += 1;
        events.push({
          type: 'coin',
          runnerId: runner.id,
          coinId: coin.id,
          x: coin.worldPos.x,
          y: coin.worldPos.y,
          z: coin.worldPos.z,
        });
      }
    }
  } else {
    // AI tracks approximate coin pickups independently without removing player's visual coins
    if (Math.floor(runner.distanceRun / 6) > runner.coinCount) {
      runner.coinCount += 1;
    }
  }

  // Finish Line Check (Endless Mode loops geometry silently; locations switch on timer!)
  if (race.mode === 'endless') {
    if (runner.isPlayer) {
      race.endlessDistance = runner.distanceRun;
      const lastSeg = track.segments[track.segments.length - 1];
      if (runner.segmentIndex === lastSeg.index && runner.localS >= 8) {
        runner.segmentIndex = 0;
        runner.localS = 2.0;
        runner.lastSafeSegment = 0;
        runner.lastSafeLocalS = 2.0;
        runner.globalS = 2.0;
        race.collectedCoins.clear();
        race.boxCooldowns.clear();
        const wrapPose = sampleSegment(track.segments[0], runner.localS, runner.lateralOffset);
        runner.worldX = wrapPose.x;
        runner.worldY = wrapPose.y + runner.y;
        runner.worldZ = wrapPose.z;
        runner.yaw = wrapPose.yaw;
      }
    }
  } else if (runner.globalS >= track.finishS && !runner.finished) {
    runner.finished = true;
    runner.finishTime = race.elapsedTime;
    runner.progress = 1;
  }
}

function stepProjectiles(
  race: RaceSimState,
  track: TrackData,
  dt: number,
  events: PlayerActionEvent[],
): void {
  for (let i = race.projectiles.length - 1; i >= 0; i--) {
    const p = race.projectiles[i];
    p.ttl -= dt;
    if (p.ttl <= 0) {
      race.projectiles.splice(i, 1);
      continue;
    }

    p.localS += p.speed * dt;
    let seg = track.segments[p.segmentIndex];
    while (seg && p.localS >= seg.length) {
      if (p.segmentIndex + 1 < track.segments.length) {
        p.localS -= seg.length;
        p.segmentIndex += 1;
        seg = track.segments[p.segmentIndex];
      } else {
        p.ttl = 0;
        break;
      }
    }
    if (p.ttl <= 0) {
      race.projectiles.splice(i, 1);
      continue;
    }

    // Home laterally toward target
    const target = p.targetId
      ? race.runners.find((r) => r.id === p.targetId && !r.finished)
      : null;
    if (target) {
      p.lateralOffset += (target.lateralOffset - p.lateralOffset) * (1 - Math.exp(-10 * dt));
    }

    seg = track.segments[p.segmentIndex];
    const pose = sampleSegment(seg, p.localS, p.lateralOffset);
    p.worldX = pose.x;
    p.worldY = pose.y + 1.05;
    p.worldZ = pose.z;
    p.yaw = pose.yaw;

    // Check impact against any runner other than owner
    let hitRunner: RunnerState | null = null;
    for (const r of race.runners) {
      if (r.id === p.ownerId || r.finished || r.respawnTimer > 0) continue;
      const dx = r.worldX - p.worldX;
      const dz = r.worldZ - p.worldZ;
      if (dx * dx + dz * dz < 1.95 * 1.95) {
        hitRunner = r;
        break;
      }
    }

    if (hitRunner) {
      if (hitRunner.shieldActive) {
        hitRunner.shieldActive = false;
        events.push({
          type: 'shield_block',
          runnerId: hitRunner.id,
          x: hitRunner.worldX,
          y: hitRunner.worldY + 1.0,
          z: hitRunner.worldZ,
        });
        if (hitRunner.isPlayer) setCallout(race, 'SHIELD BLOCKED ATTACK!');
      } else {
        if (p.kind === 'rocket') {
          hitRunner.stunTimer = STUN_DURATION;
          hitRunner.speed = 0;
          if (hitRunner.isPlayer) {
            race.cameraTrauma = 0.72;
            setCallout(race, 'BLASTED BY ROCKET!');
          }
        } else {
          hitRunner.frozenTimer = FREEZE_DURATION;
          hitRunner.speed = 0;
          if (hitRunner.isPlayer) {
            race.cameraTrauma = 0.45;
            setCallout(race, 'FROZEN SOLID!');
          }
        }
        events.push({
          type: 'projectile_hit',
          kind: p.kind,
          targetId: hitRunner.id,
          x: hitRunner.worldX,
          y: hitRunner.worldY + 1.0,
          z: hitRunner.worldZ,
        });
      }
      race.projectiles.splice(i, 1);
    }
  }
}

function stepSlimeTraps(
  race: RaceSimState,
  dt: number,
  events: PlayerActionEvent[],
): void {
  for (let i = race.slimeTraps.length - 1; i >= 0; i--) {
    const trap = race.slimeTraps[i];
    trap.ttl -= dt;
    if (trap.ttl <= 0) {
      race.slimeTraps.splice(i, 1);
      continue;
    }

    let triggered = false;
    for (const r of race.runners) {
      if (r.id === trap.ownerId || r.finished || r.respawnTimer > 0 || r.jetpackTimer > 0) {
        continue;
      }
      if (r.y > 0.75) continue;
      const dx = r.worldX - trap.worldX;
      const dz = r.worldZ - trap.worldZ;
      if (dx * dx + dz * dz < 1.55 * 1.55) {
        if (r.shieldActive) {
          r.shieldActive = false;
          events.push({
            type: 'shield_block',
            runnerId: r.id,
            x: r.worldX,
            y: r.worldY + 1.0,
            z: r.worldZ,
          });
          if (r.isPlayer) setCallout(race, 'SHIELD BLOCKED SLIME!');
        } else {
          r.slimeSlowTimer = SLIME_SLOW_DURATION;
          events.push({
            type: 'slime_hit',
            targetId: r.id,
            x: r.worldX,
            y: r.worldY + 0.35,
            z: r.worldZ,
          });
          if (r.isPlayer) {
            race.cameraTrauma = 0.38;
            setCallout(race, 'SLIME SPIN-OUT!');
          }
        }
        triggered = true;
        break;
      }
    }
    if (triggered) {
      race.slimeTraps.splice(i, 1);
    }
  }
}

function updateRankings(race: RaceSimState, track: TrackData): void {
  const sorted = [...race.runners].sort((a, b) => {
    if (a.finished && b.finished) {
      return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.globalS - a.globalS;
  });

  const standings: RaceStanding[] = sorted.map((r, idx) => {
    const rank = idx + 1;
    r.rank = rank;
    const rewardCoins = PLACEMENT_REWARDS[idx] ?? 10;
    const remaining = Math.max(0, track.finishS - r.globalS);
    const projectedTime =
      r.finishTime !== null
        ? r.finishTime
        : race.elapsedTime + remaining / Math.max(12, BASE_RUN_SPEED);

    return {
      id: r.id,
      name: r.name,
      isPlayer: r.isPlayer,
      accentColor: r.accentColor,
      rank,
      finishTime: projectedTime,
      coins: r.coinCount,
      rewardCoins,
    };
  });

  race.standings = standings;
}

function applyAntiClumpingSeparation(
  race: RaceSimState,
  track: TrackData,
  dt: number,
): void {
  const minLateralGap = 2.05;
  const longitudinalWindow = 3.6;
  const earlyLaunchWindow = race.raceTimeSinceGo < 5.0;

  for (let i = 0; i < race.runners.length; i++) {
    const a = race.runners[i];
    if (a.finished) continue;

    // During opening seconds, gently guide each AI back toward its assigned starting column
    if (!a.isPlayer && earlyLaunchWindow && a.aiLaneCooldown <= 0) {
      const desiredLane = clampLane(Math.round(a.preferredLaneOffset / LANE_WIDTH));
      const desiredBias = a.preferredLaneOffset - desiredLane * LANE_WIDTH;
      a.laneBias += (desiredBias - a.laneBias) * (1 - Math.exp(-4.5 * dt));
    }

    for (let j = i + 1; j < race.runners.length; j++) {
      const b = race.runners[j];
      if (b.finished || a.segmentIndex !== b.segmentIndex) continue;
      if (Math.abs(a.globalS - b.globalS) > longitudinalWindow) continue;

      const dx = a.lateralOffset - b.lateralOffset;
      const absDx = Math.abs(dx);
      if (absDx < minLateralGap) {
        const overlap = minLateralGap - absDx;
        let dir = dx >= 0 ? 1 : -1;
        if (absDx < 0.05) {
          dir = a.preferredLaneOffset >= b.preferredLaneOffset ? 1 : -1;
        }
        const push = overlap * Math.min(1, dt * 12.0);
        const seg = track.segments[a.segmentIndex];
        const maxLat = seg.width * 0.5 - 0.75;

        if (!a.isPlayer && !b.isPlayer) {
          a.lateralOffset = Math.max(-maxLat, Math.min(maxLat, a.lateralOffset + dir * push * 0.5));
          b.lateralOffset = Math.max(-maxLat, Math.min(maxLat, b.lateralOffset - dir * push * 0.5));
          a.laneBias = Math.max(-1.85, Math.min(1.85, a.laneBias + dir * push * 0.4));
          b.laneBias = Math.max(-1.85, Math.min(1.85, b.laneBias - dir * push * 0.4));
        } else if (!a.isPlayer) {
          a.lateralOffset = Math.max(-maxLat, Math.min(maxLat, a.lateralOffset + dir * push));
          a.laneBias = Math.max(-1.85, Math.min(1.85, a.laneBias + dir * push * 0.65));
        } else if (!b.isPlayer) {
          b.lateralOffset = Math.max(-maxLat, Math.min(maxLat, b.lateralOffset - dir * push));
          b.laneBias = Math.max(-1.85, Math.min(1.85, b.laneBias - dir * push * 0.65));
        }
      }
    }
  }

  // Re-sync world coordinates for any AI nudged laterally
  for (let i = 0; i < race.runners.length; i++) {
    const r = race.runners[i];
    if (r.isPlayer || r.finished) continue;
    const seg = track.segments[r.segmentIndex];
    const pose = sampleSegment(seg, r.localS, r.lateralOffset);
    r.worldX = pose.x;
    r.worldY = pose.y + r.y;
    r.worldZ = pose.z;
    r.yaw = pose.yaw;
  }
}

function stepTrains(
  race: RaceSimState,
  track: TrackData,
  dt: number,
  events: PlayerActionEvent[],
): void {
  if (race.trains.length === 0) return;

  for (let i = 0; i < race.trains.length; i++) {
    const tr = race.trains[i];
    const seg = track.segments[tr.segmentIndex];
    if (!seg) continue;

    tr.localS -= tr.speed * dt;
    if (tr.localS < tr.minS) {
      tr.localS = tr.maxS;
    }

    const pose = sampleSegment(seg, tr.localS, tr.lane * LANE_WIDTH);
    tr.worldX = pose.x;
    tr.worldY = pose.y;
    tr.worldZ = pose.z;
    tr.yaw = pose.yaw;

    // Collision check against active runners
    const halfLen = tr.length * 0.5;
    for (let rIdx = 0; rIdx < race.runners.length; rIdx++) {
      const r = race.runners[rIdx];
      if (r.finished || r.respawnTimer > 0 || r.jetpackTimer > 0) continue;
      if (r.segmentIndex !== tr.segmentIndex) continue;

      const sOverlap = r.localS >= tr.localS - halfLen - 0.35 && r.localS <= tr.localS + halfLen + 0.35;
      const latOverlap = Math.abs(r.lateralOffset - tr.lane * LANE_WIDTH) < 1.15;
      if (sOverlap && latOverlap && r.y < TRAIN_ROOF_Y - 0.38) {
        if (r.shieldActive) {
          r.shieldActive = false;
          r.respawnTimer = 0.85;
          events.push({
            type: 'shield_block',
            runnerId: r.id,
            x: r.worldX,
            y: r.worldY + 1.0,
            z: r.worldZ,
          });
          if (r.isPlayer) setCallout(race, 'SHIELD BLOCKED TRAIN!');
        } else if (race.mode === 'endless' && r.isPlayer) {
          triggerEndlessCrash(race, 'train', events);
          return;
        } else {
          triggerRunnerRespawn(r, race, track, 'train', events);
          if (r.isPlayer) setCallout(race, 'DODGE THE TRAIN!');
        }
      }
    }
  }
}

function resolveSpeedScale(race: RaceSimState): number {
  if (race.mode === 'world_tour') {
    return getWorldTourCity(race.cityId).worldConfig.speedScale * 1.28;
  }
  if (race.mode === 'career_100') {
    return getCareerWorldConfig(race.worldId, race.careerStage).speedScale;
  }
  if (race.mode === 'endless') {
    return Math.min(1.52, 1.12 + (race.endlessLap - 1) * 0.05);
  }
  return getWorldConfig(race.worldId).speedScale * 1.28;
}

function stepParkourSnatchIntro(
  race: RaceSimState,
  track: TrackData,
  rawDt: number,
  events: PlayerActionEvent[],
): void {
  const chase = race.chase;
  if (!chase) {
    race.phase = 'playing';
    return;
  }

  const introDt = Math.min(Math.max(rawDt, 0), 0.16);
  chase.introTimer += introDt;
  const t = Math.min(1, chase.introTimer / Math.max(0.01, chase.introDuration));

  const seg0 = track.segments[0];
  const p = race.player;

  // Player sprints past the Guard at localS = 4.2 (t ~ 0.48), snatches Golden Relic, and vaults onto track!
  const pLocalS = -3.8 + t * 14.0; // -3.8 -> 10.2
  const pLat = t < 0.48 ? 0.25 + (t / 0.48) * 0.22 : 0.47 * Math.max(0, 1 - (t - 0.48) / 0.35);
  let pY = 0;
  if (t >= 0.48 && t <= 0.86) {
    const vaultT = (t - 0.48) / 0.38;
    pY = Math.sin(vaultT * Math.PI) * 1.18;
  }

  p.segmentIndex = 0;
  p.localS = pLocalS;
  p.globalS = Math.max(0, pLocalS);
  p.lateralOffset = pLat;
  p.targetLane = 0;
  p.y = pY;
  p.grounded = pY <= 0.02;
  p.speed = BASE_RUN_SPEED * (0.9 + t * 0.2);

  const pPose = sampleSegment(seg0, pLocalS, pLat);
  p.worldX = pPose.x;
  p.worldY = pPose.y + pY;
  p.worldZ = pPose.z;
  p.yaw = pPose.yaw;

  // Trigger snatch moment right as player blurs past the Guard
  if (t >= 0.48 && !chase.snatchTriggered) {
    chase.snatchTriggered = true;
    chase.relicHeldBy = 'player';
    const soloWorld = getSoloChaseWorld(race.worldId);
    setCallout(race, `SNATCHED THE ${soloWorld.snatchItem.toUpperCase()}! RUN!`, 1.8);
    events.push({
      type: 'snatch_relic',
      x: chase.chaserWorldX,
      y: chase.chaserWorldY + 1.2,
      z: chase.chaserWorldZ,
    });
  }

  // Guard yells angrily + blows security whistle right after noticing the theft!
  if (t >= 0.56 && !chase.shoutTriggered) {
    chase.shoutTriggered = true;
    events.push({
      type: 'guard_shout',
      x: chase.chaserWorldX,
      y: chase.chaserWorldY + 1.6,
      z: chase.chaserWorldZ,
    });
  }

  // Civilian stands casually holding item until snatch, recoils, then erupts into pursuit slightly left-behind!
  const chaseLaunchT = Math.max(0, (t - 0.65) / 0.35);
  const gLocalS = 4.2 + chaseLaunchT * chaseLaunchT * 1.4;
  const gLat = 0.68 * (1 - chaseLaunchT) - 0.68 * chaseLaunchT;
  const gPose = sampleSegment(seg0, gLocalS, gLat);

  chase.chaserSegmentIndex = 0;
  chase.chaserLocalS = gLocalS;
  chase.chaserGlobalS = gLocalS;
  chase.chaserLateralOffset = gLat;
  chase.chaserY = 0;
  chase.chaserGrounded = true;
  chase.chaserSpeed = chaseLaunchT > 0 ? BASE_RUN_SPEED * (0.45 + chaseLaunchT * 0.65) : 0;
  chase.chaserWorldX = gPose.x;
  chase.chaserWorldY = gPose.y;
  chase.chaserWorldZ = gPose.z;
  // Before snatch: Guard stands angled toward player checking his phone; after snatch: spins to chase!
  const turnAroundT = Math.min(1, Math.max(0, (t - 0.48) / 0.14));
  chase.chaserYaw = gPose.yaw + Math.PI * 0.78 * (1 - turnAroundT);
  chase.gapMeters = Math.max(1.8, Math.max(0, pLocalS) - gLocalS);
  chase.dangerLevel = 0;

  if (race.statusCalloutTimer > 0) {
    race.statusCalloutTimer = Math.max(0, race.statusCalloutTimer - introDt);
    if (race.statusCalloutTimer === 0) race.statusCallout = null;
  }

  // Transition seamlessly into active Parkour Chase!
  if (chase.introTimer >= chase.introDuration) {
    race.phase = 'playing';
    race.raceTimeSinceGo = 0;
    const worldSpeedScale = resolveSpeedScale(race);
    p.localS = 10.2;
    p.globalS = 10.2;
    p.y = 0;
    p.vy = 0;
    p.grounded = true;
    p.lateralOffset = 0;
    p.targetLane = 0;
    p.speed = BASE_RUN_SPEED * worldSpeedScale;
    const startPose = sampleSegment(seg0, p.localS, 0);
    p.worldX = startPose.x;
    p.worldY = startPose.y;
    p.worldZ = startPose.z;
    p.yaw = startPose.yaw;

    chase.chaserLocalS = 5.6;
    chase.chaserGlobalS = 5.6;
    chase.chaserLateralOffset = -0.65;
    chase.gapMeters = 4.6;
    chase.chaserSpeed = p.speed;
    events.push({ type: 'race_start' });
  }
}

function stepParkourChaser(
  race: RaceSimState,
  track: TrackData,
  dt: number,
): void {
  const chase = race.chase;
  if (!chase || race.mode !== 'career_100') return;
  const p = race.player;

  if (chase.stumbleTimer > 0) {
    chase.stumbleTimer = Math.max(0, chase.stumbleTimer - dt);
  }
  if (chase.chaserSlideTimer > 0) {
    chase.chaserSlideTimer = Math.max(0, chase.chaserSlideTimer - dt);
  }

  // Dynamic gap distance keeping Chaser cleanly behind the player at all times:
  // - Stumble pulls civilian Chaser close behind heels (2.35m) — never ahead!
  // - Clean running keeps Chaser 4.5m behind so both runners are clearly visible
  let targetGap = 4.5;
  let gapLerpRate = 0.82;
  if (chase.stumbleTimer > 0) {
    targetGap = 2.35;
    gapLerpRate = 4.6;
  } else if (p.boostTimer > 0 || p.jetpackTimer > 0) {
    targetGap = 5.6;
    gapLerpRate = 1.1;
  } else if (!p.grounded && p.y > 0.7) {
    targetGap = 5.0;
    gapLerpRate = 0.85;
  }

  chase.gapMeters += (targetGap - chase.gapMeters) * (1 - Math.exp(-gapLerpRate * dt));
  chase.gapMeters = Math.max(2.15, Math.min(7.5, chase.gapMeters));

  chase.dangerLevel =
    chase.gapMeters <= CHASER_DANGER_DIST
      ? Math.max(0, Math.min(1, (CHASER_DANGER_DIST - chase.gapMeters) / 1.75))
      : 0;

  // Use true continuous player track position (handles negative localS right after turning a corner)
  const pSeg = track.segments[p.segmentIndex];
  const truePlayerGlobalS = Math.max(0, pSeg ? pSeg.sStart + p.localS : p.globalS);
  const chaserGlobalS = Math.max(0, truePlayerGlobalS - chase.gapMeters);
  const resolved = resolveTrackPositionAtGlobalS(track, chaserGlobalS);
  const seg = track.segments[resolved.segmentIndex];

  chase.chaserSegmentIndex = resolved.segmentIndex;
  chase.chaserLocalS = resolved.localS;
  chase.chaserGlobalS = chaserGlobalS;
  chase.chaserSpeed = Math.max(14.0, p.speed * (chase.stumbleTimer > 0 ? 1.18 : 1.0));

  // Subtle lateral stagger behind the player so Chaser runs slightly left-behind (both silhouettes stay unobstructed)
  const effectiveDeckW = track.isSoloParkour ? 9.0 : seg.width;
  const maxLat = effectiveDeckW * 0.5 - 0.85;
  const latStagger = p.lateralOffset < -1.5 ? 0.55 : -0.65;
  const targetLat = Math.max(-maxLat, Math.min(maxLat, p.lateralOffset + latStagger));
  chase.chaserLateralOffset +=
    (targetLat - chase.chaserLateralOffset) * (1 - Math.exp(-7.5 * dt));

  // Chaser acrobatically vaults gaps & barriers and slides under pipes along his segment
  let targetY = 0;
  let slidingNow = false;
  for (let i = 0; i < track.obstacles.length; i++) {
    const obs = track.obstacles[i];
    if (obs.segmentIndex !== chase.chaserSegmentIndex) continue;

    if (obs.kind === 'gap' || obs.kind === 'ac_unit') {
      const margin = obs.kind === 'gap' ? 1.1 : 0.9;
      const startS = obs.localS - margin;
      const endS = obs.localS + obs.length + margin;
      if (chase.chaserLocalS >= startS && chase.chaserLocalS <= endS) {
        const arcT = (chase.chaserLocalS - startS) / Math.max(0.5, endS - startS);
        const peakH = obs.kind === 'gap' ? 1.65 : 1.38;
        targetY = Math.max(targetY, Math.sin(arcT * Math.PI) * peakH);
      }
    } else if (obs.kind === 'pipe') {
      if (
        chase.chaserLocalS >= obs.localS - 1.4 &&
        chase.chaserLocalS <= obs.localS + obs.length + 0.8
      ) {
        slidingNow = true;
      }
    } else if (obs.kind === 'ramp') {
      if (chase.chaserLocalS >= obs.localS && chase.chaserLocalS <= obs.localS + obs.length) {
        const rampT = (chase.chaserLocalS - obs.localS) / Math.max(0.5, obs.length);
        targetY = Math.max(targetY, rampT * 1.15);
      }
    }
  }

  if (slidingNow) {
    chase.chaserSlideTimer = Math.max(chase.chaserSlideTimer, 0.25);
  }
  chase.chaserY += (targetY - chase.chaserY) * (1 - Math.exp(-16 * dt));
  chase.chaserGrounded = chase.chaserY <= 0.08;

  if ((seg.type === 'corner_left' || seg.type === 'corner_right') && seg.cornerCenter) {
    const t = Math.max(0, Math.min(1, chase.chaserLocalS / Math.max(1, seg.length)));
    const omt = 1 - t;
    const p0 = seg.startPos;
    const p1 = seg.cornerCenter;
    const p2 = seg.endPos;
    const cx = omt * omt * p0.x + 2 * omt * t * p1.x + t * t * p2.x;
    const cz = omt * omt * p0.z + 2 * omt * t * p1.z + t * t * p2.z;
    const tx = 2 * omt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
    const tz = 2 * omt * (p1.z - p0.z) + 2 * t * (p2.z - p1.z);
    const yaw = Math.atan2(-tx, -tz);
    const rgtX = Math.cos(yaw);
    const rgtZ = -Math.sin(yaw);
    chase.chaserWorldX = cx + rgtX * chase.chaserLateralOffset;
    chase.chaserWorldY = seg.startPos.y + chase.chaserY;
    chase.chaserWorldZ = cz + rgtZ * chase.chaserLateralOffset;
    chase.chaserYaw = yaw;
  } else {
    const gPose = sampleSegment(seg, chase.chaserLocalS, chase.chaserLateralOffset);
    chase.chaserWorldX = gPose.x;
    chase.chaserWorldY = gPose.y + chase.chaserY;
    chase.chaserWorldZ = gPose.z;
    chase.chaserYaw = gPose.yaw;
  }

  // Hard world-space safety invariant: on tight corner arcs or sudden transitions,
  // never allow the chaser to project beside or ahead of the player's forward vector!
  const pFwd = forwardFromYaw(p.yaw);
  const relX = chase.chaserWorldX - p.worldX;
  const relZ = chase.chaserWorldZ - p.worldZ;
  const forwardProj = relX * pFwd.x + relZ * pFwd.z;
  const minBehindDist = 1.9;
  if (forwardProj > -minBehindDist) {
    const pushBack = forwardProj + minBehindDist;
    chase.chaserWorldX -= pFwd.x * pushBack;
    chase.chaserWorldZ -= pFwd.z * pushBack;
  }
}

export function stepRaceSimulation(
  race: RaceSimState,
  track: TrackData,
  playerInput: SimInput,
  rawDt: number,
): PlayerActionEvent[] {
  const events: PlayerActionEvent[] = [];
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  if (race.phase === 'intro') {
    stepParkourSnatchIntro(race, track, rawDt, events);
    return events;
  }

  if (race.phase === 'captured') {
    if (race.chase) {
      race.chase.captureAnimTimer += dt;
    }
    race.cameraTrauma = Math.max(0, race.cameraTrauma - dt * 1.8);
    return events;
  }

  if (race.phase === 'countdown') {
    const countdownDt = Math.min(Math.max(rawDt, 0), 0.45);
    // Emit "3" immediately on the first tick of countdown
    if (race.countdownEmitted < 1) {
      race.countdownEmitted = 1;
      race.countdownStep = 3;
      events.push({ type: 'countdown_tick', value: 3 });
    }

    race.countdownTimer += countdownDt;

    if (race.countdownTimer + 1e-6 >= COUNTDOWN_STEP_DURATION && race.countdownEmitted < 2) {
      race.countdownEmitted = 2;
      race.countdownStep = 2;
      events.push({ type: 'countdown_tick', value: 2 });
    }

    if (race.countdownTimer + 1e-6 >= COUNTDOWN_STEP_DURATION * 2 && race.countdownEmitted < 3) {
      race.countdownEmitted = 3;
      race.countdownStep = 1;
      events.push({ type: 'countdown_tick', value: 1 });
    }

    if (race.countdownTimer + 1e-6 >= COUNTDOWN_STEP_DURATION * 3) {
      race.phase = 'playing';
      race.countdownStep = 'GO';
      race.goBannerTimer = GO_BANNER_DURATION;
      race.raceTimeSinceGo = 0;
      const worldSpeedScale = resolveSpeedScale(race);
      // Snappy explosive sprint launch off the starting blocks
      for (const r of race.runners) {
        r.speed = BASE_RUN_SPEED * worldSpeedScale * 0.8 * r.aiBaseSpeedFactor;
      }
      events.push({ type: 'race_start' });
    }

    return events;
  }

  if (race.phase !== 'playing') {
    return events;
  }

  race.cameraTrauma = Math.max(0, race.cameraTrauma - dt * 1.8);
  if (race.goBannerTimer > 0) {
    race.goBannerTimer = Math.max(0, race.goBannerTimer - dt);
    if (race.goBannerTimer === 0 && race.countdownStep === 'GO') {
      race.countdownStep = null;
    }
  }
  if (race.statusCalloutTimer > 0) {
    race.statusCalloutTimer = Math.max(0, race.statusCalloutTimer - dt);
    if (race.statusCalloutTimer === 0) race.statusCallout = null;
  }

  if (race.hitstopTimer > 0) {
    race.hitstopTimer = Math.max(0, race.hitstopTimer - dt);
    return events;
  }

  race.elapsedTime += dt;
  race.raceTimeSinceGo += dt;

  // Endless Mode: switch location strictly based on elapsed running time
  if (race.mode === 'endless') {
    const targetLocationIndex =
      Math.floor(race.elapsedTime / ENDLESS_LOCATION_INTERVAL_SEC) + 1;
    if (targetLocationIndex > race.endlessLap) {
      race.endlessLap = targetLocationIndex;
      events.push({ type: 'endless_lap', lap: race.endlessLap });
    }
  }

  // Mystery box cooldown decay
  for (const [boxId, cd] of race.boxCooldowns.entries()) {
    const nextCd = cd - dt;
    if (nextCd <= 0) race.boxCooldowns.delete(boxId);
    else race.boxCooldowns.set(boxId, nextCd);
  }

  const worldSpeedScale = resolveSpeedScale(race);

  // Step all active runners
  for (let i = 0; i < race.runners.length; i++) {
    const r = race.runners[i];
    const inp = r.isPlayer ? playerInput : computeAiInput(r, race, track, dt);
    stepSingleRunner(r, race, track, inp, dt, worldSpeedScale, events);
    if ((race.phase as GamePhase) === 'captured') {
      return events;
    }
  }

  // Step relentless Solo Parkour Guard pursuer
  if (race.mode === 'career_100' && race.chase) {
    stepParkourChaser(race, track, dt);
  }

  // Keep runners cleanly spread across lanes with gentle lateral separation
  if (race.runners.length > 1) {
    applyAntiClumpingSeparation(race, track, dt);
  }

  // Step moving city trains/trams, projectiles & slime traps
  stepTrains(race, track, dt, events);
  if ((race.phase as GamePhase) === 'captured') {
    return events;
  }
  stepProjectiles(race, track, dt, events);
  stepSlimeTraps(race, dt, events);

  // Update live rankings
  updateRankings(race, track);

  // Check if player crossed finish line
  if (race.mode !== 'endless' && race.player.finished && race.phase === 'playing') {
    race.phase = 'victory';
    if (race.mode === 'career_100' && race.chase) {
      // Player escapes with the Golden Relic while exhausted Guard skids to a stop at the gate!
      race.chase.escapedAtFinish = true;
      race.chase.dangerLevel = 0;
      race.chase.stumbleTimer = 0;
      race.chase.chaserSpeed = 0;
      const stopGlobalS = Math.max(0, track.finishS - 3.6);
      const stopPos = resolveTrackPositionAtGlobalS(track, stopGlobalS);
      const stopSeg = track.segments[stopPos.segmentIndex];
      const stopPose = sampleSegment(stopSeg, stopPos.localS, race.chase.chaserLateralOffset);
      race.chase.chaserSegmentIndex = stopPos.segmentIndex;
      race.chase.chaserLocalS = stopPos.localS;
      race.chase.chaserGlobalS = stopGlobalS;
      race.chase.chaserY = 0;
      race.chase.chaserGrounded = true;
      race.chase.chaserSlideTimer = 0;
      race.chase.chaserWorldX = stopPose.x;
      race.chase.chaserWorldY = stopPose.y;
      race.chase.chaserWorldZ = stopPose.z;
      race.chase.chaserYaw = stopPose.yaw;
      events.push({
        type: 'chase_escape',
        x: race.player.worldX,
        y: race.player.worldY + 1.0,
        z: race.player.worldZ,
      });
    }
    if (race.mode === 'world_tour' || race.mode === 'career_100') {
      const playerStanding = race.standings.find((s) => s.isPlayer);
      const playerRank = race.mode === 'career_100' ? 1 : (playerStanding?.rank ?? race.player.rank);
      const stars = computeWorldTourStars(
        race.player.coinCount,
        track.coins.length,
        race.elapsedTime,
        race.player.respawnCount,
      );
      const stageFactor = race.mode === 'career_100' ? race.worldId : race.cityId;
      const rewardCoins = computeWorldTourReward(stars, stageFactor);
      race.starsEarned = stars;
      race.player.coinCount += rewardCoins;
      events.push({ type: 'victory', playerRank, rewardCoins, starsEarned: stars });
    } else {
      const playerStanding = race.standings.find((s) => s.isPlayer);
      const playerRank = playerStanding?.rank ?? race.player.rank;
      const rewardCoins = playerStanding?.rewardCoins ?? 10;
      race.starsEarned = playerRank === 1 ? 3 : playerRank <= 3 ? 2 : 1;
      race.player.coinCount += rewardCoins;
      events.push({ type: 'victory', playerRank, rewardCoins, starsEarned: race.starsEarned });
    }
  }

  return events;
}
