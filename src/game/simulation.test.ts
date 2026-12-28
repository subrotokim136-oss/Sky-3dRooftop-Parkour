import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createGoldenRelicProp,
  createPovHandsRig,
  createPursuerRig,
} from './chaseVisuals';
import { createExplorerCharacter } from './explorerMesh';
import {
  PODIUM_STEP_SPEC,
  computeChampionshipPodiumLayout,
  createChampionshipPodiumVisuals,
} from './podiumCelebration';
import {
  computeChampionshipOverallStandings,
  createEmptyChampionshipTournament,
  getChampionshipPointsForRank,
  overallStandingsToPodiumStandings,
  recordChampionshipRoundResult,
} from './championshipScoring';
import {
  classifySwipeAction,
  createPointerSwipeTracker,
  getSwipeThresholdForPointer,
} from './swipeInput';
import {
  CHAMPIONSHIP_UNLOCK_COST,
  WORLD_TOUR_UNLOCK_COST,
  isPreviewUnlockHost,
  tryUnlockModeWithCoins,
} from './previewAccess';
import { SOLO_CHASE_WORLDS, getSoloChaseWorld } from './soloChaseWorlds';
import {
  BRIDGE_WIDTH,
  CORNER_SIZE,
  LANE_WIDTH,
  TRACK_WIDTH,
  buildWorld1Track,
  buildWorldTourTrack,
  buildWorldTrack,
  computeStartGridOffsets,
  getStageObstacleStyles,
  sampleSegment,
  spawnInitialTrainsForTrack,
} from './trackData';
import type { ProceduralTextureSet } from './textures';
import { buildThemedWorld } from './worldBuilder';
import {
  BASE_RUN_SPEED,
  COUNTDOWN_STEP_DURATION,
  ENDLESS_LOCATION_INTERVAL_SEC,
  FREEZE_DURATION,
  JETPACK_DURATION,
  MAGNET_DURATION,
  NITRO_DURATION,
  RESPAWN_INVINCIBILITY_DURATION,
  STUN_DURATION,
  TRAIN_ROOF_Y,
  activateRunnerItem,
  createEmptyInput,
  createInitialRaceState,
  stepRaceSimulation,
} from './simulation';
import {
  CAREER_STAGES_PER_WORLD,
  CAREER_TOTAL_STAGES,
  CAREER_WORLDS_100,
  countTotalUnlockedCareerStages,
  getCareerWorldConfig,
  getCareerWorldUnlockCost,
  getWorldHighestUnlockedStage,
  isCareerWorldUnlocked,
  tryUnlockCareerWorldWithCoins,
} from './careerData';
import { SKINS_DATA } from './skinsData';
import {
  WORLD_TOUR_50,
  computeWorldTourReward,
  computeWorldTourStars,
} from './worldTourData';
import { WORLDS_DATA } from './worldsData';
import {
  ADVENTURE_BIOMES,
  computeBreathingIntervalSec,
  computeExertionLevel,
  getAdventureBiomeForWorld,
  shouldTriggerReelSlowMo,
} from './adventureBiomes';
import {
  STARTUP_MILESTONES,
  runStartupLoadPipeline,
  type StartupLoadSnapshot,
  type StartupLoadStep,
} from './startupLoader';

test('Track, bridge, and corner widths are expanded by 60% for extra-wide 5-lane 4-player marathon racing', () => {
  assert.ok(TRACK_WIDTH >= 15.0, `TRACK_WIDTH should be >= 15.0 (got ${TRACK_WIDTH})`);
  assert.ok(BRIDGE_WIDTH >= 13.0, `BRIDGE_WIDTH should be >= 13.0 (got ${BRIDGE_WIDTH})`);
  assert.ok(CORNER_SIZE >= 18.5, `CORNER_SIZE should be >= 18.5 (got ${CORNER_SIZE})`);
  assert.ok(LANE_WIDTH >= 2.8, `LANE_WIDTH should be >= 2.8 (got ${LANE_WIDTH})`);

  const track = buildWorld1Track();
  assert.ok(track.totalLength >= 1400, `marathon track should be >= 1400m (got ${track.totalLength})`);
  const types = new Set(track.segments.map((s) => s.type));
  assert.ok(types.has('straight'));
  assert.ok(types.has('corner_left'));
  assert.ok(types.has('corner_right'));
  assert.ok(types.has('s_bend'));
  assert.ok(types.has('bridge'));
  assert.ok(types.has('finish'));
  assert.ok(track.mysteryBoxes.length >= 25, 'has abundant 5-lane mystery item box clusters');
});

test('Opening seconds survive cleanly with 4 human athletes racing side-by-side and collecting items/coins', () => {
  const track = buildWorld1Track();
  const race = createInitialRaceState(track, 'playing');
  assert.equal(race.runners.length, 4, '4 human athletes in race (You + Maya + Zoe + Blaze)');
  assert.deepEqual(
    race.runners.map((r) => r.name),
    ['You', 'Maya', 'Zoe', 'Blaze'],
  );

  for (let i = 0; i < 50; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.02);
  }
  assert.equal(race.player.respawnCount, 0, 'player survives opening runway cleanly');
  assert.ok(race.player.coinCount >= 3, `collected opening coins (got ${race.player.coinCount})`);
  assert.ok(race.player.heldItem !== null, 'picked up mystery item box on opening straight');
  assert.ok(race.runners.every((r) => r.globalS > 14), 'all 4 runners are actively racing');
  assert.ok(race.player.rank >= 1 && race.player.rank <= 4, 'valid live rank 1..4');
});

test('Crisp jump and double jump heights stay realistic and land swiftly', () => {
  const track = buildWorld1Track();
  const race = createInitialRaceState(track, 'playing');

  let maxSingleY = 0;
  let airtime = 0;
  stepRaceSimulation(race, track, { ...createEmptyInput(), jumpJustPressed: true }, 0.016);
  assert.equal(race.player.grounded, false);

  for (let i = 0; i < 120; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.016);
    if (race.player.y > maxSingleY) maxSingleY = race.player.y;
    airtime += 0.016;
    if (race.player.grounded) break;
  }

  assert.ok(maxSingleY >= 1.25 && maxSingleY <= 1.85);
  assert.ok(airtime <= 0.65);

  let maxDoubleY = 0;
  stepRaceSimulation(race, track, { ...createEmptyInput(), jumpJustPressed: true }, 0.016);
  for (let i = 0; i < 15; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.016);
  }
  const dblEvents = stepRaceSimulation(
    race,
    track,
    { ...createEmptyInput(), doubleJumpJustPressed: true },
    0.016,
  );
  assert.ok(dblEvents.some((e) => e.type === 'double_jump' && e.runnerId === 'player'));

  for (let i = 0; i < 120; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.016);
    if (race.player.y > maxDoubleY) maxDoubleY = race.player.y;
    if (race.player.grounded) break;
  }

  assert.ok(maxDoubleY > maxSingleY + 0.6 && maxDoubleY <= 3.1);
});

test('Left and Right buttons switch across all 5 lanes (-2..+2) on straights and execute sharp 90-degree turns in corners', () => {
  const track = buildWorld1Track();
  const race = createInitialRaceState(track, 'playing');

  stepRaceSimulation(race, track, { ...createEmptyInput(), leftJustPressed: true }, 0.016);
  assert.equal(race.player.targetLane, -1);
  stepRaceSimulation(race, track, { ...createEmptyInput(), leftJustPressed: true }, 0.016);
  assert.equal(race.player.targetLane, -2);
  stepRaceSimulation(race, track, { ...createEmptyInput(), rightJustPressed: true }, 0.016);
  assert.equal(race.player.targetLane, -1);
  stepRaceSimulation(race, track, { ...createEmptyInput(), rightJustPressed: true }, 0.016);
  assert.equal(race.player.targetLane, 0);
  stepRaceSimulation(race, track, { ...createEmptyInput(), rightJustPressed: true }, 0.016);
  assert.equal(race.player.targetLane, 1);
  stepRaceSimulation(race, track, { ...createEmptyInput(), rightJustPressed: true }, 0.016);
  assert.equal(race.player.targetLane, 2);

  const cornerSeg = track.segments.find((s) => s.type === 'corner_right')!;
  race.player.segmentIndex = cornerSeg.index;
  race.player.localS = 4.5;
  race.player.targetLane = 0;
  race.player.lateralOffset = 0;

  const events = stepRaceSimulation(
    race,
    track,
    { ...createEmptyInput(), rightJustPressed: true },
    0.016,
  );
  assert.ok(events.some((e) => e.type === 'turn_90' && e.dir === 'right' && e.runnerId === 'player'));
  assert.equal(race.player.segmentIndex, cornerSeg.index + 1);
  assert.ok(Math.abs(race.player.yaw - -Math.PI / 2) < 0.01);
});

test('Sliding clears low striped pipes while standing triggers blink respawn (unless shielded)', () => {
  const track = buildWorld1Track();
  const pipe = track.obstacles.find((o) => o.kind === 'pipe')!;

  const raceHit = createInitialRaceState(track, 'playing');
  raceHit.player.segmentIndex = pipe.segmentIndex;
  raceHit.player.localS = pipe.localS - 0.1;
  const hitEvents = stepRaceSimulation(raceHit, track, createEmptyInput(), 0.02);
  assert.ok(hitEvents.some((e) => e.type === 'respawn' && e.runnerId === 'player'));
  assert.equal(raceHit.player.respawnTimer, RESPAWN_INVINCIBILITY_DURATION);

  const raceShield = createInitialRaceState(track, 'playing');
  raceShield.player.segmentIndex = pipe.segmentIndex;
  raceShield.player.localS = pipe.localS - 0.1;
  raceShield.player.shieldActive = true;
  const shieldEvents = stepRaceSimulation(raceShield, track, createEmptyInput(), 0.02);
  assert.ok(shieldEvents.some((e) => e.type === 'shield_block' && e.runnerId === 'player'));
  assert.equal(raceShield.player.shieldActive, false);
  assert.equal(raceShield.player.respawnCount, 0);

  const raceSlide = createInitialRaceState(track, 'playing');
  raceSlide.player.segmentIndex = pipe.segmentIndex;
  raceSlide.player.localS = pipe.localS - 1.5;
  stepRaceSimulation(raceSlide, track, { ...createEmptyInput(), slideJustPressed: true }, 0.02);
  for (let i = 0; i < 15; i++) {
    stepRaceSimulation(raceSlide, track, createEmptyInput(), 0.02);
  }
  assert.equal(raceSlide.player.respawnCount, 0);
});

test('Falling into rooftop gap respawns safely before gap with 1.5s invincibility', () => {
  const track = buildWorld1Track();
  const gap = track.obstacles.find((o) => o.kind === 'gap')!;
  const race = createInitialRaceState(track, 'playing');
  race.player.segmentIndex = gap.segmentIndex;
  race.player.localS = gap.localS + 1.0;

  let respawned = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepRaceSimulation(race, track, createEmptyInput(), 0.02);
    if (ev.some((e) => e.type === 'respawn' && e.reason === 'fall' && e.runnerId === 'player')) {
      respawned = true;
      break;
    }
  }
  assert.equal(respawned, true);
  assert.ok(race.player.respawnTimer > 1.4);
  assert.ok(race.player.localS < gap.localS);
});

test('All 7 arcade power-ups execute correctly for player and rivals', () => {
  const track = buildWorld1Track();

  // 1. Nitro Boost (2x speed for 3s)
  const r1 = createInitialRaceState(track, 'playing');
  r1.player.heldItem = 'nitro';
  stepRaceSimulation(r1, track, { ...createEmptyInput(), useItemJustPressed: true }, 0.02);
  assert.ok(r1.player.nitroTimer > NITRO_DURATION - 0.1);
  assert.ok(r1.player.speed >= BASE_RUN_SPEED * 1.9);

  // 2. Coin Magnet (5s pulls coins across all lanes)
  const r2 = createInitialRaceState(track, 'playing');
  r2.player.heldItem = 'magnet';
  r2.player.targetLane = -1;
  r2.player.lateralOffset = -LANE_WIDTH;
  stepRaceSimulation(r2, track, { ...createEmptyInput(), useItemJustPressed: true }, 0.02);
  assert.ok(r2.player.magnetTimer > MAGNET_DURATION - 0.1);
  for (let i = 0; i < 20; i++) stepRaceSimulation(r2, track, createEmptyInput(), 0.02);
  assert.ok(r2.player.coinCount >= 3, 'magnet pulls center-lane coins from left lane');

  // 3. Low-Altitude Jetpack (4s flies cleanly over gaps & pipes)
  const r3 = createInitialRaceState(track, 'playing');
  const gap = track.obstacles.find((o) => o.kind === 'gap')!;
  r3.player.segmentIndex = gap.segmentIndex;
  r3.player.localS = gap.localS - 1.0;
  r3.player.heldItem = 'jetpack';
  stepRaceSimulation(r3, track, { ...createEmptyInput(), useItemJustPressed: true }, 0.02);
  assert.ok(r3.player.jetpackTimer > JETPACK_DURATION - 0.1);
  for (let i = 0; i < 25; i++) stepRaceSimulation(r3, track, createEmptyInput(), 0.02);
  assert.equal(r3.player.respawnCount, 0, 'jetpack flies cleanly over rooftop gap');
  assert.ok(r3.player.y > 1.5, 'jetpack hovers above ground obstacles');

  // 4. Homing Rocket Bomb stuns rival ahead for 1.5s
  const r4 = createInitialRaceState(track, 'playing');
  const rivalAhead = r4.runners[1];
  rivalAhead.localS = 14;
  rivalAhead.globalS = 14;
  rivalAhead.lateralOffset = 0;
  r4.player.localS = 6;
  r4.player.globalS = 6;
  r4.player.heldItem = 'rocket';
  activateRunnerItem(r4.player, r4, track, []);
  assert.equal(r4.projectiles.length, 1);
  for (let i = 0; i < 40; i++) {
    stepRaceSimulation(r4, track, createEmptyInput(), 0.02);
    if (rivalAhead.stunTimer > 0) break;
  }
  assert.ok(rivalAhead.stunTimer > STUN_DURATION - 0.2, 'rocket stuns rival ahead for ~1.5s');

  // 5. Ice Freeze Ball freezes rival ahead for 1.5s
  const r5 = createInitialRaceState(track, 'playing');
  const targetFreeze = r5.runners[2];
  targetFreeze.localS = 13;
  targetFreeze.globalS = 13;
  targetFreeze.lateralOffset = 0;
  r5.player.localS = 5;
  r5.player.globalS = 5;
  r5.player.heldItem = 'freeze';
  activateRunnerItem(r5.player, r5, track, []);
  for (let i = 0; i < 40; i++) {
    stepRaceSimulation(r5, track, createEmptyInput(), 0.02);
    if (targetFreeze.frozenTimer > 0) break;
  }
  assert.ok(targetFreeze.frozenTimer > FREEZE_DURATION - 0.2, 'freeze ball encases rival for ~1.5s');

  // 6. Oil/Slime Trap drops behind and slows trailing rival
  const r6 = createInitialRaceState(track, 'playing');
  r6.player.localS = 12;
  r6.player.lateralOffset = 0;
  r6.player.heldItem = 'slime';
  activateRunnerItem(r6.player, r6, track, []);
  assert.equal(r6.slimeTraps.length, 1);
  const trailingRival = r6.runners[3];
  trailingRival.localS = 9.5;
  trailingRival.targetLane = 0;
  trailingRival.lateralOffset = 0;
  trailingRival.laneBias = 0;
  for (let i = 0; i < 20; i++) {
    stepRaceSimulation(r6, track, createEmptyInput(), 0.02);
    if (trailingRival.slimeSlowTimer > 0) break;
  }
  assert.ok(trailingRival.slimeSlowTimer > 0, 'trailing rival spins out and slows down on slime trap');
});

