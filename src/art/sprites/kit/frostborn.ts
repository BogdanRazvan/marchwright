/**
 * The Frostborn's body builder (spec 0139): people of the ice, drawn from joints (`joints.ts`) like the
 * Barrow Host. Three bodies:
 *
 *   warrior  broad shoulders over a narrow waist, thick bare or mailed arms, fur boots; `bulk` widens him
 *   maiden   slim and tall, a flared mail skirt, greaves
 *   seer     a robe to the ground, wide sleeves
 *
 * Every one wears the shaggy fur mantle. With each star the frost takes more of them: rime, then blue skin,
 * and `ice` growing out of the shoulders. The side's colour is always one large cloth.
 */
import { at, frame, scale2x } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { FACTION_KIT, factionOf, SIGNATURE_PARTS } from './factions';
import {
  BEARDS,
  FROST_FACES,
  FROST_GEAR,
  HAIR,
  type Beard,
  type FrostFace,
  type FrostGear,
  type Hair,
  type Worn,
} from './frostHeads';
import { Ink, scatter, type Pt, type Tones } from './ink';
import {
  add,
  ANCHOR,
  FLOOR,
  H,
  joint,
  jointAnims,
  lerp,
  SLASH,
  W,
  weaponAt,
  type Beat,
  type Hold,
  type Pose,
  type Rig,
} from './joints';

export type FrostWeapon =
  | 'axe'
  | 'axe2h'
  | 'iceaxe'
  | 'spear'
  | 'harpoon'
  | 'trident'
  | 'icestaff'
  | 'kingstaff'
  | 'flakestaff'
  | 'crook'
  | 'runestaff'
  | 'gnarlstaff';

export interface FrostUnit {
  readonly unit: string;
  readonly body: 'warrior' | 'maiden' | 'seer';
  readonly weapon: FrostWeapon;
  /** `shield` is round and painted; `axe` is a second one. */
  readonly offhand?: 'shield' | 'axe' | 'book';
  readonly style: 'melee' | 'throw' | 'spell';
  readonly face: FrostFace;
  readonly hair?: Hair;
  readonly beard?: Beard;
  readonly gear?: FrostGear;
  /** What covers the chest. */
  readonly chest: 'bare' | 'mail' | 'leather' | 'robe';
  /** Which cloth is in the side's colour. A shield is painted in it too. */
  readonly team: 'kilt' | 'robe' | 'tunic';
  /** Behind the shoulders: a fur to the thigh or to the ground, or wings. */
  readonly back: 'pelt' | 'cloak' | 'wings' | 'greatwings';
  readonly bulk?: number;
  /** Bent forward, and how much longer or shorter the back is: a stance of its own. */
  readonly stoop?: number;
  readonly tall?: number;
  /** The weapon's angle at rest (0 up, 90 forward). */
  readonly restAngle?: number;
  /** Ice grown out of the shoulders, 0 to 3. */
  readonly ice?: number;
  readonly paint?: 'stripes' | 'runes';
  readonly trinkets?: readonly (
    | 'rope'
    | 'teeth'
    | 'slab'
    | 'raven'
    | 'stones'
    | 'ribs'
    | 'axes'
    | 'stole'
    | 'apron'
    | 'tooled'
    | 'fox'
    | 'collar'
    | 'floe'
  )[];
  /** Drawn at twice the size (a boss). */
  readonly scale?: 2;
  readonly colours: {
    readonly fur: string;
    readonly armour: string;
    readonly trim: string;
    readonly hair?: string;
    readonly skin?: string;
    readonly headwear?: string;
    readonly legs?: string;
    readonly blade?: string;
    /** Eyes lit by the frost. */
    readonly litEyes?: true;
  };
}

/** Each letter a step deeper into its own ramp: what a shadow does. */
const RAMPS = [
  'klm',
  'hij',
  'PQRS',
  'ABCD',
  'GHI',
  'efg',
  '123',
  'TUVX',
  'LMN',
  'wxy',
  'stuv',
  'abc',
  '567',
  'Wz',
  'YZ',
];
const DEEPER = new Map(
  RAMPS.flatMap((r) => [...r].slice(1).map((ch, i): [string, string] => [r.charAt(i), ch])),
);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const FUR: Tones = ['P', 'Q', 'R'];
const FAR_FUR: Tones = ['Q', 'R', 'S'];
const ARMOUR: Tones = ['A', 'B', 'C'];
const FAR_ARMOUR: Tones = ['B', 'C', 'D'];
const TEAM: Tones = ['T', 'U', 'V'];
const LEGS: Tones = ['1', '2', '3'];
const FAR_LEGS: Tones = ['2', '3', '3'];
const LEATHER: Tones = ['L', 'M', 'N'];
const ICE: Tones = ['a', 'b', 'c'];
const TRIM: Tones = ['G', 'H', 'I'];

