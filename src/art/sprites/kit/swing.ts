/**
 * What a blow leaves in the air (spec 0167): the smear of a swing, the snap of a loosed string, the flare at
 * a staff's tip and the motes a spell gathers. They follow the weapon as it was really drawn: `weaponAt`
 * tells `Ink.stamp` where a weapon's tip is, so each unit's smear runs along its own weapon's path.
 */
import type { SpriteAnim, SpriteDef, SpriteFrame, SpritePart, SpritePlacement, SpriteRole } from '../types';
import { maskOf } from '../compose';
import { Ink, type Held, type Pt } from './ink';

/** What a frame wants drawn behind it. `path` is the weapon's in the frames that lead to this one. */
export type Air =
  | { readonly kind: 'arc'; readonly path: readonly Held[][]; readonly from: number; readonly thin?: boolean }
  | { readonly kind: 'snap'; readonly path: readonly Held[][]; readonly size: number }
  | { readonly kind: 'flare'; readonly path: readonly Held[][]; readonly size: number }
  | {
      readonly kind: 'motes';
      readonly path: readonly Held[][];
      readonly ring: number;
      readonly turn: number;
    };

export interface RawFrame extends SpriteFrame {
  readonly air?: readonly Air[];
}
export interface RawAnim extends SpriteAnim {
  readonly frames: readonly RawFrame[];
  /** A death whose middle frames topple, if the body is one that lies down. */
  readonly topples?: boolean;
  readonly shot?: 'grip' | 'tip';
}

interface Stage {
  readonly w: number;
  readonly h: number;
  readonly anchor: { readonly x: number; readonly y: number };
  readonly scale: 1 | 2;
}

const RAD = Math.PI / 180;

/** The hand that strikes: of the weapons drawn at the blow, the one that reaches furthest ahead. */
function striking(path: readonly Held[][]): Held[] | null {
  const last = path.at(-1);
  if (!last?.length || path.some((p) => p.length !== last.length)) return null;
  let best = 0;
  last.forEach((h, i) => {
    if (h.tip[0] > (last[best] as Held).tip[0]) best = i;
  });
  return path.map((p) => p[best] as Held);
}

/** Bounds of what a frame draws, and how far ahead it reaches at each row. */
function extent(mask: Uint8Array, w: number): { x0: number; x1: number; y0: number; y1: number } {
  const b = { x0: w, x1: 0, y0: 1e4, y1: 0 };
  mask.forEach((on, i) => {
    if (!on) return;
    const x = i % w;
    const y = (i - x) / w;
    b.x0 = Math.min(b.x0, x);
    b.x1 = Math.max(b.x1, x);
    b.y0 = Math.min(b.y0, y);
    b.y1 = Math.max(b.y1, y);
  });
  return b;
}

/** Where the figure ends ahead, around row `y`. */
function frontAt(mask: Uint8Array, s: Stage, y: number): number {
  let front = 0;
  for (let yy = Math.round(y) - 6 * s.scale; yy <= y + 6 * s.scale; yy++)
    for (let x = s.w - 1; x > front; x--) if (mask[yy * s.w + x]) front = x;
  return front;
}

/** The hands of a figure whose weapon is drawn some other way: ahead of it, at the height of the chest. */
function ahead(mask: Uint8Array, s: Stage): Held {
  const b = extent(mask, s.w);
  const y = Math.round(b.y0 + (b.y1 - b.y0) * 0.38);
  const x = frontAt(mask, s, y);
  return { grip: [x - 3 * s.scale, y], tip: [x, y] };
}

/** How wide a standing figure is over its lower half. */
function baseOf(parts: ReadonlyMap<string, SpritePart>, f: SpriteFrame, s: Stage): number {
  const mask = maskOf(parts, f.parts, s.w, s.h);
  const b = extent(mask, s.w);
  const columns = new Set<number>();
  for (let i = Math.round((b.y0 + b.y1) / 2) * s.w; i < mask.length; i++) if (mask[i]) columns.add(i % s.w);
  return columns.size;
}

