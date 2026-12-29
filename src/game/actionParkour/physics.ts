import type { ParkourCourseData } from './courseGenerator';

export interface ActionParkourInput {
  moveX: number; // -1 left .. +1 right (joystick or A/D)
  moveY: number; // -1 back .. +1 forward (joystick or W/S)
  autoSprint: boolean;
  jumpJustPressed: boolean;
  slideHeld: boolean;
  slideJustPressed: boolean;
  yawDelta: number; // radians from right-swipe/mouse look
  pitchDelta: number; // radians
}

export type ActionParkourPhase = 'playing' | 'paused' | 'victory';

export type ActionParkourEvent =
  | { type: 'jump' }
  | { type: 'double_jump' }
  | { type: 'vault' }
  | { type: 'wall_jump'; side: 'left' | 'right' }
  | { type: 'wall_attach'; side: 'left' | 'right' }
  | { type: 'slide_start' }
  | { type: 'bounce' }
  | { type: 'crystal'; coins: number }
  | { type: 'checkpoint'; pct: number }
  | { type: 'respawn' }
  | { type: 'goal' }
  | { type: 'land'; impact: number }
  | { type: 'footstep'; isRight: boolean; speedRatio: number };

export interface ActionParkourState {
  phase: ActionParkourPhase;
  x: number;
  y: number; // feet height
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number; // 0 = looking straight along -Z
  pitch: number; // radians, clamped
  grounded: boolean;
  jumpsUsed: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  landingDip: number;
  landingVel: number;
  peakVyBeforeLand: number;
  // Slide mechanics
  isSliding: boolean;
  slideTimer: number;
  eyeHeight: number;
  // Wall-Run mechanics (up to 2.5s auto-trigger!)
  wallRunSide: 'none' | 'left' | 'right';
  wallRunTimer: number;
  wallRunCooldown: number;
  wallRunTiltRad: number; // smoothly interpolates to +/- 14 deg!
  // Boost & Feedback
  boostTimer: number;
  elapsedTime: number;
  crystalsCollected: number;
  coinsEarned: number;
  collectedCrystalIds: Set<number>;
  reachedCheckpointIds: Set<number>;
  respawnX: number;
  respawnY: number;
  respawnZ: number;
  respawnYaw: number;
  progressPct: number;
  calloutText: string | null;
  calloutTimer: number;
  // Camera feel
  fovOffset: number; // +8 deg on wall-run, extra on boost/slide
  speed: number;
  lastStepPhase: number;
}

export const WALL_RUN_MAX_DURATION = 2.5;
export const WALL_RUN_TILT_DEG = 14;
export const WALL_RUN_TILT_RAD = (WALL_RUN_TILT_DEG * Math.PI) / 180;
export const WALL_RUN_FOV_BOOST = 8;
export const STAND_EYE_HEIGHT = 1.66;
export const SLIDE_EYE_HEIGHT = 0.78;
export const SLIDE_DURATION = 0.85;
export const BASE_SPRINT_SPEED = 14.5;
export const BASE_GRAVITY = 26.5;
export const JUMP_VELOCITY = 12.1;
export const DOUBLE_JUMP_VELOCITY = 10.8;
export const COYOTE_TIME = 0.22;
export const JUMP_BUFFER_TIME = 0.18;
export const CRYSTAL_BOOST_DURATION = 1.8;
export const CRYSTAL_COIN_REWARD = 25;

export function createActionParkourState(course: ParkourCourseData): ActionParkourState {
  return {
    phase: 'playing',
    x: course.spawnX,
    y: course.spawnY,
    z: course.spawnZ,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: -0.04,
    grounded: true,
    jumpsUsed: 0,
    coyoteTimer: COYOTE_TIME,
    jumpBufferTimer: 0,
    landingDip: 0,
    landingVel: 0,
    peakVyBeforeLand: 0,
    isSliding: false,
    slideTimer: 0,
    eyeHeight: STAND_EYE_HEIGHT,
    wallRunSide: 'none',
    wallRunTimer: 0,
    wallRunCooldown: 0,
    wallRunTiltRad: 0,
    boostTimer: 0,
    elapsedTime: 0,
    crystalsCollected: 0,
    coinsEarned: 0,
    collectedCrystalIds: new Set<number>(),
    reachedCheckpointIds: new Set<number>(),
    respawnX: course.spawnX,
    respawnY: course.spawnY,
    respawnZ: course.spawnZ,
    respawnYaw: 0,
    progressPct: 0,
    calloutText: null,
    calloutTimer: 0,
    fovOffset: 0,
    speed: 0,
    lastStepPhase: 0,
  };
}

