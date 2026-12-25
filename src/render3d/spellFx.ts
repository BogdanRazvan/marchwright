/**
 * Spell shapes for the battle: light pillars, ice / thorn / rock spikes, rune circles, smoke, spinning
 * blades, hex shield domes, lightning and a target mark. Each is told apart by silhouette first, then
 * colour (see docs/GRAPHICS.md). Cosmetic only; pooled; textures are drawn on canvases at start-up.
 * Every effect takes a start time, which may lie in the future (it stays hidden until then), so an
 * impact can be scheduled to land with its projectile.
 */
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  Sprite,
  TorusGeometry,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type Object3D,
  type Texture,
} from 'three';

import type { InkMark } from '../art/spellLook';
import { markMaterial, markTextures } from './inkMarks';
import { flatFloor, type FloorLift } from './fx3d';

type Follow = () => Vector3 | null;

/** How dark an ink mark gets at its strongest. */
const INK_ALPHA = 0.72;

/** What a strand between two points is: an iron chain, a rope, or a thin line of ink. */
export type StrandKind = 'chain' | 'rope' | 'ink' | 'beam';

interface Item {
  obj: Object3D;
  pool: string;
  start: number;
  dur: number;
  /** t in [0, 1) of the effect's life; `age` in seconds. */
  tick: (t: number, age: number) => void;
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): Texture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  if (g) draw(g, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Bright at the base, fading up; soft at both sides of the strip (for open cylinders). */
const pillarTexture = (): Texture =>
  canvasTexture(64, (g, s) => {
    const v = g.createLinearGradient(0, s, 0, 0);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    v.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, s, s);
  });

/** A magic circle: two rings, a star of lines and runic ticks. */
const runeTexture = (): Texture =>
  canvasTexture(256, (g, s) => {
    const c = s / 2;
    g.translate(c, c);
    g.strokeStyle = '#fff';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 0, c - 6, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, c - 30, 0, Math.PI * 2);
    g.stroke();
    // Seven-pointed star.
    g.beginPath();
    for (let i = 0; i <= 7; i++) {
      const a = -Math.PI / 2 + ((i * 3) % 7) * ((Math.PI * 2) / 7);
      g.lineTo(Math.cos(a) * (c - 30), Math.sin(a) * (c - 30));
    }
    g.stroke();
    // Runes between the rings.
    g.lineWidth = 4;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      g.save();
      g.rotate(a);
      g.beginPath();
      g.moveTo(-5, -(c - 12));
      g.lineTo(0, -(c - 24));
      g.lineTo(5, -(c - 12));
      if (i % 2) {
        g.moveTo(-4, -(c - 18));
        g.lineTo(4, -(c - 18));
      }
      g.stroke();
      g.restore();
    }
  });

/** Honeycomb lines for shield domes. */
const hexTexture = (): Texture =>
  canvasTexture(128, (g, s) => {
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 3;
    const r = s / 8;
    const h = Math.sqrt(3) * r;
    for (let row = -1; row < 6; row++)
      for (let col = -1; col < 6; col++) {
        const x = col * r * 3 + (row % 2 ? r * 1.5 : 0);
        const y = row * (h / 2);
        g.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = (i * Math.PI) / 3;
          g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        g.stroke();
      }
    // Soft glow so the dome reads as a field, not just lines.
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(0, 0, s, s);
  });

/** A lumpy soft puff for smoke and mist. */
const puffTexture = (): Texture =>
  canvasTexture(64, (g, s) => {
    for (let i = 0; i < 7; i++) {
      const x = s / 2 + (Math.random() - 0.5) * s * 0.3;
      const y = s / 2 + (Math.random() - 0.5) * s * 0.3;
      const r = s * (0.22 + Math.random() * 0.12);
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(255,255,255,0.55)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
    }
  });

const additive = (map: Texture | null = null): MeshBasicMaterial =>
  new MeshBasicMaterial({
    map,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });

