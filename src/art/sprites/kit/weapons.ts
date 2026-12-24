/**
 * Weapons at their real size (spec 0027): at 25 scene pixels per metre (a 1.75 m person is 44 px), an
 * arming sword is about 22 px, a greatsword about 34, a spear about 50, a longbow about 38. Each
 * weapon is laid out along its own axis from the grip (pommel, grip, crossguard, an edged blade
 * that tapers to a point; shaft and leaf head; curved limbs and a string) and turned to the angle
 * of the pose, so every pose shows the same weapon at the same length.
 *
 * Angles: 0 points up, 90 right (forward), 180 down. Letters as the kit: s t u steel (light to
 * dark), w x y wood, L M leather, G H gold, a gem, z string.
 */
import type { SpritePart } from '../types';
import { CARNIVAL_SHAPES, type CarnivalWeapon } from './carnivalArms';
import { DWARF_SHAPES, type DwarfWeapon } from './dwarfArms';
import { LEGION_SHAPES, type LegionWeapon } from './legionArms';
import { CULT_SHAPES, type CultWeapon } from './cultArms';
import { COURT_SHAPES, type CourtWeapon } from './courtArms';
import { SNUFF_SHAPES, type SnuffWeapon } from './snuffArms';
import { DREAM_SHAPES, type DreamWeapon } from './dreamArms';
import { HOUR_SHAPES, type HourWeapon } from './hourArms';
import { LIBRARY_SHAPES, type LibraryWeapon } from './libraryArms';
import { MIRROR_SHAPES, type MirrorWeapon } from './mirrorArms';
import { MOON_SHAPES, type MoonWeapon } from './moonArms';
import { ORC_SHAPES, type OrcWeapon } from './orcArms';
import { SULTAN_SHAPES, type SultanWeapon } from './sultanArms';
import { WITCH_SHAPES, type WitchWeapon } from './witchArms';

export type WeaponKind =
  | 'sword'
  | 'gsword'
  | 'spear'
  | 'staff'
  | 'lance'
  | 'dagger'
  | 'axe2h'
  | 'axe'
  | 'bo'
  | 'shovel'
  | 'hammer'
  | 'warhammer'
  | 'pick'
  | 'wrench';

interface Piece {
  /** From and to along the axis (px from the grip, + toward the tip). */
  readonly t0: number;
  readonly t1: number;
  /** Lanes across the axis at the start and the end (inclusive): [low, high]. */
  readonly lanes0: readonly [number, number];
  readonly lanes1: readonly [number, number];
  /** Letters: the lit lane, the body, the shaded lane. */
  readonly lit: string;
  readonly body: string;
  readonly dark: string;
}

const STEEL = { lit: 's', body: 't', dark: 'u' };
const WOOD = { lit: 'w', body: 'x', dark: 'y' };
const GOLD = { lit: 'G', body: 'G', dark: 'H' };
const GRIP = { lit: 'L', body: 'M', dark: 'M' };
const TEAM = { lit: 'T', body: 'U', dark: 'V' };

function piece(t0: number, t1: number, l0: [number, number], l1: [number, number], c: typeof STEEL): Piece {
  return { t0, t1, lanes0: l0, lanes1: l1, ...c };
}