/** A blow with no weapon to follow (a claw, a hoof, a fist) sweeps down past the front of the body. */
function clawed(mask: Uint8Array, s: Stage): Held[] {
  const b = extent(mask, s.w);
  const tall = b.y1 - b.y0;
  const y = Math.round(b.y0 + tall * 0.5);
  let front = 0;
  for (let yy = Math.round(b.y0 + tall * 0.25); yy < b.y0 + tall * 0.75; yy++)
    for (let x = b.x1; x > front; x--) if (mask[yy * s.w + x]) front = x;
  const grip: Pt = [front - tall * 0.3, y];
  const reach = Math.min(tall * 0.42, s.w - 5 - grip[0]);
  const held = (deg: number): Held => ({
    grip,
    tip: [grip[0] + Math.sin(deg * RAD) * reach, grip[1] - Math.cos(deg * RAD) * reach],
  });
  return [held(5), held(70), held(125)];
}

/** The path as a list of close points, each with the way back to the hand. */
function sweep(path: readonly Held[]): { at: Pt; hand: Pt }[] {
  const polar = path.map((h) => {
    const [dx, dy] = [h.tip[0] - h.grip[0], h.tip[1] - h.grip[1]];
    return { grip: h.grip, r: Math.hypot(dx, dy), a: Math.atan2(dx, -dy) };
  });
  const out: { at: Pt; hand: Pt }[] = [];
  for (let n = 1; n < polar.length; n++) {
    const [p, q] = [polar[n - 1], polar[n]] as [(typeof polar)[0], (typeof polar)[0]];
    // The short way round, unless that is over the back: a blow comes over the top and down in front.
    let turn = q.a - p.a;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    if (turn < -Math.PI * 0.75) turn += 2 * Math.PI;
    const steps = Math.max(2, Math.ceil(Math.abs(turn) * q.r * 2 + Math.hypot(q.grip[0] - p.grip[0]) * 2));
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const a = p.a + turn * k;
      const r = p.r + (q.r - p.r) * k;
      const hand: Pt = [p.grip[0] + (q.grip[0] - p.grip[0]) * k, p.grip[1] + (q.grip[1] - p.grip[1]) * k];
      out.push({ at: [hand[0] + Math.sin(a) * r, hand[1] - Math.cos(a) * r], hand });
    }
  }
  return out;
}

export class Light {
  private readonly ink: Ink;
  constructor(private readonly s: Stage) {
    this.ink = new Ink(s.w, s.h, s.anchor.y - 2);
  }
  dot(x: number, y: number, ch: string): void {
    const [px, py] = [Math.round(x), Math.round(y)];
    if (px < 2 || py < 2 || px > this.s.w - 3 || py > this.s.anchor.y - 3) return;
    this.ink.set(px, py, ch);
  }

  /** The crescent a weapon's end drew: widest at the weapon, a point where it began. */
  arc(path: readonly Held[], from: number, thin: boolean): void {
    const pts = sweep(path);
    const first = pts[0]?.at ?? [0, 0];
    const last = pts.at(-1)?.at ?? [0, 0];
    const run = pts.reduce((n, p, i) => {
      const q = pts[i - 1]?.at ?? p.at;
      return n + Math.hypot(p.at[0] - q[0], p.at[1] - q[1]);
    }, 0);
    const u = this.s.scale;
    // A thrust hardly turns: it leaves straight streaks behind the point.
    if (run < 16 * u || Math.hypot(last[0] - first[0], last[1] - first[1]) < 6 * u)
      return this.thrust(path, from, thin);
    const wide = (thin ? 2 : 7.5) * u;
    pts.forEach((p, i) => {
      const k = (i / (pts.length - 1) - from) / (1 - from);
      if (k < 0) return;
      const [dx, dy] = [p.hand[0] - p.at[0], p.hand[1] - p.at[1]];
      const d = Math.max(1, Math.hypot(dx, dy));
      const w = Math.min(d * 0.6, wide * k ** 1.3);
      for (let r = 0; r <= w; r += 0.5) {
        const ch = thin || k < 0.35 ? '-' : r > w * 0.62 ? '+' : '#';
        this.dot(p.at[0] + (dx / d) * r, p.at[1] + (dy / d) * r, ch);
      }
    });
  }

