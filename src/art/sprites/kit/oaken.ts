/**
 * The walking trees of the Elves (spec 0145), drawn from joints (`joints.ts`) beside `elven.ts`: a face in the
 * bark, a crown of leaves, fists of root. One tree to a star:
 *
 *   young     broad and knotted, a windblown crown
 *   elder     black with age under great bare boughs, bracket fungus on its shoulders, a beard of lichen
 *   world     white as birch, a golden dome that hangs to its hands, a light burning in its heart
 *   sapling   half as tall, all eyes and leaves
 *
 * Wish ribbons in the side's colour hang from every bough, more with each star.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { deeper, Ink, lerp, scatter, type Pt, type Tones } from './ink';
import {
  add,
  ANCHOR,
  BOLT,
  drawnOnce,
  joint,
  jointAnims,
  SLASH,
  type Beat,
  type Hold,
  type Pose,
} from './joints';

export interface OakUnit {
  readonly unit: string;
  readonly tree: 'young' | 'elder' | 'world' | 'sapling';
  readonly colours: { readonly bark: string; readonly light: 'gold' | 'ember' };
}

const DEEPER = deeper(['PQRS', 'ABCD', 'TUVX', 'abc', 'Wzd', 'YZ', '~!?=']);
const LEAF: Tones = ['P', 'Q', 'R'];
const FAR_LEAF: Tones = ['Q', 'R', 'S'];
const BARK: Tones = ['A', 'B', 'C'];
const FAR_BARK: Tones = ['B', 'C', 'D'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LIGHT: Tones = ['a', 'b', 'c'];
const BONE: Tones = ['W', 'z', 'd'];

function keysOf(k: OakUnit): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    ...group('sylvan', 'PQRS'),
    ...group(k.colours.bark, 'ABCD'),
    ...group('team', 'TUVX'),
    ...group('linen', 'Wzd'),
    ...group('gold', 'YZ'),
    ...group(k.colours.light, 'abc'),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

const HOLDS: Record<Beat, Hold> = {
  rest: { main: [23, 23], off: [-23, 24], angle: 0 },
  up: { main: [27, -14], off: [-28, -12], angle: 0 },
  fwd: { main: [27, 2], off: [-12, 6], angle: 0 },
  strike: { main: [30, 19], off: [17, 23], angle: 0 },
};

/** Leaf clumps from the crown's middle: x, y, half width, half height. Those behind come first. */
type Clump = readonly [number, number, number, number];
const CROWNS: Record<OakUnit['tree'], readonly Clump[]> = {
  young: [
    [-19, 1, 9, 7],
    [18, 0, 8, 6],
    [-10, -7, 11, 8],
    [8, -8, 11, 8],
    [-1, -11, 10, 7],
    [12, 1, 9, 6],
    [-11, 3, 10, 6],
    [1, -1, 12, 7],
  ],
  elder: [
    [-24, -13, 7, 5],
    [22, -15, 7, 5],
    [-13, -20, 6, 4.5],
    [11, -22, 6.5, 4.5],
    [-8, -4, 9, 6],
    [8, -4, 9, 6],
    [0, -7, 9, 6],
  ],
  world: [
    [-24, 3, 10, 10],
    [24, 3, 10, 10],
    [-16, -9, 13, 10],
    [16, -10, 13, 10],
    [0, -16, 15, 10],
    [-19, 1, 10, 8],
    [19, 0, 10, 8],
    [-8, -5, 13, 9],
    [9, -5, 13, 9],
  ],
  sapling: [
    [-5, -3, 6, 5],
    [5, -4, 6, 5],
    [0, -6, 6, 5],
  ],
};

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  private readonly small: boolean;
  /** Everything in the pose is this much of a grown tree's. */
  private readonly s: number;
  readonly size: { readonly w: number; readonly h: number };
  readonly anchor: { readonly x: number; readonly y: number };
  private readonly floor: number;

  constructor(private readonly k: OakUnit) {
    this.small = k.tree === 'sapling';
    this.s = this.small ? 0.45 : 1;
    this.size = this.small ? { w: 72, h: 52 } : { w: 112, h: 98 };
    this.anchor = this.small ? { x: 28, y: 50 } : { x: 50, y: 96 };
    this.floor = this.anchor.y - 2;
    this.parts.set('bolt', { id: 'bolt', rows: BOLT });
    this.parts.set('slash', { id: 'slash', rows: SLASH });
    const mantle = SIGNATURE_PARTS['sig_elf_leaves'] as SpritePart;
    this.parts.set(mantle.id, mantle);
    this.parts.set('fallen', this.fallen());
  }

  private ink(): Ink {
    return new Ink(this.size.w, this.size.h, this.floor);
  }

  private add(ink: Ink, id: string): SpritePlacement[] {
    const cut = ink.toPart(id);
    if (!cut) return [];
    this.parts.set(id, cut.part);
    return [at(id, cut.x, cut.y)];
  }

  /** A bough or root along `path`, thinning from `r0` to `r1`. */
  private bough(ink: Ink, path: (t: number) => Pt, r0: number, r1: number, t: Tones, steps = 12): void {
    let from = path(0);
    for (let i = 1; i <= steps; i++) {
      const to = path(i / steps);
      ink.limb(from, to, lerp(r0, r1, i / steps), t);
      from = to;
    }
  }

  /** A mass of leaves: lit from above, broken into single leaves, its edge uneven. */
  private clump(ink: Ink, cx: number, cy: number, rx: number, ry: number, seed: number, far: boolean): void {
    const tones = far ? 'QRSS' : 'PQRS';
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const [u, v] = [(x - cx) / rx, (y - cy) / ry];
        // One leaf is three pixels long and leans to the right.
        const leaf = scatter(
          Math.floor((x + Math.round(cx * -1) + y * 0.5) / 3) * 71 + Math.round(y - cy) * 13 + seed * 997,
        );
        if (Math.hypot(u, v) > 0.92 + leaf * 0.2) continue;
        const shade = 1.05 + (u * 0.55 + v * 1.15) + (leaf - 0.5) * 1.3;
        ink.set(x, y, tones.charAt(Math.max(0, Math.min(3, Math.round(shade)))));
      }
  }

  /** Bark over what `ink` holds: grooves down the grain, or a birch's dark flecks across it. */
  private grain(ink: Ink, left: number): void {
    const deep: Record<string, string> = { A: 'B', B: 'C', C: 'D' };
    const birch = this.k.tree === 'world';
    ink.each((x, y, ch) => {
      const to = deep[ch];
      if (!to) return;
      const u = x - left;
      if (birch) {
        if (scatter(Math.floor((u + y * 7) / 4) + Math.floor(y / 2) * 53) > 0.9 && y % 2) ink.set(x, y, 'D');
      } else {
        const col = u + Math.round(Math.sin(y * 0.22 + u * 0.4) * 1.1);
        if (((col % 4) + 4) % 4 === 0 && scatter(col * 31 + Math.floor(y / 6)) > 0.35) ink.set(x, y, to);
      }
    });
  }

  /** A wish ribbon tied to a bough. */
  private ribbon(ink: Ink, from: Pt, long: number, wave: number, flow: number, far: boolean): void {
    this.bough(
      ink,
      (t) => [from[0] - flow * t * 2.4 + Math.sin(t * 4 + wave + from[0]) * 1.3 * t, from[1] + t * long],
      1.1,
      1.3,
      far ? FAR_TEAM : TEAM,
      10,
    );
  }

  /** Down for good: the trunk on its side, its crown burst, and what will grow there. */
  private fallen(): SpritePart {
    const { small, k } = this;
    const q = this.s;
    const ink = new Ink(small ? 48 : 104, 44, 41);
    const f = 41;
    ink.limb([14 * q, f - 6 * q], [52 * q, f - 8 * q], 8 * q, BARK);
    this.grain(ink, 0);
    for (const [x, y] of [
      [3, -15],
      [2, -6],
      [5, 0],
    ] as const)
      ink.limb([14 * q, f - 7 * q], [x * q + 2, f + y * q], 2 * q, FAR_BARK);
    ink.limb([30 * q, f - 4 * q], [44 * q, f], 3 * q, FAR_BARK);
    ink.limb([18 * q, f - 11 * q], [46 * q, f - 13 * q], 2.4 * q, TEAM);
    CROWNS[k.tree].slice(0, 7).forEach(([x, y, rx, ry], i) => {
      const g = small ? 1 : 0.8;
      this.clump(ink, 70 * q + x * g, f - 7 * q + y * 0.6 * g, rx * g, ry * g, i, i < 2);
    });
    const shoots = k.tree === 'world' ? [22, 34, 46] : [28];
    for (const x of shoots) {
      const y = f - 14 * q;
      ink.limb([x * q, y], [x * q, y - 6], 0.6, LEAF);
      ink.leaf([x * q, y - 4], [x * q - 5, y - 8], 1.6, LEAF);
      ink.leaf([x * q, y - 5], [x * q + 5, y - 10], 1.6, k.tree === 'world' ? LIGHT : LEAF);
    }
    const cut = ink.toPart('fallen');
    return cut ? cut.part : { id: 'fallen', rows: ['.'] };
  }

  get fallenRows(): number {
    return this.parts.get('fallen')?.rows.length ?? 0;
  }

  draw(p: Pose): SpritePlacement[] {
    const { fx = [], ...shape } = p;
    const key = JSON.stringify(shape);
    let body = this.seen.get(key);
    if (!body) {
      body = this.body(p, `p${this.seen.size}`);
      this.seen.set(key, body);
    }
    // The shared effects are placed for a body on the common frame.
    const [ox, oy] = [this.anchor.x - ANCHOR.x, this.anchor.y - ANCHOR.y];
    return [
      ...body,
      ...fx.map((e) =>
        this.small
          ? {
              ...e,
              x: Math.round(this.anchor.x + (e.x - ANCHOR.x) * 0.55),
              y: Math.max(3, this.anchor.y - 24),
            }
          : { ...e, x: e.x + ox + (e.part === 'slash' ? 8 : 0), y: e.y + oy },
      ),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k, s, small, floor } = this;
    const [elder, world] = [k.tree === 'elder', k.tree === 'world'];
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const under = this.ink();
    const over = this.ink();
    const sc = (q: Pt | undefined): Pt => [(q?.[0] ?? 0) * s, (q?.[1] ?? 0) * s];
    const mx = this.anchor.x + (p.dx ?? 0) * (small ? 0.7 : 1);
    const sink = (p.sink ?? 0) * (small ? 0.6 : 1);
    const lean = (p.lean ?? 0) * s;
    const girth = small ? 4.4 : elder ? 9.8 : world ? 10 : 10.4;
    const tall = small ? 14 : world ? 45 : elder ? 41 : 37;
    const hip: Pt = [mx, floor - (small ? 7 : 15) + sink];
    const top: Pt = [mx + lean, hip[1] - tall];
    const chest: Pt = [lerp(top[0], hip[0], 0.42), small ? lerp(top[1], hip[1], 0.5) : top[1] + 17];
    const [hx, hy] = p.head ?? [0, 0];
    const crown: Pt = [
      top[0] + hx * 0.7 + Math.sin(wave) * (small ? 0.4 : 0.8) - flow * 0.6,
      top[1] + hy * 0.6 + (small ? -1 : world ? 1 : 0),
    ];

    // ---- Behind: the boughs that carry the crown.
    const boughs: readonly Pt[] = elder
      ? [
          [-24, -14],
          [22, -16],
          [-13, -21],
          [11, -23],
        ]
      : world
        ? [
            [-20, -2],
            [20, -3],
          ]
        : [];
    boughs.forEach(([x, y], i) => {
      const side = Math.sign(x);
      const path = (t: number): Pt => [
        lerp(top[0] + side * 5, crown[0] + x, t),
        lerp(top[1] + 5, crown[1] + y, t * t * 0.55 + t * 0.45),
      ];
      this.bough(under, path, 3.2, 1.2, i % 2 ? FAR_BARK : BARK);
      if (elder) {
        // Dead wood, forked like a stag's horn.
        const m = path(0.62);
        under.limb(m, [m[0] + side * 6, m[1] - 3], 0.9, i % 2 ? FAR_BARK : BARK);
        under.limb(path(0.8), add(path(0.8), [-side * 3, -7]), 0.8, i % 2 ? FAR_BARK : BARK);
      }
    });
    if (world)
      // The dome hangs in long tresses either side, down to its hands.
      for (const [x, l] of [
        [-31, 24],
        [-26, 32],
        [-21, 27],
        [21, 27],
        [26, 33],
        [31, 23],
      ] as const)
        for (let v = 0; v < l; v += 2.4) {
          const t = v / l;
          const q: Pt = [
            crown[0] + x + Math.sin(t * 3 + wave + x) * 1.6 * t - flow * 2.4 * t,
            crown[1] + 6 + v,
          ];
          under.leaf(q, [q[0] + (Math.round(v) % 2 ? 2.6 : -2.6), q[1] + 4], 1.5, x > 0 ? FAR_LEAF : LEAF);
        }

    // ---- Arms.
    const hand = add(chest, sc(p.main));
    const offHand = add(chest, sc(p.off ?? [-18, 24]));
    const arm = (ink: Ink, side: 1 | -1, to: Pt): void => {
      const t = side > 0 ? FAR_BARK : BARK;
      const from: Pt = [chest[0] + side * (girth - 1.5 * s), chest[1] + 3 * s];
      const own = this.ink();
      const elbow = joint(from, to, 15 * s, 14 * s, side > 0 ? -1 : 1);
      own.limb(from, elbow, small ? 1 : 3.6, t);
      own.limb(elbow, to, small ? 1.1 : 4, t);
      if (!small) own.blob(elbow[0], elbow[1], 4.4, 4.4, t);
      // A fist of roots.
      const far = Math.hypot(to[0] - elbow[0], to[1] - elbow[1]) || 1;
      const d: Pt = [(to[0] - elbow[0]) / far, (to[1] - elbow[1]) / far];
      own.blob(to[0], to[1], small ? 1.7 : 5, small ? 1.6 : 4.6, t);
      for (const w of small ? [-1, 1] : [-1.1, -0.35, 0.4, 1.1])
        own.limb(
          [to[0] - d[1] * w * 4 * s, to[1] + d[0] * w * 4 * s],
          [to[0] + d[0] * 8 * s - d[1] * w * 6 * s, to[1] + d[1] * 8 * s + d[0] * w * 6 * s],
          small ? 0.6 : 1.2,
          t,
        );
      this.grain(own, Math.round(from[0]));
      own.each((x, y, ch) => ink.set(x, y, ch));
      if (small) return;
      if (elder)
        // Bracket fungus, a shelf above a shelf.
        for (const [x, y, w] of [
          [1.5, -3, 4.4],
          [3, 2, 3.4],
        ] as const) {
          ink.blob(from[0] + side * x, from[1] + y, w, 2, ['W', 'W', 'z']);
          ink.limb(
            [from[0] + side * x - w + 1, from[1] + y + 1.6],
            [from[0] + side * x + w - 1, from[1] + y + 1.6],
            0.5,
            ['d', 'd', 'd'],
          );
        }
      else {
        // A tuft of young leaf where the arm leaves the trunk.
        this.clump(ink, from[0] + side * 6, from[1] - 0.5, 5.4, 3.8, side + 5, side > 0);
      }
      if (world)
        // Gold bands: gifts, grown into the wood.
        ink.limb(
          [lerp(elbow[0], to[0], 0.45) - d[1] * 5, lerp(elbow[1], to[1], 0.45) + d[0] * 5],
          [lerp(elbow[0], to[0], 0.45) + d[1] * 5, lerp(elbow[1], to[1], 0.45) - d[0] * 5],
          1,
          ['Y', 'Y', 'Z'],
        );
    };
    arm(under, 1, hand);

    // ---- Feet of root, then the trunk.
    for (const side of [1, -1] as const) {
      const own = this.ink();
      const t = side > 0 ? FAR_BARK : BARK;
      const foot: Pt = add(
        [this.anchor.x + (p.dx ?? 0) * s + side * (small ? 4 : 12), floor - 2 * s],
        sc(side > 0 ? p.far : p.near),
      );
      const from: Pt = [hip[0] + side * girth * 0.5, hip[1] - 2 * s];
      const knee = joint(from, foot, 9 * s, 9 * s, side > 0 ? -1 : 1);
      own.limb(from, knee, small ? 1.4 : 4.8, t);
      own.limb(knee, foot, small ? 1.2 : 3.6, t);
      for (const [x, y] of [
        [-7, 1.5],
        [-2, 2],
        [3, 2],
        [7.5, 1.5],
      ] as const)
        own.limb(foot, [foot[0] + x * s, foot[1] + y * s], small ? 0.8 : 1.6, t);
      this.grain(own, Math.round(foot[0]));
      own.each((x, y, ch) => under.set(x, y, ch));
    }
    const trunk = this.ink();
    trunk.form(
      top[1],
      hip[1] + 3 * s,
      (t) => {
        const m = lerp(top[0], hip[0], t);
        // Broad at the crown and the root, drawn in between.
        const half = girth * (0.86 + Math.abs(t - 0.45) * 0.5) + (elder ? Math.sin(t * 9) * 0.8 : 0);
        return [m - half, m + half];
      },
      BARK,
    );
    this.grain(trunk, Math.round(hip[0] - girth));
    trunk.each((x, y, ch) => under.set(x, y, ch));

    // ---- A broad scarf wound about the trunk, its end on the wind.
    const belt = small ? lerp(chest[1], hip[1], 0.75) : hip[1] - (world ? 9 : 11);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = lerp(hip[0] - girth * 0.98, hip[0] + girth * 0.98, t) + lean * 0.3;
      const y = belt + (t - 0.5) * 5 * s;
      for (let v = 0; v < (small ? 3 : 6); v++)
        under.set(x, y + v, 'TUVX'.charAt(Math.min(3, Math.round(t * 1.8 + (v % 3 === 2 ? 1 : 0)))));
    }
    for (const [l, d] of small
      ? ([[6, 0]] as const)
      : ([
          [16, 0],
          [11, 3],
        ] as const))
      this.bough(
        under,
        (t) => [
          hip[0] - girth * 0.85 + d - flow * t * 3 + Math.sin(t * 4 + wave) * 1.6 * t,
          belt + 2 * s + t * l,
        ],
        small ? 1 : 1.7,
        small ? 1.2 : 2.2,
        d ? FAR_TEAM : TEAM,
      );

    // ---- The leaf mantle below the face.
    const mantle = SIGNATURE_PARTS['sig_elf_leaves']?.rows ?? [];
    const gx = Math.round(chest[0]) - 10;
    const gy = Math.round(small ? chest[1] : chest[1] + 5);
    const beneath = (x: number, y: number): string => {
      const mark = mantle[y - gy]?.[x - gx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    raise(1, (ink) => this.face(ink, [chest[0] + (small ? 1 : 2.5), chest[1] - (small ? 3 : 4)], wave));
    if (p.main[0] >= 20) raise(1, (ink) => arm(ink, 1, hand));
    raise(2, (ink) => {
      const clumps = CROWNS[k.tree];
      clumps.forEach(([x, y, rx, ry], i) =>
        this.clump(
          ink,
          crown[0] + x + Math.sin(wave + i) * 0.5 * s,
          crown[1] + y + Math.cos(wave + i * 2) * 0.4 * s,
          rx,
          ry,
          i,
          elder ? i !== 2 && i !== 6 : i < 2 || x > 10,
        ),
      );
      if (small) {
        // Two first leaves, too big for it.
        ink.leaf([crown[0], crown[1] - 6], [crown[0] - 9, crown[1] - 10], 2.2, LEAF);
        ink.leaf([crown[0] + 1, crown[1] - 6], [crown[0] + 9, crown[1] - 10.5], 2.2, LEAF);
      }
      if (k.tree === 'young')
        // Leaves the wind is taking.
        for (const [x, y] of [
          [-27, -8],
          [-30, 0],
          [-26, 8],
        ] as const)
          ink.leaf(
            [crown[0] + x, crown[1] + y + Math.sin(wave + x)],
            [crown[0] + x - 5, crown[1] + y - 2 + Math.sin(wave + x)],
            1.4,
            LEAF,
          );
      if (world) {
        // Lamps of light among the leaves.
        for (const [x, y] of [
          [-25, 2],
          [-15, -11],
          [-9, 0],
          [1, -18],
          [4, -7],
          [14, -14],
          [17, 0],
          [26, 4],
        ] as const) {
          ink.blob(crown[0] + x, crown[1] + y, 1.9, 1.9, ['W', 'W', 'a']);
          ink.set(crown[0] + x, crown[1] + y - 3, 'S');
        }
      }
      if (elder) this.owl(ink, [crown[0] + 1, crown[1] - 16]);
    });
    if (!small)
      raise(1, (ink) => {
        const ties: readonly (readonly [number, number, number])[] = elder
          ? [
              [-25, -8, 13],
              [23, -10, 14],
              [-14, 2, 9],
            ]
          : world
            ? [
                [-29, 11, 15],
                [-20, 8, 11],
                [20, 7, 12],
                [29, 11, 15],
              ]
            : [
                [-21, 6, 12],
                [20, 5, 11],
              ];
        for (const [x, y, l] of ties) this.ribbon(ink, [crown[0] + x, crown[1] + y], l, wave, flow, x > 0);
      });
    raise(1, (ink) => arm(ink, -1, offHand));
    if (world)
      // Motes rising out of it.
      for (let i = 0; i < 7; i++) {
        const t = (i * 0.37 + wave / 6.28) % 1;
        over.set(mx - 26 + ((i * 17) % 54), floor - 6 - t * 34, i % 2 ? 'a' : 'b');
      }
    return [...this.add(under, `${id}u`), at('sig_elf_leaves', gx, gy), ...this.add(over, `${id}o`)];
  }

  private face(ink: Ink, [x, y]: Pt, wave: number): void {
    const { tree } = this.k;
    const black: Tones = ['o', 'o', 'o'];
    if (tree === 'sapling') {
      for (const s of [-2, 2]) {
        ink.blob(x + s, y, 1.6, 1.9, black);
        ink.set(x + s, y, 'a');
        ink.set(x + s, y - 1, 'a');
      }
      ink.limb([x - 1, y + 3], [x + 1, y + 3], 0.4, black);
      return;
    }
    const wide = tree === 'elder' ? 5.2 : 4.8;
    for (const s of [-1, 1]) {
      // Sunk eyes with a light in them, under a heavy brow.
      ink.blob(x + s * wide, y, 3.4, 2.4, black);
      ink.limb([x + s * wide - 1, y + 0.4], [x + s * wide + 1, y + 0.4], 0.9, ['a', 'a', 'b']);
      ink.limb(
        [x + s * 1.6, y - (tree === 'world' ? 3.4 : 1.8)],
        [x + s * (wide + 4), y - (tree === 'world' ? 2.6 : 4)],
        1.5,
        s < 0 ? BARK : ['B', 'B', 'C'],
      );
    }
    ink.limb([x + 0.2, y - 1.5], [x + 0.6, y + 4], tree === 'elder' ? 1.9 : 1.5, BARK);
    ink.limb([x - 4.4, y + 7.4], [x + 4.6, y + (tree === 'young' ? 6.6 : 7.4)], 0.8, black);
    if (tree === 'elder') {
      // A beard of lichen.
      for (const [q, l] of [
        [-5, 9],
        [5, 9],
        [-2.6, 14],
        [2.8, 13],
        [0, 18],
      ] as const)
        ink.leaf(
          [x + q, y + 8],
          [x + q * 0.8 + Math.sin(wave + q) * 0.8, y + 9 + l],
          2.2,
          q > 2 ? ['z', 'd', 'd'] : BONE,
        );
      ink.limb([x - 6, y + 6.4], [x, y + 5.6], 1.2, BONE);
      ink.limb([x, y + 5.6], [x + 6.4, y + 6.4], 1.2, ['z', 'z', 'd']);
    } else if (tree === 'world') {
      // The light in its heart, seen through a cleft in the bark.
      const [cx, cy] = [x - 2.5, y + 19.5];
      ink.leaf([cx, cy - 6], [cx, cy + 6], 4.4, black);
      ink.leaf([cx, cy - 4], [cx, cy + 4], 2.8, ['b', 'a', 'W']);
    }
  }

  /** The owl that has always lived there. */
  private owl(ink: Ink, [x, y]: Pt): void {
    ink.stamp(
      ['W.....W', 'WWzzzWW', 'WaoWaoz', 'WWWYWzz', 'zWzWzzd', 'zzWzWzd', '.zzWzd.', '..Y.Y..'],
      Math.round(x) - 3,
      Math.round(y) - 4,
    );
  }
}

