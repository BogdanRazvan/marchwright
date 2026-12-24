/**
 * The Elves' body builder (spec 0144), drawn from joints (`joints.ts`) like the other faction kits. One body to a
 * line, and the beast that runs with the last:
 *
 *   archer    upright and long legged, hair in the wind, a short cloak
 *   ranger    crouched under a hooded cloak
 *   dancer    on her toes, a blade in each hand, silk trailing from both arms
 *   weaver    a tall narrow robe, living roots wound about it
 *   hunter    bare armed and broad, tusks at his neck, a horn at his hip
 *   stag      the stag of the Wild Hunt
 *
 * One idea grows with the stars: the wild answers. A first star is an elf alone, a second wears the wild's marks,
 * and behind a third stands its spirit. All wear the pointed leaf mantle, in autumn colours (spec 0145). The side's colour is one large cloth.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { ELF_FACES, type ElfFace } from './elfHeads';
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
import { bowPart } from './weapons';

export type ElfWeapon =
  | 'bow'
  | 'leafblade'
  | 'songblade'
  | 'moonsickle'
  | 'fernstaff'
  | 'podstaff'
  | 'rootstaff'
  /** The stag's own. */
  | 'antlers';

export interface ElfUnit {
  readonly unit: string;
  readonly body: 'archer' | 'ranger' | 'dancer' | 'weaver' | 'hunter' | 'stag';
  /** The star: alone, marked by the wild, its spirit behind. */
  readonly wild: 1 | 2 | 3;
  readonly weapon: ElfWeapon;
  readonly face: ElfFace;
  readonly colours: {
    readonly skin: string;
    readonly hair: string;
    /** The main cloth. */
    readonly garb: string;
    /** Leggings and leathers. */
    readonly legs: string;
    /** The wood of bow or staff. */
    readonly haft?: string;
    readonly light: 'gold' | 'ember' | 'frost' | 'magic';
  };
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'ABCD',
  '123',
  'TUVX',
  'LMN',
  'wxy',
  'abc',
  'Wzd',
  'YZ',
  '~!?=',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const LEAF: Tones = ['P', 'Q', 'R'];
const FAR_LEAF: Tones = ['Q', 'R', 'S'];
const GARB: Tones = ['A', 'B', 'C'];
const FAR_GARB: Tones = ['B', 'C', 'D'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LEGS: Tones = ['1', '2', '3'];
const FAR_LEGS: Tones = ['2', '3', '3'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const HAIR: Tones = ['h', 'i', 'j'];
const FAR_HAIR: Tones = ['i', 'j', 'j'];
const LIGHT: Tones = ['a', 'b', 'c'];
const BONE: Tones = ['W', 'z', 'd'];
const GOLD: Tones = ['Y', 'Y', 'Z'];

function keysOf(k: ElfUnit): Record<string, SpriteKey> {
  const c = k.colours;
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    r: { ramp: c.hair, tone: 2 },
    ...group(c.skin, 'klm'),
    ...group(c.hair, 'hij'),
    ...group('sylvan', 'PQRS'),
    ...group(c.garb, 'ABCD'),
    ...group(c.legs, '123'),
    ...group('team', 'TUVX'),
    // Pale as birch bark: brown leather is the Bramble Pact's bark (spec 0145).
    ...group('cloth', 'LMN'),
    ...group(c.haft ?? 'wood', 'wxy'),
    ...group('linen', 'Wzd'),
    ...group('steel', 'stuv'),
    ...group('gold', 'GH'),
    ...group('gold', 'YZ'),
    ...group(c.light, 'abc'),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

const CASTER: Record<Beat, Hold> = {
  rest: { main: [14, 13], off: [-7, 14], angle: 5 },
  up: { main: [13, 2], off: [-14, 1], angle: 2 },
  fwd: { main: [15, 4], off: [-12, 6], angle: 34 },
  strike: { main: [16, 5], off: [-12, 8], angle: 54 },
};
const HOLDS: Record<ElfUnit['body'], Record<Beat, Hold>> = {
  archer: {
    rest: { main: [13, 11], off: [-5, 15], angle: 10 },
    up: { main: [15, 4], off: [9, 5], angle: 4 },
    fwd: { main: [17, 2], off: [0, 1], angle: 0, drawn: true },
    strike: { main: [17, 2], off: [-5, -1], angle: 0 },
  },
  // Always half drawn, the bow held low.
  ranger: {
    rest: { main: [15, 9], off: [5, 9], angle: 38, drawn: true },
    up: { main: [15, 5], off: [6, 6], angle: 14, drawn: true },
    fwd: { main: [17, 3], off: [0, 3], angle: 2, drawn: true },
    strike: { main: [17, 3], off: [-5, 2], angle: 0 },
  },
  hunter: {
    rest: { main: [15, 11], off: [-7, 16], angle: 6 },
    up: { main: [15, 2], off: [9, 4], angle: -8 },
    fwd: { main: [18, 1], off: [-1, 0], angle: -6, drawn: true },
    strike: { main: [18, 1], off: [-8, -2], angle: -4 },
  },
  dancer: {
    rest: { main: [15, 4], off: [-13, 6], angle: 30, offAngle: -118 },
    up: { main: [11, -7], off: [-8, -3], angle: -20, offAngle: -12 },
    fwd: { main: [17, 2], off: [-12, 2], angle: 70, offAngle: -70 },
    strike: { main: [18, 8], off: [10, 0], angle: 110, offAngle: 50 },
  },
  weaver: CASTER,
  stag: {
    rest: { main: [0, 0], angle: 0 },
    up: { main: [0, -4], angle: -20 },
    fwd: { main: [4, 0], angle: 40 },
    strike: { main: [8, 6], angle: 90 },
  },
};

/** Bows by length and turn, each drawn once. */
const bows = new Map<string, ReturnType<typeof bowPart>>();
function bowAt(length: number, angle: number, draw: Pt | null): ReturnType<typeof bowPart> {
  const id = `elfbow${length}@${angle}:${draw?.join(',') ?? ''}`;
  let b = bows.get(id);
  if (!b) {
    b = bowPart(length, angle, id, draw);
    bows.set(id, b);
  }
  return b;
}

/** One unit's drawing hand: every pose becomes the layer under the mantle, the mantle, and the layer over it. */
class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  private readonly long: number;

  constructor(private readonly k: ElfUnit) {
    this.long = (k.body === 'hunter' ? 36 : k.body === 'ranger' ? 31 : 32) + k.wild * 2;
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ['PQ........s.', '.wwwwwwwwsst', 'PQ........t.'] },
      SIGNATURE_PARTS['sig_elf_leaves'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    this.parts.set('fallen', this.fallen());
  }

  /** A lock, a ribbon or a root along `path`, `r0` wide at its start and `r1` at its end. */
  private strand(ink: Ink, path: (t: number) => Pt, r0: number, r1: number, t: Tones, steps = 18): void {
    let from = path(0);
    for (let i = 1; i <= steps; i++) {
      const to = path(i / steps);
      ink.limb(from, to, lerp(r0, r1, i / steps), t);
      from = to;
    }
  }

  private feather(ink: Ink, a: Pt, b: Pt, wide: number, t: Tones): void {
    ink.leaf(a, b, wide, t);
    ink.limb([lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)], b, 0.7, ['o', 'o', 'o']);
  }

  /** What is left on the ground: the elf on his side under his cloak, a sapling already growing by him. */
  private fallen(): SpritePart {
    const { k } = this;
    const ink = new Ink(60, 40, 37);
    if (k.body === 'stag') {
      ink.limb([12, 31], [32, 31], 5.6, GARB);
      ink.limb([13, 29], [25, 28], 4, TEAM);
      for (const x of [10, 15, 28, 33]) ink.limb([x, 34], [x + 9, 36.4], 1, FAR_GARB);
      ink.limb([33, 30], [41, 33], 3.2, GARB);
      ink.limb([41, 33], [48, 35.4], 2.2, GARB);
      ink.set(50, 35, 'o');
      for (const [x, y] of [
        [36, 18],
        [43, 20],
        [48, 25],
      ] as const)
        ink.limb([40, 30], [x, y], 0.7, BONE);
      ink.limb([42, 24], [46, 19], 0.6, BONE);
    } else {
      const bare = k.body === 'hunter' ? SKIN : GARB;
      ink.limb([6, 33], [16, 32], 1.9, FAR_LEGS);
      ink.limb([5, 35.5], [16, 34.5], 2, LEGS);
      ink.limb([4, 34], [4, 36], 1.5, LEATHER);
      ink.limb([16, 33], [27, 32], 4, k.body === 'weaver' ? TEAM : bare);
      ink.limb([10, 33.5], [26, 31.5], 3.2, TEAM);
      ink.limb([25, 36], [16, 36.4], 1.4, SKIN);
      const face = ELF_FACES[k.face];
      ink.limb([33, 28], [45, 36], 2.4, k.body === 'ranger' ? GARB : HAIR);
      ink.stamp(face, 28, 38 - face.length);
      ink.leaf([30, 31], [25, 23], 1.6, SKIN);
      if (k.body === 'ranger') ink.limb([30, 25], [39, 26], 1.9, GARB);
    }
    // The forest takes back its own.
    const stem = 18 - k.wild * 2;
    ink.limb([14, 31], [13, stem + 6], 0.6, LEAF);
    ink.leaf([13, stem + 9], [7, stem + 5], 1.7, LEAF);
    ink.leaf([13, stem + 7], [19, stem + 2], 1.8, LEAF);
    ink.leaf([13, stem + 6], [12, stem], 1.6, k.wild === 3 ? LIGHT : LEAF);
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
      body = this.k.body === 'stag' ? this.stag(p, id) : this.body(p, id);
      this.seen.set(key, body);
    }
    return [...body, ...fx];
  }

  /** What stands behind a third star. */
  private spirit(ink: Ink, chest: Pt, mid: Pt, wave: number, flow: number, aim: boolean): void {
    const { k } = this;
    const [cx, cy] = chest;
    if (k.body === 'archer') {
      // A fan of arrows made of storm, waiting for the string.
      const [a0, a1] = [-1.75, 1.05];
      const on = (a: number, r: number): Pt => [
        cx - 2 + Math.sin(a) * r * 1.16,
        cy + 1 - Math.cos(a) * r * 0.97,
      ];
      for (let i = 0; i < 8; i++) {
        const a = lerp(a0, a1, i / 7) - flow * 0.04 + Math.sin(wave + i) * 0.03;
        const r1 = 23.6 + (aim ? 1 : 0);
        const tip = on(a, r1);
        ink.limb(on(a, 9), tip, 0.8, ['a', 'a', 'b']);
        for (const s of [-1, 1]) ink.limb(tip, on(a + s * 0.12, r1 - 4), 0.8, ['W', 'a', 'b']);
      }
      // Lightning runs from one to the next.
      let from: Pt | null = null;
      for (let i = 0; i <= 14; i++) {
        const to = on(lerp(a0, a1, i / 14), 16.5 + (i % 2 ? 2 : -2) * Math.cos(wave));
        if (from) ink.limb(from, to, 0.5, ['Y', 'Y', 'Y']);
        from = to;
      }
    } else if (k.body === 'ranger') {
      // The ghost of a wolf at his shoulder.
      const x = Math.round(cx - 25 + Math.sin(wave) * 0.8);
      const y = Math.round(cy - 8);
      ink.limb([x + 9, y + 16], [x + 12, FLOOR - 7], 5.6, LIGHT);
      ink.limb([x + 13, y + 20], [x + 26, FLOOR - 12], 6, LIGHT);
      for (const [dx, h] of [
        [6, 0],
        [11, 1],
        [16, 0],
      ] as const)
        this.strand(
          ink,
          (t) => [x + dx - t * 2 + Math.sin(t * 5 + wave) * 1.2, FLOOR - 12 + t * (10 - h)],
          2.6,
          0.6,
          ['b', 'b', 'c'],
          8,
        );
      ink.stamp(
        [
          '...a......a......',
          '..aab....aab.....',
          '..abba..aabb.....',
          '..aabaaaaabb.....',
          '.aaaaaaaaaabb....',
          '.aaaooaaaaoobb...',
          'aaaaWoaaaaWobb...',
          'aaaaaaaaaaaaabb..',
          'aabaaaaaaaaaaabb.',
          'aabbaaaaaaaaaaooo',
          'abbbbaaWaWaWabob.',
          'abbbbboooooooo...',
          'aabbbbbWbWbbb....',
          '.aabbbbbbbb......',
        ],
        x - 1,
        y,
      );
    } else if (k.body === 'dancer') {
      // The full moon, risen behind her.
      const [mx, my, r] = [mid[0] - 1, mid[1] + 5, 17];
      ink.blob(mx, my, r, r, ['W', 'W', 'z']);
      for (let a = 0; a < 6.28; a += 0.05)
        ink.set(mx + Math.cos(a) * r, my + Math.sin(a) * r, a > 2.4 && a < 5.4 ? 'a' : 'b');
      for (const [x, y, q] of [
        [-9, -6, 3],
        [9, -9, 2.2],
        [11, 3, 2.6],
        [-11, 5, 2],
        [-3, -13, 1.6],
      ] as const)
        ink.blob(mx + x, my + y, q, q * 0.85, ['z', 'z', 'd']);
    } else if (k.body === 'weaver') {
      // Two roots older than the wood, each ending in a jaw of leaves.
      for (const s of [-1, 1] as const) {
        const nod = Math.sin(wave + s) * 1.2;
        const reach = s < 0 ? 17 : 14;
        const path = (t: number): Pt => [
          cx + s * (4 + Math.sin(t * 2.5) * reach) - flow * t * 2,
          lerp(FLOOR - 6, cy - 9 + (s < 0 ? 0 : -3) + nod, t),
        ];
        this.strand(ink, path, 3.4, 2, s < 0 ? LEAF : FAR_LEAF);
        for (const t of [0.35, 0.55, 0.75]) {
          const q = path(t);
          ink.leaf(q, [q[0] + s * 7, q[1] - 3], 1.6, s < 0 ? LEAF : FAR_LEAF);
        }
        const h = path(1);
        const gape = aim ? 5.5 : 3.6;
        for (const j of [-1, 1]) {
          const tip: Pt = [h[0] + s * 9.5, h[1] - 3 + j * gape];
          ink.leaf([h[0] - s, h[1] - 2], tip, 3.6, j < 0 ? LEAF : FAR_LEAF);
          ink.limb([h[0] + s * 1.5, h[1] - 2.4 + j], [tip[0] - s * 2, tip[1] - j * 1.4], 0.8, [
            'a',
            'b',
            'b',
          ]);
          for (const f of [0.45, 0.7, 0.95])
            ink.set(lerp(h[0], tip[0], f), lerp(h[1] - 2, tip[1], f) - j * 2, 'W');
        }
      }
    }
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { wild } = k;
    const is = (b: ElfUnit['body']): boolean => k.body === b;
    const [archer, ranger, dancer, weaver, hunter] = [
      is('archer'),
      is('ranger'),
      is('dancer'),
      is('weaver'),
      is('hunter'),
    ];
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const stoop = ranger ? 5 - wild : 0;
    const low = ranger ? 3 - wild * 0.5 : dancer ? -2 : archer ? -2 : hunter ? -1 : 0;
    const hip: Pt = [25 + dx, 53 + low + (p.sink ?? 0)];
    const long = ranger ? 12 : hunter ? 14 : 13;
    const chest: Pt = [hip[0] + (p.lean ?? 0) + stoop, hip[1] - long];
    const wide = hunter ? 6.6 + wild * 0.5 : ranger ? 5.6 : weaver ? 5 + wild * 0.3 : 4.8;
    const waist = hunter ? 5 : weaver ? 4.2 : 3.5;
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 2];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 2];
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 6 + hx + Math.round(stoop / 2);
    const headY = cy - 12 + hy + Math.round(stoop / 3);
    /** The middle of the face. */
    const mid: Pt = [headX + 6, headY + 5];
    const aim = p.main[0] >= 17;

