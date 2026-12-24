/**
 * The Deepforge Dwarves' body builder (spec 0146), drawn from joints (`joints.ts`) like the other faction kits.
 * One frame under all of them, as wide as it is tall: short legs in great boots, a barrel of a trunk, a big nose and
 * a beard that is never the same twice. One body to a line:
 *
 *   smith       squared up behind a tower shield with an anvil on it
 *   miner       bent forward under what he carries out of the hill
 *   gunner      a long coat, both hands on the gun
 *   tinker      narrower, a workshop on his back
 *   king        a robe to the ground, a cape, a hammer taller than he is
 *   bombardier  all belly, a cannon in his arms
 *   pilot       a boiler suit: what is left when the machine is gone (the machines are `dwarfWorks.ts`)
 *
 * One idea grows with the stars: the forge. A first star has his tools, a second wears brass and iron, and in a
 * third the forge itself is burning. The side's colour is one large cloth: apron, coat, robe or cape.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import type { DwarfWeapon } from './dwarfArms';
import { DWARF_FACES, DWARF_GEAR, type DwarfFace, type DwarfGear } from './dwarfHeads';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { deeper, Ink, lerp, type Pt, type Tones } from './ink';
import {
  add,
  ANCHOR,
  BOLT,
  drawnOnce,
  FLOOR,
  H,
  joint,
  jointAnims,
  SLASH,
  W,
  weaponAt,
  type Beat,
  type Hold,
  type Pose,
  type Rig,
} from './joints';

export interface Beard {
  readonly cut: 'full' | 'point' | 'square' | 'fork' | 'braids' | 'singed' | 'whiskers' | 'flame';
  readonly long: number;
  readonly wide: number;
  /** Brass rings, on braids and forks. */
  readonly rings?: boolean;
}

export interface DwarfHead {
  readonly face: DwarfFace;
  readonly gear?: DwarfGear;
  readonly beard: Beard;
  /** Hair down to the shoulders behind the head. */
  readonly mane?: boolean;
}

export type DwarfTrinket =
  /** A stove pipe up his back, smoking. */
  | 'pipe'
  | 'bombs'
  | 'keg'
  /** Sticks of dynamite in the belt. */
  | 'dynamite'
  | 'gems'
  | 'cartridges'
  /** Two brass posts with the storm between them. */
  | 'coils'
  | 'tools'
  /** A jointed brass arm reaching over his head with a lamp. */
  | 'crane'
  /** Four of them. */
  | 'spider'
  /** A great cog turning behind him. */
  | 'cog'
  | 'rocks'
  | 'cracks'
  | 'shot'
  | 'kegs'
  /** A mortar on his back, alight. */
  | 'stack'
  | 'gauge';

export interface DwarfUnit extends DwarfHead {
  readonly unit: string;
  readonly body: 'smith' | 'miner' | 'gunner' | 'tinker' | 'king' | 'bombardier' | 'pilot';
  readonly weapon: DwarfWeapon;
  readonly style: 'melee' | 'shoot' | 'throw' | 'spell';
  /** 1 to 3: how much shield. */
  readonly shield?: 1 | 2 | 3;
  /** Which cloth is in the side's colour. */
  readonly team: 'apron' | 'coat' | 'robe' | 'overalls';
  readonly cape?: boolean;
  /** Arms bare below the short sleeve. */
  readonly bare?: boolean;
  /** Size of the shoulder plates. */
  readonly plates?: 1 | 2 | 3;
  readonly bulk?: number;
  readonly tall?: number;
  readonly trinkets?: readonly DwarfTrinket[];
  readonly colours: DwarfColours;
}

export interface DwarfColours {
  readonly garb: string;
  readonly armour?: string;
  readonly hair: string;
  readonly skin?: string;
  readonly headwear?: string;
  readonly legs?: string;
  /** Glass, gems and lightning: frost unless named. */
  readonly light?: 'ember' | 'magic' | 'jade' | 'frost';
}

