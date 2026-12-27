/**
 * 3D battle effects: glowing particles, ground shockwaves, shield bubbles and projectiles.
 * Cosmetic only (Math.random is fine), pooled, additive-blended for a magical glow.
 */
import {
  AdditiveBlending,
  CylinderGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  NearestFilter,
  NormalBlending,
  type Camera,
  type Texture,
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
} from 'three';
import { Shots } from './shots';

/**
 * How far the floor at world depth `z` stands above the flat board (spec 0097): a siege raises the enemy half,
 * and a ground effect laid there rises with it. The view sets it from its arena; flat everywhere by default.
 */
export type FloorLift = (z: number) => number;
export const flatFloor: FloorLift = () => 0;

function glowTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.25, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** One hard white pixel, tinted by its material. */
function chipTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 2;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 2, 2);
  }
  const t = new CanvasTexture(c);
  t.magFilter = NearestFilter;
  t.colorSpace = SRGBColorSpace;
  return t;
}

function starTexture(): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    g.translate(32, 32);
    g.fillStyle = '#fff';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 11 : 28;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

interface Particle {
  sprite: Sprite;
  active: boolean;
  start: number;
  life: number;
  pos: Vector3;
  vel: Vector3;
  gravity: number;
  size: number;
}

interface Timed {
  mesh: Mesh;
  active: boolean;
  start: number;
  dur: number;
  r0: number;
  r1: number;
  alpha: number;
  follow: (() => Vector3 | null) | null;
}

export interface ParticleOpts {
  count?: number;
  spread?: number;
  speed?: number;
  rise?: number;
  gravity?: number;
  life?: number;
  size?: number;
  star?: boolean;
  /** A hard square of colour instead of a glow: a chip of what broke (spec 0167). */
  pixel?: boolean;
}

interface TrailPoint {
  readonly tip: Vector3;
  readonly base: Vector3;
  readonly t: number;
}

/** A fading ribbon swept by a weapon between its base and tip. */
class Trail {
  readonly mesh: Mesh;
  readonly points: TrailPoint[] = [];
  private readonly positions: Float32Array;
  private readonly alphas: Float32Array;
  static readonly MAX = 24;
  static readonly LIFE = 0.16;

  /**
   * `life`: seconds a sample stays visible. `edge`: alpha of the base edge relative to the tip
   * (weapon swings fade toward the hilt; projectile streaks are even across).
   */
  constructor(
    color: string | number | Color,
    private readonly life = Trail.LIFE,
    private readonly edge = 0.15,
    private readonly strength = 0.85,
  ) {
    const geo = new BufferGeometry();
    this.positions = new Float32Array(Trail.MAX * 2 * 3);
    this.alphas = new Float32Array(Trail.MAX * 2);
    geo.setAttribute('position', new BufferAttribute(this.positions, 3));
    geo.setAttribute('alpha', new BufferAttribute(this.alphas, 1));
    const idx: number[] = [];
    for (let i = 0; i < Trail.MAX - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(idx);
    const mat = new ShaderMaterial({
      uniforms: { color: { value: new Color(color) }, strength: { value: strength } },
      vertexShader: `attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 color; uniform float strength; varying float vA; void main(){ gl_FragColor = vec4(color * 1.6, vA * strength); }`,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      // Drawn in the effects pass, which has no scene depth to test against.
      depthTest: false,
      side: DoubleSide,
    });
    this.mesh = new Mesh(geo, mat);
    this.mesh.frustumCulled = false;
  }

  setColor(color: Color): void {
    ((this.mesh.material as ShaderMaterial).uniforms.color?.value as Color).copy(color);
  }

  reset(): void {
    this.points.length = 0;
  }

  push(tip: Vector3, base: Vector3, now: number): void {
    this.points.push({ tip: tip.clone(), base: base.clone(), t: now });
    if (this.points.length > Trail.MAX) this.points.shift();
  }

  update(now: number): void {
    while (this.points.length && now - (this.points[0]?.t ?? now) > this.life) this.points.shift();
    const n = this.points.length;
    for (let i = 0; i < Trail.MAX; i++) {
      const p = this.points[Math.min(i, n - 1)];
      if (!p || n < 2) {
        this.alphas[i * 2] = 0;
        this.alphas[i * 2 + 1] = 0;
        continue;
      }
      this.positions.set([p.tip.x, p.tip.y, p.tip.z, p.base.x, p.base.y, p.base.z], i * 6);
      const a = i < n ? Math.max(0, 1 - (now - p.t) / this.life) * (i / Math.max(1, n - 1)) : 0;
      this.alphas[i * 2] = a;
      this.alphas[i * 2 + 1] = a * this.edge;
    }
    const geo = this.mesh.geometry;
    (geo.getAttribute('position') as BufferAttribute).needsUpdate = true;
    (geo.getAttribute('alpha') as BufferAttribute).needsUpdate = true;
    this.mesh.visible = n >= 2;
  }
}

export class Fx3D {
  /** The floor's lift under a point, set by the view (spec 0097). */
  floor: FloorLift = flatFloor;
  readonly group = new Group();
  private readonly glow = glowTexture();
  private readonly star = starTexture();
  private readonly chip = chipTexture();
  private readonly particles: Particle[] = [];
  private readonly rings: Timed[] = [];
  private readonly bubbles: Timed[] = [];
  private readonly slashes: Timed[] = [];
  private readonly beams: { mesh: Mesh; active: boolean; start: number; dur: number; width: number }[] = [];
  /** Everything in the air. */
  readonly shots: Shots;