test('AI rivals navigate corners, obstacles, and race to the finish line alongside player', () => {
  const track = buildWorld1Track();
  const race = createInitialRaceState(track, 'playing');
  const finishSeg = track.segments[track.segments.length - 1];
  race.player.segmentIndex = finishSeg.index;
  race.player.localS = 11.5;

  const events = stepRaceSimulation(race, track, createEmptyInput(), 0.05);
  assert.equal(race.phase, 'victory');
  assert.equal(race.standings.length, 4);
  assert.equal(race.standings[0].rank, 1);
  assert.equal(race.standings[3].rank, 4);
  assert.ok(events.some((e) => e.type === 'victory'));
});

test('WORLDS_DATA defines all 50 worlds with exact names and builds playable tracks', () => {
  assert.equal(WORLDS_DATA.length, 50);
  assert.equal(WORLDS_DATA[0].name, 'Sunny City Rooftops');
  assert.equal(WORLDS_DATA[6].name, 'Cyberpunk Neon Metropolis');
  assert.equal(WORLDS_DATA[10].name, 'Candy Kingdom Dash');
  assert.equal(WORLDS_DATA[24].name, 'Giant Kitchen Countertop');
  assert.equal(WORLDS_DATA[49].name, 'Multiverse Portal Finale');

  for (const id of [1, 7, 12, 23, 37, 50]) {
    const t = buildWorldTrack(id);
    const sBend = t.segments.find((s) => s.type === 's_bend')!;
    const pStart = sampleSegment(sBend, 0, 0);
    const pEnd = sampleSegment(sBend, sBend.length, 0);
    assert.ok(Math.abs(pStart.yaw - sBend.startYaw) < 0.001);
    assert.ok(Math.abs(pEnd.yaw - sBend.exitYaw) < 0.001);
  }
});

test('Starting line grid evenly spaces 3, 4, or 5 racers side-by-side at Z = 0 with zero overlap', () => {
  const track = buildWorld1Track();

  for (const count of [3, 4, 5]) {
    const offsets = computeStartGridOffsets(count, TRACK_WIDTH);
    assert.equal(offsets.length, count);
    // Check uniform spacing between adjacent columns
    const gap = offsets[1] - offsets[0];
    assert.ok(gap >= 1.8, `grid spacing for ${count} racers should be >= 1.8m (got ${gap})`);
    for (let i = 1; i < offsets.length; i++) {
      assert.ok(Math.abs(offsets[i] - offsets[i - 1] - gap) < 0.001);
    }

    const race = createInitialRaceState(track, 'countdown', count);
    assert.equal(race.runners.length, count);
    const xs = race.runners.map((r) => r.worldX).sort((a, b) => a - b);
    for (const r of race.runners) {
      assert.equal(r.localS, 0, 'all racers line up cleanly at Z = 0');
      assert.ok(Math.abs(r.worldZ) < 0.001, 'worldZ starts at 0');
    }
    for (let i = 1; i < xs.length; i++) {
      assert.ok(xs[i] - xs[i - 1] >= 1.8, 'zero overlap on starting line');
    }
  }
});

test('3-2-1-GO countdown locks controls/movement for 2.4s then launches cleanly with anti-clumping spread', () => {
  const track = buildWorld1Track();
  const race = createInitialRaceState(track, 'countdown', 5);
  assert.equal(race.phase, 'countdown');
  assert.equal(race.countdownStep, 3);

  const emittedTicks: Array<3 | 2 | 1 | 'GO'> = [];

  // Spam player controls during countdown — must remain locked at Z = 0
  for (let i = 0; i < 47; i++) {
    const evs = stepRaceSimulation(
      race,
      track,
      {
        ...createEmptyInput(),
        leftJustPressed: true,
        jumpJustPressed: true,
        slideJustPressed: true,
      },
      0.05,
    );
    for (const ev of evs) {
      if (ev.type === 'countdown_tick') emittedTicks.push(ev.value);
      if (ev.type === 'race_start') emittedTicks.push('GO');
    }
  }

  // 47 * 0.05 = 2.35s < 2.40s (3 * 0.8s): still locked at starting line on "1"
  assert.equal(race.phase, 'countdown');
  assert.equal(race.countdownStep, 1);
  assert.deepEqual(emittedTicks, [3, 2, 1]);
  assert.ok(race.runners.every((r) => r.localS === 0 && r.y === 0), 'all runners locked during countdown');
  assert.equal(race.player.targetLane, 0, 'player lane input locked during countdown');

  // Step past 2.40s -> GO!
  const goEvents = stepRaceSimulation(race, track, createEmptyInput(), 0.05);
  assert.ok(goEvents.some((e) => e.type === 'race_start'));
  assert.equal(race.phase, 'playing');
  assert.equal(race.countdownStep, 'GO');
  assert.ok(COUNTDOWN_STEP_DURATION === 0.8);

  // Run 0.6s post-launch: full 5-column launch spread right off the starting line
  for (let i = 0; i < 30; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.02);
  }
  assert.equal(race.countdownStep, null, 'GO banner clears cleanly after burst');
  const launchXs = race.runners.map((r) => r.lateralOffset);
  const launchSpread = Math.max(...launchXs) - Math.min(...launchXs);
  assert.ok(launchSpread >= 7.0, `full 5-column spread off starting line (spread=${launchSpread.toFixed(2)}m)`);

  // Continue to 1.2s and 2.5s post-launch and confirm rivals remain cleanly spread
  for (let i = 0; i < 30; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.02);
  }
  assert.ok(race.runners.every((r) => r.globalS > 18), 'all 5 runners launched simultaneously');
  const midXs = race.runners.map((r) => r.lateralOffset);
  const midSpread = Math.max(...midXs) - Math.min(...midXs);
  assert.ok(midSpread >= 5.0, `runners stay wide apart through opening obstacles (spread=${midSpread.toFixed(2)}m)`);

  for (let i = 0; i < 65; i++) {
    stepRaceSimulation(race, track, createEmptyInput(), 0.02);
  }
  const lateXs = race.runners.map((r) => r.lateralOffset);
  const lateSpread = Math.max(...lateXs) - Math.min(...lateXs);
  assert.ok(lateSpread >= 4.5, `runners recover wide spread after early obstacles (spread=${lateSpread.toFixed(2)}m)`);
});

test('WORLD_TOUR_50 defines all 50 iconic cities in exact order and builds 4-player 5-lane marathon train tracks', () => {
  assert.equal(WORLD_TOUR_50.length, 50);
  assert.equal(WORLD_TOUR_50[0].name, 'Tokyo');
  assert.equal(WORLD_TOUR_50[1].name, 'Mumbai');
  assert.equal(WORLD_TOUR_50[2].name, 'New York');
  assert.equal(WORLD_TOUR_50[3].name, 'Paris');
  assert.equal(WORLD_TOUR_50[13].name, 'Kyoto');
  assert.equal(WORLD_TOUR_50[20].name, 'Singapore');
  assert.equal(WORLD_TOUR_50[38].name, 'Kolkata');
  assert.equal(WORLD_TOUR_50[48].name, 'Lisbon');
  assert.equal(WORLD_TOUR_50[49].name, 'World Tour Grand Finale');

  for (const cityId of [1, 2, 14, 26, 39, 50]) {
    const track = buildWorldTourTrack(cityId);
    assert.equal(track.isWorldTour, true);
    assert.ok(track.totalLength >= 1400, `World Tour city ${cityId} marathon length >= 1400m (got ${track.totalLength})`);
    assert.ok(track.coins.length >= 100);
    // Verify strictly monotonic -Z progress (zero self-intersection across all segments)
    for (const seg of track.segments) {
      const p0 = sampleSegment(seg, 0, 0);
      const p1 = sampleSegment(seg, seg.length, 0);
      assert.ok(
        p1.z <= p0.z + 0.01,
        `World Tour city ${cityId} seg ${seg.index} never loops backward (z0=${p0.z}, z1=${p1.z})`,
      );
    }
    const race = createInitialRaceState(track, 'playing', 4, {
      mode: 'world_tour',
      cityId,
    });
    assert.equal(race.runners.length, 4, 'World Tour runs with 4 AAA human parkour athletes');
    assert.ok(race.trains.length >= 6, 'World Tour spawns moving city trains along marathon course');
  }
});

test('Moving city trains glide down rail lanes, allow roof-running, and trigger blink respawn or shield block on head-on hit', () => {
  const track = buildWorldTourTrack(1);
  const race = createInitialRaceState(track, 'playing', 1, {
    mode: 'world_tour',
    cityId: 1,
  });

  const train = race.trains[0];
  const initialTrainS = train.localS;
  stepRaceSimulation(race, track, createEmptyInput(), 0.05);
  assert.ok(train.localS < initialTrainS, 'oncoming train moves along the rail corridor');

  // Test roof-running safely above train
  race.player.segmentIndex = train.segmentIndex;
  race.player.localS = train.localS;
  race.player.targetLane = train.lane;
  race.player.lateralOffset = train.lane * LANE_WIDTH;
  race.player.y = TRAIN_ROOF_Y;
  race.player.vy = 0;
  race.player.grounded = true;
  stepRaceSimulation(race, track, createEmptyInput(), 0.02);
  assert.equal(race.player.respawnCount, 0, 'player runs safely on top of moving train roof');

  // Test head-on collision triggers blink respawn
  race.player.y = 0;
  race.player.localS = train.localS;
  const hitEvents = stepRaceSimulation(race, track, createEmptyInput(), 0.02);
  assert.ok(
    hitEvents.some((e) => e.type === 'respawn' && e.reason === 'train'),
    'hitting oncoming train head-on triggers blink respawn',
  );
  assert.equal(race.player.respawnTimer, RESPAWN_INVINCIBILITY_DURATION);
});

test('World Tour star rating, coin rewards, Endless Mode lap looping, 100 Worlds Career, and Skin Shop data work cleanly', () => {
  assert.equal(computeWorldTourStars(5, 100, 48, 3), 1);
  assert.equal(computeWorldTourStars(42, 100, 36, 2), 2);
  assert.equal(computeWorldTourStars(75, 100, 27, 0), 3);
  assert.ok(computeWorldTourReward(3, 1) > computeWorldTourReward(2, 1));
  assert.ok(computeWorldTourReward(2, 1) > computeWorldTourReward(1, 1));

  // World Tour finish awards stars and bonus coins
  const wtTrack = buildWorldTourTrack(1);
  const wtRace = createInitialRaceState(wtTrack, 'playing', 1, {
    mode: 'world_tour',
    cityId: 1,
  });
  wtRace.player.coinCount = Math.ceil(wtTrack.coins.length * 0.75);
  const finSeg = wtTrack.segments[wtTrack.segments.length - 1];
  wtRace.player.segmentIndex = finSeg.index;
  wtRace.player.localS = 11.6;
  const wtEv = stepRaceSimulation(wtRace, wtTrack, createEmptyInput(), 0.05);
  assert.equal(wtRace.phase, 'victory');
  assert.equal(wtRace.starsEarned, 3);
  assert.ok(wtEv.some((e) => e.type === 'victory' && e.starsEarned === 3 && e.rewardCoins >= 120));

  // Endless Mode has no finish line, wraps geometry silently, and switches locations strictly on timer
  const endTrack = buildWorldTourTrack(2, { endless: true });
  assert.equal(endTrack.segments.some((s) => s.type === 'finish'), false, 'Endless track has zero finish segments');
  assert.equal(endTrack.mysteryBoxes.length, 0, 'Endless track has zero mystery boxes');
  const endRace = createInitialRaceState(endTrack, 'playing', 1, {
    mode: 'endless',
    cityId: 2,
  });
  const endLastSeg = endTrack.segments[endTrack.segments.length - 1];
  endRace.player.segmentIndex = endLastSeg.index;
  endRace.player.localS = 7.9;
  const wrapEvents = stepRaceSimulation(endRace, endTrack, createEmptyInput(), 0.05);
  assert.equal(endRace.phase, 'playing', 'Endless Mode stays in playing phase');
  assert.equal(endRace.endlessLap, 1, 'Geometry wrap alone does not switch location before timer');
  assert.equal(endRace.player.segmentIndex, 0, 'Endless Mode wraps silently back to segment 0');
  assert.equal(wrapEvents.some((e) => e.type === 'endless_lap'), false);

  endRace.elapsedTime = ENDLESS_LOCATION_INTERVAL_SEC - 0.01;
  const timerEvents = stepRaceSimulation(endRace, endTrack, createEmptyInput(), 0.05);
  assert.equal(endRace.endlessLap, 2, 'Location increments when elapsedTime crosses interval');
  assert.ok(timerEvents.some((e) => e.type === 'endless_lap' && e.lap === 2));

  // 100 Worlds x 10 Stages = 1,000 Stages Career + Skin Shop
  assert.equal(CAREER_WORLDS_100.length, 100);
  assert.equal(CAREER_STAGES_PER_WORLD, 10);
  assert.equal(CAREER_TOTAL_STAGES, 1000);
  assert.ok(getCareerWorldConfig(100, 10).speedScale > getCareerWorldConfig(1, 1).speedScale);
  assert.ok(SKINS_DATA.length >= 8);
  assert.equal(SKINS_DATA[0].price, 0);
});

