/**
 * The Eastern Dynasty's body builder (spec 0142), drawn from joints (`joints.ts`) like the Barrow Host, the
 * Frostborn and the Oathbound. Six bodies:
 *
 *   shinobi   lean and low in bound cloth, scarf tails in the wind
 *   samurai   plates laced in rows: chest, square shoulder guards, a split skirt over baggy trousers
 *   robe      a crossed robe to the ground, sleeves that hang to the knee
 *   monk      bare chested, bound shins, a cloth over one shoulder
 *   wrestler  a sumo: belly, thighs and a braided belt; `bulk` grows him
 *   fox       folded paper on four legs
 *
 * All wear the wide red obi with its bow. One idea grows with the stars: the spirit. A first star is plain, a
 * second is corded and gilded, a third has a spirit standing behind it. The side's colour is one large cloth.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import {
  DYNASTY_BEARDS,
  DYNASTY_FACES,
  DYNASTY_GEAR,
  type DynastyBeard,
  type DynastyFace,
  type DynastyGear,
} from './dynastyHeads';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import type { Worn } from './frostHeads';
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

export type DynastyWeapon =
  | 'ninjato'
  | 'kunai'
  | 'knife'
  | 'star'
  | 'odachi'
  | 'yari'
  | 'naginata'
  | 'jumonji'
  | 'bo'
  | 'spade'
  | 'gourdstaff'
  | 'whisk'
  | 'dragonstaff'
  | 'brush'
  | 'gohei'
  | 'fan'
  | 'palm';

export type DynastyTrinket =
  /** Scarf tails streaming from the neck. */
  | 'scarf'
  /** A throwing star as wide as his back. */
  | 'greatstar'
  /** Smoke where the legs should be. */
  | 'smoke'
  /** A banner on a pole at his back. */
  | 'banner'
  | 'katana'
  | 'strawhat'
  | 'beads'
  | 'greatbeads'
  /** The beads grown huge, turning about him in the air. */
  | 'beadring'
  | 'taiji'
  | 'scrolls'
  | 'charms'
  | 'foxfire'
  | 'seal'
  | 'gourd'
  | 'apron'
  | 'rope'
  | 'dragon'
  | 'moss'
  | 'embers';