/** The pieces of each weapon, laid out from the grip. */
const SHAPES: Record<WeaponKind, readonly Piece[]> = {
  // Arming sword, about 0.9 m: pommel, a 3 px grip, a crossguard, a 17 px blade to a point.
  sword: [
    piece(-4, -3, [0, 1], [0, 1], GOLD),
    piece(-3, 0, [0, 0], [0, 0], GRIP),
    piece(0, 1, [-2, 3], [-2, 3], GOLD),
    piece(1, 16, [0, 1], [0, 1], STEEL),
    piece(16, 18.5, [0, 1], [0, 0], STEEL),
  ],
  // Greatsword, about 1.4 m: a long grip for two hands, a wide guard, a 27 px blade.
  gsword: [
    piece(-7, -6, [-1, 1], [-1, 1], GOLD),
    piece(-6, 0, [0, 0], [0, 0], GRIP),
    piece(0, 1, [-3, 4], [-3, 4], GOLD),
    piece(1, 24, [0, 2], [0, 2], STEEL),
    piece(24, 28.5, [0, 2], [1, 1], STEEL),
  ],
  // Spear, about 1.9 m: a slim ash shaft (one pixel) and a steel head: widest at its base, then stepping in
  // (three, two, one pixel) to a long, sharp point.
  spear: [
    piece(-9, 28, [0, 0], [0, 0], WOOD),
    piece(28, 29, [0, 0], [0, 0], GOLD),
    piece(29, 30, [0, 0], [0, 0], STEEL),
    piece(30, 33, [-1, 1], [-1, 1], STEEL),
    piece(33, 36, [0, 1], [0, 1], STEEL),
    piece(36, 40, [0, 0], [0, 0], STEEL),
  ],
  // Cavalry lance, about 2.5 m: a butt behind the grip, a conical steel guard (vamplate) before the
  // hand, a shaft tapering from two pixels to one with a pennant in the team colour, and a winged
  // head: a socket with a crossbar, then a broad leaf blade drawn out to a point.
  lance: [
    piece(-12, 0, [0, 1], [0, 1], WOOD),
    piece(0, 1, [-1, 2], [-1, 2], STEEL),
    piece(1, 4, [-2, 3], [0, 1], STEEL),
    piece(4, 18, [0, 1], [0, 1], WOOD),
    piece(18, 32, [0, 0], [0, 0], WOOD),
    piece(25, 31, [-4, -1], [-1, -1], TEAM),
    // the head: a long steel socket over the shaft with a crossbar (capped ends) at its base,
    // then a broad leaf blade, widest near its base, tapering to a long point
    piece(32, 37, [0, 0], [0, 0], STEEL),
    piece(33, 34, [-3, 3], [-3, 3], { lit: 'u', body: 't', dark: 'u' }),
    piece(37, 38, [-1, 1], [-1, 1], STEEL),
    piece(38, 41, [-2, 2], [-2, 2], STEEL),
    piece(41, 44, [-1, 1], [-1, 1], STEEL),
    piece(44, 47, [0, 1], [0, 1], STEEL),
    piece(47, 50, [0, 0], [0, 0], STEEL),
  ],
  // Knife, about 0.35 m: a short grip, a small guard, a 7 px blade to a point.
  dagger: [
    piece(-2, 0, [0, 0], [0, 0], GRIP),
    piece(0, 1, [-1, 2], [-1, 2], GOLD),
    piece(1, 7, [0, 1], [0, 1], STEEL),
    piece(7, 9, [0, 1], [0, 0], STEEL),
  ],
  // Two-handed war axe, about 1.5 m: a long haft and a broad crescent blade facing forward.
  axe2h: [
    piece(-8, 26, [0, 1], [0, 1], WOOD),
    piece(26, 29, [0, 0], [0, 0], STEEL),
    // the head: a bearded blade off the forward side of the haft, darker toward the haft,
    // a bright cutting edge on its outer curve
    piece(17, 19, [2, 2], [2, 4], { lit: 'u', body: 'u', dark: 'u' }),
    piece(19, 25, [2, 5], [2, 5], { lit: 't', body: 't', dark: 'u' }),
    piece(25, 27, [2, 4], [2, 3], { lit: 't', body: 't', dark: 'u' }),
    piece(17.5, 19, [5, 5], [5, 6], { lit: 's', body: 's', dark: 's' }),
    piece(19, 25, [6, 6], [6, 6], { lit: 's', body: 's', dark: 's' }),
    piece(25, 26.5, [5, 5], [5, 5], { lit: 's', body: 's', dark: 's' }),
    piece(21, 24, [-1, -1], [-1, -1], { lit: 'u', body: 'u', dark: 'u' }),
  ],
  // Hand axe, about 0.6 m (the Northmen, spec 0033): a short haft and a bearded head facing
  // forward, a bright cutting edge on its outer curve.
  axe: [
    piece(-3, 11, [0, 1], [0, 1], WOOD),
    piece(11, 12, [0, 1], [0, 1], STEEL),
    piece(5, 6, [2, 2], [2, 4], { lit: 'u', body: 'u', dark: 'u' }),
    piece(6, 11, [2, 4], [2, 4], { lit: 't', body: 't', dark: 'u' }),
    piece(11, 12.5, [2, 4], [2, 3], { lit: 't', body: 't', dark: 'u' }),
    piece(5, 6, [5, 5], [5, 6], { lit: 's', body: 's', dark: 's' }),
    piece(6, 12, [5, 5], [5, 5], { lit: 's', body: 's', dark: 's' }),
    piece(7, 10, [-1, -1], [-1, -1], { lit: 'u', body: 'u', dark: 'u' }),
  ],
  // Smith's hammer (the Anvilguard, spec 0112): a short haft and a block of a head.
  hammer: [
    piece(-3, 10, [0, 1], [0, 1], WOOD),
    piece(10, 15, [-3, 4], [-3, 4], STEEL),
    piece(15, 16, [0, 1], [0, 1], GOLD),
  ],
  // The Mountain King's great hammer (spec 0112): a long haft, a huge head banded in brass, a rune alight on it.
  warhammer: [
    piece(-4, -3, [-1, 2], [-1, 2], GOLD),
    piece(-3, 13, [0, 1], [0, 1], WOOD),
    piece(13, 20, [-5, 6], [-5, 6], STEEL),
    piece(13, 14, [-5, 6], [-5, 6], GOLD),
    piece(19, 20, [-5, 6], [-5, 6], GOLD),
    piece(15, 18, [-1, 2], [-1, 2], { lit: 'K', body: 'K', dark: 'O' }),
    piece(20, 22, [0, 1], [0, 1], GOLD),
  ],
  // Miner's pick (the Sapper, spec 0112): a haft and a long curved head, pointed both ends.
  pick: [
    piece(-3, 14, [0, 1], [0, 1], WOOD),
    piece(9, 11, [-7, -6], [-6, -5], STEEL),
    piece(11, 13, [-6, 7], [-4, 5], STEEL),
    piece(9, 11, [7, 8], [6, 7], STEEL),
    piece(13, 15, [-2, 3], [-1, 2], STEEL),
  ],
  // Wrench (the Tinkerer, spec 0112): an iron shaft and an open jaw.
  wrench: [
    piece(-4, -3, [-1, 2], [-1, 2], GOLD),
    piece(-3, 9, [0, 1], [0, 1], STEEL),
    piece(9, 11, [-2, 3], [-2, 3], STEEL),
    piece(11, 15, [-3, -1], [-2, -1], STEEL),
    piece(11, 15, [2, 4], [2, 3], STEEL),
  ],
  // Shovel, about 1.6 m (the Gravedigger, spec 0050): a T grip, a long wooden haft, a socket and a
  // broad flat blade with a rounded edge.
  shovel: [
    piece(-8, -7, [-2, 2], [-2, 2], WOOD),
    piece(-7, 24, [0, 0], [0, 0], WOOD),
    piece(24, 25, [0, 1], [0, 1], STEEL),
    piece(25, 31, [-2, 3], [-2, 3], STEEL),
    piece(31, 33, [-2, 3], [-1, 2], STEEL),
  ],
  // Bo staff, about 1.8 m: plain wood, iron caps at both ends.
  bo: [
    piece(-8, -7, [0, 1], [0, 1], STEEL),
    piece(-7, 30, [0, 1], [0, 1], WOOD),
    piece(30, 31, [0, 1], [0, 1], STEEL),
  ],
  // Staff, about 1.7 m: a shaft capped in gold with a gem.
  staff: [
    piece(-8, 28, [0, 1], [0, 1], WOOD),
    piece(28, 29, [-1, 2], [-1, 2], GOLD),
    piece(29, 33, [-1, 2], [-1, 2], { lit: 'G', body: 'a', dark: 'H' }),
    piece(33, 34, [0, 1], [0, 1], GOLD),
  ],
};

interface Pixels {
  readonly at: Map<string, string>;
}

function put(px: Pixels, x: number, y: number, ch: string): void {
  px.at.set(`${x},${y}`, ch);
}

/** Pixels to a part, with the grip (0, 0) at the returned offset. */
function toPart(id: string, px: Pixels): { part: SpritePart; grip: readonly [number, number] } {
  const pts = [...px.at.keys()].map((k) => k.split(',').map(Number) as [number, number]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0 + 1;
  const h = Math.max(...ys) - y0 + 1;
  const rows = Array.from({ length: h }, () => new Array<string>(w).fill('.'));
  for (const [k, ch] of px.at) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    (rows[y - y0] as string[])[x - x0] = ch;
  }
  return { part: { id, rows: rows.map((r) => r.join('')) }, grip: [-x0, -y0] };
}

/** A melee weapon or staff turned to `angle`, with its grip offset inside the part. */
export function weaponPart(
  kind: WeaponKind,
  angle: number,
  id: string,
): { part: SpritePart; grip: readonly [number, number] } {
  const a = (angle * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)] as const;
  // Lanes step across the axis by whole pixels: sideways for upright weapons, up or down for flat ones.
  const across: readonly [number, number] = Math.abs(d[1]) >= Math.abs(d[0]) ? [1, 0] : [0, 1];
  // The lit lane faces the light (top left).
  const litLow = across[0] * -1 + across[1] * -1 < 0;
  const px: Pixels = { at: new Map() };
  for (const p of SHAPES[kind]) {
    for (let t = p.t0; t < p.t1; t += 0.25) {
      const k = (t - p.t0) / Math.max(0.001, p.t1 - p.t0);
      const lo = Math.round(p.lanes0[0] + (p.lanes1[0] - p.lanes0[0]) * k);
      const hi = Math.round(p.lanes0[1] + (p.lanes1[1] - p.lanes0[1]) * k);
      const cx = Math.round(d[0] * t);
      const cy = Math.round(d[1] * t);
      for (let lane = lo; lane <= hi; lane++) {
        const lit = litLow ? lane === lo : lane === hi;
        const dark = litLow ? lane === hi && hi > lo : lane === lo && hi > lo;
        put(px, cx + across[0] * lane, cy + across[1] * lane, lit ? p.lit : dark ? p.dark : p.body);
      }
    }
  }
  return toPart(id, px);
}

