import * as THREE from 'three';
import { forwardFromYaw, rightFromYaw } from './trackData';
import type { PodiumRole, RaceStanding, RunnerId, SampledPose } from './types';

export interface PodiumSlotPlacement {
  rank: 1 | 2 | 3;
  runnerId: RunnerId;
  name: string;
  role: Exclude<PodiumRole, 'none'>;
  /** Offset along podium right (+X = screen right, -X = screen left when facing camera) */
  lateralOffset: number;
  stepHeight: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  yaw: number;
}

export interface ChampionshipPodiumLayout {
  centerX: number;
  centerY: number;
  centerZ: number;
  podiumYaw: number;
  runnerFacingYaw: number;
  slots: [PodiumSlotPlacement, PodiumSlotPlacement, PodiumSlotPlacement];
  hiddenRunnerIds: RunnerId[];
}

export const PODIUM_STEP_SPEC = {
  second: { rank: 2 as const, lateralOffset: -1.78, height: 0.78, width: 1.42, depth: 1.38 },
  first: { rank: 1 as const, lateralOffset: 0.0, height: 1.28, width: 1.62, depth: 1.48 },
  third: { rank: 3 as const, lateralOffset: 1.78, height: 0.50, width: 1.42, depth: 1.38 },
};

/**
 * Pure placement calculator for the 3 Championship winners on a classic 2 - 1 - 3 podium:
 * - Left:   2nd place (Silver medal + clapping)
 * - Center: 1st place (Tallest step + Golden Trophy celebration)
 * - Right:  3rd place (Bronze medal + clapping)
 */
export function computeChampionshipPodiumLayout(
  finishPose: SampledPose,
  standings: RaceStanding[],
): ChampionshipPodiumLayout {
  const sorted = [...standings].sort((a, b) => a.rank - b.rank);
  const firstEntry = sorted[0];
  const secondEntry = sorted[1] ?? firstEntry;
  const thirdEntry = sorted[2] ?? secondEntry;

  const fwd = forwardFromYaw(finishPose.yaw);
  const rgt = rightFromYaw(finishPose.yaw);
  const runnerFacingYaw = finishPose.yaw + Math.PI;

  const makeSlot = (
    spec: typeof PODIUM_STEP_SPEC.first | typeof PODIUM_STEP_SPEC.second | typeof PODIUM_STEP_SPEC.third,
    entry: RaceStanding | undefined,
    role: Exclude<PodiumRole, 'none'>,
    runnerFallback: RunnerId,
  ): PodiumSlotPlacement => ({
    rank: spec.rank,
    runnerId: entry?.id ?? runnerFallback,
    name: entry?.name ?? `Runner ${spec.rank}`,
    role,
    lateralOffset: spec.lateralOffset,
    stepHeight: spec.height,
    worldX: finishPose.x + rgt.x * spec.lateralOffset + fwd.x * 0.05,
    worldY: finishPose.y + spec.height,
    worldZ: finishPose.z + rgt.z * spec.lateralOffset + fwd.z * 0.05,
    yaw: runnerFacingYaw,
  });

  // Strictly ordered 2 - 1 - 3 from Left (-right) -> Center (0) -> Right (+right)
  const slot2 = makeSlot(PODIUM_STEP_SPEC.second, secondEntry, 'podium_2nd', 'rival_1');
  const slot1 = makeSlot(PODIUM_STEP_SPEC.first, firstEntry, 'podium_1st', 'player');
  const slot3 = makeSlot(PODIUM_STEP_SPEC.third, thirdEntry, 'podium_3rd', 'rival_2');

  const winnerIds = new Set<RunnerId>([slot2.runnerId, slot1.runnerId, slot3.runnerId]);
  const hiddenRunnerIds = sorted
    .map((s) => s.id)
    .filter((id) => !winnerIds.has(id));

  return {
    centerX: finishPose.x,
    centerY: finishPose.y,
    centerZ: finishPose.z,
    podiumYaw: finishPose.yaw,
    runnerFacingYaw,
    slots: [slot2, slot1, slot3],
    hiddenRunnerIds,
  };
}

