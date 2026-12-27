/**
 * Everything in the air (spec 0167): each shot is one pixel art card, turned to its flight as seen on
 * screen, shedding hard pixels of its own colours and breaking into them where it lands.
 */
import {
  CanvasTexture,
  Group,
  NearestFilter,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  type Camera,
  type Mesh,
  type MeshBasicMaterial,
  type Texture,
} from 'three';
import type { Projectile } from '../art/look3d';
import { SHOTS } from '../art/shots';
import { SHOT_PALETTE, type Rows, type ShotArt } from '../art/shots/brush';
import { orbArt, PROPS, type PropKind } from '../art/shots/props';
import { boulderMesh } from './boulder';
import type { Fx3D } from './fx3d';
import { PIXEL } from './pixel';

/** A drawing of its own, a kind every weapon of its sort shares, a spell's orb, or the siege's stone (spec 0104). */
export type Shot = ShotArt | PropKind | 'orb' | 'boulder';

/** What a unit shoots: its own drawing, else the plain shot of its kind of weapon. */
export function shotOfUnit(id: string, kind: Projectile | null): Shot | null {
  if (!kind) return null;
  return SHOTS[id] ?? (kind === 'orb' ? 'orb' : kind === 'machine' ? 'boulder' : kind);
}

const OUTLINE = SHOT_PALETTE.k as string;
const PX = PIXEL.worldPerSpritePixel;
/** The siege catapult's stone flies in a high arc and sheds dust. */
const BOULDER = { arc: [0.6, 0.28, 2.4], trail: 'v', burst: 'hdv' } as const;

/** Where a shot breaks: a star, its ring, and the last sparks. 1 to 3: the shot's own burst colours. */
const POP: readonly Rows[] = [
  ['...1...', '..111..', '.11111.', '1111111', '.11111.', '..111..', '...1...'],
  [
    '......1......',
    '......1......',
    '..2...1...2..',
    '...2.111.2...',
    '....2...2....',
    '...1.....1...',
    '1111.....1111',
    '...1.....1...',
    '....2...2....',
    '...2.111.2...',
    '..2...1...2..',
    '......1......',
    '......1......',
  ],
  [
    '.......2.......',
    '...............',
    '..3.........3..',
    '...............',
    '....2.....2....',
    '...............',
    '...............',
    '2.............2',
    '...............',
    '...............',
    '....2.....2....',
    '...............',
    '..3.........3..',
    '...............',
    '.......2.......',
  ],
];
const POP_SEC = 0.17;

interface Card {
  readonly tex: Texture;
  readonly w: number;
  readonly h: number;
}
/** An art's frames as textures, and the same frames mirrored for flying left. */
interface Sheet {
  readonly right: readonly Card[];
  readonly left: readonly Card[];
}

function card(rows: Rows, colors: Readonly<Record<string, string>>, bare: boolean): Card {
  const w = (rows[0]?.length ?? 0) + 2;
  const h = rows.length + 2;
  const at = (x: number, y: number): string => rows[y - 1]?.[x - 1] ?? '.';
  const filled = (x: number, y: number): boolean => at(x, y) !== '.';
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const beside = filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1);
      const col = filled(x, y) ? colors[at(x, y)] : !bare && beside ? OUTLINE : undefined;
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

const colorOf = (art: ShotArt | null, letter: string): string =>
  (art?.palette ?? SHOT_PALETTE)[letter] ?? '#ffffff';

interface Flight {
  readonly root: Group;
  readonly card: Sprite;
  art: ShotArt | null;
  active: boolean;
  releaseTick: number;
  endTick: number;
  launched: boolean;
  source: () => Vector3;
  from: Vector3;
  to: () => Vector3 | null;
  last: Vector3;
  /** Where its streak has been drawn up to. */
  shed: Vector3;
  arc: number;
}

/** A shot's card on top of the scene, as in most games, rather than hidden by a unit it flies past. */
function onTop(): Sprite {
  const s = new Sprite(
    new SpriteMaterial({ transparent: true, alphaTest: 0.5, depthWrite: false, depthTest: false }),
  );
  s.renderOrder = 5;
  return s;
}

export class Shots {
  readonly group = new Group();
  private readonly flights: Flight[] = [];
  private readonly boulders: Flight[] = [];
  private readonly pops: { card: Sprite; frames: readonly Card[]; start: number; active: boolean }[] = [];
  private readonly sheets = new Map<ShotArt, Sheet>();
  private readonly popArt = new Map<string, readonly Card[]>();
  private readonly pos = new Vector3();
  private readonly dir = new Vector3();
  private readonly a = new Vector3();
  private readonly b = new Vector3();

  constructor(private readonly fx: Fx3D) {}