test('Parkour Challenge worlds & Skins are free (0 coins) while World Tour and Race Championship unlock for 5,000 coins', () => {
  // All 100 Parkour Challenge worlds cost 0 coins
  for (const w of [1, 2, 3, 10, 50, 100]) {
    assert.equal(getCareerWorldUnlockCost(w), 0, `Parkour World ${w} must be free (0 coins)`);
  }

  // All skins in Skin Shop are free (0 coins)
  assert.ok(SKINS_DATA.length >= 8);
  for (const skin of SKINS_DATA) {
    assert.equal(skin.price, 0, `Skin ${skin.id} must be free (0 coins)`);
  }

  // Free Parkour world unlock deducts 0 coins and immediately unlocks Stage 1
  assert.equal(isCareerWorldUnlocked(1, 1, {}), true);
  assert.equal(isCareerWorldUnlocked(2, 1, {}), false);
  const freeWorldRes = tryUnlockCareerWorldWithCoins(0, 2, 1, {});
  assert.equal(freeWorldRes.ok, true);
  if (freeWorldRes.ok) {
    assert.equal(freeWorldRes.cost, 0);
    assert.equal(freeWorldRes.newWalletCoins, 0);
    assert.equal(isCareerWorldUnlocked(2, 1, freeWorldRes.nextWorldStagesMap), true);
    assert.equal(getWorldHighestUnlockedStage(2, 1, freeWorldRes.nextWorldStagesMap), 1);
    assert.equal(countTotalUnlockedCareerStages(1, freeWorldRes.nextWorldStagesMap), 2);
  }

  // Normal linear progression: clearing Stage 10 of W1 unlocks W2 Stage 1 for free (linear index = 11)
  assert.equal(isCareerWorldUnlocked(2, 11, {}), true);
  assert.equal(getWorldHighestUnlockedStage(1, 11, {}), 10);
  assert.equal(getWorldHighestUnlockedStage(2, 11, {}), 1);

  // World Tour & Race Championship both require 5,000 coins
  assert.equal(WORLD_TOUR_UNLOCK_COST, 5000);
  assert.equal(CHAMPIONSHIP_UNLOCK_COST, 5000);

  const shortRes = tryUnlockModeWithCoins(3200, false, WORLD_TOUR_UNLOCK_COST);
  assert.equal(shortRes.ok, false);
  if (!shortRes.ok) {
    assert.equal(shortRes.reason, 'insufficient_coins');
    assert.equal(shortRes.neededCoins, 1800);
  }

  const buyWtRes = tryUnlockModeWithCoins(6500, false, WORLD_TOUR_UNLOCK_COST);
  assert.equal(buyWtRes.ok, true);
  if (buyWtRes.ok) {
    assert.equal(buyWtRes.cost, 5000);
    assert.equal(buyWtRes.newWalletCoins, 1500);
  }

  const dupModeRes = tryUnlockModeWithCoins(9000, true, CHAMPIONSHIP_UNLOCK_COST);
  assert.equal(dupModeRes.ok, false);
  if (!dupModeRes.ok) {
    assert.equal(dupModeRes.reason, 'already_unlocked');
  }
});

test('Parkour Challenge generates unique obstacle layouts & visual styles for every single stage level S1-S10 across worlds', () => {
  const fingerprint = (worldId: number, stageNum: number) => {
    const track = buildWorldTrack(worldId, stageNum);
    return track.obstacles
      .map(
        (o) =>
          `${o.segmentIndex}:${o.kind}:${o.visualStyle ?? ''}:${Math.round(o.localS * 10)}:${o.lanes.join(',')}`,
      )
      .join('|');
  };

  // All 10 stages inside World 1 must have unique obstacle layouts
  const w1Fingerprints = new Set<string>();
  const w1Labels = new Set<string>();
  for (let s = 1; s <= 10; s++) {
    w1Fingerprints.add(fingerprint(1, s));
    w1Labels.add(getStageObstacleStyles(1, s).label);
  }
  assert.equal(w1Fingerprints.size, 10, 'World 1 Stages S1-S10 each have a distinct obstacle layout');
  assert.ok(w1Labels.size >= 6, 'World 1 stages rotate across multiple distinct obstacle visual styles');

  // All 10 stages inside World 2 must also be distinct from each other AND from World 1
  const w2Fingerprints = new Set<string>();
  for (let s = 1; s <= 10; s++) {
    const fp = fingerprint(2, s);
    w2Fingerprints.add(fp);
    assert.ok(!w1Fingerprints.has(fp), `World 2 Stage ${s} differs from every World 1 stage`);
  }
  assert.equal(w2Fingerprints.size, 10, 'World 2 Stages S1-S10 each have a distinct obstacle layout');

  // Verify fairness & solvability across sampled worlds and stages (1..100 x 1..10)
  for (const [w, s] of [
    [1, 1],
    [1, 2],
    [1, 5],
    [1, 10],
    [2, 3],
    [7, 4],
    [25, 8],
    [50, 10],
    [77, 6],
    [100, 10],
  ]) {
    const track = buildWorldTrack(w, s);
    assert.ok(track.obstacles.length >= 16, `W${w}-S${s} has rich obstacle count`);
    for (const obs of track.obstacles) {
      if (obs.segmentIndex === 0) {
        assert.ok(obs.localS >= 21, `W${w}-S${s} keeps opening launch clear (obs at ${obs.localS})`);
      }
      if (obs.kind === 'ac_unit') {
        assert.ok(
          obs.lanes.length <= 2,
          `W${w}-S${s} never places an impassable 3-lane solid blocker wall`,
        );
        assert.ok(obs.visualStyle, `W${w}-S${s} assigns a visual style to every blocker`);
      }
      if (obs.kind === 'pipe') {
        assert.ok(obs.visualStyle, `W${w}-S${s} assigns a visual style to every overhead slide`);
      }
    }
  }
});

test('Parkour Challenge (career_100) runs strictly solo with only Jetpack (Sky Fly) and Coin Magnet pickups', () => {
  // Stage 1 starts with a Jetpack pickup; Stage 2 starts with a Coin Magnet pickup
  const trackS1 = buildWorldTrack(1, 1, true);
  assert.equal(trackS1.isSoloParkour, true);
  assert.ok(trackS1.mysteryBoxes.length >= 4, 'solo stage spawns multiple aerial/magnet pickups');
  assert.ok(
    trackS1.mysteryBoxes.every((b) => b.fixedItem === 'jetpack' || b.fixedItem === 'magnet'),
    'solo pickups are strictly jetpack or magnet only',
  );
  assert.ok(trackS1.mysteryBoxes.some((b) => b.fixedItem === 'jetpack'), 'includes Jetpack pickups');
  assert.ok(trackS1.mysteryBoxes.some((b) => b.fixedItem === 'magnet'), 'includes Magnet pickups');

  const simS1 = createInitialRaceState(trackS1, 'playing', 5, {
    mode: 'career_100',
    careerStage: 1,
  });
  assert.equal(simS1.runners.length, 1, 'Parkour Challenge spawns strictly 1 solo runner (no AI rivals)');
  assert.equal(simS1.runners[0].isPlayer, true);

  let pickedJetpack = false;
  let maxFlyY = 0;
  for (let i = 0; i < 80; i++) {
    const events = stepRaceSimulation(simS1, trackS1, createEmptyInput(), 0.02);
    for (const ev of events) {
      if (ev.type === 'pickup_item') {
        assert.ok(
          ev.item === 'jetpack' || ev.item === 'magnet',
          `solo pickup must never be ${ev.item}`,
        );
        if (ev.item === 'jetpack') pickedJetpack = true;
      }
    }
    if (simS1.player.y > maxFlyY) maxFlyY = simS1.player.y;
  }
  assert.equal(pickedJetpack, true, 'Stage 1 opening pickup activates Jetpack flying');
  assert.ok(maxFlyY >= 1.5, `player flies high in the air with Jetpack (maxY=${maxFlyY.toFixed(2)})`);
  assert.equal(simS1.player.heldItem, null, 'auto-activated solo pickup leaves no racing heldItem');
  assert.equal(simS1.player.shieldActive, false, 'shield is never granted in solo Parkour Challenge');
  assert.equal(simS1.projectiles.length, 0);
  assert.equal(simS1.slimeTraps.length, 0);

  // Stage 2 starts with Coin Magnet pickup
  const trackS2 = buildWorldTrack(1, 2, true);
  const simS2 = createInitialRaceState(trackS2, 'playing', 5, {
    mode: 'career_100',
    careerStage: 2,
  });
  assert.equal(simS2.runners.length, 1, 'Stage 2 is also strictly 1 solo runner');
  let pickedMagnet = false;
  for (let i = 0; i < 65; i++) {
    const events = stepRaceSimulation(simS2, trackS2, createEmptyInput(), 0.02);
    if (events.some((ev) => ev.type === 'pickup_item' && ev.item === 'magnet')) {
      pickedMagnet = true;
    }
  }
  assert.equal(pickedMagnet, true, 'Stage 2 opening pickup activates Coin Magnet');
  assert.ok(simS2.player.magnetTimer > 0, 'Coin Magnet timer is active after pickup');
  assert.equal(simS2.player.shieldActive, false, 'no shield in solo Parkour Challenge');

  // Verify solo finish awards 1-3 stars (not a race podium)
  const finishSeg = trackS1.segments[trackS1.segments.length - 1];
  simS1.player.segmentIndex = finishSeg.index;
  simS1.player.localS = 11.5;
  simS1.player.globalS = finishSeg.sStart + 11.5;
  const finishEvents = stepRaceSimulation(simS1, trackS1, createEmptyInput(), 0.05);
  assert.equal(simS1.phase, 'victory');
  assert.ok(simS1.starsEarned >= 1 && simS1.starsEarned <= 3);
  assert.ok(finishEvents.some((e) => e.type === 'victory' && e.playerRank === 1));
});

test('Stickman Solo Parkour adventure biomes, dynamic panting exertion, and Reels slow-mo micro-zoom logic work accurately', () => {
  // 5 distinct semi-realistic adventure biomes cycle across Worlds 1..100
  assert.equal(ADVENTURE_BIOMES.length, 5);
  const ids = new Set(ADVENTURE_BIOMES.map((b) => b.id));
  assert.equal(ids.size, 5);
  assert.equal(getAdventureBiomeForWorld(1).id, 'mossy_ruins');
  assert.equal(getAdventureBiomeForWorld(2).id, 'stone_aqueduct');
  assert.equal(getAdventureBiomeForWorld(3).id, 'misty_canyon');
  assert.equal(getAdventureBiomeForWorld(4).id, 'obsidian_ridge');
  assert.equal(getAdventureBiomeForWorld(5).id, 'snowy_peaks');
  assert.equal(getAdventureBiomeForWorld(6).id, 'mossy_ruins');

  // Career world config inherits the grounded real-world outdoor parkour environment theme
  const w1Cfg = getCareerWorldConfig(1, 1);
  const w4Cfg = getCareerWorldConfig(4, 1);
  const w15Cfg = getCareerWorldConfig(15, 1);
  assert.equal(w1Cfg.name, 'Dam Spillway');
  assert.equal(w1Cfg.deckPattern, 'concrete');
  assert.equal(w4Cfg.name, 'River Boulder Basin');
  assert.equal(w4Cfg.deckPattern, 'stone');
  assert.equal(w15Cfg.name, 'Snowy Village Road');
  assert.equal(w15Cfg.deckPattern, 'ice');
  assert.notEqual(w1Cfg.fogColor, w4Cfg.fogColor);

  // Exertion & panting ("hafani awaj") ramps from light breathing early to rapid heavy panting past 50% progress & jumps
  const earlyExertion = computeExertionLevel(0.1, 1.0, 0);
  const lateExertion = computeExertionLevel(0.8, 1.15, 0.35);
  assert.ok(lateExertion > earlyExertion + 0.4, 'exertion increases sharply in second half + acrobatics');

  const earlyInterval = computeBreathingIntervalSec(earlyExertion);
  const lateInterval = computeBreathingIntervalSec(lateExertion);
  assert.ok(earlyInterval >= 0.78, `light breathing starts steady (${earlyInterval}s)`);
  assert.ok(lateInterval <= 0.52, `heavy panting speeds up to rapid huff-puff (${lateInterval}s)`);
  assert.ok(lateInterval < earlyInterval, 'breathing frequency accelerates with exertion');

  // Reels slow-mo micro-zoom triggers on airborne cliff gap clears and finish line burst, not routine flat running
  assert.equal(shouldTriggerReelSlowMo(false, true, 0, false, 0.3), false);
  assert.equal(shouldTriggerReelSlowMo(true, false, 1.2, false, 0.4), true);
  assert.equal(shouldTriggerReelSlowMo(true, false, 2.2, true, 0.4), false, 'jetpack flight skips gap slow-mo');
  assert.equal(shouldTriggerReelSlowMo(false, true, 0, false, 0.99), true, 'finish arch triggers dramatic micro-zoom');
});