/**
 * A bow `length` px tall at `angle` (its axis; 0 upright), its belly toward the target. `draw`, if
 * given, is where the string is pulled to (relative to the grip), with an arrow nocked.
 */
export function bowPart(
  length: number,
  angle: number,
  id: string,
  draw: readonly [number, number] | null,
): { part: SpritePart; grip: readonly [number, number] } {
  const a = (angle * Math.PI) / 180;
  const axis = [Math.sin(a), -Math.cos(a)] as const;
  const belly = [Math.cos(a), Math.sin(a)] as const;
  const half = length / 2;
  const bend = Math.max(3, length / 7);
  const px: Pixels = { at: new Map() };
  const limb = (u: number): [number, number] => {
    const b = bend * (1 - (u / half) ** 2);
    return [axis[0] * u + belly[0] * b, axis[1] * u + belly[1] * b];
  };
  // String first, so the limbs draw over its ends.
  const top = limb(half);
  const bottom = limb(-half);
  const line = (p: readonly [number, number], q: readonly [number, number], ch: string): void => {
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2);
    for (let i = 0; i <= n; i++) {
      put(px, Math.round(p[0] + ((q[0] - p[0]) * i) / n), Math.round(p[1] + ((q[1] - p[1]) * i) / n), ch);
    }
  };
  if (draw) {
    line(top, draw, 'z');
    line(draw, bottom, 'z');
    // The arrow: from the nock at the draw hand forward past the bow.
    const tip: [number, number] = [belly[0] * (bend + 5), belly[1] * (bend + 5)];
    line(draw, tip, 't');
    put(px, Math.round(tip[0]), Math.round(tip[1]), 's');
    put(px, Math.round(draw[0]), Math.round(draw[1]) - 1, 'G');
  } else line(top, bottom, 'z');
  for (let u = -half; u <= half; u += 0.25) {
    const [x, y] = limb(u);
    const tipEnd = Math.abs(u) > half - 1.5;
    put(px, Math.round(x), Math.round(y), tipEnd ? 'y' : 'w');
    // Limbs are two pixels thick toward the grip.
    if (Math.abs(u) < half * 0.6) put(px, Math.round(x + belly[0]), Math.round(y + belly[1]), 'x');
  }
  // The grip wrap.
  for (let u = -1.5; u <= 1.5; u += 0.5) {
    const [x, y] = limb(u);
    put(px, Math.round(x), Math.round(y), 'L');
    put(px, Math.round(x + belly[0]), Math.round(y + belly[1]), 'M');
  }
  return toPart(id, px);
}

/** A blunderbuss at `angle` (spec 0112): a wooden stock and a brass barrel flaring to a bell. */
export function gunPart(angle: number, id: string): { part: SpritePart; grip: readonly [number, number] } {
  const a = (angle * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)] as const;
  const n = [Math.cos(a), Math.sin(a)] as const;
  const px: Pixels = { at: new Map() };
  const set = (t: number, s: number, ch: string): void => {
    put(px, Math.round(d[0] * t + n[0] * s), Math.round(d[1] * t + n[1] * s), ch);
  };
  for (let t = -8; t <= 5; t += 0.25) {
    const thick = t < -4 ? 3 : 1;
    for (let s = 0; s <= thick; s += 0.25) set(t, s, t < -7 ? 'y' : s < 1 ? 'w' : 'x');
  }
  for (let t = 1; t <= 17; t += 0.25) {
    const half = t > 13 ? 1 + (t - 13) * 0.6 : 1.2;
    for (let s = -half; s <= half; s += 0.25) set(t, s - 1, s < -half / 3 ? 'G' : s < half / 2 ? 'H' : 'I');
  }
  for (const t of [4, 9]) for (let s = -1.5; s <= 1.5; s += 0.25) set(t, s - 1, 'I');
  return toPart(id, px);
}

/** A crossbow at `angle` (its stock's axis): stock, a steel prod across the front, string and bolt. */
export function crossbowPart(
  angle: number,
  id: string,
  loaded: boolean,
): { part: SpritePart; grip: readonly [number, number] } {
  const a = (angle * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)] as const;
  const n = [Math.cos(a), Math.sin(a)] as const;
  const px: Pixels = { at: new Map() };
  const at = (t: number, s: number): [number, number] => [
    Math.round(d[0] * t + n[0] * s),
    Math.round(d[1] * t + n[1] * s),
  ];
  const set = (t: number, s: number, ch: string): void => {
    const [x, y] = at(t, s);
    put(px, x, y, ch);
  };
  // string from the prod tips back to the nut (drawn first: the prod and stock sit over it)
  const nut = loaded ? 3 : 9;
  for (let s = -7; s <= 7; s += 0.25) set(8.6 - (8.6 - nut) * (1 - Math.abs(s) / 7), s, 'z');
  // stock: butt behind the grip, forward to the prod
  for (let t = -7; t <= 12; t += 0.25) {
    set(t, 0, t < -3 ? 'y' : 'x');
    set(t, 1, t < -3 ? 'y' : 'w');
  }
  // the prod: a bent steel bow across the front, two pixels thick
  for (let s = -7.5; s <= 7.5; s += 0.25) {
    const back = (s / 7.5) ** 2 * 2.4;
    set(11 - back, s, Math.abs(s) > 6 ? 'u' : 's');
    set(10 - back, s, 'u');
  }
  if (loaded) for (let t = nut; t <= 14; t += 0.25) set(t, -1, t > 12.5 ? 's' : 't');
  set(nut, 0, 'G');
  return toPart(id, px);
}

/**
 * An arm reaching from the shoulder `from` to the hand `to` (both in canvas pixels): an upper arm
 * four pixels thick and a forearm three thick, bent at the elbow (which drops below the line when
 * the hand is nearer than a straight arm, or at `bend` when given), lit on its upper side, ending in a
 * fist. Used for the second hand on a two-handed grip. Returns the part and its top left corner.
 */
export function reachArm(
  id: string,
  from: readonly [number, number],
  to: readonly [number, number],
  bend?: readonly [number, number],
): { part: SpritePart; at: readonly [number, number] } {
  const px: Pixels = { at: new Map() };
  /** A straight arm, shoulder to fist, in pixels. */
  const ARM = 13;
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2] as const;
  // The elbow bends down and back, away from the weapon.
  const sag = dist < ARM ? Math.sqrt((ARM / 2) ** 2 - (dist / 2) ** 2) : 0;
  let nx = -(to[1] - from[1]) / dist;
  let ny = (to[0] - from[0]) / dist;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const elbow = bend ?? ([mid[0] + nx * sag, mid[1] + ny * sag] as const);
  const limb = (
    a: readonly [number, number],
    b: readonly [number, number],
    lanes: readonly number[],
  ): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len] as const;
    const n = [-d[1], d[0]] as const;
    for (let t = 0; t <= len; t += 0.25) {
      for (const lane of lanes) {
        const x = Math.round(a[0] + d[0] * t + n[0] * lane);
        const y = Math.round(a[1] + d[1] * t + n[1] * lane);
        // the lane nearer the top of the canvas catches the light
        const up = n[1] * lane < 0 || (n[1] === 0 && lane < 0);
        const edge = lane === lanes[0] || lane === lanes[lanes.length - 1];
        put(px, x, y, !edge ? 'B' : up ? 'A' : 'C');
      }
    }
  };
  limb(from, elbow, [-2, -1, 0, 1, 2]);
  limb(elbow, to, [-1.5, -0.5, 0.5, 1.5]);
  const hx = Math.round(to[0]);
  const hy = Math.round(to[1]);
  for (const [dx, dy, ch] of [
    [0, 0, 'k'],
    [1, 0, 'l'],
    [0, 1, 'l'],
    [1, 1, 'm'],
  ] as const)
    put(px, hx + dx, hy + dy, ch);
  const pts = [...px.at.keys()].map((k) => k.split(',').map(Number) as [number, number]);
  const x0 = Math.min(...pts.map((p) => p[0]));
  const y0 = Math.min(...pts.map((p) => p[1]));
  const { part } = toPart(id, px);
  return { part, at: [x0, y0] };
}

