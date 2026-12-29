import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ParkourAudioEngine } from '../game/audio';
import { createExplorerCharacter } from '../game/explorerMesh';
import {
  generateParkourCourse,
  type ParkourCourseData,
} from '../game/actionParkour/courseGenerator';
import { createFirstPersonParkourRig } from '../game/actionParkour/firstPersonRig';
import { getParkourLocation } from '../game/actionParkour/locationsData';
import {
  createActionParkourState,
  createEmptyActionInput,
  respawnAtCheckpoint,
  stepActionParkour,
  type ActionParkourState,
} from '../game/actionParkour/physics';
import { buildActionParkourWorld } from '../game/actionParkour/texturesAndWorld';
import type { AudioSettings, CameraMode, RunnerState } from '../game/types';
import { AudioIcon, CameraIcon, GoldCoinIcon, PauseIcon } from './Icons';

interface ActionParkourViewProps {
  locationId: number;
  audioSettings: AudioSettings;
  showOnScreenButtons: boolean;
  onToggleAudio: () => void;
  onCompleteLocation: (locationId: number, coinsEarned: number) => void;
  onSelectLocation: (locationId: number) => void;
  onOpenLocationsModal: () => void;
  onExitToLobby: () => void;
}

interface ParkourHudSnap {
  phase: 'playing' | 'paused' | 'victory';
  progressPct: number;
  crystals: number;
  coins: number;
  elapsed: number;
  speed: number;
  wallRunning: 'none' | 'left' | 'right';
  isSliding: boolean;
  grounded: boolean;
  jumpsUsed: number;
  callout: string | null;
  reachedPcts: number[];
}