function keysOf(k: FrostUnit): Record<string, SpriteKey> {
  const c = k.colours;
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    W: { ramp: 'white', tone: 0 },
    z: { ramp: 'snow', tone: 2 },
    E: { ramp: 'white', tone: 0 },
    // Brows: his hair's, or dark on blue skin, so the lit eyes stand out.
    r: c.skin === 'skinFrost' ? { ramp: 'night', tone: 1 } : { ramp: c.hair ?? 'hairBlond', tone: 2 },
    F: c.litEyes ? { ramp: 'frost', tone: 1 } : { ramp: 'outline', tone: 0 },
    ...group(c.skin ?? 'skinLight', 'klm'),
    ...group(c.hair ?? 'hairBlond', 'hij'),
    ...group(c.fur, 'PQRS'),
    ...group(c.armour, 'ABCD'),
    ...group(c.trim, 'GHI'),
    ...group(c.headwear ?? 'darkSteel', 'efg'),
    ...group(c.legs ?? 'leather', '123'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group(c.blade ?? 'steel', 'stuv'),
    ...group('frost', 'abc'),
    ...group('stone', '567'),
    Y: { ramp: 'gold', tone: 0 },
    Z: { ramp: 'gold', tone: 2 },
  };
}

const CASTER: Record<Beat, Hold> = {
  rest: { main: [12, 12], off: [-5, 13], angle: 0 },
  // The free hand opens to the side: raised, its sleeve would cross his face.
  up: { main: [12, 1], off: [-15, 6], angle: 8 },
  fwd: { main: [14, 5], off: [9, 6], angle: 48 },
  strike: { main: [15, 5], off: [10, 4], angle: 62 },
};
const THROWER: Record<Beat, Hold> = {
  rest: { main: [12, 13], off: [-5, 13], angle: 4 },
  up: { main: [-3, -6], off: [12, 0], angle: 80 },
  fwd: { main: [11, -6], off: [3, 8], angle: 88 },
  strike: { main: [15, 2], off: [-6, 9], angle: 96 },
};
const TWO_HANDED: Record<Beat, Hold> = {
  rest: { main: [11, 9], angle: 14 },
  up: { main: [4, -5], angle: -58 },
  fwd: { main: [13, 1], angle: 48 },
  strike: { main: [13, 8], angle: 96 },
};
const HOLDS: Record<FrostWeapon, Record<Beat, Hold>> = {
  axe: {
    rest: { main: [12, 10], off: [-7, 11], angle: 30, offAngle: -24 },
    up: { main: [8, -10], off: [-6, -7], angle: -35, offAngle: -62 },
    fwd: { main: [15, -1], off: [4, -7], angle: 62, offAngle: -10 },
    strike: { main: [14, 10], off: [15, 2], angle: 118, offAngle: 88 },
  },
  axe2h: TWO_HANDED,
  iceaxe: TWO_HANDED,
  spear: {
    rest: { main: [12, 16], off: [-4, 11], angle: 0 },
    up: { main: [3, 3], off: [-4, 8], angle: 88 },
    fwd: { main: [12, 3], off: [-5, 8], angle: 90 },
    strike: { main: [15, 4], off: [-6, 8], angle: 90 },
  },
  harpoon: THROWER,
  trident: THROWER,
  icestaff: CASTER,
  // Held wide of his crown.
  kingstaff: { ...CASTER, rest: { main: [19, 14], off: [-6, 13], angle: 0 } },
  // The book stays open at his side on every beat, and the great flake stays inside the frame.
  flakestaff: {
    rest: { main: [15, 13], off: [-12, 13], angle: 0 },
    up: { main: [14, 7], off: [-14, 9], angle: 8 },
    fwd: { main: [14, 6], off: [-13, 11], angle: 48 },
    strike: { main: [15, 6], off: [-12, 12], angle: 62 },
  },
  crook: CASTER,
  runestaff: CASTER,
  gnarlstaff: CASTER,
};
/** Held in both hands: the other hand closes on the haft this far below the first. */
const TWO_HANDS: Partial<Record<FrostWeapon, number>> = { axe2h: 9, iceaxe: 9 };

/** How much longer a warrior's legs are than a robe's height shows. */
const RISE = 3;

const FLAKE = ['...a...', '.a.a.a.', '..aba..', 'aabWbaa', '..aba..', '.a.a.a.', '...a...'];
const FLIGHT = ['..............s....', 'zWz.wwwwwwwwwwsstts', '..............u....'];
/** Down in the snow, the furs over him. */
const FALLEN = [
  '............PPPQQ...........',
  '..........PPPQPPQQQQ........',
  '........PPPQQPPQQPPQQ.......',
  '.......PPQQPPQQPPQQPQQ......',
  '.......PPQPPQQPPQQPQQhhh....',
  '.111.TTPQQPPQRPPQQRPQhhhhh..',
  '11122TTUUQRPPQRQPPQRQhkkkkh.',
  '.33322UUVVRRQRRSRRRSRiklllhi',
  '..aWWWWWWaWWWWWWWWaWWWWWWWa.',
];
const RAVEN = [
  '...uvv....',
  '..uWvvv...',
  'YYvvvvvu..',
  '..uvvvuvv.',
  '..uvvuvvv.',
  '...uvvuvvv',
  '....vvvvvv',
  '....Y..vvv',
];
/** A white fox asleep round his neck: its head on the shoulder. */
const FOX = [
  'P.....P...',
  'PP...PP...',
  'PkPPPkP...',
  'PPPPPPPQ..',
  'PoPPPoPPQ.',
  '.PPPPPPPQ.',
  '..PPWPPQ..',
  '...WoWQ...',
];
const SLAB = [
  '...5556...',
  '..555566..',
  '.55a55a67.',
  '.55aa5a67.',
  '555a5aa667',
  '555a55a667',
  '5555555667',
  '55a55a5667',
  '555aa55667',
  '555aa55667',
  '55a55a5667',
  '5555556667',
  '.55a5a567.',
  '.555a5567.',
  '.55aaa667.',
  '.55566677.',
];
const STONES = [
  ['.55.', '5a56', '5aa6', '5a67', '.67.'],
  ['.56.', '5aa6', '55a6', '5aa7', '.67.'],
  ['.55.', 'a5a6', '5a56', 'a5a7', '.67.'],
];
const BOOK = ['LLLL.LLLL', 'LWaWMWaWL', 'LaWaMaWaL', 'LWaWMWaWL', 'LWaWMaaWL', 'MMMMMMMMM'];

