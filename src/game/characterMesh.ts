import * as THREE from 'three';
import type { CharacterStyle, GamePhase, PodiumRole, RunnerId, RunnerState } from './types';

export interface RunnerCharacterRig {
  id: RunnerId;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightHandPivot?: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  shadowDisc: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  wasGrounded: boolean;
  update: (state: RunnerState, phase: GamePhase, dt: number, elapsed: number) => void;
  setPodiumCelebration?: (role: PodiumRole) => void;
  setOcclusionOpacity?: (alpha: number) => void;
  dispose: () => void;
}

const STYLES: Record<RunnerId, CharacterStyle> = {
  // Player: Teal hoodie, backpack, white-and-red cap, headphones
  player: {
    topColor: 0x0fb9b1,
    topAccent: 0x0a8f89,
    sleeveColor: 0x0fb9b1,
    pantsColor: 0x1e293b,
    shoeColor: 0xef4444,
    shoeToeColor: 0xffffff,
    skinColor: 0xffd2b3,
    hairColor: 0x3b2618,
    headGear: 'cap_headphones',
    hasBackpack: true,
    backpackPrimary: 0xf97316,
    backpackSecondary: 0x1e3a5f,
  },
  // Rival 1 (Girl): Pink/white sporty hoodie, ponytail hair, white sneakers
  rival_1: {
    topColor: 0xec4899,
    topAccent: 0xffffff,
    sleeveColor: 0xf472b6,
    pantsColor: 0x334155,
    shoeColor: 0xffffff,
    shoeToeColor: 0xfbcfe8,
    skinColor: 0xffd8be,
    hairColor: 0x5c3317,
    headGear: 'ponytail',
    hasBackpack: false,
    backpackPrimary: 0xf472b6,
    backpackSecondary: 0xffffff,
    accentStripe: 0xffffff,
  },
  // Rival 2 (Girl): Yellow/purple jacket, twin-buns hair, visor cap
  rival_2: {
    topColor: 0xfacc15,
    topAccent: 0x7c3aed,
    sleeveColor: 0x7c3aed,
    pantsColor: 0x312e81,
    shoeColor: 0xa855f7,
    shoeToeColor: 0xfef08a,
    skinColor: 0xf6c29f,
    hairColor: 0x1f1629,
    headGear: 'twin_buns_visor',
    hasBackpack: false,
    backpackPrimary: 0x7c3aed,
    backpackSecondary: 0xfacc15,
    accentStripe: 0x7c3aed,
  },
  // Rival 3 (Boy): Red/black racing tracksuit, spiky hair, goggles
  rival_3: {
    topColor: 0xef4444,
    topAccent: 0x111827,
    sleeveColor: 0x111827,
    pantsColor: 0x111827,
    shoeColor: 0xef4444,
    shoeToeColor: 0x111827,
    skinColor: 0xf5c8a8,
    hairColor: 0x18181b,
    headGear: 'spiky_goggles',
    hasBackpack: false,
    backpackPrimary: 0x111827,
    backpackSecondary: 0xef4444,
    accentStripe: 0x111827,
  },
  // Rival 4 (Boy): Blue/green street vest, beanie hat, backpack
  rival_4: {
    topColor: 0x2563eb,
    topAccent: 0x10b981,
    sleeveColor: 0x10b981,
    pantsColor: 0x1e293b,
    shoeColor: 0x22c55e,
    shoeToeColor: 0xffffff,
    skinColor: 0xe6b08a,
    hairColor: 0x291c12,
    headGear: 'beanie',
    hasBackpack: true,
    backpackPrimary: 0x16a34a,
    backpackSecondary: 0x1e3a5f,
    accentStripe: 0x34d399,
  },
};

