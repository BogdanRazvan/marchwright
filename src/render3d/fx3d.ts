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
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  NearestFilter,
  type Camera,
  type Texture,
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
} from 'three';
import type { Projectile } from '../art/look3d';
import type { MachineId } from '../forge/machines/types';
import { ammoGeometry } from './machines';
import { boulderMesh } from './boulder';
import { PIXEL } from './pixel';

/**
 * How far the floor at world depth `z` stands above the flat board (spec 0097): a siege raises the enemy half,
 * and a ground effect laid there rises with it. The view sets it from its arena; flat everywhere by default.
 */
export type FloorLift = (z: number) => number;
export const flatFloor: FloorLift = () => 0;

/**
 * The arrow as pixel art, pointing right: fletching, shaft, steel head, then a dark outline traced
 * around it like the character sprites, so it reads as one of them in flight.
 */
const ARROW_ROWS = [
  '.ff..................hh.',
  '..ff.................hHh',
  '.sssssssssssssssssssshHHH',
  '..FF.................hHh',
  '.FF..................hh.',
];
const ARROW_COLORS: Record<string, string> = {
  f: '#efe6d2', // fletching, lit
  F: '#b9ab92', // fletching, shade
  s: '#8a5a2e', // ash shaft
  h: '#9aa3ad', // iron head
  H: '#e6ecf2', // its bright edge
};
const ARROW_OUTLINE = '#1d1612';

/** A crossbow's quarrel, pointing right: short and thick, two small stiff vanes, a heavy square head. */
const QUARREL_ROWS = ['vv..........hh.', 'VsssssssssshhHh', 'VsssssssssshhHH', 'vv..........hh.'];
const QUARREL_COLORS: Record<string, string> = {
  v: '#d9ccb0', // vane, lit
  V: '#a8987a', // vane, shade
  s: '#6e4a2a', // dark oak shaft
  h: '#8a939d', // iron head
  H: '#e6ecf2', // its bright edge
};

/** A thrown harpoon, pointing right: a coil of rope behind, a long shaft, a barbed iron head. */
const HARPOON_ROWS = [
  '..r.....................b.....',
  'rr.rsssssssssssssssssssshhhH..',
  'r.r.sssssssssssssssssssshhhHHH',
  '.r......................b.....',
];
const HARPOON_COLORS: Record<string, string> = {
  r: '#c9b48a', // rope
  s: '#7a5230', // ash shaft
  h: '#7d8590', // iron
  b: '#5f666e', // the barbs
  H: '#dfe5ea', // the bright point
};

/** A paper talisman (ofuda): a pale strip inked in red, fluttering end over end. */
const OFUDA_ROWS = ['pppp', 'pRRp', 'pppp', 'pRpp', 'pRRp', 'ppRp', 'pRpp', 'pppp'];
const OFUDA_COLORS: Record<string, string> = {
  p: '#f3ead2', // paper
  R: '#b8322a', // cinnabar ink
};

/** The Jōnin's throwing star, spun in flight: four long steel points around a bright hub. */
const SHURIKEN_ROWS = [
  '....s....',
  '....s....',
  '...sHs...',
  '..shWhs..',
  'sHhWWWhHs',
  '..shWhs..',
  '...sHs...',
  '....s....',
  '....s....',
];
const SHURIKEN_COLORS: Record<string, string> = {
  s: '#6c7684', // steel, shade
  h: '#a9b4be', // steel
  H: '#d6dde4', // its bright edge
  W: '#f4f8fb', // the polished hub
};

/**
 * Ability props (spec 0091 H): real things thrown in a fight, drawn like the arrows. A hurled axe, a
 * plague flask, a herb poultice, a grave hook on its chain, a bone, a carved rune stone, a feather.
 */