function createRankPlaqueTexture(
  rankLabel: '1' | '2' | '3',
  accentHex: string,
  badgeBgHex: string,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 128);

  // Outer medallion ring
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fillStyle = badgeBgHex;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Bold rank numeral
  ctx.fillStyle = rankLabel === '1' ? '#0f172a' : '#0f172a';
  ctx.font = '900 66px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rankLabel, 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PodiumVisualsHandle {
  root: THREE.Group;
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Builds the 3D Championship 2-1-3 Winner Podium stage with metallic Gold/Silver/Bronze
 * step caps, glowing "2 / 1 / 3" plaques facing the camera, carpeted base plinth, and twin trophy stanchions.
 */
export function createChampionshipPodiumVisuals(): PodiumVisualsHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();

  const carpetMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85, metalness: 0.04 }),
  );
  const navyBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.28 }),
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.88,
    }),
  );
  const silverTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.14,
      roughness: 0.24,
      metalness: 0.82,
    }),
  );
  const bronzeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x9a3412,
      emissiveIntensity: 0.16,
      roughness: 0.28,
      metalness: 0.78,
    }),
  );

  // Red carpet & stepped base plinth
  const carpet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.6, 0.05, 3.2)), carpetMat);
  carpet.position.set(0, 0.025, 0.1);
  carpet.receiveShadow = true;
  root.add(carpet);

  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.1, 2.0)), goldTrimMat);
  plinth.position.set(0, 0.08, 0);
  plinth.receiveShadow = true;
  root.add(plinth);

  const buildTier = (
    spec: typeof PODIUM_STEP_SPEC.first | typeof PODIUM_STEP_SPEC.second | typeof PODIUM_STEP_SPEC.third,
    trimMat: THREE.MeshStandardMaterial,
    plaqueTex: THREE.CanvasTexture | null,
  ) => {
    const bodyHeight = spec.height - 0.09;
    const tierBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width - 0.06, bodyHeight, spec.depth - 0.06)),
      navyBodyMat,
    );
    tierBody.position.set(spec.lateralOffset, bodyHeight * 0.5, 0);
    tierBody.castShadow = true;
    tierBody.receiveShadow = true;
    root.add(tierBody);

    const topCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spec.width, 0.09, spec.depth)),
      trimMat,
    );
    topCap.position.set(spec.lateralOffset, spec.height - 0.045, 0);
    topCap.castShadow = true;
    topCap.receiveShadow = true;
    root.add(topCap);

    // Front numeral plaque facing +Z (towards camera)
    const plaqueSize = spec.rank === 1 ? 0.62 : 0.44;
    if (plaqueTex) {
      textures.push(plaqueTex);
    }
    const plaqueMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        color: plaqueTex ? 0xffffff : 0xfacc15,
        roughness: 0.35,
        metalness: 0.25,
      }),
    );
    const plaque = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(plaqueSize, plaqueSize)),
      plaqueMat,
    );
    plaque.position.set(
      spec.lateralOffset,
      Math.max(0.28, spec.height * 0.52),
      spec.depth * 0.5 - 0.015,
    );
    root.add(plaque);
  };

  buildTier(
    PODIUM_STEP_SPEC.second,
    silverTrimMat,
    createRankPlaqueTexture('2', '#f8fafc', '#cbd5e1'),
  );
  buildTier(
    PODIUM_STEP_SPEC.first,
    goldTrimMat,
    createRankPlaqueTexture('1', '#fef08a', '#facc15'),
  );
  buildTier(
    PODIUM_STEP_SPEC.third,
    bronzeTrimMat,
    createRankPlaqueTexture('3', '#fed7aa', '#fb923c'),
  );

  // Twin golden side victory torch pillars framing the 2-1-3 podium
  const beaconMeshes: THREE.Mesh[] = [];
  const beaconMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 1.85, 10)),
      navyBodyMat,
    );
    pillar.position.set(side * 2.95, 0.925, -0.35);
    pillar.castShadow = true;
    root.add(pillar);

    const collar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.14, 10)),
      goldTrimMat,
    );
    collar.position.set(side * 2.95, 1.86, -0.35);
    root.add(collar);

    const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), beaconMat);
    orb.position.set(side * 2.95, 2.08, -0.35);
    root.add(orb);
    beaconMeshes.push(orb);
  }

  return {
    root,
    update(elapsed: number) {
      for (let i = 0; i < beaconMeshes.length; i++) {
        beaconMeshes[i].rotation.y = elapsed * 1.8 + i * Math.PI * 0.5;
        beaconMeshes[i].position.y = 2.08 + Math.sin(elapsed * 4.2 + i) * 0.06;
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

/**
 * Builds a composite multi-part 3D Golden Championship Trophy for the 1st-place winner.
 */
export function createGoldenTrophyProp(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): THREE.Group {
  const trophy = new THREE.Group();

  const plinthMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.35 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.28,
      roughness: 0.16,
      metalness: 0.92,
    }),
  );
  const gemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 0.72,
      roughness: 0.12,
      metalness: 0.4,
    }),
  );

  // Dark marble base
  const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.135, 0.08, 12)), plinthMat);
  base.position.y = 0.04;
  trophy.add(base);

  // Gold plinth trim
  const trim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.035, 12)), goldMat);
  trim.position.y = 0.095;
  trophy.add(trim);

  // Fluted stem + mid collar
  const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.06, 0.12, 10)), goldMat);
  stem.position.y = 0.17;
  trophy.add(stem);

  // Sculpted chalice cup (LatheGeometry silhouette)
  const cupPoints = [
    new THREE.Vector2(0.042, 0.22),
    new THREE.Vector2(0.105, 0.27),
    new THREE.Vector2(0.145, 0.39),
    new THREE.Vector2(0.158, 0.46),
    new THREE.Vector2(0.138, 0.465),
    new THREE.Vector2(0.095, 0.32),
    new THREE.Vector2(0.02, 0.25),
  ];
  const cup = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(cupPoints, 16)), goldMat);
  cup.castShadow = true;
  trophy.add(cup);

  // Twin curved victory handles that meet the champion's raised hands
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.075, 0.017, 6, 14, Math.PI * 1.1)),
      goldMat,
    );
    handle.position.set(side * 0.145, 0.38, 0);
    handle.rotation.z = side * -Math.PI * 0.55;
    trophy.add(handle);
  }

  // Radiant crown star crest inside the cup lip
  const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), gemMat);
  star.position.y = 0.51;
  trophy.add(star);

  return trophy;
}

