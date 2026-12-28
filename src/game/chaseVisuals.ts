import * as THREE from 'three';
import {
  getSoloChaseWorld,
  type ChaserVisualTheme,
  type SoloChaseWorldDef,
} from './soloChaseWorlds';
import { attachStickmanFacialFeatures, attachStickmanHair } from './stickmanFace';
import type { GamePhase, ParkourChaseState, RunnerState } from './types';

export interface GoldenRelicHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export interface PursuerMotionCallbacks {
  onFootstep?: (side: 'left' | 'right', proximity01: number) => void;
}

export interface PursuerRigHandle {
  root: THREE.Group;
  rightHandMount: THREE.Group;
  update: (
    chase: ParkourChaseState,
    phase: GamePhase,
    dt: number,
    elapsed: number,
  ) => void;
  dispose: () => void;
}

export interface PovHandsRigHandle {
  root: THREE.Group;
  update: (
    runner: RunnerState,
    chase: ParkourChaseState | undefined,
    phase: GamePhase,
    dt: number,
    elapsed: number,
  ) => void;
  dispose: () => void;
}

/**
 * Grounded 3D snatched item prop themed to the active world (Smartphone, Car Keys,
 * Smart Watch, Action Cam, Golden Sneaker, Brass Compass, etc.) with crisp golden glow.
 */