const AXE_ROWS = [
  '....HHH...',
  '...Hhhhh..',
  '..Hhhhhhh.',
  'ssssssshh.',
  '..Hhhhhhh.',
  '...Hhhhh..',
  '....HHH...',
];
const AXE_COLORS: Record<string, string> = { s: '#7a5230', h: '#8a939d', H: '#e6ecf2' };
const FLASK_ROWS = ['..cc..', '..gg..', '.gGGg.', 'gGLGGg', 'gGGGGg', 'gGGGGg', '.gggg.'];
const FLASK_COLORS: Record<string, string> = { c: '#8a5a2e', g: '#3d5a24', G: '#8fcf3a', L: '#e8ffb0' };
const HERBS_ROWS = ['.l...l.', 'lLl.lLl', '.lLlLl.', '..lLl..', '..www..', '.wWWWw.', '.wWWWw.', '..www..'];
const HERBS_COLORS: Record<string, string> = { l: '#3f7f2a', L: '#7fc04a', w: '#b9a77e', W: '#efe3c2' };
const HOOK_ROWS = ['cc.cc.....hh.', '.cc.cc...h..h', '..........h..', '.......h..h..', '........hh...'];
const HOOK_COLORS: Record<string, string> = { c: '#5b5560', h: '#9aa3ad' };
const BONE_ROWS = ['bb......bb', 'bBBBBBBBBb', 'bb......bb'];
const BONE_COLORS: Record<string, string> = { b: '#d8ccaa', B: '#f1e8cf' };
const RUNE_ROWS = ['.ssss.', 'ssRsss', 'sRRRss', 'ssRsss', 'ssRsss', '.ssss.'];
const RUNE_COLORS: Record<string, string> = { s: '#8b8a86', R: '#5fb2ff' };
const FEATHER_ROWS = ['.....ww', '...wwWw', '..wWWw.', '.wWWw..', 'wWw....', 'q......'];
const FEATHER_COLORS: Record<string, string> = { w: '#e9e2cf', W: '#ffffff', q: '#8a7a5a' };

/** Ability props that fly like cards, and how they turn in flight. */
export type PropKind = 'axe' | 'flask' | 'herbs' | 'hook' | 'bone' | 'rune' | 'feather';
const PROP_ART: Record<PropKind, readonly [readonly string[], Record<string, string>]> = {
  axe: [AXE_ROWS, AXE_COLORS],
  flask: [FLASK_ROWS, FLASK_COLORS],
  herbs: [HERBS_ROWS, HERBS_COLORS],
  hook: [HOOK_ROWS, HOOK_COLORS],
  bone: [BONE_ROWS, BONE_COLORS],
  rune: [RUNE_ROWS, RUNE_COLORS],
  feather: [FEATHER_ROWS, FEATHER_COLORS],
};
/** Turns per second of a tumbling prop (0: it points along its flight, like an arrow). */
const PROP_SPIN: Record<PropKind, number> = {
  axe: 18,
  flask: 9,
  herbs: 5,
  hook: 0,
  bone: 14,
  rune: 6,
  feather: 4,
};
const isProp = (k: ShotKind): k is PropKind => k in PROP_ART;

/** What a projectile is: the same kinds as a unit's `Projectile` (look3d), and the ability props. */
/** `boulder`: the siege catapult's stone (spec 0104), the same mesh as the one in its cup. */
export type ShotKind = Projectile | PropKind | 'boulder';

/** A dwarf's iron shot (spec 0112). */
const BALL_ROWS = ['.kkkk.', 'kgmmmk', 'kmmmdk', 'kmmmdk', 'kmmddk', '.kkkk.'];
/** A brass cog, as the Tinkerer throws them (spec 0112). */
const COG_ROWS = [
  '..gg.gg..',
  '.gmmmmmm.',
  'gmg...mdd',
  'gm.....md',
  '.m.....m.',
  'gm.....md',
  'mmm...mdd',
  '.mmmmddd.',
  '..dd.dd..',
];
const COG_COLORS: Record<string, string> = { g: '#f2c98a', m: '#c9853e', d: '#8a5324' };
const BALL_COLORS: Record<string, string> = { k: '#1a1420', g: '#a9b4be', m: '#4a4650', d: '#2c2830' };

function arrowTexture(): { tex: Texture; w: number; h: number } {
  return pixelTexture(ARROW_ROWS, ARROW_COLORS);
}