/** The Bombardier's hand cannon (spec 0112): a fat brass barrel on a stock, banded in iron, a lit fuse on top. */
export function handCannonPart(
  angle: number,
  id: string,
): { part: SpritePart; grip: readonly [number, number] } {
  const a = (angle * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)] as const;
  const n = [Math.cos(a), Math.sin(a)] as const;
  const px: Pixels = { at: new Map() };
  const set = (t: number, s: number, ch: string): void => {
    put(px, Math.round(d[0] * t + n[0] * s), Math.round(d[1] * t + n[1] * s), ch);
  };
  for (let t = -7; t <= 0; t += 0.25) for (let s = 0; s <= 2.5; s += 0.25) set(t, s, s < 1 ? 'w' : 'x');
  for (let t = -3; t <= 16; t += 0.25) {
    const half = t < -1.5 ? 2 : t > 13 ? 4.6 : 3.6;
    const band = (t > 2 && t < 4) || (t > 9 && t < 11);
    for (let s = -half; s <= half; s += 0.25) {
      const lit = s < -half / 3;
      const mid = s < half / 2;
      set(t, s - 2, band ? (lit ? 't' : 'u') : lit ? 'G' : mid ? 'H' : 'I');
    }
  }
  for (let s = -2.4; s <= 2.4; s += 0.25) set(16, s - 2, 'v');
  set(-2, -5, 'O');
  set(-2, -6, 'K');
  return toPart(id, px);
}

/** Weapons cut from curves instead of straight pieces: the reaper's blades and the dead's staff. */
export type CurvedKind =
  | 'scythe'
  | 'greatscythe'
  | 'sickle'
  | 'skullstaff'
  // The Frostborn's (spec 0139).
  | 'harpoon'
  | 'trident'
  | 'iceaxe'
  | 'icestaff'
  | 'kingstaff'
  | 'flakestaff'
  | 'crook'
  | 'runestaff'
  | 'gnarlstaff'
  // The Templars' (spec 0140).
  | 'mace'
  | 'crossstaff'
  // The Eastern Dynasty's (spec 0142).
  | 'ninjato'
  | 'kunai'
  | 'knife'
  | 'odachi'
  | 'yari'
  | 'naginata'
  | 'jumonji'
  | 'spade'
  | 'gourdstaff'
  | 'whisk'
  | 'dragonstaff'
  | 'brush'
  | 'gohei'
  | 'fan'
  // The Bramble Pact's (spec 0143).
  | 'thornclub'
  | 'thornknife'
  | 'thornscythe'
  | 'budstaff'
  | 'thornstaff'
  | 'rosestaff'
  | 'nightstaff'
  // The Elves' (spec 0144).
  | 'leafblade'
  | 'songblade'
  | 'moonsickle'
  | 'fernstaff'
  | 'podstaff'
  | 'rootstaff'
  // The Deepforge Dwarves' (spec 0146).
  | DwarfWeapon
  // The Sun Sultanate's (spec 0147).
  | SultanWeapon
  // The Coven's (spec 0148).
  | WitchWeapon
  | LegionWeapon
  | OrcWeapon
  | CarnivalWeapon
  | MoonWeapon
  | CultWeapon
  | MirrorWeapon
  | LibraryWeapon
  | HourWeapon
  | CourtWeapon
  | DreamWeapon
  | SnuffWeapon;

/** The letter at `t` along the haft and `s` across it (+ forward), or '' where the weapon is not. */
type Shape = (t: number, s: number) => string;

const haft = (t: number, s: number, from: number, to: number): string => {
  if (t < from || t > to || s < -0.95 || s > 0.95) return '';
  // Bindings where the two hands close.
  if (Math.abs(t - 1) < 1.2 || Math.abs(t + 7) < 1.2) return 'M';
  return s < 0 ? 'w' : 'x';
};

/** A scythe: a long haft and a blade as long as an arm, bowed forward and down, keen on its inner edge. */
const scythe =
  (top: number, reach: number, deep: number): Shape =>
  (t, s) => {
    if (s > -2 && s < reach) {
      const back = top - (s * s) / (reach * 1.7);
      const keen = back - deep * Math.sqrt(1 - Math.max(0, s) / reach);
      if (t <= back && t >= keen) return t > back - 1.1 ? 'u' : t < keen + 1.3 ? 's' : 't';
    }
    return haft(t, s, -13, top - 1);
  };

/** A sickle: a short grip and a hooked crescent. */
const sickle: Shape = (t, s) => {
  const outer = Math.hypot(t - 11, s - 3);
  const inner = Math.hypot(t - 9, s - 4);
  if (outer <= 7.6 && inner >= 6.1 && !(s > 4 && t < 8)) return outer > 6.6 ? 'u' : inner < 7.2 ? 's' : 't';
  return haft(t, s, -3, 5);
};

/** How far (t, s) is from the line between two points on the weapon. */
const near = (t: number, s: number, t0: number, s0: number, t1: number, s1: number): number => {
  const [dt, ds] = [t1 - t0, s1 - s0];
  const k = Math.max(0, Math.min(1, ((t - t0) * dt + (s - s0) * ds) / (dt * dt + ds * ds)));
  return Math.hypot(t - t0 - dt * k, s - s0 - ds * k);
};

/** A whaler's harpoon: one long iron tooth with two barbs, its line lashed below the head. */
const harpoon: Shape = (t, s) => {
  if (t >= 27 && t <= 37 && Math.abs(s) <= (t > 33 ? 0.6 : 1)) return s < 0 ? 's' : 't';
  for (const side of [-1, 1]) if (near(t, s, 35, 0, 29.5, side * 3.6) < 0.75) return side < 0 ? 's' : 'u';
  if (t > 19 && t < 25 && Math.abs(s) <= 1.3) return Math.floor(t) % 2 ? 'W' : 'z';
  return haft(t, s, -14, 27);
};

