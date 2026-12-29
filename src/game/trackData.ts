import type {
  BlockerVisualStyle,
  CoinDef,
  LaneIndex,
  MysteryBoxDef,
  ObstacleDef,
  OverheadVisualStyle,
  SampledPose,
  SceneryStyle,
  SegmentType,
  TrackData,
  TrackSegment,
  Vec3,
} from './types';
import { getWorldTourCity } from './worldTourData';

// Extra-wide +60% 5-lane racing dimensions (expanded from 9.66 / 8.4 / 12.6)
export const TRACK_WIDTH = 15.6;
export const BRIDGE_WIDTH = 13.8;
export const CORNER_SIZE = 19.2;
export const LANE_WIDTH = 2.85;
export const ROOFTOP_Y = 0;

const BLOCKER_STYLES: BlockerVisualStyle[] = [
  'ac_unit',
  'traffic_barrier',
  'crate_stack',
  'neon_pylon',
  'crystal_spire',
  'totem_drum',
  'hay_bale',
  'ice_cube',
  'cactus_pod',
  'lava_rock',
  'lantern_post',
];

const OVERHEAD_STYLES: OverheadVisualStyle[] = [
  'hazard_pipe',
  'billboard_arch',
  'timber_beam',
  'laser_gate',
  'neon_tube',
  'vine_arch',
  'candy_bar',
  'ice_bridge',
  'torii_beam',
];

const BLOCKER_LABELS: Record<BlockerVisualStyle, string> = {
  ac_unit: 'Rooftop ACs',
  traffic_barrier: 'Street Barriers',
  crate_stack: 'Cargo Crates',
  neon_pylon: 'Cyber Pylons',
  crystal_spire: 'Crystal Spires',
  totem_drum: 'Totem Drums',
  hay_bale: 'Hay Bales',
  ice_cube: 'Glacier Cubes',
  cactus_pod: 'Canyon Cacti',
  lava_rock: 'Lava Rocks',
  lantern_post: 'Shrine Lanterns',
};

const OVERHEAD_LABELS: Record<OverheadVisualStyle, string> = {
  hazard_pipe: 'Hazard Pipes',
  billboard_arch: 'Sign Gantries',
  timber_beam: 'Timber Beams',
  laser_gate: 'Laser Gates',
  neon_tube: 'Neon Arches',
  vine_arch: 'Vine Arches',
  candy_bar: 'Candy Bars',
  ice_bridge: 'Ice Arches',
  torii_beam: 'Torii Beams',
};

export interface StageObstacleProfile {
  blockerStyle: BlockerVisualStyle;
  secondaryBlockerStyle: BlockerVisualStyle;
  overheadStyle: OverheadVisualStyle;
  label: string;
}

/**
 * Deterministic signature obstacle theme for each (worldId, stageNum) stage level.
 * World 1 Stage 1 preserves the iconic Rooftop AC + Hazard Pipe look; every subsequent
 * stage level rotates both the visual props and the obstacle choreography.
 */
export function getStageObstacleStyles(
  worldId: number,
  stageNum = 1,
): StageObstacleProfile {
  const w = Math.max(1, Math.floor(worldId));
  const s = Math.max(1, Math.floor(stageNum));
  const blockerIdx = ((w - 1) * 2 + (s - 1)) % BLOCKER_STYLES.length;
  const secondaryIdx = (blockerIdx + 2 + (s % 3)) % BLOCKER_STYLES.length;
  const overheadIdx = ((w - 1) * 4 + (s - 1)) % OVERHEAD_STYLES.length;
  const blockerStyle = BLOCKER_STYLES[blockerIdx];
  const secondaryBlockerStyle = BLOCKER_STYLES[secondaryIdx];
  const overheadStyle = OVERHEAD_STYLES[overheadIdx];
  return {
    blockerStyle,
    secondaryBlockerStyle,
    overheadStyle,
    label: `${BLOCKER_LABELS[blockerStyle]} & ${OVERHEAD_LABELS[overheadStyle]}`,
  };
}

/**
 * Evenly distributes 3, 4, 5 (or any N) racers side-by-side across the wide starting line
 * with generous margin from the parapets so nobody overlaps.
 */
export function computeStartGridOffsets(
  runnerCount: number,
  trackWidth = TRACK_WIDTH,
): number[] {
  const count = Math.max(1, Math.floor(runnerCount));
  if (count === 1) return [0];
  const maxSpan = Math.max(2.0, trackWidth - 3.6);
  const usableWidth = Math.min(maxSpan, (count - 1) * 2.85);
  const step = usableWidth / (count - 1);
  const startX = -usableWidth * 0.5;
  const offsets: number[] = [];
  for (let i = 0; i < count; i++) {
    offsets.push(Number((startX + i * step).toFixed(3)));
  }
  return offsets;
}

export function forwardFromYaw(yaw: number): { x: number; z: number } {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

export function rightFromYaw(yaw: number): { x: number; z: number } {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

export function sampleSegment(
  seg: TrackSegment,
  localS: number,
  lateralOffset = 0,
): SampledPose {
  const fwd = forwardFromYaw(seg.startYaw);
  const rgt = rightFromYaw(seg.startYaw);

  if (seg.type === 's_bend') {
    const clampedU = Math.max(0, Math.min(1, localS / seg.length));
    const curveLat = seg.sBendShift * 0.5 * (1 - Math.cos(Math.PI * clampedU));
    const dCurveDs =
      localS >= 0 && localS <= seg.length
        ? (seg.sBendShift * 0.5 * Math.PI * Math.sin(Math.PI * clampedU)) /
          seg.length
        : 0;

    const localAngle = -Math.atan(dCurveDs);
    const yaw = seg.startYaw + localAngle;
    const tanFwd = forwardFromYaw(yaw);
    const tanRgt = rightFromYaw(yaw);

    const centerX = seg.startPos.x + fwd.x * localS + rgt.x * curveLat;
    const centerZ = seg.startPos.z + fwd.z * localS + rgt.z * curveLat;

    return {
      x: centerX + tanRgt.x * lateralOffset,
      y: seg.startPos.y,
      z: centerZ + tanRgt.z * lateralOffset,
      yaw,
      forwardX: tanFwd.x,
      forwardZ: tanFwd.z,
      rightX: tanRgt.x,
      rightZ: tanRgt.z,
    };
  }

  const centerX = seg.startPos.x + fwd.x * localS;
  const centerZ = seg.startPos.z + fwd.z * localS;

  return {
    x: centerX + rgt.x * lateralOffset,
    y: seg.startPos.y,
    z: centerZ + rgt.z * lateralOffset,
    yaw: seg.startYaw,
    forwardX: fwd.x,
    forwardZ: fwd.z,
    rightX: rgt.x,
    rightZ: rgt.z,
  };
}

interface BlueprintSegment {
  type: SegmentType;
  length: number;
  sBendShift?: number;
}

function getBlueprintForWorld(
  worldId: number,
  stageNum = 1,
  isSoloParkour = false,
): BlueprintSegment[] {
  const variant = ((worldId - 1) * 5 + (stageNum - 1)) % 8;

  // 8 distinct Marathon Race Blueprints (~1,500m) with unique corner rhythms, S-bends & bridge counts.
  // Strictly monotonic -Z progress (yaw alternates in {0, -PI/2, +PI/2}) guaranteeing ZERO self-intersection.
  if (!isSoloParkour) {
    const mirror = variant % 2 === 1;
    const turnA: SegmentType = mirror ? 'corner_left' : 'corner_right';
    const turnB: SegmentType = mirror ? 'corner_right' : 'corner_left';
    const sgn = mirror ? -1 : 1;
    const pattern = Math.floor(variant / 2); // 0..3 x 2 mirror orientations = 8 distinct shapes!

    if (pattern === 0) {
      // Classic Balanced Skyline Loop
      return [
        { type: 'straight', length: 118 },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 92 },
        { type: 's_bend', length: 82, sBendShift: 15.0 * sgn },
        { type: turnB, length: CORNER_SIZE },
        { type: 'bridge', length: 64 },
        { type: 'straight', length: 102 },
        { type: turnB, length: CORNER_SIZE },
        { type: 'straight', length: 92 },
        { type: turnA, length: CORNER_SIZE },
        { type: 's_bend', length: 86, sBendShift: -15.5 * sgn },
        { type: 'straight', length: 120 },
        { type: 'bridge', length: 68 },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 90 },
        { type: turnB, length: CORNER_SIZE },
        { type: 's_bend', length: 84, sBendShift: 14.5 * sgn },
        { type: 'straight', length: 108 },
        { type: 'bridge', length: 64 },
        { type: 'straight', length: 146 },
        { type: 'finish', length: 36 },
      ];
    }
    if (pattern === 1) {
      // Twin-Bridge Canyon Express (sweeping bridges & early S-curve)
      return [
        { type: 'straight', length: 104 },
        { type: 's_bend', length: 84, sBendShift: 14.0 * sgn },
        { type: 'bridge', length: 78 },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 96 },
        { type: turnB, length: CORNER_SIZE },
        { type: 'bridge', length: 74 },
        { type: 'straight', length: 116 },
        { type: turnB, length: CORNER_SIZE },
        { type: 's_bend', length: 86, sBendShift: -15.0 * sgn },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 112 },
        { type: 'bridge', length: 72 },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 88 },
        { type: turnB, length: CORNER_SIZE },
        { type: 'straight', length: 142 },
        { type: 'finish', length: 36 },
      ];
    }
    if (pattern === 2) {
      // Switchback Zigzag Skyway (brisk alternating turns & open corner vistas)
      return [
        { type: 'straight', length: 96 },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 72 },
        { type: turnB, length: CORNER_SIZE },
        { type: 'straight', length: 82 },
        { type: turnB, length: CORNER_SIZE },
        { type: 'bridge', length: 62 },
        { type: turnA, length: CORNER_SIZE },
        { type: 's_bend', length: 88, sBendShift: 16.0 * sgn },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 76 },
        { type: turnB, length: CORNER_SIZE },
        { type: 'straight', length: 118 },
        { type: 'bridge', length: 66 },
        { type: 's_bend', length: 82, sBendShift: -14.0 * sgn },
        { type: turnB, length: CORNER_SIZE },
        { type: 'straight', length: 74 },
        { type: turnA, length: CORNER_SIZE },
        { type: 'straight', length: 138 },
        { type: 'finish', length: 36 },
      ];
    }
    // Pattern 3: Grand Straightaway & Sweeping S-Curve Run
    return [
      { type: 'straight', length: 144 },
      { type: 'bridge', length: 70 },
      { type: 's_bend', length: 90, sBendShift: 15.5 * sgn },
      { type: turnA, length: CORNER_SIZE },
      { type: 'straight', length: 108 },
      { type: turnB, length: CORNER_SIZE },
      { type: 'straight', length: 122 },
      { type: 's_bend', length: 86, sBendShift: -16.0 * sgn },
      { type: 'bridge', length: 74 },
      { type: turnB, length: CORNER_SIZE },
      { type: 'straight', length: 96 },
      { type: turnA, length: CORNER_SIZE },
      { type: 's_bend', length: 84, sBendShift: 14.5 * sgn },
      { type: 'straight', length: 152 },
      { type: 'finish', length: 36 },
    ];
  }

  // 8 distinct Agile Solo Parkour Challenge layouts (~550m) with unique corner & S-bend rhythms
  if (variant === 0) {
    return [
      { type: 'straight', length: 62 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 50 },
      { type: 'bridge', length: 36 },
      { type: 's_bend', length: 58, sBendShift: 12.0 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 56 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'bridge', length: 38 },
      { type: 's_bend', length: 58, sBendShift: -12.0 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 64 },
      { type: 'finish', length: 30 },
    ];
  }
  if (variant === 1) {
    return [
      { type: 'straight', length: 62 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'bridge', length: 36 },
      { type: 'straight', length: 52 },
      { type: 's_bend', length: 58, sBendShift: -12.5 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 56 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'bridge', length: 38 },
      { type: 's_bend', length: 58, sBendShift: 12.5 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 64 },
      { type: 'finish', length: 30 },
    ];
  }
  if (variant === 2) {
    return [
      { type: 'straight', length: 62 },
      { type: 's_bend', length: 56, sBendShift: 11.5 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'bridge', length: 38 },
      { type: 'straight', length: 54 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 's_bend', length: 58, sBendShift: -11.5 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 54 },
      { type: 'bridge', length: 36 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 64 },
      { type: 'finish', length: 30 },
    ];
  }
  if (variant === 3) {
    return [
      { type: 'straight', length: 64 },
      { type: 'bridge', length: 38 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 's_bend', length: 58, sBendShift: 11.5 },
      { type: 'straight', length: 56 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'bridge', length: 36 },
      { type: 'straight', length: 54 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 's_bend', length: 56, sBendShift: -12.0 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 62 },
      { type: 'finish', length: 30 },
    ];
  }
  if (variant === 4) {
    return [
      { type: 'straight', length: 62 },
      { type: 's_bend', length: 58, sBendShift: -11.5 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 56 },
      { type: 'bridge', length: 38 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 52 },
      { type: 's_bend', length: 56, sBendShift: 12.0 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'bridge', length: 36 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 64 },
      { type: 'finish', length: 30 },
    ];
  }
  if (variant === 5) {
    // Triple-Bridge Sky Run
    return [
      { type: 'straight', length: 60 },
      { type: 'bridge', length: 40 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 52 },
      { type: 'bridge', length: 38 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 's_bend', length: 56, sBendShift: 11.5 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'bridge', length: 40 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 62 },
      { type: 'finish', length: 30 },
    ];
  }
  if (variant === 6) {
    // Twin Sweeping S-Bend Canyon
    return [
      { type: 'straight', length: 68 },
      { type: 's_bend', length: 62, sBendShift: 13.0 },
      { type: 'bridge', length: 36 },
      { type: 's_bend', length: 62, sBendShift: -13.0 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 54 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'bridge', length: 38 },
      { type: 'straight', length: 60 },
      { type: 'corner_right', length: CORNER_SIZE },
      { type: 'straight', length: 50 },
      { type: 'corner_left', length: CORNER_SIZE },
      { type: 'straight', length: 64 },
      { type: 'finish', length: 30 },
    ];
  }
  // Variant 7: Quick-Turn Rooftop Slalom
  return [
    { type: 'straight', length: 64 },
    { type: 'corner_right', length: CORNER_SIZE },
    { type: 'straight', length: 46 },
    { type: 'corner_left', length: CORNER_SIZE },
    { type: 's_bend', length: 56, sBendShift: -11.5 },
    { type: 'bridge', length: 36 },
    { type: 'corner_left', length: CORNER_SIZE },
    { type: 'straight', length: 48 },
    { type: 'corner_right', length: CORNER_SIZE },
    { type: 'straight', length: 58 },
    { type: 'bridge', length: 38 },
    { type: 's_bend', length: 56, sBendShift: 11.5 },
    { type: 'straight', length: 60 },
    { type: 'finish', length: 30 },
  ];
}

