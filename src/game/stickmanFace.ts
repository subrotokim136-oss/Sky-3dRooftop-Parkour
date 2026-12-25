import * as THREE from 'three';

export interface StickmanFaceOptions {
  /** Hair & eyebrow color (hex number). */
  hairColor: number;
  /** Iris color for the eyes (hex number). */
  irisColor?: number;
  /** Slight angry/determined eyebrow tilt for chasers & rivals (radians). */
  browTilt?: number;
  /** Open energetic sprint mouth vs confident closed smile. */
  mouthStyle?: 'smile' | 'determined' | 'shout';
  /** Head width radius (rx). Default matches 172cm adult human proportion (~0.096). */
  headRadius?: number;
}

/**
 * Adds crisp sculpted 3D human facial features (eyes with sclera/iris/pupil/catchlight,
 * upper lashes, arched eyebrows, nose, ears, and expressive mouth) onto the front (-Z)
 * face of a matte-white 172cm human-proportioned stickman head.
 */
export function attachStickmanFacialFeatures(
  headGroup: THREE.Group,
  headCenterY: number,
  bodyWhiteMat: THREE.MeshStandardMaterial,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  makeMat: (params: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial,
  opts: StickmanFaceOptions,
): void {
  const r = opts.headRadius ?? 0.098;
  const frontZ = -r * 1.02;
  const eyeY = headCenterY + r * 0.06;
  const eyeX = r * 0.37;
  const browTilt = opts.browTilt ?? -0.14;
  const irisHex = opts.irisColor ?? 0x2563eb;
  const mouthStyle = opts.mouthStyle ?? 'smile';

  const scleraMat = makeMat({ color: 0xffffff, roughness: 0.14, metalness: 0.0 });
  const irisMat = makeMat({ color: irisHex, roughness: 0.18, metalness: 0.05 });
  const pupilMat = makeMat({ color: 0x0b1120, roughness: 0.1, metalness: 0.08 });
  const browHairMat = makeMat({ color: opts.hairColor, roughness: 0.65, metalness: 0.04 });
  const mouthLineMat = makeMat({ color: 0x1e293b, roughness: 0.4, metalness: 0.04 });
  const mouthInnerMat = makeMat({ color: 0xd94862, roughness: 0.5, metalness: 0.0 });
  const blushMat = makeMat({
    color: 0xfba4b4,
    roughness: 0.72,
    metalness: 0.0,
    transparent: true,
    opacity: 0.55,
  });

  const faceGroup = new THREE.Group();
  faceGroup.name = 'stickman_face';
  headGroup.add(faceGroup);

  // Sculpted ears
  const earGeo = trackGeo(new THREE.SphereGeometry(r * 0.24, 8, 8));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, bodyWhiteMat);
    ear.scale.set(0.42, 1.0, 0.72);
    ear.position.set(side * r * 0.96, headCenterY - r * 0.02, r * 0.06);
    faceGroup.add(ear);
  }

  // Expressive Eyes (sclera + colored iris + sharp pupil + catchlight + upper lash arc)
  const scleraGeo = trackGeo(new THREE.SphereGeometry(r * 0.24, 10, 8));
  const irisGeo = trackGeo(new THREE.SphereGeometry(r * 0.145, 8, 8));
  const pupilGeo = trackGeo(new THREE.SphereGeometry(r * 0.095, 8, 8));
  const glintGeo = trackGeo(new THREE.SphereGeometry(r * 0.042, 6, 6));
  const lashGeo = trackGeo(new THREE.BoxGeometry(r * 0.46, r * 0.056, r * 0.065));
  const browGeo = trackGeo(new THREE.CapsuleGeometry(r * 0.06, r * 0.3, 4, 8));
  const cheekGeo = trackGeo(new THREE.SphereGeometry(r * 0.14, 8, 6));

  for (const side of [-1, 1]) {
    // Eye white (slightly oval)
    const sclera = new THREE.Mesh(scleraGeo, scleraMat);
    sclera.scale.set(1.08, 1.12, 0.55);
    sclera.position.set(side * eyeX, eyeY, frontZ + r * 0.06);
    faceGroup.add(sclera);

    // Iris
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.scale.set(1.0, 1.05, 0.5);
    iris.position.set(side * eyeX, eyeY - r * 0.01, frontZ - r * 0.032);
    faceGroup.add(iris);

    // Pupil
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.scale.set(1.0, 1.0, 0.48);
    pupil.position.set(side * eyeX, eyeY - r * 0.01, frontZ - r * 0.064);
    faceGroup.add(pupil);

    // Bright white specular catchlight dot
    const glint = new THREE.Mesh(glintGeo, scleraMat);
    glint.position.set(side * eyeX + r * 0.052, eyeY + r * 0.052, frontZ - r * 0.088);
    faceGroup.add(glint);

    // Crisp upper eyelid lash line
    const lash = new THREE.Mesh(lashGeo, pupilMat);
    lash.position.set(side * eyeX, eyeY + r * 0.185, frontZ - r * 0.015);
    lash.rotation.z = side * -0.06;
    faceGroup.add(lash);

    // Sculpted arched eyebrow ("bhuru")
    const brow = new THREE.Mesh(browGeo, browHairMat);
    brow.rotation.z = Math.PI / 2 + side * browTilt;
    brow.position.set(side * (eyeX + r * 0.02), eyeY + r * 0.36, frontZ - r * 0.018);
    faceGroup.add(brow);

    // Subtle soft cheek warmth
    const cheek = new THREE.Mesh(cheekGeo, blushMat);
    cheek.scale.set(1.25, 0.65, 0.25);
    cheek.position.set(side * (eyeX + r * 0.22), headCenterY - r * 0.22, frontZ + r * 0.18);
    faceGroup.add(cheek);
  }

  // Sculpted subtle white nose
  const nose = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(r * 0.135, r * 0.34, 7)),
    bodyWhiteMat,
  );
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, headCenterY - r * 0.16, frontZ - r * 0.068);
  faceGroup.add(nose);

  // Expressive Mouth ("mukh")
  const mouthY = headCenterY - r * 0.44;
  if (mouthStyle === 'shout') {
    const openMouth = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(r * 0.21, 10, 8)),
      mouthInnerMat,
    );
    openMouth.scale.set(1.22, 0.94, 0.38);
    openMouth.position.set(0, mouthY, frontZ + r * 0.05);
    faceGroup.add(openMouth);
  } else {
    const smileArc = new THREE.Mesh(
      trackGeo(
        new THREE.TorusGeometry(
          r * (mouthStyle === 'determined' ? 0.25 : 0.27),
          r * 0.056,
          6,
          14,
          Math.PI * 0.78,
        ),
      ),
      mouthLineMat,
    );
    smileArc.position.set(0, mouthY + (mouthStyle === 'determined' ? -r * 0.06 : r * 0.09), frontZ + r * 0.036);
    smileArc.rotation.z = mouthStyle === 'determined' ? Math.PI * 0.11 : Math.PI * 1.11;
    faceGroup.add(smileArc);
  }
}