  private thrust(path: readonly Held[], from: number, thin: boolean): void {
    const { grip, tip } = path.at(-1) as Held;
    const [dx, dy] = [tip[0] - grip[0], tip[1] - grip[1]];
    const d = Math.max(1, Math.hypot(dx, dy));
    const u = this.s.scale;
    const long = Math.min(26 * u, d * 1.1) * (1 - from * 0.6);
    for (const [side, back, len] of [
      [0, -3, 1],
      [-3, 4, 0.8],
      [3, 4, 0.8],
      [-5, 10, 0.4],
      [5, 10, 0.4],
    ] as const) {
      if (thin && side === 0) continue;
      for (let t = 0; t < long * len; t += 0.5) {
        const along = -back * u - t;
        const ch = thin || t > long * len * 0.6 ? '-' : side === 0 ? '#' : '+';
        this.dot(
          tip[0] + (dx / d) * along - (dy / d) * side * u,
          tip[1] + (dy / d) * along + (dx / d) * side * u,
          ch,
        );
      }
    }
  }

  /** Three short lines ahead of a loosed string or an open hand. */
  snap(at: Pt, size: number): void {
    const u = this.s.scale;
    for (const [dy, x0, len] of [
      [-5, 2, 4],
      [0, 5, 7],
      [5, 2, 4],
    ] as const)
      for (let t = 0; t < len * size * u; t += 0.5)
        this.dot(
          at[0] + (x0 + (1 - size) * 6) * u + t,
          at[1] + dy * u * (0.7 + 0.5 * (1 - size)),
          size < 1 ? '-' : t < 2 ? '+' : '#',
        );
  }

  /** A four pointed star. */
  flare(at: Pt, size: number): void {
    const R = size * this.s.scale;
    for (let y = -R; y <= R; y++)
      for (let x = -R; x <= R; x++) {
        const d = Math.sqrt(Math.abs(x) / R) + Math.sqrt(Math.abs(y) / R);
        if (d <= 1.02) this.dot(at[0] + x, at[1] + y, d < 0.75 ? '#' : '+');
      }
  }

  part(id: string): { part: SpritePart; at: SpritePlacement } | null {
    const cut = this.ink.toPart(id);
    return cut && { part: { ...cut.part, bare: true }, at: { part: id, x: cut.x, y: cut.y } };
  }
}

/** A small and a large mote in the colours of the kit's own `bolt`. */
function motesOf(parts: readonly SpritePart[]): SpritePart[] {
  const rows = parts.find((p) => p.id === 'bolt')?.rows;
  const mid = rows?.[Math.floor(rows.length / 2)] ?? '';
  const heart = mid[Math.floor(mid.length / 2)];
  const rim = [...mid].find((c) => c !== '.');
  if (!heart || !rim || heart === '.') return [];
  return [
    { id: 'mote', rows: [`.${rim}.`, `${rim}${heart}${rim}`, `.${rim}.`], bare: true },
    { id: 'spark', rows: [`${rim}${rim}`, `${rim}${rim}`], bare: true },
  ];
}