/** The Sea Wolf's: three barbed tines. */
const trident: Shape = (t, s) => {
  if (t >= 24 && t <= 26 && Math.abs(s) <= 5.6) return t > 25 ? 'G' : 'H';
  for (const [at, tip] of [
    [-5, 33],
    [0, 36],
    [5, 33],
  ] as const) {
    if (t >= 25 && t <= tip && Math.abs(s - at) <= (t > tip - 3 ? 0.6 : 1)) return s < at ? 's' : 't';
    if (near(t, s, tip - 1, at, tip - 5, at + (at > 0 ? 2.4 : -2.4)) < 0.7) return 'u';
  }
  if (t > 16 && t < 21 && Math.abs(s) <= 1.3) return Math.floor(t) % 2 ? 'W' : 'z';
  return haft(t, s, -14, 24);
};

/** A greataxe whose blade is one slab of clear ice, with a spike of it behind. */
const iceaxe: Shape = (t, s) => {
  const d = Math.abs(t - 20);
  const edge = 11 - (d * d) / 14;
  if (s >= 1 && s <= edge && d <= 2.5 + s * 0.75) {
    if (s > edge - 1.4) return 'W';
    const facet = (t - 20) * 0.6 + s;
    return facet < 3.4 ? 'c' : facet < 6.6 ? 'b' : 'a';
  }
  if (s < -0.5 && s >= -7 && d <= (7 + s) * 0.55) return t > 20 ? 'a' : 'b';
  if (t > 27 && t < 33 && Math.abs(s) <= (33 - t) * 0.35) return s < 0 ? 'a' : 'b';
  return haft(t, s, -13, 28);
};

/** Ice crystals grown out of a staff's head: [foot, sideways, tip, sideways, half width]. */
const crystals =
  (top: number, all: readonly (readonly [number, number, number, number, number])[]): Shape =>
  (t, s) => {
    for (const [t0, s0, t1, s1, half] of all) {
      const len = Math.hypot(t1 - t0, s1 - s0);
      const along = ((t - t0) * (t1 - t0) + (s - s0) * (s1 - s0)) / len;
      const off = ((s - s0) * (t1 - t0) - (t - t0) * (s1 - s0)) / len;
      if (along < 0 || along > len) continue;
      // Widest a third of the way up, then drawn out to a point.
      const w =
        along < len * 0.35 ? half * (0.55 + (along / len) * 1.3) : (half * (len - along)) / (len * 0.65);
      if (Math.abs(off) <= Math.max(0.5, w)) return off < -w * 0.25 ? 'W' : off < w * 0.35 ? 'a' : 'b';
    }
    return haft(t, s, -14, top);
  };

/** A bough of old wood that ends in a fork, a rune stone hung in it. */
const gnarl: Shape = (t, s) => {
  const bend = Math.sin(t * 0.35) * 1.3;
  if (t >= -14 && t <= 22 && Math.abs(s - bend) <= 1.2) return s < bend ? 'w' : 'x';
  for (const [t0, s0, t1, s1] of [
    [21, 1, 27, -5],
    [27, -5, 33, -3],
    [21, 1, 26, 6],
    [26, 6, 32, 5],
    [26, 6, 28, 9],
  ] as const)
    if (near(t, s, t0, s0, t1, s1) < 1) return s < (s0 + s1) / 2 ? 'w' : 'x';
  if (Math.hypot(t - 27, s - 0.7) <= 2.6) return Math.hypot(t - 27.5, s) < 1.2 ? 'W' : s < 1 ? 'a' : 'b';
  return '';
};

/** A slim staff that ends in one great snowflake, set in a plate of darker ice so it reads as one shape. */
const flakestaff: Shape = (t, s) => {
  const [u, v] = [t - 28, s];
  if (Math.hypot(u, v) < 1.5) return 'W';
  let rim = 0;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const along = u * Math.cos(a) + v * Math.sin(a);
    const off = Math.abs(v * Math.cos(a) - u * Math.sin(a));
    rim = Math.max(rim, along);
    if (along <= 0 || along > 8) continue;
    if (off < 0.6) return 'W';
    // One pair of barbs on each arm.
    if (along > 4 && along < 6.4 && Math.abs(off - (along - 3.6)) < 0.6) return 'a';
  }
  if (rim <= 6.2) return rim > 5 ? 'b' : 'c';
  if (t > 18 && t < 20 && Math.abs(s) <= 1.5) return 'G';
  return haft(t, s, -14, 22);
};

/** A hermit's crook of frozen wood, one long icicle hanging from its hook. */
const crook: Shape = (t, s) => {
  const [u, v] = [t - 25, s - 5.4];
  const d = Math.hypot(u, v);
  if (Math.abs(d - 5.4) < 1.1 && !(v > -3 && u < 0.5)) return d > 5.5 ? 'a' : v < 2 ? 'w' : 'x';
  const drop = 25.5 - t;
  if (drop >= 0 && drop <= 8 && Math.abs(s - 10.4) <= 1.7 * (1 - drop / 8) + 0.2) return s < 10.4 ? 'W' : 'b';
  return haft(t, s, -14, 25);
};

/** A flanged mace: a short haft and a heavy head of steel ribs. */
const mace: Shape = (t, s) => {
  if (t > 13 && t < 23) {
    const half = 1.6 + 3.2 * Math.sin(((t - 13) / 10) * Math.PI);
    if (Math.abs(s) <= half) {
      const rib = Math.abs(s) < 0.8 || Math.abs(Math.abs(s) - half) < 1.1;
      return rib ? (s < 1 ? 's' : 't') : s < 0 ? 't' : 'u';
    }
  }
  if (t >= 23 && t < 25 && Math.abs(s) <= 0.8) return 'G';
  if (t > 11.5 && t <= 13 && Math.abs(s) <= 1.8) return s < 0 ? 'G' : 'H';
  return haft(t, s, -5, 12);
};

/** The processional cross: gold, its arms budded. */
const crossstaff: Shape = (t, s) => {
  const [u, v] = [t - 28, s];
  const [x, y] = [Math.abs(v), Math.abs(u)];
  for (const [bx, by] of [
    [0, 8],
    [7, 0],
  ] as const)
    if (Math.hypot(x - bx, y - by) < 1.3) return v + -u < 0 ? 'Y' : 'G';
  if ((x < 1.2 && y < 8) || (y < 1.2 && x < 7))
    return Math.hypot(u, v) < 1 ? 'W' : v < 0 || u > 0.5 ? 'Y' : 'H';
  if (t > 17 && t < 20 && Math.abs(s) <= 1.6) return s < 0 ? 'G' : 'H';
  return haft(t, s, -14, 21);
};

/** A grip bound in crossed cords, dark and light. */
const corded = (t: number, s: number, from: number, to: number): string =>
  t < from || t > to || Math.abs(s) > 0.95 ? '' : (Math.floor(t) + (s < 0 ? 0 : 1)) % 3 === 0 ? 'W' : 'M';

/** A single edged blade from `from` to `to`, bowed back by `bow`, `half` its half width, behind a round guard. */
const blade =
  (grip: number, from: number, to: number, half: number, bow: number): Shape =>
  (t, s) => {
    const mid = -((t - from) * (t - from)) / bow;
    // The point is cut on the slant of the edge.
    const reach = to - Math.max(0, s - mid + half) * 1.6;
    if (t > from && t <= reach && Math.abs(s - mid) <= half)
      return s - mid > half * 0.25 ? 's' : s - mid > -half * 0.4 ? 't' : 'u';
    if (t > from - 1.6 && t <= from && Math.abs(s) <= half + 1.7) return s < 0 ? 'G' : 'H';
    return corded(t, s, grip, from - 1.6);
  };