export const DEEPER = deeper([
  'klm',
  'hij',
  'ABCD',
  'PQRS',
  '123',
  'GHIJ',
  'efgn',
  'TUVX',
  'LMN',
  'wxy',
  'stuv',
  '5678',
  'KOq',
  'abc',
  'YZ',
  'Wzd',
  '%&@#',
  '~!?=',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const HAIR: Tones = ['h', 'i', 'j'];
const GARB: Tones = ['P', 'Q', 'R'];
const FAR_GARB: Tones = ['Q', 'R', 'S'];
const ARMOUR: Tones = ['A', 'B', 'C'];
const FAR_ARMOUR: Tones = ['B', 'C', 'D'];
const LEGS: Tones = ['1', '2', '3'];
const FAR_LEGS: Tones = ['2', '3', '3'];
export const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
export const BRASS: Tones = ['G', 'H', 'I'];
export const FAR_BRASS: Tones = ['H', 'I', 'J'];
export const IRON: Tones = ['5', '6', '7'];
export const FAR_IRON: Tones = ['6', '7', '8'];
export const STEEL: Tones = ['s', 't', 'u'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const WOOD: Tones = ['w', 'x', 'y'];
export const FIRE: Tones = ['K', 'O', 'q'];
export const SMOKE: Tones = ['W', 'z', 'd'];
const LIGHT: Tones = ['a', 'b', 'c'];

export function dwarfKeys(unit: string, c: DwarfColours): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    r: { ramp: c.hair, tone: 1 },
    ...group(c.skin ?? 'skinLight', 'klm'),
    ...group(c.hair, 'hij'),
    ...group(c.armour ?? 'brass', 'ABCD'),
    ...group(c.garb, 'PQRS'),
    ...group(c.legs ?? 'umber', '123'),
    ...group('brass', 'GHIJ'),
    ...group(c.headwear ?? 'leather', 'efgn'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('steel', 'stuv'),
    ...group('darkSteel', '5678'),
    ...group('ember', 'KOq'),
    ...group(c.light ?? 'frost', 'abc'),
    ...group('gold', 'YZ'),
    ...group('linen', 'Wzd'),
    ...group('stone', '%&@#'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

/** A beard from the lip down: strands that part, sway and catch the light. `x` is under the nose. */
function beard(ink: Ink, b: Beard, x: number, y: number, wave: number, burns: boolean, masked = false): void {
  const tones = burns ? 'KOqq' : 'hiij';
  const strand = (px: number, py: number, u: number, deep: number): void => {
    const s = Math.sin(px * 1.35 + Math.sin(py * 0.33 + wave * 0.5) * 1.3);
    const shade = 0.7 + u * 0.9 + deep * 0.9 - s * 0.85;
    ink.set(px, py, tones.charAt(Math.max(0, Math.min(3, Math.round(shade)))));
  };
  const lock = (from: Pt, to: Pt, r0: number, r1: number): void => {
    const n = Math.max(2, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.5));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const r = lerp(r0, r1, t);
      const m: Pt = [lerp(from[0], to[0], t) + Math.sin(wave + t * 2) * t * 0.8, lerp(from[1], to[1], t)];
      for (let v = -r; v <= r; v += 0.5) strand(Math.round(m[0] + v), Math.round(m[1]), v / r, t * 0.4);
    }
  };
  if (b.cut !== 'whiskers' && !masked)
    // Up the cheeks to the ears.
    for (let i = 0; i < 7; i++) {
      const near = 3.4 - i * 0.3;
      for (let j = 0; j < near; j++) strand(x - 7 + j, y - i, -1 + j * 0.4, 0);
      for (let j = 0; j < near - 1.4; j++) strand(x + 6 - j, y - i, 0.8, 0.2);
    }
  const body = b.cut === 'braids' ? b.long * 0.5 : b.cut === 'fork' ? b.long * 0.45 : b.long;
  if (b.cut !== 'whiskers')
    for (let i = 0; i <= body; i++) {
      const t = i / body;
      let half =
        b.cut === 'point' || b.cut === 'flame'
          ? b.wide * (1 - t ** 1.7) + 0.6
          : b.cut === 'square'
            ? b.wide * (1 - t * 0.12)
            : b.cut === 'braids' || b.cut === 'fork'
              ? b.wide * (1 - t * 0.15)
              : b.wide * Math.sqrt(Math.max(0.03, 1 - t ** 2.6));
      // From the jaw out to its full width.
      half = lerp(Math.min(half, 6.5), half, Math.min(1, i / 4));
      const sway = Math.sin(wave + t * 2) * t * 0.9;
      const [l, r] = [Math.round(x - 0.5 - half + sway), Math.round(x - 0.5 + half + sway)];
      for (let px = l; px <= r; px++) {
        const u = (px - (l + r) / 2) / Math.max(1, half);
        // The hem is in points, not a line.
        const rag = b.cut === 'singed' || b.cut === 'flame' ? 5 : 2.4;
        if (i > body - (Math.abs(((px - l) % 4) - 1.5) / 2) * rag) continue;
        strand(px, Math.round(y + i), u, t * 0.5);
      }
    }
  const ring = (m: Pt, r: number): void => {
    ink.limb([m[0] - r, m[1]], [m[0] + r, m[1]], 0.9, ['Y', 'G', 'H']);
  };
  if (b.cut === 'fork')
    for (const side of [-1, 1]) {
      const from: Pt = [x - 0.5 + side * b.wide * 0.48, y + body - 1];
      const to: Pt = [x - 0.5 + side * b.wide * 0.78, y + b.long];
      lock(from, to, b.wide * 0.5, 0.7);
      if (b.rings) ring([lerp(from[0], to[0], 0.4), lerp(from[1], to[1], 0.45)], b.wide * 0.34);
    }
  if (b.cut === 'braids')
    for (const [side, k] of [
      [-0.72, 0.86],
      [0.72, 0.86],
      [0, 1],
    ] as const) {
      const [bx, by] = [x - 0.5 + side * b.wide, y + body - 2];
      const n = Math.floor((b.long * k - body) / 3) + 1;
      for (let i = 0; i < n; i++)
        ink.blob(
          bx + Math.sin(wave + i) * 0.4 * i * 0.3,
          by + 1 + i * 3,
          2.5,
          2,
          i % 2 ? ['i', 'i', 'j'] : HAIR,
        );
      ring([bx, by + n * 3 - 0.4], 1.6);
      ink.blob(bx, by + n * 3 + 1.8, 2, 1.6, HAIR);
    }
  if (masked) return;
  // The moustache over it all.
  const big = b.cut === 'whiskers';
  for (const side of [-1, 1]) {
    const tip: Pt = big ? [x - 0.5 + side * (b.wide + 1), y + b.long * 0.55] : [x - 0.5 + side * 6, y + 3.4];
    const mid: Pt = [x - 0.5 + side * (big ? b.wide * 0.6 : 3.4), y + (big ? 2.4 : 1.2)];
    ink.limb([x - 0.5 + side, y], mid, big ? 2.7 : 1.5, side < 0 ? ['h', 'h', 'i'] : ['h', 'i', 'j']);
    ink.limb(mid, tip, big ? 1.9 : 0.9, side < 0 ? ['h', 'h', 'i'] : ['h', 'i', 'j']);
    // Waxed ends turn up.
    if (big) ink.limb(tip, [tip[0] + side * 1.6, tip[1] - 3], 0.9, ['h', 'i', 'j']);
  }
  if (!big && b.cut !== 'singed') ink.limb([x - 1, y + 3.2], [x + 1, y + 3.2], 0.4, ['j', 'j', 'j']);
}

/** The whole head, its face's top left at x, y. */
export function drawHead(ink: Ink, k: DwarfHead, x: number, y: number, wave: number, burns = false): void {
  const closed = k.face === 'mask' || k.face === 'furnace';
  if (k.mane)
    for (let i = 0; i < 17; i++)
      for (let j = 0; j < 6 - i * 0.12; j++) {
        const s = Math.sin(j * 1.7 + i * 0.3 + wave * 0.4);
        ink.set(x - 2 + j - i * 0.12, y + 2 + i, s > 0.3 ? 'h' : s < -0.5 ? 'j' : 'i');
      }
  const rows = DWARF_FACES[k.face];
  if (closed) beard(ink, k.beard, x + 8, y + rows.length - 1, wave, burns, true);
  ink.stamp(rows, x, y);
  if (!closed) beard(ink, k.beard, x + 7.6, y + 8.2, wave, burns);
  if (k.gear) {
    const g = DWARF_GEAR[k.gear];
    ink.stamp(g.rows, x + g.at[0], y + g.at[1]);
  }
}

/** A round bomb and its spark. */
const bomb = (ink: Ink, x: number, y: number, r: number, spark: boolean): void => {
  ink.blob(x, y, r, r, IRON);
  ink.set(x - r * 0.4, y - r * 0.5, 's');
  ink.limb([x + 1, y - r], [x + 2, y - r - 2], 0.5, WOOD);
  ink.set(x + 2, y - r - 3, spark ? 'K' : 'O');
};
/** A barrel on its end, hooped. */
const cask = (ink: Ink, x: number, y: number, w: number, h: number): void => {
  ink.form(
    y,
    y + h,
    (t) => {
      const b = Math.sin(t * Math.PI) * 1.6;
      return [x - w / 2 - b, x + w / 2 + b];
    },
    WOOD,
  );
  for (const t of [0.12, 0.5, 0.88])
    ink.limb([x - w / 2 - 1, y + h * t], [x + w / 2 + 1, y + h * t], 0.8, t === 0.5 ? BRASS : IRON);
};
/** A jointed brass arm through its points, thinner at each. */
const crane = (ink: Ink, points: readonly Pt[], r = 1.7): void => {
  points.slice(1).forEach((q, i) => {
    const p = points[i] as Pt;
    ink.limb(p, q, r - i * 0.3, i % 2 ? STEEL : BRASS);
  });
  for (const [i, q] of points.slice(0, -1).entries()) {
    ink.blob(q[0], q[1], r + 0.9 - i * 0.2, r + 0.9 - i * 0.2, i % 2 ? BRASS : IRON);
    ink.set(q[0], q[1], 'K');
  }
};
/** A toothed wheel. */
export const cogwheel = (
  ink: Ink,
  x: number,
  y: number,
  r: number,
  turn: number,
  teeth: number,
  hole: number,
  t = 'GHI',
): void => {
  for (let v = -r - 3; v <= r + 3; v++)
    for (let u = -r - 3; u <= r + 3; u++) {
      const d = Math.hypot(u, v);
      const a = Math.atan2(v, u) + turn;
      const rim = Math.cos(a * teeth) > 0 ? r + 2.4 : r;
      if (d > rim || d < hole) continue;
      const spoke = Math.abs(Math.sin(a * 3)) < 0.32 + 2 / Math.max(3, d);
      if (d > hole + 2 && d < r - 4 && !spoke) continue;
      const l = (u + v) / r;
      ink.set(x + u, y + v, t.charAt(d > r - 1 && d < r ? 2 : l < -0.6 ? 0 : l > 0.7 ? 2 : 1));
    }
};
export const puffs = (ink: Ink, x: number, y: number, wave: number, r = 2): void => {
  for (let i = 0; i < 3; i++) {
    const t = i / 3 + ((wave / 6.28) % 1) / 3;
    ink.blob(x - t * 9, y - t * 9, r + t * 1.4, r * 0.8 + t, i === 0 ? SMOKE : ['z', 'z', 'd']);
  }
};
const bolt = (ink: Ink, a: Pt, b: Pt, wave: number): void => {
  let from = a;
  for (let i = 1; i <= 5; i++) {
    const t = i / 5;
    const off = i === 5 ? 0 : Math.sin(i * 2.4 + Math.round(wave * 2) * 1.9) * 3;
    const to: Pt = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + off];
    ink.limb(from, to, 0.6, ['W', 'a', 'a']);
    from = to;
  }
};
/** A crystal from its root to its point. */
const gem = (ink: Ink, a: Pt, b: Pt, w: number): void => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  for (let t = 0; t <= len; t += 0.4) {
    const half = t > len * 0.7 ? w * (1 - (t / len - 0.7) / 0.32) : w * (0.75 + (t / len) * 0.35);
    for (let s = -half; s <= half; s += 0.4)
      ink.set(
        a[0] + ux * t - uy * s,
        a[1] + uy * t + ux * s,
        s < -half * 0.4 ? 'W' : s < half * 0.35 ? 'a' : s < half * 0.8 ? 'b' : 'c',
      );
  }
};

const GUN: Record<Beat, Hold> = {
  rest: { main: [13, 10], angle: 58 },
  up: { main: [13, 6], angle: 72 },
  fwd: { main: [14, 1], angle: 90 },
  strike: { main: [11, 0], angle: 84 },
};
const CANNON: Record<Beat, Hold> = {
  rest: { main: [14, 12], angle: 70 },
  up: { main: [14, 9], angle: 80 },
  fwd: { main: [15, 11], angle: 90 },
  strike: { main: [11, 10], angle: 84 },
};
const HAMMER: Record<Beat, Hold> = {
  rest: { main: [15, 13], off: [-11, 12], angle: 38 },
  up: { main: [14, -4], off: [-9, 10], angle: -26 },
  fwd: { main: [17, 1], off: [-10, 10], angle: 54 },
  strike: { main: [17, 8], off: [-11, 10], angle: 104 },
};
const PICK: Record<Beat, Hold> = {
  rest: { main: [15, 13], off: [-8, 14], angle: 34 },
  up: { main: [9, -5], angle: -46 },
  fwd: { main: [16, 0], angle: 44 },
  strike: { main: [16, 9], angle: 108 },
};
const TOOL: Record<Beat, Hold> = {
  rest: { main: [15, 13], off: [-9, 14], angle: 40 },
  up: { main: [12, -4], off: [-9, 6], angle: -24 },
  fwd: { main: [16, 1], off: [-10, 9], angle: 56 },
  strike: { main: [17, 6], off: [-11, 8], angle: 92 },
};
const KING: Record<Beat, Hold> = {
  rest: { main: [20, 13], off: [-9, 14], angle: 5 },
  up: { main: [16, 3], off: [-13, 2], angle: 2 },
  fwd: { main: [16, 4], off: [-12, 8], angle: 36 },
  strike: { main: [16, 7], off: [-12, 9], angle: 66 },
};
const HOLDS: Record<DwarfWeapon, Record<Beat, Hold>> = {
  forgehammer: HAMMER,
  sledge: HAMMER,
  thanehammer: HAMMER,
  minerpick: PICK,
  mattock: PICK,
  drill: {
    rest: { main: [13, 11], angle: 74 },
    up: { main: [8, 6], angle: 66 },
    fwd: { main: [15, 4], angle: 88 },
    strike: { main: [20, 5], angle: 96 },
  },
  blunderbuss: GUN,
  doublegun: GUN,
  stormgun: GUN,
  spanner: TOOL,
  gripper: TOOL,
  cogstaff: { ...KING, rest: { main: [17, 13], off: [-9, 14], angle: 6 } },
  stonehammer: KING,
  crownhammer: KING,
  magmahammer: KING,
  handmortar: CANNON,
  siegegun: CANNON,
  dragongun: {
    ...CANNON,
    rest: { main: [16, 17], angle: 76 },
    up: { main: [15, 14], angle: 82 },
    fwd: { main: [15, 14], angle: 90 },
    strike: { main: [11, 13], angle: 85 },
  },
};
/** Where the near hand closes on the weapon, behind the far one. */
const GRIP: Partial<Record<DwarfWeapon, number>> = {
  drill: 9,
  blunderbuss: 9,
  doublegun: 9,
  stormgun: 9,
  handmortar: 8,
  siegegun: 9,
  dragongun: 9,
};
const TWO_ON_THE_SWING: ReadonlySet<DwarfWeapon> = new Set(['minerpick', 'mattock']);

/** They stand further into the frame than others, for all they carry behind them. */
const IN = 4;

const COG = ['..H.HH..', '.GGGHHH.', 'GGWooHHI', '.Go..oH.', 'HGo..oHI', 'HHHooHII', '.HHHIII.', '..HI.I..'];
/** The flash at the muzzle, smoke after it. */
export const FLASH = [
  '....O.......',
  '.O..OO...O..',
  '..OOKKO.O...',
  '...OKKKOO...',
  '.OKKWWKKKOO.',
  'KKWWWWWWKKKO',
  'KKWWWWWWWKKO',
  '.OKKWWKKKOO.',
  '...OKKKO.O..',
  '..OOKKO...O.',
  '.O..OO......',
  '....O.......',
];

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();

  constructor(private readonly k: DwarfUnit) {
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: FLASH },
      { id: 'flight', rows: COG },
      SIGNATURE_PARTS['sig_dwarf_belt'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    this.parts.set('fallen', this.fallen());
  }

  private has(t: DwarfTrinket): boolean {
    return this.k.trinkets?.includes(t) ?? false;
  }

  private get burns(): boolean {
    return this.k.beard.cut === 'flame';
  }

  /** On his back, his beard over him and his boots in the air. */
  private fallen(): SpritePart {
    const { k } = this;
    const ink = new Ink(64, 44, 41);
    const r = 7.5 + (k.bulk ?? 0) * 0.6;
    const y = 41 - r;
    const cloth = k.team === 'coat' || k.team === 'robe' ? TEAM : k.plates ? ARMOUR : GARB;
    if (k.cape) ink.limb([6, 40], [34, 39], 2.4, FAR_TEAM);
    for (const [x, up, t] of [
      [9, 6, FAR_LEATHER],
      [8, 2, LEATHER],
    ] as const) {
      ink.limb([x + 9, y + 3], [x + 2, 40 - up], 3.2, k.team === 'robe' ? TEAM : LEGS);
      ink.limb([x, 41 - up], [x - 1, 36 - up], 2.4, t);
    }
    ink.limb([20, y], [30, y - 0.5], r, cloth);
    if (k.team === 'apron' || k.team === 'overalls') ink.limb([20, y - r + 2.5], [30, y - r + 2], 2.5, TEAM);
    ink.limb([19, y - r + 0.6], [19, 41], 1.4, BRASS);
    ink.limb([31, 40], [21, 40.4], 2, k.bare ? SKIN : GARB);
    const head = new Ink(60, 60, 58);
    drawHead(head, { ...k, mane: false }, 22, 22, 0, this.burns);
    // Turned on its back: the crown to the right, the nose up.
    head.each((x, y, ch) => ink.set(66 - y, 61 - x, ch));
    const cut = ink.toPart('fallen');
    return cut ? cut.part : { id: 'fallen', rows: ['.'] };
  }

  get fallenRows(): number {
    return this.parts.get('fallen')?.rows.length ?? 0;
  }

  private add(ink: Ink, id: string): SpritePlacement[] {
    const cut = ink.toPart(id);
    if (!cut) return [];
    this.parts.set(id, cut.part);
    return [at(id, cut.x, cut.y)];
  }

  draw(p: Pose): SpritePlacement[] {
    const { fx = [], ...shape } = p;
    const key = JSON.stringify(shape);
    let body = this.seen.get(key);
    if (!body) {
      body = this.body(p, `p${this.seen.size}`);
      this.seen.set(key, body);
    }
    const long = MUZZLE[this.k.weapon];
    return [
      ...body,
      ...fx.map((f) =>
        f.part === 'arrow' && long ? { ...f, x: long[0] + IN, y: f.y + long[1] } : { ...f, x: f.x + IN },
      ),
    ];
  }

  /** What he carries on his back. */
  private behind(ink: Ink, p: Pose, chest: Pt, wide: number): void {
    const { k } = this;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const back = cx - wide;
    if (this.has('cog'))
      cogwheel(ink, cx - 1, cy - 4, 18, wave * 0.1 + (p.angle > 20 ? 0.3 : 0), 12, 9, 'HIJ');
    if (this.has('spider'))
      for (const [mid, tip, tool] of [
        [[-17, -4], [-21, 9], 0],
        [[-17, -15], [-24, -8], 1],
        [[-13, -23], [-20, -27], 2],
        [[8, -25], [17, -23], 3],
      ] as const) {
        const bob = Math.sin(wave + tool * 1.7);
        const end: Pt = [cx + tip[0], cy + tip[1] + bob];
        crane(ink, [[cx - 6, cy + 3], [cx + mid[0], cy + mid[1] + bob * 0.5], end]);
        if (tool === 0) ink.limb([end[0] - 2.5, end[1] + 2], [end[0] + 2.5, end[1] + 2], 2, IRON);
        else if (tool === 1) for (const s of [-2, 2]) ink.limb(end, [end[0] - 3, end[1] + s], 0.8, STEEL);
        else if (tool === 2) ink.blob(end[0], end[1], 2.4, 2.4, FIRE);
        else {
          ink.limb(end, [end[0] + 3, end[1] + 3], 0.7, STEEL);
          ink.set(end[0] + 4, end[1] + 4, 'K');
        }
      }
    if (this.has('pipe')) {
      ink.limb([back + 2, cy + 6], [back - 3, cy + 1], 2.2, IRON);
      ink.limb([back - 3, cy + 1], [back - 3, cy - 15], 2.2, IRON);
      ink.limb([back - 6, cy - 16], [back, cy - 16], 1.3, BRASS);
      ink.limb([back - 5, cy - 5], [back - 1, cy - 5], 0.7, BRASS);
      puffs(ink, back - 3, cy - 20, wave);
    }
    if (this.has('bombs')) {
      for (const [x, y] of [
        [-5, -5],
        [2, -6],
        [-9, 1],
      ] as const)
        bomb(ink, back + x, cy + y, 3.7, Math.sin(wave * 2 + x) > 0);
      ink.blob(back - 2, cy + 9, 9.5, 9.5, LEATHER);
      ink.limb([back - 10, cy + 3], [back + 5, cy + 2], 1.2, WOOD);
      ink.stamp(['.MM', 'MLM', 'NMN'], Math.round(back) - 6, Math.round(cy) + 8);
    }
    if (this.has('keg')) {
      ink.limb([back - 2, cy - 8], [back - 5, cy - 14], 0.6, WOOD);
      ink.stamp(
        Math.sin(wave * 2) > 0 ? ['.K.', 'KWK', '.K.'] : ['O.O', '.W.', 'O.O'],
        Math.round(back) - 7,
        Math.round(cy) - 18,
      );
      cask(ink, back - 3, cy - 8, 13, 23);
      ink.stamp(['.oo.oo.', 'ooooooo', '.o.o.o.', '..ooo..'], Math.round(back) - 7, Math.round(cy) - 1);
    }
    if (this.has('gems')) {
      for (const [x, y, w] of [
        [-15, -1, 2.4],
        [-3, -21, 3.2],
        [-12, -13, 3],
        [4, -14, 2.4],
      ] as const)
        gem(ink, [back - 2, cy + 5], [back + x, cy + y], w);
      ink.form(cy + 1, cy + 17, (t) => [back - 10 + t * 2, back + 5], WOOD);
      for (const y of [2, 9, 16]) ink.limb([back - 10, cy + y], [back + 4, cy + y], 0.9, IRON);
      for (const x of [-7, -1]) ink.stamp(['aW', 'ba'], Math.round(back) + x, Math.round(cy));
    }
    if (this.has('coils')) {
      for (const x of [-4, wide * 2 + 1]) {
        const top: Pt = [back + x, cy - 19];
        ink.limb([back + x + (x < 0 ? 5 : -4), cy + 4], [back + x, cy - 3], 1.8, IRON);
        ink.limb([back + x, cy - 3], top, 1.5, BRASS);
        for (let y = -15; y < -2; y += 3)
          ink.limb([back + x - 2.6, cy + y], [back + x + 2.6, cy + y], 0.7, ['G', 'H', 'J']);
        ink.blob(top[0], top[1], 3.2, 3.2, LIGHT);
        ink.set(top[0] - 1, top[1] - 1, 'W');
      }
      bolt(ink, [back - 2, cy - 20], [back + wide * 2, cy - 20], wave);
    }
    if (this.has('tools')) {
      ink.limb([back - 1, cy + 4], [back - 5, cy - 14], 1, WOOD);
      ink.stamp(['.sss.', 'ss.tt', 's...u', '.t.u.', '.tu..'], Math.round(back) - 9, Math.round(cy) - 19);
      ink.limb([back + 3, cy + 4], [back + 2, cy - 10], 1.6, ['W', 'z', 'z']);
      ink.set(back + 2, cy - 11, 'd');
      ink.limb([back - 4, cy + 4], [back - 10, cy - 7], 0.8, STEEL);
      for (let y = 0; y < 17; y++)
        for (let x = 0; x < 13; x++)
          ink.set(
            back - 10 + x,
            cy + y,
            y === 0 || x === 0
              ? 'w'
              : y === 16 || x === 12
                ? 'y'
                : y === 7 || y === 8
                  ? 'I'
                  : x < 8
                    ? 'x'
                    : 'y',
          );
      ink.stamp(['GGH', 'GoH', 'HHI'], Math.round(back) - 6, Math.round(cy) + 6);
      ink.blob(back - 9, cy + 13, 2.6, 3, FIRE);
    }
    if (this.has('crane')) {
      const bob = Math.sin(wave);
      ink.form(cy, cy + 16, () => [back - 9, back + 4], IRON);
      cogwheel(ink, back - 4, cy + 8, 4, wave * 0.5, 8, 1.4);
      const lamp: Pt = [cx + 13, cy - 21 + bob];
      crane(
        ink,
        [
          [back - 4, cy],
          [back - 8, cy - 17],
          [cx - 1, cy - 26 + bob],
          [cx + 11, cy - 24 + bob],
        ],
        2,
      );
      ink.limb([lamp[0], lamp[1] - 3], lamp, 0.5, IRON);
      ink.form(lamp[1], lamp[1] + 6, () => [lamp[0] - 2.4, lamp[0] + 2.4], FIRE);
      ink.limb([lamp[0] - 2.6, lamp[1]], [lamp[0] + 2.6, lamp[1]], 0.8, BRASS);
      ink.limb([lamp[0] - 2.6, lamp[1] + 6], [lamp[0] + 2.6, lamp[1] + 6], 0.8, BRASS);
    }
    if (this.has('kegs')) {
      ink.limb([back + 2, cy + 8], [back - 8, cy - 18], 0.9, WOOD);
      ink.limb([back - 8, cy - 18], [back - 9.4, cy - 22], 2.2, ['W', 'z', 'd']);
      cask(ink, back - 5, cy - 9, 9, 12);
      cask(ink, back - 5, cy + 5, 9, 12);
    }
    if (this.has('stack')) {
      // The mortar leans back over his shoulder, its mouth to the sky.
      const mouth: Pt = [back - 7, cy - 17];
      ink.limb([back + 4, cy + 11], mouth, 6.6, BRASS);
      for (const f of [0.18, 0.58]) {
        const m: Pt = [lerp(back + 4, mouth[0], f), lerp(cy + 11, mouth[1], f)];
        ink.limb([m[0] - 6.4, m[1] + 2.5], [m[0] + 6.4, m[1] - 2.5], 1.1, IRON);
      }
      ink.blob(mouth[0] - 0.6, mouth[1] - 1.4, 8, 4, BRASS);
      ink.blob(mouth[0] - 0.8, mouth[1] - 1.8, 5.8, 2.4, ['q', 'O', 'K']);
      for (const [x, i] of [
        [-4, 0],
        [0, 1],
        [3, 2],
      ] as const)
        ink.limb(
          [mouth[0] + x, mouth[1] - 2],
          [mouth[0] + x - 1, mouth[1] - 6 - Math.sin(wave * 2 + i * 2) * 1.6 - (i === 1 ? 3 : 0)],
          1.1,
          FIRE,
        );
    }
    if (this.has('rocks'))
      // The mountain grows out of his back.
      for (const [x, y, w] of [
        [-13, -2, 4],
        [-10, -14, 4.4],
        [-2, -19, 4],
        [wide * 2 + 1, -10, 3.4],
      ] as const) {
        const root: Pt = [x > 0 ? back + x - 5 : back + 3, cy + 5];
        const tip: Pt = [back + x, cy + y];
        for (let t = 0; t <= 1; t += 0.03) {
          const half = w * (1 - t) + 0.4;
          const m: Pt = [lerp(root[0], tip[0], t), lerp(root[1], tip[1], t)];
          ink.limb([m[0] - half, m[1] + half * 0.4], [m[0], m[1]], 0.8, ['5', '5', '6']);
          ink.limb([m[0], m[1]], [m[0] + half, m[1] - half * 0.4], 0.8, ['7', '7', '8']);
        }
        ink.limb(root, [lerp(root[0], tip[0], 0.62), lerp(root[1], tip[1], 0.62)], 0.6, ['K', 'O', 'O']);
      }
    if (k.cape) {
      const hem = FLOOR - 1 - flow * 1.4;
      const sway = (t: number): number => Math.sin(t * 3 + wave) * t;
      ink.pleats(
        cy,
        hem,
        (t) => [back - 4 - t * 9 - flow * 3 * t + sway(t), cx + wide - 1 + t * 1 - flow * 3 * t + sway(t)],
        k.team === 'robe' ? 'UVXX' : 'TUVX',
        wave,
      );
      for (let x = -30; x < 16; x++) {
        const px = Math.round(cx + x);
        if (ink.get(px, Math.round(hem)) && 'TUVX'.includes(ink.get(px, Math.round(hem)))) {
          ink.set(px, Math.round(hem), 'H');
          ink.set(px, Math.round(hem) - 1, 'G');
        }
      }
    }
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const bulk = k.bulk ?? 0;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const king = k.body === 'king';
    const gunner = k.body === 'gunner' || k.body === 'bombardier';
    const stoop = k.body === 'miner' ? 4 : 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const hip: Pt = [24 + IN + dx, 59 + Math.min(6, p.sink ?? 0)];
    const chest: Pt = [
      hip[0] + (p.lean ?? 0) + stoop,
      hip[1] - 13 - (k.tall ?? 0) + (stoop ? 1 : 0) + Math.max(0, (p.sink ?? 0) - 6),
    ];
    const slim = k.body === 'tinker' || k.body === 'pilot' ? -1.4 : 0;
    const wide = 9.4 + slim + bulk * 0.8;
    const waist = 9.6 + slim + bulk * 0.8 + (k.body === 'bombardier' ? 2 : 0);
    const nearSh: Pt = [chest[0] - wide + 1.5, chest[1] + 3];
    const farSh: Pt = [chest[0] + wide - 1.5, chest[1] + 3];
    const cx = Math.round(chest[0]);
    const cy = Math.round(chest[1]);
    const coat = k.team === 'coat' || king;
    const plate = k.plates !== undefined;

    this.behind(under, p, chest, wide);

    const palm = (ink: Ink, h: Pt, far: boolean): void => {
      const [a, b, c] = plate
        ? far
          ? FAR_ARMOUR
          : ARMOUR
        : k.bare
          ? far
            ? FAR_SKIN
            : SKIN
          : far
            ? FAR_LEATHER
            : LEATHER;
      ink.stamp(
        [`.${a}${a}.`, `${a}${a}${b}${b}`, `${a}${b}${b}${c}`, `.${b}${c}.`],
        Math.round(h[0]) - 2,
        Math.round(h[1]) - 2,
      );
    };
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const reach = 8.4 + bulk * 0.3;
      const elbow = joint(from, to, reach, reach, 1);
      const sleeve = coat ? (far ? FAR_TEAM : TEAM) : far ? FAR_GARB : GARB;
      const thick = 3 + bulk * 0.25;
      ink.limb(from, elbow, thick + 0.4, sleeve);
      ink.limb(elbow, to, thick - 0.5, k.bare ? (far ? FAR_SKIN : SKIN) : sleeve);
      const wrist = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
      if (plate) ink.limb(wrist(0.25), wrist(0.8), thick + 0.1, far ? FAR_ARMOUR : ARMOUR);
      else if (coat)
        ink.limb(wrist(0.55), wrist(0.8), thick + 0.5, king ? BRASS : far ? FAR_LEATHER : LEATHER);
      else if (k.bare) ink.limb(wrist(0.45), wrist(0.75), thick, far ? FAR_BRASS : BRASS);
    };

    const hand = add(chest, p.main);
    const wield = (ink: Ink): void => {
      const w = weaponAt(k.weapon, p.angle, null);
      ink.stamp(w.part.rows, Math.round(hand[0]) - w.grip[0], Math.round(hand[1]) - w.grip[1]);
    };
    const inFront = p.main[0] >= 11;
    if (!inFront) {
      arm(under, farSh, hand, true);
      wield(under);
      palm(under, hand, true);
    }

    // Legs: two stumps in great boots.
    const feet: readonly (readonly [Pt, Pt, boolean])[] = [
      [add(hip, [5, 1]), add([30.5 + IN + dx, FLOOR - 1], p.far ?? [0, 0]), true],
      [add(hip, [-5, 1]), add([15.5 + IN + dx, FLOOR - 1], p.near ?? [0, 0]), false],
    ];
    for (const [from, foot, far] of feet) {
      const knee = joint(from, foot, 5.6, 5.6, -1);
      const t = far ? FAR_LEGS : LEGS;
      under.limb(from, knee, 4.4, t);
      under.limb(knee, [foot[0], foot[1] - 2], 3.8, t);
      const boot = plate ? (far ? FAR_ARMOUR : ARMOUR) : far ? FAR_LEATHER : LEATHER;
      under.limb([foot[0] - 1, foot[1] - 3.4], [foot[0], foot[1] - 2], 3.4, boot);
      under.limb([foot[0] - 1.5, foot[1] - 0.6], [foot[0] + 4.5, foot[1] - 0.6], 2.2, boot);
      // A toecap, and a strap over the instep.
      under.limb([foot[0] + 4.6, foot[1] - 1], [foot[0] + 5.4, foot[1] - 0.4], 1.5, far ? FAR_BRASS : BRASS);
      under.limb(
        [foot[0] - 3.4, foot[1] - 5.6],
        [foot[0] + 2.6, foot[1] - 5.6],
        0.8,
        far ? FAR_BRASS : BRASS,
      );
    }

    // The trunk, a barrel.
    const flank = (t: number): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const half = lerp(wide, waist, t) + Math.sin(t * 2.6) * (k.body === 'bombardier' ? 2.4 : 1.2);
      return [m - half, m + half - 1 + (k.body === 'bombardier' ? Math.sin(t * 2.6) * 2 : 0)];
    };
    under.form(chest[1], hip[1] + 3, flank, coat ? TEAM : plate ? ARMOUR : GARB);
    if (plate && !coat) {
      // Boiler plate: seams and rivets.
      for (const t of [0.42, 0.8]) {
        const y = lerp(chest[1], hip[1], t);
        const [l, r] = flank(t).map(Math.round) as [number, number];
        for (let x = l; x <= r; x++) {
          under.set(x, y, 'D');
          if ((x - l) % 3 === 1) under.set(x, y - 1, 'A');
        }
      }
    }
    if (king) {
      // A robe to the ground, brass at its hem, parted down the front.
      const edges = (t: number): Pt => {
        const m = hip[0] + t * 0.6 - flow * t * 2 + sway(t);
        const spread = Math.max(0, ((p.far?.[0] ?? 0) - (p.near?.[0] ?? 0)) / 2);
        return [m - waist - t * (4 + spread), m + waist - 1 + t * (4 + spread)];
      };
      under.pleats(hip[1], FLOOR - 1, edges, 'TUVX', wave);
      const [l, r] = edges(1).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) {
        under.set(x, FLOOR - 2, x < hip[0] ? 'Y' : 'G');
        under.set(x, FLOOR - 1, x < hip[0] ? 'G' : 'H');
      }
      for (const [, f] of feet) under.limb([f[0] + 2, FLOOR], [f[0] + 5, FLOOR], 1.4, BRASS);
    } else if (coat) {
      // Coat tails, open over the knees.
      for (const side of [-1, 1] as const)
        under.pleats(
          hip[1] + 1,
          hip[1] + 8,
          (t) => {
            const out = side * (waist + 0.5 + t * 3.4) + sway(t) - flow * t * 2.4;
            const inn = side * (2.5 + t * 2.4) + sway(t) * 0.6 - flow * t;
            return side < 0 ? [hip[0] + out, hip[0] + inn] : [hip[0] + inn, hip[0] + out - 1];
          },
          side < 0 ? 'TUVX' : 'UVVX',
          wave,
        );
      const y = Math.round(hip[1]) + 8;
      for (let x = -20; x < 20; x++)
        if ('TUVX'.includes(under.get(cx + x, y) || '-')) under.set(cx + x, y, 'H');
    }
    if (k.team === 'apron') {
      // A smith's apron: bib, skirt, a pocket, a brass hem.
      const edges = (t: number): Pt => {
        const m = lerp(chest[0] + 1, hip[0] + 1.5, Math.min(1, t * 1.8)) - flow * t * 1.5 + sway(t) * 0.7;
        return [m - 6.4 - t * 2.4, m + 5.6 + t * 2.4];
      };
      under.pleats(chest[1] + 2, hip[1] + 8, edges, 'TUVX', wave);
      const [l, r] = edges(1).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) under.set(x, Math.round(hip[1]) + 8, 'H');
    }
    if (k.team === 'overalls') {
      const [l, r] = [Math.round(chest[0]) - 6, Math.round(chest[0]) + 6];
      under.form(
        chest[1] + 4,
        hip[1] + 5,
        (t) => [l - t * 3 + (hip[0] - chest[0]) * t, r + t * 3 + (hip[0] - chest[0]) * t],
        TEAM,
      );
      for (const x of [l + 1, r - 1]) {
        under.limb([x, cy], [x, cy + 5], 1, TEAM);
        under.set(x, cy + 5, 'G');
      }
      for (const [from, foot, far] of feet)
        under.limb(
          from,
          [lerp(from[0], foot[0], 0.55), lerp(from[1], foot[1], 0.4)],
          4.6,
          far ? FAR_TEAM : TEAM,
        );
    }

    const belt = SIGNATURE_PARTS['sig_dwarf_belt']?.rows ?? [];
    const [bx, by] = [Math.round(hip[0]) - 11, Math.min(Math.round(hip[1]) - 3, FLOOR - 6)];
    const beneath = (x: number, y: number): string => {
      const mark = belt[y - by]?.[x - bx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    // Over the chest.
    if (coat)
      raise(1, (ink) => {
        // Broad lapels, and a row of buttons.
        for (const [a, b] of [
          [-7, -1],
          [7, 2],
        ] as const)
          ink.limb([cx + a, cy + 1], [cx + b, cy + 11], king ? 1.8 : 1.4, king ? BRASS : GARB);
      });
    if (this.has('cracks'))
      raise(1, (ink) => {
        for (const line of [
          [
            [-7, 3],
            [-4, 7],
            [-7, 11],
          ],
          [
            [7, 2],
            [5, 7],
            [8, 10],
          ],
          [
            [-6, 17],
            [-3, 21],
            [-5, 24],
          ],
          [
            [4, 17],
            [6, 20],
            [4, 24],
          ],
        ] as const)
          for (let i = 1; i < line.length; i++) {
            const [a, b] = [line[i - 1] as Pt, line[i] as Pt];
            ink.limb([cx + a[0], cy + a[1]], [cx + b[0], cy + b[1]], 0.6, ['K', 'O', 'O']);
          }
      });
    if (this.has('cartridges'))
      raise(1, (ink) => {
        const [a, b]: [Pt, Pt] = [
          [cx - wide + 2, cy + 3],
          [hip[0] + waist - 3, hip[1] - 4],
        ];
        ink.limb(a, b, 1.6, LEATHER);
        for (let i = 0; i < 8; i++) {
          const t = (i + 0.5) / 8;
          const [x, y] = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
          ink.limb([x + 0.6, y - 1.6], [x - 0.8, y + 1.8], 0.7, BRASS);
          ink.set(x + 0.8, y - 2.6, 's');
        }
      });
    if (this.has('gauge'))
      raise(1, (ink) => {
        ink.blob(cx + 6, cy + 8, 3, 3, BRASS);
        ink.blob(cx + 6, cy + 8, 1.8, 1.8, ['W', 'W', 'z']);
        ink.set(cx + 6, cy + 7, 'O');
      });

    // The far shoulder goes behind the beard, the near one beside it.
    const shoulder = (ink: Ink, s: Pt, far: boolean): void => {
      const size = k.plates ?? 0;
      if (!size) {
        ink.blob(
          s[0],
          s[1] - 0.3,
          4 + bulk * 0.2,
          3.6,
          coat ? (far ? FAR_TEAM : TEAM) : far ? FAR_GARB : GARB,
        );
        return;
      }
      const t = far ? FAR_ARMOUR : ARMOUR;
      const r = 3.8 + size * 0.7;
      const dir = far ? 1 : -1;
      const out = 0.6 + size * 0.7;
      if (size === 3) {
        // Two domes, one on the other, a rivet of fire between.
        ink.blob(s[0] + dir * (out + 1), s[1] + 3, r, r * 0.7, t);
        ink.limb(
          [s[0] + dir * (out + 1) - r, s[1] + 4.6],
          [s[0] + dir * (out + 1) + r, s[1] + 4.6],
          0.8,
          FIRE,
        );
      }
      ink.blob(s[0] + dir * out, s[1] - 0.6, r, r * 0.82, t);
      ink.limb(
        [s[0] + dir * out - r + 1, s[1] + 1.8],
        [s[0] + dir * out + r - 1, s[1] + 1.8],
        0.7,
        far ? FAR_BRASS : BRASS,
      );
      if (size > 1) ink.set(s[0] + dir * out - 1, s[1] - 2, 's');
    };
    const reachOut = (): void =>
      raise(1, (ink) => {
        arm(ink, farSh, hand, true);
        wield(ink);
        palm(ink, hand, true);
      });
    // A gun crosses the beard; a hammer is held out past it.
    const gripped = GRIP[k.weapon] !== undefined;
    if (inFront && !gripped) reachOut();
    raise(1, (ink) => shoulder(ink, farSh, true));

    // The head.
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 6 + hx + (stoop ? 2 : 0);
    const headY = cy - 9 + hy + (stoop ? 2 : 0);
    raise(2, (ink) => drawHead(ink, k, headX, headY, wave, this.burns));
    if (this.has('shot'))
      raise(1, (ink) => {
        // Cannon balls on a chain from the belt.
        for (const [i, x] of [-9, -2, 5].entries()) {
          ink.limb([hip[0] + x, by + 4], [hip[0] + x, by + 7], 0.5, STEEL);
          ink.blob(hip[0] + x + sway(0.4), by + 9.4 + (i % 2), 3, 3, IRON);
          ink.set(hip[0] + x - 1 + sway(0.4), by + 8, 's');
        }
      });

    if (this.has('dynamite'))
      raise(1, (ink) => {
        // Sticks tucked in his belt, their fuses twisted together.
        for (const [i, x] of [-7, -3.6, 5, 8.4].entries()) {
          ink.limb([hip[0] + x, by - 3], [hip[0] + x, by + 5], 1.5, ['O', 'q', 'q']);
          ink.limb([hip[0] + x - 1, by + 1.5], [hip[0] + x + 1, by + 1.5], 0.6, SMOKE);
          ink.set(hip[0] + x + (i % 2 ? -1 : 1), by - 5, 'W');
        }
      });

    // Arms and what they hold.
    const span = GRIP[k.weapon] ?? (TWO_ON_THE_SWING.has(k.weapon) && !p.off ? 6 : undefined);
    const turn = (p.angle * Math.PI) / 180;
    const offHand: Pt =
      span !== undefined
        ? [hand[0] - Math.sin(turn) * span, hand[1] + Math.cos(turn) * span + (gunner ? 1 : 0)]
        : add(chest, p.off ?? [-9, 13]);
    if (inFront && gripped) reachOut();
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      if (!k.shield) palm(ink, offHand, false);
    });
    raise(1, (ink) => shoulder(ink, nearSh, false));
    if (k.shield) {
      const size = k.shield;
      raise(2, (ink) => this.tower(ink, [offHand[0] - 1, offHand[1] + 1], size));
    }
    return [...this.add(under, `${id}u`), at('sig_dwarf_belt', bx, by), ...this.add(over, `${id}o`)];
  }

  /** The tower shield: planks, then boiler plate, then a furnace door. */
  private tower(ink: Ink, m: Pt, size: 1 | 2 | 3): void {
    const half = [0, 6.6, 7.4, 8.6][size] as number;
    const tall = [0, 12, 13.5, 15.5][size] as number;
    const cy = Math.min(m[1], FLOOR - tall);
    for (let y = -tall; y <= tall; y++)
      for (let x = -Math.ceil(half); x <= half; x++) {
        const corner = Math.abs(x) + Math.abs(y) > half + tall - (size === 1 ? 2 : 4);
        if (Math.abs(x) > half || corner) continue;
        const rim = Math.min(
          half - Math.abs(x),
          tall - Math.abs(y),
          (half + tall - (size === 1 ? 2 : 4) - Math.abs(x) - Math.abs(y)) * 0.8,
        );
        const lit = x + y * 0.4 < -half * 0.4;
        let ch: string;
        if (rim < (size === 3 ? 2 : 1.4))
          ch = size === 1 ? (lit ? '5' : '6') : lit ? 'G' : x > half * 0.5 ? 'I' : 'H';
        else if (size === 1 && Math.abs(Math.abs(y) - 8) < 1) ch = lit ? '5' : '7';
        else
          ch = 'TUVX'.charAt(
            Math.max(
              0,
              Math.min(
                3,
                Math.round(1.1 + (x / half) * 0.9 + (y / tall) * 0.6 + (size === 1 && x % 4 === 0 ? 0.8 : 0)),
              ),
            ),
          );
        ink.set(m[0] + x, cy + y, ch);
      }
    // Rivets at the corners.
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        ink.set(m[0] + sx * (half - 3), cy + sy * (tall - 3.4), size === 1 ? 's' : 'Y');
    const [a, b] = size === 3 ? ['W', 'K'] : ['W', 'z'];
    const anvil =
      size === 1
        ? ['aaaaaaaa.', '.aaaaaaab', '...aab...', '...aab...', '..aaabb..', '.aaaabbb.']
        : [
            'aaaaaaaaa..',
            'aaaaaaaaaab',
            '.aaaaaaaab.',
            '...aaab....',
            '...aaab....',
            '..aaaabb...',
            '.aaaaabbb..',
            '.aaaaabbb..',
          ];
    ink.stamp(anvil, Math.round(m[0]) - (size === 1 ? 4 : 5), Math.round(cy) - (size === 1 ? 3 : 4), {
      a: a,
      b: b,
    });
    if (size === 2)
      for (const x of [-3, 0, 3]) ink.limb([m[0] + x, cy + 7], [m[0] + x, cy + 9], 0.4, ['8', '8', '8']);
    if (size === 3) {
      // The furnace door: fire behind the bars, above and below.
      for (const y of [-10, 9])
        for (let x = -5; x <= 5; x++)
          for (let v = 0; v < 3; v++) ink.set(m[0] + x, cy + y + v, x % 2 ? '8' : v === 1 ? 'K' : 'O');
    }
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const ink = new Ink(W, H, FLOOR);
    const w = weaponAt(this.k.weapon, 96, null);
    ink.stamp(
      w.part.rows,
      Math.min(58, W - 3 - (w.part.rows[0]?.length ?? 0)),
      FLOOR + 1 - w.part.rows.length,
    );
    return this.add(ink, 'dropped');
  }
}