/**
 * Adds a full sculpted 3D human hair base (crown + back + side locks + front bangs/fringe)
 * so every white stickman looks unmistakably lively from BOTH the front face and the rear chase camera.
 */
export function attachStickmanHair(
  headGroup: THREE.Group,
  headCenterY: number,
  hairMat: THREE.MeshStandardMaterial,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  headRadius = 0.098,
  hasFullBack = true,
): void {
  const r = headRadius;

  const hairGroup = new THREE.Group();
  hairGroup.name = 'stickman_hair';
  headGroup.add(hairGroup);

  // Thick rounded hair cap covering top & back of skull
  const crown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(r * 1.13, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat,
  );
  crown.scale.set(0.98, 1.06, 1.08);
  crown.position.set(0, headCenterY + r * 0.16, r * 0.14);
  crown.rotation.x = 0.34;
  crown.castShadow = true;
  hairGroup.add(crown);

  // Full rear nape coverage so hair reads boldly from behind in chase camera
  if (hasFullBack) {
    const backHair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(r * 0.96, 12, 10)),
      hairMat,
    );
    backHair.scale.set(0.98, 0.9, 0.62);
    backHair.position.set(0, headCenterY + r * 0.02, r * 0.56);
    backHair.castShadow = true;
    hairGroup.add(backHair);
  }

  // Front layered bangs / fringe framing above eyebrows
  const fringe = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(r * 0.24, r * 0.92, 5, 10)),
    hairMat,
  );
  fringe.rotation.z = Math.PI / 2 - 0.1;
  fringe.rotation.x = 0.25;
  fringe.position.set(0, headCenterY + r * 0.72, -r * 0.62);
  fringe.scale.set(1.0, 1.0, 0.72);
  hairGroup.add(fringe);

  // Side hair tufts / sideburns
  const sideGeo = trackGeo(new THREE.CapsuleGeometry(r * 0.16, r * 0.42, 4, 8));
  for (const side of [-1, 1]) {
    const tuft = new THREE.Mesh(sideGeo, hairMat);
    tuft.position.set(side * r * 0.88, headCenterY + r * 0.18, r * 0.05);
    tuft.rotation.z = side * -0.1;
    hairGroup.add(tuft);
  }
}