/** A leaf blade, widest a third of the way up. */
const leaf = (t: number, s: number, from: number, to: number, half: number): string => {
  if (t < from || t > to) return '';
  const k = (t - from) / (to - from);
  const w = k < 0.3 ? half * (0.5 + k * 1.7) : (half * (1 - k)) / 0.7;
  return Math.abs(s) <= Math.max(0.5, w) ? (Math.abs(s) < 0.5 ? 't' : s < 0 ? 's' : 'u') : '';
};

const kunai: Shape = (t, s) =>
  leaf(t, s, 1, 12, 2.6) || (Math.abs(Math.hypot(t + 6, s) - 1.6) < 0.7 ? 'u' : '') || corded(t, s, -4.5, 1);

/** A butterfly knife: one broad cleaver blade and a bow over the knuckles. */
const knife: Shape = (t, s) => {
  if (t > 2 && t < 14 - Math.max(0, -s) * 1.5 && s > -1.6 && s < 2.6)
    return s > 1.6 ? 's' : s < -0.6 ? 'u' : 't';
  if (near(t, s, 2, 3, -4, 3) < 0.7 || (t > 0.8 && t <= 2 && s > -2 && s < 3.4)) return 'H';
  return corded(t, s, -4, 1);
};

/** The tassel under a spearhead, in the dynasty's red. */
const tassel = (t: number, s: number, top: number): string =>
  t < top && t > top - 5 && Math.abs(s) <= 1 + (top - t) * 0.35 ? (s < 0 ? '!' : '?') : '';

const yari: Shape = (t, s) => leaf(t, s, 26, 36, 2) || tassel(t, s, 26) || haft(t, s, -14, 26);

/** A broad blade on a long haft. */
const naginata: Shape = (t, s) => {
  const mid = -((t - 20) * (t - 20)) / 70 + 0.6;
  if (t > 20 && t <= 36 - Math.max(0, s - mid + 2) * 1.3 && Math.abs(s - mid) <= 2)
    return s - mid > 0.7 ? 's' : s - mid > -0.9 ? 't' : 'u';
  if (t > 18.4 && t <= 20 && Math.abs(s) <= 2.6) return s < 0 ? 'G' : 'H';
  return tassel(t, s, 18.4) || haft(t, s, -14, 20);
};

/** The lord's spear: a cross of three blades. */
const jumonji: Shape = (t, s) => {
  const main = leaf(t, s, 25, 36, 1.8);
  if (main) return main;
  for (const side of [-1, 1]) if (near(t, s, 26, 0, 29.5, side * 6.5) < 1.1) return side < 0 ? 's' : 't';
  if (t > 22.5 && t <= 25 && Math.abs(s) <= 1.6) return s < 0 ? 'Y' : 'Z';
  return tassel(t, s, 22.5) || haft(t, s, -14, 23);
};

/** The monk's spade: a crescent moon at one end, a flat spade at the other. */
const spade: Shape = (t, s) => {
  if (Math.hypot(t - 31, s) <= 7.4 && Math.hypot(t - 35, s) >= 6.4 && t < 35)
    return Math.hypot(t - 35, s) < 7.6 ? 's' : s < 0 ? 't' : 'u';
  if (t < -11 && t > -19 && Math.abs(s) <= 2 + (-11 - t) * 0.35) return t < -17.5 ? 's' : s < 0 ? 't' : 'u';
  if (t > 21 && t < 24 && Math.abs(s) <= 1.6) return s < 0 ? 'Y' : 'Z';
  return haft(t, s, -12, 24);
};

/** A bent bough with a gourd and a red cord tied to it. */
const gourdstaff: Shape = (t, s) => {
  const bend = Math.sin(t * 0.22) * 1.2;
  if (Math.hypot(t - 17, s - 4.6) <= 3) return s < 4 ? 'Y' : 'Z';
  if (Math.hypot(t - 21, s - 4.4) <= 1.9) return s < 4.4 ? 'Y' : 'Z';
  if (near(t, s, 26, bend, 22.5, 4.4) < 0.7) return '!';
  if (near(t, s, 25, 0, 31, -4) < 1.1) return s < -2 ? 'w' : 'x';
  return t >= -14 && t <= 29 && Math.abs(s - bend) <= 1.1 ? (s < bend ? 'w' : 'x') : '';
};

/** A horsetail whisk: a short jade handle and a long fall of white hair. */
const whisk: Shape = (t, s) => {
  for (const [t1, s1] of [
    [15, 8],
    [10, 11],
    [4, 11.5],
  ] as const) {
    const d = near(t, s, 12, 1, t1, s1);
    if (d < 2) return d < 0.7 ? 'W' : s > 7 ? 'd' : 'z';
  }
  if (t > 9 && t < 13 && Math.abs(s) <= 1.6) return s < 0 ? 'Y' : 'Z';
  return haft(t, s, -5, 10);
};

/** A dragon's neck and jaws in gold, a pearl of light between its teeth. */
const dragonstaff: Shape = (t, s) => {
  if (Math.hypot(t - 29, s - 6.4) <= 2.7)
    return Math.hypot(t - 29.8, s - 5.6) < 1.1 ? 'W' : s < 7 ? 'a' : 'b';
  for (const [t0, s0, t1, s1, w] of [
    [20, 0, 26, -3, 1.5],
    [26, -3, 32, -1, 1.9],
    [32, -1, 34, 4, 1.7],
    [30, -2, 25.5, 3.4, 1.1],
    [33, -2, 36, -6, 0.8],
    [27, -4, 28, -7, 0.8],
  ] as const) {
    const d = near(t, s, t0, s0, t1, s1);
    if (d < w) return d < w * 0.45 ? 'Y' : 'Z';
  }
  if (Math.abs(s - Math.sin(t * 0.7) * 1.7) < 0.7 && t > 2 && t < 20) return 'Y';
  return haft(t, s, -14, 21);
};

/** A brush as tall as its writer, its tip black with ink. */
const brush: Shape = (t, s) => {
  if (t > 21 && t <= 34) {
    const k = (t - 21) / 13;
    const w = k < 0.35 ? 2 + k * 5 : (3.9 * (1 - k)) / 0.65;
    if (Math.abs(s) <= w) return k > 0.45 ? 'o' : s < -0.6 ? 'W' : s < 1.4 ? 'z' : 'd';
  }
  if (t > 18.6 && t <= 21 && Math.abs(s) <= 2) return s < 0 ? '!' : '?';
  return haft(t, s, -14, 19);
};

/** A purifying wand: two zigzags of folded paper on a short stick. */
const gohei: Shape = (t, s) => {
  for (const side of [-1, 1]) {
    const u = s * side;
    for (let i = 0; i < 3; i++)
      if (t <= 16 - i * 4 && t > 11.6 - i * 4 && u > 0.8 + i * 1.7 && u < 5 + i * 1.7)
        return u < 1.8 + i * 1.7 ? 'd' : i % 2 ? 'z' : 'W';
  }
  return haft(t, s, -6, 18);
};

