import * as THREE from 'three';
import type { ParkourLocationConfig } from './locationsData';
import type { ActionParkourState } from './physics';

export interface FirstPersonParkourRig {
  root: THREE.Group;
  update: (state: ActionParkourState, dt: number, elapsed: number) => void;
  dispose: () => void;
}

function createBracerTexture(baseHex: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven carbon-leather micro grain
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < 256; y += 16) {
    for (let x = (y % 32 === 0 ? 0 : 8); x < 256; x += 16) {
      ctx.fillRect(x, y, 7, 7);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 256; y += 32) {
    ctx.fillRect(0, y, 256, 3);
  }
  // Engraved glowing energy seam
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, 68);
  ctx.lineTo(96, 68);
  ctx.lineTo(128, 100);
  ctx.lineTo(256, 100);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 188);
  ctx.lineTo(96, 188);
  ctx.lineTo(128, 156);
  ctx.lineTo(256, 156);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * AAA First-Person Parkour Limbs Rig:
 * - Shows ONLY sculpted matte-white arms, textured fantasy bracers, and fingerless tactical gloves
 *   while idle, sprinting, jumping, double-jumping, and wall-running (clean unobstructed center view!).
 * - Smoothly reveals stylized 3D boots/legs stretching forward ONLY during SLIDE under low beams!
 */