/** Pixel art rows to a texture, with a dark outline traced around it like the character sprites. */
function pixelTexture(
  art: readonly string[],
  colors: Record<string, string>,
): { tex: Texture; w: number; h: number } {
  const width = Math.max(...art.map((r) => r.length));
  const rows = art.map((r) => r.padEnd(width, '.'));
  const w = (rows[0]?.length ?? 0) + 2;
  const h = rows.length + 2;
  const filled = (x: number, y: number): boolean => (rows[y - 1]?.[x - 1] ?? '.') !== '.';
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = rows[y - 1]?.[x - 1] ?? '.';
      const col =
        ch !== '.'
          ? colors[ch]
          : filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)
            ? ARROW_OUTLINE
            : undefined;
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  const tex = new CanvasTexture(c);
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = SRGBColorSpace;
  return { tex, w, h };
}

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

interface Shot {
  /** Arrow model or orb sprites; +z points along the flight. */
  root: Group;
  kind: ShotKind;
  active: boolean;
  /** Battle tick the projectile leaves the hand (after the draw / cast wind-up). */
  releaseTick: number;
  endTick: number;
  launched: boolean;
  from: Vector3;
  to: () => Vector3 | null;
  last: Vector3;
  /** Peak height of the flight arc above the straight line. */
  arc: number;
  color: Color;
  /** Short fading ribbon behind the projectile. */
  trail: Trail;
  /** Fx second of the last mote (orbs shed a few soft motes). */
  emitAt: number;
  /** Tinted parts: arrow fletching, or the orb's halo. */
  tint: MeshBasicMaterial | SpriteMaterial;
  halo: Sprite | null;
  /** The arrow's pixel art card, turned each frame to its flight on screen. */
  card: Sprite | null;
  /** The machine whose bolt or stone this is (shot kind 'machine'). */
  machine: MachineId | null;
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
  private arrow: { tex: Texture; w: number; h: number } | null = null;
  private shurikenArt: { tex: Texture; w: number; h: number } | null = null;
  private cardArt: Partial<
    Record<
      'quarrel' | 'harpoon' | 'ofuda' | 'ball' | 'cog' | PropKind,
      { tex: Texture; w: number; h: number }
    >
  > = {};
  private readonly star = starTexture();
  private readonly particles: Particle[] = [];
  private readonly rings: Timed[] = [];
  private readonly bubbles: Timed[] = [];
  private readonly slashes: Timed[] = [];
  private readonly beams: { mesh: Mesh; active: boolean; start: number; dur: number; width: number }[] = [];
  private readonly shots: Shot[] = [];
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
      const p = this.acquireParticle(o.star ?? false);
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