export function buildWorldTrack(
  worldId = 1,
  stageNum = 1,
  isSoloParkour = false,
): TrackData {
  const safeStage = Math.max(1, Math.floor(stageNum));
  const blueprint = getBlueprintForWorld(worldId, safeStage, isSoloParkour);
  const styleProfile = getStageObstacleStyles(worldId, safeStage);
  const segments: TrackSegment[] = [];
  let cursor: Vec3 = { x: 0, y: ROOFTOP_Y, z: 0 };
  let yaw = 0;
  let cumS = 0;

  for (let i = 0; i < blueprint.length; i++) {
    const bp = blueprint[i];
    const startPos: Vec3 = { ...cursor };
    const startYaw = yaw;
    const fwd = forwardFromYaw(startYaw);
    const rgt = rightFromYaw(startYaw);

    let exitYaw = startYaw;
    let endPos: Vec3;
    let cornerCenter: Vec3 | undefined;
    let turnDir: 'left' | 'right' | undefined;
    const sBendShift = bp.sBendShift ?? 0;

    if (bp.type === 'corner_left' || bp.type === 'corner_right') {
      turnDir = bp.type === 'corner_left' ? 'left' : 'right';
      exitYaw =
        bp.type === 'corner_left'
          ? startYaw + Math.PI / 2
          : startYaw - Math.PI / 2;
      cornerCenter = {
        x: startPos.x + fwd.x * (CORNER_SIZE * 0.5),
        y: startPos.y,
        z: startPos.z + fwd.z * (CORNER_SIZE * 0.5),
      };
      const exitFwd = forwardFromYaw(exitYaw);
      endPos = {
        x: cornerCenter.x + exitFwd.x * (CORNER_SIZE * 0.5),
        y: cornerCenter.y,
        z: cornerCenter.z + exitFwd.z * (CORNER_SIZE * 0.5),
      };
    } else if (bp.type === 's_bend') {
      endPos = {
        x: startPos.x + fwd.x * bp.length + rgt.x * sBendShift,
        y: startPos.y,
        z: startPos.z + fwd.z * bp.length + rgt.z * sBendShift,
      };
    } else {
      endPos = {
        x: startPos.x + fwd.x * bp.length,
        y: startPos.y,
        z: startPos.z + fwd.z * bp.length,
      };
    }

    const width = bp.type === 'bridge' ? BRIDGE_WIDTH : TRACK_WIDTH;
    const seg: TrackSegment = {
      index: i,
      type: bp.type,
      startPos,
      endPos,
      startYaw,
      exitYaw,
      length: bp.length,
      width,
      sBendShift,
      sStart: cumS,
      sEnd: cumS + bp.length,
      cornerCenter,
      turnDir,
    };

    segments.push(seg);
    cursor = { ...endPos };
    yaw = exitYaw;
    cumS += bp.length;
  }

  const obstacles: ObstacleDef[] = [];
  const coins: CoinDef[] = [];
  const mysteryBoxes: MysteryBoxDef[] = [];
  let coinId = 0;
  let boxId = 0;

  const addCoinLine = (
    segIdx: number,
    sFrom: number,
    sTo: number,
    step: number,
    lane: LaneIndex,
    heightFn?: (t: number) => number,
  ) => {
    const seg = segments[segIdx];
    const span = Math.max(0.001, sTo - sFrom);
    for (let s = sFrom; s <= sTo + 0.01; s += step) {
      const t = Math.max(0, Math.min(1, (s - sFrom) / span));
      const height = heightFn ? heightFn(t) : 0.85;
      const pose = sampleSegment(seg, s, lane * LANE_WIDTH);
      coins.push({
        id: coinId++,
        segmentIndex: segIdx,
        localS: s,
        lane,
        height,
        worldPos: { x: pose.x, y: pose.y + height, z: pose.z },
      });
    }
  };

  let soloPickupIndex = safeStage % 2 === 1 ? 0 : 1;

  const addMysteryRow = (segIdx: number, localS: number, lanes: LaneIndex[] = [-1, 0, 1]) => {
    const seg = segments[segIdx];
    if (isSoloParkour) {
      // Solo Parkour Challenge: single direct floating Jetpack (flying) or Coin Magnet pickup — no racing mystery cubes
      const fixedItem: 'jetpack' | 'magnet' = soloPickupIndex % 2 === 0 ? 'jetpack' : 'magnet';
      const lane: LaneIndex =
        segIdx === 0
          ? 0
          : lanes.includes(0) && soloPickupIndex % 3 === 0
            ? 0
            : lanes[soloPickupIndex % lanes.length];
      soloPickupIndex += 1;
      const pose = sampleSegment(seg, localS, lane * LANE_WIDTH);
      mysteryBoxes.push({
        id: boxId++,
        segmentIndex: segIdx,
        localS,
        lane,
        worldPos: { x: pose.x, y: pose.y + 1.22, z: pose.z },
        fixedItem,
      });
      return;
    }

    for (const lane of lanes) {
      const pose = sampleSegment(seg, localS, lane * LANE_WIDTH);
      mysteryBoxes.push({
        id: boxId++,
        segmentIndex: segIdx,
        localS,
        lane,
        worldPos: { x: pose.x, y: pose.y + 1.18, z: pose.z },
      });
    }
  };

  // Deterministic stage-unique PRNG so every (worldId, stageNum) has distinct obstacle choreography
  let patternSeed = (worldId * 9973 + safeStage * 1013 + 37) % 2147483647;
  if (patternSeed <= 0) patternSeed = 1337;
  const nextRand = () => {
    patternSeed = (patternSeed * 16807) % 2147483647;
    return (patternSeed - 1) / 2147483646;
  };
  const randInt = (max: number) => Math.floor(nextRand() * max);
  const pickBlockerStyle = (segIdx: number) =>
    safeStage >= 4 && (segIdx + safeStage) % 3 === 0
      ? styleProfile.secondaryBlockerStyle
      : styleProfile.blockerStyle;

  const singleLanes: LaneIndex[] = [-1, 0, 1];
  const doubleGatePairs: LaneIndex[][] = [
    [-1, 1],
    [-1, 0],
    [0, 1],
  ];
  const openLaneFor = (blocked: LaneIndex[]): LaneIndex => {
    for (const l of singleLanes) {
      if (!blocked.includes(l)) return l;
    }
    return 0;
  };

  const isClassicW1S1 = worldId === 1 && safeStage === 1;

  const isCornerType = (t: SegmentType) => t === 'corner_left' || t === 'corner_right';

  // Segment 0: Generous opening runway (always safe for s < 28m) with stage-specific spaced obstacles
  {
    const seg0 = segments[0];
    const s0NextCorner = segments.length > 1 && isCornerType(segments[1].type);
    const s0EndLimit = seg0.length - (s0NextCorner ? 12.0 : 6.0);

    if (isClassicW1S1) {
      obstacles.push(
        { id: 's0-ac-1', segmentIndex: 0, kind: 'ac_unit', localS: 29, length: 2.2, lanes: [-1], visualStyle: styleProfile.blockerStyle },
        { id: 's0-ac-2', segmentIndex: 0, kind: 'ac_unit', localS: 39, length: 2.2, lanes: [1], visualStyle: styleProfile.blockerStyle },
        { id: 's0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: Math.min(48, s0EndLimit - 1.6), length: 1.6, lanes: isSoloParkour ? [-1, 0, 1] : [-2, -1, 0, 1, 2], visualStyle: styleProfile.overheadStyle },
      );
      if (54 + 5.2 <= s0EndLimit) {
        obstacles.push({ id: 's0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: 54, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 26.5 });
      }
      addMysteryRow(0, 18, isSoloParkour ? [-1, 0, 1] : [-2, -1, 0, 1, 2]);
      addCoinLine(0, 7, 36, 2.9, 0);
      addCoinLine(0, 44, 51, 2.5, 0, () => 0.5);
      if (seg0.length >= 96) {
        addCoinLine(0, 54, 63, 2.6, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.1);
        obstacles.push(
          { id: 's0-ac-3', segmentIndex: 0, kind: 'ac_unit', localS: 70, length: 2.2, lanes: [-2, 0], visualStyle: styleProfile.blockerStyle },
          { id: 's0-gap-1', segmentIndex: 0, kind: 'gap', localS: 83, length: 5.6, lanes: [-2, -1, 0, 1, 2] },
          { id: 's0-ramp-2', segmentIndex: 0, kind: 'ramp', localS: 98, length: 5.4, lanes: [-1, 1], boostSpeed: 27.5 },
        );
        addMysteryRow(0, 76, [-2, 0, 2]);
        addCoinLine(0, 81, 91, 2.6, 1, (t) => 0.9 + Math.sin(t * Math.PI) * 1.45);
        addCoinLine(0, 98, 110, 2.7, -1, (t) => 0.9 + Math.sin(t * Math.PI) * 1.25);
      }
    } else {
      const openPattern = (safeStage + worldId * 3) % 5;
      const bStyle = pickBlockerStyle(0);
      const oStyle = styleProfile.overheadStyle;
      const offsetShift = (safeStage % 3) * 1.2;

      addMysteryRow(0, 18, isSoloParkour ? [-1, 0, 1] : [-2, -1, 0, 1, 2]);

      if (openPattern === 0) {
        // Generous launch -> twin-gate -> overhead slide -> ramp (only if clear of corner)
        const gate = doubleGatePairs[randInt(doubleGatePairs.length)];
        const safeLane = openLaneFor(gate);
        const lane2 = singleLanes[(safeStage + 1) % 3];
        const b1S = 28 + offsetShift;
        const p1S = Math.min(39 + offsetShift, s0EndLimit - 1.6);
        obstacles.push(
          { id: 's0-blk-1', segmentIndex: 0, kind: 'ac_unit', localS: b1S, length: 2.2, lanes: gate, visualStyle: bStyle },
          { id: 's0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: p1S, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
        );
        const b2S = p1S + 10.5;
        if (b2S + 2.2 <= s0EndLimit) {
          obstacles.push({ id: 's0-blk-2', segmentIndex: 0, kind: 'ac_unit', localS: b2S, length: 2.2, lanes: [lane2], visualStyle: bStyle });
        }
        const r1S = b2S + 9.0;
        if (r1S + 5.0 <= s0EndLimit) {
          obstacles.push({ id: 's0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: r1S, length: 5.0, lanes: [safeLane], boostSpeed: 25.5 });
          addCoinLine(0, r1S, r1S + 8, 2.5, safeLane, (t) => 0.9 + Math.sin(t * Math.PI) * 1.2);
        }
        addCoinLine(0, 8, b1S + 5, 2.8, safeLane);
        addCoinLine(0, p1S - 2, p1S + 5, 2.5, safeLane, () => 0.5);
      } else if (openPattern === 1) {
        // Generous launch -> slide-first -> rooftop gap jump -> side blocker
        const laneA: LaneIndex = nextRand() > 0.5 ? -1 : 1;
        const p1S = 28 + offsetShift;
        const gapStart = Math.min(39 + offsetShift, s0EndLimit - 12.0);
        obstacles.push(
          { id: 's0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: p1S, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
          { id: 's0-gap-1', segmentIndex: 0, kind: 'gap', localS: gapStart, length: 4.6, lanes: singleLanes },
        );
        const blkS = gapStart + 13.0;
        if (blkS + 2.2 <= s0EndLimit) {
          obstacles.push({ id: 's0-blk-1', segmentIndex: 0, kind: 'ac_unit', localS: blkS, length: 2.2, lanes: [laneA], visualStyle: bStyle });
        }
        addCoinLine(0, 8, p1S + 4, 2.7, 0, () => 0.5);
        addCoinLine(0, gapStart - 1.5, gapStart + 8.5, 2.5, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.4);
        addCoinLine(0, gapStart + 10.5, Math.min(seg0.length - 4, gapStart + 18), 2.6, (laneA * -1) as LaneIndex);
      } else if (openPattern === 2) {
        // Generous launch -> center blocker -> turbo ramp over gap (clean landing before corner)
        const rampLane: LaneIndex = nextRand() > 0.5 ? 1 : -1;
        obstacles.push(
          { id: 's0-blk-1', segmentIndex: 0, kind: 'ac_unit', localS: 28, length: 2.2, lanes: [0], visualStyle: bStyle },
          { id: 's0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: 36, length: 5.0, lanes: [rampLane, 0], boostSpeed: 26.2 },
          { id: 's0-gap-1', segmentIndex: 0, kind: 'gap', localS: 44, length: 5.0, lanes: singleLanes },
        );
        if (56 + 1.6 <= s0EndLimit) {
          obstacles.push({ id: 's0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: Math.min(58, s0EndLimit - 1.6), length: 1.6, lanes: singleLanes, visualStyle: oStyle });
        }
        addCoinLine(0, 8, 32, 2.7, rampLane);
        addCoinLine(0, 36, 52, 2.6, rampLane, (t) => 0.9 + Math.sin(t * Math.PI) * 1.65);
      } else if (openPattern === 3) {
        // Generous launch -> relaxed 2-3 step zigzag slalom
        const l1: LaneIndex = (safeStage % 2 === 0 ? 1 : -1) as LaneIndex;
        const l2: LaneIndex = (l1 * -1) as LaneIndex;
        obstacles.push(
          { id: 's0-blk-1', segmentIndex: 0, kind: 'ac_unit', localS: 28.5, length: 2.2, lanes: [l1], visualStyle: bStyle },
          { id: 's0-blk-2', segmentIndex: 0, kind: 'ac_unit', localS: 39.5, length: 2.2, lanes: [0], visualStyle: bStyle },
        );
        if (50.5 + 2.2 <= s0EndLimit) {
          obstacles.push({ id: 's0-blk-3', segmentIndex: 0, kind: 'ac_unit', localS: Math.min(50.5, s0EndLimit - 2.2), length: 2.2, lanes: [l2], visualStyle: bStyle });
        }
        if (60 + 1.6 <= s0EndLimit) {
          obstacles.push({ id: 's0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: Math.min(60, s0EndLimit - 1.6), length: 1.6, lanes: singleLanes, visualStyle: oStyle });
        }
        addCoinLine(0, 8, 32, 2.7, l2);
        addCoinLine(0, 35, 45, 2.7, l1);
      } else {
        // Generous launch -> overhead slide -> side blockers -> optional speed ramp
        const sideLane: LaneIndex = randInt(2) === 0 ? -1 : 1;
        obstacles.push(
          { id: 's0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: 28.5, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
          { id: 's0-blk-1', segmentIndex: 0, kind: 'ac_unit', localS: 39.5, length: 2.2, lanes: [-1, 1], visualStyle: bStyle },
        );
        if (50 + 1.6 <= s0EndLimit) {
          obstacles.push({ id: 's0-pipe-2', segmentIndex: 0, kind: 'pipe', localS: Math.min(50, s0EndLimit - 1.6), length: 1.6, lanes: singleLanes, visualStyle: oStyle });
        }
        if (57 + 5.0 <= s0EndLimit) {
          obstacles.push({ id: 's0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: 57, length: 5.0, lanes: [sideLane], boostSpeed: 25.8 });
          addCoinLine(0, 57, 65, 2.5, sideLane, (t) => 0.9 + Math.sin(t * Math.PI) * 1.15);
        }
        addCoinLine(0, 24, 33, 2.5, 0, () => 0.5);
        addCoinLine(0, 36, 45, 2.5, 0);
      }
    }
  }

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i];
    if (isCornerType(seg.type)) continue;

    if (seg.type === 'finish') {
      addCoinLine(i, 2, 11, 2.2, 0);
      continue;
    }

    const prevIsCorner = isCornerType(segments[i - 1].type);
    const nextIsCorner = i + 1 < segments.length && isCornerType(segments[i + 1].type);
    const minEntryS = prevIsCorner ? 12.0 : 8.0;
    const cornerPipeEndLimit = seg.length - (nextIsCorner ? 8.5 : 5.0);
    const cornerRampEndLimit = seg.length - (nextIsCorner ? 12.0 : 6.0);
    const cornerGapEndLimit = seg.length - (nextIsCorner ? 10.5 : 6.0);

    const bStyle = pickBlockerStyle(i);
    const oStyle = styleProfile.overheadStyle;

    if (seg.type === 'bridge') {
      const midS = Math.floor(seg.length * 0.5);
      const bridgePattern = isClassicW1S1
        ? i % 2 === 1
          ? 0
          : 1
        : (i + safeStage * 2 + worldId) % 4;

      if (bridgePattern === 0) {
        const pipeS = Math.max(minEntryS, Math.min(midS, cornerPipeEndLimit - 1.6));
        obstacles.push({
          id: `s${i}-pipe-1`,
          segmentIndex: i,
          kind: 'pipe',
          localS: pipeS,
          length: 1.6,
          lanes: singleLanes,
          visualStyle: oStyle,
        });
        addCoinLine(i, 6, pipeS - 3, 2.6, 0);
        addCoinLine(i, pipeS - 1, pipeS + 4, 2.5, 0, () => 0.5);
        addCoinLine(i, pipeS + 6, seg.length - 4, 2.6, 0);
      } else if (bridgePattern === 1) {
        const acS = minEntryS;
        const rampS = 22;
        obstacles.push({
          id: `s${i}-ac-1`,
          segmentIndex: i,
          kind: 'ac_unit',
          localS: acS,
          length: 2.2,
          lanes: [0],
          visualStyle: bStyle,
        });
        if (rampS + 5.0 <= cornerRampEndLimit) {
          obstacles.push({
            id: `s${i}-ramp-1`,
            segmentIndex: i,
            kind: 'ramp',
            localS: rampS,
            length: 5.0,
            lanes: [-1, 1],
            boostSpeed: 25.0,
          });
        } else {
          obstacles.push({
            id: `s${i}-pipe-1`,
            segmentIndex: i,
            kind: 'pipe',
            localS: Math.min(24, cornerPipeEndLimit - 1.6),
            length: 1.6,
            lanes: singleLanes,
            visualStyle: oStyle,
          });
        }
        addMysteryRow(i, acS + 6, singleLanes);
        addCoinLine(i, 6, acS + 5, 2.8, -1);
        addCoinLine(i, acS + 9, Math.min(seg.length - 4, acS + 19), 2.8, 1);
      } else if (bridgePattern === 2) {
        // Twin side blockers funneling to center -> overhead slide
        const blkS = minEntryS;
        const pipeS = Math.min(Math.max(23, blkS + 10), cornerPipeEndLimit - 1.6);
        obstacles.push(
          { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: blkS, length: 2.2, lanes: [-1, 1], visualStyle: bStyle },
          { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: pipeS, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
        );
        addMysteryRow(i, blkS + 6, [0]);
        addCoinLine(i, 6, pipeS - 3, 2.6, 0);
        addCoinLine(i, pipeS - 2, Math.min(seg.length - 4, pipeS + 5), 2.5, 0, () => 0.5);
      } else {
        // Staggered left/right barriers (+ exit ramp only when bridge is clear of corners)
        const laneA: LaneIndex = randInt(2) === 0 ? -1 : 1;
        const laneB: LaneIndex = (laneA * -1) as LaneIndex;
        const b1S = minEntryS;
        const b2S = Math.min(b1S + 10, cornerPipeEndLimit - 2.2);
        obstacles.push(
          { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: b1S, length: 2.2, lanes: [laneA], visualStyle: bStyle },
          { id: `s${i}-blk-2`, segmentIndex: i, kind: 'ac_unit', localS: b2S, length: 2.2, lanes: [laneB], visualStyle: bStyle },
        );
        if (b2S + 8 + 5.0 <= cornerRampEndLimit) {
          obstacles.push({
            id: `s${i}-ramp-1`,
            segmentIndex: i,
            kind: 'ramp',
            localS: b2S + 8,
            length: 5.0,
            lanes: [0],
            boostSpeed: 25.6,
          });
        }
        addCoinLine(i, 6, b1S + 4, 2.6, laneB);
        addCoinLine(i, b1S + 6, Math.min(seg.length - 4, b2S + 5), 2.6, laneA);
      }
      continue;
    }

    if (seg.type === 's_bend') {
      const sBendPattern = isClassicW1S1 ? 0 : (i + safeStage * 3 + worldId) % 4;
      const laneA: LaneIndex = nextRand() > 0.5 ? 1 : -1;
      const laneB: LaneIndex = (laneA * -1) as LaneIndex;

      if (sBendPattern === 0) {
        obstacles.push(
          { id: `s${i}-ac-1`, segmentIndex: i, kind: 'ac_unit', localS: 14, length: 2.2, lanes: [laneA], visualStyle: bStyle },
          { id: `s${i}-ac-2`, segmentIndex: i, kind: 'ac_unit', localS: 28, length: 2.2, lanes: [laneB], visualStyle: bStyle },
          { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: Math.min(42, cornerPipeEndLimit - 1.6), length: 1.6, lanes: singleLanes, visualStyle: oStyle },
        );
        addMysteryRow(i, 21, singleLanes);
        addCoinLine(i, 6, 18, 2.8, laneB);
        addCoinLine(i, 23, 35, 2.8, laneA);
        addCoinLine(i, 39, 47, 2.6, 0, () => 0.5);
      } else if (sBendPattern === 1) {
        const gate = doubleGatePairs[randInt(doubleGatePairs.length)];
        const openL = openLaneFor(gate);
        obstacles.push(
          { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: 13, length: 2.2, lanes: gate, visualStyle: bStyle },
          { id: `s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: 25, length: 5.0, lanes: [openL], boostSpeed: 25.5 },
          { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: Math.min(43, cornerPipeEndLimit - 1.6), length: 1.6, lanes: singleLanes, visualStyle: oStyle },
        );
        addMysteryRow(i, 20, singleLanes);
        addCoinLine(i, 7, 21, 2.7, openL);
        addCoinLine(i, 25, 35, 2.6, openL, (t) => 0.9 + Math.sin(t * Math.PI) * 1.25);
        addCoinLine(i, 40, 48, 2.5, 0, () => 0.5);
      } else if (sBendPattern === 2) {
        // Slide-entry -> speed ramp -> staggered blockers cleanly clear of corner exit
        obstacles.push(
          { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 13, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
          { id: `s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: 23, length: 5.0, lanes: [0], boostSpeed: 25.8 },
          { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: 39, length: 2.2, lanes: [laneA], visualStyle: bStyle },
        );
        if (46 + 2.2 <= cornerPipeEndLimit) {
          obstacles.push({
            id: `s${i}-blk-2`,
            segmentIndex: i,
            kind: 'ac_unit',
            localS: 46,
            length: 2.2,
            lanes: [-1, 1],
            visualStyle: bStyle,
          });
        }
        addMysteryRow(i, 34, singleLanes);
        addCoinLine(i, 10, 18, 2.5, 0, () => 0.5);
        addCoinLine(i, 23, 33, 2.7, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.25);
        addCoinLine(i, 36, 44, 2.6, laneB);
      } else {
        obstacles.push(
          { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: 13, length: 2.2, lanes: [laneA, 0], visualStyle: bStyle },
          { id: `s${i}-blk-2`, segmentIndex: i, kind: 'ac_unit', localS: 26, length: 2.2, lanes: [laneB], visualStyle: bStyle },
          { id: `s${i}-blk-3`, segmentIndex: i, kind: 'ac_unit', localS: Math.min(40, cornerPipeEndLimit - 2.2), length: 2.2, lanes: [-1, 1], visualStyle: bStyle },
        );
        addMysteryRow(i, 19, singleLanes);
        addCoinLine(i, 7, 17, 2.7, laneB);
        addCoinLine(i, 22, 33, 2.7, laneA);
        addCoinLine(i, 37, 48, 2.6, 0);
      }
      continue;
    }

    // Straight rooftop segments — 6 distinct choreographies rotated uniquely by (worldId, stageNum, segIndex)
    const straightPattern = isClassicW1S1
      ? seg.length >= 60
        ? 0
        : i % 4 === 2
          ? 1
          : 2
      : (i * 5 + safeStage * 7 + worldId * 3) % 6;

    if (straightPattern === 0) {
      const laneA: LaneIndex = isClassicW1S1 ? -1 : randInt(2) === 0 ? -1 : 1;
      const laneB: LaneIndex = (laneA * -1) as LaneIndex;
      const rampS = Math.max(minEntryS, 12);
      const gapS = rampS + 9;
      const ac1S = gapS + 15.5;
      const ac2S = gapS + 23.5;
      obstacles.push(
        { id: `s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: rampS, length: 5.0, lanes: [0], boostSpeed: 26.5 },
        { id: `s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: gapS, length: 5.6, lanes: singleLanes },
        { id: `s${i}-ac-1`, segmentIndex: i, kind: 'ac_unit', localS: ac1S, length: 2.2, lanes: [laneA], visualStyle: bStyle },
      );
      if (ac2S + 2.2 <= cornerPipeEndLimit) {
        obstacles.push({
          id: `s${i}-ac-2`,
          segmentIndex: i,
          kind: 'ac_unit',
          localS: ac2S,
          length: 2.2,
          lanes: [laneB],
          visualStyle: bStyle,
        });
      }
      if (seg.length >= 62 && seg.length < 88 && !nextIsCorner) {
        obstacles.push({
          id: `s${i}-pipe-1`,
          segmentIndex: i,
          kind: 'pipe',
          localS: seg.length - 10,
          length: 1.6,
          lanes: singleLanes,
          visualStyle: oStyle,
        });
        addCoinLine(i, seg.length - 13, seg.length - 5, 2.5, 0, () => 0.5);
      }
      addMysteryRow(i, gapS + 11, singleLanes);
      addCoinLine(i, rampS, gapS + 8.5, 2.7, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.65);
      addCoinLine(i, gapS + 13, Math.min(seg.length - 4, gapS + 21), 2.6, laneB);
    } else if (straightPattern === 1) {
      const gate = isClassicW1S1 ? ([-1, 1] as LaneIndex[]) : doubleGatePairs[randInt(doubleGatePairs.length)];
      const safeL = openLaneFor(gate);
      const gapS = Math.max(minEntryS, 14);
      const ac1S = gapS + 14.5;
      const ac2S = Math.min(gapS + 24.5, cornerPipeEndLimit - 2.2);
      obstacles.push(
        { id: `s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: gapS, length: 4.6, lanes: singleLanes },
        { id: `s${i}-ac-1`, segmentIndex: i, kind: 'ac_unit', localS: ac1S, length: 2.2, lanes: [0], visualStyle: bStyle },
        { id: `s${i}-ac-2`, segmentIndex: i, kind: 'ac_unit', localS: ac2S, length: 2.2, lanes: gate, visualStyle: bStyle },
      );
      addMysteryRow(i, gapS + 10, singleLanes);
      addCoinLine(i, gapS - 2, gapS + 7.5, 2.5, 0, (t) => 0.85 + Math.sin(t * Math.PI) * 1.35);
      addCoinLine(i, gapS + 12, ac1S + 6, 2.6, 1);
      addCoinLine(i, ac2S - 2, Math.min(seg.length - 4, ac2S + 5), 2.6, safeL);
    } else if (straightPattern === 2) {
      const rampS = Math.max(minEntryS, 12);
      const gapS = rampS + 9;
      const pipeS = Math.min(gapS + 18, cornerPipeEndLimit - 1.6);
      obstacles.push(
        { id: `s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: rampS, length: 5.0, lanes: [0], boostSpeed: 26.0 },
        { id: `s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: gapS, length: 5.6, lanes: singleLanes },
        { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: pipeS, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
      );
      addMysteryRow(i, pipeS - 5.5, singleLanes);
      addCoinLine(i, rampS, gapS + 9, 2.7, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.65);
      addCoinLine(i, pipeS - 3, Math.min(seg.length - 4, pipeS + 4.5), 2.6, 0, () => 0.5);
    } else if (straightPattern === 3) {
      // Double-slide gauntlet with alternating twin-lane blockers in between
      const gateA = doubleGatePairs[randInt(doubleGatePairs.length)];
      const gateB = doubleGatePairs[(randInt(2) + 1) % doubleGatePairs.length];
      const p1S = Math.max(minEntryS, 12);
      const b1S = p1S + 10;
      const p2S = b1S + 10;
      const b2S = Math.min(p2S + 8.5, cornerPipeEndLimit - 2.2);
      obstacles.push(
        { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: p1S, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
        { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: b1S, length: 2.2, lanes: gateA, visualStyle: bStyle },
        { id: `s${i}-pipe-2`, segmentIndex: i, kind: 'pipe', localS: p2S, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
      );
      if (b2S - (p2S + 1.6) >= 6.0 && b2S + 2.2 <= cornerPipeEndLimit) {
        obstacles.push({
          id: `s${i}-blk-2`,
          segmentIndex: i,
          kind: 'ac_unit',
          localS: b2S,
          length: 2.2,
          lanes: gateB,
          visualStyle: bStyle,
        });
      }
      addMysteryRow(i, b1S + 5.5, singleLanes);
      addCoinLine(i, p1S - 3, p1S + 4, 2.5, 0, () => 0.5);
      addCoinLine(i, b1S - 3, b1S + 5, 2.6, openLaneFor(gateA));
      addCoinLine(i, p2S - 2, p2S + 4.5, 2.5, 0, () => 0.5);
      addCoinLine(i, Math.max(p2S + 6, b2S - 2), Math.min(seg.length - 4, b2S + 5), 2.6, openLaneFor(gateB));
    } else if (straightPattern === 4) {
      // Split-lane blockade -> jump gap -> side blocker -> speed ramp (when clearance permits)
      const sideA: LaneIndex = randInt(2) === 0 ? -1 : 1;
      const sideB: LaneIndex = (sideA * -1) as LaneIndex;
      const b1S = Math.max(minEntryS, 12);
      const gapS = b1S + 10;
      const b2S = gapS + 13.0;
      obstacles.push(
        { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: b1S, length: 2.2, lanes: [sideA], visualStyle: bStyle },
        { id: `s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: gapS, length: 4.8, lanes: singleLanes },
        { id: `s${i}-blk-2`, segmentIndex: i, kind: 'ac_unit', localS: Math.min(b2S, cornerPipeEndLimit - 2.2), length: 2.2, lanes: [sideB], visualStyle: bStyle },
      );
      const rampS = b2S + 7.5;
      if (rampS + 5.0 <= cornerRampEndLimit) {
        obstacles.push({
          id: `s${i}-ramp-1`,
          segmentIndex: i,
          kind: 'ramp',
          localS: rampS,
          length: 5.0,
          lanes: [sideA, 0],
          boostSpeed: 26.2,
        });
        addCoinLine(i, rampS, Math.min(seg.length - 3, rampS + 9), 2.5, sideA, (t) => 0.9 + Math.sin(t * Math.PI) * 1.25);
      }
      addMysteryRow(i, b1S + 6, singleLanes);
      addCoinLine(i, 7, b1S + 4, 2.6, sideB);
      addCoinLine(i, gapS - 2, gapS + 8, 2.5, sideB, (t) => 0.9 + Math.sin(t * Math.PI) * 1.4);
    } else {
      // Rapid zigzag slalom -> slide -> clean jump gap before corner
      const l1: LaneIndex = randInt(2) === 0 ? -1 : 1;
      const l2: LaneIndex = (l1 * -1) as LaneIndex;
      const b1S = Math.max(minEntryS, 12);
      const pipeS = b1S + 9;
      const gapS = Math.min(pipeS + 10.5, cornerGapEndLimit - 5.2);
      obstacles.push(
        { id: `s${i}-blk-1`, segmentIndex: i, kind: 'ac_unit', localS: b1S, length: 2.2, lanes: [l1], visualStyle: bStyle },
        { id: `s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: pipeS, length: 1.6, lanes: singleLanes, visualStyle: oStyle },
        { id: `s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: gapS, length: 4.8, lanes: singleLanes },
      );
      const b3S = gapS + 13.0;
      if (b3S + 2.2 <= cornerPipeEndLimit) {
        obstacles.push({
          id: `s${i}-blk-3`,
          segmentIndex: i,
          kind: 'ac_unit',
          localS: b3S,
          length: 2.2,
          lanes: [l2],
          visualStyle: bStyle,
        });
      }
      addMysteryRow(i, b1S + 5.5, singleLanes);
      addCoinLine(i, 7, b1S + 4, 2.6, l2);
      addCoinLine(i, pipeS - 2.5, pipeS + 4.5, 2.5, 0, () => 0.5);
      addCoinLine(i, gapS - 2, gapS + 8, 2.5, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.45);
    }

    // Populate back half of extra-long marathon straightaways (>= 88m) cleanly without overlapping s${i}-pipe-1
    if (seg.length >= 88) {
      const mLaneA: LaneIndex = i % 2 === 0 ? -2 : 2;
      const mLaneB: LaneIndex = i % 2 === 0 ? 1 : -1;
      obstacles.push(
        { id: `s${i}-m-ramp`, segmentIndex: i, kind: 'ramp', localS: 61, length: 5.4, lanes: [-1, 0, 1], boostSpeed: 27.5 },
        { id: `s${i}-m-gap`, segmentIndex: i, kind: 'gap', localS: 70.5, length: 5.6, lanes: [-2, -1, 0, 1, 2] },
      );
      addMysteryRow(i, 57, [-2, 0, 2]);
      addCoinLine(i, 61, 80.5, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.65);

      if (seg.length >= 112) {
        obstacles.push(
          { id: `s${i}-m-blk`, segmentIndex: i, kind: 'ac_unit', localS: 92, length: 2.2, lanes: [mLaneA, mLaneB], visualStyle: bStyle },
          { id: `s${i}-m-pipe`, segmentIndex: i, kind: 'pipe', localS: 104, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: oStyle },
        );
        addCoinLine(i, 100, 108, 2.6, 0, () => 0.5);
      }
      if (seg.length >= 136) {
        obstacles.push(
          { id: `s${i}-m-fin-ramp`, segmentIndex: i, kind: 'ramp', localS: 122, length: 5.8, lanes: [-1, 0, 1], boostSpeed: 28.5 },
        );
        addMysteryRow(i, 116, [-2, -1, 0, 1, 2]);
        addCoinLine(i, 122, 138, 2.7, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.45);
      }
    }
  }

  const finishSeg = segments[segments.length - 1];
  const finishS = finishSeg.sStart + 12;

  return {
    worldId,
    stageNum: safeStage,
    segments,
    obstacles,
    coins,
    mysteryBoxes,
    totalLength: cumS,
    finishS,
    isSoloParkour,
  };
}

export function buildWorld1Track(): TrackData {
  return buildWorldTrack(1, 1);
}

/**
 * Builds an extra-wide 5-lane, 3x longer marathon urban parkour race course (~1,530m)
 * for 4-Player World Tour (50 Iconic Cities) and Endless Mode:
 * - Act 1: Wide Starting Straightaway Sprint
 * - Act 2: Mid-Race Winding 90° Turns & Sweeping S-Curves
 * - Act 3: High-Speed Ramp, Gap & Moving City Train Gauntlet
 * - Act 4: Wide Final Straightaway Sprint to the Grand City Landmark Finish Arch
 */
const CITY_STYLE_POOLS: Record<
  SceneryStyle,
  { blockers: BlockerVisualStyle[]; overheads: OverheadVisualStyle[] }
> = {
  cyber: {
    blockers: ['neon_pylon', 'lantern_post', 'traffic_barrier'],
    overheads: ['laser_gate', 'neon_tube', 'torii_beam'],
  },
  city: {
    blockers: ['traffic_barrier', 'crate_stack', 'ac_unit'],
    overheads: ['billboard_arch', 'hazard_pipe', 'neon_tube'],
  },
  castle: {
    blockers: ['lantern_post', 'crate_stack', 'traffic_barrier'],
    overheads: ['timber_beam', 'billboard_arch', 'torii_beam'],
  },
  desert: {
    blockers: ['cactus_pod', 'crate_stack', 'hay_bale'],
    overheads: ['timber_beam', 'billboard_arch'],
  },
  nature: {
    blockers: ['totem_drum', 'hay_bale', 'cactus_pod'],
    overheads: ['vine_arch', 'timber_beam'],
  },
  ocean: {
    blockers: ['crate_stack', 'totem_drum', 'traffic_barrier'],
    overheads: ['timber_beam', 'billboard_arch'],
  },
  arcade: {
    blockers: ['neon_pylon', 'crystal_spire', 'crate_stack'],
    overheads: ['neon_tube', 'laser_gate', 'candy_bar'],
  },
  temple: {
    blockers: ['totem_drum', 'lantern_post', 'crate_stack'],
    overheads: ['torii_beam', 'vine_arch', 'timber_beam'],
  },
  sakura: {
    blockers: ['lantern_post', 'totem_drum', 'crystal_spire'],
    overheads: ['torii_beam', 'timber_beam'],
  },
  candy: {
    blockers: ['crystal_spire', 'totem_drum', 'neon_pylon'],
    overheads: ['candy_bar', 'neon_tube'],
  },
  glacier: {
    blockers: ['ice_cube', 'crystal_spire', 'lantern_post'],
    overheads: ['ice_bridge', 'laser_gate'],
  },
  toy: {
    blockers: ['crate_stack', 'neon_pylon', 'crystal_spire'],
    overheads: ['candy_bar', 'billboard_arch'],
  },
  origami: {
    blockers: ['crate_stack', 'crystal_spire', 'lantern_post'],
    overheads: ['torii_beam', 'timber_beam', 'candy_bar'],
  },
  volcano: {
    blockers: ['lava_rock', 'crystal_spire', 'totem_drum'],
    overheads: ['laser_gate', 'hazard_pipe', 'timber_beam'],
  },
  cosmic: {
    blockers: ['crystal_spire', 'neon_pylon', 'ice_cube'],
    overheads: ['laser_gate', 'neon_tube'],
  },
  spooky: {
    blockers: ['lantern_post', 'hay_bale', 'lava_rock'],
    overheads: ['timber_beam', 'torii_beam'],
  },
  space: {
    blockers: ['neon_pylon', 'crystal_spire', 'ice_cube'],
    overheads: ['laser_gate', 'neon_tube'],
  },
};

export function getCityObstacleProfile(cityId: number): StageObstacleProfile {
  const city = getWorldTourCity(cityId);
  const pool = CITY_STYLE_POOLS[city.worldConfig.sceneryStyle] ?? CITY_STYLE_POOLS.city;
  const bIdx = (cityId - 1) % pool.blockers.length;
  const sIdx = (bIdx + 1) % pool.blockers.length;
  const oIdx = (cityId - 1) % pool.overheads.length;
  const blockerStyle = pool.blockers[bIdx];
  const secondaryBlockerStyle = pool.blockers[sIdx];
  const overheadStyle = pool.overheads[oIdx];
  return {
    blockerStyle,
    secondaryBlockerStyle,
    overheadStyle,
    label: `${BLOCKER_LABELS[blockerStyle]} & ${OVERHEAD_LABELS[overheadStyle]}`,
  };
}

export function buildWorldTourTrack(
  cityId = 1,
  options?: { endless?: boolean },
): TrackData {
  const isEndless = Boolean(options?.endless);
  const variant = (cityId - 1) % 6;
  const shiftSign = variant % 2 === 1 ? -1 : 1;
  const turnA: SegmentType = variant % 2 === 1 ? 'corner_left' : 'corner_right';
  const turnB: SegmentType = variant % 2 === 1 ? 'corner_right' : 'corner_left';
  const finalSeg: BlueprintSegment = isEndless
    ? { type: 'straight', length: 72 }
    : { type: 'finish', length: 36 };
  const obsProfile = getCityObstacleProfile(cityId);

  // 6 genuinely distinct monotonic -Z marathon blueprints (~1,450-1,600m) — ZERO self-intersection!
  const blueprint: BlueprintSegment[] =
    variant === 0
      ? [
          { type: 'straight', length: 120 },
          { type: 's_bend', length: 82, sBendShift: 14.5 },
          { type: 'corner_right', length: CORNER_SIZE },
          { type: 'straight', length: 96 },
          { type: 'corner_left', length: CORNER_SIZE },
          { type: 'bridge', length: 64 },
          { type: 'straight', length: 108 },
          { type: 'corner_left', length: CORNER_SIZE },
          { type: 'straight', length: 96 },
          { type: 'corner_right', length: CORNER_SIZE },
          { type: 's_bend', length: 86, sBendShift: -15.0 },
          { type: 'straight', length: 118 },
          { type: 'bridge', length: 68 },
          { type: 'corner_right', length: CORNER_SIZE },
          { type: 'straight', length: 94 },
          { type: 'corner_left', length: CORNER_SIZE },
          { type: 's_bend', length: 82, sBendShift: 14.0 },
          { type: 'straight', length: 112 },
          { type: 'bridge', length: 64 },
          { type: 'straight', length: 144 },
          finalSeg,
        ]
      : variant === 1
        ? [
            { type: 'straight', length: 120 },
            { type: turnA, length: CORNER_SIZE },
            { type: 'straight', length: 98 },
            { type: 'bridge', length: 64 },
            { type: 's_bend', length: 84, sBendShift: -14.5 * shiftSign },
            { type: turnB, length: CORNER_SIZE },
            { type: 'straight', length: 112 },
            { type: turnB, length: CORNER_SIZE },
            { type: 'straight', length: 96 },
            { type: turnA, length: CORNER_SIZE },
            { type: 's_bend', length: 86, sBendShift: 15.0 * shiftSign },
            { type: 'straight', length: 118 },
            { type: 'bridge', length: 66 },
            { type: turnA, length: CORNER_SIZE },
            { type: 'straight', length: 96 },
            { type: turnB, length: CORNER_SIZE },
            { type: 'straight', length: 110 },
            { type: 's_bend', length: 84, sBendShift: -14.0 * shiftSign },
            { type: 'bridge', length: 64 },
            { type: 'straight', length: 144 },
            finalSeg,
          ]
        : variant === 2
          ? [
              // Twin Bridge Express: fast bridge double-header + sweeping curves (~1,520m)
              { type: 'straight', length: 124 },
              { type: 'bridge', length: 68 },
              { type: 'straight', length: 102 },
              { type: 's_bend', length: 86, sBendShift: 16.0 },
              { type: 'corner_right', length: CORNER_SIZE },
              { type: 'straight', length: 96 },
              { type: 'corner_left', length: CORNER_SIZE },
              { type: 'bridge', length: 70 },
              { type: 'straight', length: 118 },
              { type: 's_bend', length: 84, sBendShift: -15.5 },
              { type: 'corner_left', length: CORNER_SIZE },
              { type: 'straight', length: 96 },
              { type: 'corner_right', length: CORNER_SIZE },
              { type: 'straight', length: 116 },
              { type: 'bridge', length: 68 },
              { type: 's_bend', length: 80, sBendShift: 13.5 },
              { type: 'straight', length: 116 },
              { type: 'bridge', length: 66 },
              { type: 'straight', length: 142 },
              finalSeg,
            ]
          : variant === 3
            ? [
                // Grand Slalom Promenade: double S-bend chicanes + sweeping avenues (~1,525m)
                { type: 'straight', length: 122 },
                { type: 's_bend', length: 80, sBendShift: -14.0 },
                { type: 's_bend', length: 80, sBendShift: 14.5 },
                { type: 'bridge', length: 66 },
                { type: 'straight', length: 110 },
                { type: 'corner_left', length: CORNER_SIZE },
                { type: 'straight', length: 94 },
                { type: 'corner_right', length: CORNER_SIZE },
                { type: 'straight', length: 118 },
                { type: 's_bend', length: 84, sBendShift: -15.0 },
                { type: 'bridge', length: 68 },
                { type: 'corner_right', length: CORNER_SIZE },
                { type: 'straight', length: 96 },
                { type: 'corner_left', length: CORNER_SIZE },
                { type: 'straight', length: 108 },
                { type: 's_bend', length: 82, sBendShift: -14.0 },
                { type: 'bridge', length: 66 },
                { type: 's_bend', length: 82, sBendShift: 15.0 },
                { type: 'straight', length: 144 },
                finalSeg,
              ]
            : variant === 4
              ? [
                  // Desert Hairpin Oasis: alternating tight switchbacks & long sprint canyons (~1,515m)
                  { type: 'straight', length: 126 },
                  { type: 'corner_right', length: CORNER_SIZE },
                  { type: 'straight', length: 96 },
                  { type: 'corner_left', length: CORNER_SIZE },
                  { type: 'straight', length: 116 },
                  { type: 's_bend', length: 88, sBendShift: -16.0 },
                  { type: 'bridge', length: 70 },
                  { type: 'straight', length: 110 },
                  { type: 'corner_left', length: CORNER_SIZE },
                  { type: 'straight', length: 98 },
                  { type: 'corner_right', length: CORNER_SIZE },
                  { type: 'bridge', length: 66 },
                  { type: 's_bend', length: 84, sBendShift: 14.5 },
                  { type: 'straight', length: 120 },
                  { type: 'corner_right', length: CORNER_SIZE },
                  { type: 'straight', length: 96 },
                  { type: 'corner_left', length: CORNER_SIZE },
                  { type: 'bridge', length: 66 },
                  { type: 'straight', length: 146 },
                  finalSeg,
                ]
              : [
                  // Carnival Rollercoaster: sky bridges alternating with playful zig-zag bends (~1,520m)
                  { type: 'straight', length: 120 },
                  { type: 'bridge', length: 64 },
                  { type: 's_bend', length: 84, sBendShift: 15.0 },
                  { type: 'straight', length: 112 },
                  { type: 'corner_left', length: CORNER_SIZE },
                  { type: 'straight', length: 96 },
                  { type: 'corner_right', length: CORNER_SIZE },
                  { type: 'bridge', length: 68 },
                  { type: 's_bend', length: 84, sBendShift: -15.5 },
                  { type: 'straight', length: 118 },
                  { type: 'corner_right', length: CORNER_SIZE },
                  { type: 'straight', length: 96 },
                  { type: 'corner_left', length: CORNER_SIZE },
                  { type: 'bridge', length: 66 },
                  { type: 's_bend', length: 82, sBendShift: 14.0 },
                  { type: 'straight', length: 114 },
                  { type: 's_bend', length: 82, sBendShift: -14.5 },
                  { type: 'bridge', length: 64 },
                  { type: 'straight', length: 144 },
                  finalSeg,
                ];

  const segments: TrackSegment[] = [];
  let cursor: Vec3 = { x: 0, y: ROOFTOP_Y, z: 0 };
  let yaw = 0;
  let cumS = 0;

  for (let i = 0; i < blueprint.length; i++) {
    const bp = blueprint[i];
    const startPos: Vec3 = { ...cursor };
    const startYaw = yaw;
    const fwd = forwardFromYaw(startYaw);
    const rgt = rightFromYaw(startYaw);

    let exitYaw = startYaw;
    let endPos: Vec3;
    let cornerCenter: Vec3 | undefined;
    let turnDir: 'left' | 'right' | undefined;
    const sBendShift = bp.sBendShift ?? 0;

    if (bp.type === 'corner_left' || bp.type === 'corner_right') {
      turnDir = bp.type === 'corner_left' ? 'left' : 'right';
      exitYaw =
        bp.type === 'corner_left'
          ? startYaw + Math.PI / 2
          : startYaw - Math.PI / 2;
      cornerCenter = {
        x: startPos.x + fwd.x * (CORNER_SIZE * 0.5),
        y: startPos.y,
        z: startPos.z + fwd.z * (CORNER_SIZE * 0.5),
      };
      const exitFwd = forwardFromYaw(exitYaw);
      endPos = {
        x: cornerCenter.x + exitFwd.x * (CORNER_SIZE * 0.5),
        y: cornerCenter.y,
        z: cornerCenter.z + exitFwd.z * (CORNER_SIZE * 0.5),
      };
    } else if (bp.type === 's_bend') {
      endPos = {
        x: startPos.x + fwd.x * bp.length + rgt.x * sBendShift,
        y: startPos.y,
        z: startPos.z + fwd.z * bp.length + rgt.z * sBendShift,
      };
    } else {
      endPos = {
        x: startPos.x + fwd.x * bp.length,
        y: startPos.y,
        z: startPos.z + fwd.z * bp.length,
      };
    }

    const width = bp.type === 'bridge' ? BRIDGE_WIDTH : TRACK_WIDTH;
    segments.push({
      index: i,
      type: bp.type,
      startPos,
      endPos,
      startYaw,
      exitYaw,
      length: bp.length,
      width,
      sBendShift,
      sStart: cumS,
      sEnd: cumS + bp.length,
      cornerCenter,
      turnDir,
    });
    cursor = { ...endPos };
    yaw = exitYaw;
    cumS += bp.length;
  }

  const obstacles: ObstacleDef[] = [];
  const coins: CoinDef[] = [];
  const mysteryBoxes: MysteryBoxDef[] = [];
  let coinId = 0;
  let boxId = 0;

  const addCoinLine = (
    segIdx: number,
    sFrom: number,
    sTo: number,
    step: number,
    lane: LaneIndex,
    heightFn?: (t: number) => number,
  ) => {
    const seg = segments[segIdx];
    const span = Math.max(0.001, sTo - sFrom);
    for (let s = sFrom; s <= sTo + 0.01; s += step) {
      const t = Math.max(0, Math.min(1, (s - sFrom) / span));
      const height = heightFn ? heightFn(t) : 0.85;
      const pose = sampleSegment(seg, s, lane * LANE_WIDTH);
      coins.push({
        id: coinId++,
        segmentIndex: segIdx,
        localS: s,
        lane,
        height,
        worldPos: { x: pose.x, y: pose.y + height, z: pose.z },
      });
    }
  };

  const addMysteryRow = (
    segIdx: number,
    localS: number,
    lanes: LaneIndex[] = [-2, -1, 0, 1, 2],
  ) => {
    if (isEndless) return;
    const seg = segments[segIdx];
    for (const lane of lanes) {
      const pose = sampleSegment(seg, localS, lane * LANE_WIDTH);
      mysteryBoxes.push({
        id: boxId++,
        segmentIndex: segIdx,
        localS,
        lane,
        worldPos: { x: pose.x, y: pose.y + 1.18, z: pose.z },
      });
    }
  };

  let seed = cityId * 79 + 17;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const pickBlockerStyle = (alt = false): BlockerVisualStyle =>
    alt ? obsProfile.secondaryBlockerStyle : obsProfile.blockerStyle;
  const pickOverheadStyle = (): OverheadVisualStyle => obsProfile.overheadStyle;

  // Segment 0: 3 distinct opening layouts (always generous launch >= 34m & city-themed obstacles!)
  const openPattern = (cityId - 1) % 3;
  if (openPattern === 0) {
    obstacles.push(
      { id: 'wt-s0-bar-1', segmentIndex: 0, kind: 'ac_unit', localS: 35, length: 2.2, lanes: [-2, 1], visualStyle: pickBlockerStyle(false) },
      { id: 'wt-s0-bar-2', segmentIndex: 0, kind: 'ac_unit', localS: 50, length: 2.2, lanes: [-1, 2], visualStyle: pickBlockerStyle(true) },
      { id: 'wt-s0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: 64, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
      { id: 'wt-s0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: 78, length: 5.4, lanes: [-1, 0, 1], boostSpeed: 27.0 },
      { id: 'wt-s0-gap-1', segmentIndex: 0, kind: 'gap', localS: 89, length: 5.6, lanes: [-2, -1, 0, 1, 2] },
      { id: 'wt-s0-bar-3', segmentIndex: 0, kind: 'ac_unit', localS: 108, length: 2.2, lanes: [0], visualStyle: pickBlockerStyle(false) },
    );
    addMysteryRow(0, 20, [-2, -1, 0, 1, 2]);
    addCoinLine(0, 8, 42, 3.0, 0);
    addCoinLine(0, 60, 68, 2.7, 0, () => 0.5);
    addCoinLine(0, 78, 97, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.55);
  } else if (openPattern === 1) {
    obstacles.push(
      { id: 'wt-s0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: 36, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
      { id: 'wt-s0-bar-1', segmentIndex: 0, kind: 'ac_unit', localS: 51, length: 2.2, lanes: [0, 2], visualStyle: pickBlockerStyle(false) },
      { id: 'wt-s0-bar-2', segmentIndex: 0, kind: 'ac_unit', localS: 65, length: 2.2, lanes: [-2, -1], visualStyle: pickBlockerStyle(true) },
      { id: 'wt-s0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: 79, length: 5.4, lanes: [-1, 0, 1], boostSpeed: 27.4 },
      { id: 'wt-s0-gap-1', segmentIndex: 0, kind: 'gap', localS: 90, length: 5.8, lanes: [-2, -1, 0, 1, 2] },
      { id: 'wt-s0-bar-3', segmentIndex: 0, kind: 'ac_unit', localS: 108, length: 2.2, lanes: [1], visualStyle: pickBlockerStyle(true) },
    );
    addMysteryRow(0, 21, [-2, -1, 0, 1, 2]);
    addCoinLine(0, 8, 29, 3.0, 0);
    addCoinLine(0, 33, 41, 2.7, 0, () => 0.5);
    addCoinLine(0, 48, 72, 3.0, 1);
    addCoinLine(0, 79, 98, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.55);
  } else {
    obstacles.push(
      { id: 'wt-s0-ramp-1', segmentIndex: 0, kind: 'ramp', localS: 34, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.2 },
      { id: 'wt-s0-bar-1', segmentIndex: 0, kind: 'ac_unit', localS: 50, length: 2.2, lanes: [-2, 0], visualStyle: pickBlockerStyle(true) },
      { id: 'wt-s0-pipe-1', segmentIndex: 0, kind: 'pipe', localS: 64, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
      { id: 'wt-s0-bar-2', segmentIndex: 0, kind: 'ac_unit', localS: 79, length: 2.2, lanes: [-1, 1], visualStyle: pickBlockerStyle(false) },
      { id: 'wt-s0-gap-1', segmentIndex: 0, kind: 'gap', localS: 92, length: 5.6, lanes: [-2, -1, 0, 1, 2] },
      { id: 'wt-s0-bar-3', segmentIndex: 0, kind: 'ac_unit', localS: 109, length: 2.2, lanes: [-1], visualStyle: pickBlockerStyle(false) },
    );
    addMysteryRow(0, 20, [-2, 0, 2]);
    addCoinLine(0, 34, 46, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.4);
    addCoinLine(0, 61, 69, 2.7, 0, () => 0.5);
    addCoinLine(0, 88, 100, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.5);
  }

  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.type === 'corner_left' || seg.type === 'corner_right') continue;

    if (seg.type === 'finish' || (isEndless && i === segments.length - 1)) {
      addCoinLine(i, 2, 16, 2.6, 0);
      continue;
    }

    if (seg.type === 'bridge') {
      const bPat = (cityId + i) % 3;
      const midS = Math.floor(seg.length * 0.48);
      if (bPat === 0) {
        obstacles.push(
          { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 16, length: 2.2, lanes: [i % 2 === 0 ? -1 : 1], visualStyle: pickBlockerStyle(false) },
          { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: midS, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
          { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: seg.length - 14, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 26.8 },
        );
        addMysteryRow(i, 23, [-1, 0, 1]);
        addCoinLine(i, 8, midS - 4, 3.0, 0);
        addCoinLine(i, midS - 2, midS + 5, 2.8, 0, () => 0.5);
        addCoinLine(i, seg.length - 14, seg.length - 4, 2.8, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.25);
      } else if (bPat === 1) {
        obstacles.push(
          { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 15, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
          { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 30, length: 2.2, lanes: [0], visualStyle: pickBlockerStyle(true) },
          { id: `wt-s${i}-bar-2`, segmentIndex: i, kind: 'ac_unit', localS: 44, length: 2.2, lanes: [-1, 1], visualStyle: pickBlockerStyle(false) },
          { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: seg.length - 13, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.2 },
        );
        addMysteryRow(i, 22, [-2, 0, 2]);
        addCoinLine(i, 12, 20, 2.8, 0, () => 0.5);
        addCoinLine(i, 26, 40, 3.0, -1);
        addCoinLine(i, seg.length - 13, seg.length - 4, 2.8, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.25);
      } else {
        obstacles.push(
          { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 14, length: 2.2, lanes: [-1, 1], visualStyle: pickBlockerStyle(false) },
          { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: 27, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.0 },
          { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 46, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
        );
        addMysteryRow(i, 38, [-1, 0, 1]);
        addCoinLine(i, 27, 36, 2.8, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.3);
        addCoinLine(i, 43, 51, 2.8, 0, () => 0.5);
      }
      continue;
    }

    if (seg.type === 's_bend') {
      const nextIsCorner = i + 1 < segments.length && (segments[i + 1].type === 'corner_left' || segments[i + 1].type === 'corner_right');
      const rampS = nextIsCorner ? Math.min(62, seg.length - 17.5) : 64;
      const laneA: LaneIndex = nextRand() > 0.5 ? 1 : -1;
      const laneB: LaneIndex = (laneA * -1) as LaneIndex;
      const sPat = (cityId + i) % 2;
      if (sPat === 0) {
        obstacles.push(
          { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 16, length: 2.2, lanes: [laneA, (laneA * 2) as LaneIndex], visualStyle: pickBlockerStyle(false) },
          { id: `wt-s${i}-bar-2`, segmentIndex: i, kind: 'ac_unit', localS: 34, length: 2.2, lanes: [laneB], visualStyle: pickBlockerStyle(true) },
          { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 50, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
          { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: rampS, length: 5.2, lanes: [0, laneA], boostSpeed: 26.8 },
        );
        addMysteryRow(i, 25, [-2, 0, 2]);
        addCoinLine(i, 8, 22, 3.0, laneB);
        addCoinLine(i, 28, 42, 3.0, laneA);
        addCoinLine(i, 47, 55, 2.8, 0, () => 0.5);
      } else {
        obstacles.push(
          { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 16, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
          { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 31, length: 2.2, lanes: [0, laneB], visualStyle: pickBlockerStyle(true) },
          { id: `wt-s${i}-bar-2`, segmentIndex: i, kind: 'ac_unit', localS: 47, length: 2.2, lanes: [laneA], visualStyle: pickBlockerStyle(false) },
          { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: rampS, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.2 },
        );
        addMysteryRow(i, 23, [-1, 0, 1]);
        addCoinLine(i, 12, 20, 2.8, 0, () => 0.5);
        addCoinLine(i, 27, 41, 3.0, laneA);
      }
      continue;
    }

    // Long 5-lane metro corridors: 4 distinct obstacle choreography patterns per city & segment!
    const blockLane: LaneIndex = nextRand() > 0.5 ? -1 : 1;
    const altLane: LaneIndex = (blockLane * -1) as LaneIndex;
    const pat = (cityId * 3 + i) % 4;

    if (pat === 0) {
      obstacles.push(
        { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: 14, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.2 },
        { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 32, length: 2.2, lanes: [blockLane], visualStyle: pickBlockerStyle(false) },
        { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 48, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
        { id: `wt-s${i}-bar-2`, segmentIndex: i, kind: 'ac_unit', localS: 64, length: 2.2, lanes: [altLane, 0], visualStyle: pickBlockerStyle(true) },
        { id: `wt-s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: 76, length: 6.0, lanes: [-2, -1, 0, 1, 2] },
      );
      addMysteryRow(i, 39, [-2, -1, 0, 1, 2]);
      addCoinLine(i, 14, 26, 3.0, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.4);
      addCoinLine(i, 45, 53, 2.8, 0, () => 0.5);
      addCoinLine(i, 74, 84, 2.8, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.5);
    } else if (pat === 1) {
      // Slalom Weave -> Overhead Slide -> Jump over Gap
      obstacles.push(
        { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 16, length: 2.2, lanes: [blockLane], visualStyle: pickBlockerStyle(false) },
        { id: `wt-s${i}-bar-2`, segmentIndex: i, kind: 'ac_unit', localS: 31, length: 2.2, lanes: [0], visualStyle: pickBlockerStyle(true) },
        { id: `wt-s${i}-bar-3`, segmentIndex: i, kind: 'ac_unit', localS: 46, length: 2.2, lanes: [altLane], visualStyle: pickBlockerStyle(false) },
        { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 60, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
        { id: `wt-s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: 75, length: 5.8, lanes: [-2, -1, 0, 1, 2] },
      );
      addMysteryRow(i, 23, [-2, altLane, 0]);
      addCoinLine(i, 12, 26, 3.0, altLane);
      addCoinLine(i, 57, 65, 2.8, 0, () => 0.5);
      addCoinLine(i, 73, 83, 2.8, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.5);
    } else if (pat === 2) {
      // Overhead Slide -> Twin Blocker -> Ramp Launch -> Gap
      obstacles.push(
        { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 15, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
        { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 32, length: 2.2, lanes: [blockLane, 0], visualStyle: pickBlockerStyle(true) },
        { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: 50, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.6 },
        { id: `wt-s${i}-bar-2`, segmentIndex: i, kind: 'ac_unit', localS: 65, length: 2.2, lanes: [altLane], visualStyle: pickBlockerStyle(false) },
        { id: `wt-s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: 77, length: 6.0, lanes: [-2, -1, 0, 1, 2] },
      );
      addMysteryRow(i, 41, [-2, -1, 0, 1, 2]);
      addCoinLine(i, 12, 20, 2.8, 0, () => 0.5);
      addCoinLine(i, 50, 61, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.45);
      addCoinLine(i, 75, 85, 2.8, 0, (t) => 0.9 + Math.sin(t * Math.PI) * 1.5);
    } else {
      // High-Speed Double Ramp Gauntlet
      obstacles.push(
        { id: `wt-s${i}-ramp-1`, segmentIndex: i, kind: 'ramp', localS: 13, length: 5.2, lanes: [-1, 0, 1], boostSpeed: 27.8 },
        { id: `wt-s${i}-bar-1`, segmentIndex: i, kind: 'ac_unit', localS: 30, length: 2.2, lanes: [blockLane, altLane], visualStyle: pickBlockerStyle(false) },
        { id: `wt-s${i}-ramp-2`, segmentIndex: i, kind: 'ramp', localS: 44, length: 5.2, lanes: [0], boostSpeed: 28.0 },
        { id: `wt-s${i}-pipe-1`, segmentIndex: i, kind: 'pipe', localS: 61, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
        { id: `wt-s${i}-gap-1`, segmentIndex: i, kind: 'gap', localS: 75, length: 5.8, lanes: [-2, -1, 0, 1, 2] },
      );
      addMysteryRow(i, 22, [-2, 0, 2]);
      addCoinLine(i, 13, 25, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.4);
      addCoinLine(i, 44, 55, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.45);
      addCoinLine(i, 58, 66, 2.8, 0, () => 0.5);
    }

    if (seg.length >= 106) {
      obstacles.push(
        { id: `wt-s${i}-bar-end`, segmentIndex: i, kind: 'ac_unit', localS: 94, length: 2.2, lanes: [blockLane], visualStyle: pickBlockerStyle(true) },
      );
    }
    if (seg.length >= 132) {
      obstacles.push(
        { id: `wt-s${i}-fin-ramp`, segmentIndex: i, kind: 'ramp', localS: 114, length: 5.6, lanes: [-1, 0, 1], boostSpeed: 28.5 },
        { id: `wt-s${i}-fin-pipe`, segmentIndex: i, kind: 'pipe', localS: 130, length: 1.6, lanes: [-2, -1, 0, 1, 2], visualStyle: pickOverheadStyle() },
      );
      addMysteryRow(i, 106, [-2, -1, 0, 1, 2]);
      addCoinLine(i, 114, 127, 2.8, 0, (t) => 0.95 + Math.sin(t * Math.PI) * 1.45);
    }
  }

  const finishSeg = segments[segments.length - 1];
  const finishS = isEndless ? cumS : finishSeg.sStart + 12;

  return {
    worldId: cityId,
    segments,
    obstacles,
    coins,
    mysteryBoxes,
    totalLength: cumS,
    finishS,
    isWorldTour: true,
  };
}

/**
 * Spawns gliding city trains / trams along straight rail corridors for World Tour & Endless modes.
 * Restricts each train strictly to solid, gap-free, pipe-free, blocker-free rail bays so trains
 * never float across gaps or clip through overhead pipes/barriers.
 */
export function spawnInitialTrainsForTrack(
  track: TrackData,
  mode: import('./types').GameMode,
): import('./types').ActiveTrain[] {
  if (mode !== 'world_tour' && mode !== 'endless') return [];

  const trains: import('./types').ActiveTrain[] = [];
  let trainId = 1;
  const trainLength = 11.5;
  const halfLen = trainLength * 0.5;
  const candidateLanes: LaneIndex[] = [2, -2, 1, -1];

  for (const seg of track.segments) {
    if (seg.type !== 'straight' || seg.length < 75) continue;

    // Keep trains clear of opening 4-player launch pad on segment 0
    const segStart = seg.index === 0 ? 34 : 12;
    const segEnd = seg.length - 14;
    const segObs = track.obstacles.filter((o) => o.segmentIndex === seg.index);

    // Split solid deck around full-width gaps & overhead pipes so trains never cross open air or clip pipes
    const splitters = segObs
      .filter((o) => o.kind === 'gap' || o.kind === 'pipe')
      .sort((a, b) => a.localS - b.localS);

    const intervals: { start: number; end: number }[] = [];
    let cursor = segStart;
    for (const sp of splitters) {
      const safeBefore = sp.localS - 1.5;
      if (safeBefore - cursor >= trainLength + 8) {
        intervals.push({ start: cursor, end: safeBefore });
      }
      cursor = Math.max(cursor, sp.localS + sp.length + 1.5);
    }
    if (segEnd - cursor >= trainLength + 8) {
      intervals.push({ start: cursor, end: segEnd });
    }

    if (intervals.length === 0) continue;

    // Prefer the longest clean rail corridor on this segment
    intervals.sort((a, b) => (b.end - b.start) - (a.end - a.start));
    const bay = intervals[0];
    const minS = bay.start + halfLen;
    const maxS = bay.end - halfLen;
    if (maxS - minS < 6) continue;

    // Filter lanes that have zero ac_unit or ramp overlap inside [bay.start, bay.end]
    const clearLanes = candidateLanes.filter((lane) => {
      for (const o of segObs) {
        if ((o.kind === 'ac_unit' || o.kind === 'ramp') && o.lanes.includes(lane)) {
          if (o.localS + o.length + 1.0 > bay.start && o.localS - 1.0 < bay.end) {
            return false;
          }
        }
      }
      return true;
    });

    if (clearLanes.length === 0) continue;

    const laneA = clearLanes[(seg.index + track.worldId) % clearLanes.length];
    const startS = Math.min(maxS, minS + (maxS - minS) * 0.72);
    const poseA = sampleSegment(seg, startS, laneA * LANE_WIDTH);
    trains.push({
      id: trainId++,
      segmentIndex: seg.index,
      localS: startS,
      minS,
      maxS,
      lane: laneA,
      length: trainLength,
      speed: 10.5 + (track.worldId % 5) * 0.7,
      worldX: poseA.x,
      worldY: poseA.y,
      worldZ: poseA.z,
      yaw: poseA.yaw,
    });

    // Add a second oncoming train on another clear lane (preferring second bay or opposite lane)
    if (seg.index > 0 && seg.length >= 90) {
      const bayB = intervals.length > 1 ? intervals[1] : bay;
      const minSB = bayB.start + halfLen;
      const maxSB = bayB.end - halfLen;
      if (maxSB - minSB >= 6) {
        const clearLanesB = candidateLanes.filter((lane) => {
          if (bayB === bay && lane === laneA) return false;
          for (const o of segObs) {
            if ((o.kind === 'ac_unit' || o.kind === 'ramp') && o.lanes.includes(lane)) {
              if (o.localS + o.length + 1.0 > bayB.start && o.localS - 1.0 < bayB.end) {
                return false;
              }
            }
          }
          return true;
        });
        if (clearLanesB.length > 0) {
          const laneB = clearLanesB[0];
          const startSB = minSB + (maxSB - minSB) * 0.34;
          const poseB = sampleSegment(seg, startSB, laneB * LANE_WIDTH);
          trains.push({
            id: trainId++,
            segmentIndex: seg.index,
            localS: startSB,
            minS: minSB,
            maxS: maxSB,
            lane: laneB,
            length: trainLength,
            speed: 9.8 + (track.worldId % 4) * 0.75,
            worldX: poseB.x,
            worldY: poseB.y,
            worldZ: poseB.z,
            yaw: poseB.yaw,
          });
        }
      }
    }
  }

  return trains;
}