export function createEmptyActionInput(): ActionParkourInput {
  return {
    moveX: 0,
    moveY: 0,
    autoSprint: false,
    jumpJustPressed: false,
    slideHeld: false,
    slideJustPressed: false,
    yawDelta: 0,
    pitchDelta: 0,
  };
}

function setCallout(state: ActionParkourState, text: string, duration = 1.25): void {
  state.calloutText = text;
  state.calloutTimer = duration;
}

export function respawnAtCheckpoint(state: ActionParkourState): void {
  state.x = state.respawnX;
  state.y = state.respawnY + 0.15;
  state.z = state.respawnZ;
  state.vx = 0;
  state.vy = 0;
  state.vz = 0;
  state.yaw = state.respawnYaw;
  state.grounded = true;
  state.jumpsUsed = 0;
  state.isSliding = false;
  state.slideTimer = 0;
  state.wallRunSide = 'none';
  state.wallRunTimer = 0;
  state.wallRunCooldown = 0.25;
  state.boostTimer = 0;
  state.jumpBufferTimer = 0;
  state.landingDip = 0;
  state.landingVel = 0;
  state.peakVyBeforeLand = 0;
}

function isUnderSlideBeam(state: ActionParkourState, course: ParkourCourseData): boolean {
  for (let i = 0; i < course.beams.length; i++) {
    const b = course.beams[i];
    if (
      Math.abs(state.x - b.x) <= b.width * 0.5 + 0.25 &&
      Math.abs(state.z - b.z) <= b.depth * 0.5 + 0.35 &&
      state.y >= b.supportY - 0.5 &&
      state.y <= b.supportY + b.yClearance + 0.2
    ) {
      return true;
    }
  }
  return false;
}