  /**
   * Projectile from `from` homing on `to()`. It leaves at `releaseTick` (defaults to
   * `startTick`) and lands exactly at `endTick` (battle ticks).
   */
  shoot(
    kind: ShotKind,
    from: Vector3,
    to: () => Vector3 | null,
    startTick: number,
    endTick: number,
    color: string | number,
    releaseTick = startTick,
    machine: MachineId | null = null,
  ): void {
    // A machine without its id has nothing to throw: an arrow stands in.
    if (kind === 'machine' && !machine) kind = 'bolt';
    let s = this.shots.find((q) => !q.active && q.kind === kind && q.machine === machine);
    if (!s) {
      s =
        kind === 'boulder'
          ? this.makeBoulder()
          : kind === 'machine' && machine
            ? this.makeMachineShot(machine)
            : kind === 'bolt'
              ? this.makeArrow()
              : kind === 'shuriken'
                ? this.makeShuriken()
                : kind === 'quarrel' ||
                    kind === 'harpoon' ||
                    kind === 'ofuda' ||
                    kind === 'ball' ||
                    kind === 'cog' ||
                    isProp(kind)
                  ? this.makeCard(kind)
                  : this.makeOrb();
      this.group.add(s.root, s.trail.mesh);
      this.shots.push(s);
    }
    s.active = true;
    s.launched = false;
    s.releaseTick = Math.max(startTick, Math.min(releaseTick, endTick - 1));
    s.endTick = Math.max(endTick, s.releaseTick + 1);
    s.from.copy(from);
    s.last.copy(to() ?? from);
    s.to = to;
    const dist = Math.hypot(s.last.x - from.x, s.last.z - from.z);
    // Arrows loft over the battlefield; magic and thrown stars fly flatter; a ballista's bolt flies
    // near flat, a thrown stone in a high arc.
    s.arc =
      kind === 'boulder'
        ? Math.min(2.4, 0.6 + dist * 0.28)
        : kind === 'machine'
          ? machine === 'ballista'
            ? Math.min(0.12, dist * 0.015)
            : Math.min(2.4, 0.6 + dist * 0.28)
          : kind === 'bolt'
            ? Math.min(0.6, 0.12 + dist * 0.07)
            : kind === 'ball'
              ? Math.min(0.9, dist * 0.1)
              : kind === 'quarrel'
                ? Math.min(0.25, 0.05 + dist * 0.03) // a crossbow shoots flat
                : kind === 'harpoon' || kind === 'axe' || kind === 'hook' || kind === 'bone'
                  ? Math.min(0.5, 0.1 + dist * 0.08) // thrown, a short lob
                  : kind === 'flask' || kind === 'herbs' || kind === 'rune'
                    ? Math.min(1.6, 0.4 + dist * 0.18) // tossed high
                    : Math.min(0.25, dist * 0.03);
    s.color.set(color);
    if (kind === 'orb') {
      // Magic should glow: greys become a pale arcane blue, every hue is lifted toward white.
      const hsl = { h: 0, s: 0, l: 0 };
      s.color.getHSL(hsl);
      if (hsl.s < 0.2) s.color.set('#bcd8ff');
      else s.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.max(0.55, hsl.l));
    }
    // The arrow keeps its drawn colours; the orb's halo takes the caster's.
    if (s.card || kind === 'machine' || kind === 'boulder') s.tint.color.set(0xffffff);
    else s.tint.color.copy(s.color);
    if (kind === 'orb') s.tint.color.multiplyScalar(1.5);
    s.trail.setColor(kind === 'orb' ? s.color : new Color('#fff4dc'));
    s.trail.reset();
    s.emitAt = 0;
    s.root.position.copy(from);
    s.root.visible = false;
  }

  /** Advance: `now` in fx seconds, `tick` battle ticks. Returns impacts of shots that landed. */
  update(
    now: number,
    tick: number,
    onLand?: (at: Vector3, kind: ShotKind, color: Color) => void,
    camera?: Camera,
  ): void {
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
    for (const s of this.shots) {
      s.trail.update(now);
      if (!s.active) continue;
      const target = s.to();
      if (target) s.last.copy(target);
      if (tick < s.releaseTick) continue;
      if (!s.launched) {
        s.launched = true;
        s.root.visible = true;
        // A small release flash at the bow or hand.
        this.particlesAt(s.from, s.kind === 'orb' ? s.color : '#fff1cf', now, {
          count: 1,
          spread: 0,
          speed: 0,
          rise: 0,
          life: 0.16,
          size: s.kind === 'orb' ? 0.34 : 0.2,
        });
      }
      const t = (tick - s.releaseTick) / (s.endTick - s.releaseTick);
      if (t >= 1) {
        s.active = false;
        s.root.visible = false;
        onLand?.(s.last, s.kind, s.color);
        continue;
      }
      // Position on a parabolic arc, facing along its tangent (nose up, then down).
      const h = 4 * t * (1 - t);
      this.tmp.lerpVectors(s.from, s.last, t);
      this.tmp.y += s.arc * h;
      s.root.position.copy(this.tmp);
      this.dir.subVectors(s.last, s.from);
      this.dir.y += s.arc * 4 * (1 - 2 * t);
      this.dir.normalize();
      this.aim.copy(this.tmp).add(this.dir);
      s.root.lookAt(this.aim);
      // A thrown stone tumbles.
      if ((s.kind === 'machine' && s.machine !== 'ballista') || s.kind === 'boulder') s.root.rotateX(now * 9);
      if (s.kind === 'machine' || s.kind === 'boulder') continue;
      if (s.card && camera) {
        if (s.kind === 'shuriken' || s.kind === 'cog') {
          // A thrown star spins: a quarter turn every few frames reads as a whirl in pixel art.
          s.card.material.rotation = -now * 22;
          continue;
        }
        if (isProp(s.kind) && PROP_SPIN[s.kind] > 0) {
          s.card.material.rotation = -now * PROP_SPIN[s.kind];
          continue;
        }
        if (s.kind === 'ofuda') {
          // Paper flutters end over end.
          s.card.material.rotation = -now * 7;
          continue;
        }
        // Turn the pixel arrow to its flight as seen on screen.
        this.tip.copy(this.tmp).project(camera);
        this.base.copy(this.aim).project(camera);
        const aspect = (camera as Camera & { aspect?: number }).aspect ?? 1;
        s.card.material.rotation = Math.atan2(this.base.y - this.tip.y, (this.base.x - this.tip.x) * aspect);
        continue;
      }
      // Streak: a thin ribbon lying flat across the flight direction.
      this.side.set(-this.dir.z, 0, this.dir.x).normalize();
      const w = s.kind === 'bolt' || s.kind === 'quarrel' || s.kind === 'harpoon' ? 0.012 : 0.04;
      this.tip.copy(this.tmp).addScaledVector(this.side, w);
      this.base.copy(this.tmp).addScaledVector(this.side, -w);
      s.trail.push(this.tip, this.base, now);
      if (s.kind === 'orb' && s.halo) {
        s.halo.scale.setScalar(0.36 * (1 + 0.1 * Math.sin(now * 32)));
        if (now - s.emitAt > 0.035) {
          s.emitAt = now;
          this.particlesAt(this.tmp, s.color, now, {
            count: 1,
            spread: 0.02,
            speed: 0.04,
            rise: 0.03,
            life: 0.28,
            size: 0.09,
          });
        }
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
    for (const s of this.shots) {
      s.active = false;
      s.root.visible = false;
      s.trail.reset();
    }
  }

  dispose(): void {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        (o.geometry as BufferGeometry).dispose();
        (o.material as MeshBasicMaterial).dispose();
      } else if (o instanceof Sprite) o.material.dispose();
    });
    this.glow.dispose();
    this.arrow?.tex.dispose();
    this.shurikenArt?.tex.dispose();
    for (const a of Object.values(this.cardArt)) a.tex.dispose();
    this.star.dispose();
  }

  private newShot(kind: ShotKind, root: Group, tint: Shot['tint'], halo: Sprite | null, trail: Trail): Shot {
    root.visible = false;
    // Projectiles draw on top (as in most games) rather than being hidden by a unit they fly past.
    root.traverse((o) => {
      const m = (o as Mesh | Sprite).material as MeshBasicMaterial | SpriteMaterial | undefined;
      if (m) m.depthTest = false;
      o.renderOrder = 5;
    });
    trail.mesh.renderOrder = 4;
    return {
      root,
      kind,
      active: false,
      releaseTick: 0,
      endTick: 0,
      launched: false,
      from: new Vector3(),
      to: () => null,
      last: new Vector3(),
      arc: 0,
      color: new Color(),
      trail,
      emitAt: 0,
      tint,
      halo,
      card: null,
      machine: null,
    };
  }

  /** A machine's own bolt or stone (spec 0047): the forged ammo, painted, its nose along +z. */
  private makeMachineShot(id: MachineId): Shot {
    const root = new Group();
    const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });
    // A copy: the view disposes its shots' geometry, the forge's ammo is shared.
    const mesh = new Mesh(ammoGeometry(id).clone(), mat);
    root.add(mesh);
    const shot = this.newShot(
      'machine',
      root,
      new MeshBasicMaterial(),
      null,
      new Trail('#d8c8a8', 0.08, 1, 0.45),
    );
    shot.machine = id;
    return shot;
  }

  /** The siege catapult's stone (spec 0104): the very mesh its cup holds. */
  private makeBoulder(): Shot {
    const root = new Group();
    root.add(boulderMesh());
    return this.newShot('boulder', root, new MeshBasicMaterial(), null, new Trail('#d8c8a8', 0.08, 1, 0.45));
  }

  /** An arrow: a pixel art card in the characters' scale (one art pixel per sprite pixel). */
  private makeArrow(): Shot {
    const root = new Group();
    const { tex, w, h } = this.arrow ?? (this.arrow = arrowTexture());
    const mat = new SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.5, depthWrite: false });
    const card = new Sprite(mat);
    card.scale.set(w * PIXEL.worldPerSpritePixel, h * PIXEL.worldPerSpritePixel, 1);
    root.add(card);
    const shot = this.newShot('bolt', root, mat, null, new Trail('#fff4dc', 0.1, 1, 0.6));
    shot.card = card;
    return shot;
  }

  /** A quarrel, a harpoon or a talisman: a pixel art card like the arrow's (2026-12-02). */
  private makeCard(kind: 'quarrel' | 'harpoon' | 'ofuda' | 'ball' | 'cog' | PropKind): Shot {
    const root = new Group();
    const art = (this.cardArt[kind] ??= isProp(kind)
      ? pixelTexture(PROP_ART[kind][0], PROP_ART[kind][1])
      : kind === 'ball'
        ? pixelTexture(BALL_ROWS, BALL_COLORS)
        : kind === 'cog'
          ? pixelTexture(COG_ROWS, COG_COLORS)
          : kind === 'quarrel'
            ? pixelTexture(QUARREL_ROWS, QUARREL_COLORS)
            : kind === 'harpoon'
              ? pixelTexture(HARPOON_ROWS, HARPOON_COLORS)
              : pixelTexture(OFUDA_ROWS, OFUDA_COLORS));
    const mat = new SpriteMaterial({ map: art.tex, transparent: true, alphaTest: 0.5, depthWrite: false });
    const card = new Sprite(mat);
    // Props are small things drawn at twice the art scale, so a flask or a hook reads at a glance.
    const k = isProp(kind) ? 2 : 1;
    card.scale.set(art.w * PIXEL.worldPerSpritePixel * k, art.h * PIXEL.worldPerSpritePixel * k, 1);
    root.add(card);
    const trail = new Trail(kind === 'harpoon' ? '#c9b48a' : '#fff4dc', 0.08, 1, 0.5);
    const shot = this.newShot(kind, root, mat, null, trail);
    shot.card = card;
    return shot;
  }

  /** A thrown star: a pixel art card like the arrow's, spun in flight. */
  private makeShuriken(): Shot {
    const root = new Group();
    const { tex, w, h } =
      this.shurikenArt ?? (this.shurikenArt = pixelTexture(SHURIKEN_ROWS, SHURIKEN_COLORS));
    const mat = new SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.5, depthWrite: false });
    const card = new Sprite(mat);
    card.scale.set(w * PIXEL.worldPerSpritePixel, h * PIXEL.worldPerSpritePixel, 1);
    root.add(card);
    const shot = this.newShot('shuriken', root, mat, null, new Trail('#fff4dc', 0.08, 1, 0.5));
    shot.card = card;
    return shot;
  }

  /** A magic orb: a white-hot core in a softly pulsing tinted halo. */
  private makeOrb(): Shot {
    const root = new Group();
    const sprite = (color: number, opacity: number): SpriteMaterial =>
      new SpriteMaterial({
        map: this.glow,
        color,
        transparent: true,
        opacity,
        blending: AdditiveBlending,
        depthWrite: false,
      });
    const haloMat = sprite(0xffffff, 0.9);
    const halo = new Sprite(haloMat);
    halo.scale.setScalar(0.3);
    const core = new Sprite(sprite(0xffffff, 1));
    core.scale.setScalar(0.13);
    root.add(halo, core);
    return this.newShot('orb', root, haloMat, halo, new Trail('#ffffff', 0.14, 1, 0.55));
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

  private acquireParticle(star: boolean): Particle {
    const map = star ? this.star : this.glow;
    let p = this.particles.find((q) => !q.active && q.sprite.material.map === map);
    if (!p && this.particles.length > 500) p = this.particles.find((q) => q.sprite.material.map === map);
    if (!p) {
      const sprite = new Sprite(
        new SpriteMaterial({ map, transparent: true, blending: AdditiveBlending, depthWrite: false }),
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