export type SpikeKind = 'ice' | 'thorn' | 'rock';

export class SpellFx {
  /** The floor's lift under a point, set by the view (spec 0097). */
  floor: FloorLift = flatFloor;
  /** Glowing, additive effects (the effects scene). */
  readonly group = new Group();
  /** Solid, lit pieces such as spikes (the main scene, so they are lit and cast shadows). */
  readonly solid = new Group();
  private readonly items: Item[] = [];
  private readonly pools = new Map<string, Object3D[]>();
  private readonly tex = {
    pillar: pillarTexture(),
    rune: runeTexture(),
    hex: hexTexture(),
    puff: puffTexture(),
  };
  private readonly geo = {
    pillar: new CylinderGeometry(1, 1, 1, 24, 1, true),
    cone: new ConeGeometry(0.1, 1, 6),
    plane: new PlaneGeometry(1, 1),
    sphere: new SphereGeometry(1, 28, 18),
    blade: new RingGeometry(0.72, 1, 20, 1, 0, Math.PI * 0.55),
    seg: new CylinderGeometry(1, 1, 1, 5, 1, true),
    gem: new OctahedronGeometry(1, 0),
    ring: new RingGeometry(0.86, 1, 40),
    thinRing: new RingGeometry(0.93, 1, 48),
    link: new TorusGeometry(0.05, 0.014, 5, 10),
  };
  private readonly markTex = new Map<string, ReturnType<typeof markTextures>>();
  private readonly spikeMat: Record<SpikeKind, MeshStandardMaterial> = {
    ice: new MeshStandardMaterial({
      color: '#cdefff',
      emissive: '#5fc4ff',
      emissiveIntensity: 0.55,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
    }),
    thorn: new MeshStandardMaterial({ color: '#4d6b2c', emissive: '#1d2e0c', roughness: 0.8 }),
    rock: new MeshStandardMaterial({ color: '#8a7357', roughness: 0.95, flatShading: true }),
  };
  private readonly up = new Vector3(0, 1, 0);
  private readonly dir = new Vector3();
  private readonly tmp = new Vector3();

  // ------------------------------------------------------------------------- pooling

  private take<T extends Object3D>(pool: string, make: () => T, solid = false): T {
    const list = this.pools.get(pool);
    const reused = list?.pop() as T | undefined;
    const obj = reused ?? make();
    if (!reused) (solid ? this.solid : this.group).add(obj);
    obj.visible = false;
    return obj;
  }

  private run(obj: Object3D, pool: string, start: number, dur: number, tick: Item['tick']): void {
    this.items.push({ obj, pool, start, dur, tick });
  }