test('AAA 3D Human Explorer rig animates sprint footsteps, baseball slide dust, double-jump flip, and respawn combat roll', () => {
  const track = buildWorldTrack(1, 1, true);
  const sim = createInitialRaceState(track, 'playing', 1, {
    mode: 'career_100',
    careerStage: 1,
  });

  const footsteps: Array<'left' | 'right'> = [];
  let slideDustCount = 0;
  const dummyTex = new THREE.Texture();
  const rig = createExplorerCharacter(dummyTex, 0xef4444, {
    onFootstep: (side) => footsteps.push(side),
    onSlideDust: () => {
      slideDustCount++;
    },
  });

  // 1. Sprint cycle triggers alternating left/right boot footsteps
  let elapsed = 0;
  for (let i = 0; i < 40; i++) {
    elapsed += 0.025;
    rig.update(sim.player, 'playing', 0.025, elapsed);
  }
  assert.ok(footsteps.length >= 3, `human sprint triggers rhythmic boot footsteps (got ${footsteps.length})`);
  assert.ok(footsteps.includes('left') && footsteps.includes('right'), 'alternates left and right boots');

  // 2. Baseball-style ground slide lowers body pivot and kicks up dust
  sim.player.slideTimer = 0.55;
  for (let i = 0; i < 10; i++) {
    elapsed += 0.025;
    rig.update(sim.player, 'playing', 0.025, elapsed);
  }
  assert.ok(rig.bodyPivot.position.y < -0.4, 'baseball slide drops center of mass low');
  assert.ok(slideDustCount >= 2, `baseball slide emits trailing dust kicks (got ${slideDustCount})`);

  // 3. Mid-air Double Jump executes front-flip rotation
  sim.player.slideTimer = 0;
  sim.player.grounded = false;
  sim.player.y = 1.6;
  sim.player.flipProgress = 0.5;
  rig.update(sim.player, 'playing', 0.02, elapsed + 0.02);
  assert.ok(Math.abs(rig.bodyPivot.rotation.x + Math.PI) < 0.05, 'double jump executes 360° front-flip');

  // 4. Respawn triggers stumble-and-recover parkour roll
  sim.player.grounded = true;
  sim.player.y = 0;
  sim.player.flipProgress = 0;
  sim.player.respawnTimer = 1.24; // 0.26s into 0.52s recovery roll
  rig.update(sim.player, 'playing', 0.02, elapsed + 0.04);
  assert.ok(Math.abs(rig.bodyPivot.rotation.x + Math.PI) < 0.12, 'respawn performs stumble-and-recover roll');

  rig.dispose();

  // 5. All-modes coverage: 4 AAA Human Athletes (You, Maya, Zoe, Blaze) + rival occlusion transparency fade + Skin Shop
  const rivalIds = ['rival_1', 'rival_2', 'rival_3'] as const;
  for (const rId of rivalIds) {
    const rivalRig = createExplorerCharacter(dummyTex, 0xef4444, undefined, { runnerId: rId });
    assert.equal(rivalRig.id, rId, `explorer rig assigns runnerId ${rId}`);
    assert.equal(typeof rivalRig.setOcclusionOpacity, 'function', `${rId} supports semi-transparent occlusion fade`);
    sim.player.respawnTimer = 0;
    sim.player.shieldActive = true;
    sim.player.frozenTimer = 0.5;
    sim.player.nitroTimer = 0.8;
    sim.player.stunTimer = 0.4;
    rivalRig.update(sim.player, 'title', 0.02, elapsed + 0.1);
    rivalRig.update(sim.player, 'countdown', 0.02, elapsed + 0.12);
    rivalRig.update(sim.player, 'playing', 0.02, elapsed + 0.14);
    rivalRig.setOcclusionOpacity?.(0.32);
    rivalRig.setOcclusionOpacity?.(1.0);
    rivalRig.dispose();
  }

  const skinRig = createExplorerCharacter(dummyTex, 0xef4444, undefined, {
    runnerId: 'player',
    style: SKINS_DATA[1].style,
    useDefaultExplorerPalette: false,
  });
  assert.equal(skinRig.id, 'player');
  skinRig.update(sim.player, 'playing', 0.02, elapsed + 0.2);
  skinRig.dispose();

  dummyTex.dispose();
});

test('Solo Parkour Snatch & Chase: 1.5s intro cutscene, instant loss (no respawn) on obstacle hit while Race modes still respawn, cliff fall capture, and finish escape', () => {
  const track = buildWorldTrack(1, 2, true); // Stage 2 opens with Coin Magnet (grounded run)
  const sim = createInitialRaceState(track, 'intro', 1, {
    mode: 'career_100',
    careerStage: 2,
  });

  assert.equal(sim.phase, 'intro');
  assert.ok(sim.chase, 'career_100 initializes ParkourChaseState');
  assert.equal(sim.chase.relicHeldBy, 'guard', 'Guard initially holds the Golden Relic before snatch');
  assert.equal(sim.runners.length, 1, 'Parkour Challenge remains strictly 1 solo runner');

  let sawSnatch = false;
  let sawShout = false;
  let sawRaceStart = false;
  for (let i = 0; i < 40; i++) {
    const events = stepRaceSimulation(sim, track, createEmptyInput(), 0.05);
    for (const ev of events) {
      if (ev.type === 'snatch_relic') sawSnatch = true;
      if (ev.type === 'guard_shout') sawShout = true;
      if (ev.type === 'race_start') sawRaceStart = true;
    }
    if (String(sim.phase) === 'playing') break;
  }

  assert.equal(sawSnatch, true, '1.5s intro emits snatch_relic event');
  assert.equal(sawShout, true, '1.5s intro emits angry guard_shout alert');
  assert.equal(sawRaceStart, true, 'intro transitions smoothly into playing chase');
  assert.equal(sim.phase, 'playing');
  assert.equal(sim.chase.relicHeldBy, 'player', 'Player holds Golden Relic after snatch');
  assert.ok(sim.chase.gapMeters >= 4.0 && sim.chase.gapMeters <= 7.0, 'Chaser starts ~5m behind');

  // Clean running keeps Chaser behind outside danger zone
  for (let i = 0; i < 20; i++) {
    stepRaceSimulation(sim, track, createEmptyInput(), 0.02);
  }
  assert.equal(sim.chase.dangerLevel, 0, 'Clean sprint keeps Chaser outside 3m danger zone');
  assert.ok(sim.chase.chaserGlobalS < sim.player.globalS, 'Chaser stays actively chasing behind player');

  // 1. Hitting ANY barrier obstacle (even on 1st hit & even when Chaser is far back) = IMMEDIATE LOSS (no respawn!)
  const firstBlocker = track.obstacles.find((o) => o.kind === 'ac_unit');
  assert.ok(firstBlocker, 'Stage 2 contains a blocker obstacle');
  sim.chase.gapMeters = 6.5;
  sim.chase.stumbleTimer = 0;
  sim.player.respawnTimer = 0;
  sim.player.jetpackTimer = 0;
  sim.player.segmentIndex = firstBlocker.segmentIndex;
  sim.player.localS = firstBlocker.localS + 0.1;
  sim.player.targetLane = firstBlocker.lanes[0];
  sim.player.lateralOffset = firstBlocker.lanes[0] * 3.1;
  sim.player.y = 0;
  sim.player.grounded = true;

  const crashEvents = stepRaceSimulation(sim, track, createEmptyInput(), 0.02);
  assert.equal(sim.phase, 'captured', 'Hitting a blocker in Solo Parkour Challenge loses immediately');
  assert.equal(sim.player.respawnCount, 0, 'No respawn happens in Solo Parkour Challenge');
  assert.equal(sim.player.respawnTimer, 0, 'No respawn invincibility timer in Solo Parkour Challenge');
  assert.equal(sim.chase.relicHeldBy, 'guard', 'Chaser reclaims the snatched item on crash');
  assert.equal(sim.chase.capturedReason, 'crash');
  assert.ok(crashEvents.some((e) => e.type === 'captured' && e.reason === 'crash'));
  assert.equal(crashEvents.some((e) => e.type === 'respawn'), false);

  // 2. Hitting an overhead pipe obstacle without sliding also loses immediately (no respawn)
  const firstPipe = track.obstacles.find((o) => o.kind === 'pipe');
  assert.ok(firstPipe, 'Stage 2 contains an overhead pipe obstacle');
  const simPipe = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 2 });
  simPipe.player.segmentIndex = firstPipe.segmentIndex;
  simPipe.player.localS = firstPipe.localS + 0.1;
  simPipe.player.slideTimer = 0;
  simPipe.player.y = 0;
  const pipeEvents = stepRaceSimulation(simPipe, track, createEmptyInput(), 0.02);
  assert.equal(simPipe.phase, 'captured', 'Hitting an overhead pipe in Solo Parkour Challenge loses immediately');
  assert.equal(simPipe.player.respawnCount, 0, 'No respawn on overhead pipe hit in Solo Parkour Challenge');
  assert.equal(simPipe.chase?.capturedReason, 'crash');
  assert.ok(pipeEvents.some((e) => e.type === 'captured' && e.reason === 'crash'));

  // 3. Race modes (World Tour & Championship) STILL respawn cleanly on obstacle hits
  for (const raceMode of ['championship', 'world_tour'] as const) {
    const raceTrack = raceMode === 'world_tour' ? buildWorldTourTrack(1) : buildWorld1Track();
    const raceSim = createInitialRaceState(raceTrack, 'playing', 4, { mode: raceMode, cityId: 1 });
    const raceBlocker = raceTrack.obstacles.find((o) => o.kind === 'ac_unit')!;
    raceSim.player.segmentIndex = raceBlocker.segmentIndex;
    raceSim.player.localS = raceBlocker.localS + 0.1;
    raceSim.player.targetLane = raceBlocker.lanes[0];
    raceSim.player.lateralOffset = raceBlocker.lanes[0] * LANE_WIDTH;
    raceSim.player.y = 0;
    const raceEv = stepRaceSimulation(raceSim, raceTrack, createEmptyInput(), 0.02);
    assert.equal(raceSim.phase, 'playing', `${raceMode} continues playing after obstacle hit`);
    assert.equal(raceSim.player.respawnCount, 1, `${raceMode} respawns player cleanly`);
    assert.equal(raceSim.player.respawnTimer, RESPAWN_INVINCIBILITY_DURATION);
    assert.ok(raceEv.some((e) => e.type === 'respawn' && e.runnerId === 'player'));
  }

  // 4. Fatal cliff fall also triggers immediate capture
  const simFall = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 2 });
  simFall.player.grounded = false;
  simFall.player.y = -2.6;
  simFall.player.vy = -12;
  const fallEvents = stepRaceSimulation(simFall, track, createEmptyInput(), 0.02);
  assert.equal(simFall.phase, 'captured', 'Falling into a cliff gap triggers captured phase');
  assert.equal(simFall.chase?.capturedReason, 'fall');
  assert.ok(fallEvents.some((e) => e.type === 'captured' && e.reason === 'fall'));

  // 5. Crossing Finish Arch triggers Escape + Victory with Player keeping Golden Relic!
  const simEsc = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 2 });
  const finishSeg = track.segments[track.segments.length - 1];
  simEsc.player.segmentIndex = finishSeg.index;
  simEsc.player.localS = 11.5;
  simEsc.player.globalS = finishSeg.sStart + 11.5;
  const escEvents = stepRaceSimulation(simEsc, track, createEmptyInput(), 0.05);
  assert.equal(simEsc.phase, 'victory');
  assert.equal(simEsc.chase?.escapedAtFinish, true);
  assert.equal(simEsc.chase?.relicHeldBy, 'player');
  assert.ok(escEvents.some((e) => e.type === 'chase_escape'));
});

test('3D Chase Visuals (Golden Relic, Security Guard Pursuer, and GoPro POV Hands) animate across all chase phases and dispose cleanly', () => {
  const track = buildWorldTrack(1, 1, true);
  const sim = createInitialRaceState(track, 'intro', 1, { mode: 'career_100', careerStage: 1 });
  assert.ok(sim.chase);

  const dummyTex = new THREE.Texture();
  const guardSteps: Array<'left' | 'right'> = [];
  const relic = createGoldenRelicProp(1.0);
  const pursuer = createPursuerRig(dummyTex, {
    onFootstep: (side) => guardSteps.push(side),
  });
  const povHands = createPovHandsRig();

  // Intro pre-snatch -> shout -> pursuit -> close danger footsteps -> captured -> victory
  relic.update(0.2);
  pursuer.update(sim.chase, 'intro', 0.02, 0.2);
  sim.chase.snatchTriggered = true;
  sim.chase.introTimer = 0.85;
  pursuer.update(sim.chase, 'intro', 0.02, 0.85);

  sim.chase.gapMeters = 2.2;
  sim.chase.dangerLevel = 0.6;
  sim.chase.chaserSpeed = 20;
  let t = 1.0;
  for (let i = 0; i < 35; i++) {
    t += 0.025;
    pursuer.update(sim.chase, 'playing', 0.025, t);
    povHands.update(sim.player, sim.chase, 'playing', 0.025, t);
  }
  assert.ok(guardSteps.length >= 2, `close Guard pursuit emits heavy footsteps (got ${guardSteps.length})`);

  pursuer.update(sim.chase, 'captured', 0.02, t + 0.1);
  pursuer.update(sim.chase, 'victory', 0.02, t + 0.2);

  relic.dispose();
  pursuer.dispose();
  povHands.dispose();
  dummyTex.dispose();
});

test('All 50 Grounded Outdoor Solo Chase Worlds have unique civilian chasers (zero police), snatched items, and casual solo player rig', () => {
  assert.equal(SOLO_CHASE_WORLDS.length, 50);
  const policeRegex = /\b(police|cop|officer|swat|sheriff|patrol|guard)\b/i;

  for (let i = 0; i < 50; i++) {
    const w = SOLO_CHASE_WORLDS[i];
    assert.equal(w.id, i + 1);
    assert.ok(w.name.length > 2);
    assert.ok(w.snatchItem.length > 2);
    assert.ok(w.chaserName.length > 2);
    assert.equal(
      policeRegex.test(w.chaserName),
      false,
      `World ${w.id} chaser "${w.chaserName}" must be an everyday civilian, not police`,
    );
  }

  const w1 = getSoloChaseWorld(1);
  assert.equal(w1.name, 'Dam Spillway');
  assert.equal(w1.snatchItem, 'Smartphone');
  assert.equal(w1.chaserName, 'Man in Bucket Hat');
  assert.equal(w1.chaserTheme.headgear, 'bucket_hat');
  assert.equal(w1.hasWater, true);
  assert.equal(w1.hasDamHorizon, true);

  const w50 = getSoloChaseWorld(50);
  assert.equal(w50.name, 'Grand Dam Finale');
  assert.equal(w50.snatchItem, 'Gold Cup');
  assert.equal(w50.chaserName, 'Rival Runner');
  assert.equal(w50.hasWater, true);
  assert.equal(w50.hasDamHorizon, true);

  // Verify casual solo player + multiple civilian chaser rigs + snatched items build and dispose cleanly
  const dummyTex = new THREE.Texture();
  const track = buildWorldTrack(1, 1, true);
  const sim = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 1 });

  const soloPlayer = createExplorerCharacter(dummyTex, 0xd93829, undefined, {
    runnerId: 'player',
    casualOutdoorSolo: true,
  });
  soloPlayer.update(sim.player, 'playing', 0.02, 0.5);
  soloPlayer.dispose();

  for (const worldId of [1, 2, 5, 15, 25, 50]) {
    const worldDef = getSoloChaseWorld(worldId);
    const chaserRig = createPursuerRig(dummyTex, undefined, worldDef.chaserTheme);
    const prop = createGoldenRelicProp(1.06, worldDef);
    const pov = createPovHandsRig(worldDef);
    assert.ok(sim.chase);
    chaserRig.update(sim.chase, 'playing', 0.02, 0.6);
    prop.update(0.6);
    pov.update(sim.player, sim.chase, 'playing', 0.02, 0.6);
    chaserRig.dispose();
    prop.dispose();
    pov.dispose();
  }
  dummyTex.dispose();
});

