/**
 * The Bramble Pact's body builder (spec 0143), drawn from joints (`joints.ts`) like the other faction kits.
 * One body to a line:
 *
 *   imp       squat and big headed, leaf ears, thorns down his back like a hedgehog, a shield of bark
 *   dryad     slender, a skirt of petals, a flower for a hat
 *   crone     robed in leaves; the thicket she carries becomes her gown
 *   stalker   low and long limbed behind a mask of bark
 *   lord      a tall fey under antlers
 *   hedge     a hedge that got up, a rose burning where its heart is
 *
 * One idea grows with the stars: the briar. A first star is in bud, a second is all thorns, a third is in full
 * bloom. All wear a garland of briar roses. The side's colour is one large cloth.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { BRAMBLE_FACES, type BrambleFace } from './brambleHeads';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { deeper, Ink, lerp, scatter, type Pt, type Tones } from './ink';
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

export type BrambleWeapon =
  | 'thornclub'
  | 'bow'
  | 'budstaff'
  | 'thornstaff'
  | 'rosestaff'
  | 'thornknife'
  | 'thornscythe'
  | 'nightstaff'
  /** Bare: a lord's open palm, or a hedge's fists. */
  | 'hand'
  | 'fists';

export interface BrambleUnit {
  readonly unit: string;
  readonly body: 'imp' | 'dryad' | 'crone' | 'stalker' | 'lord' | 'hedge';
  /** The star: in bud, all thorns, in full bloom. */
  readonly bloom: 1 | 2 | 3;
  readonly weapon: BrambleWeapon;
  /** The same weapon in the other hand. */
  readonly pair?: boolean;
  readonly style: 'melee' | 'shoot' | 'spell';
  readonly face: BrambleFace;
  readonly colours: {
    readonly skin: string;
    readonly hair: string;
    /** The flower of the line. */
    readonly flower: string;
    readonly garb?: string;
    /** The light in the eyes and the magic. */
    readonly light?: 'gold' | 'ember' | 'frost' | 'magic';
  };
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'ABCD',
  'efgn',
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
const BARK: Tones = ['w', 'x', 'y'];
const FAR_BARK: Tones = ['x', 'y', 'y'];
const HAIR: Tones = ['h', 'i', 'j'];
const PETAL: Tones = ['e', 'f', 'g'];
const FAR_PETAL: Tones = ['f', 'g', 'n'];
const ROSE: Tones = ['~', '!', '?'];
const THORN: Tones = ['W', 'W', 'z'];

function keysOf(k: BrambleUnit): Record<string, SpriteKey> {
  const c = k.colours;
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    r: { ramp: 'umber', tone: 2 },
    ...group(c.skin, 'klm'),
    ...group(c.hair, 'hij'),
    ...group('bramble', 'PQRS'),
    ...group(c.garb ?? 'umber', 'ABCD'),
    ...group(c.flower, 'efgn'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('linen', 'Wzd'),
    ...group('steel', 'stuv'),
    ...group('gold', 'GH'),
    ...group('gold', 'YZ'),
    ...group(c.light ?? 'gold', 'abc'),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

const ONE_HAND: Record<Beat, Hold> = {
  rest: { main: [13, 11], off: [-5, 13], angle: 28 },
  up: { main: [13, -3], off: [-7, 8], angle: -28 },
  fwd: { main: [16, 2], off: [-8, 9], angle: 60 },
  strike: { main: [15, 8], off: [-9, 9], angle: 102 },
};
const PAIR: Record<Beat, Hold> = {
  rest: { main: [15, 11], off: [-7, 16], angle: 62, offAngle: 140 },
  up: { main: [14, -3], off: [-9, 4], angle: -14, offAngle: 20 },
  fwd: { main: [16, 3], off: [4, 9], angle: 66, offAngle: 80 },
  strike: { main: [17, 9], off: [8, 4], angle: 112, offAngle: 64 },
};
const CASTER: Record<Beat, Hold> = {
  rest: { main: [15, 14], off: [-6, 15], angle: 4 },
  up: { main: [14, 3], off: [-13, 3], angle: 2 },
  fwd: { main: [15, 4], off: [-11, 8], angle: 34 },
  strike: { main: [16, 5], off: [-11, 9], angle: 54 },
};
const HOLDS: Record<BrambleWeapon, Record<Beat, Hold>> = {
  thornclub: ONE_HAND,
  thornknife: PAIR,
  bow: {
    rest: { main: [13, 12], off: [-5, 15], angle: 14 },
    up: { main: [15, 5], off: [9, 6], angle: 4 },
    fwd: { main: [16, 2], off: [1, 2], angle: 0, drawn: true },
    strike: { main: [16, 2], off: [-3, 1], angle: 0 },
  },
  thornscythe: {
    rest: { main: [14, 12], off: [-6, 16], angle: 4 },
    up: { main: [12, 0], off: [6, 6], angle: -34 },
    fwd: { main: [14, 2], off: [7, 8], angle: 40 },
    strike: { main: [15, 7], off: [7, 11], angle: 80 },
  },
  budstaff: CASTER,
  thornstaff: CASTER,
  rosestaff: CASTER,
  nightstaff: CASTER,
  fists: {
    rest: { main: [22, 18], off: [-16, 18], angle: 0 },
    up: { main: [19, -5], off: [-12, 7], angle: 0 },
    fwd: { main: [25, 2], off: [-13, 10], angle: 0 },
    strike: { main: [27, 12], off: [-16, 11], angle: 0 },
  },
  hand: {
    rest: { main: [16, 13], off: [-11, 17], angle: 0 },
    up: { main: [12, -5], off: [-14, 2], angle: 0 },
    fwd: { main: [18, 1], off: [-13, 6], angle: 0 },
    strike: { main: [22, 4], off: [-13, 8], angle: 0 },
  },
};

/** One unit's drawing hand: every pose becomes the layer under the garland, the garland, and the layer over it. */
class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();

  constructor(private readonly k: BrambleUnit) {
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ['x.........W.', 'xxxxxxxxxWWz', 'x.........z.'] },
      SIGNATURE_PARTS['sig_bramble_thorns'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    this.parts.set('fallen', this.fallen());
  }

  // ---- What grows: stems, leaves and flowers.

  /** A stem along `path`, a thorn at every few pixels, left and right by turns. */
  private stem(ink: Ink, path: (t: number) => Pt, thick: number, t: Tones, thorns = 5, size = 2.6): void {
    let from = path(0);
    let run = 0;
    let side = 1;
    const spikes: [Pt, Pt][] = [];
    for (let i = 1; i <= 24; i++) {
      const to = path(i / 24);
      const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 0.01;
      ink.limb(from, to, Math.max(0.5, thick * (1.1 - (i / 24) * 0.55)), t);
      run += d;
      if (run >= thorns) {
        run = 0;
        side = -side;
        const n: Pt = [((to[1] - from[1]) / d) * side, (-(to[0] - from[0]) / d) * side];
        const reach = thick * 0.6 + size;
        spikes.push([to, [to[0] + n[0] * reach, to[1] + n[1] * reach]]);
      }
      from = to;
    }
    for (const [a, b] of spikes) {
      ink.limb([lerp(a[0], b[0], 0.45), lerp(a[1], b[1], 0.45)], b, 0.45, THORN);
    }
  }

  /** A pointed leaf from its stalk to its tip, a rib down the middle. */
  private leaf(ink: Ink, a: Pt, b: Pt, wide: number, [lit, body, dark]: Tones): void {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    for (let t = 0; t <= len; t += 0.4) {
      const w = Math.sin(Math.min(1, (t / len) * 1.15 + 0.12) * Math.PI) * wide;
      for (let s = -w; s <= w; s += 0.4) {
        const up = (ux * s < 0 ? 1 : ux * s > 0 ? -1 : 0) + (uy * s > 0 ? 0.5 : 0);
        ink.set(
          a[0] + ux * t - uy * s,
          a[1] + uy * t + ux * s,
          Math.abs(s) < 0.4 ? dark : up > 0 ? lit : body,
        );
      }
    }
  }

  /** A rose, its petals wound about each other. */
  private rose(ink: Ink, x: number, y: number, r: number, t: Tones = ROSE): void {
    for (let v = -r - 1; v <= r + 1; v++)
      for (let u = -r - 1; u <= r + 1; u++) {
        const d = Math.hypot(u, v);
        const a = Math.atan2(v, u);
        if (d > r + Math.cos(a * 5) * 0.5) continue;
        const wind = Math.sin(d * 2 - a);
        ink.set(x + u, y + v, wind > 0.4 ? t[0] : wind < -0.65 || u + v > r * 1.1 ? t[2] : t[1]);
      }
  }

  /** An open flower: five petals with dark between them, and an eye. */
  private flower(ink: Ink, x: number, y: number, r: number, t: Tones = PETAL, turn = 0): void {
    ink.blob(x, y, r * 0.8, r * 0.8, [t[2], t[2], t[2]]);
    for (let i = 0; i < 5; i++) {
      const a = turn - Math.PI / 2 + (i * Math.PI * 2) / 5;
      const q: Pt = [x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66];
      ink.blob(q[0], q[1], r * 0.36, r * 0.36, [t[0], i > 0 && i < 3 ? t[1] : t[0], t[1]]);
    }
    const eye = Math.max(0.8, r * 0.27);
    ink.blob(x, y, eye, eye, this.k.colours.flower === 'brambleOchre' ? ['x', 'x', 'y'] : ['Y', 'Y', 'Z']);
  }

  /** A cushion of small leaves: the stuff hedges are made of. */
  private bush(ink: Ink, cx: number, cy: number, rx: number, ry: number, seed: number, far = false): void {
    const tones = far ? 'QRSS' : 'PQRS';
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const [u, v] = [(x - cx) / rx, (y - cy) / ry];
        const rag = scatter((x >> 1) * 57 + (y >> 1) * 131 + seed) * 0.3;
        if (Math.hypot(u, v) > 1.08 - rag) continue;
        // Each leaf a 3 by 3 tile, lit at its top left corner.
        const row = Math.floor(y / 3);
        const lx = (((x + (row % 2) * 2) % 4) + 4) % 4;
        const ly = ((y % 3) + 3) % 3;
        const light = (u + v) * 0.95 + (lx === 0 && ly === 0 ? -0.7 : lx + ly >= 4 ? 0.9 : 0) + 0.75;
        ink.set(x, y, tones.charAt(Math.max(0, Math.min(3, Math.round(light)))));
      }
  }

  /** A hanging skirt of pointed pieces, petals or leaves, in two rows. */
  private petals(
    ink: Ink,
    m: Pt,
    half: number,
    long: number,
    spread: number,
    n: number,
    wave: number,
    flow: number,
    near: Tones,
    far: Tones,
  ): void {
    for (const back of [true, false]) {
      const count = back ? n + 1 : n;
      for (let i = 0; i < count; i++) {
        const f = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
        const sway = Math.sin(wave + i * 0.8) * 0.9 - flow * 1.6;
        this.leaf(
          ink,
          [m[0] + f * half * 0.8, m[1] - 1],
          [m[0] + f * (half + spread) + sway, m[1] + long - Math.abs(f) * long * 0.22 - (back ? 0 : 1.5)],
          Math.max(1.8, ((half + spread) / count) * 1.5),
          back ? far : near,
        );
      }
    }
  }

  /** What is left on the ground: a heap of briar with his cloth caught in it, and a flower on top. */
  private fallen(): SpritePart {
    const { k } = this;
    const ink = new Ink(60, 40, 37);
    const big = k.body === 'hedge' ? 1.35 : k.body === 'imp' ? 0.85 : 1;
    const w = (11 + k.bloom * 1.4) * big;
    const h = (6 + k.bloom) * big;
    ink.limb([22 - w * 0.9, 36], [22 + w * 1.2, 36], 1.6, TEAM);
    this.bush(ink, 23, 38 - h * 0.8, w, h, 7);
    for (const [x, lean] of [
      [-0.7, -7],
      [0, 5],
      [0.7, 9],
    ] as const)
      this.stem(
        ink,
        (t) => [23 + x * w + lean * t, 36 - h * 0.7 - Math.sin(t * 2.4) * (4 + k.bloom)],
        1,
        BARK,
        4,
        2,
      );
    ink.limb([22 - w * 0.5, 36.5 - h * 0.7], [22 + w * 0.3, 35], 1.9, TEAM);
    // Himself, face up among the leaves.
    if (k.body !== 'hedge') {
      const face = BRAMBLE_FACES[k.face];
      const y = 38 - face.length;
      this.leaf(ink, [38, 30], [47, 25], 2, HAIR);
      this.leaf(ink, [38, 33], [48, 33], 2.2, HAIR);
      ink.stamp(face, 29, y);
    } else ink.stamp(['oooooooo', 'ocooooco', 'oocooco.'], 26, 31);
    if (k.bloom === 1) this.rose(ink, 16, 38 - h * 1.5, 2);
    else if (k.bloom === 2) for (const x of [13, 21]) this.rose(ink, x, 38 - h * 1.4, 2.2);
    else this.flower(ink, 17, 38 - h * 1.45, 5.5);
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
    return [...body, ...fx];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { bloom } = k;
    const is = (b: BrambleUnit['body']): boolean => k.body === b;
    const [imp, dryad, crone, stalker, lord, hedge] = [
      is('imp'),
      is('dryad'),
      is('crone'),
      is('stalker'),
      is('lord'),
      is('hedge'),
    ];
    const floats = lord && bloom === 3;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const sink = p.sink ?? 0;
    const stoop = crone
      ? bloom === 1
        ? 6
        : bloom === 2
          ? 2
          : 0
      : stalker
        ? 5 - bloom
        : imp
          ? 1
          : hedge
            ? 2
            : 0;
    const low = imp
      ? 5 - bloom
      : stalker
        ? 4 - bloom
        : hedge
          ? 2
          : lord
            ? 0
            : dryad
              ? -1
              : crone && bloom === 1
                ? 2
                : 0;
    const long = imp
      ? 9 + bloom
      : dryad
        ? 13
        : stalker
          ? 12 + bloom
          : lord
            ? 14
            : hedge
              ? 15 + bloom
              : 13 + (bloom > 1 ? 1 : 0);
    const hip: Pt = [25 + dx, 53 + low + sink];
    const chest: Pt = [hip[0] + (p.lean ?? 0) + stoop, hip[1] - long];
    const wide = imp
      ? 6 + bloom * 0.8
      : dryad
        ? 4.8
        : crone
          ? 5.6 + bloom * 0.3
          : stalker
            ? 5 + bloom * 0.4
            : lord
              ? 5.6 + bloom * 0.4
              : 9.5 + bloom * 1.6;
    const waist = imp ? 7 + bloom * 0.7 : dryad ? 3.4 : stalker ? 3.8 : hedge ? 9 + bloom * 1.6 : 5;
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 2];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 2];
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 6 + hx + Math.round(stoop / 2);
    const headY = cy - (imp ? 11 : hedge ? 5 : 12) + hy + (hedge ? 0 : Math.round(stoop / 3));
    /** The middle of the face. */
    const mid: Pt = [headX + 6, headY + 5];