/** One unit's drawing hand: every pose becomes the layer under the fur mantle, the mantle, and the layer over it. */
class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();

  constructor(private readonly k: FrostUnit) {
    for (const p of [
      { id: 'bolt', rows: FLAKE },
      { id: 'slash', rows: SLASH },
      { id: 'flight', rows: FLIGHT },
      { id: 'fallen', rows: FALLEN },
    ])
      this.parts.set(p.id, p);
    const fur = SIGNATURE_PARTS['sig_north_fur'] as SpritePart;
    this.parts.set(fur.id, fur);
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
    return [...body, ...fx];
  }

  /** Shaggy fur: rows of tufts, each lit at its root and dark at its tip, the hem in points. */
  private fur(ink: Ink, top: number, bottom: number, edges: (t: number) => Pt, tones: Tones, seed = 0): void {
    const height = Math.max(1, bottom - top);
    for (let y = Math.round(top); y <= bottom; y++) {
      const [l, r] = edges((y - top) / height);
      const ragged = Math.round(scatter((y >> 1) + seed) * 1.6);
      for (let x = Math.round(l) - ragged; x <= r + (ragged >> 1); x++) {
        const lock = Math.floor((x - Math.round(l)) / 3);
        if (y > bottom - scatter(lock * 5 + seed) * 5) continue;
        const row = (y + (lock & 1) * 2 + Math.floor(scatter(lock + seed) * 3)) % 5;
        const col = (((x - Math.round(l)) % 3) + 3) % 3;
        const ch =
          row === 4 || (row === 3 && col !== 1) ? tones[2] : row === 0 || col === 0 ? tones[0] : tones[1];
        ink.set(x, y, x >= r - 1 ? tones[2] : ch);
      }
    }
  }

  /** A smooth solid form between two edges, lit from the left. */
  private form(ink: Ink, top: number, bottom: number, edges: (t: number) => Pt, tones: Tones): void {
    const height = Math.max(1, bottom - top);
    for (let y = Math.round(top); y <= bottom; y++) {
      const [l, r] = edges((y - top) / height).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) {
        const u = (x - l) / Math.max(1, r - l);
        ink.set(x, y, u < 0.28 ? tones[0] : u > 0.72 ? tones[2] : tones[1]);
      }
    }
  }

  /** A long robe in pleats that open toward the hem. */
  private robe(
    ink: Ink,
    top: number,
    bottom: number,
    edges: (t: number) => Pt,
    tones: string,
    wave: number,
  ): void {
    for (let y = Math.round(top); y <= bottom; y++) {
      const t = (y - top) / Math.max(1, bottom - top);
      const [l, r] = edges(t).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) {
        const u = (x - l) / Math.max(1, r - l);
        // Lit from the left, darker round the far side, a crease between pleats.
        const pleat = Math.sin(u * 15 + Math.sin(t * 2 + wave) * 0.5 + 0.6) * Math.min(1, 0.25 + t);
        const shade = u * 2.5 - 0.35 - pleat * 0.85;
        ink.set(x, y, tones.charAt(Math.max(0, Math.min(3, Math.round(shade)))));
      }
    }
  }

  /** A crystal of ice from its foot, `angle` as the weapons (0 up). */
  private shard(ink: Ink, foot: Pt, angle: number, len: number, half: number): void {
    const a = (angle * Math.PI) / 180;
    for (let t = 0; t <= len; t += 0.5) {
      const w = half * (1 - t / len);
      for (let s = -w; s <= w; s += 0.5)
        ink.set(
          foot[0] + Math.sin(a) * t + Math.cos(a) * s,
          foot[1] - Math.cos(a) * t + Math.sin(a) * s,
          s < -w * 0.2 ? 'a' : s < w * 0.5 ? 'b' : 'c',
        );
    }
  }

  /** A wing: long feathers fanned from the shoulder, shorter ones over their roots. */
  private wing(ink: Ink, root: Pt, dir: 1 | -1, size: number, open: number): void {
    const wrist: Pt = [root[0] + dir * size * 0.42, root[1] - size * (0.3 + open * 0.25)];
    const plume = (from: Pt, angle: number, len: number, r: number, t: Tones): void => {
      const a = (angle * Math.PI) / 180;
      const tip: Pt = [from[0] + dir * Math.sin(a) * len, from[1] - Math.cos(a) * len];
      ink.limb(from, tip, r, t);
      ink.set(tip[0], tip[1], 'c');
    };
    const n = 7;
    for (let i = n; i >= 0; i--) {
      const f = i / n;
      const from: Pt = [lerp(wrist[0], root[0], f), lerp(wrist[1], root[1], f)];
      plume(from, lerp(18 - open * 9, 160, f), size * lerp(0.78, 0.5, f), 2.3, ['P', 'Q', 'R']);
    }
    for (let i = 5; i >= 0; i--) {
      const f = i / 5;
      const from: Pt = [lerp(wrist[0], root[0], f), lerp(wrist[1], root[1], f)];
      plume(from, lerp(28 - open * 10, 160, f), size * 0.4, 1.8, ['W', 'W', 'Q']);
    }
    ink.limb(root, wrist, 1.7, ['W', 'P', 'Q']);
  }

  /** A round shield: painted quarters, an iron rim and boss; the frost whitens it, gold rays crown it. */
  private shield(ink: Ink, c: Pt): void {
    const ice = (this.k.ice ?? 0) > 0;
    const gold = this.k.back === 'greatwings';
    const [cx, cy] = [Math.round(c[0]), Math.round(c[1])];
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        const d = Math.hypot(x, y);
        if (d > 7.4) continue;
        const lit = x + y < 0;
        let ch: string;
        if (d > 6) ch = gold ? (lit ? 'Y' : 'Z') : ice ? (lit ? 'a' : 'b') : lit ? 'w' : 'y';
        else if (d < 1.3) ch = 's';
        else if (d < 2.6) ch = gold ? (lit ? 'Y' : 'Z') : lit ? 't' : 'u';
        else if (gold) ch = x === 0 || y === 0 || Math.abs(x) === Math.abs(y) ? 'Y' : lit ? 'T' : 'U';
        else ch = x * y > 0 || x === 0 ? (lit ? 'W' : 'z') : lit ? 'T' : 'U';
        ink.set(cx + x, cy + y, ch);
      }
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const k = this.k;
    const seer = k.body === 'seer';
    const maiden = k.body === 'maiden';
    const bulk = k.bulk ?? 0;
    const has = (t: NonNullable<FrostUnit['trinkets']>[number]): boolean => k.trinkets?.includes(t) ?? false;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const stoop = k.stoop ?? 0;
    const rise = k.body === 'warrior' ? RISE : 0;
    const hip: Pt = [25 + dx, 53 - rise + (p.sink ?? 0)];
    const back = 14 + (k.tall ?? 0) - Math.round(stoop / 3);
    const chest: Pt = [hip[0] + (p.lean ?? 0) + stoop, hip[1] - back];
    const wide = (maiden ? 5.5 : seer ? 6.5 : 8) + bulk;
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 2];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 2];
    const ice = k.ice ?? 0;

    // Behind everything: wings, the fur, and what is carried on the back.
    if (k.back === 'wings' || k.back === 'greatwings') {
      const size = k.back === 'greatwings' ? 21 : 18;
      const open = Math.max(
        0,
        Math.min(1.4, 0.35 + Math.sin(wave) * 0.25 + flow * 0.2 + (p.angle < 0 ? 0.5 : 0)),
      );
      this.wing(under, [chest[0] + 2, chest[1] + 3], 1, size * 0.8, open);
      this.wing(under, [chest[0] - 3, chest[1] + 3], -1, Math.min(size, 21), open);
    } else {
      const long = k.back === 'cloak';
      const hem = (long ? 69 : 61) - flow * 1.5;
      this.fur(
        under,
        chest[1] - 1,
        Math.max(chest[1] + 9, hem),
        (t) => [
          chest[0] - wide - 2 - t * (long ? 5 : 3) - flow * t * 2.4 + sway(t),
          chest[0] + wide - t * 2 - flow * t * 2.4 + sway(t),
        ],
        FAR_FUR,
        k.unit.length,
      );
    }
    if (has('ribs'))
      // A whale's ribs stand up from his back.
      for (let i = 0; i < 4; i++) {
        const foot: Pt = [chest[0] - wide + i * 1.5, chest[1] + 9 - i * 3];
        const mid: Pt = [foot[0] - 7 + i, foot[1] - 6 - i];
        const tip: Pt = [mid[0] + 1 + i * 0.6, mid[1] - 6 - i];
        under.limb(foot, mid, 1.2, ['W', 'P', 'Q']);
        under.limb(mid, tip, 0.9, ['W', 'W', 'z']);
      }
    if (has('slab')) under.stamp(SLAB, Math.round(chest[0]) - 18, Math.round(chest[1]) - 5);
    if (has('axes'))
      // Throwing axes strapped across his back.
      for (const [x, y, a] of [
        [-11, 6, -42],
        [-9, 3, -18],
      ] as const) {
        const w = weaponAt('axe', a, null);
        under.stamp(w.part.rows, Math.round(chest[0]) + x - w.grip[0], Math.round(chest[1]) + y - w.grip[1]);
      }
    if (has('floe'))
      for (const [x, a, len] of [
        [wide - 2, 34, 13],
        [wide - 5, 12, 11],
      ] as const)
        this.shard(under, [chest[0] + x, chest[1] + 4], a, len, 2.6);
    if (ice >= 3)
      for (const [x, a, len] of [
        [-wide, -38, 15],
        [-wide + 3, -16, 13],
      ] as const)
        this.shard(under, [chest[0] + x, chest[1] + 4], a, len, 2.8);

    // Arms: sleeves for a seer, mail or bare muscle for a warrior, a bracer on each.
    const thick = maiden ? 1.7 : seer ? 1.8 : 2.4 + bulk * 0.25;
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const elbow = joint(from, to, 8.7, 8.7, 1);
      const skin = far ? FAR_SKIN : SKIN;
      const cover = far ? FAR_ARMOUR : ARMOUR;
      const cloth = k.team === 'robe' ? (far ? (['U', 'V', 'V'] as const) : TEAM) : cover;
      const wrist: Pt = [lerp(elbow[0], to[0], 0.85), lerp(elbow[1], to[1], 0.85)];
      if (seer) {
        ink.limb(from, elbow, 2.6, cloth);
        ink.limb(elbow, wrist, 2.5, cloth);
        // The sleeve hangs open at the wrist.
        for (let i = 0; i < 5; i++)
          ink.limb(
            [wrist[0] - 2 + i * 0.4, wrist[1]],
            [wrist[0] - 3 + i * 0.7, wrist[1] + 5 - i * 0.6],
            0.7,
            cloth,
          );
        ink.limb([wrist[0] - 1, wrist[1] - 2], [wrist[0] + 1, wrist[1] + 2], 0.8, TRIM);
      } else {
        ink.limb(from, elbow, thick + 0.4, k.chest === 'bare' ? skin : cover);
        ink.limb(elbow, to, thick, skin);
        ink.limb(
          [lerp(elbow[0], to[0], 0.35), lerp(elbow[1], to[1], 0.35)],
          wrist,
          thick + 0.4,
          k.chest === 'mail' ? (far ? (['H', 'I', 'I'] as const) : TRIM) : LEATHER,
        );
      }
      if (k.paint && !seer && !far)
        for (const f of [0.35, 0.6])
          ink.limb(
            [lerp(from[0], elbow[0], f) - 2, lerp(from[1], elbow[1], f)],
            [lerp(from[0], elbow[0], f) + 2, lerp(from[1], elbow[1], f) + 1],
            0.5,
            ICE,
          );
    };
    const fist = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      ink.stamp(
        [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
        Math.round(h[0]) - 1,
        Math.round(h[1]) - 1,
      );
    };
    const hand = add(chest, p.main);
    const wield = (ink: Ink): void => {
      if (p.thrown) return;
      const w = weaponAt(k.weapon, p.angle, null);
      ink.stamp(w.part.rows, Math.round(hand[0]) - w.grip[0], Math.round(hand[1]) - w.grip[1]);
    };
    const inFront = p.main[0] >= 12;
    if (!inFront) {
      arm(under, farSh, hand, true);
      wield(under);
      fist(under, hand, true);
    }

    // Legs: trousers, fur boots bound with thongs.
    const nearFoot = add([19 + dx, FLOOR - 1], p.near ?? [0, 0]);
    const farFoot = add([28 + dx, FLOOR - 1], p.far ?? [0, 0]);
    const thigh = maiden ? 2.2 : 3 + bulk * 0.2;
    for (const [from, foot, far] of [
      [add(hip, [3.5, 1]), farFoot, true],
      [add(hip, [-3.5, 1]), nearFoot, false],
    ] as const) {
      const knee = joint(from, foot, 8.8 + rise / 2, 8.8 + rise / 2, -1);
      const top: Pt = [lerp(knee[0], foot[0], 0.2), lerp(knee[1], foot[1], 0.2)];
      under.limb(from, knee, thigh, far ? FAR_LEGS : LEGS);
      if (maiden) {
        under.limb(knee, foot, 2, far ? FAR_ARMOUR : ARMOUR);
        under.blob(knee[0], knee[1], 2.2, 1.8, TRIM);
        under.limb([foot[0], foot[1]], [foot[0] + 3, foot[1] + 0.5], 1.4, far ? FAR_ARMOUR : ARMOUR);
      } else {
        const boot = far ? FAR_FUR : FUR;
        under.limb(knee, foot, thigh - 0.5, far ? FAR_LEGS : LEGS);
        under.limb(top, [foot[0], foot[1] - 2], 2.6, boot);
        under.limb([top[0] - 2.5, top[1]], [top[0] + 2.5, top[1]], 1.3, [boot[0], boot[0], boot[1]]);
        under.limb([foot[0] - 3, foot[1] - 2], [foot[0] + 3, foot[1] - 3], 0.5, LEATHER);
        under.limb([foot[0] - 1, foot[1]], [foot[0] + 4, foot[1]], 1.4, far ? ['M', 'N', 'N'] : LEATHER);
      }
    }

    // The trunk.
    const waist = maiden ? 4.2 : seer ? 6 : 5.8 + bulk * 0.9;
    const trunk = k.chest === 'bare' ? SKIN : k.team === 'tunic' || k.team === 'robe' ? TEAM : ARMOUR;
    const mid = (y: number): number => lerp(chest[0], hip[0], (y - chest[1]) / back);
    this.form(
      under,
      chest[1],
      hip[1] + 1,
      (t) => {
        const half = lerp(wide - 0.5, waist, Math.min(1, t * 1.25));
        const m = lerp(chest[0], hip[0], t);
        return [m - half, m + half - 1];
      },
      trunk,
    );
    const cx = Math.round(chest[0]);
    const cy = Math.round(chest[1]);
    if (k.chest === 'mail' && k.team !== 'tunic')
      // Rings, row on row.
      for (let y = cy + 2; y <= hip[1]; y++)
        for (let x = -waist; x < waist - 1; x += 2) under.set(mid(y) + x + (y % 2), y, y % 2 ? 'C' : 'A');
    if (k.chest === 'bare') {
      under.stamp(
        ['mm..m..mm', '..mmm.mm.', '....m....', '..l.m.l..', '.mm.m.mm.', '....m....', '.mm.m.mm.'],
        cx - 4,
        cy + 6,
      );
    }
    if (k.chest === 'leather')
      for (let y = cy + 6; y < hip[1]; y += 3) under.stamp(['N.N', '.G.'], Math.round(mid(y)) - 1, y);
    if (k.paint === 'runes') under.stamp(['a.a.a', 'aa.a.', 'a.a.a', '.aaa.'], cx - 2, cy + 8);
    if (k.paint === 'stripes')
      for (const y of [7, 10]) under.limb([cx - 6, cy + y], [cx - 1, cy + y + 2], 0.6, ICE);

    if (seer) {
      // The robe falls to the ground in folds, its hem frosted or trimmed.
      // It is as wide as his stride.
      const left = Math.min(nearFoot[0], farFoot[0]) - (19 + dx);
      const right = Math.max(nearFoot[0], farFoot[0]) - (28 + dx);
      this.robe(
        under,
        hip[1] - 2,
        FLOOR - 1,
        (t) => {
          const m = lerp(hip[0], hip[0] + 0.5, t) - flow * t * 2 + sway(t);
          return [m - 6 - t * (4.5 - left), m + 5.5 + t * (4.5 + right)];
        },
        k.team === 'robe' ? 'TUVX' : 'ABCD',
        wave,
      );
      const s = Math.round(sway(1) - flow * 2);
      const rime = ice > 0 ? ICE : TRIM;
      for (let x = Math.round(left) - 10; x <= right + 10; x++) {
        const deep = ice > 0 ? 2 + Math.round(scatter(x + 60) * 4) : 2;
        for (let y = 0; y < deep; y++)
          under.set(hip[0] + x + s, FLOOR - 1 - y, y === deep - 1 ? rime[0] : rime[1]);
      }
      if (k.team === 'kilt') this.panel(under, hip, 4, FLOOR - 3, sway, flow);
    } else if (maiden) {
      // A skirt of mail, a tabard over it.
      this.form(
        under,
        hip[1] - 1,
        hip[1] + 8,
        (t) => [hip[0] - 5 - t * 4 - flow * t + sway(t), hip[0] + 4 + t * 4 - flow * t + sway(t)],
        ARMOUR,
      );
      for (let y = Math.round(hip[1]) + 1; y < hip[1] + 8; y++)
        for (let x = -5; x < 6; x += 2) under.set(hip[0] + x + (y % 2), y, y % 2 ? 'C' : 'A');
      this.panel(under, hip, 3.4, hip[1] + 11, sway, flow);
    } else if (k.team === 'kilt') {
      this.panel(under, hip, waist - 0.5, hip[1] + 7, sway, flow);
    } else {
      // The tunic's skirt.
      this.form(
        under,
        hip[1],
        hip[1] + 5,
        (t) => [hip[0] - waist - t * 2 - flow * t + sway(t), hip[0] + waist - 1 + t * 2 - flow * t + sway(t)],
        TEAM,
      );
    }
    // A wide belt and its buckle.
    const by = Math.round(hip[1]) - 1;
    under.limb([hip[0] - waist, by], [hip[0] + waist - 1, by], 1.4, LEATHER);
    under.stamp(['GGG', 'GoH', 'HHI'], Math.round(hip[0]) - 1, by - 1);

    if (has('floe')) {
      // He rises out of a glacier: crystals round the hem, the tallest at the sides.
      for (const [x, a, len, half] of [
        [-8, -34, 19, 3.4],
        [11, 32, 17, 3.2],
        [-11, -58, 13, 2.8],
        [14, 56, 11, 2.6],
        [-4, -14, 13, 3],
        [7, 14, 12, 2.8],
        [2, 2, 8, 2.8],
      ] as const)
        this.shard(under, [hip[0] + x * 0.8 - flow * 1.5, FLOOR + 1], a, len, half);
    }
    if (has('apron'))
      this.form(
        under,
        chest[1] + 5,
        hip[1] + 11,
        (t) => [mid(chest[1] + 5) - 4 - t, hip[0] + 4 + t],
        LEATHER,
      );
    if (has('stole'))
      for (const x of [-4, 3]) {
        under.limb([chest[0] + x, chest[1] + 3], [hip[0] + x * 1.2, hip[1] + 13], 1.3, TRIM);
        for (let y = 6; y < 26; y += 5) under.set(lerp(chest[0], hip[0], y / 27) + x, chest[1] + y, 'a');
      }
    if (has('rope')) {
      // The harpoon's line, coiled at his hip.
      for (const [r, ch] of [
        [4.4, 'w'],
        [3.4, 'z'],
        [2.4, 'w'],
      ] as const)
        for (let a = 0; a < 48; a++) {
          const u = (a / 48) * Math.PI * 2;
          under.set(
            hip[0] - 7 + Math.cos(u) * r,
            hip[1] + 5 + Math.sin(u) * r * 1.2,
            u > 0.4 && u < 2.4 ? 'x' : ch,
          );
        }
    }

    // What lies over the body throws a shadow down and to the right of it, `deep` pixels long.
    const mantle = SIGNATURE_PARTS['sig_north_fur']?.rows ?? [];
    const beneath = (x: number, y: number): string => {
      const fur = mantle[y - cy + 2]?.[x - cx + 10];
      return over.get(x, y) || (fur && fur !== '.' ? fur : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => {
      const top = new Ink(W, H, FLOOR);
      draw(top);
      const dark = new Map<string, [number, number, string]>();
      const cast: Pt[] = [
        [1, 0],
        [0, 1],
        [1, 1],
      ];
      if (deep > 1) cast.push([0, 2]);
      top.each((x, y) => {
        for (const [sx, sy] of cast) {
          const to = top.get(x + sx, y + sy) ? undefined : DEEPER.get(beneath(x + sx, y + sy));
          if (to) dark.set(`${x + sx},${y + sy}`, [x + sx, y + sy, to]);
        }
      });
      for (const [x, y, ch] of dark.values()) over.set(x, y, ch);
      top.each((x, y, ch) => over.set(x, y, ch));
    };

    // Over the mantle.
    if (has('collar'))
      // A fan of ice stands behind his head.
      for (const [a, len] of [
        [-80, 17],
        [80, 15],
        [-58, 20],
        [58, 19],
        [-36, 22],
        [36, 22],
        [-13, 23],
        [13, 23],
      ] as const)
        this.shard(over, [cx, cy + 2], a, len, 3.4);
    if (has('teeth'))
      for (let i = 0; i < 6; i++) {
        const x = cx - 5 + i * 2;
        const y = cy + 6 + Math.round(Math.sin(((i + 0.5) / 6) * Math.PI) * 2);
        over.set(x, y, 'W');
        over.set(x, y + 1, 'W');
        over.set(x + 1, y - 1, 'N');
      }
    if (has('tooled')) over.stamp(['.GGG.', 'GaWaG', 'GWaWH', 'GaWaH', '.HHH.'], cx - 2, cy + 4);

    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 6 + hx + Math.round(stoop / 2);
    const headY = cy - 11 + hy + Math.round(stoop / 3);
    const put = (ink: Ink, w: Worn): void => ink.stamp(w.rows, headX + w.at[0], headY + w.at[1]);
    raise(2, (ink) => {
      ink.stamp(FROST_FACES[k.face], headX, headY);
      if (k.paint === 'stripes') ink.stamp(['.bbbbbbbbbb..'], headX, headY + 6);
      if (k.paint === 'runes') ink.stamp(['a.a.a', '.a.aa', 'a.a.a'], headX + 3, headY + 1);
      if (k.hair) put(ink, HAIR[k.hair]);
      if (k.beard) put(ink, BEARDS[k.beard]);
      if (k.gear) put(ink, FROST_GEAR[k.gear]);
    });

    const span = TWO_HANDS[k.weapon];
    const turn = (p.angle * Math.PI) / 180;
    const offHand: Pt =
      span !== undefined
        ? [hand[0] - Math.sin(turn) * span, hand[1] + Math.cos(turn) * span]
        : add(chest, p.off ?? [-5, 13]);
    if (inFront) {
      raise(1, (ink) => {
        arm(ink, farSh, hand, true);
        wield(ink);
        fist(ink, hand, true);
      });
    }
    if (k.offhand === 'axe') {
      const w = weaponAt('axe', p.offAngle ?? 0, null);
      raise(1, (ink) =>
        ink.stamp(w.part.rows, Math.round(offHand[0]) - w.grip[0], Math.round(offHand[1]) - w.grip[1]),
      );
    }
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      fist(ink, offHand, false);
    });
    // The mantle covers the shoulder the arm hangs from.
    raise(1, (ink) => {
      for (const [x, y, r] of [
        [0, -1, 3.2 + bulk * 0.4],
        [-1.5, 1, 2.4],
      ] as const)
        ink.blob(nearSh[0] + x, nearSh[1] + y, r + 0.8, r, FUR);
      ink.stamp(['Q.R.Q', '.S...'], Math.round(nearSh[0]) - 3, Math.round(nearSh[1]) + 3);
    });
    if (has('fox'))
      raise(1, (ink) => {
        // Its tail hangs down his front.
        ink.limb([cx + 3, cy + 2], [cx + 5, cy + 9], 2.2, FUR);
        ink.limb([cx + 5, cy + 9], [cx + 4 + Math.sin(wave) * 0.8, cy + 14], 1.6, FAR_FUR);
        // Edged in shadow, or white on white would swallow it.
        const [fx0, fy0] = [Math.round(nearSh[0]) - 6, Math.round(nearSh[1]) - 5];
        const edge = Object.fromEntries([...'PQRSWko'].map((ch) => [ch, 'S']));
        for (const [ex, ey] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ] as const)
          ink.stamp(FOX, fx0 + ex, fy0 + ey, edge);
        ink.stamp(FOX, fx0, fy0);
      });
    if (ice >= 1) this.shard(over, [nearSh[0] - 1, nearSh[1] + 1], -30, 6 + ice * 1.6, 1.4 + ice * 0.35);
    if (ice >= 2) {
      this.shard(over, [nearSh[0] + 2, nearSh[1]], -8, 5 + ice, 1.7);
      this.shard(over, [nearSh[0] - 3, nearSh[1] + 2], -62, 4 + ice * 1.4, 1.7);
    }
    if (has('raven')) over.stamp(RAVEN, Math.round(nearSh[0]) - 9, Math.round(nearSh[1]) - 9);
    if (has('stones'))
      // Rune stones ride the air around him.
      STONES.forEach((rows, i) => {
        const u = wave * 0.5 + (i * Math.PI * 2) / 3;
        over.stamp(
          rows,
          Math.round(chest[0] - 11 + Math.cos(u) * 3 - i),
          Math.round(chest[1] - 9 + i * 11 + Math.sin(wave + i * 2) * 1.6),
        );
      });
    if (k.offhand === 'shield') raise(2, (ink) => this.shield(ink, [offHand[0] + 1, offHand[1]]));
    if (k.offhand === 'book')
      // It hangs open in the air over his palm.
      over.stamp(BOOK, Math.round(offHand[0]) - 5, Math.round(offHand[1] - 8 + Math.sin(wave) * 1.2));

    return [...this.add(under, `${id}u`), at('sig_north_fur', cx - 10, cy - 2), ...this.add(over, `${id}o`)];
  }

  /** The front flap in the side's colour, edged in trim. */
  private panel(
    ink: Ink,
    hip: Pt,
    half: number,
    bottom: number,
    sway: (t: number) => number,
    flow: number,
  ): void {
    const edges = (t: number): Pt => {
      const m = hip[0] - flow * t * 1.6 + sway(t);
      return [m - half - t, m + half - 1 + t];
    };
    ink.cloth({ top: hip[1], bottom, edges, tones: TEAM, torn: 0, seed: 21 });
    const [l, r] = edges(1);
    for (let x = Math.round(l); x <= r; x++) ink.set(x, bottom, x < (l + r) / 2 ? 'G' : 'H');
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const ink = new Ink(W, H, FLOOR);
    const w = weaponAt(this.k.weapon, this.k.weapon === 'axe' ? 90 : 272, null);
    ink.stamp(w.part.rows, 40 - w.grip[0], FLOOR + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<FrostWeapon, number>> = { axe: 58, spear: 79 };

function rigOf(k: FrostUnit, d: Drawer): Rig {
  const all = HOLDS[k.weapon];
  // A taller back does not lift the weapon at rest.
  const base = {
    ...all,
    rest: {
      ...all.rest,
      main: add(all.rest.main, [0, Math.max(0, k.tall ?? 0) + (k.body === 'warrior' ? RISE - 1 : 0)]),
      angle: k.restAngle ?? all.rest.angle,
    },
  };
  // A shield stays before the body on every beat; a second axe swings.
  const low = (h: Hold, off: Pt): Hold => ({ ...h, off });
  const holds: Record<Beat, Hold> =
    k.offhand === 'shield'
      ? {
          rest: base.rest,
          up: low(base.up, [-3, 9]),
          fwd: low(base.fwd, [-6, 9]),
          strike: low(base.strike, [-7, 8]),
        }
      : base;
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  return {
    holds,
    style: k.style,
    hover: false,
    armBusy: TWO_HANDS[k.weapon] !== undefined || k.offhand !== undefined,
    shield: k.offhand === 'shield',
    slashX: REACH[k.weapon] ?? 70,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = at('fallen', 10, FLOOR - 8);
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 7, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 11, lean: 5, head: [3, 4] }), 2),
        frame([...d.dropped(), { ...down, y: down.y - 1 }]),
        frame([...d.dropped(), down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function frostborn(k: FrostUnit): SpriteDef {
  const size = k.scale ?? 1;
  let drawn: Pick<SpriteDef, 'parts' | 'anims'> | undefined;
  const draw = (): Pick<SpriteDef, 'parts' | 'anims'> => {
    if (drawn) return drawn;
    const drawer = new Drawer(k);
    const anims = jointAnims(rigOf(k, drawer));
    const parts = [...drawer.parts.values()];
    drawn =
      size === 1
        ? { anims, parts }
        : {
            parts: parts.map(scale2x),
            anims: Object.fromEntries(
              Object.entries(anims).map(([role, a]) => [
                role,
                {
                  ...a,
                  frames: a.frames.map((f) => ({
                    ...f,
                    // One pixel lower: the outline stays one pixel thick, so the feet would hang over the ground.
                    parts: f.parts.map((p) => ({ ...p, x: p.x * 2, y: p.y * 2 + 1 })),
                  })),
                },
              ]),
            ) as unknown as SpriteDef['anims'],
          };
    return drawn;
  };
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.offhand ?? null,
      back: k.back === 'wings' || k.back === 'greatwings' ? 'wings' : 'pelt',
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour,
        legs: c.legs ?? 'leather',
        garb: c.fur,
        trim: c.trim,
        headwear: c.headwear ?? null,
      },
    },
    keys: keysOf(k),
    get parts() {
      return draw().parts;
    },
    get anims() {
      return draw().anims;
    },
    size: { w: W * size, h: H * size },
    anchor: { x: ANCHOR.x * size, y: ANCHOR.y * size },
  };
}