export function createRunnerCharacter(
  contactShadowTex: THREE.CanvasTexture,
  runnerId: RunnerId = 'player',
  styleOverride?: CharacterStyle,
): RunnerCharacterRig {
  const style = styleOverride ?? STYLES[runnerId];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.MeshStandardMaterial[] = [];
  const vfxMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const makeMat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(params);
    materials.push(m);
    return m;
  };
  const trackVfxMat = <T extends THREE.Material>(m: T): T => {
    vfxMaterials.push(m);
    return m;
  };

  const topMat = makeMat({ color: style.topColor, roughness: 0.7, metalness: 0.05 });
  const accentMat = makeMat({ color: style.topAccent, roughness: 0.65, metalness: 0.05 });
  const sleeveMat = makeMat({ color: style.sleeveColor, roughness: 0.72, metalness: 0.05 });
  const skinMat = makeMat({ color: style.skinColor, roughness: 0.62, metalness: 0.02 });
  const blushMat = makeMat({ color: 0xfb7185, roughness: 0.7, metalness: 0.0 });
  const hairMat = makeMat({ color: style.hairColor, roughness: 0.8, metalness: 0.05 });
  const whiteMat = makeMat({ color: 0xf8fafc, roughness: 0.55, metalness: 0.04 });
  const darkMat = makeMat({ color: 0x1e293b, roughness: 0.4, metalness: 0.2 });
  const pantsMat = makeMat({ color: style.pantsColor, roughness: 0.78, metalness: 0.04 });
  const shoeMat = makeMat({ color: style.shoeColor, roughness: 0.42, metalness: 0.08 });
  const shoeToeMat = makeMat({ color: style.shoeToeColor, roughness: 0.55, metalness: 0.04 });
  const eyeDarkMat = makeMat({ color: 0x0f172a, roughness: 0.12, metalness: 0.1 });
  const eyeWhiteMat = makeMat({ color: 0xffffff, roughness: 0.15, metalness: 0.0 });

  // Torso
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.72, 0);
  bodyPivot.add(torsoGroup);

  const hoodieBody = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.24, 0.3, 6, 12)),
    topMat,
  );
  hoodieBody.position.set(0, 0.24, 0);
  hoodieBody.scale.set(1.05, 1.0, 0.88);
  hoodieBody.castShadow = true;
  torsoGroup.add(hoodieBody);

  const hoodieHem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.23, 0.22, 0.09, 12)),
    accentMat,
  );
  hoodieHem.position.set(0, 0.04, 0);
  torsoGroup.add(hoodieHem);

  const pocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.08)),
    accentMat,
  );
  pocket.position.set(0, 0.14, -0.2);
  torsoGroup.add(pocket);

  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.18, 0.072, 7, 14)),
    accentMat,
  );
  collar.rotation.x = Math.PI / 2 + 0.28;
  collar.position.set(0, 0.46, 0.05);
  torsoGroup.add(collar);

  if (style.accentStripe !== undefined) {
    const stripeMat = makeMat({ color: style.accentStripe, roughness: 0.5, metalness: 0.05 });
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.085, 0.42)), stripeMat);
    stripe.position.set(0, 0.28, 0);
    torsoGroup.add(stripe);
  } else {
    const stringGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6));
    const leftStr = new THREE.Mesh(stringGeo, whiteMat);
    leftStr.position.set(-0.06, 0.35, -0.22);
    leftStr.rotation.z = 0.08;
    torsoGroup.add(leftStr);
    const rightStr = new THREE.Mesh(stringGeo, whiteMat);
    rightStr.position.set(0.06, 0.35, -0.22);
    rightStr.rotation.z = -0.08;
    torsoGroup.add(rightStr);
  }

  // Optional Backpack (Player & Rival 4)
  let backpackGroup: THREE.Group | null = null;
  if (style.hasBackpack) {
    const packPrimaryMat = makeMat({ color: style.backpackPrimary, roughness: 0.65, metalness: 0.05 });
    const packSecMat = makeMat({ color: style.backpackSecondary, roughness: 0.72, metalness: 0.06 });
    const buckleMat = makeMat({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });

    backpackGroup = new THREE.Group();
    backpackGroup.position.set(0, 0.25, 0.25);
    torsoGroup.add(backpackGroup);

    const packMain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.4, 0.19)), packPrimaryMat);
    packMain.castShadow = true;
    backpackGroup.add(packMain);

    const packTop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.19, 0.36, 10, 1, false, 0, Math.PI)),
      packSecMat,
    );
    packTop.rotation.z = Math.PI / 2;
    packTop.position.set(0, 0.17, 0);
    backpackGroup.add(packTop);

    const packPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.07)), packSecMat);
    packPocket.position.set(0, -0.08, 0.11);
    backpackGroup.add(packPocket);

    const buckleGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.03));
    for (const bx of [-0.08, 0.08]) {
      const b = new THREE.Mesh(buckleGeo, buckleMat);
      b.position.set(bx, 0.08, 0.11);
      backpackGroup.add(b);
    }
  }

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torsoGroup.add(headGroup);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), skinMat);
  headMesh.position.set(0, 0.19, 0);
  headMesh.scale.set(1.0, 0.96, 1.0);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
  const glintGeo = trackGeo(new THREE.SphereGeometry(0.015, 6, 6));
  const cheekGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeDarkMat);
    eye.position.set(side * 0.085, 0.2, -0.215);
    headGroup.add(eye);

    const glint = new THREE.Mesh(glintGeo, eyeWhiteMat);
    glint.position.set(side * 0.096, 0.215, -0.25);
    headGroup.add(glint);

    const cheek = new THREE.Mesh(cheekGeo, blushMat);
    cheek.position.set(side * 0.135, 0.14, -0.19);
    cheek.scale.set(1.2, 0.65, 0.4);
    headGroup.add(cheek);
  }

  // Distinct Headgear & Hair per character
  let ponytailPivot: THREE.Group | null = null;
  if (style.headGear === 'cap_headphones') {
    const capRedMat = makeMat({ color: 0xef4444, roughness: 0.48, metalness: 0.06 });
    const headphoneCupMat = makeMat({ color: 0xf43f5e, roughness: 0.28, metalness: 0.22 });
    const headphonePadMat = makeMat({ color: 0x334155, roughness: 0.8, metalness: 0.05 });

    const hairTuft = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), hairMat);
    hairTuft.position.set(-0.06, 0.29, -0.2);
    hairTuft.scale.set(1.4, 0.65, 0.7);
    headGroup.add(hairTuft);

    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.27, 0.01);
    capGroup.rotation.x = -0.15;
    headGroup.add(capGroup);

    const capBackCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      capRedMat,
    );
    capGroup.add(capBackCrown);

    const capFrontPanel = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.26, 12, 8, Math.PI * 1.15, Math.PI * 0.7, 0.04, Math.PI * 0.48)),
      whiteMat,
    );
    capGroup.add(capFrontPanel);

    const capButton = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 8, 8)), whiteMat);
    capButton.position.set(0, 0.255, 0);
    capGroup.add(capButton);

    const brimShape = new THREE.Shape();
    brimShape.moveTo(-0.22, 0);
    brimShape.quadraticCurveTo(0, 0.26, 0.22, 0);
    brimShape.quadraticCurveTo(0, 0.05, -0.22, 0);
    const brimGeo = trackGeo(
      new THREE.ExtrudeGeometry(brimShape, {
        depth: 0.025,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      }),
    );
    const capBrim = new THREE.Mesh(brimGeo, capRedMat);
    capBrim.rotation.x = -Math.PI / 2 + 0.02;
    capBrim.position.set(0, 0.04, -0.17);
    capGroup.add(capBrim);

    const headband = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.275, 0.028, 7, 16, Math.PI)),
      darkMat,
    );
    headband.position.set(0, 0.24, 0.03);
    headGroup.add(headband);

    const cupOuterGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.082, 0.065, 12));
    const cupAccentGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.072, 10));
    const cupPadGeo = trackGeo(new THREE.TorusGeometry(0.072, 0.026, 6, 12));
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.255, 0.2, 0.03);
      const cup = new THREE.Mesh(cupOuterGeo, headphoneCupMat);
      cup.rotation.z = Math.PI / 2;
      earGroup.add(cup);
      const accent = new THREE.Mesh(cupAccentGeo, whiteMat);
      accent.rotation.z = Math.PI / 2;
      accent.position.x = side * 0.01;
      earGroup.add(accent);
      const pad = new THREE.Mesh(cupPadGeo, headphonePadMat);
      pad.rotation.y = Math.PI / 2;
      pad.position.x = -side * 0.025;
      earGroup.add(pad);
      headGroup.add(earGroup);
    }
  } else if (style.headGear === 'ponytail') {
    // Rival 1 (Girl): Full hair crown + pink sporty headband + bouncy ponytail
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      hairMat,
    );
    hairCap.position.set(0, 0.21, 0.02);
    headGroup.add(hairCap);

    const sweatband = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.242, 0.03, 7, 16)),
      whiteMat,
    );
    sweatband.rotation.x = Math.PI / 2 - 0.15;
    sweatband.position.set(0, 0.29, 0);
    headGroup.add(sweatband);

    ponytailPivot = new THREE.Group();
    ponytailPivot.position.set(0, 0.28, 0.24);
    const scrunchy = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.025, 6, 10)), topMat);
    ponytailPivot.add(scrunchy);
    const tail = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.085, 0.28, 5, 8)), hairMat);
    tail.position.set(0, -0.08, 0.16);
    tail.rotation.x = 1.05;
    ponytailPivot.add(tail);
    headGroup.add(ponytailPivot);
  } else if (style.headGear === 'twin_buns_visor') {
    // Rival 2 (Girl): Hair cap + twin side buns + yellow/purple visor cap
    const hairCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat,
    );
    hairCap.position.set(0, 0.21, 0.02);
    headGroup.add(hairCap);

    const bunGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 10));
    const ribbonGeo = trackGeo(new THREE.TorusGeometry(0.08, 0.024, 6, 10));
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(bunGeo, hairMat);
      bun.position.set(side * 0.24, 0.36, 0.06);
      headGroup.add(bun);

      const rib = new THREE.Mesh(ribbonGeo, topMat);
      rib.position.set(side * 0.2, 0.34, 0.05);
      rib.rotation.y = side * 0.8;
      headGroup.add(rib);
    }

    // Sporty visor band & brim
    const visorBand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.255, 0.255, 0.08, 16, 1, true)),
      accentMat,
    );
    visorBand.position.set(0, 0.28, 0);
    headGroup.add(visorBand);

    const visorBrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.03, 0.22)),
      topMat,
    );
    visorBrim.position.set(0, 0.28, -0.25);
    visorBrim.rotation.x = 0.08;
    headGroup.add(visorBrim);
  } else if (style.headGear === 'spiky_goggles') {
    // Rival 3 (Boy): Spiky hair + racing goggles on forehead
    const hairBase = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.248, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      hairMat,
    );
    hairBase.position.set(0, 0.22, 0.01);
    headGroup.add(hairBase);

    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.085, 0.26, 6));
    const spikes: [number, number, number, number, number][] = [
      [0, 0.48, 0.02, -0.25, 0],
      [-0.12, 0.44, 0.06, -0.35, 0.35],
      [0.12, 0.44, 0.06, -0.35, -0.35],
      [0, 0.43, -0.1, 0.22, 0],
      [-0.08, 0.4, 0.16, -0.75, 0.25],
      [0.08, 0.4, 0.16, -0.75, -0.25],
    ];
    for (const [sx, sy, sz, rx, rz] of spikes) {
      const sp = new THREE.Mesh(spikeGeo, hairMat);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
      headGroup.add(sp);
    }

    // Racing goggles
    const lensMat = makeMat({ color: 0x38bdf8, roughness: 0.15, metalness: 0.5 });
    const goggleStrap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.248, 0.024, 6, 16)),
      darkMat,
    );
    goggleStrap.rotation.x = Math.PI / 2;
    goggleStrap.position.set(0, 0.3, 0);
    headGroup.add(goggleStrap);

    const frameGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 12));
    const lensGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.06, 12));
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(frameGeo, darkMat);
      frame.rotation.x = Math.PI / 2;
      frame.position.set(side * 0.09, 0.31, -0.23);
      headGroup.add(frame);

      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * 0.09, 0.31, -0.235);
      headGroup.add(lens);
    }
  } else if (style.headGear === 'beanie') {
    // Rival 4 (Boy): Street knit beanie hat
    const beanieMat = makeMat({ color: 0x16a34a, roughness: 0.85, metalness: 0.02 });
    const cuffMat = makeMat({ color: 0x1e3a5f, roughness: 0.82, metalness: 0.02 });

    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.258, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      beanieMat,
    );
    dome.position.set(0, 0.25, 0.03);
    dome.scale.set(1.0, 1.15, 1.1);
    headGroup.add(dome);

    const cuff = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.245, 0.048, 8, 16)),
      cuffMat,
    );
    cuff.rotation.x = Math.PI / 2 - 0.14;
    cuff.position.set(0, 0.27, 0.01);
    headGroup.add(cuff);
  }

  // Arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.29, 0.42, 0);

    const sleeve = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.078, 0.24, 5, 10)), sleeveMat);
    sleeve.position.set(0, -0.17, 0);
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const cuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.062, 0.06, 10)), accentMat);
    cuff.position.set(0, -0.32, 0);
    pivot.add(cuff);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 8, 8)), skinMat);
    hand.position.set(0, -0.38, 0);
    pivot.add(hand);

    torsoGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);

  // Legs
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.125, 0.72, 0);

    const pant = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.092, 0.34, 5, 10)), pantsMat);
    pant.position.set(0, -0.25, 0);
    pant.castShadow = true;
    pivot.add(pant);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.57, -0.05);
    pivot.add(shoeGroup);

    const shoeUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.13, 0.31)), shoeMat);
    shoeUpper.position.set(0, 0.04, 0);
    shoeUpper.castShadow = true;
    shoeGroup.add(shoeUpper);

    const shoeToe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.088, 8, 8)), shoeToeMat);
    shoeToe.position.set(0, 0.02, -0.14);
    shoeToe.scale.set(0.95, 0.68, 0.85);
    shoeGroup.add(shoeToe);

    const shoeSole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.185, 0.055, 0.34)), whiteMat);
    shoeSole.position.set(0, -0.035, -0.01);
    shoeGroup.add(shoeSole);

    bodyPivot.add(pivot);
    return pivot;
  };
  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);

  // ===== POWER-UP VFX ATTACHMENTS (Zero-GC toggles) =====

  // 1. Energy Shield Bubble
  const shieldMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      wireframe: false,
      depthWrite: false,
    }),
  );
  const shieldWireMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      wireframe: true,
      depthWrite: false,
    }),
  );
  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, 0.92, 0);
  shieldGroup.visible = false;
  const shieldGeo = trackGeo(new THREE.IcosahedronGeometry(1.02, 1));
  shieldGroup.add(new THREE.Mesh(shieldGeo, shieldMat));
  shieldGroup.add(new THREE.Mesh(shieldGeo, shieldWireMat));
  bodyPivot.add(shieldGroup);

  // 2. Low-Altitude Jetpack
  const jetpackGroup = new THREE.Group();
  jetpackGroup.position.set(0, 0.25, 0.34);
  jetpackGroup.visible = false;
  const jpMetalMat = trackVfxMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.78 }),
  );
  const jpFlameMat = trackVfxMat(
    new THREE.MeshBasicMaterial({ color: 0xff7b00, transparent: true, opacity: 0.92 }),
  );
  const jpCoreMat = trackVfxMat(
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  const tankGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.44, 10));
  const flameGeo = trackGeo(new THREE.ConeGeometry(0.12, 0.58, 8));
  const jpFlames: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const tank = new THREE.Mesh(tankGeo, jpMetalMat);
    tank.position.set(side * 0.14, 0, 0);
    jetpackGroup.add(tank);

    const flame = new THREE.Mesh(flameGeo, jpFlameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(side * 0.14, -0.45, 0);
    jetpackGroup.add(flame);
    jpFlames.push(flame);

    const core = new THREE.Mesh(flameGeo, jpCoreMat);
    core.rotation.x = Math.PI;
    core.scale.set(0.55, 0.65, 0.55);
    core.position.set(side * 0.14, -0.35, 0);
    jetpackGroup.add(core);
  }
  torsoGroup.add(jetpackGroup);

  // 3. Ice Freeze Block
  const iceMat = trackVfxMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.62,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const iceBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.85, 1.15)), iceMat);
  iceBlock.position.set(0, 0.95, 0);
  iceBlock.visible = false;
  bodyPivot.add(iceBlock);

  // 4. Nitro Boost Flames
  const nitroGroup = new THREE.Group();
  nitroGroup.position.set(0, 0.72, 0.44);
  nitroGroup.visible = false;
  const nitroConeGeo = trackGeo(new THREE.ConeGeometry(0.24, 1.1, 8));
  const nitroOuter = new THREE.Mesh(nitroConeGeo, jpFlameMat);
  nitroOuter.rotation.x = Math.PI / 2;
  nitroOuter.position.set(0, 0, 0.45);
  nitroGroup.add(nitroOuter);
  const nitroInner = new THREE.Mesh(nitroConeGeo, jpCoreMat);
  nitroInner.rotation.x = Math.PI / 2;
  nitroInner.scale.set(0.55, 0.75, 0.55);
  nitroInner.position.set(0, 0, 0.3);
  nitroGroup.add(nitroInner);
  bodyPivot.add(nitroGroup);

  // 5. Coin Magnet Aura Ring
  const magnetMat = trackVfxMat(
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75 }),
  );
  const magnetRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.75, 0.045, 8, 20)), magnetMat);
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.set(0, 0.9, 0);
  magnetRing.visible = false;
  bodyPivot.add(magnetRing);

  // Grounded contact shadow
  const shadowMat = trackVfxMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.68, 18)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const rig: RunnerCharacterRig = {
    id: runnerId,
    root,
    bodyPivot,
    torsoGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    shadowDisc,
    materials,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
    wasGrounded: true,
    update(state: RunnerState, phase: GamePhase, dt: number, elapsed: number) {
      const safeDt = Math.min(dt, 0.05);
      root.position.set(state.worldX, 0, state.worldZ);
      root.rotation.y = state.yaw + state.spinAngle;

      shadowDisc.visible = !state.overGap && state.y > -0.8;
      const heightRatio = Math.max(0, Math.min(1, 1 - state.y / 3.4));
      shadowDisc.scale.setScalar(0.55 + 0.45 * heightRatio);
      (shadowDisc.material as THREE.MeshBasicMaterial).opacity = 0.55 * heightRatio;

      // Toggle power-up VFX
      shieldGroup.visible = state.shieldActive;
      if (state.shieldActive) {
        shieldGroup.rotation.y = elapsed * 2.2;
        shieldGroup.scale.setScalar(0.97 + Math.sin(elapsed * 8) * 0.04);
      }

      jetpackGroup.visible = state.jetpackTimer > 0;
      if (state.jetpackTimer > 0) {
        const flicker = 0.8 + Math.sin(elapsed * 42) * 0.28;
        for (const f of jpFlames) f.scale.set(1, flicker, 1);
      }

      iceBlock.visible = state.frozenTimer > 0;
      if (state.frozenTimer > 0) {
        iceBlock.rotation.y = Math.sin(elapsed * 20) * 0.06;
      }

      nitroGroup.visible = state.nitroTimer > 0;
      if (state.nitroTimer > 0) {
        const nf = 0.85 + Math.sin(elapsed * 48) * 0.3;
        nitroGroup.scale.set(1, 1, nf);
      }

      magnetRing.visible = state.magnetTimer > 0;
      if (state.magnetTimer > 0) {
        magnetRing.rotation.z = elapsed * 5.5;
        magnetRing.scale.setScalar(0.92 + Math.sin(elapsed * 10) * 0.1);
      }

      // Squash & stretch
      if (rig.wasGrounded && !state.grounded && state.vy > 4) {
        rig.scaleX = 0.84;
        rig.scaleY = 1.2;
        rig.scaleZ = 0.84;
      } else if (!rig.wasGrounded && state.grounded) {
        rig.scaleX = 1.24;
        rig.scaleY = 0.78;
        rig.scaleZ = 1.24;
      }
      rig.wasGrounded = state.grounded;

      const dampScale = 1 - Math.exp(-14 * safeDt);
      rig.scaleX += (1 - rig.scaleX) * dampScale;
      rig.scaleY += (1 - rig.scaleY) * dampScale;
      rig.scaleZ += (1 - rig.scaleZ) * dampScale;
      bodyPivot.scale.set(rig.scaleX, rig.scaleY, rig.scaleZ);

      // 1.5s blink invincibility
      const isBlinking = state.respawnTimer > 0;
      const blinkOpacity = isBlinking
        ? Math.sin(elapsed * 32) > 0
          ? 0.28
          : 0.86
        : 1.0;

      for (let i = 0; i < materials.length; i++) {
        const m = materials[i];
        if (m.transparent !== isBlinking) {
          m.transparent = isBlinking;
          m.needsUpdate = true;
        }
        m.opacity = blinkOpacity;
      }

      let targetBodyY = state.y;
      let targetBodyPitch = 0;
      let targetBodyRoll = 0;
      let targetTorsoPitch = 0;

      if (phase === 'title') {
        const phaseOffset = runnerId === 'player' ? 0 : runnerId.charCodeAt(runnerId.length - 1) * 0.7;
        const bob = Math.abs(Math.sin(elapsed * 4.2 + phaseOffset)) * 0.08;
        targetBodyY = bob;
        targetTorsoPitch = -0.06;
        headGroup.rotation.y = Math.sin(elapsed * 1.4 + phaseOffset) * 0.24;
        headGroup.rotation.x = 0.04;
        leftArmPivot.rotation.x = -0.35 + Math.sin(elapsed * 4.2 + phaseOffset) * 0.25;
        rightArmPivot.rotation.x = -0.35 - Math.sin(elapsed * 4.2 + phaseOffset) * 0.25;
        leftArmPivot.rotation.z = 0.14;
        rightArmPivot.rotation.z = -0.14;
        leftLegPivot.rotation.x = Math.sin(elapsed * 4.2 + phaseOffset) * 0.12;
        rightLegPivot.rotation.x = -Math.sin(elapsed * 4.2 + phaseOffset) * 0.12;
      } else if (phase === 'countdown') {
        // Crouched "Get Set / Ready to Sprint" athletic starting pose
        const phaseOffset = runnerId === 'player' ? 0 : runnerId.charCodeAt(runnerId.length - 1) * 0.55;
        const readyPulse = Math.sin(elapsed * 6.4 + phaseOffset);
        const bounce = Math.abs(readyPulse) * 0.05;
        targetBodyY = -0.13 + bounce;
        targetTorsoPitch = -0.44 - readyPulse * 0.035;
        headGroup.rotation.set(0.38, Math.sin(elapsed * 2.2 + phaseOffset) * 0.06, 0);
        leftLegPivot.rotation.x = 0.56 + bounce * 0.8;
        rightLegPivot.rotation.x = -0.48 - bounce * 0.6;
        leftArmPivot.rotation.x = -0.92 + readyPulse * 0.1;
        rightArmPivot.rotation.x = 0.58 - readyPulse * 0.1;
        leftArmPivot.rotation.z = 0.24;
        rightArmPivot.rotation.z = -0.24;
        if (backpackGroup) {
          backpackGroup.position.y = 0.25 + bounce * 0.25;
        }
        if (ponytailPivot) {
          ponytailPivot.rotation.x = 0.22 + bounce * 1.2;
          ponytailPivot.rotation.y = readyPulse * 0.08;
        }
      } else if (state.finished || phase === 'victory') {
        const hop = Math.abs(Math.sin(elapsed * 7.5)) * 0.28;
        targetBodyY = hop;
        leftArmPivot.rotation.x = -2.65 + Math.sin(elapsed * 12) * 0.18;
        rightArmPivot.rotation.x = -2.65 - Math.sin(elapsed * 12) * 0.18;
        leftArmPivot.rotation.z = 0.28;
        rightArmPivot.rotation.z = -0.28;
        leftLegPivot.rotation.x = Math.sin(elapsed * 7.5) * 0.25;
        rightLegPivot.rotation.x = -Math.sin(elapsed * 7.5) * 0.25;
        headGroup.rotation.y = Math.sin(elapsed * 3) * 0.18;
      } else if (state.frozenTimer > 0) {
        // Frozen rigid pose
        targetBodyY = state.y;
        leftArmPivot.rotation.x = -0.7;
        rightArmPivot.rotation.x = -0.7;
        leftArmPivot.rotation.z = 0.5;
        rightArmPivot.rotation.z = -0.5;
      } else if (state.stunTimer > 0) {
        // Blasted stumble wobble
        targetBodyY = state.y;
        targetBodyPitch = Math.sin(elapsed * 18) * 0.25;
        targetBodyRoll = Math.cos(elapsed * 16) * 0.32;
        leftArmPivot.rotation.x = -1.6 + Math.sin(elapsed * 20) * 0.4;
        rightArmPivot.rotation.x = -1.6 - Math.sin(elapsed * 20) * 0.4;
        leftArmPivot.rotation.z = 0.65;
        rightArmPivot.rotation.z = -0.65;
      } else if (state.jetpackTimer > 0) {
        // Low-altitude jetpack hover pose
        targetBodyY = state.y + Math.sin(elapsed * 8) * 0.08;
        targetBodyPitch = -0.45;
        leftArmPivot.rotation.x = -0.25;
        rightArmPivot.rotation.x = -0.25;
        leftArmPivot.rotation.z = 0.45;
        rightArmPivot.rotation.z = -0.45;
        leftLegPivot.rotation.x = 0.32;
        rightLegPivot.rotation.x = 0.18;
        headGroup.rotation.set(0.32, 0, 0);
      } else if (state.slideTimer > 0 && state.grounded) {
        targetBodyY = state.y - 0.34;
        targetBodyPitch = 0.98;
        headGroup.rotation.x = -0.72;
        headGroup.rotation.y = 0;
        leftLegPivot.rotation.x = 0.45;
        rightLegPivot.rotation.x = -0.65;
        leftArmPivot.rotation.x = -0.5;
        rightArmPivot.rotation.x = 0.7;
        leftArmPivot.rotation.z = 0.48;
        rightArmPivot.rotation.z = -0.48;
      } else if (!state.grounded) {
        if (state.flipProgress > 0) {
          targetBodyPitch = -state.flipProgress * Math.PI * 2;
          leftLegPivot.rotation.x = 1.05;
          rightLegPivot.rotation.x = 1.05;
          leftArmPivot.rotation.x = -1.2;
          rightArmPivot.rotation.x = -1.2;
        } else {
          targetBodyPitch = THREE.MathUtils.clamp(-state.vy * 0.025, -0.26, 0.24);
          leftLegPivot.rotation.x = 0.72;
          rightLegPivot.rotation.x = -0.52;
          leftArmPivot.rotation.x = -1.15;
          rightArmPivot.rotation.x = 0.55;
        }
        leftArmPivot.rotation.z = 0.22;
        rightArmPivot.rotation.z = -0.22;
        headGroup.rotation.set(0, 0, 0);
      } else {
        const stridePhase = state.distanceRun * 1.52;
        const swing = Math.sin(stridePhase);
        const bounce = Math.abs(Math.cos(stridePhase)) * 0.11;

        targetBodyY = state.y + bounce;
        targetTorsoPitch = state.boostTimer > 0 || state.nitroTimer > 0 ? -0.34 : -0.18;
        leftLegPivot.rotation.x = swing * 0.95;
        rightLegPivot.rotation.x = -swing * 0.95;
        leftArmPivot.rotation.x = -swing * 0.88 - 0.15;
        rightArmPivot.rotation.x = swing * 0.88 - 0.15;
        leftArmPivot.rotation.z = 0.16;
        rightArmPivot.rotation.z = -0.16;
        if (backpackGroup) {
          backpackGroup.position.y = 0.25 + Math.abs(swing) * 0.035;
        }
        if (ponytailPivot) {
          ponytailPivot.rotation.x = Math.abs(swing) * 0.35;
          ponytailPivot.rotation.y = swing * 0.22;
        }
        headGroup.rotation.set(0.12, -swing * 0.05, 0);
      }

      if (state.stunTimer <= 0) {
        const lateralTilt = THREE.MathUtils.clamp(-state.lateralVelocity * 0.03, -0.34, 0.34);
        targetBodyRoll = lateralTilt + state.turnBank * 0.36;
      }

      const poseDamp = 1 - Math.exp(-18 * safeDt);
      bodyPivot.position.y += (targetBodyY - bodyPivot.position.y) * Math.min(1, poseDamp * 1.5);
      bodyPivot.rotation.z += (targetBodyRoll - bodyPivot.rotation.z) * poseDamp;

      if (state.flipProgress > 0) {
        bodyPivot.rotation.x = targetBodyPitch;
      } else {
        bodyPivot.rotation.x += (targetBodyPitch - bodyPivot.rotation.x) * poseDamp;
      }
      torsoGroup.rotation.x += (targetTorsoPitch - torsoGroup.rotation.x) * poseDamp;
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      vfxMaterials.forEach((m) => m.dispose());
    },
  };

  return rig;
}
