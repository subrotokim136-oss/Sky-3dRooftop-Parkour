import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  age: number;
  maxAge: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  gravity: number;
}

const MAX_PARTICLES = 180;
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class ParticlePool {
  public readonly mesh: THREE.InstancedMesh;
  private slots: ParticleSlot[] = [];
  private cursor = 0;
  private geo: THREE.BufferGeometry;
  private mat: THREE.MeshBasicMaterial;

  constructor() {
    this.geo = new THREE.OctahedronGeometry(0.16, 0);
    this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, MAX_PARTICLES);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.slots.push({
        active: false,
        age: 0,
        maxAge: 0.4,
        x: 0,
        y: -500,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        gravity: 9.8,
      });
      _dummy.position.set(0, -500, 0);
      _dummy.scale.setScalar(0.0001);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      this.mesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public emitBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: number,
    speed = 4.2,
    size = 1.0,
    gravity = 9.0,
  ): void {
    _color.setHex(hexColor);
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const p = this.slots[idx];
      const theta = Math.random() * Math.PI * 2;
      const lift = 0.35 + Math.random() * 0.9;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.active = true;
      p.age = 0;
      p.maxAge = 0.28 + Math.random() * 0.28;
      p.x = x + (Math.random() - 0.5) * 0.35;
      p.y = y + (Math.random() - 0.5) * 0.25;
      p.z = z + (Math.random() - 0.5) * 0.35;
      p.vx = Math.cos(theta) * spd;
      p.vy = lift * spd;
      p.vz = Math.sin(theta) * spd;
      p.size = size * (0.7 + Math.random() * 0.6);
      p.gravity = gravity;
      this.mesh.setColorAt(idx, _color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Horizontal shockwave ring burst for crisp Double Jump aerial feedback */
  public emitRingBurst(
    x: number,
    y: number,
    z: number,
    count = 14,
    hexColor = 0x38bdf8,
    accentHex = 0xfef08a,
    radiusSpeed = 4.6,
    size = 0.95,
  ): void {
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const p = this.slots[idx];
      const angle = (i / count) * Math.PI * 2;
      p.active = true;
      p.age = 0;
      p.maxAge = 0.34;
      p.x = x + Math.cos(angle) * 0.28;
      p.y = y;
      p.z = z + Math.sin(angle) * 0.28;
      p.vx = Math.cos(angle) * radiusSpeed;
      p.vy = 0.55;
      p.vz = Math.sin(angle) * radiusSpeed;
      p.size = size * (i % 2 === 0 ? 1.05 : 0.78);
      p.gravity = 1.6;
      _color.setHex(i % 2 === 0 ? hexColor : accentHex);
      this.mesh.setColorAt(idx, _color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** Crisp golden sparkle burst on coin collection */
  public emitSparkleBurst(x: number, y: number, z: number): void {
    this.emitBurst(x, y, z, 7, 0xfacc15, 4.1, 0.92, 4.8);
    this.emitBurst(x, y + 0.08, z, 4, 0xfef9c3, 3.2, 0.72, 2.5);
  }

  public update(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.slots[i];
      if (!p.active) continue;
      anyDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const lifeT = 1 - p.age / p.maxAge;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.age * 7, p.age * 9, p.age * 5);
      _dummy.scale.setScalar(Math.max(0.001, p.size * lifeT));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (anyDirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}

interface FloatingTextSlot {
  active: boolean;
  age: number;
  maxAge: number;
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
}

const MAX_FLOATING_POPUPS = 14;

/**
 * Lightweight zero-GC pooled 3D floating "+1" feedback sprites for coin pickups.
 */
export class FloatingTextPool {
  public readonly group = new THREE.Group();
  private slots: FloatingTextSlot[] = [];
  private cursor = 0;
  private texture: THREE.CanvasTexture;

  constructor() {
    this.texture = createPlusOneTexture();
    for (let i = 0; i < MAX_FLOATING_POPUPS; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      sprite.scale.set(1.1, 0.55, 1);
      this.group.add(sprite);
      this.slots.push({ active: false, age: 0, maxAge: 0.62, sprite, mat });
    }
  }

  public spawn(x: number, y: number, z: number): void {
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_FLOATING_POPUPS;
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.62;
    slot.sprite.visible = true;
    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.set(0.85, 0.42, 1);
    slot.mat.opacity = 1;
  }

  public update(dt: number): void {
    for (let i = 0; i < MAX_FLOATING_POPUPS; i++) {
      const slot = this.slots[i];
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age >= slot.maxAge) {
        slot.active = false;
        slot.sprite.visible = false;
        continue;
      }
      const t = slot.age / slot.maxAge;
      slot.sprite.position.y += dt * (2.6 * (1 - t * 0.45));
      const popScale = t < 0.16 ? 0.72 + (t / 0.16) * 0.52 : 1.24 - (t - 0.16) * 0.25;
      slot.sprite.scale.set(1.15 * popScale, 0.58 * popScale, 1);
      slot.mat.opacity = t > 0.45 ? Math.max(0, 1 - (t - 0.45) / 0.55) : 1;
    }
  }

  public dispose(): void {
    for (const s of this.slots) {
      s.mat.dispose();
    }
    this.texture.dispose();
  }
}

function createPlusOneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 64);
  ctx.font = '900 44px Fredoka, Plus Jakarta Sans, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0f172a';
  ctx.strokeText('+1', 64, 34);
  const grad = ctx.createLinearGradient(0, 12, 0, 54);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.45, '#facc15');
  grad.addColorStop(1, '#f59e0b');
  ctx.fillStyle = grad;
  ctx.fillText('+1', 64, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