test('Race Mode broadcast-style overhead red arrow ("YOU" + ▼) and glowing red ground selection ring mount strictly on Player with depthTest:false', () => {
  const dummyTex = new THREE.Texture();
  const track = buildWorldTourTrack(1);
  const sim = createInitialRaceState(track, 'playing', 4, { mode: 'world_tour', cityId: 1 });

  const playerRig = createExplorerCharacter(dummyTex, 0xd93829, undefined, {
    runnerId: 'player',
    showPlayerIndicator: true,
  });
  const rivalRig = createExplorerCharacter(dummyTex, 0xd93829, undefined, {
    runnerId: 'rival_1',
    showPlayerIndicator: true, // Even if passed accidentally, AI rivals MUST NOT receive the indicator!
  });

  const arrow = playerRig.root.getObjectByName('player_overhead_indicator') as THREE.Sprite | undefined;
  const ring = playerRig.root.getObjectByName('player_ground_ring');
  assert.ok(arrow && arrow.isSprite, 'Player has overhead billboard Sprite indicator');
  assert.equal((arrow.material as THREE.SpriteMaterial).depthTest, false, 'Red arrow renders always-on-top (depthTest: false)');
  assert.ok(arrow.renderOrder >= 999, 'Red arrow uses top renderOrder');
  assert.ok(ring, 'Player has glowing red ground selection ring');

  // Verify zero arrows or rings on AI rivals
  assert.equal(rivalRig.root.getObjectByName('player_overhead_indicator'), undefined);
  assert.equal(rivalRig.root.getObjectByName('player_ground_ring'), undefined);

  // Verify title hides indicator while countdown & playing show + bob vertically above head
  playerRig.update(sim.player, 'title', 0.02, 0.2);
  assert.equal(arrow.visible, false);
  assert.equal(ring.visible, false);

  playerRig.update(sim.player, 'playing', 0.02, 0.0);
  const y0 = arrow.position.y;
  playerRig.update(sim.player, 'playing', 0.02, 0.3);
  const y1 = arrow.position.y;
  assert.equal(arrow.visible, true);
  assert.equal(ring.visible, true);
  assert.ok(y0 > 2.2 && y1 > 2.2, 'Red arrow floats ~0.6 units directly above player head');
  assert.notEqual(y0, y1, 'Red arrow bobs gently over time');

  playerRig.dispose();
  rivalRig.dispose();
  dummyTex.dispose();
});

test('Startup loading pipeline tracks real progressive milestones 0 -> 10 -> 25 -> 50 -> 75 -> 90 -> 100, handles slow-load please-wait, cancellation, and error retry', async () => {
  const observed: StartupLoadSnapshot[] = [];
  const executionOrder: string[] = [];

  const buildSteps = (failOnIndex = -1): StartupLoadStep[] => [
    { id: 'renderer', label: 'Graphics', targetPercent: 10, run: () => { executionOrder.push('renderer'); } },
    { id: 'worlds', label: 'Worlds', targetPercent: 25, run: () => { executionOrder.push('worlds'); } },
    {
      id: 'textures',
      label: 'Textures',
      targetPercent: 50,
      run: async () => {
        executionOrder.push('textures');
        await new Promise((r) => setTimeout(r, 15));
        if (failOnIndex === 2) throw new Error('Texture load timeout');
      },
    },
    { id: 'geometry', label: 'Geometry', targetPercent: 75, run: () => { executionOrder.push('geometry'); } },
    { id: 'models', label: 'Models', targetPercent: 90, run: () => { executionOrder.push('models'); } },
    { id: 'ready', label: 'Ready', targetPercent: 100, run: () => { executionOrder.push('ready'); } },
  ];

  // 1. Happy path: reaches every real milestone in strict order and finishes at 100% ready (never stuck at 99%)
  const ok = await runStartupLoadPipeline(
    buildSteps(),
    (snap) => observed.push(snap),
    { cancelled: false },
    { pleaseWaitDelayMs: 5000, yieldFrame: async () => {} },
  );
  assert.equal(ok, true);
  assert.deepEqual(executionOrder, ['renderer', 'worlds', 'textures', 'geometry', 'models', 'ready']);
  const uniquePercents = Array.from(new Set(observed.map((s) => s.percent)));
  assert.deepEqual(uniquePercents, [...STARTUP_MILESTONES]);
  const lastSnap = observed[observed.length - 1];
  assert.equal(lastSnap.percent, 100);
  assert.equal(lastSnap.status, 'ready');
  assert.equal(lastSnap.errorMessage, null);

  // 2. Slow-load pleaseWait flag activates when loading takes longer than threshold
  const slowSnaps: StartupLoadSnapshot[] = [];
  const slowOk = await runStartupLoadPipeline(
    [
      {
        id: 'slow',
        label: 'Compiling shaders',
        targetPercent: 100,
        run: async () => {
          await new Promise((r) => setTimeout(r, 45));
        },
      },
    ],
    (snap) => slowSnaps.push(snap),
    { cancelled: false },
    { pleaseWaitDelayMs: 12, yieldFrame: async () => {} },
  );
  assert.equal(slowOk, true);
  assert.ok(slowSnaps.some((s) => s.pleaseWait === true), 'emits pleaseWait=true on slow load');
  assert.equal(slowSnaps[slowSnaps.length - 1].percent, 100);
  assert.equal(slowSnaps[slowSnaps.length - 1].status, 'ready');

  // 3. Error + Retry recovery
  const errSnaps: StartupLoadSnapshot[] = [];
  const failedOk = await runStartupLoadPipeline(
    buildSteps(2),
    (snap) => errSnaps.push(snap),
    { cancelled: false },
    { pleaseWaitDelayMs: 5000, yieldFrame: async () => {} },
  );
  assert.equal(failedOk, false);
  const errFinal = errSnaps[errSnaps.length - 1];
  assert.equal(errFinal.status, 'error');
  assert.match(errFinal.errorMessage ?? '', /Texture load timeout/);

  // Retry succeeds cleanly to 100%
  const retrySnaps: StartupLoadSnapshot[] = [];
  const retryOk = await runStartupLoadPipeline(
    buildSteps(-1),
    (snap) => retrySnaps.push(snap),
    { cancelled: false },
    { pleaseWaitDelayMs: 5000, yieldFrame: async () => {} },
  );
  assert.equal(retryOk, true);
  assert.equal(retrySnaps[retrySnaps.length - 1].percent, 100);
  assert.equal(retrySnaps[retrySnaps.length - 1].status, 'ready');

  // 4. Cancellation prevents duplicate loading updates
  const cancelSignal = { cancelled: false };
  const cancelSnaps: StartupLoadSnapshot[] = [];
  const cancelOk = await runStartupLoadPipeline(
    [
      {
        id: 'step1',
        label: 'Step 1',
        targetPercent: 50,
        run: () => {
          cancelSignal.cancelled = true;
        },
      },
      {
        id: 'step2',
        label: 'Step 2',
        targetPercent: 100,
        run: () => {
          assert.fail('Step 2 must not execute after cancellation');
        },
      },
    ],
    (snap) => cancelSnaps.push(snap),
    cancelSignal,
    { pleaseWaitDelayMs: 5000, yieldFrame: async () => {} },
  );
  assert.equal(cancelOk, false);
  assert.ok(cancelSnaps.every((s) => s.percent < 100), 'cancelled loader never reaches ready');
});

test('Exhaustive stage safety audit: all 1,000 Solo stages, 50 Championship worlds, and 50 World Tour cities have zero obstacle/train/corner glitches', () => {
  const auditTrack = (label: string, t: ReturnType<typeof buildWorldTrack>, isTour = false) => {
    for (const obs of t.obstacles) {
      const seg = t.segments[obs.segmentIndex];
      assert.ok(seg, `${label}: missing segment ${obs.segmentIndex}`);
      assert.ok(
        obs.localS >= 0 && obs.localS + obs.length <= seg.length + 0.01,
        `${label}: OOB obstacle ${obs.id} (${obs.localS}..${obs.localS + obs.length} vs ${seg.length})`,
      );
      assert.ok(
        seg.type !== 'corner_left' && seg.type !== 'corner_right',
        `${label}: obstacle ${obs.id} inside corner`,
      );
      if (t.isSoloParkour) {
        assert.ok(
          obs.lanes.every((l) => l >= -1 && l <= 1),
          `${label}: Solo obstacle ${obs.id} lane OOB (${obs.lanes.join(',')})`,
        );
        if (obs.kind === 'ac_unit') {
          assert.ok(obs.lanes.length <= 2, `${label}: Solo 3-lane solid wall ${obs.id}`);
        }
      } else if (obs.kind === 'ac_unit') {
        assert.ok(obs.lanes.length <= 4, `${label}: Race 5-lane solid wall ${obs.id}`);
      }

      const prevSeg = t.segments[obs.segmentIndex - 1];
      const nextSeg = t.segments[obs.segmentIndex + 1];
      const prevCorner = prevSeg && (prevSeg.type === 'corner_left' || prevSeg.type === 'corner_right');
      const nextCorner = nextSeg && (nextSeg.type === 'corner_left' || nextSeg.type === 'corner_right');
      if (prevCorner) {
        assert.ok(obs.localS >= 7.5, `${label}: ${obs.id} too close after corner (${obs.localS})`);
      }
      if (nextCorner) {
        assert.ok(
          obs.localS + obs.length <= seg.length - 7.5,
          `${label}: ${obs.id} too close before corner (${obs.localS + obs.length}/${seg.length})`,
        );
      }
      if (seg.type === 'finish') {
        assert.ok(obs.localS <= 2.0, `${label}: obstacle ${obs.id} past finish arch`);
      }
    }

    for (let i = 0; i < t.obstacles.length; i++) {
      const a = t.obstacles[i];
      for (let j = i + 1; j < t.obstacles.length; j++) {
        const b = t.obstacles[j];
        if (a.segmentIndex !== b.segmentIndex) continue;
        const a0 = a.localS;
        const a1 = a.localS + a.length;
        const b0 = b.localS;
        const b1 = b.localS + b.length;
        const overlap = Math.min(a1, b1) - Math.max(a0, b0);
        if (overlap > -0.2) {
          assert.ok(
            a.kind !== 'gap' && b.kind !== 'gap',
            `${label}: gap overlap ${a.id} & ${b.id}`,
          );
          assert.ok(
            a.kind !== 'pipe' && b.kind !== 'pipe',
            `${label}: pipe overlap ${a.id} & ${b.id}`,
          );
          assert.equal(
            a.lanes.some((l) => b.lanes.includes(l)),
            false,
            `${label}: same-lane obstacle overlap ${a.id} & ${b.id}`,
          );
        }
        const first = a0 < b0 ? a : b;
        const second = a0 < b0 ? b : a;
        const dist = second.localS - (first.localS + first.length);
        if (first.kind === 'gap' && (second.kind === 'pipe' || second.kind === 'ac_unit')) {
          assert.ok(dist >= 5.0, `${label}: tight gap->${second.kind} (${dist.toFixed(2)}m)`);
        }
        if (first.kind === 'ramp' && second.kind === 'pipe') {
          assert.ok(dist >= 8.5, `${label}: tight ramp->pipe (${dist.toFixed(2)}m)`);
        }
      }
    }

    for (const b of t.mysteryBoxes) {
      const seg = t.segments[b.segmentIndex];
      assert.ok(seg && b.localS >= 0 && b.localS <= seg.length, `${label}: box OOB`);
      if (t.isSoloParkour) {
        assert.ok(b.lane >= -1 && b.lane <= 1, `${label}: Solo box lane OOB ${b.lane}`);
      }
      for (const o of t.obstacles) {
        if (o.segmentIndex !== b.segmentIndex) continue;
        if (b.localS >= o.localS - 1.2 && b.localS <= o.localS + o.length + 1.2) {
          assert.equal(
            o.kind === 'gap' || o.kind === 'pipe' || o.lanes.includes(b.lane),
            false,
            `${label}: box overlaps ${o.kind} ${o.id}`,
          );
        }
      }
    }

    for (const c of t.coins) {
      if (c.height > 1.2) continue;
      for (const o of t.obstacles) {
        if (o.segmentIndex === c.segmentIndex && o.kind === 'ac_unit' && o.lanes.includes(c.lane)) {
          assert.equal(
            c.localS >= o.localS - 0.8 && c.localS <= o.localS + o.length + 0.8,
            false,
            `${label}: low coin inside ac_unit ${o.id} at ${c.localS}`,
          );
        }
      }
    }

    if (isTour) {
      const trains = spawnInitialTrainsForTrack(t, 'world_tour');
      assert.ok(trains.length >= 6, `${label}: spawns >= 6 active trains`);
      for (const tr of trains) {
        for (const o of t.obstacles) {
          if (o.segmentIndex !== tr.segmentIndex) continue;
          const overlap = Math.min(tr.maxS + 6.0, o.localS + o.length) - Math.max(tr.minS - 6.0, o.localS);
          if (overlap > -0.5) {
            assert.equal(
              o.kind === 'gap' || o.kind === 'pipe' || o.lanes.includes(tr.lane),
              false,
              `${label}: train patrol overlaps ${o.kind} ${o.id}`,
            );
          }
        }
      }
    }
  };

  for (let w = 1; w <= 100; w++) {
    for (let s = 1; s <= 10; s++) {
      auditTrack(`Solo W${w}-S${s}`, buildWorldTrack(w, s, true));
    }
  }
  for (let w = 1; w <= 50; w++) {
    auditTrack(`Champ W${w}`, buildWorldTrack(w, 1, false));
    auditTrack(`Tour C${w}`, buildWorldTourTrack(w), true);
  }
});