export function createFirstPersonParkourRig(loc: ParkourLocationConfig): FirstPersonParkourRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const makeMat = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(params);
    materials.push(m);
    return m;
  };

  const bracerTex = createBracerTexture(loc.bracerColor, loc.gloveAccent);
  textures.push(bracerTex);

  const skinWhiteMat = makeMat({
    color: 0xf6f8fc,
    roughness: 0.36,
    metalness: 0.05,
  });
  const jointMat = makeMat({
    color: 0xd5deeb,
    roughness: 0.42,
    metalness: 0.08,
  });
  const bracerMat = makeMat({
    map: bracerTex,
    roughness: 0.34,
    metalness: 0.52,
  });
  const accentMat = makeMat({
    color: new THREE.Color(loc.gloveAccent),
    emissive: new THREE.Color(loc.gloveAccent),
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.4,
  });
  const gloveMat = makeMat({
    color: 0x1b1f2c,
    roughness: 0.58,
    metalness: 0.14,
  });
  const bootMat = makeMat({
    color: 0x202536,
    roughness: 0.52,
    metalness: 0.24,
  });
  const bootSoleMat = makeMat({
    color: 0x10131d,
    roughness: 0.88,
    metalness: 0.08,
  });

  const root = new THREE.Group();

  const buildArm = (side: -1 | 1) => {
    const g = new THREE.Group();

    // Sleek tapered sculpted matte-white forearm (extends seamlessly behind camera edge)
    const forearm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 0.62, 16)),
      skinWhiteMat,
    );
    forearm.rotation.x = Math.PI / 2;
    forearm.position.set(0, 0, 0.22);
    g.add(forearm);

    // Tapered metallic fantasy bracer with procedural hex/rune detail
    const bracer = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.044, 0.051, 0.18, 16)),
      bracerMat,
    );
    bracer.rotation.x = Math.PI / 2;
    bracer.position.set(0, 0, 0.055);
    g.add(bracer);

    // Slimmer crisp glowing energy trim rings
    const ringFront = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.045, 0.0045, 8, 20)),
      accentMat,
    );
    ringFront.position.set(0, 0, -0.032);
    g.add(ringFront);

    const ringBack = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.051, 0.0045, 8, 20)),
      accentMat,
    );
    ringBack.position.set(0, 0, 0.145);
    g.add(ringBack);

    // Dorsal energy ridge along top of bracer
    const ridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.012, 0.01, 0.165)),
      accentMat,
    );
    ridge.position.set(0, 0.048, 0.055);
    g.add(ridge);

    // Smooth wrist ball joint
    const wrist = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.036, 12, 10)),
      jointMat,
    );
    wrist.position.set(0, 0, -0.048);
    g.add(wrist);

    // Contoured tactical fingerless glove palm
    const palm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.034, 0.058, 8, 12)),
      gloveMat,
    );
    palm.rotation.x = Math.PI / 2;
    palm.scale.set(1.12, 1.0, 0.68);
    palm.position.set(0, -0.002, -0.105);
    g.add(palm);

    // Sleek slim knuckle guard accent
    const knuckle = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.006, 0.054, 6, 8)),
      accentMat,
    );
    knuckle.rotation.z = Math.PI / 2;
    knuckle.position.set(0, 0.02, -0.128);
    g.add(knuckle);

    // Articulated curled fingers (exposed matte-white fingertips!)
    const fingers: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const fx = (i - 1.5) * 0.018;
      const len = i === 1 || i === 2 ? 0.052 : 0.045;
      const finger = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.0095, len, 6, 8)),
        skinWhiteMat,
      );
      finger.position.set(fx, -0.008, -0.168 + Math.abs(i - 1.5) * 0.006);
      finger.rotation.x = 0.72;
      g.add(finger);
      fingers.push(finger);
    }

    // Opposable thumb
    const thumb = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.013, 0.044, 6, 8)),
      skinWhiteMat,
    );
    thumb.position.set(-side * 0.044, 0.005, -0.115);
    thumb.rotation.set(0.38, 0, side * 0.56);
    g.add(thumb);

    return { group: g, fingers };
  };

  const buildLeg = () => {
    const g = new THREE.Group();

    const shin = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.046, 0.058, 0.64, 14)),
      skinWhiteMat,
    );
    shin.rotation.x = Math.PI / 2;
    shin.position.set(0, 0, 0.24);
    g.add(shin);

    const guard = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.054, 0.14, 8, 12)),
      bracerMat,
    );
    guard.rotation.x = Math.PI / 2;
    guard.scale.set(1.12, 1.0, 0.86);
    guard.position.set(0, 0.032, 0.06);
    g.add(guard);

    const guardTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.116, 0.012, 0.022)),
      accentMat,
    );
    guardTrim.position.set(0, 0.078, 0.01);
    g.add(guardTrim);

    const bootUpper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.064, 0.14, 8, 12)),
      bootMat,
    );
    bootUpper.rotation.x = Math.PI / 2;
    bootUpper.position.set(0, 0.006, -0.15);
    g.add(bootUpper);

    const sole = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.132, 0.028, 0.30)),
      bootSoleMat,
    );
    sole.position.set(0, -0.058, -0.15);
    g.add(sole);

    return g;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg();
  const rightLeg = buildLeg();
  // Legs start strictly hidden so running/jumping shows ONLY sleek parkour hands!
  leftLeg.visible = false;
  rightLeg.visible = false;

  root.add(leftArm.group, rightArm.group, leftLeg, rightLeg);

  let stridePhase = 0;
  let slideBlend = 0;
  let initialized = false;
  let lx = -0.32, ly = -0.36, lz = -0.42, lrx = 0.22, lry = -0.18, lrz = 0.14;
  let rx = 0.32, ry = -0.36, rz = -0.42, rrx = 0.22, rry = 0.18, rrz = -0.14;
  let llx = -0.20, lly = -0.78, llz = -0.50, llrx = 0.45, llrz = 0.12;
  let rlx = 0.14, rly = -0.78, rlz = -0.50, rlrx = 0.35, rlrz = -0.06;

  return {
    root,
    update(state: ActionParkourState, dt: number, elapsed: number) {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
      const speedRatio = Math.max(0.45, state.speed / 14.5);
      if (state.phase === 'playing') {
        stridePhase += safeDt * (state.grounded || state.wallRunSide !== 'none' ? 11.2 * speedRatio : 3.2);
      }

      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);
      const running = state.grounded && state.speed > 2.0 && !state.isSliding;
      const airborne = !state.grounded && state.wallRunSide === 'none';
      const wrLeft = state.wallRunSide === 'left';
      const wrRight = state.wallRunSide === 'right';

      // Athletic parkour default framing — low & wide so center 80% track view is crystal-clear!
      let tLx = -0.32, tLy = -0.35, tLz = -0.42, tLrx = 0.22, tLry = -0.18, tLrz = 0.14;
      let tRx = 0.32, tRy = -0.35, tRz = -0.42, tRrx = 0.22, tRry = 0.18, tRrz = -0.14;
      let fingerCurl = 0.78;

      if (wrLeft) {
        // Left hand opens flat pressing firmly against the vertical wall!
        tLx = -0.39; tLy = 0.03 + Math.sin(elapsed * 14) * 0.018; tLz = -0.48;
        tLrx = -0.08; tLry = 0.42; tLrz = 0.56;
        // Right arm sweeps out for crisp balance
        tRx = 0.35; tRy = -0.28 + Math.cos(elapsed * 14) * 0.025; tRz = -0.42;
        tRrx = 0.34; tRry = -0.12; tRrz = -0.36;
        fingerCurl = 0.25;
      } else if (wrRight) {
        tRx = 0.39; tRy = 0.03 + Math.sin(elapsed * 14) * 0.018; tRz = -0.48;
        tRrx = -0.08; tRry = -0.42; tRrz = -0.56;
        tLx = -0.35; tLy = -0.28 + Math.cos(elapsed * 14) * 0.025; tLz = -0.42;
        tLrx = 0.34; tLry = 0.12; tLrz = 0.36;
        fingerCurl = 0.25;
      } else if (state.isSliding) {
        // Low wide slide balance
        tLx = -0.38; tLy = -0.20; tLz = -0.46; tLrx = -0.12; tLry = -0.28; tLrz = 0.36;
        tRx = 0.38; tRy = -0.26; tRz = -0.44; tRrx = 0.14; tRry = 0.30; tRrz = -0.38;
        fingerCurl = 0.45;
      } else if (airborne) {
        // Dynamic upward lift on ascent, braces downward as landing approaches!
        const lift = Math.max(-0.08, Math.min(0.14, state.vy * 0.014));
        const tuck = Math.max(0, Math.min(0.12, -state.vy * 0.009));
        tLx = -0.34; tLy = -0.24 + lift - tuck; tLz = -0.48;
        tLrx = 0.38 - lift * 1.4; tLry = -0.14; tLrz = 0.22;
        tRx = 0.34; tRy = -0.25 + lift - tuck; tRz = -0.48;
        tRrx = 0.36 - lift * 1.4; tRry = 0.14; tRrz = -0.22;
        fingerCurl = state.vy > 1.5 ? 0.55 : 0.32;
      } else if (running) {
        const boost = state.boostTimer > 0 ? 1.24 : 1.0;
        tLx = -0.31; tLy = -0.34 + Math.abs(c) * 0.048 * boost; tLz = -0.42 - s * 0.115 * boost;
        tLrx = 0.22 + s * 0.36 * boost; tLry = -0.16; tLrz = 0.15;
        tRx = 0.31; tRy = -0.34 + Math.abs(s) * 0.048 * boost; tRz = -0.42 + s * 0.115 * boost;
        tRrx = 0.22 - s * 0.36 * boost; tRry = 0.16; tRrz = -0.15;
        fingerCurl = 0.88;
      } else {
        const breath = Math.sin(elapsed * 2.4) * 0.01;
        tLy = -0.36 + breath;
        tRy = -0.36 - breath;
      }

      // Smooth landing dip recovery applied to both arms for weighty AAA feel
      const dip = state.landingDip * 0.55;
      tLy -= dip;
      tRy -= dip;

      const alpha = initialized ? 1 - Math.exp(-16 * safeDt) : 1;
      initialized = true;

      lx += (tLx - lx) * alpha; ly += (tLy - ly) * alpha; lz += (tLz - lz) * alpha;
      lrx += (tLrx - lrx) * alpha; lry += (tLry - lry) * alpha; lrz += (tLrz - lrz) * alpha;
      rx += (tRx - rx) * alpha; ry += (tRy - ry) * alpha; rz += (tRz - rz) * alpha;
      rrx += (tRrx - rrx) * alpha; rry += (tRry - rry) * alpha; rrz += (tRrz - rrz) * alpha;

      leftArm.group.position.set(lx, ly, lz);
      leftArm.group.rotation.set(lrx, lry, lrz);
      rightArm.group.position.set(rx, ry, rz);
      rightArm.group.rotation.set(rrx, rry, rrz);

      for (let i = 0; i < 4; i++) {
        leftArm.fingers[i].rotation.x = fingerCurl;
        rightArm.fingers[i].rotation.x = fingerCurl;
      }

      // === LEGS: STRICTLY HIDDEN during idle/run/jump/wall-run; shown cleanly ONLY during SLIDE! ===
      const targetSlideBlend = state.isSliding ? 1 : 0;
      slideBlend += (targetSlideBlend - slideBlend) * (1 - Math.exp(-14 * safeDt));
      const showLegs = slideBlend > 0.04;
      leftLeg.visible = showLegs;
      rightLeg.visible = showLegs;

      if (showLegs) {
        const tRLx = 0.13;
        const tRLy = THREE.MathUtils.lerp(-0.85, -0.22 + Math.sin(elapsed * 24) * 0.01, slideBlend);
        const tRLz = THREE.MathUtils.lerp(-0.42, -0.78, slideBlend);
        const tRLrx = THREE.MathUtils.lerp(0.45, 0.14, slideBlend);
        const tRLrz = -0.06;

        const tLLx = -0.19;
        const tLLy = THREE.MathUtils.lerp(-0.85, -0.34, slideBlend);
        const tLLz = THREE.MathUtils.lerp(-0.42, -0.62, slideBlend);
        const tLLrx = THREE.MathUtils.lerp(0.50, 0.34, slideBlend);
        const tLLrz = 0.12;

        llx += (tLLx - llx) * alpha; lly += (tLLy - lly) * alpha; llz += (tLLz - llz) * alpha;
        llrx += (tLLrx - llrx) * alpha; llrz += (tLLrz - llrz) * alpha;
        rlx += (tRLx - rlx) * alpha; rly += (tRLy - rly) * alpha; rlz += (tRLz - rlz) * alpha;
        rlrx += (tRLrx - rlrx) * alpha; rlrz += (tRLrz - rlrz) * alpha;

        leftLeg.position.set(llx, lly, llz);
        leftLeg.rotation.set(llrx, 0, llrz);
        rightLeg.position.set(rlx, rly, rlz);
        rightLeg.rotation.set(rlrx, 0, rlrz);
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