export function createGoldenRelicProp(
  scale = 1.0,
  worldDef?: SoloChaseWorldDef,
): GoldenRelicHandle {
  const def = worldDef ?? getSoloChaseWorld(1);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: def.snatchPrimaryColor,
      emissive: def.snatchPrimaryColor,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.65,
    }),
  );
  const glowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: def.snatchGlowColor,
      emissive: def.snatchGlowColor,
      emissiveIntensity: 0.95,
      roughness: 0.14,
      metalness: 0.2,
    }),
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.88,
    }),
  );
  const darkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.22,
      metalness: 0.72,
    }),
  );
  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const shape = def.snatchShape;
  if (shape === 'phone' || shape === 'pass' || shape === 'ticket' || shape === 'cartridge') {
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.21, 0.022)), primaryMat);
    body.castShadow = true;
    group.add(body);
    const screen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.092, 0.18, 0.008)), glowMat);
    screen.position.set(0, 0, 0.012);
    group.add(screen);
    const camBump = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.052, 0.01)), darkMat);
    camBump.position.set(-0.02, 0.06, -0.014);
    group.add(camBump);
  } else if (shape === 'camera' || shape === 'remote' || shape === 'battery') {
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.08)), primaryMat);
    body.castShadow = true;
    group.add(body);
    const lens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.046, 0.05, 12)), darkMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.02, 0, 0.052);
    group.add(lens);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.044, 0.009, 6, 14)), glowMat);
    ring.position.set(0.02, 0, 0.072);
    group.add(ring);
  } else if (shape === 'watch' || shape === 'compass' || shape === 'lens' || shape === 'frisbee') {
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.032, 16)), primaryMat);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    group.add(disc);
    const face = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.038, 16)), glowMat);
    face.rotation.x = Math.PI / 2;
    group.add(face);
    if (shape === 'watch') {
      const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.24, 0.016)), darkMat);
      group.add(strap);
    }
  } else if (shape === 'trophy' || shape === 'goblet' || shape === 'crown') {
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.052, 0.15, 12)), goldTrimMat);
    cup.position.y = 0.04;
    cup.castShadow = true;
    group.add(cup);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.078, 0.06, 12)), primaryMat);
    base.position.y = -0.07;
    group.add(base);
    const jewel = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), glowMat);
    jewel.position.set(0, 0.05, 0.075);
    group.add(jewel);
  } else if (shape === 'gem' || shape === 'orb' || shape === 'egg' || shape === 'nugget') {
    const gem = new THREE.Mesh(
      trackGeo(shape === 'orb' || shape === 'egg' ? new THREE.SphereGeometry(0.095, 12, 10) : new THREE.OctahedronGeometry(0.11, 0)),
      primaryMat,
    );
    gem.scale.set(1, shape === 'egg' ? 1.25 : 1.15, 1);
    gem.castShadow = true;
    group.add(gem);
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.065, 0)), glowMat);
    group.add(core);
  } else if (shape === 'keys' || shape === 'tube' || shape === 'flute' || shape === 'umbrella' || shape === 'mic') {
    const shaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.26, 10)), primaryMat);
    shaft.castShadow = true;
    group.add(shaft);
    const top = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 10, 8)), glowMat);
    top.position.y = 0.13;
    group.add(top);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.048, 0.012, 6, 12)), goldTrimMat);
    ring.position.y = -0.09;
    group.add(ring);
  } else {
    // Sneaker, Headphones, Lantern, Bear, Flower, Fan, Croissant, Gear, Visor, Mask, Shell, Feather
    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.1)), primaryMat);
    core.castShadow = true;
    group.add(core);
    const accent = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), glowMat);
    accent.position.set(0, 0.05, 0.04);
    group.add(accent);
    const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.085, 0.015, 6, 12)), goldTrimMat);
    group.add(trim);
  }

  // Subtle golden halo ring so snatched item reads cleanly in motion
  const halo = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.135, 0.16, 20)), haloMat);
  group.add(halo);

  return {
    group,
    update(elapsed: number) {
      const pulse = 0.88 + Math.sin(elapsed * 7.2) * 0.2;
      glowMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 5.8) * 0.28;
      halo.rotation.z = elapsed * 2.1;
      halo.scale.setScalar(0.94 + Math.sin(elapsed * 4.8) * 0.1);
      haloMat.opacity = 0.22 + Math.sin(elapsed * 4.8) * 0.12;
      goldTrimMat.emissiveIntensity = 0.3 * pulse;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Everyday Civilian Pursuer character for Solo Parkour Challenge (e.g., World 1: Man in Bucket Hat).
 * Casual outdoor clothing (t-shirt, denim/athletic shorts or jeans, sneakers, civilian hats) —
 * ZERO police uniforms, ZERO hi-vis vests, ZERO badges or batons.
 */
export function createPursuerRig(
  contactShadowTex: THREE.Texture,
  callbacks?: PursuerMotionCallbacks,
  themeOverride?: ChaserVisualTheme,
): PursuerRigHandle {
  const theme = themeOverride ?? getSoloChaseWorld(1).chaserTheme;
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const makeMat = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(params);
    materials.push(m);
    return m;
  };

  // Matte-white 172cm stickman body + soft silver-white rounded joints
  const bodyWhiteMat = makeMat({ color: 0xf6f8fb, roughness: 0.42, metalness: 0.04 });
  const jointMat = makeMat({ color: 0xdce3ec, roughness: 0.46, metalness: 0.08 });
  const shirtMat = makeMat({ color: theme.shirtColor, roughness: 0.65, metalness: 0.04 });
  const pantsMat = makeMat({ color: theme.pantsColor, roughness: 0.72, metalness: 0.04 });
  const skinMat = bodyWhiteMat;
  const hairMat = makeMat({ color: theme.hairColor, roughness: 0.66, metalness: 0.05 });
  const hatMat = makeMat({ color: theme.headgearColor, roughness: 0.78, metalness: 0.03 });
  const hatBandMat = makeMat({
    color: new THREE.Color(theme.headgearColor).multiplyScalar(0.72),
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = makeMat({ color: theme.shoeColor, roughness: 0.72, metalness: 0.06 });
  const whiteMat = makeMat({ color: 0xf1f5f9, roughness: 0.78, metalness: 0.02 });
  const darkMat = makeMat({ color: 0x1e293b, roughness: 0.5, metalness: 0.08 });
  const alertRedMat = makeMat({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.05,
  });

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  // Exact 172cm (1.72m) adult human proportion (no bulky scaling)
  bodyPivot.scale.set(1.0, 1.0, 1.0);
  root.add(bodyPivot);

  // Pelvis / Waist Ball (0.88m)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.88, 0);
  bodyPivot.add(pelvisGroup);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.068, 0.11, 6, 12)),
    bodyWhiteMat,
  );
  pelvisMesh.rotation.z = Math.PI / 2;
  pelvisMesh.scale.set(1.0, 1.0, 0.78);
  pelvisMesh.castShadow = true;
  pelvisGroup.add(pelvisMesh);

  const waistBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.076, 0.074, 0.044, 12)),
    pantsMat,
  );
  waistBand.scale.set(1.38, 1.0, 0.82);
  waistBand.position.set(0, 0.04, 0);
  pelvisGroup.add(waistBand);

  // Slender Stickman Torso (0.92m -> 1.40m)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.92, 0);
  bodyPivot.add(torsoGroup);

  const spineCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.068, 0.058, 0.24, 12)),
    bodyWhiteMat,
  );
  spineCore.scale.set(1.2, 1.0, 0.84);
  spineCore.position.set(0, 0.12, 0);
  spineCore.castShadow = true;
  torsoGroup.add(spineCore);

  const upperChest = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.09, 0.15, 6, 12)),
    bodyWhiteMat,
  );
  upperChest.scale.set(1.34, 1.0, 0.74);
  upperChest.position.set(0, 0.34, 0);
  upperChest.castShadow = true;
  torsoGroup.add(upperChest);

  const collarBar = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.036, 0.32, 5, 10)),
    bodyWhiteMat,
  );
  collarBar.rotation.z = Math.PI / 2;
  collarBar.position.set(0, 0.43, 0);
  collarBar.castShadow = true;
  torsoGroup.add(collarBar);

  // Subtle world-colored chest sash so each chaser remains distinct
  const chestBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 0.1, 0.068, 12)),
    shirtMat,
  );
  chestBand.scale.set(1.06, 1.0, 0.68);
  chestBand.position.set(0, 0.355, 0);
  torsoGroup.add(chestBand);

  // Brief exclamation alert shown ONLY during the 1.5s snatch shout intro
  const alertGroup = new THREE.Group();
  alertGroup.position.set(0, 1.02, 0);
  alertGroup.visible = false;
  const exBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.22, 0.072)), alertRedMat);
  exBar.position.set(0, 0.12, 0);
  const exDot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.075, 0.075)), alertRedMat);
  exDot.position.set(0, -0.05, 0);
  alertGroup.add(exBar, exDot);
  torsoGroup.add(alertGroup);

  // Neck, White 172cm Sculpted Head, Full Face & Sculpted Hair (world crown = 1.72m!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.48, 0);
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.11, 10)), bodyWhiteMat);
  neck.position.set(0, 0.055, 0);
  headGroup.add(neck);

  const headRadius = 0.098;
  const headCenterY = 0.21;
  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(headRadius, 18, 16)), bodyWhiteMat);
  cranium.scale.set(0.95, 1.12, 1.03);
  cranium.position.set(0, headCenterY, 0);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Full sculpted face (eyes, irises, pupils, lashes, angry/determined eyebrows, nose, ears, shout mouth)
  attachStickmanFacialFeatures(headGroup, headCenterY, bodyWhiteMat, trackGeo, makeMat, {
    hairColor: theme.hairColor,
    irisColor: 0x1e293b,
    browTilt: -0.24,
    mouthStyle: 'shout',
    headRadius,
  });

  // Full sculpted human hair peeking cleanly beneath every civilian hat
  attachStickmanHair(headGroup, headCenterY, hairMat, trackGeo, headRadius, true);

  // Sculpted Everyday Civilian Headgear — wrapped to fit the 172cm (r=0.098) skull snugly above eyes & brows
  const hatScale = 0.74;
  const hatAnchor = new THREE.Group();
  hatAnchor.position.set(0, headCenterY + 0.015, 0);
  hatAnchor.scale.setScalar(hatScale);
  const hatGroup = new THREE.Group();
  hatGroup.position.y = -0.19;
  hatAnchor.add(hatGroup);
  headGroup.add(hatAnchor);

  switch (theme.headgear) {
    case 'bucket_hat': {
      const crown = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.118, 0.145, 0.125, 16)),
        hatMat,
      );
      crown.position.set(0, 0.31, 0.0);
      crown.castShadow = true;
      hatGroup.add(crown);

      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.147, 0.149, 0.025, 16)),
        hatBandMat,
      );
      band.position.set(0, 0.258, 0.0);
      hatGroup.add(band);

      const brim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.146, 0.228, 0.072, 20, 1, true)),
        hatMat,
      );
      brim.position.set(0, 0.232, 0.0);
      brim.castShadow = true;
      hatMat.side = THREE.DoubleSide;
      hatGroup.add(brim);
      break;
    }
    case 'sun_hat':
    case 'straw_hat':
    case 'cowboy_hat': {
      const crown = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.12, 16)),
        hatMat,
      );
      crown.position.set(0, 0.31, 0);
      crown.castShadow = true;
      hatGroup.add(crown);
      const brim = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.25, 0.018, 18)),
        hatMat,
      );
      brim.position.set(0, 0.255, 0);
      brim.castShadow = true;
      hatGroup.add(brim);
      const ribbon = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.144, 0.144, 0.026, 16)),
        hatBandMat,
      );
      ribbon.position.set(0, 0.27, 0);
      hatGroup.add(ribbon);
      break;
    }
    case 'baseball_cap':
    case 'visor_cap': {
      if (theme.headgear === 'baseball_cap') {
        const dome = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.148, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
          hatMat,
        );
        dome.position.set(0, 0.225, 0.005);
        dome.castShadow = true;
        hatGroup.add(dome);
      } else {
        const band = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.142, 0.022, 6, 16)),
          hatMat,
        );
        band.rotation.x = Math.PI / 2 - 0.1;
        band.position.set(0, 0.25, 0);
        hatGroup.add(band);
      }
      const bill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.02, 0.13)), hatMat);
      bill.position.set(0, 0.25, -0.14);
      bill.rotation.x = 0.14;
      bill.castShadow = true;
      hatGroup.add(bill);
      break;
    }
    case 'beanie': {
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        hatMat,
      );
      dome.position.set(0, 0.23, 0.008);
      dome.castShadow = true;
      hatGroup.add(dome);
      const cuff = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.142, 0.028, 6, 16)),
        hatBandMat,
      );
      cuff.rotation.x = Math.PI / 2 - 0.1;
      cuff.position.set(0, 0.235, 0.008);
      hatGroup.add(cuff);
      break;
    }
    case 'hard_hat': {
      const shell = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.156, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
        hatMat,
      );
      shell.position.set(0, 0.23, 0);
      shell.castShadow = true;
      hatGroup.add(shell);
      const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.24)), hatMat);
      ridge.position.set(0, 0.365, 0);
      hatGroup.add(ridge);
      const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.175, 0.18, 0.018, 16)), hatMat);
      rim.position.set(0, 0.238, -0.02);
      hatGroup.add(rim);
      break;
    }
    case 'bandana': {
      const tie = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.142, 0.026, 6, 16)),
        hatMat,
      );
      tie.rotation.x = Math.PI / 2 - 0.1;
      tie.position.set(0, 0.255, 0);
      hatGroup.add(tie);
      const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.11, 0.018)), hatMat);
      tail.position.set(0.03, 0.21, 0.15);
      tail.rotation.x = 0.25;
      hatGroup.add(tail);
      break;
    }
    case 'chef_hat': {
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 14)), whiteMat);
      band.position.set(0, 0.28, 0);
      hatGroup.add(band);
      const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), whiteMat);
      puff.position.set(0, 0.37, 0);
      puff.scale.set(1.05, 0.85, 1.05);
      puff.castShadow = true;
      hatGroup.add(puff);
      break;
    }
    case 'ponytail': {
      const pony = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.068, 0.3, 8)), hairMat);
      pony.rotation.x = Math.PI * 0.84;
      pony.position.set(0, 0.19, 0.18);
      pony.castShadow = true;
      hatGroup.add(pony);
      break;
    }
    case 'short_hair':
    default: {
      const topHair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.06, 0.14)), hairMat);
      topHair.position.set(0, 0.31, -0.02);
      hatGroup.add(topHair);
      break;
    }
  }

  // Slender Articulated White Stickman Arms (Shoulder 1.36m, length 0.59m)
  const jointBallGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 8));
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.029, 0.21, 5, 10));
  const forearmGeo = trackGeo(new THREE.CapsuleGeometry(0.025, 0.2, 5, 10));
  const handPalmGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 8));
  const wristBandGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.031, 0.04, 10));

  const buildCivilianArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.205, 0.43, 0);
    torsoGroup.add(shoulder);

    const shoulderJoint = new THREE.Mesh(jointBallGeo, jointMat);
    shoulderJoint.castShadow = true;
    shoulder.add(shoulderJoint);

    const upperArm = new THREE.Mesh(upperArmGeo, bodyWhiteMat);
    upperArm.position.set(0, -0.135, 0);
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.265, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(jointBallGeo, jointMat);
    elbowJoint.scale.setScalar(0.84);
    elbow.add(elbowJoint);

    const lower = new THREE.Mesh(forearmGeo, bodyWhiteMat);
    lower.position.set(0, -0.128, 0);
    lower.castShadow = true;
    elbow.add(lower);

    const wristBand = new THREE.Mesh(wristBandGeo, shirtMat);
    wristBand.position.set(0, -0.22, 0);
    elbow.add(wristBand);

    const wrist = new THREE.Group();
    wrist.position.set(0, -0.255, 0);
    elbow.add(wrist);

    const hand = new THREE.Mesh(handPalmGeo, bodyWhiteMat);
    hand.scale.set(0.82, 1.18, 0.65);
    hand.position.set(0, -0.032, 0);
    hand.castShadow = true;
    wrist.add(hand);

    return { shoulder, elbow, wrist };
  };

  const leftArm = buildCivilianArm(-1);
  const rightArm = buildCivilianArm(1);

  const rightHandMount = new THREE.Group();
  rightHandMount.position.set(0, -0.06, -0.045);
  rightArm.wrist.add(rightHandMount);

  // Slender Articulated White Stickman Legs (Hip 0.87m, Knee 0.47m, Ankle 0.07m, Sole 0.00m)
  const hipJointGeo = trackGeo(new THREE.SphereGeometry(0.044, 10, 8));
  const thighGeo = trackGeo(new THREE.CapsuleGeometry(0.039, 0.31, 6, 10));
  const kneeJointGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 8));
  const shinGeo = trackGeo(new THREE.CapsuleGeometry(0.032, 0.32, 6, 10));
  const ankleSockGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.034, 0.048, 10));
  const shoeUpperGeo = trackGeo(new THREE.CapsuleGeometry(0.04, 0.14, 6, 10));
  const soleGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.024, 0.22));

  const buildCivilianLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, 0.87, 0);
    bodyPivot.add(hip);

    const hipJoint = new THREE.Mesh(hipJointGeo, jointMat);
    hip.add(hipJoint);

    const thigh = new THREE.Mesh(thighGeo, bodyWhiteMat);
    thigh.position.set(0, -0.195, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    hip.add(knee);

    const kneeJoint = new THREE.Mesh(kneeJointGeo, jointMat);
    kneeJoint.castShadow = true;
    knee.add(kneeJoint);

    const shin = new THREE.Mesh(shinGeo, bodyWhiteMat);
    shin.position.set(0, -0.195, 0);
    shin.castShadow = true;
    knee.add(shin);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.4, 0);
    knee.add(ankle);

    const sock = new THREE.Mesh(ankleSockGeo, shirtMat);
    sock.position.set(0, 0.024, 0);
    ankle.add(sock);

    const shoe = new THREE.Mesh(shoeUpperGeo, shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(1.06, 1.0, 0.78);
    shoe.position.set(0, -0.028, -0.044);
    shoe.castShadow = true;
    ankle.add(shoe);

    const sole = new THREE.Mesh(soleGeo, bodyWhiteMat);
    sole.position.set(0, -0.058, -0.046);
    ankle.add(sole);

    return { hip, knee, ankle };
  };

  const leftLeg = buildCivilianLeg(-1);
  const rightLeg = buildCivilianLeg(1);

  // Contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  materials.push(shadowMat);
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.48, 1.48)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  let runCycle = 0;
  let lastFootSign = 0;

  return {
    root,
    rightHandMount,
    update(chase: ParkourChaseState, phase: GamePhase, dt: number, elapsed: number) {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);

      const chaserGroundY = chase.chaserWorldY - chase.chaserY;
      root.position.set(chase.chaserWorldX, chaserGroundY, chase.chaserWorldZ);
      root.rotation.y = chase.chaserYaw;

      const shadowScale = Math.max(0.35, 1.0 - chase.chaserY * 0.18);
      shadowDisc.scale.set(shadowScale, shadowScale, 1);
      shadowMat.opacity = Math.max(0.16, 0.62 - chase.chaserY * 0.15);

      bodyPivot.position.set(0, chase.chaserY, 0);
      bodyPivot.rotation.set(0, 0, 0);
      torsoGroup.rotation.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);
      leftArm.shoulder.rotation.set(0, 0, -0.14);
      leftArm.elbow.rotation.set(0.35, 0, 0);
      rightArm.shoulder.rotation.set(0, 0, 0.14);
      rightArm.elbow.rotation.set(0.35, 0, 0);
      leftLeg.hip.rotation.set(0, 0, 0);
      leftLeg.knee.rotation.set(0, 0, 0);
      rightLeg.hip.rotation.set(0, 0, 0);
      rightLeg.knee.rotation.set(0, 0, 0);

      // Show brief exclamation alert ONLY during the intro snatch recoil moment
      alertGroup.visible = phase === 'intro' && chase.snatchTriggered && chase.introTimer < 1.05;
      if (alertGroup.visible) {
        alertGroup.scale.setScalar(0.65);
        alertGroup.position.y = 1.12 + Math.sin(elapsed * 18) * 0.04;
        alertGroup.rotation.y = elapsed * 4.5;
      }

      if (phase === 'intro' && !chase.snatchTriggered) {
        const idle = Math.sin(elapsed * 2.8) * 0.02;
        bodyPivot.position.y = chase.chaserY + idle;
        torsoGroup.rotation.x = -0.05;
        headGroup.rotation.x = 0.26;
        headGroup.rotation.y = 0.14;
        rightArm.shoulder.rotation.set(0.68, -0.25, 0.18);
        rightArm.elbow.rotation.set(1.18, 0, 0);
        leftArm.shoulder.rotation.set(0.15, 0, -0.18);
        leftArm.elbow.rotation.set(0.4, 0, 0);
        leftLeg.hip.rotation.x = 0.06;
        rightLeg.hip.rotation.x = -0.06;
      } else if (phase === 'intro' && chase.snatchTriggered && chase.introTimer < 0.98) {
        const recoil = Math.sin(elapsed * 28) * 0.08;
        torsoGroup.rotation.x = 0.12;
        torsoGroup.rotation.y = recoil;
        headGroup.rotation.x = -0.14;
        rightArm.shoulder.rotation.set(1.55, 0, 0.18);
        rightArm.elbow.rotation.set(0.22, 0, 0);
        leftArm.shoulder.rotation.set(0.75, 0, -0.42);
        leftArm.elbow.rotation.set(1.1, 0, 0);
        leftLeg.hip.rotation.x = -0.28;
        rightLeg.hip.rotation.x = 0.35;
        rightLeg.knee.rotation.x = -0.35;
      } else if (phase === 'captured') {
        const chestHeave = Math.sin(elapsed * 5.2) * 0.04;
        bodyPivot.position.y = chase.chaserY;
        torsoGroup.rotation.x = -0.08 + chestHeave;
        headGroup.rotation.x = 0.18;
        rightArm.shoulder.rotation.set(2.25 + Math.sin(elapsed * 4.5) * 0.1, 0, 0.28);
        rightArm.elbow.rotation.set(0.32, 0, 0);
        leftArm.shoulder.rotation.set(0.95, 0, -0.35);
        leftArm.elbow.rotation.set(0.45, 0, 0);
        leftLeg.hip.rotation.x = 0.18;
        rightLeg.hip.rotation.x = -0.18;
      } else if (phase === 'victory') {
        const pant = Math.sin(elapsed * 6.8) * 0.07;
        bodyPivot.position.y = chase.chaserY - 0.12;
        torsoGroup.rotation.x = -0.78 + pant;
        headGroup.rotation.x = 0.42 - pant * 0.5;
        leftLeg.hip.rotation.x = 0.42;
        leftLeg.knee.rotation.x = -0.62;
        rightLeg.hip.rotation.x = 0.22;
        rightLeg.knee.rotation.x = -0.45;
        leftArm.shoulder.rotation.set(0.72, 0, -0.2);
        leftArm.elbow.rotation.set(0.35, 0, 0);
        rightArm.shoulder.rotation.set(0.72, 0, 0.2);
        rightArm.elbow.rotation.set(0.35, 0, 0);
      } else if (chase.chaserSlideTimer > 0) {
        bodyPivot.position.y = chase.chaserY - 0.46;
        torsoGroup.rotation.x = 0.55;
        headGroup.rotation.x = -0.4;
        leftLeg.hip.rotation.x = 1.25;
        leftLeg.knee.rotation.x = -0.15;
        rightLeg.hip.rotation.x = 0.5;
        rightLeg.knee.rotation.x = -1.25;
        leftArm.shoulder.rotation.set(-0.6, 0, -0.35);
        rightArm.shoulder.rotation.set(0.85, 0, 0.3);
      } else if (!chase.chaserGrounded || chase.chaserY > 0.12) {
        torsoGroup.rotation.x = -0.32;
        leftLeg.hip.rotation.x = 1.08;
        leftLeg.knee.rotation.x = -1.12;
        rightLeg.hip.rotation.x = -0.42;
        rightLeg.knee.rotation.x = -0.92;
        leftArm.shoulder.rotation.set(0.95, 0, -0.3);
        rightArm.shoulder.rotation.set(-0.65, 0, 0.3);
      } else {
        const speedRatio = Math.max(0.8, chase.chaserSpeed / 18.5);
        runCycle += safeDt * (15.5 + speedRatio * 5.2);
        const s = Math.sin(runCycle);
        const c = Math.cos(runCycle);

        if (phase === 'playing' && chase.gapMeters <= 5.2) {
          const footSign = c >= 0 ? 1 : -1;
          if (lastFootSign !== 0 && footSign !== lastFootSign) {
            const proximity01 = Math.max(0.15, Math.min(1, (5.2 - chase.gapMeters) / 3.8));
            callbacks?.onFootstep?.(footSign > 0 ? 'right' : 'left', proximity01);
          }
          lastFootSign = footSign;
        }

        const closeLunge = chase.gapMeters < 2.6 ? 0.14 : 0;
        bodyPivot.position.y = chase.chaserY + Math.abs(s) * 0.11;
        torsoGroup.rotation.x = -0.34 - closeLunge;
        torsoGroup.rotation.y = s * 0.12;
        headGroup.rotation.x = 0.24;

        leftLeg.hip.rotation.x = s * 1.15;
        leftLeg.knee.rotation.x = -Math.max(0.08, -c * 1.15 + (s < 0 ? 0.5 : 0.15));
        rightLeg.hip.rotation.x = -s * 1.15;
        rightLeg.knee.rotation.x = -Math.max(0.08, c * 1.15 + (s > 0 ? 0.5 : 0.15));

        if (chase.gapMeters < 2.4) {
          leftArm.shoulder.rotation.set(1.2 + s * 0.32, 0, -0.18);
          leftArm.elbow.rotation.set(0.42, 0, 0);
          rightArm.shoulder.rotation.set(1.3 - s * 0.32, 0, 0.18);
          rightArm.elbow.rotation.set(0.38, 0, 0);
        } else {
          leftArm.shoulder.rotation.set(-s * 1.08, 0, -0.16);
          leftArm.elbow.rotation.set(1.05 + Math.max(0, -s) * 0.45, 0, 0);
          rightArm.shoulder.rotation.set(s * 1.08, 0, 0.16);
          rightArm.elbow.rotation.set(1.05 + Math.max(0, s) * 0.45, 0, 0);
        }
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * First-Person POV Hands Rig matched to the 172cm matte-white runner.
 * Shows sculpted matte-white forearms/hands with athletic wristbands and optional world relic (in Solo Chase only).
 */
export function createPovHandsRig(
  worldDef?: SoloChaseWorldDef,
  accentHex = 0x0d9488,
): PovHandsRigHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const makeMat = (params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial(params);
    materials.push(m);
    return m;
  };

  // Match the 172cm matte-white porcelain runner (`explorerMesh.ts`)
  const armWhiteMat = makeMat({ color: 0xf6f8fb, roughness: 0.42, metalness: 0.04 });
  const jointMat = makeMat({ color: 0xdce3ec, roughness: 0.46, metalness: 0.08 });
  const bandMat = makeMat({ color: accentHex, roughness: 0.56, metalness: 0.08 });

  const root = new THREE.Group();
  root.visible = false;

  const buildPovArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();

    // Continuous matte-white forearm extending cleanly behind camera edge all the way into the wrist joint
    const upper = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.042, 0.56, 8, 14)),
      armWhiteMat,
    );
    upper.rotation.x = Math.PI / 2;
    upper.position.set(0, 0, 0.25);
    armGroup.add(upper);

    // Snug athletic wristband cuff right behind the wrist joint
    const band = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.047, 0.049, 0.072, 16)),
      bandMat,
    );
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0, 0.028);
    armGroup.add(band);

    // Thin silver-white trim ring at wrist edge of cuff for crisp AAA+ detail
    const cuffTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.045, 0.006, 8, 16)),
      jointMat,
    );
    cuffTrim.position.set(0, 0, -0.008);
    armGroup.add(cuffTrim);

    // Articulated silver-white wrist sphere joint overlapping forearm & palm seamlessly
    const wristJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.043, 12, 10)),
      jointMat,
    );
    wristJoint.position.set(0, 0, -0.042);
    armGroup.add(wristJoint);

    // Sculpted palm anchored directly inside wrist joint
    const palm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.036, 0.056, 8, 12)),
      armWhiteMat,
    );
    palm.rotation.x = Math.PI / 2;
    palm.scale.set(1.14, 1.0, 0.72);
    palm.position.set(0, 0, -0.105);
    armGroup.add(palm);

    // Rounded curled finger block (four sculpted finger ridges)
    for (let i = 0; i < 4; i++) {
      const fx = (i - 1.5) * 0.019;
      const finger = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.01, 0.044, 5, 8)),
        armWhiteMat,
      );
      finger.position.set(fx, -0.012, -0.168 + Math.abs(i - 1.5) * 0.006);
      finger.rotation.x = 0.92;
      armGroup.add(finger);
    }

    // Opposable thumb anchored inside palm
    const thumb = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.015, 0.046, 6, 8)),
      armWhiteMat,
    );
    thumb.position.set(-side * 0.044, 0.008, -0.118);
    thumb.rotation.set(0.42, 0, side * 0.56);
    armGroup.add(thumb);

    return armGroup;
  };

  const leftArm = buildPovArm(-1);
  leftArm.position.set(-0.21, -0.295, -0.52);
  leftArm.rotation.set(0.18, -0.16, 0.14);
  root.add(leftArm);

  const rightArm = buildPovArm(1);
  rightArm.position.set(0.20, -0.285, -0.52);
  rightArm.rotation.set(0.22, 0.16, -0.14);
  root.add(rightArm);

  const heldRelic = createGoldenRelicProp(0.76, worldDef);
  heldRelic.group.position.set(-0.018, 0.056, -0.13);
  heldRelic.group.rotation.set(-0.38, -0.22, 0.14);
  heldRelic.group.visible = false;
  rightArm.add(heldRelic.group);

  let stridePhase = 0;
  let initialized = false;
  let lx = -0.21, ly = -0.3, lz = -0.54, lrx = 0.18, lry = -0.16, lrz = 0.14;
  let rx = 0.2, ry = -0.29, rz = -0.54, rrx = 0.22, rry = 0.16, rrz = -0.14;

  return {
    root,
    update(
      runner: RunnerState,
      chase: ParkourChaseState | undefined,
      phase: GamePhase,
      dt: number,
      elapsed: number,
    ) {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
      const showRelic = Boolean(chase && chase.relicHeldBy === 'player');
      heldRelic.group.visible = showRelic;
      if (showRelic) {
        heldRelic.update(elapsed);
      }

      if (phase === 'playing') {
        const speedRatio = Math.max(0.65, runner.speed / 18.5);
        stridePhase += safeDt * (12.8 + speedRatio * 4.4);
      } else if (phase === 'countdown' || phase === 'intro') {
        stridePhase += safeDt * 2.1;
      }

      const isActiveRun = phase === 'playing';
      const s = Math.sin(stridePhase);
      const c = Math.cos(stridePhase);
      const isSliding = runner.slideTimer > 0;
      const isJetpack = runner.jetpackTimer > 0;
      const isAirborne = !runner.grounded && !isJetpack;
      const isStumbling = (chase?.stumbleTimer ?? 0) > 0;
      const isBoosting = runner.boostTimer > 0 || runner.nitroTimer > 0;
      const bank = Math.max(-0.24, Math.min(0.24, -runner.lateralVelocity * 0.024));

      const stumbleX = isStumbling ? Math.sin(elapsed * 42) * 0.042 : 0;
      const stumbleY = isStumbling ? Math.cos(elapsed * 36) * 0.042 : 0;
      const boostPump = isBoosting && isActiveRun ? 1.24 : 1.0;

      const breathIdle = !isActiveRun ? Math.sin(stridePhase) * 0.012 : 0;

      const leftTargetX = -0.205 + bank * 0.095 + stumbleX;
      const leftTargetY = isSliding
        ? -0.23
        : isJetpack
          ? -0.17 + Math.sin(elapsed * 10) * 0.02
          : isAirborne
            ? -0.19
            : isActiveRun
              ? -0.3 + Math.abs(c) * 0.046 * boostPump + stumbleY
              : -0.32 + breathIdle;
      const leftTargetZ = isSliding
        ? -0.63
        : isAirborne
          ? -0.61
          : isActiveRun
            ? -0.53 - s * 0.092 * boostPump
            : -0.55;
      const leftTargetRX = isAirborne ? 0.36 : isSliding ? -0.12 : isActiveRun ? 0.18 + s * 0.28 * boostPump : 0.14;
      const leftTargetRY = -0.16;
      const leftTargetRZ = 0.14 + bank * 0.45;

      const rightTargetX = 0.195 + bank * 0.095 + stumbleX;
      const rightTargetY = isSliding
        ? -0.31
        : isJetpack
          ? -0.17 + Math.cos(elapsed * 10) * 0.02
          : isAirborne
            ? -0.20
            : isActiveRun
              ? -0.29 + Math.abs(s) * (showRelic ? 0.032 : 0.046 * boostPump) + stumbleY
              : -0.315 - breathIdle;
      const rightTargetZ = isSliding
        ? -0.57
        : isAirborne
          ? -0.59
          : isActiveRun
            ? -0.53 + s * (showRelic ? 0.042 : 0.092 * boostPump)
            : -0.55;
      const rightTargetRX = isAirborne
        ? 0.34
        : isSliding
          ? 0.05
          : isActiveRun
            ? (showRelic ? 0.24 - s * 0.14 : 0.18 - s * 0.28 * boostPump)
            : 0.18;
      const rightTargetRY = 0.16;
      const rightTargetRZ = -0.14 + bank * 0.45;

      const alpha = initialized ? 1 - Math.exp(-18 * safeDt) : 1;
      initialized = true;
      lx += (leftTargetX - lx) * alpha;
      ly += (leftTargetY - ly) * alpha;
      lz += (leftTargetZ - lz) * alpha;
      lrx += (leftTargetRX - lrx) * alpha;
      lry += (leftTargetRY - lry) * alpha;
      lrz += (leftTargetRZ - lrz) * alpha;

      rx += (rightTargetX - rx) * alpha;
      ry += (rightTargetY - ry) * alpha;
      rz += (rightTargetZ - rz) * alpha;
      rrx += (rightTargetRX - rrx) * alpha;
      rry += (rightTargetRY - rry) * alpha;
      rrz += (rightTargetRZ - rrz) * alpha;

      leftArm.position.set(lx, ly, lz);
      leftArm.rotation.set(lrx, lry, lrz);
      rightArm.position.set(rx, ry, rz);
      rightArm.rotation.set(rrx, rry, rrz);
    },
    dispose() {
      heldRelic.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