/** The tree's sprite, drawn from joints the first time it is shown. */
export function oaken(k: OakUnit): SpriteDef {
  const small = k.tree === 'sapling';
  const size = small ? { w: 72, h: 52 } : { w: 112, h: 98 };
  const anchor = small ? { x: 28, y: 50 } : { x: 50, y: 96 };
  const lazy = drawnOnce(1, size, anchor, () => {
    const d = new Drawer(k);
    const wide = { near: [-3, 0], far: [3, 0] } as const;
    const anims = jointAnims({
      holds: HOLDS,
      style: 'melee',
      hover: false,
      armBusy: false,
      shield: false,
      slashX: 66,
      draw: (p) => d.draw(p),
      fall: (reel, pose) => {
        const down = at('fallen', small ? 8 : 6, d.anchor.y - 1 - d.fallenRows);
        return [
          frame(pose('rest', reel)),
          frame(pose('rest', { ...reel, ...wide, sink: 3 })),
          frame(pose('rest', { ...wide, sink: 6, lean: 3, head: [3, 2] }), 2),
          frame(pose('rest', { ...wide, sink: 10, lean: 7, head: [6, 4] }), 2),
          frame([{ ...down, y: down.y - 2 }]),
          frame([down], 6),
        ];
      },
    });
    return { anims, parts: [...d.parts.values()] };
  });
  const faction = factionOf(k.unit);
  return {
    unit: k.unit,
    kit: {
      build: 'tree',
      weapon: 'fists',
      offhand: null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'sylvan', legs: k.colours.bark, garb: k.colours.bark, trim: 'sylvan', headwear: null },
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