    // ---- Behind.
    if (wild === 3) this.spirit(under, chest, mid, wave, flow, aim);
    if (ranger || hunter) {
      // A cloak to the ground: whole, then torn by the hunt, then a lord's.
      const hem = FLOOR - 2 - flow * 1.6;
      const spread = hunter ? 3 + wild * 2.4 : 9;
      under.pleats(
        cy,
        hem - (hunter && wild === 1 ? 14 : 0),
        (t) => [
          cx - wide - 1 - t * spread - flow * 3 * t + sway(t),
          cx + wide - 1 - t * (ranger ? 3 : 0) - flow * 3 * t + sway(t),
        ],
        'TUVX',
        wave,
      );
      // Its edge is cut into leaves.
      for (let i = 0; i < 6; i++) {
        const x = lerp(cx - wide - spread, cx + wide - 4, i / 5) - flow * 3 + sway(1);
        const y = hem - (hunter && wild === 1 ? 14 : 0);
        under.leaf([x, y - 4], [x - 1, y + 2], 1.9, i > 3 ? FAR_LEAF : LEAF);
      }
    }
    if (archer) {
      // A short cloak that the wind never lets go of; longer with each star.
      const len = 13 + wild * 4;
      for (let i = 4; i >= 0; i--) {
        const a = lerp(-2.95, -2.0 - wild * 0.12, i / 4) - flow * 0.08;
        const way = (t: number): Pt => [
          cx - 3 + Math.sin(a) * len * t,
          cy + 2 - Math.cos(a) * len * t + Math.sin(t * 4 - wave + i * 0.5) * 1.5 * t,
        ];
        this.strand(under, way, 3, 2, i % 2 ? FAR_TEAM : TEAM, 12);
      }
    }
    if (archer || dancer || (weaver && wild < 3)) {
      // Hair to the waist: gathered in a tail, or loose.
      const len = archer ? 17 + wild * 2 : dancer ? 16 + wild * 3 : 15;
      const wind = archer ? 0.75 + wild * 0.12 : dancer ? 0.8 : 0.25;
      for (let i = 0; i < 3 + (wild > 1 ? 1 : 0); i++)
        this.strand(
          under,
          (t) => [
            mid[0] - 4 - Math.sin(t * 1.5) * len * (wind - i * 0.12) - flow * t * 2.4,
            mid[1] - 4 + i * 1.6 + t * t * len * (0.55 + i * 0.16) + Math.sin(t * 5 - wave + i) * 1.5 * t,
          ],
          2.2,
          0.7,
          i % 2 ? FAR_HAIR : HAIR,
          14,
        );
    }
    if (dancer)
      // Half a skirt of silk from her belt, flung out as she turns.
      for (const [i, [x, y]] of (
        [
          [-15, 5],
          [-14, 10],
          [-10, 14],
        ] as const
      ).entries())
        under.leaf(
          [hip[0] - 1, hip[1]],
          [hip[0] + x - wild * 0.8 - flow * 1.5, hip[1] + y + Math.sin(wave + i) * 1.4 - flow],
          3.2,
          i === 1 ? LEAF : FAR_LEAF,
        );