/** A war fan open wide: gilt, a red sun on it, dark ribs. */
const fan: Shape = (t, s) => {
  const d = Math.hypot(t, s);
  const a = (Math.atan2(s, t) * 180) / Math.PI;
  if (Math.abs(a) <= 66 && d > 4 && d <= 17) {
    if (Math.hypot(t - 11.5, s) <= 3.6) return s < 0 ? '~' : '!';
    if (d > 15.6) return a < 0 ? 'W' : 'z';
    return Math.abs((((a + 66) % 22) + 22) % 22) < 3.5 ? 'I' : a < -10 ? 'Y' : a < 40 ? 'Z' : 'I';
  }
  return Math.abs(s) <= 1 && t > -4 && t <= 5 ? 'M' : '';
};

/** A living stem from the grip up, winding a little, thorns to both sides. */
const briar = (t: number, s: number, from: number, to: number): string => {
  if (t < from || t > to) return '';
  const mid = Math.sin(t * 0.32) * 1.2;
  const off = s - mid;
  if (Math.abs(off) <= 1.1) return off < 0 ? 'w' : 'x';
  // Every sixth pixel a thorn, left and right by turns.
  const n = Math.round(t / 6);
  const side = n % 2 ? 1 : -1;
  return t > 4 &&
    Math.abs(t - n * 6) < 1.3 - (Math.abs(off) - 1) * 0.4 &&
    off * side > 0 &&
    Math.abs(off) < 3.4
    ? 'W'
    : '';
};

/** A knot of briar root, spiked all round. */
const thornclub: Shape = (t, s) => {
  const [u, v] = [t - 15, s];
  const d = Math.hypot(u * 0.72, v);
  if (d <= 4.3) return v < -1.4 ? 'w' : v > 1.8 ? 'y' : 'x';
  const a = Math.atan2(v, u * 0.72);
  if (d <= 7.4 && Math.abs(Math.sin(a * 4)) < (7.4 - d) * 0.24) return d > 5.8 ? 'W' : 'z';
  return t < 12 && t > -4 && Math.abs(s) <= 1.1 ? (s < 0 ? 'w' : 'x') : '';
};

/** One great thorn, hooked, on a wrapped stem. */
const thornblade =
  (long: number, deep: number): Shape =>
  (t, s) => {
    if (t > 1 && t <= long) {
      const k = (t - 1) / (long - 1);
      const mid = k * k * deep;
      const half = 2.6 * (1 - k) + 0.4;
      const off = s - mid;
      if (Math.abs(off) <= half)
        return k > 0.7 ? (off < 0 ? 'W' : 'z') : off < -half * 0.2 ? '~' : off < half * 0.5 ? '!' : '?';
    }
    return t >= -5 && t <= 1.6 && Math.abs(s) <= 1.1 ? (Math.floor(t) % 2 ? 'M' : 'L') : '';
  };

/** A long stem that ends in one thorn as big as its reaper's arm. */
const thornscythe: Shape = (t, s) => {
  if (s > -4 && s < 22) {
    const k = Math.max(0, s) / 22;
    const back = 29 - s * s * 0.036;
    const keen = back - 6.4 * (1 - k) - 0.6;
    if (t <= back + (s < 0 ? s * 0.8 : 0) && t >= keen)
      return k > 0.68 ? 'W' : t > back - 1.8 ? '?' : t < keen + 1.8 ? '~' : '!';
  }
  if (Math.hypot(t - 26, s + 1) < 2.2) return 'x';
  return briar(t, s, -14, 27);
};

/** A rose seen from the side, petals wrapped round each other. */
const rose = (u: number, v: number, r: number): string => {
  const d = Math.hypot(u, v);
  if (d > r + Math.cos(Math.atan2(v, u) * 5) * 0.6) return '';
  const spiral = Math.sin(d * 2.1 - Math.atan2(v, u) * 1);
  return spiral > 0.45 ? '~' : spiral < -0.6 ? '?' : '!';
};

/** A crook of briar with a bud hung in its curl. */
const budstaff: Shape = (t, s) => {
  const [u, v] = [t - 24, s - 4];
  const d = Math.hypot(u, v);
  if (d <= 2.4) return v < 0 ? '~' : '!';
  if (d >= 4.4 && d <= 6.4 && !(v > 1 && u < -1)) return d > 5.5 ? 'x' : 'w';
  return briar(t, s, -14, 23);
};

/** Three stems plaited into a fork of thorns. */
const thornstaff: Shape = (t, s) => {
  for (const [t0, s0, t1, s1] of [
    [20, 0, 27, -5.5],
    [27, -5.5, 35, -3],
    [20, 0, 27, 5.5],
    [27, 5.5, 35, 3],
  ] as const)
    if (near(t, s, t0, s0, t1, s1) < 1.1) return t > 32 ? 'W' : s < (s0 + s1) / 2 ? 'w' : 'x';
  return rose(t - 27.5, s, 3.2) || briar(t, s, -14, 22);
};

/** The mother's: a full rose as wide as a face, leaves under it. */
const rosestaff: Shape = (t, s) => {
  const r = rose(t - 28, s, 6.4);
  if (r) return r;
  for (const side of [-1, 1]) {
    const d = near(t, s, 20, 0, 25, side * 7);
    if (d < 1.9) return d < 0.6 ? 'P' : s < 0 ? 'Q' : 'R';
  }
  return briar(t, s, -14, 23);
};

/** Black thorns closed like fingers round a light. */
const nightstaff: Shape = (t, s) => {
  const d = Math.hypot(t - 27, s);
  if (d <= 2.9) return d < 1.3 ? 'W' : s < 0.6 ? 'a' : 'b';
  for (const side of [-1, 1]) {
    if (near(t, s, 20, side, 25, side * 5) < 1.1 || near(t, s, 25, side * 5, 34, side * 2.6) < 0.95)
      return t > 31 ? 'W' : side < 0 ? 'w' : 'y';
    if (near(t, s, 25, side * 5, 27, side * 8.4) < 0.7) return 'z';
  }
  return briar(t, s, -14, 21);
};

/** An elven sword: slim, bowed back, widest near its point like a willow leaf. */
const leafblade =
  (long: number, wide: number): Shape =>
  (t, s) => {
    if (t > 1.5 && t <= long) {
      const k = (t - 1.5) / (long - 1.5);
      const mid = -k * k * 4.5 + k * 1.2;
      const half = k < 0.65 ? wide * (0.5 + k * 0.7) : (wide * 0.96 * (1 - k)) / 0.35 + 0.35;
      const off = s - mid;
      if (Math.abs(off) <= half) return off > half * 0.25 ? 's' : off > -half * 0.4 ? 't' : 'u';
    }
    // The guard is a curled leaf.
    if (near(t, s, 0.5, -2, 1.5, 2.6) < 0.8) return s < 0 ? 'Y' : 'Z';
    return t >= -5 && t <= 1 && Math.abs(s) <= 0.9 ? (Math.floor(t) % 2 ? 'M' : 'L') : '';
  };