  update(now: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it) continue;
      const age = now - it.start;
      if (age < 0) {
        it.obj.visible = false;
        continue;
      }
      const t = age / it.dur;
      if (t >= 1) {
        it.obj.visible = false;
        let list = this.pools.get(it.pool);
        if (!list) this.pools.set(it.pool, (list = []));
        list.push(it.obj);
        this.items.splice(i, 1);
        continue;
      }
      it.obj.visible = true;
      it.tick(t, age);
    }
  }

  clear(): void {
    for (const it of this.items) {
      it.obj.visible = false;
      let list = this.pools.get(it.pool);
      if (!list) this.pools.set(it.pool, (list = []));
      list.push(it.obj);
    }
    this.items.length = 0;
  }

  dispose(): void {
    this.clear();
    for (const root of [this.group, this.solid])
      root.traverse((o) => {
        if (o instanceof Mesh || o instanceof Sprite) {
          const m = o.material as MeshBasicMaterial;
          // Spike materials are shared and disposed below.
          if (!Object.values(this.spikeMat).includes(m as unknown as MeshStandardMaterial)) m.dispose();
        }
      });
    for (const g of Object.values(this.geo)) g.dispose();
    for (const t of Object.values(this.tex)) t.dispose();
    for (const t of this.markTex.values()) {
      t.map.dispose();
      t.order.dispose();
    }
    this.markTex.clear();
    for (const m of Object.values(this.spikeMat)) m.dispose();
    this.group.clear();
    this.solid.clear();
  }

  // ------------------------------------------------------------------------- effects

  /** A column of light striking down at `at` (smites, judgements, a construct being called in). */
  pillar(
    at: Vector3,
    color: string,
    now: number,
    o: { radius?: number; height?: number; dur?: number } = {},
  ): void {
    const r = o.radius ?? 0.45;
    const h = o.height ?? 4.5;
    const mesh = this.take('pillar', () => new Mesh(this.geo.pillar, additive(this.tex.pillar)));
    const mat = mesh.material;
    mat.color.set(color).multiplyScalar(1.4);
    const base = this.floor(at.z);
    mesh.position.set(at.x, base + h / 2, at.z);
    this.run(mesh, 'pillar', now, o.dur ?? 0.7, (t) => {
      // Slams down thin and bright, widens, then thins out as it fades.
      const grow = Math.min(1, t * 6);
      mesh.scale.set(
        r * (0.4 + 0.6 * grow) * (1 - 0.5 * t),
        h * grow,
        r * (0.4 + 0.6 * grow) * (1 - 0.5 * t),
      );
      mesh.position.y = base + h - (h * grow) / 2;
      mat.opacity = t < 0.15 ? 1 : (1 - t) / 0.85;
    });
  }

  /** A ring of spikes bursting out of the ground and sinking back (ice, thorns, rock). */
  spikes(
    at: Vector3,
    kind: SpikeKind,
    now: number,
    o: { count?: number; radius?: number; height?: number; dur?: number; inner?: boolean } = {},
  ): void {
    const count = o.count ?? 9;
    const radius = o.radius ?? 0.6;
    const height = o.height ?? 0.7;
    for (let i = 0; i < count; i++) {
      const mesh = this.take(`spike-${kind}`, () => new Mesh(this.geo.cone, this.spikeMat[kind]), true);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const d = (o.inner ? Math.random() : 0.65 + Math.random() * 0.35) * radius;
      const x = at.x + Math.cos(a) * d;
      const z = at.z + Math.sin(a) * d;
      // Leaning outward, each a little different.
      mesh.rotation.set(Math.sin(a) * 0.35, Math.random() * Math.PI, -Math.cos(a) * 0.35);
      const hh = height * (0.6 + Math.random() * 0.6);
      const delay = Math.random() * 0.08;
      mesh.castShadow = kind !== 'ice';
      this.run(mesh, `spike-${kind}`, now + delay, o.dur ?? 1.1, (t) => {
        const rise = t < 0.12 ? t / 0.12 : 1;
        const over = t < 0.2 ? 1 + 0.25 * Math.sin((t / 0.2) * Math.PI) : 1;
        const sink = t > 0.75 ? (t - 0.75) / 0.25 : 0;
        const s = hh * rise * over;
        mesh.scale.set(1 + 0.4 * (hh / height), s, 1 + 0.4 * (hh / height));
        mesh.position.set(x, this.floor(at.z) + s / 2 - sink * s, z);
      });
    }
  }

  /** A magic circle on the ground, turning (casting tells, holy ground, buffs). */
  rune(
    at: Vector3 | Follow,
    color: string,
    now: number,
    o: { radius?: number; dur?: number; spin?: number; alpha?: number } = {},
  ): void {
    const mesh = this.take('rune', () => {
      const m = new Mesh(this.geo.plane, additive(this.tex.rune));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 3;
      return m;
    });
    const mat = mesh.material;
    mat.color.set(color).multiplyScalar(1.3);
    const r = o.radius ?? 0.6;
    const spin = o.spin ?? 1.4;
    const alpha = o.alpha ?? 0.9;
    const follow = typeof at === 'function' ? at : null;
    if (!follow)
      mesh.position.set((at as Vector3).x, 0.09 + this.floor((at as Vector3).z), (at as Vector3).z);
    this.run(mesh, 'rune', now, o.dur ?? 0.9, (t, age) => {
      const p = follow?.();
      if (p) mesh.position.set(p.x, 0.09 + this.floor(p.z), p.z);
      const open = Math.min(1, t * 5);
      const s = r * 2 * (0.6 + 0.4 * open);
      mesh.scale.set(s, s, 1);
      mesh.rotation.z = age * spin;
      mat.opacity = alpha * (t < 0.7 ? open : (1 - t) / 0.3);
    });
  }

  /** Billowing puffs (smoke bombs, mist, poison clouds). Not additive: smoke can be dark. */
  smoke(
    at: Vector3,
    color: string,
    now: number,
    o: { radius?: number; puffs?: number; dur?: number } = {},
  ): void {
    const n = o.puffs ?? 12;
    const radius = o.radius ?? 0.7;
    for (let i = 0; i < n; i++) {
      const sp = this.take('puff', () => {
        const s = new Sprite(
          new SpriteMaterial({
            map: this.tex.puff,
            transparent: true,
            depthWrite: false,
            blending: NormalBlending,
          }),
        );
        s.renderOrder = 4;
        return s;
      });
      sp.material.color.set(color);
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * radius * 0.5;
      const x0 = at.x + Math.cos(a) * d;
      const z0 = at.z + Math.sin(a) * d;
      const out = radius * (0.6 + Math.random() * 0.5);
      const y0 = 0.15 + Math.random() * 0.5;
      const size = 0.5 + Math.random() * 0.5;
      const spin = (Math.random() - 0.5) * 1.5;
      this.run(sp, 'puff', now + Math.random() * 0.12, (o.dur ?? 1.4) * (0.8 + Math.random() * 0.4), (t) => {
        const e = 1 - (1 - t) * (1 - t);
        sp.position.set(x0 + Math.cos(a) * out * e, y0 + 0.35 * e, z0 + Math.sin(a) * out * e);
        sp.scale.setScalar(size * (0.6 + 0.9 * e));
        sp.material.rotation = spin * t;
        sp.material.opacity = 0.85 * (t < 0.1 ? t / 0.1 : 1 - (t - 0.1) / 0.9);
      });
    }
  }

  /** Blades whirling around a unit (saw spins, blade dances). */
  blades(
    follow: Follow,
    color: string,
    now: number,
    o: { radius?: number; dur?: number; count?: number } = {},
  ): void {
    const count = o.count ?? 3;
    const radius = o.radius ?? 0.75;
    const root = this.take('blades', () => {
      const g = new Group();
      for (let i = 0; i < 4; i++) {
        const m = new Mesh(this.geo.blade, additive());
        m.rotation.x = -Math.PI / 2;
        g.add(m);
      }
      return g;
    });
    root.children.forEach((c, i) => {
      c.visible = i < count;
      c.rotation.z = (i / count) * Math.PI * 2;
      ((c as Mesh).material as MeshBasicMaterial).color.set(color).multiplyScalar(1.5);
    });
    this.run(root, 'blades', now, o.dur ?? 0.7, (t, age) => {
      const p = follow();
      if (p) root.position.set(p.x, 0.45 + this.floor(p.z), p.z);
      root.rotation.y = -age * 16;
      const s = radius * (0.5 + 0.5 * Math.min(1, t * 4));
      root.scale.set(s, 1, s);
      for (const c of root.children)
        ((c as Mesh).material as MeshBasicMaterial).opacity = t < 0.75 ? 0.95 : (1 - t) / 0.25;
    });
  }

  /** A honeycomb shield dome around a unit. */
  dome(
    follow: Follow,
    color: string,
    now: number,
    o: { radius?: number; dur?: number; alpha?: number } = {},
  ): void {
    const alpha = o.alpha ?? 1;
    const mesh = this.take('dome', () => new Mesh(this.geo.sphere, additive(this.tex.hex)));
    const mat = mesh.material;
    mat.color.set(color);
    const r = o.radius ?? 0.62;
    this.run(mesh, 'dome', now, o.dur ?? 1.1, (t, age) => {
      const p = follow();
      if (p) mesh.position.copy(p);
      const pop =
        t < 0.15
          ? 0.7 + 0.45 * Math.sin((t / 0.15) * (Math.PI / 2))
          : 1.15 - 0.15 * Math.min(1, (t - 0.15) * 4);
      mesh.scale.setScalar(r * pop);
      mesh.rotation.y = age * 0.6;
      mat.opacity = alpha * (t < 0.15 ? 0.9 : 0.55 * (1 - (t - 0.15) / 0.85) + 0.05);
    });
  }

  /** A jagged bolt of energy that flickers between two points. */
  lightning(
    from: Vector3,
    to: Vector3,
    color: string,
    now: number,
    o: { dur?: number; width?: number } = {},
  ): void {
    const segs = 9;
    const root = this.take('bolt', () => {
      const g = new Group();
      for (let i = 0; i < segs; i++) {
        const m = new Mesh(this.geo.seg, additive());
        m.material.depthTest = false;
        m.renderOrder = 7;
        g.add(m);
      }
      return g;
    });
    const width = o.width ?? 0.035;
    const pts: Vector3[] = Array.from({ length: segs + 1 }, () => new Vector3());
    const a = from.clone();
    const b = to.clone();
    const len = a.distanceTo(b);
    let jitterAt = -1;
    for (const c of root.children)
      ((c as Mesh).material as MeshBasicMaterial).color.set(color).multiplyScalar(1.8);
    this.run(root, 'bolt', now, o.dur ?? 0.35, (t, age) => {
      if (age - jitterAt > 0.05) {
        jitterAt = age;
        for (let i = 0; i <= segs; i++) {
          const k = i / segs;
          const amp = i === 0 || i === segs ? 0 : len * 0.06;
          pts[i]
            ?.lerpVectors(a, b, k)
            .add(
              this.tmp.set(
                (Math.random() - 0.5) * amp,
                (Math.random() - 0.5) * amp,
                (Math.random() - 0.5) * amp,
              ),
            );
        }
      }
      root.children.forEach((c, i) => {
        const p = pts[i];
        const q = pts[i + 1];
        if (!p || !q) return;
        const m = c as Mesh;
        m.position.copy(p).add(q).multiplyScalar(0.5);
        m.scale.set(width * (1 - 0.6 * t), p.distanceTo(q), width * (1 - 0.6 * t));
        m.quaternion.setFromUnitVectors(this.up, this.dir.subVectors(q, p).normalize());
        (m.material as MeshBasicMaterial).opacity = (1 - t) * (0.7 + 0.3 * Math.random());
      });
    });
  }

  /** A turning crystal and ring floating over a marked unit's head. */
  mark(follow: Follow, color: string, now: number, o: { dur?: number } = {}): void {
    const root = this.take('mark', () => {
      const g = new Group();
      const gem = new Mesh(this.geo.gem, additive());
      gem.scale.set(0.09, 0.16, 0.09);
      const ring = new Mesh(this.geo.ring, additive());
      ring.rotation.x = -Math.PI / 2;
      ring.scale.setScalar(0.22);
      g.add(gem, ring);
      return g;
    });
    for (const c of root.children)
      ((c as Mesh).material as MeshBasicMaterial).color.set(color).multiplyScalar(1.5);
    this.run(root, 'mark', now, o.dur ?? 1.1, (t, age) => {
      const p = follow();
      if (p) root.position.set(p.x, p.y + 0.35 + 0.05 * Math.sin(age * 8), p.z);
      root.rotation.y = age * 5;
      const drop = t < 0.15 ? 1 - t / 0.15 : 0;
      root.position.y += drop * 0.6;
      const ring = root.children[1];
      if (ring) ring.scale.setScalar(0.22 * (1 + 0.25 * Math.sin(age * 10)));
      for (const c of root.children)
        ((c as Mesh).material as MeshBasicMaterial).opacity = t < 0.8 ? 1 : (1 - t) / 0.2;
    });
  }

  // ------------------------------------------------------------------------- ink and frames (spec 0091)

  /**
   * A brush mark written on the board at `at`, black ink with the ability's colour: it writes itself on
   * over `write` seconds, holds, then fades. `angle` turns its +x toward a world direction.
   */
  ink(
    at: Vector3 | Follow,
    mark: InkMark,
    color: string,
    now: number,
    o: {
      radius?: number;
      dur?: number;
      write?: number;
      angle?: number;
      stamp?: boolean;
      /** World width across the mark, for a long narrow one (a line); square when left out. */
      width?: number;
    } = {},
  ): void {
    const key = `${mark}|${color}`;
    let tex = this.markTex.get(key);
    if (!tex) this.markTex.set(key, (tex = markTextures(mark, color)));
    const pool = 'ink';
    const mesh = this.take(
      pool,
      () => {
        const m = new Mesh(this.geo.plane, markMaterial(tex.map, tex.order));
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 2;
        return m;
      },
      // With the effects, not the scene: the scene's alpha is the figure mask the outline reads.
    );
    const mat = mesh.material;
    const u = mat.uniforms as Record<string, { value: unknown }>;
    if (u.map) u.map.value = tex.map;
    if (u.order) u.order.value = tex.order;
    const r = o.radius ?? 0.7;
    const dur = o.dur ?? 1.6;
    const write = Math.min(dur * 0.6, o.write ?? 0.45);
    mesh.rotation.z = o.angle ?? 0;
    const follow = typeof at === 'function' ? at : null;
    const fixed = follow ? null : (at as Vector3).clone();
    this.run(mesh, pool, now, dur, (t, age) => {
      const p = follow?.() ?? fixed;
      if (p) mesh.position.set(p.x, 0.1 + this.floor(p.z), p.z);
      // A seal is pressed down: it lands a little big and settles.
      const press = o.stamp ? 1 + 0.18 * Math.max(0, 1 - age / 0.12) : 1;
      mesh.scale.set(r * 2 * press, (o.width ?? r * 2) * press, 1);
      if (u.reveal) u.reveal.value = Math.min(1.06, (age / write) * 1.06);
      // Ink stays a little see-through, so a mark never reads as a hole or a cast shadow.
      if (u.opacity) u.opacity.value = INK_ALPHA * (t < 0.65 ? 1 : (1 - t) / 0.35);
    });
  }

  /** A thin flat ring on the ground around a unit, in plain colour, no glow (the caster's frame). */
  halo(
    at: Vector3 | Follow,
    color: string,
    now: number,
    o: { radius?: number; dur?: number; alpha?: number } = {},
  ): void {
    const mesh = this.take('halo', () => {
      const m = new Mesh(
        this.geo.thinRing,
        new MeshBasicMaterial({ transparent: true, depthWrite: false, side: DoubleSide }),
      );
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 3;
      return m;
    });
    const mat = mesh.material;
    mat.color.set(color);
    const r = o.radius ?? 0.55;
    const alpha = o.alpha ?? 0.95;
    const follow = typeof at === 'function' ? at : null;
    const fixed = follow ? null : (at as Vector3).clone();
    this.run(mesh, 'halo', now, o.dur ?? 0.9, (t) => {
      const p = follow?.() ?? fixed;
      if (p) mesh.position.set(p.x, 0.11 + this.floor(p.z), p.z);
      // Draws in tight, then holds.
      const s = r * (1.25 - 0.25 * Math.min(1, t * 6));
      mesh.scale.set(s, s, 1);
      mat.opacity = alpha * (t < 0.1 ? t / 0.1 : t > 0.7 ? (1 - t) / 0.3 : 1);
    });
  }

  /**
   * A strand from one point to another: an iron chain or a rope that pays out over `reach` seconds and
   * then holds whatever it caught, or a thin ink line on the ground (the caster's tether).
   */
  strand(
    from: Follow,
    to: Follow,
    kind: StrandKind,
    color: string,
    now: number,
    o: { dur?: number; reach?: number } = {},
  ): void {
    // One straight piece: a stroke of ink on the ground, or a beam of light (spec 0166).
    const straight = kind === 'ink' || kind === 'beam';
    const n = straight ? 1 : 16;
    const pool = `strand-${kind}`;
    const root = this.take(pool, () => {
      const g = new Group();
      for (let i = 0; i < n; i++) {
        const m =
          kind === 'chain'
            ? new Mesh(this.geo.link, new MeshBasicMaterial({ transparent: true }))
            : new Mesh(this.geo.seg, new MeshBasicMaterial({ transparent: true, depthWrite: !straight }));
        g.add(m);
      }
      return g;
    });
    for (const c of root.children) ((c as Mesh).material as MeshBasicMaterial).color.set(color);
    const reach = o.reach ?? 0;
    const a = new Vector3();
    const b = new Vector3();
    const p = new Vector3();
    const q = new Vector3();
    this.run(root, pool, now, o.dur ?? 0.8, (t, age) => {
      const f = from();
      const g = to();
      if (!f || !g) {
        root.visible = false;
        return;
      }
      a.copy(f);
      b.copy(g);
      if (kind === 'ink') {
        // Along the ground just over the feet (0.06 over the floor), raised half included (spec 0097).
        a.y += 0.06;
        b.y += 0.06;
      }
      const k = reach > 0 ? Math.min(1, age / reach) : 1;
      b.lerpVectors(a, b, k);
      const fade = t > 0.75 ? (1 - t) / 0.25 : 1;
      const len = a.distanceTo(b);
      root.children.forEach((c, i) => {
        const m = c as Mesh;
        const mat = m.material as MeshBasicMaterial;
        mat.opacity = (kind === 'ink' ? 0.7 : 1) * fade;
        if (straight) {
          m.position.copy(a).add(b).multiplyScalar(0.5);
          const wide = kind === 'beam' ? 0.07 : 0.018;
          m.scale.set(wide, Math.max(0.001, len), wide);
          m.quaternion.setFromUnitVectors(this.up, this.dir.subVectors(b, a).normalize());
          return;
        }
        // A slight sag while it is slack, pulled straight once it has caught.
        const s0 = i / n;
        const s1 = (i + 1) / n;
        const sag = (s: number): number => 4 * s * (1 - s) * 0.12 * (1 - k);
        p.lerpVectors(a, b, s0);
        p.y -= sag(s0);
        q.lerpVectors(a, b, s1);
        q.y -= sag(s1);
        m.position.copy(p).add(q).multiplyScalar(0.5);
        this.dir.subVectors(q, p);
        const d = this.dir.length();
        if (d < 1e-5) {
          m.visible = false;
          return;
        }
        m.visible = true;
        this.dir.divideScalar(d);
        if (kind === 'chain') {
          // Links alternate their turn along the chain; each is stretched to fill its share.
          m.quaternion.setFromUnitVectors(this.tmp.set(1, 0, 0), this.dir);
          m.rotateX(i % 2 ? Math.PI / 2 : 0);
          m.scale.set(Math.max(0.2, d / 0.09), 1, 1);
        } else {
          m.quaternion.setFromUnitVectors(this.up, this.dir);
          m.scale.set(0.014, d, 0.014);
        }
      });
      if (len < 1e-4) root.visible = false;
    });
  }
}

/** Brighten a hex colour toward white (for cores), returned as a CSS string. */
export function lift(color: string, k: number): string {
  return `#${new Color(color).lerp(new Color('#ffffff'), k).getHexString()}`;
}