test('Solo corner turning stays clamped inside 9m deck, Chaser smoothly rounds corners, and 3D worldBuilder avoids horizon clipping', () => {
  const track = buildWorldTrack(1, 2, true);
  const sim = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 2 });
  const cornerIdx = track.segments.findIndex((s) => s.type === 'corner_left' || s.type === 'corner_right');
  assert.ok(cornerIdx > 0);
  const cornerSeg = track.segments[cornerIdx];

  // Chaser rounds 90-degree corner along Bezier path without sudden position teleports
  sim.player.segmentIndex = cornerIdx;
  sim.player.localS = 2.0;
  sim.player.globalS = cornerSeg.sStart + 2.0;
  sim.player.jetpackTimer = 5.0;
  sim.chase!.gapMeters = 5.0;

  let prevX = sim.chase!.chaserWorldX;
  let prevZ = sim.chase!.chaserWorldZ;
  let maxDelta = 0;
  for (let i = 0; i < 120; i++) {
    const turnInput =
      sim.player.segmentIndex === cornerIdx
        ? {
            ...createEmptyInput(),
            [cornerSeg.type === 'corner_left' ? 'leftJustPressed' : 'rightJustPressed']: true,
          }
        : createEmptyInput();
    stepRaceSimulation(sim, track, turnInput, 0.016);
    const d = Math.hypot(sim.chase!.chaserWorldX - prevX, sim.chase!.chaserWorldZ - prevZ);
    if (i > 1 && d > maxDelta) maxDelta = d;
    prevX = sim.chase!.chaserWorldX;
    prevZ = sim.chase!.chaserWorldZ;
  }
  assert.ok(maxDelta < 1.2, `Chaser rounded corner smoothly (max frame step=${maxDelta.toFixed(3)}m)`);
  assert.ok(sim.chase!.chaserSegmentIndex >= cornerIdx + 1);

  // Solo player exiting corner clamps cleanly inside [-1, 1] lane bounds
  const simTurn = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 2 });
  simTurn.player.segmentIndex = cornerIdx - 1;
  simTurn.player.localS = track.segments[cornerIdx - 1].length - 1.5;
  simTurn.player.targetLane = 1;
  simTurn.player.lateralOffset = LANE_WIDTH;
  const turnKey = cornerSeg.type === 'corner_left' ? 'leftJustPressed' : 'rightJustPressed';
  for (let i = 0; i < 20; i++) {
    stepRaceSimulation(
      simTurn,
      track,
      i === 0 ? { ...createEmptyInput(), [turnKey]: true } : createEmptyInput(),
      0.016,
    );
  }
  assert.equal(simTurn.player.segmentIndex, cornerIdx + 1);
  assert.ok(simTurn.player.targetLane >= -1 && simTurn.player.targetLane <= 1);
  assert.ok(Math.abs(simTurn.player.lateralOffset) <= 3.5);

  // 3D worldBuilder builds cleanly for Solo Dam Spillway & World Tour Tokyo with zero throws
  const dummyTex = new THREE.Texture() as unknown as THREE.CanvasTexture;
  const textures: ProceduralTextureSet = {
    rooftopDeck: dummyTex,
    rooftopBump: dummyTex,
    woodPlank: dummyTex,
    hazardPipe: dummyTex,
    speedRamp: dummyTex,
    startLineBanner: dummyTex,
    checkeredBanner: dummyTex,
    chevronLeft: dummyTex,
    chevronRight: dummyTex,
    mysteryCube: dummyTex,
    contactShadow: dummyTex,
    sunbeam: dummyTex,
    acUnitMetal: dummyTex,
    crateWood: dummyTex,
    barrierStripe: dummyTex,
    coinFace: dummyTex,
    buildingFacades: [dummyTex, dummyTex, dummyTex],
    dispose: () => {},
  };
  for (const t of [track, buildWorldTrack(15, 5, true), buildWorldTourTrack(1), buildWorldTourTrack(1, { endless: true })]) {
    const handles = buildThemedWorld(t, textures);
    assert.ok(handles.worldGroup.children.length > 0);
    assert.ok(handles.sceneryGroup.children.length > 0);
    handles.dispose();
  }
  dummyTex.dispose();
});

test('Endless Mode has no finish line, no mystery boxes, timed location transitions, and instant defeat with zero respawns on obstacle/train/fall', () => {
  // 1. Track check across all 3 variants
  for (let cityId = 1; cityId <= 3; cityId++) {
    const t = buildWorldTourTrack(cityId, { endless: true });
    assert.equal(t.segments.some((s) => s.type === 'finish'), false);
    assert.equal(t.mysteryBoxes.length, 0);
  }
  const wt = buildWorldTourTrack(1);
  assert.ok(wt.segments.some((s) => s.type === 'finish'));
  assert.ok(wt.mysteryBoxes.length > 0);

  // 2. Obstacle (ac_unit) hit -> immediate captured/game over with 0 respawns
  const track = buildWorldTourTrack(1, { endless: true });
  const obsRace = createInitialRaceState(track, 'playing', 1, { mode: 'endless', cityId: 1 });
  const bar = track.obstacles.find((o) => o.kind === 'ac_unit')!;
  obsRace.player.segmentIndex = bar.segmentIndex;
  obsRace.player.targetLane = bar.lanes[0];
  obsRace.player.lateralOffset = bar.lanes[0] * LANE_WIDTH;
  obsRace.player.localS = bar.localS + 0.3;
  obsRace.player.y = 0;
  obsRace.player.grounded = true;
  const obsEv = stepRaceSimulation(obsRace, track, createEmptyInput(), 0.02);
  assert.equal(obsRace.phase, 'captured');
  assert.equal(obsRace.player.respawnCount, 0);
  assert.equal(obsRace.endlessCapturedReason, 'crash');
  assert.equal(obsEv.some((e) => e.type === 'respawn'), false);
  assert.ok(obsEv.some((e) => e.type === 'captured' && e.reason === 'crash'));

  // 3. Fall off gap -> immediate captured/game over with 0 respawns
  const fallRace = createInitialRaceState(track, 'playing', 1, { mode: 'endless', cityId: 1 });
  fallRace.player.grounded = false;
  fallRace.player.y = -2.5;
  const fallEv = stepRaceSimulation(fallRace, track, createEmptyInput(), 0.02);
  assert.equal(fallRace.phase, 'captured');
  assert.equal(fallRace.player.respawnCount, 0);
  assert.equal(fallRace.endlessCapturedReason, 'fall');
  assert.equal(fallEv.some((e) => e.type === 'respawn'), false);

  // 4. Train hit -> immediate captured/game over with 0 respawns
  const trainRace = createInitialRaceState(track, 'playing', 1, { mode: 'endless', cityId: 1 });
  assert.ok(trainRace.trains.length > 0);
  const tr = trainRace.trains[0];
  trainRace.player.segmentIndex = tr.segmentIndex;
  trainRace.player.targetLane = tr.lane;
  trainRace.player.lateralOffset = tr.lane * LANE_WIDTH;
  trainRace.player.localS = tr.localS;
  trainRace.player.y = 0;
  trainRace.player.grounded = true;
  const trainEv = stepRaceSimulation(trainRace, track, createEmptyInput(), 0.01);
  assert.equal(trainRace.phase, 'captured');
  assert.equal(trainRace.player.respawnCount, 0);
  assert.equal(trainRace.endlessCapturedReason, 'train');
  assert.equal(trainEv.some((e) => e.type === 'respawn'), false);

  // 5. Race mode (world_tour) STILL respawns on obstacle hit
  const wtRace = createInitialRaceState(wt, 'playing', 4, { mode: 'world_tour', cityId: 1 });
  const wtBar = wt.obstacles.find((o) => o.kind === 'ac_unit')!;
  wtRace.player.segmentIndex = wtBar.segmentIndex;
  wtRace.player.targetLane = wtBar.lanes[0];
  wtRace.player.lateralOffset = wtBar.lanes[0] * LANE_WIDTH;
  wtRace.player.localS = wtBar.localS + 0.3;
  wtRace.player.y = 0;
  wtRace.player.grounded = true;
  const wtEv = stepRaceSimulation(wtRace, wt, createEmptyInput(), 0.02);
  assert.equal(wtRace.phase, 'playing');
  assert.equal(wtRace.player.respawnCount, 1);
  assert.equal(wtEv.some((e) => e.type === 'respawn' && e.runnerId === 'player'), true);
});

test('Race Championship Victory Podium places 3 winners in 2-1-3 order, hides 4th runner, animates 2nd/3rd medals + clapping, and raises 1st trophy', () => {
  const track = buildWorld1Track();
  const race = createInitialRaceState(track, 'playing', 4, { mode: 'championship' });
  const finishSeg = track.segments[track.segments.length - 1];
  race.player.segmentIndex = finishSeg.index;
  race.player.localS = 11.6;
  stepRaceSimulation(race, track, createEmptyInput(), 0.05);
  assert.equal(race.phase, 'victory');
  assert.equal(race.standings.length, 4);

  // 1. Test 2 - 1 - 3 podium layout & 4th place hidden
  const northPose = {
    x: 0,
    y: 0,
    z: -900,
    yaw: 0,
    forwardX: 0,
    forwardZ: -1,
    rightX: 1,
    rightZ: 0,
  };
  const layout = computeChampionshipPodiumLayout(northPose, race.standings);
  assert.equal(layout.slots.length, 3, 'Championship podium strictly seats 3 winners');
  assert.deepEqual(
    layout.slots.map((s) => s.rank),
    [2, 1, 3],
    'Podium slots strictly follow 2 - 1 - 3 order (left=2nd, center=1st, right=3rd)',
  );
  assert.equal(layout.slots[0].role, 'podium_2nd');
  assert.equal(layout.slots[1].role, 'podium_1st');
  assert.equal(layout.slots[2].role, 'podium_3rd');
  assert.ok(layout.slots[0].worldX < layout.slots[1].worldX, '2nd place stands left of 1st');
  assert.ok(layout.slots[2].worldX > layout.slots[1].worldX, '3rd place stands right of 1st');
  assert.ok(
    layout.slots[1].stepHeight > layout.slots[0].stepHeight &&
      layout.slots[0].stepHeight > layout.slots[2].stepHeight,
    'Center 1st step tallest > left 2nd step > right 3rd step',
  );
  assert.equal(layout.hiddenRunnerIds.length, 1, '4th-place finisher is excluded/hidden from podium');
  assert.equal(layout.hiddenRunnerIds[0], race.standings[3].id);
  assert.ok(Math.abs(layout.runnerFacingYaw - Math.PI) < 0.001, 'Winners turn to face the victory camera');

  // Verify yaw rotation propagates cleanly on angled/east finish lines
  const eastPose = {
    x: 50,
    y: 0,
    z: -200,
    yaw: -Math.PI / 2,
    forwardX: 1,
    forwardZ: 0,
    rightX: 0,
    rightZ: 1,
  };
  const eastLayout = computeChampionshipPodiumLayout(eastPose, race.standings);
  assert.ok(
    Math.abs(eastLayout.slots[0].stepHeight - PODIUM_STEP_SPEC.second.height) < 0.001,
  );
  assert.ok(eastLayout.slots[0].worldZ < eastPose.z, 'rotated podium shifts lateral steps along track right vector');

  // 2. Test 3D podium visuals lifecycle
  const podiumVis = createChampionshipPodiumVisuals();
  assert.ok(podiumVis.root.children.length >= 10);
  podiumVis.update(1.25);
  podiumVis.dispose();

  // 3. Test 1st trophy celebration vs 2nd & 3rd medal + clapping animations on runner rigs
  const dummyTex = new THREE.Texture();
  const rig1 = createExplorerCharacter(dummyTex, 0xef4444, undefined, { runnerId: 'player' });
  const rig2 = createExplorerCharacter(dummyTex, 0xef4444, undefined, { runnerId: 'rival_1' });
  const rig3 = createExplorerCharacter(dummyTex, 0xef4444, undefined, { runnerId: 'rival_2' });

  rig1.setPodiumCelebration?.('podium_1st');
  rig2.setPodiumCelebration?.('podium_2nd');
  rig3.setPodiumCelebration?.('podium_3rd');

  const runnerSample = { ...race.player, y: 1.28, slideTimer: 0, respawnTimer: 0, jetpackTimer: 0 };
  rig1.update(runnerSample, 'victory', 0.016, 1.0);
  // 1st place raises both arms up to grip & hoist the trophy high
  assert.ok(rig1.leftArmPivot.rotation.x > 2.0 && rig1.rightArmPivot.rotation.x > 2.0);

  // 2nd & 3rd place clap rhythmically (shoulder.z opens and closes across phase)
  const clapWidths2: number[] = [];
  const clapWidths3: number[] = [];
  for (let i = 0; i < 20; i++) {
    const t = i * 0.035;
    rig2.update({ ...runnerSample, y: 0.78 }, 'victory', 0.016, t);
    rig3.update({ ...runnerSample, y: 0.5 }, 'victory', 0.016, t);
    clapWidths2.push(rig2.leftArmPivot.rotation.z - rig2.rightArmPivot.rotation.z);
    clapWidths3.push(rig3.leftArmPivot.rotation.z - rig3.rightArmPivot.rotation.z);
  }
  const span2 = Math.max(...clapWidths2) - Math.min(...clapWidths2);
  const span3 = Math.max(...clapWidths3) - Math.min(...clapWidths3);
  assert.ok(span2 > 0.3, `2nd place claps hands repeatedly (arm sweep=${span2.toFixed(2)})`);
  assert.ok(span3 > 0.3, `3rd place claps hands repeatedly (arm sweep=${span3.toFixed(2)})`);

  rig1.dispose();
  rig2.dispose();
  rig3.dispose();
  dummyTex.dispose();
});