  private sheetOf(art: ShotArt): Sheet {
    let s = this.sheets.get(art);
    if (!s) {
      const colors = art.palette ?? SHOT_PALETTE;
      // Along its flight, leftwards is a half turn: mirrored top to bottom it lands the right way up.
      const mirror = (f: Rows): Rows =>
        art.fly === 'point' ? [...f].reverse() : f.map((r) => [...r].reverse().join(''));
      s = {
        right: art.frames.map((f) => card(f, colors, art.bare)),
        left: art.frames.map((f) => card(mirror(f), colors, art.bare)),
      };
      this.sheets.set(art, s);
    }
    return s;
  }

  private launchable(boulder: boolean): Flight {
    const pool = boulder ? this.boulders : this.flights;
    let f = pool.find((q) => !q.active);
    if (!f) {
      const root = new Group();
      const face = onTop();
      if (boulder) {
        const stone = boulderMesh();
        stone.traverse((o) => {
          const m = (o as Mesh).material as MeshBasicMaterial | undefined;
          if (m) m.depthTest = false;
          o.renderOrder = 5;
        });
        root.add(stone);
      } else root.add(face);
      f = {
        root,
        card: face,
        art: null,
        active: false,
        releaseTick: 0,
        endTick: 0,
        launched: false,
        source: () => this.pos,
        from: new Vector3(),
        to: () => null,
        last: new Vector3(),
        shed: new Vector3(),
        arc: 0,
      };
      this.group.add(root);
      pool.push(f);
    }
    return f;
  }

  /**
   * Sends `shot` from `from` (asked for as it leaves: the shooter may still be moving) to `to`, which it
   * follows. It leaves on `releaseTick` and lands on `endTick`. `color` is an orb's (`#rrggbb`).
   */
  shoot(
    shot: Shot,
    from: Vector3 | (() => Vector3),
    to: () => Vector3 | null,
    startTick: number,
    endTick: number,
    color: string,
    releaseTick = startTick,
  ): void {
    const f = this.launchable(shot === 'boulder');
    f.art =
      typeof shot !== 'string'
        ? shot
        : shot === 'boulder'
          ? null
          : shot === 'orb'
            ? orbArt(color)
            : PROPS[shot];
    f.active = true;
    f.launched = false;
    f.releaseTick = Math.max(startTick, Math.min(releaseTick, endTick - 1));
    f.endTick = Math.max(endTick, f.releaseTick + 1);
    const start = typeof from === 'function' ? from : from.clone();
    f.source = typeof start === 'function' ? start : () => start;
    f.to = to;
    f.last.copy(to() ?? f.source());
    f.root.visible = false;
  }

  update(now: number, tick: number, camera: Camera): void {
    for (const p of this.pops) {
      if (!p.active) continue;
      const n = Math.floor(((now - p.start) / POP_SEC) * p.frames.length);
      const c = p.frames[n];
      if (!c) {
        p.active = false;
        p.card.visible = false;
      } else this.show(p.card, c, 1);
    }
    for (const f of [...this.flights, ...this.boulders]) if (f.active) this.fly(f, now, tick, camera);
  }

  private show(s: Sprite, c: Card, size: number): void {
    if (s.material.map !== c.tex) {
      // The first map compiles the shader with one; after that it is only swapped.
      if (!s.material.map) s.material.needsUpdate = true;
      s.material.map = c.tex;
    }
    s.scale.set(c.w * PX * size, c.h * PX * size, 1);
  }

  private fly(f: Flight, now: number, tick: number, camera: Camera): void {
    const target = f.to();
    if (target) f.last.copy(target);
    if (tick < f.releaseTick) return;
    const [least, per, most] = f.art?.arc ?? BOULDER.arc;
    if (!f.launched) {
      f.launched = true;
      f.root.visible = true;
      f.from.copy(f.source());
      f.shed.copy(f.from);
      f.arc = Math.min(most, least + Math.hypot(f.last.x - f.from.x, f.last.z - f.from.z) * per);
    }
    const t = (tick - f.releaseTick) / (f.endTick - f.releaseTick);
    if (t >= 1) {
      f.active = false;
      f.root.visible = false;
      this.land(f, now);
      return;
    }
    this.pos.lerpVectors(f.from, f.last, t);
    this.pos.y += f.arc * 4 * t * (1 - t);
    f.root.position.copy(this.pos);
    this.dir.subVectors(f.last, f.from);
    this.dir.y += f.arc * 4 * (1 - 2 * t);
    this.dir.normalize();
    const { art } = f;
    if (!art) f.root.rotation.x = now * 9;
    else {
      const sheet = this.sheetOf(art);
      // Its heading as seen on screen.
      this.a.copy(this.pos).project(camera);
      this.b.copy(this.pos).add(this.dir).project(camera);
      const aspect = this.aspectOf(camera);
      const heading = Math.atan2(this.b.y - this.a.y, (this.b.x - this.a.x) * aspect);
      const left = Math.abs(heading) > Math.PI / 2;
      const frames = left ? sheet.left : sheet.right;
      this.show(f.card, frames[Math.floor(now * 12) % frames.length] as Card, art.size);
      // A whirl turns in steps of a sixteenth, so the pixels hold still long enough to be seen.
      const step = Math.PI / 8;
      f.card.material.rotation =
        art.fly === 'point'
          ? heading
          : art.fly === 'spin'
            ? Math.round((now * art.spin * Math.PI * 2) / step) * step * (left ? 1 : -1)
            : art.fly === 'sway'
              ? Math.sin(now * 14) * 0.35
              : 0;
    }
    this.streak(f, now);
  }

