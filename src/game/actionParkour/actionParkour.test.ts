import assert from 'node:assert/strict';
import test from 'node:test';
import { generateParkourCourse } from './courseGenerator';
import { PARKOUR_LOCATIONS, getParkourLocation } from './locationsData';
import {
  CRYSTAL_COIN_REWARD,
  SLIDE_EYE_HEIGHT,
  WALL_RUN_FOV_BOOST,
  WALL_RUN_TILT_RAD,
  createActionParkourState,
  createEmptyActionInput,
  stepActionParkour,
} from './physics';

test('PARKOUR_LOCATIONS contains all 30 unique locations with #1 Haunted Moon Castle and #30 Celestial Gold Citadel', () => {
  assert.equal(PARKOUR_LOCATIONS.length, 30);
  const ids = new Set(PARKOUR_LOCATIONS.map((l) => l.id));
  const names = new Set(PARKOUR_LOCATIONS.map((l) => l.name));
  assert.equal(ids.size, 30);
  assert.equal(names.size, 30);

  for (let i = 1; i <= 30; i++) {
    const loc = getParkourLocation(i);
    assert.equal(loc.id, i);
    assert.match(loc.skyTop, /^#[0-9a-fA-F]{6}$/);
    assert.match(loc.fogColor, /^#[0-9a-fA-F]{6}$/);
    assert.match(loc.crystalColor, /^#[0-9a-fA-F]{6}$/);
    assert.match(loc.goalColor, /^#[0-9a-fA-F]{6}$/);
    assert.ok(loc.courseLengthMeters >= 200);
  }

  assert.equal(getParkourLocation(1).name, 'Haunted Moon Castle');
  assert.equal(getParkourLocation(1).landmark, 'grinning_moon_castle');
  assert.equal(getParkourLocation(30).name, 'Celestial Gold Citadel');
  assert.equal(getParkourLocation(30).difficulty, 5);
});

test('generateParkourCourse builds valid playable geometry for all 30 locations', () => {
  for (let id = 1; id <= 30; id++) {
    const course = generateParkourCourse(id);
    assert.ok(course.platforms.length >= 12, `loc ${id} should have platforms`);
    assert.ok(course.walls.length >= 2, `loc ${id} should have wall-run panels`);
    assert.ok(course.beams.length >= 1, `loc ${id} should have slide beams`);
    assert.ok(course.bouncePads.length >= 1, `loc ${id} should have bounce pads`);
    assert.ok(course.crystals.length >= 10, `loc ${id} should have crystals`);
    assert.equal(course.checkpoints.length, 4, `loc ${id} should have 4 checkpoints (20/40/60/80%)`);
    assert.deepEqual(
      course.checkpoints.map((c) => c.pct),
      [20, 40, 60, 80],
    );
    assert.ok(course.goalZ < course.spawnZ - 150);
  }
});

test('wall-run auto-triggers in mid-air next to a wall, tilts camera 14°, widens FOV +8°, and wall-jumps diagonally', () => {
  const course = generateParkourCourse(1);
  const wall = course.walls[0];
  assert.ok(wall);

  const state = createActionParkourState(course);
  state.x = wall.side === 'left' ? wall.x + 0.9 : wall.x - 0.9;
  state.y = wall.yBottom + 1.5;
  state.z = wall.zStart - 1.0;
  state.grounded = false;
  state.vy = 2.0;

  let attached = false;
  for (let i = 0; i < 20; i++) {
    const input = createEmptyActionInput();
    input.autoSprint = true;
    const evs = stepActionParkour(state, course, input, 0.03);
    if (evs.some((e) => e.type === 'wall_attach')) attached = true;
  }

  assert.equal(attached, true);
  assert.equal(state.wallRunSide, wall.side);
  const expectedSign = wall.side === 'left' ? -1 : 1;
  assert.ok(Math.abs(state.wallRunTiltRad - expectedSign * WALL_RUN_TILT_RAD) < 0.05);
  assert.ok(state.fovOffset >= WALL_RUN_FOV_BOOST - 1.2);

  // Jump mid wall-run launches diagonally away from the wall
  const jumpIn = createEmptyActionInput();
  jumpIn.autoSprint = true;
  jumpIn.jumpJustPressed = true;
  const evs = stepActionParkour(state, course, jumpIn, 0.016);
  assert.ok(evs.some((e) => e.type === 'wall_jump'));
  assert.equal(state.wallRunSide, 'none');
  if (wall.side === 'left') {
    assert.ok(state.vx > 5, 'left wall-jump pushes player right (+X)');
  } else {
    assert.ok(state.vx < -5, 'right wall-jump pushes player left (-X)');
  }
  assert.ok(state.vy > 8);
});

test('sliding lowers eye height and zips cleanly under low beams while standing is blocked', () => {
  const course = generateParkourCourse(1);
  const beam = course.beams[0];
  assert.ok(beam);

  // Standing attempt should bounce back with SLIDE UNDER! callout
  const standState = createActionParkourState(course);
  standState.x = beam.x;
  standState.y = beam.supportY;
  standState.z = beam.z + beam.depth * 0.5 + 0.5;
  for (let i = 0; i < 8; i++) {
    const inp = createEmptyActionInput();
    inp.autoSprint = true;
    stepActionParkour(standState, course, inp, 0.02);
  }
  assert.ok(standState.z > beam.z - beam.depth * 0.5, 'standing player should not clip through beam');
  assert.equal(standState.calloutText, 'SLIDE UNDER!');

  // Sliding attempt should drop camera low and pass cleanly past beam
  const slideState = createActionParkourState(course);
  slideState.x = beam.x;
  slideState.y = beam.supportY;
  slideState.z = beam.z + beam.depth * 0.5 + 1.0;
  for (let i = 0; i < 20; i++) {
    const inp = createEmptyActionInput();
    inp.autoSprint = true;
    inp.slideJustPressed = i === 0;
    inp.slideHeld = true;
    stepActionParkour(slideState, course, inp, 0.025);
  }
  assert.ok(slideState.isSliding);
  assert.ok(slideState.eyeHeight < SLIDE_EYE_HEIGHT + 0.12);
  assert.ok(slideState.z < beam.z - beam.depth * 0.5, 'sliding player zips cleanly under beam');
});

test('crystals grant coins + speed boost, bounce pads launch high, checkpoints respawn, and goal triggers victory', () => {
  const course = generateParkourCourse(1);
  const state = createActionParkourState(course);

  // Crystal
  const cry = course.crystals[0];
  state.x = cry.x;
  state.y = cry.y - 1.0;
  state.z = cry.z;
  const cEvs = stepActionParkour(state, course, createEmptyActionInput(), 0.016);
  assert.ok(cEvs.some((e) => e.type === 'crystal'));
  assert.equal(state.crystalsCollected, 1);
  assert.equal(state.coinsEarned, CRYSTAL_COIN_REWARD);
  assert.ok(state.boostTimer > 1.0);

  // Bounce pad
  const pad = course.bouncePads[0];
  state.x = pad.x;
  state.y = pad.y;
  state.z = pad.z;
  state.vy = 0;
  const bEvs = stepActionParkour(state, course, createEmptyActionInput(), 0.016);
  assert.ok(bEvs.some((e) => e.type === 'bounce'));
  assert.ok(state.vy > 10);

  // Checkpoint + void respawn
  const cp = course.checkpoints[0];
  state.x = cp.x;
  state.y = cp.y;
  state.z = cp.z;
  const cpEvs = stepActionParkour(state, course, createEmptyActionInput(), 0.016);
  assert.ok(cpEvs.some((e) => e.type === 'checkpoint'));
  state.y = cp.y - 25;
  const rEvs = stepActionParkour(state, course, createEmptyActionInput(), 0.016);
  assert.ok(rEvs.some((e) => e.type === 'respawn'));
  assert.ok(Math.abs(state.z - cp.z) < 0.01);

  // Goal victory
  state.x = course.goalX;
  state.y = course.goalY;
  state.z = course.goalZ;
  const gEvs = stepActionParkour(state, course, createEmptyActionInput(), 0.016);
  assert.ok(gEvs.some((e) => e.type === 'goal'));
  assert.equal(state.phase, 'victory');
  assert.equal(state.progressPct, 100);
});

test('jump buffering, double jump, and auto ledge-vault make jumping crisp and forgiving', () => {
  const course = generateParkourCourse(1);
  const state = createActionParkourState(course);

  // 1. Jump + Double Jump
  const j1 = createEmptyActionInput();
  j1.jumpJustPressed = true;
  const ev1 = stepActionParkour(state, course, j1, 0.016);
  assert.ok(ev1.some((e) => e.type === 'jump'));
  assert.equal(state.jumpsUsed, 1);

  const j2 = createEmptyActionInput();
  j2.jumpJustPressed = true;
  const ev2 = stepActionParkour(state, course, j2, 0.016);
  assert.ok(ev2.some((e) => e.type === 'double_jump'));
  assert.equal(state.jumpsUsed, 2);
  assert.equal(state.calloutText, 'DOUBLE JUMP!');

  // 2. Auto ledge-vault when clipping just below front edge of platform
  const targetPlat = course.platforms[1];
  state.x = targetPlat.x;
  state.z = targetPlat.z;
  state.y = targetPlat.y - 0.88;
  state.vy = -4.0;
  state.grounded = false;
  const vEvs = stepActionParkour(state, course, createEmptyActionInput(), 0.016);
  assert.ok(vEvs.some((e) => e.type === 'vault'));
  assert.equal(state.grounded, true);
  assert.equal(state.y, targetPlat.y);
  assert.ok(state.landingDip > 0);
});

test('swept high-speed falling lands cleanly on platforms without tunneling, and fast fall auto-vaults lip', () => {
  const course = generateParkourCourse(1);
  const plat = course.platforms[1];

  // Swept vertical crossing at terminal speed (dt = 0.05, vy = -20)
  const fallState = createActionParkourState(course);
  fallState.x = plat.x;
  fallState.z = plat.z;
  fallState.y = plat.y + 0.45;
  fallState.vy = -20;
  fallState.grounded = false;
  fallState.peakVyBeforeLand = -20;
  const landEvs = stepActionParkour(fallState, course, createEmptyActionInput(), 0.05);
  assert.equal(fallState.grounded, true);
  assert.equal(fallState.y, plat.y);
  const landEv = landEvs.find((e) => e.type === 'land');
  assert.ok(landEv && landEv.type === 'land' && landEv.impact > 0.8);

  // Fast fall just below front edge lip auto-vaults up instead of plunging underneath
  const vaultState = createActionParkourState(course);
  vaultState.x = plat.x;
  vaultState.z = plat.z;
  vaultState.y = plat.y - 1.1;
  vaultState.vy = -16;
  vaultState.grounded = false;
  const vEvs = stepActionParkour(vaultState, course, createEmptyActionInput(), 0.016);
  assert.ok(vEvs.some((e) => e.type === 'vault'));
  assert.equal(vaultState.grounded, true);
  assert.equal(vaultState.y, plat.y);
});

test('jumping from centerline near wall-run attaches reliably and glides nearly flat, and sprinting emits alternating footsteps', () => {
  const course = generateParkourCourse(1);
  const wall = course.walls[0];
  assert.ok(wall);

  const state = createActionParkourState(course);
  state.x = 0; // centerline — player never has to guess wall offset blindly!
  state.y = wall.yBottom + 4.0;
  state.z = wall.zStart - 1.5;
  state.grounded = false;
  state.vy = 2.0;

  const wrEvs = stepActionParkour(state, course, { ...createEmptyActionInput(), autoSprint: true }, 0.03);
  assert.ok(wrEvs.some((e) => e.type === 'wall_attach'));
  assert.equal(state.wallRunSide, wall.side);
  assert.ok(state.vy >= -0.35, 'wall-run glides nearly flat so player reaches exit island');

  // Sprinting along start deck emits alternating L/R footstep events
  const runState = createActionParkourState(course);
  const seenSides: boolean[] = [];
  for (let i = 0; i < 40; i++) {
    const evs = stepActionParkour(runState, course, { ...createEmptyActionInput(), autoSprint: true }, 0.03);
    for (const ev of evs) {
      if (ev.type === 'footstep') seenSides.push(ev.isRight);
    }
  }
  assert.ok(seenSides.length >= 2, `expected footsteps while running, got ${seenSides.length}`);
  assert.ok(seenSides.includes(true) && seenSides.includes(false), 'footsteps alternate left & right');
});