    // ---- Behind him.
    if (imp) {
      // Thorns down his back, longer with each star.
      const n = 5 + bloom * 2;
      for (const row of [1, 0]) {
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          const from: Pt = [lerp(cx - 2, hip[0] - waist + 2, t), lerp(cy - 4, hip[1] + 2, t)];
          const a = lerp(-0.45, -2.1, t) + Math.sin(wave + i) * 0.05 - flow * 0.05;
          const len = (6.5 + bloom * 2.2) * (0.75 + Math.sin(t * Math.PI) * 0.4) + (row ? 3 : 0);
          const to: Pt = [from[0] + Math.sin(a) * len, from[1] - Math.cos(a) * len];
          under.limb(from, to, 1.3, row ? FAR_BARK : BARK);
          under.limb([lerp(from[0], to[0], 0.65), lerp(from[1], to[1], 0.65)], to, 0.7, THORN);
        }
        if (row) this.bush(under, hip[0] - 4, lerp(cy, hip[1], 0.45), waist + 1, 9 + bloom, 3, true);
      }
      if (bloom === 3)
        for (const [x, y] of [
          [-14, 1],
          [-16, 9],
        ] as const)
          this.flower(under, cx + x, cy + y, 3.6);
    }
    if (dryad) {
      // Hair of long leaves to the hip; a cloak of petals once she is in bloom.
      if (bloom === 3)
        for (const [i, a] of [-2.7, -2.25, -1.8, -1.35].entries()) {
          const len = 24 - i * 1.5;
          const w = a - flow * 0.06 + Math.sin(wave + i) * 0.05;
          this.leaf(
            under,
            [cx - 2, cy + 1],
            [cx - 2 + Math.sin(w) * len, cy + 1 - Math.cos(w) * len],
            4.6,
            i % 2 ? TEAM : FAR_TEAM,
          );
        }
      for (let i = 0; i < 4 + bloom; i++) {
        const l = 13 + bloom * 3 - i * 1.7;
        this.leaf(
          under,
          [mid[0] - 2 - i * 0.6, mid[1] - 3 + i],
          [mid[0] - 6 - i * 1.3 - flow * 2 + sway(1), mid[1] + l],
          1.9,
          i % 2 ? HAIR : ['i', 'j', 'j'],
        );
      }
    }
    if (crone) {
      if (bloom === 1) {
        // The thicket she carries, tied on with rope.
        this.bush(under, cx - 9, cy + 2, 9, 10, 11);
        for (const [x, y, lean] of [
          [-13, -5, -5],
          [-8, -7, -1],
          [-4, -6, 4],
        ] as const)
          this.stem(under, (t) => [cx + x + lean * t, cy + y - t * 9 + sway(t) * 0.5], 0.9, BARK, 3.4, 2);
        this.rose(under, cx - 12, cy - 1, 2);
        this.rose(under, cx - 7, cy + 5, 1.7);
      } else {
        // Briars rising behind her like a great collar; in bloom, a rose on each.
        const arms = bloom === 2 ? [-1.15, -0.75, -0.35, 0.5, 0.95] : [-1.45, -1, -0.55, 0.6, 1.05];
        arms.forEach((a, i) => {
          const len = (bloom === 2 ? 21 : 23) - Math.abs(a) * 2;
          const curl = (t: number): Pt => {
            const r = a + Math.sign(a) * t * (bloom === 3 ? 0.55 : 0.15) + Math.sin(wave + i) * 0.05 * t;
            return [cx + Math.sin(r) * len * t * 1.1, cy + 3 - Math.cos(r) * len * t];
          };
          this.stem(under, curl, 1.7, BARK, 3.6, 2.7);
          const tip = curl(1);
          if (bloom === 3) this.rose(under, tip[0], tip[1], 3);
          else under.limb(tip, [tip[0] + Math.sign(a), tip[1] - 2], 0.6, THORN);
        });
      }
    }
    if (stalker) {
      if (bloom === 3)
        // The reaper's cloak of briar tails, whipping behind her.
        for (let i = 0; i < 6; i++) {
          const a = lerp(-2.95, -1.25, i / 5) - flow * 0.07;
          this.stem(
            under,
            (t) => {
              const r = a + Math.sin(wave + i + t * 3) * 0.16 * t;
              return [cx - 2 + Math.sin(r) * 21 * t, cy + 2 - Math.cos(r) * (i < 3 ? 27 : 20) * t];
            },
            1.9,
            i % 2 ? BARK : FAR_LEAF,
            4,
            2.6,
          );
        }
      // The cloak in the side's colour, cut into leaves at the hem.
      this.petals(
        under,
        [cx - 5, cy + 2],
        wide,
        15 + bloom * 4,
        bloom * 1.6 + 3,
        3 + bloom,
        wave,
        flow,
        TEAM,
        FAR_TEAM,
      );
      // A braid like a tail, a thorn at its end.
      const tail = 14 + bloom * 3;
      this.stem(
        under,
        (t) => [
          mid[0] - 3 - Math.sin(t * 1.6) * tail * 0.8 - flow * t * 2,
          mid[1] - 2 + t * t * tail * 0.8 + Math.sin(wave + t * 4) * 1.4 * t,
        ],
        2,
        HAIR,
        4,
        2,
      );
    }
    if (lord) {
      const hem = FLOOR - (floats ? 7 : 3) - flow * 1.6;
      if (bloom > 1)
        under.pleats(
          cy,
          hem,
          (t) => [
            cx - wide - 2 - t * (5 + bloom) - flow * 3 * t + sway(t),
            cx + wide - 1 + t * 2 - flow * 3 * t + sway(t),
          ],
          'TUVX',
          wave,
        );
      if (bloom === 3) {
        // The Briar Crown: a wreath of thorns wider than his shoulders, turning behind his head.
        const [mx, my, r] = [mid[0] - 1, mid[1] + 3, 15];
        for (const [phase, t] of [
          [0, FAR_BARK],
          [2.1, BARK],
          [4.2, BARK],
        ] as const) {
          let from: Pt | null = null;
          for (let i = 0; i <= 60; i++) {
            const a = (i / 60) * Math.PI * 2;
            const d = r + Math.sin(a * 5 + phase) * 1.7;
            const to: Pt = [mx + Math.cos(a) * d, my + Math.sin(a) * d];
            if (from) under.limb(from, to, 0.9, t);
            from = to;
          }
        }
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + Math.sin(wave) * 0.07;
          const out = i % 2 ? 4.5 : 3;
          under.limb(
            [mx + Math.cos(a) * (r + 1), my + Math.sin(a) * (r + 1)],
            [mx + Math.cos(a) * (r + out), my + Math.sin(a) * (r + out)],
            0.6,
            THORN,
          );
        }
        for (const a of [-2.7, -0.35, 0.65, 2.5])
          this.flower(under, mx + Math.cos(a) * r, my + Math.sin(a) * r, 3.8);
      }
    }
    if (hedge) {
      if (bloom > 1)
        // Boughs over its shoulders.
        for (const [a, len] of (bloom === 2
          ? [
              [-0.85, 21],
              [-0.35, 21],
              [0.55, 19],
            ]
          : [
              [-1.0, 24],
              [-0.62, 25],
              [-0.24, 23],
              [0.4, 22],
              [0.85, 23],
            ]) as readonly Pt[]) {
          const way = (t: number): Pt => [
            cx + Math.sin(a) * len * t + sway(t) * 0.4,
            cy + 4 - Math.cos(a) * len * t,
          ];
          this.stem(under, way, 2.4, BARK, 5, 3);
          const tip = way(1);
          this.bush(
            under,
            tip[0],
            Math.max(23, tip[1]),
            bloom === 2 ? 3.6 : 5.4,
            bloom === 2 ? 3 : 4.2,
            Math.round(a * 50),
          );
          if (bloom === 3) this.flower(under, tip[0], Math.max(22, tip[1] - 1), 3.6);
        }
      this.bush(under, cx - 5, cy + 5, wide + 1, 10 + bloom, 5, true);
    }

    // ---- Arms.
    const slim = imp ? 7.6 : hedge ? 10.5 : 8.8;
    const palm = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      if (hedge) {
        // A fist of knotted root.
        ink.blob(h[0], h[1], 3.6 + bloom * 0.5, 3.4 + bloom * 0.4, far ? FAR_BARK : BARK);
        for (const [x, y] of [
          [-2, -4.5],
          [1, -5],
          [4, -3.4],
        ] as const)
          ink.limb([h[0] + x * 0.8, h[1] + y * 0.8], [h[0] + x, h[1] + y - 1], 0.6, THORN);
        return;
      }
      ink.stamp(
        [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
        Math.round(h[0]) - 1,
        Math.round(h[1]) - 1,
      );
      if (stalker || floats)
        for (const y of [-1, 1]) ink.limb([h[0] + 2, h[1] + y], [h[0] + 3.4, h[1] + y + 0.6], 0.4, THORN);
    };
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const bend = joint(from, to, slim, slim, 1);
      // A hedge's elbow is kept inside the frame.
      const elbow: Pt = hedge ? [Math.max(7 + bloom * 0.4, bend[0]), bend[1]] : bend;
      const wrist: Pt = [lerp(elbow[0], to[0], 0.85), lerp(elbow[1], to[1], 0.85)];
      const cuff: Pt = [lerp(elbow[0], to[0], 0.35), lerp(elbow[1], to[1], 0.35)];
      if (hedge) {
        const t = far ? FAR_BARK : BARK;
        ink.limb(from, elbow, 3.2 + bloom * 0.4, t);
        ink.limb(elbow, to, 2.7 + bloom * 0.4, t);
        // A vine wound down it.
        for (let i = 0; i <= 8; i++) {
          const f = i / 8;
          const q: Pt =
            f < 0.5
              ? [lerp(from[0], elbow[0], f * 2), lerp(from[1], elbow[1], f * 2)]
              : [lerp(elbow[0], to[0], f * 2 - 1), lerp(elbow[1], to[1], f * 2 - 1)];
          ink.blob(q[0] + Math.sin(i * 2.2) * 2.4, q[1], 1.2, 1, far ? FAR_LEAF : LEAF);
        }
        if (bloom > 1) this.bush(ink, elbow[0], elbow[1], 4.2, 3.4, 21, far);
        return;
      }
      if (crone || lord) {
        // Sleeves that open into a leaf or a bell flower.
        const t = lord ? (far ? FAR_GARB : GARB) : far ? FAR_LEAF : LEAF;
        ink.limb(from, elbow, 2.7, t);
        ink.limb(elbow, wrist, 2.5, t);
        this.leaf(ink, cuff, [wrist[0] - 1 - flow + sway(0.6), wrist[1] + 9 + bloom], 3, t);
        ink.limb([wrist[0], wrist[1] - 2], [wrist[0], wrist[1] + 2.4], 0.7, far ? FAR_PETAL : PETAL);
        return;
      }
      const t = far ? FAR_SKIN : SKIN;
      const thick = imp ? 2.5 : dryad ? 1.6 : 2;
      ink.limb(from, elbow, thick, t);
      ink.limb(elbow, to, thick - 0.3, t);
      if (dryad)
        this.stem(
          ink,
          (q) => [lerp(cuff[0], wrist[0], q) + Math.sin(q * 9) * 1.4, lerp(cuff[1], wrist[1], q)],
          0.5,
          far ? FAR_LEAF : LEAF,
          99,
        );
      else {
        // Bark bound to the forearm, a thorn at the elbow.
        ink.limb(cuff, wrist, thick + 0.6, far ? FAR_BARK : BARK);
        ink.limb([elbow[0] - 1, elbow[1]], [elbow[0] - 4 - bloom * 0.4, elbow[1] - 1.6], 0.6, THORN);
      }
    };
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-6, 12]);
    const wield = (ink: Ink, to: Pt, angle: number): void => {
      if (k.weapon === 'hand' || k.weapon === 'fists') return;
      const w = weaponAt(
        k.weapon,
        angle,
        k.weapon === 'bow' && p.drawn ? [offHand[0] - hand[0], offHand[1] - hand[1]] : null,
      );
      ink.stamp(w.part.rows, Math.round(to[0]) - w.grip[0], Math.round(to[1]) - w.grip[1]);
      if (k.weapon === 'bow' && bloom > 1) {
        // The bow is still alive: leaves at its tips, then flowers.
        const a = (angle * Math.PI) / 180;
        for (const s of [-1, 1]) {
          const q: Pt = [to[0] + Math.sin(a) * 15 * s, to[1] - Math.cos(a) * 15 * s];
          if (bloom === 3) this.flower(ink, q[0], q[1], 3);
          else this.leaf(ink, q, [q[0] + 5, q[1] - s * 3], 1.7, LEAF);
        }
      }
    };
    const inFront = p.main[0] >= 12;
    if (!inFront) {
      arm(under, farSh, hand, true);
      wield(under, hand, p.angle);
      palm(under, hand, true);
    }

    // ---- Legs.
    const nearFoot = add(
      [(hedge ? 17 - bloom : imp ? 19 : stalker ? 17 : 20) + dx, FLOOR - 1],
      p.near ?? [0, 0],
    );
    const farFoot = add(
      [(hedge ? 32 + bloom : imp ? 29 : stalker ? 31 : 28) + dx, FLOOR - 1],
      p.far ?? [0, 0],
    );
    const robed = crone || lord;
    if (!robed)
      for (const [side, foot, far] of [
        [1, farFoot, true],
        [-1, nearFoot, false],
      ] as const) {
        const from = add(hip, [side * (hedge ? 6 : imp ? 3.6 : 2.6), 1]);
        const span = (Math.hypot(foot[0] - from[0], foot[1] - from[1]) || 1) / 2;
        const reach = Math.max(imp ? 6.4 : 8.6, Math.min(span + 0.3, 10)) + (stalker ? 0.8 : 0);
        const knee = joint(from, foot, reach, reach, -1);
        if (hedge) {
          const t = far ? FAR_BARK : BARK;
          under.limb(from, knee, 4.4 + bloom * 0.4, t);
          under.limb(knee, foot, 3.4 + bloom * 0.3, t);
          // Roots for toes.
          for (const x of [-5, -1.5, 3, 6])
            under.limb([foot[0], foot[1] - 2], [foot[0] + x, foot[1]], 1.1, t);
          continue;
        }
        const t: Tones = imp
          ? far
            ? FAR_SKIN
            : SKIN
          : dryad
            ? far
              ? FAR_SKIN
              : SKIN
            : far
              ? FAR_GARB
              : GARB;
        under.limb(from, knee, imp ? 3 : dryad ? 2.3 : 2.5, t);
        under.limb(knee, foot, imp ? 2.4 : 1.7, t);
        if (dryad)
          this.leaf(
            under,
            [foot[0] - 0.5, foot[1] + 1],
            [knee[0] + 0.5, knee[1] + 1],
            2,
            far ? FAR_LEAF : LEAF,
          );
        if (stalker)
          under.limb(
            [knee[0], knee[1]],
            [lerp(knee[0], foot[0], 0.8), lerp(knee[1], foot[1], 0.8)],
            2.2,
            far ? FAR_BARK : BARK,
          );
        under.limb(
          [foot[0] - 1, foot[1]],
          [foot[0] + (imp ? 4.6 : 3.6), foot[1]],
          imp ? 1.7 : 1.2,
          imp ? t : far ? FAR_BARK : BARK,
        );
        if (imp || stalker) under.limb([foot[0] + 5, foot[1]], [foot[0] + 6, foot[1] + 0.4], 0.5, THORN);
      }

    // ---- The trunk.
    const flank = (t: number): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const half = lerp(wide - 0.5, waist, Math.min(1, t * 1.2)) + (imp ? Math.sin(t * 3) * 1.6 : 0);
      return [m - half, m + half - 1];
    };
    if (robed) {
      const left = Math.min(nearFoot[0], farFoot[0]) - (20 + dx);
      const right = Math.max(nearFoot[0], farFoot[0]) - (28 + dx);
      const grow = crone ? 3.5 + bloom * 2.2 : 3 + bloom * 0.6;
      const skirt = (t: number): Pt => {
        const m = hip[0] + t * 0.5 - flow * t * 2 + sway(t);
        const bell = crone && bloom === 3 ? Math.sin(Math.min(1, t * 1.25) * 1.57) : t;
        return [m - 5 - bell * grow + left * t, m + 5 + bell * grow + right * t];
      };
      under.form(chest[1], hip[1] + 1, flank, crone ? (bloom === 3 ? LEAF : TEAM) : GARB);
      if (crone && bloom === 3) {
        // Her gown is a rose the size of a barrel, upside down, petal over petal.
        for (let row = 0; row < 4; row++) {
          const t = 1 - row / 4;
          const y = lerp(hip[1] - 1, FLOOR - 1, t);
          const [l, r] = skirt(t);
          const n = 3 + (row % 2);
          for (let i = 0; i < n; i++) {
            const x = lerp(l + 3.4, r - 3.4, i / (n - 1));
            under.blob(x, y - 4, (r - l) / n / 1.55, 5.4, row % 2 ? TEAM : ROSE);
            under.limb(
              [x - 3, y + 0.4],
              [x + 2.4, y + 0.6],
              0.5,
              row % 2 ? ['V', 'V', 'X'] : ['?', '?', '='],
            );
          }
        }
      } else if (floats) {
        // He no longer needs feet: the robe ends in roots that feel for the ground.
        under.pleats(hip[1] - 2, FLOOR - 7, skirt, 'ABCD', wave);
        for (let i = 0; i < 7; i++) {
          const f = i / 6;
          const x = lerp(skirt(1)[0] + 1, skirt(1)[1] - 1, f);
          this.stem(
            under,
            (t) => [x + Math.sin(t * 5 + wave + i) * 1.3 - flow * t, FLOOR - 9 + t * (i % 2 ? 8 : 10)],
            1.4,
            i % 2 ? FAR_BARK : BARK,
            99,
          );
        }
      } else {
        under.pleats(hip[1] - 2, FLOOR, skirt, crone ? 'TUVX' : 'ABCD', wave);
        // Leaves sewn over the hem, row on row.
        const rows = crone ? 2 : 1;
        for (let row = 0; row < rows; row++) {
          const t = 0.98 - row * 0.34;
          const [l, r] = skirt(t);
          const n = 6 - row;
          for (let i = 0; i < n; i++) {
            const x = lerp(l + 1, r - 1, i / (n - 1));
            const y = lerp(hip[1], FLOOR - 1, t);
            this.leaf(
              under,
              [x, y - 7],
              [x + (i - n / 2) * 0.4, y + 0.5],
              1.9,
              i > n * 0.55 ? FAR_LEAF : LEAF,
            );
          }
        }
      }
      if (lord) {
        // The coat's front: a vine up the middle, a flower at the belt; the first star wears the side as a sash.
        if (bloom === 1)
          under.pleats(
            hip[1] - 1,
            FLOOR - 4,
            (t) => [hip[0] - 3 - t + sway(t) - flow * t, hip[0] + 3 + t * 2 + sway(t) - flow * t],
            'TUVX',
            wave,
          );
        else
          this.stem(
            under,
            (t) => [hip[0] + 1 + Math.sin(t * 6) * 1.4 - flow * t, hip[1] + t * (floats ? 9 : 13)],
            0.8,
            LEAF,
            4,
            1.6,
          );
        under.limb([hip[0] - 4, hip[1]], [hip[0] + 3, hip[1]], 1.1, ['Y', 'Y', 'Z']);
      }
    } else if (hedge) {
      this.bush(under, lerp(cx, hip[0], 0.8), hip[1] - 1, waist + 1.5, 7, 9);
      this.bush(under, cx, cy + 6, wide + 2, 11 + bloom * 0.5, 15);
      // Ribs of root round the hollow where the rose burns.
      const g: Pt = [cx + 3, cy + 11];
      under.blob(g[0], g[1], 6 + bloom * 0.4, 5.6, ['o', 'o', 'o']);
      this.rose(under, g[0], g[1], 3.2 + bloom * 0.5);
      for (const [x, r] of [
        [-5.5, -1],
        [5.5, 1],
      ] as const)
        for (let i = 0; i < 3; i++)
          under.limb(
            [g[0] + x * 1.25, g[1] - 5 + i * 4.6],
            [g[0] + x * 0.45, g[1] - 4 + i * 3.6 + r * 0.4],
            0.9,
            BARK,
          );
      if (bloom === 2) {
        // Slabs of bark laced over the belly.
        for (const x of [-10, -3])
          under.form(hip[1] - 3, hip[1] + 6, (t) => [hip[0] + x + t, hip[0] + x + 6 - t], BARK);
      }
      // The side's colour: a torn standard caught in its side.
      under.pleats(
        hip[1] + 1,
        hip[1] + 11 + bloom,
        (t) => [
          hip[0] - 4 - bloom * 1.6 - t + sway(t) - flow * t,
          hip[0] + 2 + bloom * 1.4 + t + sway(t) - flow * t,
        ],
        'TUVX',
        wave,
      );
    } else {
      under.form(chest[1], hip[1] + 1, flank, imp ? SKIN : dryad ? LEAF : GARB);
      if (imp) {
        under.blob(hip[0] + 2, hip[1] - 4, waist - 2.4, 5, ['k', 'k', 'l']);
        under.pleats(
          hip[1] - 1,
          hip[1] + 7 + bloom,
          (t) => [hip[0] - waist + 1 - flow * t + sway(t), hip[0] + waist - 1 - flow * t + sway(t)],
          'TUVX',
          wave,
        );
        for (let x = -waist; x < waist; x++) under.set(hip[0] + x, hip[1] - 1, x < 0 ? 'w' : 'x');
      }
      if (dryad)
        this.petals(
          under,
          [hip[0], hip[1] - 1],
          3.4,
          11 + bloom * 1.5,
          3 + bloom * 1.6,
          3 + bloom,
          wave,
          flow,
          bloom === 3 ? PETAL : TEAM,
          bloom === 3 ? FAR_PETAL : FAR_TEAM,
        );
      if (stalker) {
        this.petals(under, [hip[0], hip[1] - 1], 3, 8 + bloom, 2, 4, wave, flow, LEAF, FAR_LEAF);
        for (const y of [4, 8]) under.limb([cx - 4, cy + y], [cx + 4, cy + y + 2], 0.7, BARK);
      }
    }

    // ---- The garland, and all that lies over it.
    const garland = SIGNATURE_PARTS['sig_bramble_thorns']?.rows ?? [];
    const gx = Math.round((hedge ? cx : headX + 6) - 8);
    const gy = Math.min(cy + (hedge ? 1 : 0), FLOOR + 1 - garland.length);
    const beneath = (x: number, y: number): string => {
      const mark = garland[y - gy]?.[x - gx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    raise(2, (ink) => {
      // Ears and hair behind the face, the face, then what grows on it.
      const ear = (side: 1 | -1, len: number, up: number, t: Tones): void =>
        this.leaf(
          ink,
          [mid[0] + side * 4.6, mid[1] + 1],
          [mid[0] + side * len, mid[1] - up + sway(0.3)],
          imp ? 2.8 : 1.7,
          t,
        );
      if (imp) {
        ear(1, 13, 4 + bloom, FAR_LEAF);
        ear(-1, 14, 5 + bloom, LEAF);
      } else if (lord) {
        ear(1, 10, 3, FAR_SKIN);
        ear(-1, 11, 4, SKIN);
      }
      if (hedge) ink.blob(mid[0], mid[1], 7.6 + bloom * 0.3, 7, BARK);
      ink.stamp(BRAMBLE_FACES[k.face], headX, headY);
      this.crownOf(ink, mid, headY, wave, flow);
    });

    if (inFront)
      raise(1, (ink) => {
        arm(ink, farSh, hand, true);
        wield(ink, hand, p.angle);
        palm(ink, hand, true);
      });
    if (floats)
      // Thorns circling the open hand of the Crown.
      for (let i = 0; i < 5; i++) {
        const a = wave + (i / 5) * Math.PI * 2;
        const q: Pt = [hand[0] + 2 + Math.cos(a) * 6.5, hand[1] - 3 + Math.sin(a) * 5];
        over.limb(q, [q[0] - Math.sin(a) * 2.2, q[1] + Math.cos(a) * 2.2], 0.8, ['W', 'a', 'b']);
      }
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      if (k.pair) wield(ink, offHand, p.offAngle ?? 40);
      palm(ink, offHand, false);
      if (imp) this.shield(ink, offHand);
    });
    raise(1, (ink) => {
      const [sx, sy] = nearSh;
      if (hedge) {
        this.bush(ink, sx, sy + 1, 6 + bloom, 5 + bloom * 0.6, 31);
        if (bloom > 1) this.rose(ink, sx - 1, sy, 1.6 + bloom * 0.4);
      } else if (imp) {
        if (bloom > 1) {
          // Bark over the shoulder, spiked.
          ink.blob(sx, sy, 4 + bloom * 0.4, 3.4, BARK);
          for (const x of [-3, 0, 3])
            ink.limb([sx + x, sy - 3], [sx + x * 1.4 - 1, sy - 6 - bloom * 0.5], 0.7, THORN);
        }
      } else if (stalker) this.leaf(ink, [sx + 4, sy - 2], [sx - 4 - bloom, sy + 5], 3.2, TEAM);
      else if (lord || crone) {
        // A mantle of leaves.
        for (const x of [3, 0, -3])
          this.leaf(
            ink,
            [sx + x + 1, sy - 2],
            [sx + x - 2, sy + 6],
            2,
            crone ? (HAIR.map((_, i) => LEAF[i]) as unknown as Tones) : LEAF,
          );
      } else this.leaf(ink, [sx + 2, sy - 1], [sx - 3, sy + 4], 2, bloom === 3 ? PETAL : LEAF);
    });

    if (bloom === 3 && !imp)
      // Petals on the air.
      for (let i = 0; i < 5; i++) {
        const t = (i * 0.23 + wave / 6.28) % 1;
        const x = cx - 20 + ((i * 17) % 44) + Math.sin(t * 6 + i) * 2;
        const y = lerp(cy - 14, FLOOR - 4, t);
        const ch = k.body === 'dryad' || k.body === 'lord' ? PETAL : ROSE;
        if (!over.get(Math.round(x), Math.round(y))) over.stamp([`${ch[0]}${ch[1]}`], x, y);
      }

    return [...this.add(under, `${id}u`), at('sig_bramble_thorns', gx, gy), ...this.add(over, `${id}o`)];
  }

  /** What grows on the head: the clearest sign of who this is and how many stars. */
  private crownOf(ink: Ink, mid: Pt, top: number, wave: number, flow: number): void {
    const { k } = this;
    const { bloom } = k;
    const [x, y] = mid;
    if (k.body === 'imp') {
      if (bloom === 1) {
        // An acorn's cup, worn low.
        ink.blob(x, top + 0.5, 7, 3.6, BARK);
        for (let i = -6; i <= 6; i += 2) ink.set(x + i, top + (i % 4 ? 0 : 1), 'y');
        ink.limb([x, top - 3], [x + 1, top - 6], 0.8, BARK);
      } else if (bloom === 2) {
        // A thistle in full spike.
        for (let i = -4; i <= 4; i++)
          ink.limb(
            [x + i, top],
            [x + i * 1.9 + Math.sin(wave) * 0.4, top - 9 + Math.abs(i) * 0.8],
            0.8,
            i % 2 ? PETAL : FAR_PETAL,
          );
        ink.blob(x, top + 0.6, 6.4, 3, LEAF);
        for (let i = -4; i <= 4; i += 4) ink.limb([x + i, top], [x + i, top + 1.6], 0.5, THORN);
      } else {
        // The warden's helm of bark, two horns of thorn, a flower between them.
        ink.blob(x, top + 1.4, 7.4, 4.4, BARK);
        ink.limb([x - 6, top + 4], [x + 6, top + 4], 0.8, ['Y', 'Y', 'Z']);
        for (const s of [-1, 1]) {
          ink.limb([x + s * 6, top + 1], [x + s * 10, top - 3], 1.7, s < 0 ? ROSE : ['!', '?', '?']);
          ink.limb([x + s * 10, top - 3], [x + s * 9, top - 9], 1, THORN);
        }
        this.flower(ink, x, top - 2, 4.6);
      }
    } else if (k.body === 'dryad') {
      ink.limb([x - 5, y - 3], [x + 3, y - 5], 1.5, HAIR);
      ink.limb([x - 6, y - 3], [x - 6, y + 5], 1.2, HAIR);
      if (bloom === 1) {
        // A bud closed over her head, its leaves folded back.
        this.leaf(ink, [x, y - 2], [x - 1, y - 16], 5.4, PETAL);
        for (const s of [-1, 1])
          this.leaf(ink, [x + s * 6, y - 2], [x + s * 3, y - 11], 2.4, s < 0 ? LEAF : FAR_LEAF);
      } else if (bloom === 2) {
        // Half open: petals flung up like a jester's cap.
        for (const [i, a] of [-1.25, 1.2, -0.65, 0.6, 0].entries())
          this.leaf(
            ink,
            [x + a * 3, y - 3],
            [x + Math.sin(a) * 14, y - 4 - Math.cos(a) * 11],
            2.9,
            i < 2 ? FAR_PETAL : PETAL,
          );
        ink.limb([x - 6, y - 3], [x + 6, y - 3], 1.1, LEAF);
      } else {
        // Wide open: a flower broader than her shoulders for a hat.
        const c: Pt = [x, y - 6];
        for (const back of [true, false])
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2 + (back ? 0.35 : 0) - Math.PI / 2;
            const [px, py] = [Math.cos(a) * (back ? 16.5 : 15), Math.sin(a) * (back ? 8.4 : 6.6)];
            // The petals over her brow droop less, to leave the face clear.
            this.leaf(
              ink,
              [c[0] + px * 0.2, c[1] + py * 0.2],
              [c[0] + px, c[1] + py * (py > 0 ? 0.45 : 1)],
              2.5,
              back ? ['g', 'g', 'n'] : PETAL,
            );
          }
        ink.blob(c[0], c[1] - 1, 5.4, 3.2, BARK);
        for (const q of [-3, -1, 1, 3]) ink.set(c[0] + q, c[1] - 1 + (q % 3 ? 0 : 1), 'Y');
      }
    } else if (k.body === 'crone') {
      if (bloom === 1) {
        // A scarf over her hair, knotted under the chin.
        ink.blob(x - 1.5, y - 5.4, 7, 4, LEAF);
        ink.limb([x - 7, y - 2], [x - 5, y + 6], 2, LEAF);
        this.rose(ink, x - 5, y - 4, 1.8);
      } else if (bloom === 2) {
        // Hair pinned high with thorns.
        ink.blob(x - 1, y - 6, 6.6, 4, HAIR);
        ink.blob(x - 3, y - 11, 4.6, 4, HAIR);
        ink.limb([x - 6.4, y - 4], [x - 6, y + 4], 1.4, HAIR);
        ink.limb([x - 10, y - 14], [x + 4, y - 8], 0.6, THORN);
        ink.limb([x + 3, y - 14], [x - 8, y - 8], 0.6, THORN);
        this.rose(ink, x + 1, y - 7, 2);
      } else {
        // Hair to the waist under a wreath of roses.
        ink.limb([x - 6.6, y - 3], [x - 8 - flow, y + 14 + Math.sin(wave)], 2.2, HAIR);
        ink.limb([x + 6.4, y - 2], [x + 7 - flow, y + 9], 1.3, ['i', 'j', 'j']);
        ink.blob(x, y - 5, 6.8, 3.4, HAIR);
        for (const [dx, dy, r] of [
          [-6.5, -4.4, 2.6],
          [6, -4.2, 2.4],
          [-3, -7.6, 2.8],
          [3, -7.6, 2.8],
          [0, -9, 2.4],
        ] as const)
          this.rose(ink, x + dx, y + dy, r);
      }
    } else if (k.body === 'stalker') {
      // A hood that comes to a point, then a mane, then horns of thorn.
      if (bloom === 1) {
        ink.blob(x - 1, y - 4, 7.4, 4.4, LEAF);
        ink.limb([x - 7, y - 2], [x - 6, y + 6], 1.7, LEAF);
        this.leaf(ink, [x - 1, y - 5], [x - 13, y - 9], 3.4, LEAF);
      } else {
        for (let i = 0; i < 7; i++) {
          const a = -1.75 + i * 0.36;
          const len = (bloom === 2 ? 11 : 9) + (i % 2) * 2;
          this.leaf(ink, [x - 2, y - 2], [x - 2 + Math.sin(a) * len, y - 2 - Math.cos(a) * len], 1.8, HAIR);
        }
        if (bloom === 3)
          for (const s of [-1, 1]) {
            ink.limb([x + s * 4, y - 5], [x + s * 9, y - 9], 1.6, ROSE);
            ink.limb([x + s * 9, y - 9], [x + s * 7, y - 16], 1, THORN);
          }
        ink.stamp(BRAMBLE_FACES.mask, x - 6, y - 5);
      }
    } else if (k.body === 'lord') {
      ink.limb([x - 5.6, y - 3], [x - 6.4, y + 8], 1.6, HAIR);
      ink.blob(x - 0.5, y - 4.4, 6.6, 3, HAIR);
      if (bloom === 3) {
        // The wreath stands behind him; on his brow, one circlet of gold.
        ink.limb([x - 6, y - 3], [x + 5.6, y - 3], 0.8, ['Y', 'Y', 'Z']);
        for (const i of [-4, 0, 4])
          ink.limb([x + i, y - 4], [x + i, y - 8 - (i ? 0 : 2)], 0.8, ['Y', 'Y', 'Z']);
        return;
      }
      // Antlers: twigs in bud, then a stag's full spread.
      const grown = bloom === 2;
      for (const s of [-1, 1]) {
        const t = s < 0 ? BARK : FAR_BARK;
        const a: Pt = [x + s * 3.4, y - 6];
        const b: Pt = [x + s * (grown ? 10 : 6), y - (grown ? 10 : 10)];
        const c: Pt = [x + s * (grown ? 13 : 7), y - (grown ? 16 : 15)];
        ink.limb(a, b, grown ? 1.4 : 1, t);
        ink.limb(b, c, grown ? 1.1 : 0.8, t);
        ink.limb(
          [x + s * (grown ? 7 : 4.8), y - 8],
          [x + s * (grown ? 6 : 3), y - (grown ? 15 : 12)],
          0.8,
          t,
        );
        if (grown) ink.limb([x + s * 11, y - 13], [x + s * 17, y - 15], 0.8, t);
        if (grown) this.flower(ink, x + s * 9.5, y - 9.6, 3, PETAL);
        else this.leaf(ink, c, [c[0] + s * 4, c[1] + 1], 1.4, LEAF);
      }
      ink.limb([x - 6, y - 4], [x + 6, y - 4], 0.9, LEAF);
    } else {
      // The hedge grows over its own brow.
      this.bush(ink, x - 1, top - 0.5, 8 + bloom, 3.6 + bloom * 0.4, 41);
      if (bloom === 1) {
        // Two shoots, just out.
        for (const s of [-1, 1])
          this.leaf(
            ink,
            [x, top - 3],
            [x + s * 5, top - 9 + Math.sin(wave) * 0.5],
            2,
            s < 0 ? LEAF : FAR_LEAF,
          );
      } else if (bloom === 2)
        for (const s of [-1.6, -0.6, 0.6, 1.6])
          this.stem(ink, (t) => [x + s * (3 + t * 3), top - 2 - t * 8], 1.2, BARK, 4, 2);
      else
        for (const [dx, dy, r] of [
          [-8, 0, 3.4],
          [7, 0, 3.2],
          [0, -3.4, 4.2],
        ] as const)
          this.flower(ink, x + dx, top + dy, r);
    }
  }

  /** The imp's shield: a slab of bark, then a boss of thorns, then a gate of woven briar. */
  private shield(ink: Ink, h: Pt): void {
    const { bloom } = this.k;
    const [x, y] = [h[0] - 1, h[1] - (bloom === 3 ? 1 : 0)];
    if (bloom < 3) {
      const r = 5.6 + bloom;
      if (bloom === 2)
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ink.limb(
            [x + Math.cos(a) * r, y + Math.sin(a) * r],
            [x + Math.cos(a) * (r + 2.6), y + Math.sin(a) * (r + 2.6)],
            0.6,
            THORN,
          );
        }
      ink.blob(x, y, r, r, BARK);
      // Rings of the tree it was cut from.
      for (const q of [r - 1.6, r - 3.6])
        for (let a = 0; a < 6.28; a += 0.14)
          ink.set(x + Math.cos(a) * q, y + Math.sin(a) * q, a > 5.4 || a < 2.4 ? 'y' : 'x');
      if (bloom === 2) this.rose(ink, x, y, 2.6);
      else ink.blob(x, y, 1.2, 1.2, LEAF);
      return;
    }
    for (let v = -11; v <= 11; v++)
      for (let u = -7; u <= 7; u++) {
        if (Math.abs(u) > 7 - Math.max(0, Math.abs(v) - 7) * 0.9) continue;
        const weave = (((u + v) % 5) + 5) % 5 === 0 || (((u - v) % 5) + 5) % 5 === 0;
        const rim = Math.abs(u) > 5.6 - Math.max(0, Math.abs(v) - 7) * 0.9 || Math.abs(v) > 9;
        ink.set(
          x + u,
          y + v,
          rim ? (u + v < 0 ? 'w' : 'x') : weave ? (u < 0 ? 'x' : 'y') : u < 0 ? 'Q' : 'R',
        );
      }
    for (const v of [-8, -2, 4]) ink.limb([x - 7, y + v], [x - 10, y + v - 2], 0.7, THORN);
    this.flower(ink, x, y, 5.2);
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'hand' || weapon === 'fists') return [];
    const ink = new Ink(W, H, FLOOR);
    const w = weaponAt(weapon, weapon === 'bow' ? 84 : 272, null);
    ink.stamp(w.part.rows, 68 - w.grip[0], FLOOR + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<BrambleWeapon, number>> = {
  thornknife: 60,
  thornscythe: 70,
  hand: 58,
  fists: 62,
};

function rigOf(k: BrambleUnit, d: Drawer): Rig {
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  return {
    holds: HOLDS[k.weapon],
    style: k.style,
    hover: k.body === 'lord' && k.bloom === 3,
    armBusy: k.pair === true || k.body === 'imp',
    shield: k.body === 'imp',
    slashX: REACH[k.weapon] ?? 64,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = at('fallen', 4, FLOOR + 1 - d.fallenRows);
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 6, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 10, lean: 4, head: [3, 4] }), 2),
        frame([...d.dropped(), { ...down, y: down.y - 1 }]),
        frame([...d.dropped(), down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function bramble(k: BrambleUnit): SpriteDef {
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
      offhand: k.pair ? k.weapon : k.body === 'imp' ? 'shield_bark' : null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: 'bramble',
        legs: 'umber',
        garb: k.colours.garb ?? 'umber',
        trim: k.colours.flower,
        headwear: null,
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