test('Race Championship awards 25/20/15/10 points per round across R1-R3 and crowns highest cumulative total as champion', () => {
  assert.equal(getChampionshipPointsForRank(1), 25);
  assert.equal(getChampionshipPointsForRank(2), 20);
  assert.equal(getChampionshipPointsForRank(3), 15);
  assert.equal(getChampionshipPointsForRank(4), 10);

  const mkEntry = (
    id: 'player' | 'rival_1' | 'rival_2' | 'rival_3',
    name: string,
    rank: number,
    finishTime: number,
  ) => ({
    id,
    name,
    isPlayer: id === 'player',
    accentColor: '#14b8a6',
    rank,
    finishTime,
    coins: 10,
    rewardCoins: 100,
  });

  let tournament = createEmptyChampionshipTournament();

  // Round 1: Player=1st (25), Maya=2nd (20), Zoe=3rd (15), Blaze=4th (10)
  tournament = recordChampionshipRoundResult(tournament, 1, [
    mkEntry('player', 'You', 1, 52.1),
    mkEntry('rival_1', 'Maya', 2, 53.0),
    mkEntry('rival_2', 'Zoe', 3, 54.4),
    mkEntry('rival_3', 'Blaze', 4, 55.9),
  ]);

  // Round 2: Player=1st (25 -> 50), Blaze=2nd (20 -> 30), Maya=3rd (15 -> 35), Zoe=4th (10 -> 25)
  const r2Standings = [
    mkEntry('player', 'You', 1, 50.5),
    mkEntry('rival_3', 'Blaze', 2, 51.2),
    mkEntry('rival_1', 'Maya', 3, 52.8),
    mkEntry('rival_2', 'Zoe', 4, 54.0),
  ];
  tournament = recordChampionshipRoundResult(tournament, 2, r2Standings);
  // Re-racing Round 2 replaces Round 2 cleanly without double-counting
  tournament = recordChampionshipRoundResult(tournament, 2, r2Standings);

  // Round 3: Maya wins Round 3 (25 -> 60), Player finishes 2nd (20 -> 70), Zoe=3rd (15 -> 40), Blaze=4th (10 -> 40)
  const r3Standings = [
    mkEntry('rival_1', 'Maya', 1, 49.0),
    mkEntry('player', 'You', 2, 49.4),
    mkEntry('rival_2', 'Zoe', 3, 51.1),
    mkEntry('rival_3', 'Blaze', 4, 53.3),
  ];
  tournament = recordChampionshipRoundResult(tournament, 3, r3Standings);

  const overall = computeChampionshipOverallStandings(tournament);
  assert.equal(overall.length, 4);
  // Player has 25 + 25 + 20 = 70 pts (> Maya's 20 + 15 + 25 = 60 pts), so Player wins the Cup!
  assert.equal(overall[0].id, 'player');
  assert.equal(overall[0].totalPoints, 70);
  assert.deepEqual(overall[0].roundPoints, [25, 25, 20]);
  assert.equal(overall[0].overallRank, 1);

  assert.equal(overall[1].id, 'rival_1');
  assert.equal(overall[1].totalPoints, 60);
  assert.deepEqual(overall[1].roundPoints, [20, 15, 25]);
  assert.equal(overall[1].overallRank, 2);

  // Verify Round 3 2-1-3 podium places overall champion (Player) at center 1st, Maya at left 2nd, and 3rd at right
  const podiumStandings = overallStandingsToPodiumStandings(overall, r3Standings);
  const layout = computeChampionshipPodiumLayout(
    { x: 0, y: 0, z: 0, yaw: 0, forwardX: 0, forwardZ: -1, rightX: 1, rightZ: 0 },
    podiumStandings,
  );
  assert.equal(layout.slots[0].runnerId, 'rival_1', 'Overall 2nd (60 pts) on left 2nd step');
  assert.equal(layout.slots[1].runnerId, 'player', 'Overall 1st (70 pts) on center Trophy step');
  assert.equal(layout.hiddenRunnerIds.length, 1, '4th overall racer hidden from 3-winner podium');
});

test('classifySwipeAction handles lane switching, grounded jump, airborne double jump, and slide/fast-fall', () => {
  assert.equal(
    classifySwipeAction({ dx: 6, dy: -8, thresholdPx: 18, isGroundedOrCoyote: true }),
    null,
    'Tiny jitter below threshold is ignored',
  );
  assert.equal(
    classifySwipeAction({ dx: -24, dy: -4, thresholdPx: 18, isGroundedOrCoyote: true }),
    'left',
  );
  assert.equal(
    classifySwipeAction({ dx: 26, dy: 5, thresholdPx: 18, isGroundedOrCoyote: false }),
    'right',
  );
  assert.equal(
    classifySwipeAction({ dx: 3, dy: -22, thresholdPx: 18, isGroundedOrCoyote: true }),
    'jump',
  );
  assert.equal(
    classifySwipeAction({ dx: -2, dy: -22, thresholdPx: 18, isGroundedOrCoyote: false }),
    'double_jump',
    'Swiping up mid-air immediately triggers Double Jump',
  );
  assert.equal(
    classifySwipeAction({ dx: 2, dy: 24, thresholdPx: 18, isGroundedOrCoyote: true }),
    'slide',
  );
  assert.equal(
    classifySwipeAction({ dx: 1, dy: 24, thresholdPx: 18, isGroundedOrCoyote: false }),
    'slide',
    'Swiping down mid-air triggers fast-fall via slide action',
  );
});

test('City worlds maintain correct S-bend winding, world-scaled facade UVs, grounded skyline clearance, and all landmark types', () => {
  const mkDummyTex = () => new THREE.Texture() as unknown as THREE.CanvasTexture;
  const makeDummyTextures = (): ProceduralTextureSet => ({
    rooftopDeck: mkDummyTex(),
    rooftopBump: mkDummyTex(),
    woodPlank: mkDummyTex(),
    hazardPipe: mkDummyTex(),
    speedRamp: mkDummyTex(),
    chevronLeft: mkDummyTex(),
    chevronRight: mkDummyTex(),
    checkeredBanner: mkDummyTex(),
    startLineBanner: mkDummyTex(),
    mysteryCube: mkDummyTex(),
    contactShadow: mkDummyTex(),
    sunbeam: mkDummyTex(),
    acUnitMetal: mkDummyTex(),
    crateWood: mkDummyTex(),
    barrierStripe: mkDummyTex(),
    coinFace: mkDummyTex(),
    buildingFacades: [mkDummyTex(), mkDummyTex(), mkDummyTex()],
    dispose() {},
  });

  // Cover all major landmark types and scenery styles across World Tour cities
  const sampleCityIds = [1, 2, 3, 4, 14, 21]; // Tokyo, Mumbai, New York, Paris, Kyoto (torii), Singapore (supertree)
  const seenLandmarks = new Set<string>();
  const allLandmarkCities = WORLD_TOUR_50.filter((c) => {
    if (seenLandmarks.has(c.landmarkType)) return false;
    seenLandmarks.add(c.landmarkType);
    return true;
  });
  const citiesToAudit = new Map<number, (typeof WORLD_TOUR_50)[number]>();
  for (const id of sampleCityIds) {
    const c = WORLD_TOUR_50.find((x) => x.id === id);
    if (c) citiesToAudit.set(c.id, c);
  }
  for (const c of allLandmarkCities) {
    citiesToAudit.set(c.id, c);
  }

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  const tmpC = new THREE.Vector3();
  const tmpAB = new THREE.Vector3();
  const tmpAC = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  const tmpMat = new THREE.Matrix4();
  const tmpPos = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  for (const city of citiesToAudit.values()) {
    const track = buildWorldTourTrack(city.id);
    const textures = makeDummyTextures();
    const world = buildThemedWorld(track, textures, city.worldConfig, {
      trainColor: city.trainColor,
      trainAccent: city.trainAccent,
      landmarkType: city.landmarkType,
    });

    let facadeTiledFound = false;
    let skylineChecked = 0;

    world.worldGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const geo = obj.geometry;

      // Verify any S-bend top deck strip triangles have strictly upward CCW winding (not backface-culled!)
      const normalAttr = geo.attributes.normal;
      const indexAttr = geo.index;
      if (normalAttr && indexAttr && geo.attributes.position && obj.parent === world.worldGroup && !(geo instanceof THREE.BoxGeometry) && !(geo instanceof THREE.PlaneGeometry) && !(geo instanceof THREE.CylinderGeometry) && !(geo instanceof THREE.SphereGeometry) && !(geo instanceof THREE.ConeGeometry) && !(geo instanceof THREE.TorusGeometry)) {
        const posAttr = geo.attributes.position;
        for (let t = 0; t + 2 < indexAttr.count; t += 3) {
          const i0 = indexAttr.getX(t);
          const i1 = indexAttr.getX(t + 1);
          const i2 = indexAttr.getX(t + 2);
          // Only inspect top-facing triangles (where vertex normals are straight up)
          if (normalAttr.getY(i0) > 0.9 && normalAttr.getY(i1) > 0.9 && normalAttr.getY(i2) > 0.9) {
            tmpA.fromBufferAttribute(posAttr, i0);
            tmpB.fromBufferAttribute(posAttr, i1);
            tmpC.fromBufferAttribute(posAttr, i2);
            tmpAB.subVectors(tmpB, tmpA);
            tmpAC.subVectors(tmpC, tmpA);
            tmpN.crossVectors(tmpAB, tmpAC);
            assert.ok(
              tmpN.y > 0,
              `${city.name}: S-bend top deck triangle ${t / 3} has inverted normal y=${tmpN.y}`,
            );
          }
        }
      }

      // Verify wide/tall building box geometries use world-scaled repeated UVs (not stretched [0,1])
      if (geo instanceof THREE.BoxGeometry && geo.attributes.uv) {
        const uv = geo.attributes.uv;
        let maxUv = 0;
        for (let i = 0; i < uv.count; i++) {
          maxUv = Math.max(maxUv, uv.getX(i), uv.getY(i));
        }
        if (maxUv > 1.5) facadeTiledFound = true;
      }
    });

    // Verify skyline InstancedMesh instances are grounded to city floor (bottom <= -44) & clear of every track lane
    for (const child of world.sceneryGroup.children) {
      if (!(child instanceof THREE.InstancedMesh)) continue;
      for (let i = 0; i < child.count; i++) {
        child.getMatrixAt(i, tmpMat);
        tmpMat.decompose(tmpPos, tmpQuat, tmpScale);
        const bottomY = tmpPos.y - tmpScale.y * 0.5;
        assert.ok(
          bottomY <= -44,
          `${city.name}: skyline tower ${i} floats at bottomY=${bottomY.toFixed(2)} above cityGround=-45`,
        );
        const halfExtent = Math.max(tmpScale.x, tmpScale.z) * 0.5;
        for (const seg of track.segments) {
          const p = sampleSegment(seg, seg.length * 0.5, 0);
          const dx = Math.abs(tmpPos.x - p.x);
          const dz = Math.abs(tmpPos.z - p.z);
          assert.ok(
            dx > halfExtent + seg.width * 0.5 + 4 || dz > halfExtent + seg.width * 0.5 + 4,
            `${city.name}: skyline tower ${i} intersects track segment ${seg.index}`,
          );
        }
        skylineChecked++;
      }
    }

    assert.equal(facadeTiledFound, true, `${city.name}: uses tiled world-scaled building facade UVs`);
    assert.ok(skylineChecked > 0, `${city.name}: renders grounded distant skyline ring`);
    world.dispose();
  }
});

test('createPointerSwipeTracker handles mouse, touch, multi-touch isolation, chained swipes, and cancel cleanly', () => {
  assert.equal(getSwipeThresholdForPointer('mouse', 'move'), 24);
  assert.equal(getSwipeThresholdForPointer('mouse', 'end'), 22);
  assert.equal(getSwipeThresholdForPointer('touch', 'move'), 18);
  assert.equal(getSwipeThresholdForPointer('touch', 'end'), 16);

  const tracker = createPointerSwipeTracker();

  // Secondary/right mouse button must be ignored
  assert.equal(tracker.start(10, 'mouse', 100, 100, 2), false);
  assert.equal(tracker.isActive(), false);

  // Small mouse click / jitter must not fire any lane switch or jump
  assert.equal(tracker.start(1, 'mouse', 200, 200, 0), true);
  assert.equal(tracker.move(1, 205, 194, true), null);
  assert.equal(tracker.end(1, 208, 194, true), null);
  assert.equal(tracker.isActive(), false);

  // Mouse drag requires >= 24px on move (20px stays null, 25px triggers)
  assert.equal(tracker.start(2, 'mouse', 300, 300, 0), true);
  assert.equal(tracker.move(2, 320, 300, true), null);
  assert.equal(tracker.move(2, 326, 300, true), 'right');
  assert.equal(tracker.end(2, 326, 300, true), null);

  // Multi-touch isolation: extra finger must be ignored and never cancel primary finger
  assert.equal(tracker.start(1, 'touch', 100, 300), true);
  assert.equal(tracker.start(2, 'touch', 220, 300), false);
  assert.equal(tracker.move(2, 260, 300, true), null);
  assert.equal(tracker.end(2, 260, 300, true), null);
  tracker.cancel(2);
  assert.equal(tracker.isActive(), true);
  assert.equal(tracker.getActivePointerId(), 1);

  // Chained swipe re-anchors cleanly: jump -> double_jump -> slide without lifting
  assert.equal(tracker.move(1, 100, 280, true), 'jump');
  assert.equal(tracker.move(1, 100, 258, false), 'double_jump');
  assert.equal(tracker.move(1, 100, 280, false), 'slide');
  assert.equal(tracker.end(1, 100, 280, false), null);
  assert.equal(tracker.isActive(), false);

  // Cancel clears active pointer so subsequent drag starts cleanly
  assert.equal(tracker.start(5, 'touch', 150, 150), true);
  tracker.cancel();
  assert.equal(tracker.isActive(), false);
  assert.equal(tracker.start(6, 'touch', 150, 150), true);
  assert.equal(tracker.move(6, 130, 150, true), 'left');
  tracker.cancel(6);
  assert.equal(tracker.isActive(), false);
});