export interface DynastyUnit {
  readonly unit: string;
  readonly body: 'shinobi' | 'samurai' | 'robe' | 'monk' | 'wrestler' | 'fox';
  readonly weapon: DynastyWeapon;
  /** The same weapon in the other hand. */
  readonly pair?: boolean;
  readonly style: 'melee' | 'throw' | 'spell';
  /** What leaves the hand of a thrower. */
  readonly flight?: 'star' | 'charm';
  readonly face: DynastyFace;
  readonly beard?: DynastyBeard;
  readonly gear?: DynastyGear;
  /** Which cloth is in the side's colour. */
  readonly team: 'scarf' | 'plates' | 'coat' | 'robe' | 'shawl' | 'cape' | 'apron';
  readonly cape?: boolean;
  readonly bulk?: number;
  readonly stoop?: number;
  readonly tall?: number;
  readonly trinkets?: readonly DynastyTrinket[];
  readonly scale?: 2;
  readonly colours: {
    readonly garb: string;
    readonly armour?: string;
    readonly trim: string;
    readonly hair?: string;
    readonly skin?: string;
    readonly headwear?: string;
    readonly legs?: string;
    /** The spirit's light: gold unless named. */
    readonly light?: 'jade' | 'frost' | 'ember' | 'magic';
  };
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'ABCD',
  'GHI',
  'efgn',
  '123',
  'TUVX',
  'LMN',
  'wxy',
  'stuv',
  'abc',
  'Wzd',
  'YZ',
  '~!?',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const GARB: Tones = ['P', 'Q', 'R'];
const FAR_GARB: Tones = ['Q', 'R', 'S'];
const ARMOUR: Tones = ['A', 'B', 'C'];
const FAR_ARMOUR: Tones = ['B', 'C', 'D'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LEGS: Tones = ['1', '2', '3'];
const FAR_LEGS: Tones = ['2', '3', '3'];
const LEATHER: Tones = ['L', 'M', 'N'];
const TRIM: Tones = ['G', 'H', 'I'];
const PAPER: Tones = ['W', 'z', 'd'];
const OBI: Tones = ['~', '!', '?'];
const LIGHT: Tones = ['a', 'b', 'c'];
const GOLD: Tones = ['Y', 'Z', 'Z'];

function keysOf(k: DynastyUnit): Record<string, SpriteKey> {
  const c = k.colours;
  const group = (ramp: string, letters: string, from = 0): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i + from, n - 1) }]));
  };
  const light = c.light ?? 'gold';
  return {
    o: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    r: { ramp: c.hair ?? 'hairDark', tone: 2 },
    ...group('linen', 'zd', 1),
    W: { ramp: 'linen', tone: 0 },
    ...group(c.skin ?? 'skinTan', 'klm'),
    ...group(c.hair ?? 'hairDark', 'hij'),
    ...group(c.garb, 'PQRS'),
    ...group(c.armour ?? c.garb, 'ABCD'),
    ...group(c.trim, 'GHI'),
    ...group(c.headwear ?? 'darkSteel', 'efgn'),
    ...group(c.legs ?? 'night', '123'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('steel', 'stuv'),
    ...group(light, 'abc'),
    ...group('gold', 'YZ'),
    ...group('ember', 'KO'),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

const ONE_HAND: Record<Beat, Hold> = {
  rest: { main: [13, 12], off: [-6, 17], angle: 42 },
  up: { main: [13, -3], off: [-7, 8], angle: -28 },
  fwd: { main: [16, 2], off: [-9, 9], angle: 60 },
  strike: { main: [15, 8], off: [-10, 8], angle: 102 },
};
const PAIR: Record<Beat, Hold> = {
  rest: { main: [14, 10], off: [-6, 16], angle: 48, offAngle: 128 },
  up: { main: [14, -3], off: [-9, 4], angle: -14, offAngle: 20 },
  fwd: { main: [16, 3], off: [4, 9], angle: 66, offAngle: 80 },
  strike: { main: [17, 9], off: [8, 4], angle: 112, offAngle: 64 },
};
const POLE: Record<Beat, Hold> = {
  rest: { main: [15, 14], off: [-6, 17], angle: 6 },
  up: { main: [4, 3], off: [9, 9], angle: 72 },
  fwd: { main: [12, 4], off: [5, 11], angle: 90 },
  strike: { main: [15, 6], off: [4, 11], angle: 94 },
};
/** A staff swung, not thrust. */
const SWUNG: Record<Beat, Hold> = {
  rest: { main: [15, 14], off: [-6, 17], angle: 9 },
  up: { main: [13, -1], off: [8, 5], angle: -30 },
  fwd: { main: [15, 2], off: [8, 7], angle: 48 },
  strike: { main: [15, 8], off: [7, 11], angle: 98 },
};
const CASTER: Record<Beat, Hold> = {
  rest: { main: [15, 14], off: [-6, 16], angle: 4 },
  up: { main: [14, 3], off: [-14, 4], angle: 2 },
  fwd: { main: [15, 4], off: [-12, 8], angle: 34 },
  strike: { main: [16, 5], off: [-12, 9], angle: 54 },
};
const FANNED: Record<Beat, Hold> = {
  rest: { main: [16, 13], off: [-6, 16], angle: 46 },
  up: { main: [14, -4], off: [-13, 5], angle: 0 },
  fwd: { main: [16, 2], off: [-12, 8], angle: 52 },
  strike: { main: [17, 5], off: [-12, 9], angle: 78 },
};
const HOLDS: Record<DynastyWeapon, Record<Beat, Hold>> = {
  ninjato: ONE_HAND,
  kunai: PAIR,
  knife: PAIR,
  star: {
    rest: { main: [14, 11], off: [-6, 17], angle: 0 },
    up: { main: [4, -6], off: [12, 4], angle: 0 },
    fwd: { main: [15, -1], off: [-7, 8], angle: 0 },
    strike: { main: [18, 5], off: [-9, 7], angle: 0 },
  },
  odachi: {
    rest: { main: [13, 10], angle: 32 },
    up: { main: [13, 0], angle: -30 },
    fwd: { main: [14, 1], angle: 52 },
    strike: { main: [14, 8], angle: 100 },
  },
  yari: POLE,
  naginata: SWUNG,
  jumonji: POLE,
  bo: SWUNG,
  spade: SWUNG,
  gourdstaff: CASTER,
  whisk: { ...CASTER, rest: { main: [13, 7], off: [-6, 16], angle: 20 } },
  dragonstaff: CASTER,
  brush: { ...SWUNG, rest: { main: [14, 11], off: [-6, 16], angle: 6 } },
  gohei: { ...CASTER, rest: { main: [13, 7], off: [-6, 16], angle: 8 } },
  fan: FANNED,
  palm: {
    rest: { main: [17, 9], off: [-10, 17], angle: 0 },
    up: { main: [6, 2], off: [-9, 2], angle: 0 },
    fwd: { main: [18, 1], off: [-12, 6], angle: 0 },
    strike: { main: [22, 2], off: [-13, 7], angle: 0 },
  },
};
/** Where the other hand closes on the haft, below the first. */
const GRIP: Partial<Record<DynastyWeapon, number>> = {
  odachi: 6,
  naginata: 9,
  bo: 9,
  spade: 9,
  yari: 9,
  jumonji: 9,
};

const STAR = ['...s...', '..sst..', '.ts.tu.', 'ss.o.uu', '.tt.uu.', '..tuu..', '...u...'];
const CHARM = ['WWWWWWW~~.', 'W~W!W~WWWz', 'zzzzzzz!!.'];
const PLUME = ['..a..', '.aab.', '.aWb.', 'aWWab', 'abWbb', '.bbc.'];

/** One unit's drawing hand: every pose becomes the layer under the obi, the obi, and the layer over it. */
class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();

  constructor(private readonly k: DynastyUnit) {
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'flight', rows: k.flight === 'charm' ? CHARM : STAR },
      SIGNATURE_PARTS['sig_empire_obi'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    this.parts.set('fallen', this.fallen());
  }

  private has(t: DynastyTrinket): boolean {
    return this.k.trinkets?.includes(t) ?? false;
  }

  /** What is left on the ground: himself on his back, a heap of stone, or a sheet of crumpled paper. */
  private fallen(): SpritePart {
    const { k } = this;
    const ink = new Ink(60, 40, 37);
    if (k.body === 'fox' || k.face === 'stone') {
      const paper = k.body === 'fox';
      const t = paper ? PAPER : SKIN;
      const dark: Tones = paper ? ['z', 'd', 'd'] : FAR_SKIN;
      for (const [x, y, r] of [
        [14, 34, 4],
        [24, 32, 5],
        [35, 33, 5],
        [43, 35, 3],
      ] as const)
        ink.blob(x, y, r + 1.5, r, x % 2 ? dark : t);
      ink.limb([18, 31], [27, 27], 1.6, t);
      if (paper) {
        ink.stamp(['W....W', 'Wz..Wz', 'WWWWWz', 'WoWWoz', '.WWWz.', '..oz..'], 30, 27);
        ink.limb([10, 34], [15, 30], 1.2, OBI);
      } else {
        ink.stamp(DYNASTY_FACES.stone, 27, 25);
        ink.limb([12, 31], [18, 33], 1.4, TEAM);
      }
      const cut = ink.toPart('fallen');
      return cut ? cut.part : { id: 'fallen', rows: ['.'] };
    }
    if (this.has('smoke')) {
      // The copy is gone; its hood settles on a curl of smoke.
      for (const [x, y, r] of [
        [10, 35, 2],
        [18, 34, 3],
        [40, 34.5, 2.5],
        [47, 35.5, 1.5],
      ] as const)
        ink.blob(x, y, r * 1.8, r, LIGHT);
      ink.blob(29, 33, 9, 4.6, ['e', 'f', 'g']);
      ink.limb([20, 35.5], [36, 36], 1.4, TEAM);
      const cut = ink.toPart('fallen');
      return cut ? cut.part : { id: 'fallen', rows: ['.'] };
    }
    const bare = k.body === 'wrestler' || k.body === 'monk';
    const r = k.body === 'wrestler' ? 7.5 + (k.bulk ?? 0) * 0.6 : 4.6 + (k.bulk ?? 0) * 0.4;
    const cloth = bare
      ? SKIN
      : k.team === 'robe' || k.team === 'coat'
        ? TEAM
        : k.body === 'samurai'
          ? ARMOUR
          : GARB;
    if (k.cape) ink.limb([5, 36], [27, 35], 2.4, TEAM);
    if (k.body === 'robe') ink.limb([7, 34.5], [16, 33], 3.4, cloth);
    else {
      const t = k.body === 'wrestler' ? SKIN : LEGS;
      ink.limb([6, 33], [15, 31.5], k.body === 'wrestler' ? 3 : 2.2, t);
      ink.limb([5, 35], [15, 34], k.body === 'wrestler' ? 3 : 2.4, t);
    }
    ink.limb([5, 33], [5, 36], 1.6, bare ? SKIN : LEATHER);
    ink.limb([16, 37 - r], [25, 36.5 - r], r, cloth);
    ink.limb([16, 37 - r * 2], [16, 36], 1.4, OBI);
    if (k.team === 'plates' || k.team === 'shawl') ink.limb([21, 37 - r * 2], [26, 35], 1.8, TEAM);
    ink.limb([25, 36], [15, 36.5], 1.7, bare ? SKIN : GARB);
    // The head on its side, crown to the right; a hat too wide to lie in rolls away.
    const gear = k.gear ? DYNASTY_GEAR[k.gear] : undefined;
    const rolls = k.gear === 'jingasa';
    const head = new Ink(52, 52, 50);
    const put = (w: Worn): void => head.stamp(w.rows, 18 + w.at[0], 24 + w.at[1]);
    head.stamp(DYNASTY_FACES[k.face], 18, 24);
    if (gear && !rolls) put(gear);
    if (k.beard) put(DYNASTY_BEARDS[k.beard]);
    let low = 0;
    head.each((x) => (low = Math.max(low, x)));
    head.each((x, y, ch) => ink.set(29 + (36 - y), 37 - (low - x), ch));
    if (rolls && gear) ink.stamp(gear.rows.slice(0, 9), 33, 28);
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
      const id = `p${this.seen.size}`;
      body = this.k.body === 'fox' ? this.fox(p, id) : this.body(p, id);
      this.seen.set(key, body);
    }
    return [...body, ...fx];
  }

  /** Rows of small plates laced in cords, between two edges. */
  private lames(
    ink: Ink,
    top: number,
    bottom: number,
    edges: (t: number) => Pt,
    plate: Tones,
    lace: Tones,
  ): void {
    for (let y = Math.round(top); y <= bottom; y++) {
      const [l, r] = edges((y - top) / Math.max(1, bottom - top)).map(Math.round) as [number, number];
      const row = (y - Math.round(top)) % 3;
      for (let x = l; x <= r; x++) {
        const u = (x - l) / Math.max(1, r - l);
        const tone = u < 0.3 ? 0 : u > 0.72 ? 2 : 1;
        const t = row === 2 ? ((x - l) % 2 ? lace : plate) : plate;
        ink.set(x, y, t[row === 1 && t === plate ? Math.min(2, tone + 1) : tone] as string);
      }
    }
  }

  /** A flag on a pole, long and narrow, its mark in white. */
  private flag(ink: Ink, foot: Pt, top: Pt, long: number, wave: number, flow: number): void {
    ink.limb(foot, top, 0.7, ['x', 'x', 'y']);
    ink.limb([top[0] - 9, top[1] + 1], [top[0] + 1, top[1] + 1], 0.6, ['w', 'x', 'x']);
    for (let y = 0; y <= long; y++) {
      const t = y / long;
      const off = Math.sin(t * 3 - wave) * 1.4 * t - flow * t * 1.6;
      for (let x = 0; x <= 8; x++) {
        const fold = Math.sin(t * 6 - wave + x * 0.3);
        const disc = Math.hypot(x - 4, y - long * 0.3) <= 2.4;
        const bar = y > long * 0.66 && y < long * 0.66 + 2;
        ink.set(
          top[0] - 8 + x + off,
          top[1] + 2 + y,
          y === long ? 'H' : disc || bar ? 'W' : fold > 0.5 ? 'V' : fold < -0.4 ? 'T' : 'U',
        );
      }
    }
    ink.set(top[0], top[1], 'Y');
  }

  private bead(ink: Ink, x: number, y: number, r: number, t: Tones): void {
    ink.blob(x, y, r, r, t);
    ink.set(x - r * 0.3, y - r * 0.4, r > 1.6 ? 'W' : t[0]);
  }

  /** What stands behind him: spirits, banners, and what he carries on his back. */
  private behind(ink: Ink, p: Pose, chest: Pt, hip: Pt, wide: number): void {
    const { k } = this;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    if (this.has('taiji')) {
      // The two halves of the world, turning slowly behind the master.
      const [x0, y0, r] = [cx - 1, cy - 4, 18];
      const turn = -0.5 + Math.sin(wave) * 0.25 + (p.angle > 20 ? 0.6 : 0);
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) {
          const d = Math.hypot(x, y);
          if (d > r) continue;
          const u = x * Math.cos(turn) + y * Math.sin(turn);
          const v = y * Math.cos(turn) - x * Math.sin(turn);
          const up = Math.hypot(u, v + r / 2);
          const down = Math.hypot(u, v - r / 2);
          let pale = up < r / 2 ? true : down < r / 2 ? false : u < 0;
          if (up < 2.6 || down < 2.6) pale = !pale;
          ink.set(x0 + x, y0 + y, d > r - 1.5 ? (x + y < 0 ? 'a' : 'b') : pale ? 'W' : 'S');
        }
    }
    if (this.has('seal')) {
      // The five pointed seal in a ring of light, a paper charm on each point.
      const [m, r]: [Pt, number] = [[cx - 1, cy - 5], 17];
      const points = [0, 1, 2, 3, 4].map((i): Pt => {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5 + Math.sin(wave) * 0.08;
        return [m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r];
      });
      for (let a = 0; a < 6.28; a += 0.04)
        for (const [d, ch] of [
          [r, 'a'],
          [r - 1, 'b'],
        ] as const)
          ink.set(m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, ch);
      points.forEach((q, i) => ink.limb(q, points[(i + 2) % 5] as Pt, 0.8, LIGHT));
      for (const q of points)
        ink.stamp(['WWW', 'W~z', 'W!z', 'W~z', 'zzd'], Math.round(q[0]) - 1, Math.round(q[1]) - 2);
    }
    if (this.has('beadring'))
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.sin(wave) * 0.12;
        this.bead(ink, cx - 1 + Math.cos(a) * 19, cy + 3 + Math.sin(a) * 18, 2.7, i % 3 ? LEATHER : LIGHT);
      }
    if (this.has('banner')) this.flag(ink, [cx - 4, cy + 14], [cx - 10, cy - 22], 24, wave, flow);
    if (this.has('dragon')) {
      // A dragon of light coiled over his shoulders.
      const way = (t: number): Pt => [
        cx - 1 - Math.cos(t * 2.75 - 0.35) * 19,
        cy + 5 - Math.sin(t * 2.75 - 0.35) * 23 + Math.sin(t * 9 + wave) * 1.6,
      ];
      let from = way(0);
      for (let i = 1; i <= 30; i++) {
        const t = i / 30;
        const to = way(t);
        ink.limb(from, to, 1.2 + Math.sin(Math.min(1, t * 1.6) * 1.57) * 2.2, LIGHT);
        if (i % 3 === 0) {
          const a = t * 2.75 - 0.35;
          ink.limb(to, [to[0] - Math.cos(a) * 5, to[1] - Math.sin(a) * 5], 0.8, OBI);
        }
        from = to;
      }
      ink.stamp(
        [
          '..Y...Y.....',
          '...Y...Y....',
          '..aaaaab....',
          '.aaaoaaabb..',
          'aaaaaaaaaaob',
          'aaab~~~~~~..',
          '.aabWoWoW...',
          '..aaaaabb...',
          '..Z..Z......',
        ],
        Math.round(from[0]) - 4,
        Math.round(from[1]) - 6,
      );
    }
    if (this.has('greatstar')) {
      const m: Pt = [cx - 3, cy + 2];
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.75;
        const tip: Pt = [m[0] + Math.cos(a) * 24, m[1] + Math.sin(a) * 24];
        for (let t = 0; t <= 1; t += 0.04) {
          const w = (1 - t) * 8;
          const c: Pt = [lerp(m[0], tip[0], t), lerp(m[1], tip[1], t)];
          ink.limb([c[0] - Math.sin(a) * w, c[1] + Math.cos(a) * w], [c[0], c[1]], 0.7, ['s', 't', 't']);
          ink.limb([c[0] + Math.sin(a) * w * 0.8, c[1] - Math.cos(a) * w * 0.8], [c[0], c[1]], 0.7, [
            'u',
            'u',
            'v',
          ]);
        }
      }
    }
    if (this.has('strawhat')) {
      ink.blob(cx - 6, cy + 5, 9.5, 10, ['Y', 'w', 'x']);
      ink.blob(cx - 7, cy + 4, 4.6, 5, ['Y', 'Y', 'w']);
      for (let a = 0; a < 6.28; a += 0.5) ink.set(cx - 6 + Math.cos(a) * 7, cy + 5 + Math.sin(a) * 7.4, 'x');
    }
    if (this.has('scrolls')) {
      // A writing chest on his back, more scrolls than it can hold.
      for (const [x, y, t] of [
        [-15, -7, 0.2],
        [-12, -10, 0],
        [-8, -8, -0.1],
      ] as const) {
        ink.limb([cx - 10, cy + 6], [cx + x - t * 4, cy + y], 1.8, PAPER);
        ink.limb([cx + x - 1.5, cy + y], [cx + x + 1.5, cy + y], 0.9, OBI);
      }
      for (let y = 0; y < 17; y++)
        for (let x = 0; x < 12; x++)
          ink.set(
            cx - 17 + x,
            cy + y,
            y === 0 || y === 16 || x === 0 ? 'w' : y === 8 ? 'y' : x > 8 ? 'y' : 'x',
          );
      ink.stamp(['Y', 'Z'], Math.round(cx) - 12, Math.round(cy) + 7);
      ink.stamp(['WWW', 'W~z', 'W!z', 'W~z', 'Wzd'], Math.round(cx) - 16, Math.round(cy) + 10);
    }
    if (k.cape) {
      const hem = FLOOR - 3 - flow * 1.6;
      const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
      ink.pleats(
        cy,
        hem,
        (t) => [cx - wide - 1 - t * 7 - flow * 3 * t + sway(t), cx + wide - 2 - t - flow * 3 * t + sway(t)],
        k.team === 'cape' ? 'TUVX' : 'QRSS',
        wave,
      );
      for (let x = -28; x < 14; x++) {
        const px = Math.round(cx + x);
        if (ink.get(px, Math.round(hem))) ink.set(px, Math.round(hem), 'H');
      }
    }
    if (this.has('katana')) {
      // A sheathed sword through his belt, its hilt out ahead.
      ink.limb([hip[0] - 17, hip[1] + 6], [hip[0] + 2, hip[1] - 1], 1.2, ['e', 'f', 'g']);
      ink.set(hip[0] - 17, hip[1] + 6, 'Y');
    }
    if (this.has('scarf'))
      // Two long tails, thin at the knot, wide and cut square at the end.
      for (const [len, drop, tone] of [
        [16, 17, FAR_TEAM],
        [20, 9, TEAM],
      ] as const) {
        let from: Pt = [cx - 3, cy + 1];
        for (let i = 1; i <= 14; i++) {
          const t = i / 14;
          const to: Pt = [
            cx - 3 - Math.sin(t * 1.5) * len,
            cy + 1 + t * t * drop - flow * t * 3 + Math.sin(t * 5 - wave + drop) * 1.6 * t,
          ];
          ink.limb(from, to, 1.1 + t * 1.1, tone);
          from = to;
        }
      }
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const [shinobi, samurai, robe, monk, sumo] = (
      ['shinobi', 'samurai', 'robe', 'monk', 'wrestler'] as const
    ).map((b) => k.body === b) as [boolean, boolean, boolean, boolean, boolean];
    const stone = k.face === 'stone';
    const bulk = k.bulk ?? 0;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const stoop = k.stoop ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const drop = shinobi ? 2 : sumo ? 1 : samurai ? -2 : 0;
    const hip: Pt = [25 + dx, 53 + drop + (p.sink ?? 0)];
    const back = (sumo ? 15 : 14) + (k.tall ?? 0) - Math.round(stoop / 3);
    const chest: Pt = [hip[0] + (p.lean ?? 0) + stoop + (shinobi ? 1 : 0), hip[1] - back];
    const wide = (sumo ? 9.5 : samurai ? 7.5 : monk ? 7.2 : 6.5) + bulk * (sumo ? 0.8 : 1);
    const waist = sumo ? 10.5 + bulk : (samurai ? 6 : monk ? 5.4 : robe ? 6 : 5) + bulk * 0.8;
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 2];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 2];
    const cx = Math.round(chest[0]);
    const cy = Math.round(chest[1]);
    const coat = k.team === 'coat' || k.team === 'robe';
    const COAT: Tones = coat ? TEAM : GARB;

    this.behind(under, p, chest, hip, wide);

    const palm = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      if (sumo) {
        // An open hand, thumb up.
        ink.blob(h[0], h[1], 2.4, 2.8, t);
        ink.limb([h[0] - 0.5, h[1] - 2.6], [h[0] + 0.4, h[1] - 4], 0.7, t);
      } else
        ink.stamp(
          [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
          Math.round(h[0]) - 1,
          Math.round(h[1]) - 1,
        );
    };
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const elbow = joint(from, to, sumo ? 9.5 : 8.7, sumo ? 9.5 : 8.7, 1);
      const cuff: Pt = [lerp(elbow[0], to[0], 0.35), lerp(elbow[1], to[1], 0.35)];
      const wrist: Pt = [lerp(elbow[0], to[0], 0.85), lerp(elbow[1], to[1], 0.85)];
      if (robe) {
        // The sleeve hangs open from the wrist, square at the end, its lining showing.
        const t = coat ? (far ? FAR_TEAM : TEAM) : far ? FAR_GARB : GARB;
        const long = 10 + bulk;
        ink.limb(from, elbow, 2.9, t);
        for (let i = 0; i <= 8; i++) {
          const f = i / 8;
          const x = lerp(elbow[0] - 1.5, wrist[0] + 1, f);
          const y = lerp(elbow[1], wrist[1], f);
          const end = y + (4 + f * (long - 4)) * (1 - Math.min(0.5, flow * 0.12)) + sway(1) * 0.6;
          for (let v = y - 2; v <= end; v++)
            ink.set(
              x - flow * 0.5,
              v,
              v > end - 1.2 ? (far ? 'I' : 'H') : t[f < 0.35 ? 0 : f < 0.75 ? 1 : 2],
            );
        }
        ink.limb([wrist[0], wrist[1] - 2], [wrist[0], wrist[1] + 2], 0.7, PAPER);
      } else if (sumo || monk) {
        const t = far ? FAR_SKIN : SKIN;
        const thick = sumo ? 3.5 + bulk * 0.3 : 2.7;
        ink.limb(from, elbow, thick, t);
        ink.limb(elbow, to, thick - 0.6, t);
        if (monk) {
          ink.limb(cuff, wrist, 2.5, far ? FAR_GARB : GARB);
          ink.limb([cuff[0] - 0.6, cuff[1]], [cuff[0] + 0.6, cuff[1]], 2.4, TRIM);
        }
      } else {
        const t = far ? FAR_GARB : GARB;
        ink.limb(from, elbow, samurai ? 3 : 2.3, t);
        ink.limb(elbow, to, samurai ? 2.2 : 1.9, t);
        if (samurai) {
          // Splints down the forearm.
          ink.limb(cuff, wrist, 2.5, far ? FAR_ARMOUR : ARMOUR);
          ink.limb(cuff, wrist, 0.5, TRIM);
        } else
          for (const f of [0.3, 0.55, 0.8]) {
            // Bound from elbow to wrist.
            const b: Pt = [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
            ink.limb(
              [b[0] - 0.4, b[1] - 1.8],
              [b[0] + 0.4, b[1] + 1.8],
              0.5,
              far ? ['d', 'd', 'd'] : ['z', 'z', 'd'],
            );
          }
      }
    };

    const hand = add(chest, p.main);
    const offAt = add(chest, p.off ?? [-6, 12]);
    const wield = (ink: Ink, at: Pt, angle: number): void => {
      if (k.weapon === 'palm') return;
      if (k.weapon === 'star') {
        if (!p.thrown) ink.stamp(STAR, Math.round(at[0]) - 2, Math.round(at[1]) - 4);
        return;
      }
      const w = weaponAt(k.weapon, angle, null);
      ink.stamp(w.part.rows, Math.round(at[0]) - w.grip[0], Math.round(at[1]) - w.grip[1]);
    };
    const inFront = p.main[0] >= 12;
    if (!inFront) {
      arm(under, farSh, hand, true);
      wield(under, hand, p.angle);
      palm(under, hand, true);
    }

    // Legs.
    const nearFoot = add(
      [(sumo ? 16 : shinobi ? 18 : 19) - (sumo ? bulk * 0.6 : 0) + dx, FLOOR - 1],
      p.near ?? [0, 0],
    );
    const farFoot = add(
      [(sumo ? 31 : shinobi ? 30 : 28) + (sumo ? bulk * 0.6 : 0) + dx, FLOOR - 1],
      p.far ?? [0, 0],
    );
    if (this.has('smoke'))
      // The copy is made of smoke: it thins to nothing where he should stand.
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const x = hip[0] - 1 + Math.sin(t * 5 + wave) * (1 + t * 5) - flow * t * 3;
        const r = 5.6 - t * 3.2;
        const y = lerp(hip[1] + 2, FLOOR - 1, t);
        under.blob(x, y, r, 2.6, t < 0.45 ? LEGS : LIGHT);
        if (i % 3 === 1) under.blob(x - r - 1.5, y + 1, 1.4, 1.2, LIGHT);
      }
    else if (!robe)
      for (const [from, foot, far] of [
        [add(hip, [sumo ? 6 : 3.5, 1]), farFoot, true],
        [add(hip, [sumo ? -6 : -3.5, 1]), nearFoot, false],
      ] as const) {
        const reach = (sumo ? 8.4 : 8.8) - drop / 2;
        const knee = joint(from, foot, reach + (shinobi ? 1.4 : 0), reach + (shinobi ? 1.4 : 0), -1);
        const cloth = far ? FAR_LEGS : LEGS;
        const skin = far ? FAR_SKIN : SKIN;
        if (sumo) {
          under.limb(from, knee, 4.8 + bulk * 0.4, skin);
          under.limb(knee, foot, 3.4 + bulk * 0.3, skin);
          under.limb([foot[0] - 1.5, foot[1] - 0.5], [foot[0] + 4, foot[1] - 0.5], 1.7, skin);
          continue;
        }
        if (samurai) {
          // Trousers full to the knee, tied over iron shins.
          under.limb(from, knee, 4, cloth);
          under.blob(knee[0], knee[1], 4, 3.2, cloth);
          under.limb(knee, foot, 2.3, far ? FAR_ARMOUR : ARMOUR);
          under.limb([knee[0] - 2.4, knee[1] + 3], [knee[0] + 2.4, knee[1] + 3], 0.7, TRIM);
        } else {
          under.limb(from, knee, monk ? 3.6 : 3, cloth);
          under.limb(knee, foot, 2, cloth);
          for (const f of [0.35, 0.6, 0.85]) {
            const b: Pt = [lerp(knee[0], foot[0], f), lerp(knee[1], foot[1], f)];
            under.limb(
              [b[0] - 2, b[1] - 0.4],
              [b[0] + 2, b[1] + 0.4],
              0.5,
              far ? ['d', 'd', 'd'] : ['z', 'z', 'd'],
            );
          }
        }
        const shoe: Tones = monk ? skin : shinobi ? cloth : LEATHER;
        under.limb([foot[0] - 1, foot[1]], [foot[0] + 4, foot[1]], 1.3, shoe);
        // The split toe, or a sandal's thong.
        under.set(foot[0] + 3, foot[1], monk ? 'M' : 'o');
      }

    // The trunk.
    const flank = (t: number): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const half = sumo
        ? lerp(wide, waist, t) + Math.sin(t * 2.7) * (3.4 + bulk * 0.5)
        : lerp(wide - 0.5, waist, Math.min(1, t * 1.25));
      return [m - half, m + half - 1 + (sumo ? Math.sin(t * 2.6) * 2.4 : 0)];
    };
    if (samurai) {
      this.lames(under, chest[1], hip[1] + 1, flank, k.team === 'coat' ? TEAM : ARMOUR, TRIM);
      // The breastplate's rim, tied at the shoulders.
      under.limb([cx - 5, cy + 1], [cx + 4, cy + 1], 0.8, ['Y', 'Y', 'Z']);
    } else under.form(chest[1], hip[1] + 1, flank, sumo || monk ? SKIN : COAT);
    if (sumo) {
      // Two folds of chest over the great belly.
      for (const [x, w] of [
        [-4.5, 5],
        [5, 4.6],
      ] as const)
        for (let a = 0.35; a < 2.8; a += 0.1)
          under.set(cx + x + Math.cos(a) * w, cy + 4 + Math.sin(a) * 2.8, 'm');
      under.set(hip[0] + 4, hip[1] - 5, 'm');
      under.set(hip[0] + 5, hip[1] - 4, 'm');
      for (let a = 0.6; a < 2.4; a += 0.08)
        under.set(hip[0] + 2 + Math.cos(a) * (waist - 1), hip[1] - 7 + Math.sin(a) * 6, 'l');
    }
    if (monk) {
      for (const [x, w] of [
        [-3.4, 3.2],
        [3, 3],
      ] as const)
        for (let a = 0.3; a < 2.9; a += 0.12)
          under.set(cx + x + Math.cos(a) * w, cy + 4 + Math.sin(a) * 2, 'm');
      for (const y of [8, 10]) under.limb([cx - 1.5, cy + y], [cx + 2, cy + y], 0.4, ['m', 'm', 'm']);
      under.limb([cx, cy + 7], [cx, cy + 11], 0.4, ['m', 'm', 'm']);
    }

    // Skirts.
    if (robe) {
      const left = Math.min(nearFoot[0], farFoot[0]) - (19 + dx);
      const right = Math.max(nearFoot[0], farFoot[0]) - (28 + dx);
      const grow = 5 + bulk * 0.6;
      const edges = (t: number): Pt => {
        const m = hip[0] + t * 0.5 - flow * t * 2 + sway(t);
        return [m - 6 - bulk - t * (grow - left), m + 5.5 + bulk + t * (grow + right)];
      };
      under.pleats(hip[1] - 2, FLOOR - 1, edges, coat ? 'TUVX' : 'PQRS', wave);
      // Where the robe crosses: a dark edge down its front, another cloth beneath.
      for (let y = 4; y < FLOOR - 2 - hip[1]; y++) {
        const t = y / (FLOOR - hip[1]);
        const x = hip[0] + 1 + t * 3 - flow * t * 2 + sway(t);
        under.limb([x, hip[1] + y], [x + 1 + t * 3, hip[1] + y], 0.5, ['G', 'H', 'I']);
      }
      const [l, r] = edges(1).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) {
        under.set(x, FLOOR - 1, x < hip[0] ? 'H' : 'I');
        under.set(x, FLOOR - 2, x < hip[0] ? 'G' : 'H');
      }
      for (const f of [farFoot, nearFoot]) under.limb([f[0] + 1, FLOOR], [f[0] + 4, FLOOR], 0.9, PAPER);
    } else if (samurai) {
      // Four hanging panels of plate, swinging apart as he moves.
      const panel = k.team === 'plates' ? TEAM : ARMOUR;
      const long = 10 + bulk;
      for (const i of [3, 0, 2, 1]) {
        const at = -waist - 1 + i * ((waist * 2 + 2) / 4);
        const w = (waist * 2 + 2) / 4 - 0.8;
        this.lames(
          under,
          hip[1] + 1,
          hip[1] + long,
          (t) => {
            const x = hip[0] + at * (1 + t * 0.35) + sway(t) * 0.7 - flow * t * 1.4;
            return [x, x + w * (1 + t * 0.35)];
          },
          i % 3 === 0 ? ARMOUR : panel,
          TRIM,
        );
      }
    } else if (shinobi) {
      under.pleats(
        hip[1],
        hip[1] + 6,
        (t) => [hip[0] - waist - t * 1.6 - flow * t + sway(t), hip[0] + waist - 1 + t * 1.4 - flow * t],
        coat ? 'TUVX' : 'PQRS',
        wave,
      );
    } else if (monk) {
      under.pleats(
        hip[1],
        hip[1] + 9,
        (t) => [hip[0] - waist - t * 2.4 - flow * t + sway(t), hip[0] + waist - 1 + t * 2 - flow * t],
        stone ? 'klmm' : 'PQRS',
        wave,
      );
    }

    // The belt. The obi's bow is a part of its own; here is what goes round behind it.
    const by = Math.round(hip[1]) - 1;
    const [bl, br] = flank(1);
    if (sumo) {
      // The mawashi: a braid of silk wound five times.
      for (let y = 0; y < 7; y++)
        for (let x = Math.round(bl) - 1; x <= br + 1; x++)
          under.set(
            x,
            by + y,
            y === 0 ? 'G' : y === 6 ? 'I' : (x + y) % 4 === 0 ? 'R' : x < hip[0] ? 'P' : 'Q',
          );
      if (this.has('apron')) {
        under.pleats(by + 5, FLOOR - 5, (t) => [hip[0] - 7 - t, hip[0] + 7 + t], 'TUVX', wave);
        for (let x = -8; x <= 8; x++)
          for (let y = 0; y < 3; y++) under.set(hip[0] + x, FLOOR - 5 + y, x % 2 ? 'Y' : 'Z');
        under.stamp(['..W..', '.WWW.', 'WWWWW', '.WWW.', '..W..'], Math.round(hip[0]) + 1, by + 10);
      } else if (!this.has('rope'))
        for (let i = -2; i <= 2; i++)
          under.limb(
            [hip[0] + i * 2.4, by + 7],
            [hip[0] + i * 2.8 + sway(1), by + 12 - Math.abs(i)],
            0.7,
            TEAM,
          );
    } else {
      for (let x = Math.round(bl); x <= br; x++)
        for (let y = 0; y < 3; y++) under.set(x, by + y, y === 0 ? '~' : y === 1 ? '!' : '?');
    }

    const obi = SIGNATURE_PARTS['sig_empire_obi']?.rows ?? [];
    const [ox, oy] = [Math.round(hip[0]) - 7, Math.min(by, FLOOR + 1 - obi.length)];
    const beneath = (x: number, y: number): string => {
      const mark = obi[y - oy]?.[x - ox];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    // Over the chest.
    if (robe)
      raise(1, (ink) => {
        // Crossed collars, white under the robe's own edge.
        ink.limb([cx + 5, cy], [cx - 2, cy + 10], 0.7, PAPER);
        ink.limb([cx - 5, cy], [cx + 2, cy + 11], 1.1, TRIM);
        ink.limb([cx - 3.6, cy], [cx + 1, cy + 6], 0.6, PAPER);
      });
    if (shinobi)
      raise(1, (ink) => {
        ink.limb([cx - 4, cy + 1], [cx + 3, cy + 11], 0.8, ['e', 'f', 'g']);
        ink.limb([cx + 4, cy + 1], [cx - 2, cy + 10], 0.8, ['e', 'f', 'g']);
      });
    if (k.team === 'shawl')
      raise(1, (ink) => {
        // The monk's cloth: from the near shoulder across to the far hip.
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          const half = (robe ? 5 : 3.8) - t * 0.6;
          const m: Pt = [lerp(cx - wide + 3, hip[0] + waist - 3, t), lerp(cy + 1, by - 2, t)];
          for (let j = -half; j <= half; j += 0.5) {
            const fold = Math.sin(j * 1.8 + t * 2);
            ink.set(
              m[0] + j * 0.55,
              m[1] - j * 0.8,
              j >= half - 0.6 ? 'H' : fold > 0.4 ? 'V' : fold < -0.35 ? 'T' : 'U',
            );
          }
        }
      });
    if (this.has('beads') || this.has('greatbeads')) {
      const great = this.has('greatbeads');
      raise(1, (ink) => {
        const n = great ? 9 : 11;
        for (let i = 0; i <= n; i++) {
          const a = Math.PI * (i / n);
          this.bead(
            ink,
            cx - Math.cos(a) * (wide - 1.4),
            cy + 1 + Math.sin(a) * (great ? 9.5 : 8),
            great ? 2 : 1.1,
            i === Math.floor(n / 2) ? GOLD : LEATHER,
          );
        }
      });
    }
    if (this.has('rope'))
      raise(1, (ink) => {
        // The champion's rope, thick as an arm, folded lightning hung from it.
        for (let i = 0; i <= 26; i++) {
          const t = i / 26;
          const x = lerp(hip[0] - waist - 2, hip[0] + waist + 1, t);
          const y = by + 1 + Math.sin(t * Math.PI) * 3;
          ink.blob(x, y, 2, 2.6, i % 3 === 0 ? ['d', 'd', 'd'] : PAPER);
        }
        for (const [x, n] of [
          [-10, 5],
          [0, 7],
          [9, 5],
        ] as const)
          for (let i = 0; i < n; i++)
            ink.stamp(
              i % 2 ? ['..WWWz'] : ['WWWz..'],
              Math.round(hip[0] + x + sway(i / 7)),
              by + 6 + i * 1.5,
            );
      });
    if (this.has('gourd'))
      raise(1, (ink) => {
        const g: Pt = [hip[0] - waist - 1 + sway(0.5), hip[1] + 6];
        ink.limb([hip[0] - waist + 1, by + 1], g, 0.5, OBI);
        ink.blob(g[0], g[1] + 3.6, 2.9, 2.8, ['Y', 'w', 'x']);
        ink.blob(g[0], g[1], 1.8, 1.7, ['Y', 'w', 'x']);
      });
    if (this.has('charms'))
      raise(1, (ink) => {
        for (const [x, y] of [
          [-6, 5],
          [5, 6],
          [-4, 10],
        ] as const)
          ink.stamp(
            ['WWW', 'W~z', 'W!z', 'W~z', 'zzd'],
            Math.round(hip[0] + x + sway(0.5)),
            Math.round(hip[1] + y - (y > 8 ? -1 : 0)),
          );
      });
    if (this.has('moss'))
      raise(1, (ink) => {
        for (const [x, y, r] of [
          [-6, 0, 2.6],
          [-2, 14, 2],
          [5, 3, 1.6],
        ] as const)
          ink.blob(cx + x, cy + y, r + 1, r * 0.7, ['A', 'B', 'C']);
        ink.limb([cx + 1, cy + 3], [cx - 2, cy + 8], 0.4, ['o', 'o', 'o']);
        ink.limb([cx - 2, cy + 8], [cx, cy + 12], 0.4, ['o', 'o', 'o']);
      });

    // The scarf's knot, then the head.
    if (this.has('scarf')) raise(1, (ink) => ink.limb([cx - 5, cy], [cx + 4, cy + 0.5], 2.2, TEAM));
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 6 + hx + Math.round(stoop / 2) + (sumo ? 1 : 0);
    const headY = cy - 11 + hy + Math.round(stoop / 3);
    const put = (ink: Ink, w: Worn): void => ink.stamp(w.rows, headX + w.at[0], headY + w.at[1]);
    raise(2, (ink) => {
      ink.stamp(DYNASTY_FACES[k.face], headX, headY);
      if (k.gear) put(ink, DYNASTY_GEAR[k.gear]);
      if (k.beard) put(ink, DYNASTY_BEARDS[k.beard]);
    });

    // Arms and what they hold.
    const span = GRIP[k.weapon];
    const turn = (p.angle * Math.PI) / 180;
    // A long haft rests in one hand, upright; it takes both to use.
    const carried = k.weapon !== 'odachi' && p.angle >= 0 && p.angle <= 20;
    const offHand: Pt =
      span !== undefined && !carried
        ? [hand[0] - Math.sin(turn) * span, hand[1] + Math.cos(turn) * span]
        : offAt;
    if (inFront)
      raise(1, (ink) => {
        arm(ink, farSh, hand, true);
        wield(ink, hand, p.angle);
        palm(ink, hand, true);
      });
    const guard = (ink: Ink, s: Pt, w: number, dir: 1 | -1): void =>
      // A square of laced plates hung from the shoulder.
      this.lames(
        ink,
        s[1] - 2,
        s[1] + 8 + bulk * 0.6,
        (t) => [s[0] - w / 2 - (dir < 0 ? t * 1.6 : 0), s[0] + w / 2 + (dir > 0 ? t * 1.6 : 0)],
        k.team === 'plates' ? (dir < 0 ? TEAM : FAR_TEAM) : dir < 0 ? ARMOUR : FAR_ARMOUR,
        TRIM,
      );
    if (samurai) raise(1, (ink) => guard(ink, [farSh[0] + 1.5, farSh[1]], 4 + bulk * 0.5, 1));
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      if (k.pair) wield(ink, offHand, p.offAngle ?? 40);
      palm(ink, offHand, false);
    });
    raise(1, (ink) => {
      const [sx, sy] = nearSh;
      if (samurai) {
        guard(ink, [sx - 0.5, sy], 8 + bulk * 0.6, -1);
        ink.limb([sx - 4.5, sy - 2.6], [sx + 3.5, sy - 2.6], 0.6, ['Y', 'Y', 'Z']);
      } else if (sumo) ink.blob(sx + 0.5, sy + 1, 4.6 + bulk * 0.3, 4, SKIN);
      else if (monk) ink.blob(sx + 0.5, sy + 0.5, 3.4, 3, k.team === 'shawl' ? TEAM : SKIN);
      else if (robe && k.team === 'shawl') {
        // The cloth falls over the near arm to the elbow.
        ink.limb([sx, sy + 0.5], [sx - 0.6, sy + 7], 3.9, TEAM);
        ink.limb([sx - 4, sy + 10], [sx + 3, sy + 10], 0.5, TRIM);
      } else ink.blob(sx + 0.5, sy + 0.5, robe ? 3.6 : 3, robe ? 3.2 : 2.7, COAT);
    });

    // Spirits that hang in the air about him.
    if (this.has('foxfire'))
      for (const [i, [x, y]] of (
        [
          [-15, -6],
          [-18, 8],
          [15, -10],
        ] as const
      ).entries())
        over.stamp(PLUME, Math.round(cx + x), Math.round(cy + y + Math.sin(wave + i * 2) * 2));
    if (this.has('embers'))
      for (let i = 0; i < 8; i++) {
        const t = (i * 0.37 + wave / 6.28) % 1;
        over.set(cx - 14 + ((i * 11) % 30), cy + 24 - t * 34, i % 3 ? 'O' : 'K');
      }

    return [...this.add(under, `${id}u`), at('sig_empire_obi', ox, oy), ...this.add(over, `${id}o`)];
  }

  /** The paper fox: flat folds, a crease between each, three tails of foxfire. */
  private fox(p: Pose, id: string): SpritePlacement[] {
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const sink = p.sink ?? 0;
    const lean = p.lean ?? 0;
    const FAR: Tones = ['z', 'd', 'd'];
    const rump: Pt = [21 + dx, 54 + sink];
    const chest: Pt = [37 + dx + lean, 51 + sink * 0.7 - (p.angle < 0 ? 4 : 0)];
    const [hx, hy] = p.head ?? [0, 0];
    const head: Pt = [chest[0] + 7 + hx, chest[1] - 9 + hy];
    // Tails, fanned up behind.
    for (const [i, [a, len]] of (
      [
        [-48, 22],
        [-20, 30],
        [10, 28],
      ] as const
    ).entries()) {
      let from = rump;
      for (let j = 1; j <= 10; j++) {
        const t = j / 10;
        const r = ((a - t * 14 + Math.sin(wave + i + t * 3) * 9 - flow * 7) * Math.PI) / 180;
        const to: Pt = [rump[0] + Math.sin(r) * len * t, rump[1] - Math.cos(r) * len * t];
        under.limb(from, to, 0.8 + Math.sin(t * 2.8) * 2.4, t > 0.76 ? LIGHT : i === 1 ? PAPER : FAR);
        from = to;
      }
    }
    const step = (foot: Pt | undefined): Pt => foot ?? [0, 0];
    const leg = (from: Pt, x: number, foot: Pt, far: boolean): void => {
      const to: Pt = [x + dx + foot[0], FLOOR - 1 + foot[1]];
      const knee = joint(from, to, 8, 9, far ? 1 : -1);
      under.limb(from, knee, 2.6, far ? FAR : PAPER);
      under.limb(knee, to, 1.4, far ? FAR : PAPER);
      under.limb([to[0], to[1]], [to[0] + 2.5, to[1]], 1.1, far ? ['d', 'd', 'd'] : OBI);
    };
    const [near, away] = [step(p.near), step(p.far)];
    leg([rump[0] + 3, rump[1]], 23, away, true);
    leg([chest[0] + 1, chest[1] + 2], 42, near, true);
    leg([rump[0] - 1, rump[1]], 17, near, false);
    // The trunk, creased like a folded sheet.
    under.limb([rump[0], rump[1] - 1], chest, 5.6, PAPER);
    under.blob(rump[0], rump[1], 6, 6, PAPER);
    under.limb([rump[0] + 2, rump[1] - 6], [chest[0] - 4, chest[1] + 5], 0.5, ['d', 'd', 'd']);
    under.limb([rump[0] + 9, rump[1] - 6], [rump[0] + 4, rump[1] + 4], 0.5, ['z', 'z', 'd']);
    // A saddle cloth in the side's colour.
    for (let x = -5; x <= 6; x++) {
      const c = lerp(rump[0], chest[0], 0.5) + x;
      const top = lerp(rump[1], chest[1], 0.5 + x / 18) - 6;
      for (let y = 0; y <= 9; y++)
        under.set(c, top + y, y === 9 || x === -5 || x === 6 ? 'H' : x < -1 ? 'T' : x < 3 ? 'U' : 'V');
    }
    // The forepaw strikes when he does.
    const striking = p.main[0] > 17;
    const paw: Pt = striking ? [chest[0] + 15, chest[1] + 4] : [37 + dx + away[0], FLOOR - 1 + away[1]];
    const elbow = joint([chest[0] - 1, chest[1] + 2], paw, 8.5, 9, -1);
    over.limb([chest[0] - 1, chest[1] + 2], elbow, 2.7, PAPER);
    over.limb(elbow, paw, 1.5, PAPER);
    over.limb(paw, [paw[0] + 2.5, paw[1]], 1.2, OBI);
    if (striking)
      for (const y of [-2, 0, 2])
        over.limb([paw[0] + 2, paw[1] + y], [paw[0] + 5, paw[1] + y + 1], 0.5, ['s', 's', 't']);
    // Neck and head: a long mask, painted.
    over.limb([chest[0] + 1, chest[1] - 3], [head[0] - 2, head[1] + 2], 3.6, PAPER);
    over.stamp(
      [
        '..W.......W....',
        '.WWz.....WWz...',
        '.W~Wz...WW!z...',
        '.W~!WWWWW~!z...',
        '.WWWWWWWWWWz...',
        'WWWW~WWWW~WWz..',
        'WWaaWWWWaaWWz..',
        'WWWaaWWWWaaWzz.',
        'WW~WWWWWWWWWWzo',
        '.W!~WWWWWWWWzz.',
        '..W!WWWzzoooo..',
        '...zzzzzzzz....',
      ],
      Math.round(head[0]) - 6,
      Math.round(head[1]) - 8,
    );
    return [
      ...this.add(under, `${id}u`),
      at('sig_empire_obi', Math.round(chest[0]) - 8, Math.round(chest[1]) - 1),
      ...this.add(over, `${id}o`),
    ];
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'palm' || this.k.body === 'fox') return [];
    const ink = new Ink(W, H, FLOOR);
    if (weapon === 'star') ink.stamp(STAR, 64, FLOOR - 6);
    else {
      const w = weaponAt(weapon, 272, null);
      ink.stamp(w.part.rows, 68 - w.grip[0], FLOOR + 1 - w.part.rows.length);
    }
    return this.add(ink, 'dropped');
  }
}

/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<DynastyWeapon, number>> = {
  kunai: 56,
  knife: 58,
  odachi: 74,
  yari: 78,
  jumonji: 78,
  naginata: 76,
  spade: 74,
  bo: 70,
  palm: 54,
};

function rigOf(k: DynastyUnit, d: Drawer): Rig {
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  return {
    holds: HOLDS[k.weapon],
    style: k.style,
    hover: false,
    armBusy: GRIP[k.weapon] !== undefined || k.pair === true,
    shield: false,
    slashX: REACH[k.weapon] ?? 64,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = at('fallen', 4, FLOOR + 1 - d.fallenRows);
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
export function dynasty(k: DynastyUnit): SpriteDef {
  const lazy = drawnOnce(k.scale ?? 1, { w: W, h: H }, ANCHOR, () => {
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
      offhand: k.pair ? k.weapon : null,
      back: k.cape ? 'cape' : null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour ?? c.garb,
        legs: c.legs ?? 'night',
        garb: c.garb,
        trim: c.trim,
        headwear: c.headwear ?? null,
      },
    },
    keys: keysOf(k),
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
