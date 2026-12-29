import { getParkourLocation, type ParkourLocationConfig } from './locationsData';

export type ParkourPlatformKind = 'island' | 'bridge_plank' | 'goal_deck';

export interface ParkourPlatform {
  id: number;
  kind: ParkourPlatformKind;
  x: number;
  y: number; // top surface Y
  z: number; // center Z (course runs along -Z from z=0 to z=-length)
  width: number;
  depth: number;
  height: number; // cliff/thickness extending downwards from y
}

export interface ParkourWallPanel {
  id: number;
  side: 'left' | 'right';
  x: number; // inner playable face X (player runs on side facing x=0)
  yBottom: number;
  yTop: number;
  zStart: number; // nearer to player (larger z)
  zEnd: number; // farther down course (smaller z)
  thickness: number;
}

export interface ParkourSlideBeam {
  id: number;
  x: number;
  yClearance: number; // bottom height of beam above platform top (slide fits under!)
  beamHeight: number;
  z: number;
  width: number;
  depth: number;
  supportY: number; // platform top Y under the beam
}

export interface ParkourBouncePad {
  id: number;
  x: number;
  y: number; // sits flush on platform top
  z: number;
  radius: number;
  launchVy: number;
  launchVz: number;
}

export interface ParkourCrystal {
  id: number;
  x: number;
  y: number;
  z: number;
}

export interface ParkourCheckpoint {
  id: number; // 1..5
  pct: number; // 20, 40, 60, 80
  x: number;
  y: number; // platform top Y
  z: number;
  width: number;
}

export interface ParkourCourseData {
  location: ParkourLocationConfig;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  goalX: number;
  goalY: number;
  goalZ: number;
  totalLength: number;
  platforms: ParkourPlatform[];
  walls: ParkourWallPanel[];
  beams: ParkourSlideBeam[];
  bouncePads: ParkourBouncePad[];
  crystals: ParkourCrystal[];
  checkpoints: ParkourCheckpoint[];
}

function createRng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a high-speed, 100%-reachable First-Person Action Parkour course
 * running forward along -Z toward the towering Glowing Landmark Goal.
 * Includes Floating Rock Islands, Wooden Plank Bridges with missing planks,
 * Vertical Wall-Run Corridors, Low Slide Tunnels, Bouncy Jump Pads,
 * Glowing Emerald/Energy Crystals, and Checkpoints every ~20%.
 */