/** The moon's own blade: a crescent held by its back. */
const moonsickle: Shape = (t, s) => {
  if (Math.hypot(t - 5, s - 2) <= 12 && Math.hypot(t - 3.5, s + 3) > 11.4) {
    const rim = Math.hypot(t - 5, s - 2);
    return rim > 10.6 ? 'W' : s > 7 ? 'a' : 'b';
  }
  if (near(t, s, 0, 0, 4, 8) < 0.9) return 'Z';
  return Math.abs(t) <= 3.4 && Math.abs(s) <= 1 ? 'M' : '';
};

/** A young fern's head, still curled up. */
const fernstaff: Shape = (t, s) => {
  const [u, v] = [t - 25, s - 3.6];
  const d = Math.hypot(u, v);
  if (d <= 6.6) {
    const coil = (d + (Math.atan2(v, u) / 6.283) * 3.3 + 9.9) % 3.3;
    if (coil < 2) return coil < 0.9 ? 'P' : v > 1 ? 'R' : 'Q';
  }
  if (t > 6 && t < 19 && Math.abs(Math.abs(s) - 2) < 0.9 && Math.floor(t) % 4 < 2) return s < 0 ? 'P' : 'Q';
  return t >= -14 && t <= 20 && Math.abs(s - Math.sin(t * 0.2) * 0.8) <= 1 ? (s < 0 ? 'w' : 'x') : '';
};

/** A pitcher plant on a stalk, its mouth full of light. */
const podstaff: Shape = (t, s) => {
  if (t > 19 && t <= 31) {
    const k = (t - 19) / 12;
    const half = 1.4 + Math.sin(k * 2.5) * 3.2;
    if (Math.abs(s) <= half)
      return k > 0.86
        ? 'a'
        : k > 0.72
          ? 'b'
          : (t + s) % 4 < 1
            ? 'c'
            : s < -half * 0.3
              ? 'P'
              : s < half * 0.4
                ? 'Q'
                : 'R';
  }
  if (near(t, s, 29, -4, 35, 1) < 1.3) return s < -1 ? 'P' : 'Q';
  for (const side of [-1, 1]) if (near(t, s, 14, 0, 18, side * 4.6) < 1) return side < 0 ? 'P' : 'R';
  return t >= -14 && t <= 20 && Math.abs(s - Math.sin(t * 0.3) * 0.9) <= 1 ? (s < 0 ? 'w' : 'x') : '';
};

/** A jaw of leaves on a root as old as the wood, toothed and half open. */
const rootstaff: Shape = (t, s) => {
  for (const side of [-1, 1]) {
    const d = near(t, s, 21, side * 1.4, 32, side * 6);
    if (d < 2.7 * Math.min(1, (35 - t) / 7)) {
      if (s * side < 2.4 + (t - 21) * 0.32) return 'b';
      return side < 0 ? 'P' : 'R';
    }
    for (const at of [25, 28.5, 32])
      if (
        near(t, s, at, side * (1.6 + (at - 21) * 0.3), at + 1.2, side * 0.6 + side * (at - 25) * 0.25) < 0.55
      )
        return 'W';
  }
  if (Math.hypot(t - 27, s) < 1.7) return 'a';
  if (Math.abs(s - Math.sin(t * 0.5) * 2) < 0.75 && t > -10 && t < 20) return 'Q';
  return t >= -14 && t <= 22 && Math.abs(s - Math.sin(t * 0.25)) <= 1.4 ? (s < 0 ? 'w' : 'x') : '';
};

const SHAPE: Record<CurvedKind, Shape> = {
  ...DWARF_SHAPES,
  ...SULTAN_SHAPES,
  ...WITCH_SHAPES,
  ...LEGION_SHAPES,
  ...ORC_SHAPES,
  ...CARNIVAL_SHAPES,
  ...MOON_SHAPES,
  ...CULT_SHAPES,
  ...MIRROR_SHAPES,
  ...LIBRARY_SHAPES,
  ...HOUR_SHAPES,
  ...COURT_SHAPES,
  ...DREAM_SHAPES,
  ...SNUFF_SHAPES,
  leafblade: leafblade(22, 1.9),
  songblade: leafblade(29, 2.1),
  moonsickle,
  fernstaff,
  podstaff,
  rootstaff,
  thornclub,
  thornknife: thornblade(17, 4),
  thornscythe,
  budstaff,
  thornstaff,
  rosestaff,
  nightstaff,
  ninjato: blade(-5, 3, 23, 1.2, 900),
  kunai,
  knife,
  odachi: blade(-10, 4, 36, 2, 150),
  yari,
  naginata,
  jumonji,
  spade,
  gourdstaff,
  whisk,
  dragonstaff,
  brush,
  gohei,
  fan,
  mace,
  crossstaff,
  flakestaff,
  crook,
  harpoon,
  trident,
  iceaxe,
  icestaff: crystals(24, [
    [22, 0, 36, 0, 2.8],
    [22, -1, 29, -5, 1.5],
    [22, 1, 30, 5, 1.5],
  ]),
  kingstaff: crystals(22, [
    [19, 0, 36, 0, 4],
    [20, -1, 32, -6, 2.2],
    [20, 1, 31, 7, 2.2],
    [20, -1, 23, -8, 1.5],
    [20, 1, 22, 8, 1.5],
  ]),
  runestaff: (t, s) => haft(t, s, -14, 24),
  gnarlstaff: gnarl,
  scythe: scythe(27, 17, 5),
  greatscythe: scythe(30, 22, 7),
  sickle,
  skullstaff: (t, s) => haft(t, s, -14, 24),
};

export const isCurved = (kind: string): kind is CurvedKind => kind in SHAPE;

/** The skull on a staff stands upright whatever the staff's angle, its sockets alight. */
const STAFF_SKULL = ['.kkkk.', 'kkkkkl', 'kKokKo', 'loolol', '.lkkm.', '.mlm..'];

/** A standing stone in small, a rune cut through it and lit; upright like the skull. */
const RUNE_STONE = ['..556..', '.55566.', '.5a66a7', '55a6a67', '55aa667', '55a6a67', '.5a66a7', '.66677.'];

/** A curved weapon turned to `angle`, sampled pixel by pixel so its edge stays clean at any turn. */
export function curvedPart(
  kind: CurvedKind,
  angle: number,
  id: string,
): { part: SpritePart; grip: readonly [number, number] } {
  const a = (angle * Math.PI) / 180;
  const sin = Math.sin(a);
  const cos = Math.cos(a);
  const px: Pixels = { at: new Map() };
  const shape = SHAPE[kind];
  for (let y = -36; y <= 36; y++) {
    for (let x = -36; x <= 36; x++) {
      const ch = shape(x * sin - y * cos, x * cos + y * sin);
      if (ch) put(px, x, y, ch);
    }
  }
  const head = kind === 'skullstaff' ? STAFF_SKULL : kind === 'runestaff' ? RUNE_STONE : null;
  if (head) {
    const cx = Math.round(sin * 26) - 3;
    const cy = Math.round(-cos * 26) - 3;
    head.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch !== '.') put(px, cx + x, cy + y, ch);
      }),
    );
  }
  return toPart(id, px);
}