/** Where the flash of a shot goes, by the gun's length and how high it is held. */
const MUZZLE: Partial<Record<DwarfWeapon, Pt>> = {
  blunderbuss: [48, 2],
  doublegun: [50, 2],
  stormgun: [54, 1],
  handmortar: [47, 9],
  siegegun: [52, 7],
  dragongun: [57, 10],
};
/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<DwarfWeapon, number>> = { drill: 72, minerpick: 62, mattock: 64, spanner: 64 };

function rigOf(k: DwarfUnit, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-5, 0], far: [5, 0] } as const;
  return {
    holds: HOLDS[k.weapon],
    style: k.style,
    hover: false,
    armBusy: GRIP[k.weapon] !== undefined || k.shield !== undefined,
    shield: k.shield !== undefined,
    slashX: REACH[k.weapon] ?? 66,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = at('fallen', 5, FLOOR + 1 - d.fallenRows);
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 6, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 9, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), { ...down, y: down.y - 1 }]),
        frame([...d.dropped(), down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function dwarven(k: DwarfUnit): SpriteDef {
  const lazy = drawnOnce(1, { w: W, h: H }, { x: ANCHOR.x + IN, y: ANCHOR.y }, () => {
    const drawer = new Drawer(k);
    return { anims: jointAnims(rigOf(k, drawer)), parts: [...drawer.parts.values()] };
  });
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.shield ? 'shield_anvil' : null,
      back: k.cape ? 'cape' : null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour ?? c.garb,
        legs: c.legs ?? 'umber',
        garb: c.garb,
        trim: 'brass',
        headwear: c.headwear ?? null,
      },
    },
    keys: dwarfKeys(k.unit, c),
    get parts() {
      return lazy.parts;
    },
    get anims() {
      return lazy.anims;
    },
    size: lazy.size,
    anchor: lazy.anchor,
  };
}