export function generateParkourCourse(locationId: number): ParkourCourseData {
  const location = getParkourLocation(locationId);
  const rng = createRng(location.id * 97 + 13);
  const diff = location.difficulty; // 1..5

  const platforms: ParkourPlatform[] = [];
  const walls: ParkourWallPanel[] = [];
  const beams: ParkourSlideBeam[] = [];
  const bouncePads: ParkourBouncePad[] = [];
  const crystals: ParkourCrystal[] = [];
  const checkpoints: ParkourCheckpoint[] = [];

  let pId = 1;
  let wId = 1;
  let bId = 1;
  let padId = 1;
  let cId = 1;
  let cpId = 1;

  const pushPlatform = (
    kind: ParkourPlatformKind,
    x: number,
    y: number,
    zFront: number,
    width: number,
    depth: number,
    height = 7.5,
  ): number => {
    const zCenter = zFront - depth * 0.5;
    platforms.push({ id: pId++, kind, x, y, z: zCenter, width, depth, height });
    return zFront - depth; // returns back edge zBack
  };

  const pushCrystalLine = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    count: number,
    arcH = 0,
  ) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const yArc = Math.sin(t * Math.PI) * arcH;
      crystals.push({
        id: cId++,
        x: x0 + (x1 - x0) * t,
        y: y0 + (y1 - y0) * t + yArc,
        z: z0 + (z1 - z0) * t,
      });
    }
  };

  // Starting wide overlook deck framing the Moon/Castle/Goal ahead!
  let curX = 0;
  let curY = 0;
  let curZ = pushPlatform('island', 0, 0, 12, 9.4, 25, 10);
  // Welcome crystal trio leading off start deck
  pushCrystalLine(0, 1.05, 1, 0, 1.05, -10.5, 3, 0.25);

  const targetTotalZ = Math.max(250, location.courseLengthMeters);
  const nextCheckpointPcts = [20, 40, 60, 80];
  let cpPtr = 0;

  // Signature opening wall-run + slide combo sequence right away so frame-1 action thrills!
  const sectionPattern = [
    'bridge_gaps',
    'wall_run_single',
    'slide_tunnel',
    'bounce_vault',
    'wall_run_chain',
    'floating_islands',
  ] as const;

  let sectionIndex = 0;
  while ((Math.abs(curZ) < targetTotalZ - 20 || cpPtr < nextCheckpointPcts.length) && sectionIndex < 22) {
    const pct = (Math.abs(curZ) / targetTotalZ) * 100;

    // Insert a crisp Checkpoint safe island every 20% of the course!
    if (cpPtr < nextCheckpointPcts.length && pct >= nextCheckpointPcts[cpPtr]) {
      curZ -= 4.2 + diff * 0.25;
      const cpWidth = 7.4;
      const cpDepth = 10.5;
      const zFront = curZ;
      const zBack = pushPlatform('island', curX, curY, zFront, cpWidth, cpDepth, 8.5);
      checkpoints.push({
        id: cpId++,
        pct: nextCheckpointPcts[cpPtr],
        x: curX,
        y: curY,
        z: zFront - cpDepth * 0.5,
        width: cpWidth,
      });
      pushCrystalLine(curX, curY + 1.05, zFront - 1.5, curX, curY + 1.05, zBack + 1.5, 3, 0.2);
      cpPtr++;
      curZ = zBack;
      continue;
    }

    const kind =
      sectionIndex === 0
        ? 'bridge_gaps'
        : sectionIndex === 1
          ? 'wall_run_single'
          : sectionIndex === 2
            ? 'slide_tunnel'
            : sectionIndex === 3
              ? 'bounce_vault'
              : sectionIndex === 4
                ? 'wall_run_chain'
                : sectionPattern[(sectionIndex + location.id) % sectionPattern.length];

    if (kind === 'bridge_gaps') {
      // Narrow Wooden Plank Bridge with rhythmic, fair missing-plank hops
      const plankW = Math.max(4.0, 4.8 - diff * 0.14);
      const planks = 3 + (sectionIndex % 2);
      for (let k = 0; k < planks; k++) {
        const gap = k === 0 ? 3.4 : 3.5 + rng() * (0.65 + diff * 0.12);
        curZ -= gap;
        const pLen = 5.8 + rng() * 1.2;
        const nextY = curY + (rng() < 0.45 ? 0.35 : 0);
        const zFront = curZ;
        curZ = pushPlatform('bridge_plank', curX, nextY, zFront, plankW, pLen, 0.55);
        pushCrystalLine(
          curX,
          nextY + 1.05,
          zFront - 1.2,
          curX,
          nextY + 1.05,
          curZ + 1.2,
          2,
          0.15,
        );
        curY = nextY;
      }
    } else if (kind === 'slide_tunnel') {
      // Wide sprint runway with 1-2 Low Slide Tunnels (overhead wooden bridges/beams/arches)
      curZ -= 4.0;
      const runLen = diff >= 3 ? 28 : 22;
      const width = Math.max(5.2, 6.2 - diff * 0.14);
      const zFront = curZ;
      const zBack = pushPlatform('island', curX, curY, zFront, width, runLen, 8);
      const beamCount = diff >= 3 ? 2 : 1;
      for (let b = 0; b < beamCount; b++) {
        const bz = zFront - (b === 0 ? runLen * 0.42 : runLen * 0.78);
        beams.push({
          id: bId++,
          x: curX,
          yClearance: 1.38, // standing eye height is 1.65 (blocked), sliding is 0.78 (zips cleanly under!)
          beamHeight: 1.55,
          z: bz,
          width: width + 0.5,
          depth: 3.4,
          supportY: curY,
        });
        // Trail of low crystals right underneath the beam to reward sliding!
        pushCrystalLine(curX, curY + 0.62, bz + 2.8, curX, curY + 0.62, bz - 2.8, 3, 0);
      }
      curZ = zBack;
    } else if (kind === 'wall_run_single') {
      // Dramatic chasm flanked by a tall vertical Wall-Run cliff/stone panel
      const side: 'left' | 'right' = (sectionIndex + location.id) % 2 === 0 ? 'left' : 'right';
      const wallOffset = 2.65;
      const wallLen = 18.0;
      const zStart = curZ - 1.2;
      const zEnd = zStart - wallLen;
      const wallX = curX + (side === 'left' ? -wallOffset : wallOffset);
      walls.push({
        id: wId++,
        side,
        x: wallX,
        yBottom: curY - 3.6,
        yTop: curY + 6.4,
        zStart,
        zEnd,
        thickness: 2.2,
      });
      // Center-aligned entry helper plank guiding player smoothly onto the wall-run
      pushPlatform(
        'bridge_plank',
        curX + (side === 'left' ? -0.9 : 0.9),
        curY,
        zStart + 1.4,
        3.6,
        4.6,
        0.55,
      );
      // Glowing Emerald Crystals curved along the wall-run line!
      const cX = wallX + (side === 'left' ? 1.0 : -1.0);
      pushCrystalLine(cX, curY + 1.55, zStart - 2.8, cX, curY + 1.75, zEnd + 2.8, 5, 0.6);

      // Generous wide landing island directly at the wall-run exit
      curZ = zEnd - 2.0;
      curZ = pushPlatform('island', curX, curY, curZ, 7.4, 9.6, 8.5);
    } else if (kind === 'wall_run_chain') {
      // Alternating Left <-> Right wall-run corridor across a massive chasm!
      const firstSide: 'left' | 'right' = rng() < 0.5 ? 'left' : 'right';
      const secondSide: 'left' | 'right' = firstSide === 'left' ? 'right' : 'left';
      const wallOffset = 2.65;
      const w1Len = 14.0;
      const w1Start = curZ - 1.4;
      const w1End = w1Start - w1Len;
      const w1X = curX + (firstSide === 'left' ? -wallOffset : wallOffset);
      walls.push({
        id: wId++,
        side: firstSide,
        x: w1X,
        yBottom: curY - 3.2,
        yTop: curY + 6.4,
        zStart: w1Start,
        zEnd: w1End,
        thickness: 2.2,
      });
      pushCrystalLine(
        w1X + (firstSide === 'left' ? 1.0 : -1.0),
        curY + 1.55,
        w1Start - 2.4,
        w1X + (firstSide === 'left' ? 1.0 : -1.0),
        curY + 1.8,
        w1End + 2.4,
        4,
        0.4,
      );

      const w2Len = 14.0;
      const w2Start = w1End - 2.2;
      const w2End = w2Start - w2Len;
      const w2X = curX + (secondSide === 'left' ? -wallOffset : wallOffset);
      walls.push({
        id: wId++,
        side: secondSide,
        x: w2X,
        yBottom: curY - 2.8,
        yTop: curY + 6.8,
        zStart: w2Start,
        zEnd: w2End,
        thickness: 2.2,
      });
      pushCrystalLine(
        w2X + (secondSide === 'left' ? 1.0 : -1.0),
        curY + 1.65,
        w2Start - 2.4,
        w2X + (secondSide === 'left' ? 1.0 : -1.0),
        curY + 1.9,
        w2End + 2.4,
        4,
        0.4,
      );

      curZ = w2End - 2.2;
      curY = curY + 0.25;
      curZ = pushPlatform('island', curX, curY, curZ, 7.6, 10.0, 8.5);
    } else if (kind === 'bounce_vault') {
      // Bouncy Jump Pad launching player high onto a lofty floating island!
      curZ -= 3.6;
      const launchFront = curZ;
      const launchBack = pushPlatform('island', curX, curY, launchFront, 6.2, 8.0, 8);
      const padZ = launchBack + 2.4;
      bouncePads.push({
        id: padId++,
        x: curX,
        y: curY,
        z: padZ,
        radius: 1.65,
        launchVy: 15.2,
        launchVz: 16.5,
      });
      const highY = curY + 2.6;
      const airGap = 14.8;
      pushCrystalLine(curX, curY + 2.0, padZ - 2.2, curX, highY + 1.5, launchBack - airGap + 1.5, 5, 3.2);
      curZ = launchBack - airGap;
      curY = highY;
      curZ = pushPlatform('island', curX, curY, curZ, 8.2, 12.0, 9.5);
    } else {
      // Floating Rock Islands zigzagging gently left/right for lively spatial flow
      const count = 3;
      for (let j = 0; j < count; j++) {
        const shift = (j % 2 === 0 ? 1 : -1) * (2.1 + rng() * 1.4);
        const nextX = Math.max(-4.5, Math.min(4.5, curX + shift));
        const nextY = curY + (rng() < 0.5 ? 0.55 : -0.25);
        curZ -= 4.2 + rng() * 1.2;
        const iw = Math.max(4.4, 5.8 - diff * 0.16);
        const id = 5.8 + rng() * 1.8;
        const zFront = curZ;
        curZ = pushPlatform('island', nextX, nextY, zFront, iw, id, 8.0);
        pushCrystalLine(nextX, nextY + 1.05, zFront - 1.4, nextX, nextY + 1.05, curZ + 1.4, 2, 0.25);
        curX = nextX;
        curY = nextY;
      }
      // Recenter gently
      curX *= 0.45;
    }

    sectionIndex++;
  }

  // Towering Final Goal Deck (visible ahead from the very start!)
  curZ -= 5.0;
  const goalDeckWidth = 12.0;
  const goalDeckDepth = 18.0;
  const goalFront = curZ;
  const goalBack = pushPlatform('goal_deck', 0, curY, goalFront, goalDeckWidth, goalDeckDepth, 12);
  const goalZ = goalFront - 9.0;
  pushCrystalLine(0, curY + 1.15, goalFront - 1.5, 0, curY + 1.15, goalZ + 2.0, 3, 0.35);

  return {
    location,
    spawnX: 0,
    spawnY: 0,
    spawnZ: 9.5,
    goalX: 0,
    goalY: curY,
    goalZ,
    totalLength: Math.abs(goalBack),
    platforms,
    walls,
    beams,
    bouncePads,
    crystals,
    checkpoints,
  };
}