  constructor() {
    this.shots = new Shots(this);
    this.group.add(this.shots.group);
  }
  private readonly tmp = new Vector3();
  private readonly dir = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly aim = new Vector3();
  private readonly side = new Vector3();
  private readonly tip = new Vector3();
  private readonly base = new Vector3();
  private readonly trails = new Map<number, Trail>();

  /** Add a sample to a unit's weapon trail. */
  trailPoint(id: number, tip: Vector3, base: Vector3, color: string | number, now: number): void {
    let t = this.trails.get(id);
    if (!t) {
      // Weapon swings: a short, light streak (it draws over the body, so it must stay subtle).
      t = new Trail(color, 0.11, 0.1, 0.32);
      this.trails.set(id, t);
      this.group.add(t.mesh);
    }
    t.push(tip, base, now);
  }

  /** Share of particles spawned (spec 0070 N: reduced motion halves them); a single one always shows. */
  particleScale = 1;

  particlesAt(at: Vector3, color: string | number | Color, now: number, o: ParticleOpts = {}): void {
    const want = o.count ?? 10;
    const count = want <= 1 ? want : Math.max(1, Math.round(want * this.particleScale));
    for (let i = 0; i < count; i++) {
      const p = this.acquireParticle(o.pixel ? this.chip : o.star ? this.star : this.glow);
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * (o.spread ?? 0.15);
      const sp = (o.speed ?? 0.8) * (0.5 + Math.random() * 0.8);
      p.active = true;
      p.start = now;
      p.life = (o.life ?? 0.7) * (0.7 + Math.random() * 0.6);
      p.pos.set(at.x + Math.cos(a) * r, at.y + (Math.random() - 0.5) * r, at.z + Math.sin(a) * r);
      p.vel.set(Math.cos(a) * sp, (o.rise ?? 0.4) + (Math.random() - 0.3) * sp, Math.sin(a) * sp);
      p.gravity = o.gravity ?? 0;
      p.size = (o.size ?? 0.12) * (0.7 + Math.random() * 0.6);
      p.sprite.material.color.set(color);
      p.sprite.visible = true;
      p.sprite.position.copy(p.pos);
      p.sprite.scale.setScalar(p.size);
    }
  }