  /** Screen width over height: an orthographic camera keeps it in its bounds. */
  private aspectOf(camera: Camera): number {
    const c = camera as Camera & {
      aspect?: number;
      right?: number;
      left?: number;
      top?: number;
      bottom?: number;
    };
    if (c.aspect) return c.aspect;
    return ((c.right ?? 1) - (c.left ?? 0)) / Math.max(0.001, (c.top ?? 1) - (c.bottom ?? 0));
  }

  /** Hard pixels dropped along the way: a fine line of the trail's colour, and motes that drift off. */
  private streak(f: Flight, now: number): void {
    const trail = f.art ? f.art.trail : BOULDER.trail;
    const motes = f.art?.motes ?? null;
    const gap = 3 * PX;
    const far = this.a.subVectors(this.pos, f.shed).length();
    if (far < gap) return;
    const back = f.art?.fly === 'point' ? ((f.art.frames[0]?.[0]?.length ?? 0) / 2) * PX * f.art.size : 0;
    const n = Math.min(12, Math.floor(far / gap));
    for (let i = 1; i <= n; i++) {
      this.b.lerpVectors(f.shed, this.pos, i / n).addScaledVector(this.dir, -back);
      if (trail)
        this.fx.particlesAt(this.b, colorOf(f.art, trail), now, {
          count: 1,
          spread: 0,
          speed: 0,
          rise: 0,
          life: 0.13,
          size: 2 * PX,
          pixel: true,
        });
      if (motes && Math.random() < 0.3)
        this.fx.particlesAt(this.b, colorOf(f.art, motes), now, {
          count: 1,
          spread: 5 * PX,
          speed: 0.12,
          rise: 0.08,
          life: 0.34,
          size: 2 * PX,
          pixel: true,
        });
    }
    f.shed.copy(this.pos);
  }

  /** It breaks: a pixel star in its brightest colour and chips of what it was made of. */
  private land(f: Flight, now: number): void {
    const burst = f.art?.burst ?? BOULDER.burst;
    [...burst].forEach((letter, i) => {
      this.fx.particlesAt(f.last, colorOf(f.art, letter), now, {
        count: i === 0 ? 4 : 3,
        spread: 0.04,
        speed: 0.75,
        rise: 0.5,
        gravity: 3,
        life: 0.3,
        size: 2.6 * PX,
        pixel: true,
      });
    });
    const [one, two, three] = [...burst].map((letter) => colorOf(f.art, letter));
    this.pop(f.last, one ?? '#ffffff', two ?? one ?? '#ffffff', now, three);
  }

  /** A blow landing: a hard pixel star that opens into sparks, in up to three colours. */
  pop(at: Vector3, one: string, two: string, now: number, three = two): void {
    const key = `${one}${two}${three}`;
    let frames = this.popArt.get(key);
    if (!frames) {
      frames = POP.map((f) => card(f, { 1: one, 2: two, 3: three }, true));
      this.popArt.set(key, frames);
    }
    let p = this.pops.find((q) => !q.active);
    if (!p) {
      p = { card: onTop(), frames: [], start: 0, active: false };
      this.group.add(p.card);
      this.pops.push(p);
    }
    p.active = true;
    p.start = now;
    p.frames = frames;
    p.card.position.copy(at);
    p.card.visible = true;
    this.show(p.card, p.frames[0] as Card, 1);
  }

  clear(): void {
    for (const f of [...this.flights, ...this.boulders]) {
      f.active = false;
      f.root.visible = false;
    }
    for (const p of this.pops) {
      p.active = false;
      p.card.visible = false;
    }
  }

  dispose(): void {
    for (const s of this.sheets.values()) for (const c of [...s.right, ...s.left]) c.tex.dispose();
    for (const p of this.popArt.values()) for (const c of p) c.tex.dispose();
    this.sheets.clear();
    this.popArt.clear();
  }
}