export const ActionParkourView: React.FC<ActionParkourViewProps> = ({
  locationId,
  audioSettings,
  showOnScreenButtons,
  onToggleAudio,
  onCompleteLocation,
  onSelectLocation,
  onOpenLocationsModal,
  onExitToLobby,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('pov');
  const [autoSprint, setAutoSprint] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<ParkourHudSnap>({
    phase: 'playing',
    progressPct: 0,
    crystals: 0,
    coins: 0,
    elapsed: 0,
    speed: 0,
    wallRunning: 'none',
    isSliding: false,
    grounded: true,
    jumpsUsed: 0,
    callout: null,
    reachedPcts: [],
  });

  // Live mutable refs accessed cleanly inside 60 FPS loop
  const cameraModeRef = useRef<CameraMode>('pov');
  const autoSprintRef = useRef(true);
  const pausedRef = useRef(false);
  const audioRef = useRef<ParkourAudioEngine | null>(null);
  const stateRef = useRef<ActionParkourState | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const pendingJumpRef = useRef(false);
  const pendingSlideRef = useRef(false);
  const slideBtnHeldRef = useRef(false);
  const yawDeltaRef = useRef(0);
  const pitchDeltaRef = useRef(0);
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ id: number; cx: number; cy: number } | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookTouchRef = useRef<{ id: number; lx: number; ly: number } | null>(null);
  const rewardSubmittedRef = useRef(false);
  const onCompleteRef = useRef(onCompleteLocation);
  onCompleteRef.current = onCompleteLocation;

  const loc = getParkourLocation(locationId);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
    document.body.dataset.camera = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    autoSprintRef.current = autoSprint;
  }, [autoSprint]);

  useEffect(() => {
    pausedRef.current = paused;
    if (stateRef.current && stateRef.current.phase !== 'victory') {
      stateRef.current.phase = paused ? 'paused' : 'playing';
      document.body.dataset.phase = stateRef.current.phase;
    }
  }, [paused]);

  useEffect(() => {
    audioRef.current?.updateSettings(audioSettings);
  }, [audioSettings]);

  const handleToggleCamera = useCallback(() => {
    setCameraMode((prev) => (prev === 'pov' ? 'close' : prev === 'close' ? 'far' : 'pov'));
  }, []);

  const handleRestart = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    st.x = 0;
    st.y = 0;
    st.z = 9.5;
    st.vx = 0;
    st.vy = 0;
    st.vz = 0;
    st.yaw = 0;
    st.pitch = -0.04;
    st.grounded = true;
    st.isSliding = false;
    st.slideTimer = 0;
    st.wallRunSide = 'none';
    st.wallRunTimer = 0;
    st.boostTimer = 0;
    st.elapsedTime = 0;
    st.crystalsCollected = 0;
    st.coinsEarned = 0;
    st.collectedCrystalIds.clear();
    st.reachedCheckpointIds.clear();
    st.respawnX = 0;
    st.respawnY = 0;
    st.respawnZ = 9.5;
    st.respawnYaw = 0;
    st.progressPct = 0;
    st.calloutText = null;
    st.calloutTimer = 0;
    st.coyoteTimer = 0.22;
    st.jumpBufferTimer = 0;
    st.landingDip = 0;
    st.landingVel = 0;
    st.peakVyBeforeLand = 0;
    st.phase = 'playing';
    rewardSubmittedRef.current = false;
    setPaused(false);
    document.body.dataset.phase = 'playing';
  }, []);

  // Main Three.js Action Parkour Scene Effect
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const course: ParkourCourseData = generateParkourCourse(locationId);
    const state = createActionParkourState(course);
    stateRef.current = state;
    rewardSubmittedRef.current = false;
    setPaused(false);
    document.body.dataset.phase = 'playing';
    document.body.dataset.mode = 'action_parkour';
    document.body.dataset.camera = cameraModeRef.current;

    const audio = new ParkourAudioEngine();
    audio.updateSettings(audioSettings);
    audioRef.current = audio;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(course.location.fogColor);
    scene.fog = new THREE.Fog(course.location.fogColor, course.location.fogNear, course.location.fogFar);

    const camera = new THREE.PerspectiveCamera(78, width / height, 0.1, 520);
    scene.add(camera);

    // Rich Hemisphere + Key Directional + Rim Fill Lighting (bright & readable across ALL 30 biomes!)
    const hemi = new THREE.HemisphereLight(
      course.location.hemiSky,
      course.location.hemiGround,
      Math.max(1.45, course.location.hemiIntensity * 1.45),
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(
      course.location.sunColor,
      Math.max(1.65, course.location.sunIntensity * 1.25),
    );
    sun.position.set(18, 36, 22);
    scene.add(sun);

    const rim = new THREE.DirectionalLight(course.location.crystalColor, 0.72);
    rim.position.set(-16, 12, -24);
    scene.add(rim);

    // Build Procedural 30-Biome World
    const world = buildActionParkourWorld(course);
    scene.add(world.group);

    // Build Visible 3D First-Person Limbs (Arms/Hands + Legs/Boots!)
    const fpRig = createFirstPersonParkourRig(course.location);
    camera.add(fpRig.root);

    // Build 3rd-person stylized 172cm runner for Cam 1 / Cam 2 modes!
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 64;
    shadowCanvas.height = 64;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
      grad.addColorStop(0, 'rgba(0,0,0,0.48)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 64, 64);
    }
    const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);

    const tpRunner = createExplorerCharacter(contactShadowTex, 0xd93829, undefined, {
      runnerId: 'player',
      casualOutdoorSolo: true,
    });
    tpRunner.root.visible = false;
    scene.add(tpRunner.root);

    const dummyRunnerState: RunnerState = {
      id: 'player',
      name: 'You',
      isPlayer: true,
      accentColor: '#0fb9b1',
      segmentIndex: 0,
      localS: 0,
      globalS: 0,
      progress: 0,
      targetLane: 0,
      laneBias: 0,
      preferredLaneOffset: 0,
      lateralOffset: 0,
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
      speed: 14,
      boostTimer: 0,
      respawnTimer: 0,
      flipProgress: 0,
      turnBank: 0,
      worldX: 0,
      worldY: 0,
      worldZ: 0,
      yaw: 0,
      distanceRun: 0,
      coinCount: 0,
      respawnCount: 0,
      activeTurnPrompt: null,
      overGap: false,
      lastSafeSegment: 0,
      lastSafeLocalS: 0,
      lastSafeLane: 0,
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
      aiBaseSpeedFactor: 1,
      aiItemUseDelay: 0,
      aiLaneCooldown: 0,
      aiSkill: 1,
    };

    // Keyboard listeners (PC + Laptop)
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      keysRef.current.add(e.code);
      if (e.code === 'Space') {
        audio.unlock();
        pendingJumpRef.current = true;
      } else if (e.code === 'KeyC' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'ControlLeft') {
        audio.unlock();
        pendingSlideRef.current = true;
      } else if (e.code === 'KeyV') {
        setCameraMode((prev) => (prev === 'pov' ? 'close' : prev === 'close' ? 'far' : 'pov'));
      } else if (e.code === 'KeyF') {
        setAutoSprint((prev) => !prev);
      } else if (e.code === 'KeyR' && state.phase === 'playing') {
        respawnAtCheckpoint(state);
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        setPaused((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Smooth animation loop
    let disposed = false;
    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let lastHudPush = 0;
    let camYaw = 0;
    let curFov = 78;
    let headBobPhase = 0;
    const lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastNow) / 1000, 0.001), 0.05);
      lastNow = now;

      if (!pausedRef.current) {
        elapsed += dt;
        const keys = keysRef.current;
        const keyX = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        const keyY = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const aimKey = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyE') ? 1 : 0);
        yawDeltaRef.current += aimKey * 1.9 * dt;

        const input = createEmptyActionInput();
        input.moveX = Math.max(-1, Math.min(1, keyX + joyVecRef.current.x));
        input.moveY = Math.max(-1, Math.min(1, keyY + joyVecRef.current.y));
        input.autoSprint = autoSprintRef.current;
        input.jumpJustPressed = pendingJumpRef.current;
        input.slideJustPressed = pendingSlideRef.current;
        input.slideHeld =
          slideBtnHeldRef.current ||
          keys.has('KeyC') ||
          keys.has('ShiftLeft') ||
          keys.has('ShiftRight') ||
          keys.has('ControlLeft');
        input.yawDelta = yawDeltaRef.current;
        input.pitchDelta = pitchDeltaRef.current;

        pendingJumpRef.current = false;
        pendingSlideRef.current = false;
        yawDeltaRef.current = 0;
        pitchDeltaRef.current = 0;

        const events = stepActionParkour(state, course, input, dt);
        for (const ev of events) {
          if (ev.type === 'footstep') {
            audio.playBootFootstep(ev.isRight, ev.speedRatio);
          } else if (ev.type === 'jump') {
            audio.playBootFootstep(true, 1.15);
            audio.playJump();
            audio.playExertionGrunt(false);
          } else if (ev.type === 'double_jump') {
            audio.playDoubleJump();
            audio.playExertionGrunt(true);
          } else if (ev.type === 'wall_jump') {
            audio.playDoubleJump();
            audio.playExertionGrunt(true);
          } else if (ev.type === 'wall_attach') {
            audio.playWallRunAttach();
            audio.playBootFootstep(false, 1.2);
          } else if (ev.type === 'vault') {
            audio.playBootFootstep(true, 1.25);
            audio.playExertionGrunt(false);
          } else if (ev.type === 'land') {
            if (ev.impact > 0.68) {
              audio.playHeavyLandExhale();
            } else {
              audio.playLand();
              audio.playBootFootstep(false, 0.9 + ev.impact * 0.4);
            }
          } else if (ev.type === 'slide_start') audio.playSlideWhoosh();
          else if (ev.type === 'bounce') audio.playBouncePad();
          else if (ev.type === 'crystal') audio.playCrystalChime();
          else if (ev.type === 'checkpoint') audio.playCheckpointChime();
          else if (ev.type === 'goal') {
            audio.playGoalPortal();
            document.body.dataset.phase = 'victory';
            if (!rewardSubmittedRef.current) {
              rewardSubmittedRef.current = true;
              onCompleteRef.current(locationId, state.coinsEarned);
            }
          }
        }

        // Camera Mode handling (ALL 3 camera modes: 'pov', 'close', 'far'!)
        const mode = cameraModeRef.current;
        const isPortrait = container.clientHeight > container.clientWidth;
        const baseFov = mode === 'pov' ? (isPortrait ? 86 : 78) : isPortrait ? 72 : 64;
        const targetFov = baseFov + state.fovOffset;
        curFov += (targetFov - curFov) * (1 - Math.exp(-10 * dt));
        if (Math.abs(camera.fov - curFov) > 0.04) {
          camera.fov = curFov;
          camera.updateProjectionMatrix();
        }

        if (mode === 'pov') {
          fpRig.root.visible = true;
          tpRunner.root.visible = false;
          if (state.grounded && state.speed > 2 && !state.isSliding) {
            headBobPhase += dt * (11.5 * Math.max(0.6, state.speed / 14.5));
          }
          const bobY = state.grounded && !state.isSliding ? Math.sin(headBobPhase * 2) * 0.042 : 0;
          const bobX = state.grounded && !state.isSliding ? Math.cos(headBobPhase) * 0.026 : 0;
          camera.position.set(state.x + bobX, state.y + state.eyeHeight + bobY - state.landingDip, state.z);
          lookEuler.set(state.pitch - state.landingDip * 0.18, state.yaw, state.wallRunTiltRad);
          camera.quaternion.setFromEuler(lookEuler);
          fpRig.update(state, dt, elapsed);
        } else {
          // 3rd-Person Cam 1 (close) / Cam 2 (far) showing the full 172cm runner!
          fpRig.root.visible = false;
          tpRunner.root.visible = true;
          camYaw += (state.yaw - camYaw) * (1 - Math.exp(-10 * dt));
          const dist = mode === 'close' ? (isPortrait ? 6.8 : 5.4) : isPortrait ? 10.2 : 8.4;
          const hUp = mode === 'close' ? 2.9 : 4.2;
          const fwdX = -Math.sin(camYaw);
          const fwdZ = -Math.cos(camYaw);
          camera.position.set(state.x - fwdX * dist, state.y + hUp, state.z - fwdZ * dist);
          camera.lookAt(state.x + fwdX * 4.5, state.y + 1.25, state.z + fwdZ * 4.5);
          camera.rotation.z += state.wallRunTiltRad * 0.35;

          dummyRunnerState.worldX = state.x;
          dummyRunnerState.worldY = state.y;
          dummyRunnerState.worldZ = state.z;
          dummyRunnerState.yaw = state.yaw;
          dummyRunnerState.y = 0;
          dummyRunnerState.vy = state.vy;
          dummyRunnerState.grounded = state.grounded;
          dummyRunnerState.jumpsUsed = state.jumpsUsed;
          dummyRunnerState.speed = state.speed;
          dummyRunnerState.slideTimer = state.isSliding ? 0.5 : 0;
          dummyRunnerState.boostTimer = state.boostTimer;
          tpRunner.update(dummyRunnerState, 'playing', dt, elapsed);
        }

        world.update(state, elapsed, dt, camera.position);
      }

      renderer.render(scene, camera);

      if (now - lastHudPush >= 65) {
        lastHudPush = now;
        setHud({
          phase: state.phase,
          progressPct: Math.round(state.progressPct),
          crystals: state.crystalsCollected,
          coins: state.coinsEarned,
          elapsed: state.elapsedTime,
          speed: state.speed,
          wallRunning: state.wallRunSide,
          isSliding: state.isSliding,
          grounded: state.grounded,
          jumpsUsed: state.jumpsUsed,
          callout: state.calloutText,
          reachedPcts: course.checkpoints
            .filter((cp) => state.reachedCheckpointIds.has(cp.id))
            .map((cp) => cp.pct),
        });
      }

      if (isSoftwareGl) {
        rafId = window.setTimeout(tick, 90);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    tick();

    return () => {
      disposed = true;
      window.clearTimeout(rafId);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      fpRig.dispose();
      tpRunner.dispose();
      contactShadowTex.dispose();
      world.dispose();
      audio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      document.body.dataset.mode = 'world_tour';
    };
    // Re-init scene when switching locationId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId]);

  // === Touch Joystick Handlers (Bottom-Left) ===
  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = {
      id: e.pointerId,
      cx: rect.left + rect.width * 0.5,
      cy: rect.top + rect.height * 0.5,
    };
    handleJoyMove(e);
  };
  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = joyOriginRef.current;
    if (!o || o.id !== e.pointerId) return;
    const maxR = 42;
    const dx = e.clientX - o.cx;
    const dy = e.clientY - o.cy;
    const len = Math.hypot(dx, dy);
    const scale = len > maxR ? maxR / len : 1;
    const nx = (dx * scale) / maxR;
    const ny = (-dy * scale) / maxR;
    joyVecRef.current = { x: nx, y: ny };
    setJoyKnob({ x: dx * scale, y: dy * scale });
  };
  const handleJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyOriginRef.current?.id === e.pointerId) {
      joyOriginRef.current = null;
      joyVecRef.current = { x: 0, y: 0 };
      setJoyKnob({ x: 0, y: 0 });
    }
  };

  // === Right-Side Smooth 360° Aim Swipe ===
  const handleLookStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    lookTouchRef.current = { id: e.pointerId, lx: e.clientX, ly: e.clientY };
  };
  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = lookTouchRef.current;
    if (!t || t.id !== e.pointerId) return;
    const dx = e.clientX - t.lx;
    const dy = e.clientY - t.ly;
    t.lx = e.clientX;
    t.ly = e.clientY;
    yawDeltaRef.current -= dx * 0.0042;
    pitchDeltaRef.current -= dy * 0.0036;
  };
  const handleLookEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookTouchRef.current?.id === e.pointerId) {
      lookTouchRef.current = null;
    }
  };

  const hasNextLoc = locationId < 30;
  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 10);
    return `${m}:${String(s).padStart(2, '0')}.${ms}`;
  };

  return (
    <div
      data-testid="action-parkour-view"
      onPointerDownCapture={() => audioRef.current?.unlock()}
      className="fixed inset-0 z-20 overflow-hidden select-none bg-[#120826]"
    >
      {/* Full-viewport 3D WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Right-Side Smooth 360° Swipe Aim Layer (behind HUD buttons) */}
      {hud.phase === 'playing' && (
        <div
          onPointerDown={handleLookStart}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookEnd}
          onPointerCancel={handleLookEnd}
          className="absolute inset-y-0 right-0 w-[62%] z-10 touch-none"
          aria-hidden="true"
        />
      )}

      {/* Subtle subtle crosshair dot in 1P FPV */}
      {cameraMode === 'pov' && hud.phase === 'playing' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[rgba(255,255,255,0.65)] shadow-[0_0_8px_rgba(56,255,140,0.85)] z-20"
        />
      )}

      {/* Top HUD Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 p-2.5 sm:p-4 flex items-start justify-between gap-2">
        {/* Top-Left Location & Checkpoint Progress Card */}
        <div className="bg-[rgba(12,10,28,0.72)] backdrop-blur-md border border-[rgba(255,255,255,0.18)] rounded-2xl px-3 py-2 min-w-[165px] max-w-[260px] text-white shadow-[0_6px_24px_rgba(0,0,0,0.45)]">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold tracking-wide">
            <span className="truncate text-[#e9d5ff]">
              #{loc.id} {loc.name}
            </span>
            <span className="font-num text-[#38ff8c] shrink-0">{hud.progressPct}%</span>
          </div>

          {/* Progress Bar with 20/40/60/80 Checkpoint Pips */}
          <div className="relative h-2 w-full bg-[rgba(255,255,255,0.16)] rounded-full mt-1.5 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${hud.progressPct}%`,
                background: `linear-gradient(90deg, ${loc.crystalColor}, ${loc.goalColor})`,
              }}
            />
            {[20, 40, 60, 80].map((pct) => (
              <div
                key={pct}
                className="absolute top-0 bottom-0 w-0.5"
                style={{
                  left: `${pct}%`,
                  backgroundColor: hud.reachedPcts.includes(pct)
                    ? '#4dff88'
                    : 'rgba(255,255,255,0.55)',
                }}
              />
            ))}
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bold">
            <span className="text-[#5cffc8]">◆ {hud.crystals}</span>
            <span className="flex items-center gap-1 text-[#fde047]">
              <GoldCoinIcon className="w-3.5 h-3.5" />+{hud.coins}
            </span>
            <span className="font-num text-[#e2e8f0]">{formatTime(hud.elapsed)}</span>
          </div>
        </div>

        {/* Top-Right Compact Controls: Cam (ALL 3 MODES!), Auto-Sprint, Audio, Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="camera-toggle-btn"
            onClick={handleToggleCamera}
            className={`cursor-pointer border rounded-xl px-2.5 py-1.5 flex items-center gap-1 text-xs font-bold backdrop-blur-md transition-colors ${
              cameraMode === 'pov'
                ? 'bg-[#facc15] text-[#0f172a] border-[#fef08a]'
                : 'bg-[rgba(15,18,38,0.76)] text-white border-[rgba(255,255,255,0.28)] hover:bg-[rgba(30,36,68,0.9)]'
            }`}
          >
            <CameraIcon className="w-3.5 h-3.5" />
            <span className="whitespace-nowrap">
              {cameraMode === 'pov' ? '1P FPV' : cameraMode === 'close' ? 'Cam 1' : 'Cam 2'}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="auto-sprint-btn"
            onClick={() => setAutoSprint((p) => !p)}
            className={`cursor-pointer border rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold backdrop-blur-md transition-colors ${
              autoSprint
                ? 'bg-[rgba(16,185,129,0.85)] text-[#052e16] border-[#6ee7b7]'
                : 'bg-[rgba(15,18,38,0.76)] text-[#cbd5e1] border-[rgba(255,255,255,0.24)]'
            }`}
          >
            {autoSprint ? 'AUTO ON' : 'AUTO OFF'}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={onToggleAudio}
            aria-label="Toggle audio"
            className="cursor-pointer bg-[rgba(15,18,38,0.76)] backdrop-blur-md border border-[rgba(255,255,255,0.24)] text-white rounded-xl p-1.5"
          >
            <AudioIcon muted={audioSettings.muted} waveColor="#ffffff" className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={() => setPaused((p) => !p)}
            aria-label="Pause"
            className="cursor-pointer bg-[rgba(15,18,38,0.76)] backdrop-blur-md border border-[rgba(255,255,255,0.24)] text-white rounded-xl p-1.5"
          >
            <PauseIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Parkour Action Callout Banner */}
      {hud.callout && hud.phase === 'playing' && (
        <div className="pointer-events-none fixed left-1/2 top-20 sm:top-24 -translate-x-1/2 z-30">
          <div className="px-4 py-1.5 rounded-full bg-[rgba(12,10,30,0.8)] backdrop-blur-md border border-[#38ff8c] font-display text-xs sm:text-sm font-extrabold tracking-wide text-[#5cffb0] shadow-[0_0_24px_rgba(56,255,140,0.4)] whitespace-nowrap">
            {hud.callout}
          </div>
        </div>
      )}

      {/* Glassmorphic Mobile & Touch Controls */}
      {hud.phase === 'playing' && showOnScreenButtons && (
        <>
          {/* Left Joystick */}
          <div
            data-testid="parkour-joystick"
            onPointerDown={handleJoyStart}
            onPointerMove={handleJoyMove}
            onPointerUp={handleJoyEnd}
            onPointerCancel={handleJoyEnd}
            className="fixed left-4 bottom-5 sm:left-6 sm:bottom-6 z-30 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[rgba(12,10,30,0.46)] backdrop-blur-md border-2 border-[rgba(255,255,255,0.28)] touch-none flex items-center justify-center shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
          >
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-b from-[rgba(255,255,255,0.85)] to-[rgba(196,181,253,0.7)] border border-white shadow-[0_2px_10px_rgba(0,0,0,0.45)] pointer-events-none"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Bottom-Right Big Responsive JUMP & SLIDE Buttons */}
          <div className="fixed right-4 bottom-5 sm:right-6 sm:bottom-6 z-30 flex items-end gap-3">
            <button
              type="button"
              data-testid="parkour-slide-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                audioRef.current?.unlock();
                slideBtnHeldRef.current = true;
                pendingSlideRef.current = true;
              }}
              onPointerUp={() => {
                slideBtnHeldRef.current = false;
              }}
              onPointerLeave={() => {
                slideBtnHeldRef.current = false;
              }}
              onPointerCancel={() => {
                slideBtnHeldRef.current = false;
              }}
              className="cursor-pointer w-20 h-16 sm:w-24 sm:h-20 rounded-2xl bg-[rgba(234,88,12,0.72)] hover:bg-[rgba(249,115,22,0.86)] active:scale-95 backdrop-blur-md border-2 border-[#fdba74] text-white font-display text-sm sm:text-base font-extrabold tracking-wide shadow-[0_8px_24px_rgba(234,88,12,0.45)] touch-none"
            >
              SLIDE
            </button>
            <button
              type="button"
              data-testid="parkour-jump-btn"
              onPointerDown={(e) => {
                e.preventDefault();
                audioRef.current?.unlock();
                pendingJumpRef.current = true;
              }}
              className={`cursor-pointer w-24 h-20 sm:w-28 sm:h-24 rounded-2xl active:scale-95 backdrop-blur-md border-2 font-display text-sm sm:text-base font-extrabold tracking-wide shadow-[0_8px_28px_rgba(16,185,129,0.5)] touch-none flex flex-col items-center justify-center leading-tight transition-colors ${
                hud.wallRunning !== 'none'
                  ? 'bg-[rgba(250,204,21,0.88)] border-[#fef08a] text-[#422006]'
                  : !hud.grounded && hud.jumpsUsed < 2
                    ? 'bg-[rgba(56,189,248,0.86)] border-[#bae6fd] text-[#082f49]'
                    : 'bg-[rgba(16,185,129,0.8)] hover:bg-[rgba(52,211,153,0.92)] border-[#6ee7b7] text-[#052e16]'
              }`}
            >
              <span>
                {hud.wallRunning !== 'none'
                  ? 'WALL'
                  : !hud.grounded && hud.jumpsUsed < 2
                    ? '2x'
                    : 'JUMP'}
              </span>
              {hud.wallRunning !== 'none' && <span className="text-xs">JUMP!</span>}
              {hud.wallRunning === 'none' && !hud.grounded && hud.jumpsUsed < 2 && (
                <span className="text-xs">JUMP</span>
              )}
            </button>
          </div>
        </>
      )}

      {/* Subtle PC Key Hint */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none hidden sm:flex fixed left-1/2 bottom-2.5 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-[rgba(10,8,24,0.5)] backdrop-blur-sm border border-[rgba(255,255,255,0.12)] text-[10px] font-semibold text-[#e2e8f0] gap-3">
          <span>WASD Move</span>
          <span>SPACE Jump / Wall-Jump</span>
          <span>C / SHIFT Slide</span>
          <span>Q/E or Drag Look</span>
          <span>V Camera</span>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && hud.phase !== 'victory' && (
        <div className="fixed inset-0 z-40 bg-[rgba(8,5,20,0.72)] backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[rgba(18,14,38,0.95)] border border-[rgba(196,181,253,0.45)] rounded-3xl p-5 text-white text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold mb-1">PAUSED</h2>
            <p className="text-xs text-[#c4b5fd] mb-5">
              #{loc.id} · {loc.name}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="cursor-pointer w-full py-2.5 rounded-2xl bg-[#10b981] hover:bg-[#34d399] text-[#052e16] font-display font-extrabold"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="cursor-pointer w-full py-2.5 rounded-2xl bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.2)] font-display font-bold"
              >
                RESTART COURSE
              </button>
              <button
                type="button"
                onClick={onOpenLocationsModal}
                className="cursor-pointer w-full py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#8b5cf6] font-display font-bold"
              >
                LOCATIONS (1–30)
              </button>
              <button
                type="button"
                onClick={onExitToLobby}
                className="cursor-pointer w-full py-2.5 rounded-2xl bg-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.16)] font-display font-bold text-[#cbd5e1]"
              >
                HOME
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Overlay */}
      {hud.phase === 'victory' && (
        <div
          data-testid="action-parkour-victory"
          className="fixed inset-0 z-40 bg-[rgba(8,5,20,0.76)] backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[rgba(18,14,42,0.96)] border-2 border-[#facc15] rounded-3xl p-6 text-white text-center shadow-[0_0_50px_rgba(250,204,21,0.32)]">
            <div className="text-4xl mb-1">🏆</div>
            <h2 className="font-display text-2xl font-extrabold text-[#fde047]">
              COURSE CLEARED!
            </h2>
            <p className="text-xs text-[#c4b5fd] mb-4">
              #{loc.id} · {loc.name}
            </p>
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="bg-[rgba(255,255,255,0.06)] rounded-2xl p-2.5">
                <div className="text-[10px] text-[#cbd5e1] uppercase font-bold">Time</div>
                <div className="font-num text-base font-extrabold">{formatTime(hud.elapsed)}</div>
              </div>
              <div className="bg-[rgba(255,255,255,0.06)] rounded-2xl p-2.5">
                <div className="text-[10px] text-[#cbd5e1] uppercase font-bold">Crystals</div>
                <div className="font-num text-base font-extrabold text-[#4dffbf]">
                  ◆ {hud.crystals}
                </div>
              </div>
              <div className="bg-[rgba(255,255,255,0.06)] rounded-2xl p-2.5">
                <div className="text-[10px] text-[#cbd5e1] uppercase font-bold">Coins</div>
                <div className="font-num text-base font-extrabold text-[#fde047]">
                  +{hud.coins}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              {hasNextLoc && (
                <button
                  type="button"
                  onClick={() => onSelectLocation(locationId + 1)}
                  className="cursor-pointer w-full py-3 rounded-2xl bg-gradient-to-r from-[#10b981] to-[#22d3ee] text-[#052e16] font-display text-base font-extrabold"
                >
                  NEXT LOCATION (#{locationId + 1})
                </button>
              )}
              <button
                type="button"
                onClick={handleRestart}
                className="cursor-pointer w-full py-2.5 rounded-2xl bg-[rgba(255,255,255,0.12)] hover:bg-[rgba(255,255,255,0.22)] font-display font-bold"
              >
                PLAY AGAIN
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onOpenLocationsModal}
                  className="cursor-pointer py-2.5 rounded-2xl bg-[#7c3aed] hover:bg-[#8b5cf6] font-display text-sm font-bold"
                >
                  LOCATIONS
                </button>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="cursor-pointer py-2.5 rounded-2xl bg-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.16)] font-display text-sm font-bold"
                >
                  HOME
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