  /** Expanding ground ring (shockwave). */
  ring(
    at: Vector3,
    r0: number,
    r1: number,
    color: string | number,
    now: number,
    dur = 0.5,
    alpha = 0.9,
  ): void {
    let t = this.rings.find((q) => !q.active);
    if (!t) {
      const mesh = new Mesh(
        new RingGeometry(0.82, 1, 48),
        new MeshBasicMaterial({
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          side: DoubleSide,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.group.add(mesh);
      t = { mesh, active: false, start: 0, dur: 0, r0: 0, r1: 0, alpha: 1, follow: null };
      this.rings.push(t);
    }
    this.startTimed(t, at, r0, r1, color, now, dur, alpha, null);
    t.mesh.position.y = 0.08 + this.floor(at.z);
  }

  /** A bolt of light from caster to target that flashes and fades (instant single-target spells). */
  beam(from: Vector3, to: Vector3, color: string | number, now: number, dur = 0.24, width = 0.05): void {
    let b = this.beams.find((q) => !q.active);
    if (!b) {
      const mesh = new Mesh(
        new CylinderGeometry(1, 1, 1, 8, 1, true),
        new MeshBasicMaterial({
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          depthTest: false,
        }),
      );
      mesh.renderOrder = 6;
      mesh.visible = false;
      this.group.add(mesh);
      b = { mesh, active: false, start: 0, dur: 0, width: 0 };
      this.beams.push(b);
    }
    const len = from.distanceTo(to);
    b.mesh.position.copy(from).add(to).multiplyScalar(0.5);
    b.mesh.scale.set(width, len, width);
    // Cylinders stand on +y: tip it over to lie from `from` to `to`.
    b.mesh.quaternion.setFromUnitVectors(this.up, this.dir.subVectors(to, from).normalize());
    (b.mesh.material as MeshBasicMaterial).color.set(color).multiplyScalar(1.6);
    b.active = true;
    b.start = now;
    b.dur = dur;
    b.width = width;
    b.mesh.visible = true;
  }

  /** A quick crescent swept across the point of impact, facing along `dir` (horizontal). */
  slash(at: Vector3, dir: Vector3, color: string | number, now: number, size = 0.3): void {
    let t = this.slashes.find((q) => !q.active);
    if (!t) {
      const mesh = new Mesh(
        new RingGeometry(0.78, 1, 28, 1, -1.1, 2.2),
        new MeshBasicMaterial({
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          depthTest: false,
          side: DoubleSide,
        }),
      );
      mesh.renderOrder = 6;
      mesh.visible = false;
      this.group.add(mesh);
      t = { mesh, active: false, start: 0, dur: 0, r0: 0, r1: 0, alpha: 1, follow: null };
      this.slashes.push(t);
    }
    this.startTimed(t, at, size * 0.7, size, color, now, 0.14, 0.5, null);
    // Lie the arc across the blow: face the swing direction, tilted like a diagonal cut.
    t.mesh.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
    t.mesh.rotateX(-Math.PI / 2 + 0.5);
    t.mesh.rotateZ(Math.PI / 2 + (Math.random() - 0.5) * 0.8);
  }

  /** Translucent sphere that pops around a unit (shield gained, area blast core). */
  bubble(
    at: Vector3,
    r0: number,
    r1: number,
    color: string | number,
    now: number,
    dur = 0.6,
    alpha = 0.45,
    follow: (() => Vector3 | null) | null = null,
  ): void {
    let t = this.bubbles.find((q) => !q.active);
    if (!t) {
      const mesh = new Mesh(
        new SphereGeometry(1, 24, 16),
        new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false }),
      );
      mesh.visible = false;
      this.group.add(mesh);
      t = { mesh, active: false, start: 0, dur: 0, r0: 0, r1: 0, alpha: 1, follow: null };
      this.bubbles.push(t);
    }
    this.startTimed(t, at, r0, r1, color, now, dur, alpha, follow);
  }

  /** Advance: `now` in fx seconds, `tick` battle ticks. */
  update(now: number, tick: number, camera: Camera): void {
    this.shots.update(now, tick, camera);
    for (const t of this.trails.values()) t.update(now);
    for (const p of this.particles) {
      if (!p.active) continue;
      const age = now - p.start;
      const t = age / p.life;
      if (t >= 1 || age < 0) {
        if (t >= 1) p.active = false;
        p.sprite.visible = false;
        continue;
      }
      p.sprite.visible = true;
      p.sprite.position.set(
        p.pos.x + p.vel.x * age,
        p.pos.y + p.vel.y * age - 0.5 * p.gravity * age * age,
        p.pos.z + p.vel.z * age,
      );
      p.sprite.material.opacity = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      p.sprite.scale.setScalar(p.size * (1 - 0.4 * t));
    }
    for (const b of this.beams) {
      if (!b.active) continue;
      const t = (now - b.start) / b.dur;
      if (t >= 1) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      // Scheduled to start later (lands with a projectile).
      b.mesh.visible = t >= 0;
      if (t < 0) continue;
      // A hard flash that thins out as it fades.
      (b.mesh.material as MeshBasicMaterial).opacity = (1 - t) * (1 - t);
      b.mesh.scale.x = b.mesh.scale.z = Math.max(0.008, b.width * (1 - 0.7 * t));
    }
    for (const list of [this.rings, this.bubbles, this.slashes]) {
      for (const r of list) {
        if (!r.active) continue;
        const t = (now - r.start) / r.dur;
        if (t >= 1) {
          r.active = false;
          r.mesh.visible = false;
          continue;
        }
        r.mesh.visible = t >= 0;
        if (t < 0) continue;
        const e = 1 - (1 - t) * (1 - t);
        const sc = r.r0 + (r.r1 - r.r0) * e;
        r.mesh.scale.setScalar(sc);
        const f = r.follow?.();
        if (f) r.mesh.position.copy(f);
        (r.mesh.material as MeshBasicMaterial).opacity = r.alpha * (1 - t);
      }
    }
  }

  /**
   * Fill the pools ahead of a fight (spec 0070 A) and leave the meshes visible far below the board, so
   * compiling the scene compiles their shaders too; `clear` hides them again. The first heavy blow then
   * allocates nothing and compiles nothing.
   */
  prewarm(): void {
    const far = new Vector3(0, -40, 0);
    for (let i = 0; i < 6; i++) {
      this.ring(far, 0.1, 0.2, '#ffffff', 0, 0.01);
      this.slash(far, this.up, '#ffffff', 0);
    }
    for (let i = 0; i < 3; i++) {
      this.bubble(far, 0.1, 0.2, '#ffffff', 0, 0.01);
      this.beam(far, this.tmp.set(0, -41, 0), '#ffffff', 0);
    }
  }

  clear(): void {
    for (const t of this.trails.values()) {
      this.group.remove(t.mesh);
      t.mesh.geometry.dispose();
      (t.mesh.material as ShaderMaterial).dispose();
    }
    this.trails.clear();
    for (const p of this.particles) {
      p.active = false;
      p.sprite.visible = false;
    }
    for (const b of this.beams) {
      b.active = false;
      b.mesh.visible = false;
    }
    for (const r of [...this.rings, ...this.bubbles, ...this.slashes]) {
      r.active = false;
      r.mesh.visible = false;
    }
    this.shots.clear();
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        (o.geometry as BufferGeometry).dispose();
        (o.material as MeshBasicMaterial).dispose();
      } else if (o instanceof Sprite) o.material.dispose();
    });
    this.glow.dispose();
    this.star.dispose();
    this.chip.dispose();
    this.shots.dispose();
  }

  private startTimed(
    t: Timed,
    at: Vector3,
    r0: number,
    r1: number,
    color: string | number,
    now: number,
    dur: number,
    alpha: number,
    follow: (() => Vector3 | null) | null,
  ): void {
    t.active = true;
    t.start = now;
    t.dur = dur;
    t.r0 = r0;
    t.r1 = r1;
    t.alpha = alpha;
    t.follow = follow;
    (t.mesh.material as MeshBasicMaterial).color.set(color);
    t.mesh.position.copy(at);
    t.mesh.scale.setScalar(r0);
    t.mesh.visible = true;
  }

  private acquireParticle(map: Texture): Particle {
    let p = this.particles.find((q) => !q.active && q.sprite.material.map === map);
    if (!p && this.particles.length > 500) p = this.particles.find((q) => q.sprite.material.map === map);
    if (!p) {
      const sprite = new Sprite(
        new SpriteMaterial({
          map,
          transparent: true,
          blending: map === this.chip ? NormalBlending : AdditiveBlending,
          depthWrite: false,
        }),
      );
      sprite.visible = false;
      this.group.add(sprite);
      p = {
        sprite,
        active: false,
        start: 0,
        life: 1,
        pos: new Vector3(),
        vel: new Vector3(),
        gravity: 0,
        size: 0.1,
      };
      this.particles.push(p);
    }
    return p;
  }
}