/**
 * Builds a gleaming 3D Neck Medal (V-ribbon + metallic bezel + embossed Silver/Bronze medallion)
 * worn by the 2nd and 3rd place podium finishers while clapping.
 */
export function createNeckMedalProp(
  rank: 2 | 3,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): THREE.Group {
  const medal = new THREE.Group();

  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rank === 2 ? 0x2563eb : 0xea580c,
      roughness: 0.65,
      metalness: 0.06,
    }),
  );
  const discMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rank === 2 ? 0xe2e8f0 : 0xd97706,
      emissive: rank === 2 ? 0x94a3b8 : 0x9a3412,
      emissiveIntensity: 0.22,
      roughness: 0.18,
      metalness: 0.9,
    }),
  );
  const centerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: rank === 2 ? 0xf8fafc : 0xfb923c,
      emissive: rank === 2 ? 0xcbd5e1 : 0xc2410c,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.85,
    }),
  );

  // V-shaped satin ribbon strands from collar down to chest clasp
  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.028, 0.2, 0.014)),
      ribbonMat,
    );
    strap.position.set(side * 0.045, 0.095, 0.012);
    strap.rotation.z = side * 0.34;
    strap.rotation.x = 0.12;
    medal.add(strap);
  }

  // Metallic clasp + bevelled circular medal disc facing -Z (front of chest)
  const bezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.056, 0.012, 8, 16)),
    discMat,
  );
  bezel.position.set(0, -0.022, -0.008);
  medal.add(bezel);

  const disc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.054, 0.054, 0.016, 16)),
    centerMat,
  );
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, -0.022, -0.008);
  medal.add(disc);

  return medal;
}