/** Draws every frame's `air`, topples the deaths, and finds where shots leave. */
export function finish(
  parts: readonly SpritePart[],
  anims: Readonly<Record<SpriteRole, RawAnim>>,
  s: Stage,
): Pick<SpriteDef, 'parts' | 'anims'> {
  const all = [...parts];
  const byId = new Map(parts.map((p) => [p.id, p]));
  const scaled = (h: Held): Held =>
    s.scale === 1 ? h : { grip: [h.grip[0] * 2, h.grip[1] * 2 + 1], tip: [h.tip[0] * 2, h.tip[1] * 2 + 1] };
  const motes = Object.values(anims).some((a) => a.frames.some((f) => f.air)) ? motesOf(parts) : [];
  all.push(...motes);
  let n = 0;
  const drawn = (f: RawFrame): SpriteFrame => {
    const { air, ...rest } = f;
    if (!air?.length) return rest;
    const body = maskOf(byId, f.parts, s.w, s.h);
    const pathOf = (a: Air): Held[] => {
      const found = striking(a.path)?.map(scaled);
      if (!found && a.kind === 'arc') claws = true;
      return found ?? (a.kind === 'arc' ? clawed(body, s) : [ahead(body, s)]);
    };
    let claws = false;
    const light = new Light(s);
    const extra: SpritePlacement[] = [];
    for (const a of air) {
      const path = pathOf(a);
      const { grip, tip } = path.at(-1) as Held;
      if (a.kind === 'arc') light.arc(path.length > 1 ? path : clawed(body, s), a.from, a.thin ?? false);
      else if (a.kind === 'snap') light.snap([frontAt(body, s, grip[1]), grip[1]], a.size);
      else if (a.kind === 'flare') light.flare(tip, a.size);
      else if (motes.length) {
        for (let i = 0; i < 6; i++) {
          const turn = (i / 6) * Math.PI * 2 + a.turn;
          const ring = a.ring * s.scale * (i % 2 ? 1 : 0.7);
          const m = motes[i % 2] as SpritePart;
          const x = Math.round(tip[0] + Math.cos(turn) * ring) - 1;
          const y = Math.round(tip[1] + Math.sin(turn) * ring) - 1;
          if (x > 1 && y > 1 && x < s.w - 5 && y < s.anchor.y - 5) extra.push({ part: m.id, x, y });
        }
      }
    }
    const lit = light.part(`air${n++}`);
    if (lit) all.push(lit.part);
    // Claws rake across the front of a beast; a weapon's smear hangs behind it.
    const glow = [...(lit ? [lit.at] : []), ...extra];
    return { ...rest, parts: claws ? [...f.parts, ...glow] : [...glow, ...f.parts] };
  };

  const topple = (a: RawAnim): RawAnim => {
    const { topples, ...rest } = a;
    const [f0, f1, f2, f3, f4, f5] = a.frames;
    if (!topples || !f0 || !f1 || !f2 || !f3 || !f4 || !f5) return rest;
    const up = extent(maskOf(byId, f0.parts, s.w, s.h), s.w);
    const flat = extent(maskOf(byId, f5.parts, s.w, s.h), s.w);
    const tall = up.y1 - up.y0;
    // A heap of bones, a puddle or a wreck does not lie: it caves in where it stood.
    const lies = flat.x1 - flat.x0 > tall * 0.75 && flat.y1 - flat.y0 < tall * 0.55;
    if (!lies) return rest;
    // What stands on a wide base (a horse, a wolf, a bed) only pitches forward onto its knees.
    const base = baseOf(byId, f0, s);
    const long = base > tall * 0.9 || (base > tall * 0.62 && tall > 54 * s.scale);
    return {
      ...rest,
      frames: long
        ? [f0, f1, { ...f2, tilt: 7 }, { ...f3, tilt: 13 }, f4, f5]
        : [f0, f1, { ...f2, tilt: 30 }, { ...f2, tilt: 64 }, f4, f5],
    };
  };

  const done = Object.fromEntries(
    Object.entries(anims).map(([role, raw]) => {
      const { shot, ...a } = topple(raw);
      const hit = a.frames[a.contact ?? 0];
      let muzzle: SpriteAnim['muzzle'];
      if (shot && hit) {
        const path = hit.air?.find((x) => x.kind !== 'motes')?.path ?? [];
        const held = striking(path)?.map(scaled).at(-1) ?? ahead(maskOf(byId, hit.parts, s.w, s.h), s);
        const p = held[shot];
        muzzle = [Math.round(p[0] - s.anchor.x), Math.round(s.anchor.y - p[1])];
      }
      return [role, { ...a, frames: a.frames.map(drawn), ...(muzzle ? { muzzle } : {}) }];
    }),
  ) as unknown as SpriteDef['anims'];
  return { parts: all, anims: done };
}