test('isPreviewUnlockHost unlocks strictly on local and AI Studio preview hosts, never on GitHub Pages or public domains', () => {
  // Allowed preview/dev hosts
  assert.equal(isPreviewUnlockHost('localhost'), true);
  assert.equal(isPreviewUnlockHost('127.0.0.1'), true);
  assert.equal(isPreviewUnlockHost('[::1]'), true);
  assert.equal(
    isPreviewUnlockHost('ais-dev-badrmiutthyo72dtwxecmj-71943449865.asia-southeast1.run.app'),
    true,
  );
  assert.equal(
    isPreviewUnlockHost('ais-pre-badrmiutthyo72dtwxecmj-71943449865.asia-southeast1.run.app'),
    true,
  );

  // Blocked public / GitHub Pages / spoofed hosts
  assert.equal(isPreviewUnlockHost('subrotokim136.github.io'), false);
  assert.equal(isPreviewUnlockHost('example.github.io'), false);
  assert.equal(isPreviewUnlockHost('ais-dev-fake.example.com'), false);
  assert.equal(isPreviewUnlockHost('other-public-app.run.app'), false);
  assert.equal(isPreviewUnlockHost(''), false);
  assert.equal(isPreviewUnlockHost('skyrooftopparkour.com'), false);
});

test('Worlds feature distinct track/corner patterns, easier fairer gaps, new obstacle styles, and diverse sky/ground locations', () => {
  const segSig = (worldId: number, isSolo: boolean) =>
    buildWorldTrack(worldId, 1, isSolo)
      .segments.map((s) => `${s.type}:${s.length}:${s.sBendShift ?? 0}`)
      .join('|');

  // Verify 8 distinct corner/track patterns exist across consecutive worlds for both Race and Solo
  const raceSigs = new Set<string>();
  const soloSigs = new Set<string>();
  for (let w = 1; w <= 8; w++) {
    raceSigs.add(segSig(w, false));
    soloSigs.add(segSig(w, true));
  }
  assert.equal(raceSigs.size, 8, 'Race worlds rotate across 8 distinct track & corner blueprints');
  assert.equal(soloSigs.size, 8, 'Solo worlds rotate across 8 distinct track & corner blueprints');

  // Verify gaps stay easier & comfortably jumpable across worlds 1..20 (excluding W1S1 classic)
  for (let w = 2; w <= 20; w++) {
    for (const isSolo of [false, true]) {
      const t = buildWorldTrack(w, 2, isSolo);
      for (const obs of t.obstacles) {
        if (obs.kind === 'gap') {
          assert.ok(
            obs.length <= 5.8,
            `W${w} (solo=${isSolo}) gap ${obs.id} length ${obs.length} should stay easy/fair (<= 5.8m)`,
          );
        }
      }
    }
  }

  // Verify distinct blocker & overhead styles include new obstacle types across worlds
  const blockers = new Set<string>();
  const overheads = new Set<string>();
  for (let w = 1; w <= 15; w++) {
    const profile = getStageObstacleStyles(w, 1);
    blockers.add(profile.blockerStyle);
    overheads.add(profile.overheadStyle);
  }
  assert.ok(blockers.has('hay_bale') && blockers.has('ice_cube') && blockers.has('cactus_pod'));
  assert.ok(overheads.has('vine_arch') && overheads.has('candy_bar') && overheads.has('torii_beam'));
});

test('All runners and chasers are 172cm matte-white human-proportioned stickmen with full face and hair', () => {
  const dummyTex = new THREE.Texture();
  const visibleHeightOf = (root: THREE.Object3D): number => {
    const box = new THREE.Box3();
    const childBox = new THREE.Box3();
    const isEffectivelyVisible = (node: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = node;
      while (cur) {
        if (!cur.visible) return false;
        if (cur.name === 'player_overhead_indicator' || cur.name === 'player_ground_ring') return false;
        cur = cur.parent;
      }
      return true;
    };
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && isEffectivelyVisible(obj)) {
        childBox.setFromObject(obj);
        box.union(childBox);
      }
    });
    return box.max.y - box.min.y;
  };
  const hasWhiteBodyAndFeatures = (root: THREE.Object3D, label: string) => {
    let whiteMeshCount = 0;
    let hasFaceGroup = false;
    let hasHairGroup = false;
    root.traverse((obj) => {
      if (obj.name === 'stickman_face') hasFaceGroup = true;
      if (obj.name === 'stickman_hair') hasHairGroup = true;
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        if (obj.material.color.getHex() === 0xf6f8fb) whiteMeshCount++;
      }
    });
    assert.ok(whiteMeshCount >= 5, `${label} uses matte-white porcelain body material (count=${whiteMeshCount})`);
    assert.equal(hasFaceGroup, true, `${label} includes stickman_face (eyes, brows, nose, mouth, ears)`);
    assert.equal(hasHairGroup, true, `${label} includes stickman_hair`);
  };

  for (const runnerId of ['player', 'rival_1', 'rival_2', 'rival_3'] as const) {
    const rig = createExplorerCharacter(dummyTex, 0xef4444, undefined, { runnerId });
    rig.root.updateMatrixWorld(true);
    const height = visibleHeightOf(rig.bodyPivot);
    assert.ok(
      height >= 1.65 && height <= 1.92,
      `Runner ${runnerId} body height should be ~1.72m adult human proportion (got ${height.toFixed(3)}m)`,
    );
    hasWhiteBodyAndFeatures(rig.bodyPivot, `Runner ${runnerId}`);
    rig.dispose();
  }

  for (const worldId of [1, 2, 7]) {
    const chaserWorld = getSoloChaseWorld(worldId);
    const pursuer = createPursuerRig(dummyTex, undefined, chaserWorld.chaserTheme);
    pursuer.root.updateMatrixWorld(true);
    const height = visibleHeightOf(pursuer.root);
    assert.ok(
      height >= 1.65 && height <= 2.1,
      `Chaser W${worldId} height should be ~1.72m adult human proportion (+ hat) (got ${height.toFixed(3)}m)`,
    );
    hasWhiteBodyAndFeatures(pursuer.root, `Chaser W${worldId}`);
    pursuer.dispose();
  }

  dummyTex.dispose();
});

test('Opening obstacles give generous reaction runway and sky dome uses GLSL atmospheric shader with celestial glow', () => {
  for (const w of [1, 2, 3, 4, 7]) {
    const t = buildWorldTrack(w, 2, false);
    const firstObs = t.obstacles.filter((o) => o.segmentIndex === 0).sort((a, b) => a.localS - b.localS)[0];
    assert.ok(firstObs && firstObs.localS >= 28, `W${w} opening obstacle should start >= 28m (got ${firstObs?.localS})`);
  }
  for (const cityId of [1, 2, 4]) {
    const wt = buildWorldTourTrack(cityId);
    const firstObs = wt.obstacles.filter((o) => o.segmentIndex === 0).sort((a, b) => a.localS - b.localS)[0];
    assert.ok(firstObs && firstObs.localS >= 34, `World Tour city ${cityId} opening obstacle should start >= 34m (got ${firstObs?.localS})`);
  }
  const mkDummyTex = () => new THREE.Texture() as unknown as THREE.CanvasTexture;
  const dummyTextures: ProceduralTextureSet = {
    rooftopDeck: mkDummyTex(),
    rooftopBump: mkDummyTex(),
    woodPlank: mkDummyTex(),
    hazardPipe: mkDummyTex(),
    speedRamp: mkDummyTex(),
    chevronLeft: mkDummyTex(),
    chevronRight: mkDummyTex(),
    checkeredBanner: mkDummyTex(),
    startLineBanner: mkDummyTex(),
    mysteryCube: mkDummyTex(),
    contactShadow: mkDummyTex(),
    sunbeam: mkDummyTex(),
    acUnitMetal: mkDummyTex(),
    crateWood: mkDummyTex(),
    barrierStripe: mkDummyTex(),
    coinFace: mkDummyTex(),
    buildingFacades: [mkDummyTex(), mkDummyTex(), mkDummyTex()],
    dispose() {},
  };
  const wt1 = buildWorldTourTrack(1);
  const w1Built = buildThemedWorld(wt1, dummyTextures, WORLD_TOUR_50[0].worldConfig);
  assert.ok(w1Built.skyDome.material instanceof THREE.ShaderMaterial, 'skyDome uses GLSL ShaderMaterial');
  assert.ok((w1Built.skyDome.material as THREE.ShaderMaterial).uniforms.uCelestialDir, 'sky shader drives directional celestial glow');
  w1Built.dispose();
});

test('Solo Parkour worlds use 8 distinct CorridorStyle environments instead of one canyon mountain wall', () => {
  const styles = new Set(SOLO_CHASE_WORLDS.map((w) => w.corridorStyle));
  assert.equal(styles.size, 8, `Expected 8 unique corridor styles, got ${Array.from(styles).join(', ')}`);

  const spillwayCount = SOLO_CHASE_WORLDS.filter((w) => w.corridorStyle === 'spillway_dam').length;
  assert.ok(spillwayCount <= 5, `Only a minority of worlds should use spillway_dam (got ${spillwayCount}/50)`);

  // Ensure consecutive opening worlds (W1..W7) all showcase distinct corridor architectures
  const openingStyles = new Set([1, 2, 3, 4, 5, 6, 7].map((id) => getSoloChaseWorld(id).corridorStyle));
  assert.equal(openingStyles.size, 7, 'Worlds 1 through 7 should each have a unique corridor style');

  const mkDummyTex = () => new THREE.Texture() as unknown as THREE.CanvasTexture;
  const dummyTextures: ProceduralTextureSet = {
    rooftopDeck: mkDummyTex(),
    rooftopBump: mkDummyTex(),
    woodPlank: mkDummyTex(),
    hazardPipe: mkDummyTex(),
    speedRamp: mkDummyTex(),
    chevronLeft: mkDummyTex(),
    chevronRight: mkDummyTex(),
    checkeredBanner: mkDummyTex(),
    startLineBanner: mkDummyTex(),
    mysteryCube: mkDummyTex(),
    contactShadow: mkDummyTex(),
    sunbeam: mkDummyTex(),
    acUnitMetal: mkDummyTex(),
    crateWood: mkDummyTex(),
    barrierStripe: mkDummyTex(),
    coinFace: mkDummyTex(),
    buildingFacades: [mkDummyTex(), mkDummyTex(), mkDummyTex()],
    dispose() {},
  };

  // Build one world for every single CorridorStyle (including W15 glacier_ice_pass)
  for (const worldId of [1, 2, 3, 4, 5, 6, 7, 15]) {
    const sw = getSoloChaseWorld(worldId);
    const track = buildWorldTrack(worldId, 1, true);
    const cfg = getCareerWorldConfig(worldId, 1);
    const built = buildThemedWorld(track, dummyTextures, cfg);
    assert.ok(built.worldGroup.children.length > 0, `Built world W${worldId} (${sw.corridorStyle}) has 3D geometry`);
    built.dispose();
  }
});

test('First-Person POV hands rig runs smoothly in all modes without showing a phantom relic outside Solo Chase', () => {
  const track = buildWorldTourTrack(1);
  const sim = createInitialRaceState(track, 'playing', 4, { mode: 'world_tour', cityId: 1 });
  assert.equal(sim.chase, undefined, 'World Tour has no solo chase state');

  const povHands = createPovHandsRig(undefined, 0x0d9488);
  povHands.root.visible = true;

  // Step through running, lane bank, jump, and slide transitions without throwing
  sim.player.speed = 21;
  sim.player.lateralVelocity = 8.5;
  povHands.update(sim.player, undefined, 'playing', 0.016, 0.1);
  sim.player.grounded = false;
  sim.player.vy = 7;
  povHands.update(sim.player, undefined, 'playing', 0.016, 0.25);
  sim.player.grounded = true;
  sim.player.slideTimer = 0.65;
  povHands.update(sim.player, undefined, 'playing', 0.016, 0.4);

  // Confirm no child mesh labeled/behaving as visible relic when chase is undefined
  const rightArm = povHands.root.children[1];
  const relicGroup = rightArm.children[rightArm.children.length - 1];
  assert.equal(relicGroup.visible, false, 'Snatched relic must stay hidden outside Solo Chase');

  // Confirm relic IS shown when player holds it during an active Solo Chase
  const soloTrack = buildWorldTrack(1, 1, true);
  const soloSim = createInitialRaceState(soloTrack, 'playing', 1, { mode: 'career_100', careerStage: 1 });
  assert.ok(soloSim.chase);
  soloSim.chase.relicHeldBy = 'player';
  povHands.update(soloSim.player, soloSim.chase, 'playing', 0.016, 0.55);
  assert.equal(relicGroup.visible, true, 'Snatched relic appears in POV hand when player holds it in Solo Chase');

  povHands.dispose();
});

test('Parkour Challenge chaser stays strictly behind the player across early corner turns, normal runs, and stumbles', () => {
  const track = buildWorldTrack(1, 2, true);
  const sim = createInitialRaceState(track, 'playing', 1, { mode: 'career_100', careerStage: 2 });
  const cornerIdx = track.segments.findIndex((s) => s.type === 'corner_left' || s.type === 'corner_right');
  assert.ok(cornerIdx > 0, 'Solo stage contains a corner segment');
  const cornerSeg = track.segments[cornerIdx];

  // Enter corner early and turn immediately so executeCornerTurn sets negative localS on nextSeg
  sim.player.segmentIndex = cornerIdx;
  sim.player.localS = 1.5;
  sim.player.globalS = cornerSeg.sStart + 1.5;
  sim.player.jetpackTimer = 6.0;
  sim.chase!.gapMeters = 4.5;

  for (let i = 0; i < 160; i++) {
    const turnInput =
      sim.player.segmentIndex === cornerIdx
        ? {
            ...createEmptyInput(),
            [cornerSeg.type === 'corner_left' ? 'leftJustPressed' : 'rightJustPressed']: true,
          }
        : createEmptyInput();
    if (i === 40) sim.chase!.stumbleTimer = 0.85;
    stepRaceSimulation(sim, track, turnInput, 0.02);

    const pSeg = track.segments[sim.player.segmentIndex];
    const truePlayerS = pSeg.sStart + sim.player.localS;
    assert.ok(
      sim.chase!.chaserGlobalS < truePlayerS,
      `Frame ${i}: chaserGlobalS (${sim.chase!.chaserGlobalS.toFixed(2)}) must stay strictly behind truePlayerS (${truePlayerS.toFixed(2)})`,
    );

    const fwdX = -Math.sin(sim.player.yaw);
    const fwdZ = -Math.cos(sim.player.yaw);
    const proj =
      (sim.chase!.chaserWorldX - sim.player.worldX) * fwdX +
      (sim.chase!.chaserWorldZ - sim.player.worldZ) * fwdZ;
    assert.ok(
      proj <= -1.85,
      `Frame ${i}: chaser forward projection (${proj.toFixed(2)}m) must stay strictly behind player`,
    );
  }
});