export function stepActionParkour(
  state: ActionParkourState,
  course: ParkourCourseData,
  input: ActionParkourInput,
  rawDt: number,
): ActionParkourEvent[] {
  const events: ActionParkourEvent[] = [];
  if (state.phase !== 'playing') return events;
  const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

  state.elapsedTime += dt;
  if (state.calloutTimer > 0) {
    state.calloutTimer = Math.max(0, state.calloutTimer - dt);
    if (state.calloutTimer === 0) state.calloutText = null;
  }
  if (state.boostTimer > 0) state.boostTimer = Math.max(0, state.boostTimer - dt);
  if (state.wallRunCooldown > 0) state.wallRunCooldown = Math.max(0, state.wallRunCooldown - dt);

  // Smooth 360-degree look aim (clamped pitch so neck never flips)
  state.yaw += input.yawDelta;
  state.pitch = Math.max(-1.05, Math.min(0.95, state.pitch + input.pitchDelta));

  const forwardX = -Math.sin(state.yaw);
  const forwardZ = -Math.cos(state.yaw);
  const rightX = Math.cos(state.yaw);
  const rightZ = -Math.sin(state.yaw);

  // Forward/strafe wish direction
  const wishFwd = input.autoSprint && input.moveY > -0.25 ? Math.max(1, input.moveY) : input.moveY;
  const wishLat = input.moveX;
  const loc = course.location;
  const baseSpeed = BASE_SPRINT_SPEED * loc.speedScale;
  const boostMul = state.boostTimer > 0 ? 1.28 : 1.0;

  // Slide trigger & hold under low beams
  const underBeam = isUnderSlideBeam(state, course);
  if (input.slideJustPressed && (state.grounded || state.wallRunSide !== 'none')) {
    state.isSliding = true;
    state.slideTimer = SLIDE_DURATION;
    state.wallRunSide = 'none';
    state.wallRunTimer = 0;
    // Snappy slide surge along facing direction
    const slideSpeed = Math.max(baseSpeed * 1.24 * boostMul, Math.hypot(state.vx, state.vz) * 1.15);
    state.vx = forwardX * slideSpeed;
    state.vz = forwardZ * slideSpeed;
    setCallout(state, 'SLIDE!', 0.7);
    events.push({ type: 'slide_start' });
  } else if (state.isSliding) {
    state.slideTimer -= dt;
    if (state.slideTimer <= 0 && !input.slideHeld && !underBeam) {
      state.isSliding = false;
      state.slideTimer = 0;
    } else if (underBeam) {
      state.slideTimer = Math.max(state.slideTimer, 0.12);
    }
  }

  // Buffer Jump press so tapping slightly before landing ALWAYS jumps crisply!
  if (input.jumpJustPressed) {
    state.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else if (state.jumpBufferTimer > 0) {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  // Horizontal velocity update
  const moveLen = Math.hypot(wishFwd, wishLat);
  const normFwd = moveLen > 1 ? wishFwd / moveLen : wishFwd;
  const normLat = moveLen > 1 ? wishLat / moveLen : wishLat;

  if (state.wallRunSide !== 'none') {
    // Wall-run hugs the wall forward fast toward -Z!
    state.wallRunTimer -= dt;
    const wrSpeed = baseSpeed * 1.22 * boostMul;
    state.vx *= Math.exp(-10 * dt);
    state.vz = -wrSpeed;
    state.vy = Math.max(-0.35, state.vy - BASE_GRAVITY * loc.gravityScale * 0.08 * dt);

    if (state.jumpBufferTimer > 0) {
      // Diagonal launch off the wall!
      const side = state.wallRunSide;
      const awayX = side === 'left' ? 1 : -1;
      state.vx = awayX * 9.8;
      state.vz = -wrSpeed * 1.06;
      state.vy = JUMP_VELOCITY * 0.98;
      state.wallRunSide = 'none';
      state.wallRunTimer = 0;
      state.wallRunCooldown = 0.18;
      state.jumpBufferTimer = 0;
      state.jumpsUsed = 1;
      setCallout(state, 'WALL JUMP!', 0.75);
      events.push({ type: 'wall_jump', side });
    } else if (state.wallRunTimer <= 0) {
      state.wallRunSide = 'none';
      state.wallRunCooldown = 0.2;
    }
  } else if (state.isSliding) {
    // Smooth sliding steering & gentle friction
    state.vx += (rightX * wishLat * 5.0 - state.vx * 0.35) * dt;
    state.vz *= Math.exp(-0.55 * dt);
    if (Math.abs(state.vz) < baseSpeed * 0.7 && wishFwd > 0.2) {
      state.vz = -baseSpeed * 0.85;
    }
    if (state.jumpBufferTimer > 0 && state.grounded && !underBeam) {
      state.isSliding = false;
      state.slideTimer = 0;
      state.vy = JUMP_VELOCITY;
      state.grounded = false;
      state.jumpBufferTimer = 0;
      state.jumpsUsed = 1;
      setCallout(state, 'JUMP!', 0.5);
      events.push({ type: 'jump' });
    }
  } else {
    const targetSpeed = baseSpeed * boostMul;
    const desVx = (forwardX * normFwd + rightX * normLat) * targetSpeed;
    const desVz = (forwardZ * normFwd + rightZ * normLat) * targetSpeed;
    const accel = state.grounded ? 14.5 : 8.8;
    state.vx += (desVx - state.vx) * (1 - Math.exp(-accel * dt));
    state.vz += (desVz - state.vz) * (1 - Math.exp(-accel * dt));

    // Jump & Double Jump (with generous Coyote Time + Jump Buffer!)
    if (state.grounded) {
      state.coyoteTimer = COYOTE_TIME;
    } else if (state.coyoteTimer > 0) {
      state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
    }

    if (state.jumpBufferTimer > 0) {
      if (state.grounded || state.coyoteTimer > 0) {
        state.vy = JUMP_VELOCITY;
        state.grounded = false;
        state.coyoteTimer = 0;
        state.jumpBufferTimer = 0;
        state.jumpsUsed = 1;
        setCallout(state, 'JUMP!', 0.45);
        events.push({ type: 'jump' });
      } else if (input.jumpJustPressed && state.jumpsUsed < 2) {
        // Explicit mid-air press fires Double Jump (never accidentally burns 2nd jump from a landing buffer!)
        state.vy = DOUBLE_JUMP_VELOCITY;
        state.jumpBufferTimer = 0;
        state.jumpsUsed = 2;
        setCallout(state, 'DOUBLE JUMP!', 0.65);
        events.push({ type: 'double_jump' });
      }
    }

    // Standard gravity
    if (!state.grounded) {
      state.vy -= BASE_GRAVITY * loc.gravityScale * dt;
      state.peakVyBeforeLand = Math.min(state.peakVyBeforeLand, state.vy);
    }
  }

  // Integrate position
  const prevX = state.x;
  const prevY = state.y;
  const prevZ = state.z;
  state.x += state.vx * dt;
  state.y += state.vy * dt;
  state.z += state.vz * dt;

  // Low Slide Beam head-collision check (prevents standing through beams while sliding passes smoothly!)
  if (!state.isSliding) {
    const headY = state.y + 1.56;
    for (let i = 0; i < course.beams.length; i++) {
      const b = course.beams[i];
      if (
        Math.abs(state.x - b.x) <= b.width * 0.5 &&
        state.z <= b.z + b.depth * 0.5 + 0.35 &&
        prevZ >= b.z - b.depth * 0.5 - 0.35 &&
        headY > b.supportY + b.yClearance &&
        state.y < b.supportY + b.yClearance + b.beamHeight
      ) {
        // Softly bounce back & prompt player to SLIDE
        state.z = b.z + b.depth * 0.5 + 0.42;
        state.vz = Math.max(2.0, -state.vz * 0.35);
        setCallout(state, 'SLIDE UNDER!', 0.85);
        break;
      }
    }
  }

  // Auto-Trigger Wall-Run detection against tall vertical wall panels!
  if (state.wallRunSide === 'none' && state.wallRunCooldown <= 0 && !state.grounded) {
    for (let i = 0; i < course.walls.length; i++) {
      const w = course.walls[i];
      if (state.z > w.zStart + 0.9 || state.z < w.zEnd - 0.9) continue;
      if (state.y < w.yBottom - 0.8 || state.y > w.yTop + 0.6) continue;
      const dist = w.side === 'left' ? state.x - w.x : w.x - state.x;
      if (dist <= 2.75 && dist >= -1.1) {
        state.wallRunSide = w.side;
        state.wallRunTimer = WALL_RUN_MAX_DURATION;
        state.x = w.side === 'left' ? w.x + 0.72 : w.x - 0.72;
        state.vy = Math.max(2.2, state.vy * 0.3);
        state.jumpsUsed = 0;
        setCallout(state, 'WALL-RUN! (JUMP!)', 1.1);
        events.push({ type: 'wall_attach', side: w.side });
        break;
      }
    }
  } else if (state.wallRunSide !== 'none') {
    // Verify player hasn't run past the end of the wall panel
    let stillOnWall = false;
    for (let i = 0; i < course.walls.length; i++) {
      const w = course.walls[i];
      if (w.side !== state.wallRunSide) continue;
      if (state.z <= w.zStart + 0.7 && state.z >= w.zEnd - 0.7 && state.y >= w.yBottom - 0.8 && state.y <= w.yTop + 0.8) {
        stillOnWall = true;
        state.x = w.side === 'left' ? w.x + 0.72 : w.x - 0.72;
        break;
      }
    }
    if (!stillOnWall) {
      state.wallRunSide = 'none';
      state.wallRunTimer = 0;
    }
  }

  // Swept zero-tunneling platform landing, standing support, AND forgiving auto-vault!
  const midX = (prevX + state.x) * 0.5;
  const midZ = (prevZ + state.z) * 0.5;
  let supportedY: number | null = null;
  let vaulted = false;
  for (let i = 0; i < course.platforms.length; i++) {
    const plat = course.platforms[i];
    const halfW = plat.width * 0.5 + 0.56;
    const halfD = plat.depth * 0.5 + 0.56;
    const inNow = Math.abs(state.x - plat.x) <= halfW && Math.abs(state.z - plat.z) <= halfD;
    const inMid =
      !state.grounded &&
      state.vy <= 0 &&
      Math.abs(midX - plat.x) <= halfW &&
      Math.abs(midZ - plat.z) <= halfD;

    if (inNow || inMid) {
      // Swept vertical crossing from above OR staying snapped cleanly on top surface
      if (state.vy <= 0 && prevY >= plat.y - 0.65 && state.y <= plat.y + 0.32) {
        if (supportedY === null || plat.y > supportedY) {
          supportedY = plat.y;
          vaulted = false;
        }
      } else if (
        !state.grounded &&
        state.wallRunSide === 'none' &&
        state.y < plat.y - 0.02 &&
        state.y >= plat.y - 1.5 &&
        state.vy <= 2.5 &&
        state.vy > -24
      ) {
        // Forgiving auto-vault/mantle onto front edge even during fast falls!
        if (supportedY === null || plat.y > supportedY) {
          supportedY = plat.y;
          vaulted = true;
        }
      }
    }
  }

  const wasGrounded = state.grounded;
  if (supportedY !== null && state.wallRunSide === 'none') {
    state.y = supportedY;
    state.vy = 0;
    state.grounded = true;
    state.jumpsUsed = 0;
    if (!wasGrounded) {
      const impact = Math.min(1, Math.abs(state.peakVyBeforeLand) / 14);
      state.landingVel = Math.max(state.landingVel, 1.85 * Math.max(0.35, impact));
      state.peakVyBeforeLand = 0;
      if (vaulted) {
        state.landingDip = Math.max(state.landingDip, 0.14);
        setCallout(state, 'VAULT!', 0.55);
        events.push({ type: 'vault' });
      } else {
        events.push({ type: 'land', impact });
      }
      // Execute buffered jump instantaneously upon touching down!
      if (state.jumpBufferTimer > 0 && !vaulted) {
        state.vy = JUMP_VELOCITY;
        state.grounded = false;
        state.jumpBufferTimer = 0;
        state.jumpsUsed = 1;
        setCallout(state, 'JUMP!', 0.45);
        events.push({ type: 'jump' });
      }
    }
  } else {
    state.grounded = false;
  }

  // Alternating rhythmic footstep events synced to sprint & wall-run cadence!
  const currentSpeed = Math.hypot(state.vx, state.vz);
  const canStep =
    ((wasGrounded && state.grounded && !state.isSliding) || state.wallRunSide !== 'none') &&
    currentSpeed > 2.2;
  if (canStep) {
    const speedRatio = Math.max(0.6, Math.min(1.5, currentSpeed / BASE_SPRINT_SPEED));
    const cadence = (state.wallRunSide !== 'none' ? 1.25 : 1.0) * speedRatio;
    const prevStepIdx = Math.floor(state.lastStepPhase);
    state.lastStepPhase += dt * (3.15 * cadence);
    const curStepIdx = Math.floor(state.lastStepPhase);
    if (curStepIdx > prevStepIdx) {
      events.push({ type: 'footstep', isRight: curStepIdx % 2 === 0, speedRatio });
    }
  }

  // Smooth spring-damped landing dip recovery
  const springK = 140;
  const springD = 16;
  const accelDip = -springK * state.landingDip - springD * state.landingVel;
  state.landingVel += accelDip * dt;
  state.landingDip = Math.max(-0.08, Math.min(0.28, state.landingDip + state.landingVel * dt));

  // Bouncy Jump Pads
  for (let i = 0; i < course.bouncePads.length; i++) {
    const pad = course.bouncePads[i];
    const distXZ = Math.hypot(state.x - pad.x, state.z - pad.z);
    if (distXZ <= pad.radius + 0.45 && Math.abs(state.y - pad.y) <= 1.25 && state.vy <= 3.0) {
      state.y = pad.y + 0.2;
      state.vy = pad.launchVy * (loc.gravityScale < 0.85 ? 0.92 : 1.0);
      state.vz = -pad.launchVz * loc.speedScale;
      state.grounded = false;
      state.isSliding = false;
      state.jumpsUsed = 0;
      setCallout(state, 'BOUNCE!', 0.85);
      events.push({ type: 'bounce' });
      break;
    }
  }

  // Glowing Emerald / Energy Crystal collection
  for (let i = 0; i < course.crystals.length; i++) {
    const c = course.crystals[i];
    if (state.collectedCrystalIds.has(c.id)) continue;
    const dx = state.x - c.x;
    const dy = (state.y + (state.isSliding ? 0.5 : 1.0)) - c.y;
    const dz = state.z - c.z;
    if (dx * dx + dy * dy + dz * dz <= 1.95 * 1.95) {
      state.collectedCrystalIds.add(c.id);
      state.crystalsCollected += 1;
      state.coinsEarned += CRYSTAL_COIN_REWARD;
      state.boostTimer = CRYSTAL_BOOST_DURATION;
      events.push({ type: 'crystal', coins: CRYSTAL_COIN_REWARD });
    }
  }

  // Checkpoints (every 20% of the course)
  for (let i = 0; i < course.checkpoints.length; i++) {
    const cp = course.checkpoints[i];
    if (state.reachedCheckpointIds.has(cp.id)) continue;
    if (Math.abs(state.x - cp.x) <= cp.width * 0.55 && Math.abs(state.z - cp.z) <= 2.5) {
      state.reachedCheckpointIds.add(cp.id);
      state.respawnX = cp.x;
      state.respawnY = cp.y;
      state.respawnZ = cp.z;
      state.respawnYaw = 0;
      state.coinsEarned += 40;
      setCallout(state, `CHECKPOINT ${cp.pct}%!`, 1.3);
      events.push({ type: 'checkpoint', pct: cp.pct });
    }
  }

  // Void fall respawn at last checkpoint
  const floorKillY = Math.min(-10, state.respawnY - 11.5);
  if (state.y < floorKillY) {
    respawnAtCheckpoint(state);
    setCallout(state, 'RESPAWNED AT CHECKPOINT', 0.9);
    events.push({ type: 'respawn' });
  }

  // Progress %
  const traveled = Math.max(0, course.spawnZ - state.z);
  const totalDist = Math.max(1, course.spawnZ - course.goalZ);
  state.progressPct = Math.min(100, Math.max(0, (traveled / totalDist) * 100));

  // Goal Landmark Portal reached!
  if (Math.hypot(state.x - course.goalX, state.z - course.goalZ) <= 4.6 && Math.abs(state.y - course.goalY) <= 5.5) {
    state.phase = 'victory';
    state.coinsEarned += 250 + loc.difficulty * 60;
    state.progressPct = 100;
    events.push({ type: 'goal' });
  }

  // Smooth Eye Height, Camera Tilt (14° away from wall!), and FOV Boost (+8° on wall-run!)
  const targetEye = state.isSliding ? SLIDE_EYE_HEIGHT : STAND_EYE_HEIGHT;
  state.eyeHeight += (targetEye - state.eyeHeight) * (1 - Math.exp(-16 * dt));

  const targetTilt =
    state.wallRunSide === 'left'
      ? -WALL_RUN_TILT_RAD // lean right away from left wall
      : state.wallRunSide === 'right'
        ? WALL_RUN_TILT_RAD // lean left away from right wall
        : Math.max(-0.08, Math.min(0.08, -input.moveX * 0.045));
  state.wallRunTiltRad += (targetTilt - state.wallRunTiltRad) * (1 - Math.exp(-12 * dt));

  const targetFovOff =
    (state.wallRunSide !== 'none' ? WALL_RUN_FOV_BOOST : 0) +
    (state.boostTimer > 0 ? 5.5 : 0) +
    (state.isSliding ? 4.5 : 0) +
    (!state.grounded && state.vy > 3.5 ? 2.5 : 0);
  state.fovOffset += (targetFovOff - state.fovOffset) * (1 - Math.exp(-10 * dt));

  state.speed = Math.hypot(state.vx, state.vz);
  return events;
}