    // ---- Arms.
    const palm = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      ink.stamp(
        [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
        Math.round(h[0]) - 1,
        Math.round(h[1]) - 1,
      );
    };
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const elbow = joint(from, to, 8.8, 8.8, 1);
      const wrist: Pt = [lerp(elbow[0], to[0], 0.85), lerp(elbow[1], to[1], 0.85)];
      const cuff: Pt = [lerp(elbow[0], to[0], 0.3), lerp(elbow[1], to[1], 0.3)];
      const skin = far ? FAR_SKIN : SKIN;
      if (weaver) {
        // A close sleeve that falls open at the wrist in one long point.
        const t = far ? FAR_GARB : GARB;
        ink.limb(from, elbow, 2.3, t);
        ink.limb(elbow, wrist, 2.1, t);
        ink.leaf(cuff, [wrist[0] - 2 - flow + sway(0.5), wrist[1] + 11], 2.4, far ? FAR_TEAM : TEAM);
        ink.limb([wrist[0], wrist[1] - 1.8], [wrist[0], wrist[1] + 1.8], 0.6, GOLD);
        return;
      }
      const thick = hunter ? 2.7 : 1.7;
      const bare = hunter || dancer;
      ink.limb(from, elbow, thick, bare ? skin : far ? FAR_GARB : GARB);
      ink.limb(elbow, to, thick - 0.3, bare ? skin : far ? FAR_GARB : GARB);
      ink.limb(cuff, wrist, thick + 0.4, far ? FAR_LEATHER : LEATHER);
      ink.set(cuff[0], cuff[1], 'Y');
      if (hunter) {
        // Paint on the upper arm.
        const m: Pt = [lerp(from[0], elbow[0], 0.6), lerp(from[1], elbow[1], 0.6)];
        ink.limb([m[0] - 2, m[1]], [m[0] + 2, m[1] + 0.6], 0.5, LEAF);
      }
      if (dancer && !far)
        this.strand(
          ink,
          (t) => [elbow[0] - t * 7 - flow * t * 2, elbow[1] + 1 + t * 10 + Math.sin(t * 5 - wave) * 1.4],
          0.9,
          1.7,
          TEAM,
          10,
        );
    };
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-6, 12]);
    const wield = (ink: Ink, to: Pt, angle: number): void => {
      if (k.weapon !== 'bow') {
        const w = weaponAt(k.weapon as Exclude<ElfWeapon, 'antlers' | 'bow'>, angle, null);
        ink.stamp(w.part.rows, Math.round(to[0]) - w.grip[0], Math.round(to[1]) - w.grip[1]);
        return;
      }
      const pulled: Pt | null = p.drawn
        ? [Math.round(offHand[0] - hand[0]), Math.round(offHand[1] - hand[1])]
        : null;
      const w = bowAt(this.long, angle, pulled);
      ink.stamp(w.part.rows, Math.round(to[0]) - w.grip[0], Math.round(to[1]) - w.grip[1]);
      // An elven bow curls forward again at its tips.
      const a = (angle * Math.PI) / 180;
      for (const s of [-1, 1]) {
        const u = (this.long / 2) * s;
        const tip: Pt = [to[0] + Math.sin(a) * u, to[1] - Math.cos(a) * u];
        const out: Pt = [Math.cos(a), Math.sin(a)];
        const end: Pt = [
          tip[0] + out[0] * 3 + Math.sin(a) * 1.6 * s,
          tip[1] + out[1] * 3 - Math.cos(a) * 1.6 * s,
        ];
        ink.limb(tip, end, 0.7, ['w', 'w', 'x']);
        if (hunter && wild > 1) {
          // Antler, with its prongs.
          const m: Pt = [
            to[0] + Math.sin(a) * u * 0.6 + out[0] * 3,
            to[1] - Math.cos(a) * u * 0.6 + out[1] * 3,
          ];
          ink.limb(
            m,
            [m[0] + out[0] * 4 + Math.sin(a) * 2 * s, m[1] + out[1] * 4 - Math.cos(a) * 2 * s],
            0.7,
            ['w', 'w', 'x'],
          );
        }
        if (wild === 3) ink.set(end[0], end[1], 'a');
      }
      if (archer && wild === 2) this.feather(ink, [to[0] - 1, to[1] - 10], [to[0] - 6, to[1] - 5], 1.3, BONE);
      if (archer && wild === 3 && pulled)
        // The shot is lightning.
        ink.limb(offHand, [to[0] + 9, to[1]], 0.8, ['W', 'a', 'a']);
    };
    const inFront = p.main[0] >= 12;
    if (!inFront) {
      arm(under, farSh, hand, true);
      wield(under, hand, p.angle);
      palm(under, hand, true);
    }

    // ---- Legs.
    const nearFoot = add([(ranger ? 16 : hunter ? 18 : dancer ? 23 : 20) + dx, FLOOR - 1], p.near ?? [0, 0]);
    const lift = dancer && !p.far && (p.sink ?? 0) < 2 ? [2, -7] : [0, 0];
    const farFoot = add(
      add([(ranger ? 32 : hunter ? 30 : 28) + dx, FLOOR - 1], p.far ?? [0, 0]),
      lift as unknown as Pt,
    );
    if (!weaver)
      for (const [side, foot, far] of [
        [1, farFoot, true],
        [-1, nearFoot, false],
      ] as const) {
        const from = add(hip, [side * 2.4, 1]);
        const span = Math.hypot(foot[0] - from[0], foot[1] - from[1]) / 2;
        const reach = Math.max(9, Math.min(span + 0.3, 11));
        const knee = joint(from, foot, reach, reach, -1);
        const cloth = dancer ? (far ? FAR_TEAM : TEAM) : far ? FAR_LEGS : LEGS;
        if (dancer) {
          // Wide silk trousers caught at the ankle.
          under.limb(from, knee, 3.2, cloth);
          under.blob(lerp(knee[0], foot[0], 0.35), lerp(knee[1], foot[1], 0.35), 3, 3.4, cloth);
          under.limb(
            [lerp(knee[0], foot[0], 0.6), lerp(knee[1], foot[1], 0.6)],
            foot,
            1.2,
            far ? FAR_SKIN : SKIN,
          );
          under.limb([foot[0] - 0.4, foot[1] - 2.4], [foot[0] + 0.6, foot[1] - 2.4], 1, GOLD);
          // On her toes.
          under.limb(foot, [foot[0] + 2, foot[1] + 0.6], 0.9, far ? FAR_SKIN : SKIN);
          continue;
        }
        under.limb(from, knee, hunter ? 2.9 : 2.3, cloth);
        under.limb(knee, foot, 1.8, cloth);
        // Boots over the knee, folded down.
        const top: Pt = archer
          ? [lerp(knee[0], from[0], 0.25), lerp(knee[1], from[1], 0.25)]
          : [lerp(knee[0], foot[0], 0.25), lerp(knee[1], foot[1], 0.25)];
        under.limb(top, foot, archer ? 2 : 2.2, far ? FAR_LEATHER : LEATHER);
        under.limb([top[0] - 2, top[1]], [top[0] + 2, top[1]], 0.8, far ? FAR_LEAF : LEAF);
        under.limb([foot[0] - 1, foot[1]], [foot[0] + 3.6, foot[1]], 1.1, far ? FAR_LEATHER : LEATHER);
        under.set(foot[0] + 4.6, foot[1] - 1, far ? 'M' : 'L');
      }

    // ---- The trunk.
    const flank = (t: number): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const half = lerp(wide - 0.5, waist, Math.min(1, t * 1.3));
      return [m - half, m + half - 1];
    };
    if (weaver) {
      const left = Math.min(nearFoot[0], farFoot[0]) - (20 + dx);
      const right = Math.max(nearFoot[0], farFoot[0]) - (28 + dx);
      const skirt = (t: number): Pt => {
        const m = hip[0] + t * 0.5 - flow * t * 2 + sway(t);
        return [m - 4.4 - t * (2.6 + wild * 0.7) + left * t, m + 4.4 + t * (2.6 + wild * 0.7) + right * t];
      };
      under.form(chest[1], hip[1] + 1, flank, GARB);
      under.pleats(hip[1] - 2, FLOOR, skirt, 'ABCD', wave);
      // An open coat in the side's colour over the robe, split up the front.
      for (const s of [-1, 1])
        under.pleats(
          hip[1] - 1,
          FLOOR - 3,
          (t) => {
            const [l, r] = skirt(t);
            return s < 0 ? [l - 1, lerp(l, r, 0.34) - t * 0.5] : [lerp(l, r, 0.7) + t * 0.5, r + 1];
          },
          'TUVX',
          wave,
        );
      // The root that climbs him, in leaf.
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const y = lerp(FLOOR - 1, cy + 3, t);
        const [l, r] = y > hip[1] ? skirt((y - hip[1]) / (FLOOR - hip[1])) : flank((y - chest[1]) / long);
        const u = Math.sin(t * (7 + wild * 2));
        if (Math.cos(t * (7 + wild * 2)) < -0.25) continue;
        const x = lerp(l, r, 0.5 + u * 0.46);
        under.blob(x, y, 1 + wild * 0.2, 0.9, BONE.map((_, q) => LEAF[q]) as unknown as Tones);
        if (i % 5 === 2) under.leaf([x, y], [x + (u > 0 ? 4 : -4), y - 2.5], 1.2, LEAF);
      }
      under.limb([hip[0] - 3.6, hip[1] - 1], [hip[0] + 2.8, hip[1] - 1], 0.8, GOLD);
    } else {
      under.form(chest[1], hip[1] + 1, flank, hunter ? SKIN : GARB);
      if (dancer) {
        // A bare waist between the bodice and the belt.
        under.form(chest[1] + 7, hip[1] - 1, (t) => flank(0.55 + t * 0.4), SKIN);
        under.limb([hip[0] - 4, hip[1]], [hip[0] + 3, hip[1]], 1.2, GOLD);
        for (const x of [-3, 0, 3]) under.set(hip[0] + x, hip[1] + 2, 'Z');
        under.leaf([hip[0], hip[1]], [hip[0] - flow + sway(1), hip[1] + 11], 2.6, GARB);
      }
      if (archer || ranger) {
        // A tunic of long leaves, belted.
        const n = 5;
        for (const back of [true, false])
          for (let i = 0; i < n - (back ? 0 : 1); i++) {
            const f = (i / (n - (back ? 1 : 2))) * 2 - 1;
            under.leaf(
              [hip[0] + f * 3, hip[1] - 1],
              [
                hip[0] + f * (6 + wild * 0.4) - flow * 1.5 + sway(0.7),
                hip[1] + 9 - Math.abs(f) * 1.5 - (back ? 0 : 1),
              ],
              2.2,
              back ? FAR_GARB : i % 2 ? LEAF : GARB,
            );
          }
        under.limb([hip[0] - 3.4, hip[1] - 1], [hip[0] + 2.6, hip[1] - 1], 0.9, LEATHER);
        under.set(hip[0], hip[1] - 1, 'Y');
        under.limb([cx, cy + 2], [cx + 1, hip[1] - 3], 0.4, ['D', 'D', 'D']);
      }
      if (hunter) {
        // Hard muscle under one strap, and a kilt of hide and leaves.
        for (const [x, w] of [
          [-3.4, 3],
          [3, 2.8],
        ] as const)
          for (let a = 0.3; a < 2.9; a += 0.14)
            under.set(cx + x + Math.cos(a) * w, cy + 5 + Math.sin(a) * 1.8, 'm');
        under.limb([cx, cy + 8], [cx + 0.5, cy + 12], 0.4, ['m', 'm', 'm']);
        under.limb([cx - 5, cy + 1], [hip[0] + 4, hip[1] - 2], 1.1, LEATHER);
        under.pleats(
          hip[1],
          hip[1] + 8 + wild,
          (t) => [hip[0] - 5 - t * 2 - flow * t + sway(t), hip[0] + 5 + t * 1.6 - flow * t + sway(t)],
          'TUVX',
          wave,
        );
        for (const x of [-4, 0, 4])
          under.leaf([hip[0] + x, hip[1]], [hip[0] + x * 1.3 - flow + sway(0.6), hip[1] + 7], 1.8, LEAF);
        under.limb([hip[0] - 5, hip[1]], [hip[0] + 4, hip[1]], 1.1, LEATHER);
        // The horn.
        this.strand(under, (t) => [hip[0] + 7 - Math.sin(t * 2) * 4, hip[1] + 2 + t * 8], 2.3, 0.7, BONE, 8);
        under.set(hip[0] + 6, hip[1] + 3, 'Y');
      }
    }

    // ---- The leaf mantle, and all that lies over it.
    const mantle = SIGNATURE_PARTS['sig_elf_leaves']?.rows ?? [];
    const gx = cx - 10;
    const gy = Math.min(cy - 1, FLOOR + 1 - mantle.length);
    const beneath = (x: number, y: number): string => {
      const mark = mantle[y - gy]?.[x - gx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    if (hunter)
      raise(1, (ink) => {
        // Tusks on a cord.
        for (const x of [-4, -1.4, 1.4, 4])
          ink.limb(
            [cx + x, cy + 4 - Math.abs(x) * 0.4],
            [cx + x * 0.9, cy + 7.4 - Math.abs(x) * 0.5],
            0.6,
            BONE,
          );
      });
    raise(2, (ink) => {
      if (!ranger) {
        // The far ear, then the face; the near ear lies over the hair.
        ink.leaf([mid[0] + 4, mid[1] + 1], [mid[0] + 8.6, mid[1] - 3], 1.1, FAR_SKIN);
      }
      ink.stamp(ELF_FACES[k.face], headX, headY);
      this.hair(ink, mid, wave, flow);
      if (!ranger) ink.leaf([mid[0] - 4, mid[1] + 2], [mid[0] - 11.5, mid[1] - 4 + sway(0.3)], 1.4, SKIN);
    });

    if (inFront)
      raise(1, (ink) => {
        arm(ink, farSh, hand, true);
        wield(ink, hand, p.angle);
        palm(ink, hand, true);
      });
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      if (dancer) wield(ink, offHand, p.offAngle ?? 40);
      palm(ink, offHand, false);
    });
    raise(1, (ink) => {
      const [sx, sy] = nearSh;
      if (ranger)
        // The cloak falls over the near shoulder to the hip.
        ink.pleats(
          sy - 2,
          sy + 17,
          (t) => [sx - 3 - t * 6 - flow * 2 * t + sway(t), sx + 3.6 - t * 2.4 - flow * 2 * t + sway(t)],
          'TUVX',
          wave,
        );
      if (hunter && wild > 1) {
        // A boar's skull for a shoulder guard, its tusks up.
        ink.blob(sx - 1, sy, 5, 3.8, BONE);
        ink.limb([sx - 5, sy + 1], [sx - 8, sy + 3], 1.8, BONE);
        ink.blob(sx - 2.5, sy, 1.2, 1, ['o', 'o', 'o']);
        for (const x of [-9, -5])
          this.strand(ink, (t) => [sx + x - Math.sin(t * 2) * 2, sy + 2 - t * 7], 1, 0.4, ['W', 'W', 'z'], 6);
      } else if (ranger && wild === 2) {
        // Crow's feathers.
        for (const [x, y] of [
          [-8, 3],
          [-7, 7],
          [-3, 8],
        ] as const)
          ink.leaf([sx + 1, sy - 1], [sx + x, sy + y], 1.8, ['3', '3', 'o']);
      } else if (archer && wild > 1)
        for (const [x, y] of [
          [-8, 1],
          [-7, 5],
          [-3, 7],
        ] as const)
          this.feather(ink, [sx + 1, sy - 1], [sx + x, sy + y], 1.8, BONE);
      else
        for (const [x, y] of [
          [-6, 3],
          [-3, 6],
        ] as const)
          ink.leaf([sx + 1, sy - 1], [sx + x, sy + y], 1.9, LEAF);
    });

    // ---- On the air.
    if (archer && wild === 2)
      // The gale she runs with: three curls of wind.
      for (const [x, y, r] of [
        [-15, 14, 3.4],
        [13, 19, 3],
        [-10, 27, 2.6],
      ] as const)
        for (let a = 0; a < 4.4; a += 0.2) {
          const q = r * (1 - a / 7);
          const [px, py] = [
            Math.round(cx + x + Math.cos(a + wave * 0.5) * q),
            Math.round(cy + y + Math.sin(a + wave * 0.5) * q),
          ];
          if (!over.get(px, py)) over.set(px, py, a < 2 ? 'a' : 'b');
        }
    if (weaver && wild > 1)
      for (let i = 0; i < 4 + wild; i++) {
        // Spores.
        const t = (i * 0.29 + wave / 6.28) % 1;
        over.set(cx - 14 + ((i * 11) % 30) + Math.sin(t * 6) * 2, cy + 22 - t * 30, i % 2 ? 'a' : 'b');
      }

    return [...this.add(under, `${id}u`), at('sig_elf_leaves', gx, gy), ...this.add(over, `${id}o`)];
  }

  /** Hair, hoods and crowns. */
  private hair(ink: Ink, mid: Pt, wave: number, flow: number): void {
    const { k } = this;
    const { wild } = k;
    const [x, y] = mid;
    const cap = (t: Tones): void => {
      ink.blob(x - 0.8, y - 4.4, 6.8, 3.2, t);
      ink.limb([x - 5.8, y - 3], [x - 5.6, y + 3], 1.3, t);
    };
    if (k.body === 'archer') {
      cap(HAIR);
      ink.limb([x - 6, y - 3], [x + 5.4, y - 3], 0.6, wild === 1 ? LEAF : GOLD);
      if (wild === 1) ink.leaf([x + 1, y - 3], [x + 2, y - 8], 1.3, LEAF);
      else if (wild === 2)
        for (const [a, l] of [
          [-1.1, 12],
          [-0.7, 13],
        ] as const)
          this.feather(ink, [x - 4, y - 4], [x - 4 + Math.sin(a) * l, y - 4 - Math.cos(a) * l], 1.6, BONE);
      else
        // A diadem of hawk's feathers in gold.
        for (const a of [-0.8, 0, 0.8])
          ink.leaf([x + a * 4, y - 4], [x + a * 7, y - (a ? 9 : 11)], 1.2, GOLD);
    } else if (k.body === 'ranger') {
      const hood = wild === 3 ? BONE : wild === 2 ? LEGS : LEAF;
      const far: Tones = wild === 3 ? ['z', 'd', 'd'] : wild === 2 ? FAR_LEGS : FAR_LEAF;
      // A deep hood, its point blown back.
      ink.blob(x - 1, y - 4, 7.8, 3.6, hood);
      ink.limb([x - 6.6, y - 3], [x - 5.6, y + 7], 1.8, hood);
      ink.limb([x + 5.6, y - 3], [x + 5.4, y + 4], 0.8, far);
      ink.leaf([x - 3, y - 5], [x - 14 - flow, y - 5 + Math.sin(wave) * 0.8], 3, hood);
      if (wild === 2)
        for (const a of [-0.9, -0.4, 0.1])
          ink.leaf([x - 2, y - 6], [x - 2 + Math.sin(a) * 9, y - 6 - Math.cos(a) * 8], 1.3, ['3', '3', 'o']);
      if (wild === 3) {
        // A wolf's ears sewn on.
        for (const s of [-1, 1]) ink.leaf([x + s * 4, y - 5], [x + s * 5.4, y - 13], 2, s < 0 ? hood : far);
      }
    } else if (k.body === 'dancer') {
      cap(HAIR);
      if (wild === 1) {
        ink.blob(x - 4, y - 7, 3, 2.6, HAIR);
        ink.limb([x - 6, y - 5.4], [x - 2, y - 5.4], 0.6, GOLD);
      } else if (wild === 2) {
        // Chimes and a comb of silver.
        for (const q of [-4, -1.5, 1, 3.5])
          ink.limb([x + q, y - 6], [x + q * 1.3, y - 10 + Math.abs(q) * 0.4], 0.6, ['s', 's', 't']);
        ink.limb([x - 5, y - 5.4], [x + 4, y - 5.4], 0.7, ['s', 't', 'u']);
      } else {
        // The horned moon on her brow.
        for (let a = 0.25; a < 2.9; a += 0.06)
          for (const r of [6.4, 7.4])
            ink.set(x + Math.cos(a) * r, y - 13 + Math.sin(a) * r * 1.05, r > 7 ? 'Z' : 'Y');
        ink.set(x, y - 9, 'a');
      }
    } else if (k.body === 'weaver') {
      cap(HAIR);
      ink.limb([x - 6, y - 1], [x - 6.6 - flow * 0.5, y + 9], 1.6, HAIR);
      if (wild === 1) {
        for (const s of [-1, 1])
          this.strand(ink, (t) => [x + s * (2 + Math.sin(t * 3.6) * 3), y - 6 - t * 5], 0.8, 0.5, LEAF, 8);
        ink.limb([x - 6, y - 3.4], [x + 5.4, y - 3.4], 0.7, LEAF);
      } else if (wild === 2) {
        // Pitcher plants nodding over his brow.
        for (const [dx, dy] of [
          [-6, -9],
          [0, -11],
          [6, -8],
        ] as const) {
          ink.limb([x + dx * 0.6, y - 5], [x + dx, y + dy + 2], 0.7, LEAF);
          ink.blob(x + dx, y + dy, 2.2, 2.8, LEAF);
          ink.limb([x + dx - 1.4, y + dy - 2.4], [x + dx + 1.4, y + dy - 2.4], 0.7, LIGHT);
        }
      } else {
        // A crown of gold thorns, root wound through it.
        ink.limb([x - 6.4, y - 4], [x + 5.8, y - 4], 1.2, GOLD);
        for (const [q, l] of [
          [-6, 6],
          [-3, 5],
          [0, 9],
          [3, 5],
          [5.6, 6],
        ] as const)
          ink.limb([x + q, y - 5], [x + q * 1.25, y - 5 - l], 0.8, GOLD);
        for (let q = -5; q <= 5; q += 2) ink.set(x + q, y - 4 + (q % 4 ? 0 : 1), 'Q');
        // A beard like hanging moss.
        ink.leaf([x + 1, y + 5], [x + 1 + Math.sin(wave), y + 16], 3.4, HAIR);
      }
    } else {
      // The hunter: a crest like a boar's back, then under horns.
      if (wild < 3) {
        for (let i = 0; i < 8; i++) {
          const a = -2 + i * 0.32;
          ink.limb(
            [x - 2 + Math.sin(a) * 4, y - 3 - Math.cos(a) * 3],
            [x - 2 + Math.sin(a) * (10 + wild), y - 3 - Math.cos(a) * (8 + wild)],
            1.1,
            i % 2 ? HAIR : FAR_HAIR,
          );
        }
        ink.limb([x - 4, y - 5], [x + 3, y - 5.6], 1.3, HAIR);
        ink.limb([x + 2, y + 1], [x + 4, y + 3], 0.5, LEAF);
        ink.limb([x - 4, y + 2], [x - 2, y + 4], 0.5, LEAF);
        if (wild === 2) {
          ink.limb([x - 6, y - 3], [x + 5.6, y - 3], 0.8, LEATHER);
          for (const s of [-1, 1])
            this.strand(ink, (t) => [x + s * (5 + Math.sin(t * 2.6) * 4), y - 3 - t * 7], 1.2, 0.4, BONE, 8);
        }
        return;
      }
      cap(HAIR);
      ink.leaf([x + 0.5, y + 5], [x + 1 + Math.sin(wave) * 0.7, y + 17], 4.2, HAIR);
      ink.limb([x - 3, y + 6], [x + 4, y + 6], 1, HAIR);
      ink.limb([x - 6, y - 3.6], [x + 5.6, y - 3.6], 1, GOLD);
      // Antlers broad as a door, palmed like an elk's.
      for (const s of [-1, 1]) {
        const t: Tones = s < 0 ? BONE : ['z', 'd', 'd'];
        const root: Pt = [x + s * 3.5, y - 5];
        const palmAt: Pt = [x + s * 11, y - 9];
        ink.limb(root, palmAt, 1.5, t);
        ink.leaf([x + s * 8, y - 7], [x + s * 18, y - 14], 3, t);
        for (const [dx, dy] of [
          [8, -14],
          [12, -15.5],
          [16, -15.5],
          [20, -12],
        ] as const)
          ink.limb([x + s * (dx * 0.6 + 5), y - 10], [x + s * dx, y + dy], 0.8, t);
      }
    }
  }

  /** The stag of the Hunt: deep chested, white as birch, its antlers alight. */
  private stag(p: Pose, id: string): SpritePlacement[] {
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = (p.dx ?? 0) - 1;
    const sink = p.sink ?? 0;
    const lean = p.lean ?? 0;
    const rearing = p.angle < 0;
    const butting = p.angle >= 60;
    const rump: Pt = [15 + dx, 47 + sink];
    const chest: Pt = [38 + dx + lean, 45 + sink * 0.8 - (rearing ? 5 : 0)];
    const leg = (from: Pt, x: number, foot: Pt | undefined, far: boolean, hind: boolean): void => {
      const to: Pt = [x + dx + (foot?.[0] ?? 0), FLOOR - 1 + (foot?.[1] ?? 0)];
      const knee = joint(from, to, 11.5, 12.5, hind ? 1 : -1);
      const t = far ? FAR_GARB : GARB;
      under.limb(from, [lerp(from[0], knee[0], 0.6), lerp(from[1], knee[1], 0.6)], hind ? 4 : 3, t);
      under.limb(from, knee, 2, t);
      under.limb(knee, to, 1.2, t);
      // Feathered with moss above a dark hoof.
      under.limb([to[0] - 1, to[1] - 4], [to[0] - 2.4, to[1] - 2], 0.8, far ? FAR_LEAF : LEAF);
      under.limb([to[0], to[1] - 0.6], [to[0] + 1.6, to[1]], 1.2, ['3', '3', '3']);
    };
    const [near, away] = [p.near, p.far];
    leg([rump[0] + 4, rump[1] + 2], 21, away, true, true);
    leg([chest[0] + 1, chest[1] + 3], 43, near, true, false);
    leg([rump[0], rump[1] + 2], 13, near, false, true);
    leg([chest[0] - 2, chest[1] + 3], 36, away, false, false);
    // The tail, then the trunk.
    under.leaf([rump[0] - 4, rump[1] - 3], [rump[0] - 11 - flow, rump[1] + 1 + Math.sin(wave)], 2.4, BONE);
    under.limb(rump, chest, 6.4, GARB);
    under.blob(rump[0], rump[1], 7, 7, GARB);
    under.blob(chest[0], chest[1], 7.6, 8, GARB);
    under.limb([rump[0] + 4, rump[1] + 6], [chest[0] - 4, chest[1] + 7], 0.9, ['z', 'z', 'd']);
    // Dapples.
    for (const [x, y] of [
      [-3, -3],
      [1, -4],
      [-1, 0],
      [3, -1],
    ] as const)
      under.set(rump[0] + x, rump[1] + y, 'W');
    // A saddle cloth in the side's colour, hemmed in leaves.
    const back = (t: number): Pt => [lerp(rump[0], chest[0], t), lerp(rump[1], chest[1], t) - 6.6];
    for (let i = 0; i <= 60; i++) {
      const t = 0.24 + (i / 60) * 0.52;
      const [x, y] = back(t);
      for (let v = 0; v <= 14; v++) {
        const s = Math.sin(v * 0.4 - wave) * (v / 14) - flow * (v / 14) * 1.5;
        under.set(x + s, y + v, v > 12 ? 'Y' : t < 0.4 ? 'T' : t < 0.62 ? 'U' : 'V');
      }
    }
    for (const t of [0.28, 0.42, 0.56, 0.7]) {
      const [x, y] = back(t);
      under.leaf([x, y + 12], [x - flow, y + 18], 1.8, LEAF);
    }
    // Neck, proud or lowered to charge.
    const [hx, hy] = p.head ?? [0, 0];
    const head: Pt = butting
      ? [chest[0] + 14 + hx, chest[1] - 1 + hy]
      : [chest[0] + 9 + hx + (p.angle > 0 ? 2 : 0), chest[1] - 13 + hy];
    const mantle = SIGNATURE_PARTS['sig_elf_leaves']?.rows ?? [];
    const gx = Math.round(chest[0]) - 9;
    const gy = Math.min(Math.round(chest[1]) - 7, FLOOR + 1 - mantle.length);
    over.limb([chest[0] + 2, chest[1] - 2], head, 4, GARB);
    over.limb([chest[0] + 5, chest[1] + 1], [head[0] + 1, head[1] + 3], 2.4, BONE);
    const nose: Pt = butting ? [head[0] + 5, head[1] + 8] : [head[0] + 9, head[1] + 3];
    // Antlers of light, leaf still on them.
    for (const s of [1, -1]) {
      const t: Tones = s > 0 ? ['b', 'b', 'c'] : ['W', 'a', 'b'];
      const turn = butting ? 1.05 : 0;
      const spin = (x: number, y: number): Pt => [
        head[0] - 1 + x * Math.cos(turn) - y * Math.sin(turn),
        head[1] - 3 + x * Math.sin(turn) + y * Math.cos(turn),
      ];
      const o = s > 0 ? 4 : -4;
      const beam = [spin(o * 0.3, 0), spin(o * 1.5, -5), spin(o * 2.1, -10), spin(o * 1.5, -14)] as const;
      over.limb(beam[0], beam[1], 1.1, t);
      over.limb(beam[1], beam[2], 0.9, t);
      over.limb(beam[2], beam[3], 0.8, t);
      over.limb(beam[1], spin(o * 0.5, -10), 0.7, t);
      over.limb(beam[1], spin(o * 2.7, -6.5), 0.7, t);
      over.limb(beam[2], spin(o * 3, -12.5), 0.7, t);
      over.leaf(beam[2], add(beam[2], [s * 3, 4]), 1.2, LEAF);
    }
    over.leaf([head[0] - 2, head[1] - 1], [head[0] - 9, head[1] - 3], 1.6, GARB);
    over.limb(head, nose, 2.7, GARB);
    over.limb([lerp(head[0], nose[0], 0.7), lerp(head[1], nose[1], 0.7)], nose, 1.9, BONE);
    over.set(nose[0] + 1, nose[1] - 1, 'o');
    over.set(nose[0] + 1, nose[1], 'o');
    over.stamp(
      ['oo', 'ao'],
      Math.round(lerp(head[0], nose[0], 0.25)),
      Math.round(lerp(head[1], nose[1], 0.25)) - 2,
    );
    return [...this.add(under, `${id}u`), at('sig_elf_leaves', gx, gy), ...this.add(over, `${id}o`)];
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'antlers') return [];
    const ink = new Ink(W, H, FLOOR);
    const w = weapon === 'bow' ? bowAt(this.long, 84, null) : weaponAt(weapon, 272, null);
    ink.stamp(w.part.rows, 68 - w.grip[0], FLOOR + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<ElfWeapon, number>> = {
  leafblade: 64,
  songblade: 70,
  moonsickle: 60,
  antlers: 70,
};

function rigOf(k: ElfUnit, d: Drawer): Rig {
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  return {
    holds: HOLDS[k.body],
    style: k.weapon === 'bow' ? 'shoot' : k.body === 'weaver' ? 'spell' : 'melee',
    hover: false,
    armBusy: k.body === 'dancer' || k.body === 'ranger' || k.body === 'stag',
    shield: false,
    slashX: REACH[k.weapon] ?? 64,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = at('fallen', 4, FLOOR + 1 - d.fallenRows);
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 7, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 11, lean: 4, head: [3, 4] }), 2),
        frame([...d.dropped(), { ...down, y: down.y - 1 }]),
        frame([...d.dropped(), down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function elven(k: ElfUnit): SpriteDef {
  const lazy = drawnOnce(1, { w: W, h: H }, ANCHOR, () => {
    const drawer = new Drawer(k);
    return { anims: jointAnims(rigOf(k, drawer)), parts: [...drawer.parts.values()] };
  });
  const faction = factionOf(k.unit);
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.body === 'dancer' ? k.weapon : null,
      back: k.body === 'ranger' || k.body === 'hunter' ? 'cape' : null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'sylvan', legs: k.colours.legs, garb: k.colours.garb, trim: 'sylvan', headwear: null },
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
