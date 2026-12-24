/**
 * The Dragon Cult's body builder (spec 0154), drawn from joints (`joints.ts`) like the other faction kits.
 * One body to a line:
 *
 *   votary   a robe to the ground and a fire on a stick
 *   scale    a wall of scales, and a shield with a face on it
 *   breath   bare chested, baggy trousers, hands on fire
 *   kobold   knee high to anyone else, all snout and tail; the king has a cart
 *   hoard    as wide as he is tall, and rattles
 *   rider    on a wyvern, a real one
 *
 * One idea grows with the stars: the dragon comes through. A first star has made himself a costume of it; a second
 * has horns of his own and some scales; a third has the wings.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { CULT_FACES, gearBehind, gearOver, type CultFace, type CultGear } from './cultHeads';
import type { CultWeapon } from './cultArms';
import { breath, dragonHead, drawDragon, fallenDragon, flame, skinWing, type DragonLook } from './dragons';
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

export interface Cultist {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'votary' | 'scale' | 'breath' | 'kobold' | 'cart' | 'hoard' | 'rider';
  readonly weapon: CultWeapon | 'hand';
  /** People have a face and something on their head; kobolds and the Dragon Knight have their own. */
  readonly face?: CultFace;
  readonly gear?: CultGear;
  readonly shield?: 'scales' | 'maw' | 'lid';
  readonly skin?: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair?: string;
  /** Scales: a kobold's, a mount's, or the ones coming through. */
  readonly scales?: string;
  /** Wing skin. */
  readonly wings?: string;
  /** Neither a digger, a chief nor a king: just a kobold. */
  readonly pup?: boolean;
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'TUVX',
  'st56',
  'WzdD',
  'nef',
  'YGH8',
  'IJK7',
  'wxy',
  'LMN',
  '0%&@',
  '49g',
  '123',
  'rqu',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const RED: Tones = ['P', 'Q', 'R'];
const FAR_RED: Tones = ['Q', 'R', 'S'];
const TEAM: Tones = ['T', 'U', 'V'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const IRON: Tones = ['I', 'J', 'K'];
const FAR_IRON: Tones = ['J', 'K', '7'];
const BONE: Tones = ['W', 'z', 'd'];
const ASH: Tones = ['n', 'e', 'f'];
const LEATHER: Tones = ['L', 'M', 'N'];
const SCALE: Tones = ['0', '%', '&'];
const FAR_SCALE: Tones = ['%', '&', '@'];
const WOOD: Tones = ['w', 'x', 'y'];
const WINGSKIN: Tones = ['4', '9', 'g'];

export function cultKeys(
  unit: string,
  k: { skin?: string; hair?: string; scales?: string; wings?: string } = {},
): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(k.skin ?? 'skinTan', 'klm'),
    ...group(k.hair ?? 'hairDark', 'hij'),
    ...group(k.scales ?? 'crimson', '0%&@'),
    ...group(k.wings ?? 'ember', '49g'),
    ...group('cult', 'PQRS'),
    ...group('team', 'TUVX'),
    ...group('steel', 'st56'),
    ...group('linen', 'WzdD'),
    ...group('night', 'nef'),
    ...group('gold', 'YGH8'),
    ...group('darkSteel', 'IJK7'),
    ...group('wood', 'wxy'),
    ...group('leather', 'LMN'),
    ...group('ember', '123'),
    ...group('ember', 'abc'),
    ...group('crimson', 'rqu'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

// ---------- how each body holds what it holds ----------

const PRAY: Record<Beat, Hold> = {
  rest: { main: [13, 8], off: [-9, 7], angle: 4 },
  up: { main: [11, -4], off: [-13, -5], angle: 6 },
  fwd: { main: [14, 1], off: [-11, 3], angle: 24 },
  strike: { main: [17, 5], off: [-11, 7], angle: 56 },
};
const GUARD: Record<Beat, Hold> = {
  rest: { main: [17, 12], off: [-9, 13], angle: 24 },
  up: { main: [10, -8], off: [-9, 11], angle: -30 },
  fwd: { main: [18, -1], off: [-9, 12], angle: 54 },
  strike: { main: [20, 9], off: [-11, 13], angle: 100 },
};
const CLEAVE: Record<Beat, Hold> = {
  rest: { main: [18, 13], off: [-15, 14], angle: 30 },
  up: { main: [10, -9], off: [-1, -5], angle: -34 },
  fwd: { main: [20, -1], off: [8, 3], angle: 54 },
  strike: { main: [21, 10], off: [11, 11], angle: 102 },
};
const FISTS: Record<Beat, Hold> = {
  rest: { main: [13, 5], off: [-6, 8], angle: 0 },
  up: { main: [4, 6], off: [9, 3], angle: 0 },
  fwd: { main: [15, 1], off: [-3, 6], angle: 0 },
  strike: { main: [19, 2], off: [-7, 7], angle: 0 },
};
const DIG: Record<Beat, Hold> = {
  rest: { main: [11, 8], off: [-7, 8], angle: 10 },
  up: { main: [8, -5], off: [-8, 1], angle: -20 },
  fwd: { main: [13, 1], off: [-7, 4], angle: 44 },
  strike: { main: [15, 6], off: [-6, 7], angle: 100 },
};
const RIDE: Record<Beat, Hold> = {
  rest: { main: [11, 7], off: [5, 10], angle: 52 },
  up: { main: [6, -4], off: [4, 9], angle: 28 },
  fwd: { main: [11, 2], off: [6, 9], angle: 80 },
  strike: { main: [16, 7], off: [7, 9], angle: 96 },
};

// ---------- where it all stands ----------

interface Stage {
  readonly w: number;
  readonly h: number;
  readonly floor: number;
  readonly anchor: { readonly x: number; readonly y: number };
  readonly fx: Pt;
}
const stage = (w: number, more: number, inset: number, fx: Pt): Stage => ({
  w,
  h: H + more,
  floor: FLOOR + more,
  anchor: { x: ANCHOR.x + inset, y: ANCHOR.y + more },
  fx,
});
const STAND = stage(W + 14, 0, 10, [12, 0]);
const TALL = stage(W + 22, 26, 16, [22, 12]);
const MOUNTED = stage(W + 54, 28, 30, [46, 2]);
const stageOf = (k: Cultist): Stage =>
  k.body === 'rider' ? MOUNTED : k.star === 3 || k.body === 'votary' || k.body === 'cart' ? TALL : STAND;
const holdsOf = (k: Cultist): Record<Beat, Hold> => {
  if (k.pup) return { ...DIG, rest: { main: [12, 10], off: [-6, 9], angle: 58 } };
  if (k.body === 'scale') return k.shield ? GUARD : CLEAVE;
  return { votary: PRAY, breath: FISTS, kobold: DIG, cart: DIG, hoard: PRAY, rider: RIDE }[k.body];
};

const MOUNTS: Readonly<Record<1 | 2 | 3, DragonLook>> = {
  1: { legs: 2, leg: 18, long: 14, deep: 6.6, neck: 19, wing: 32, tail: 26, z: 0.82, horns: 0 },
  2: {
    legs: 2,
    leg: 20,
    long: 13,
    deep: 7.4,
    neck: 15,
    wing: 36,
    tail: 28,
    z: 0.92,
    horns: 1,
    barding: true,
  },
  3: { legs: 2, leg: 21, long: 17, deep: 8.6, neck: 24, wing: 41, tail: 31, z: 1.06, horns: 2, molten: true },
};

/** Scales over anything already drawn in `tones`, in lapping rows. */
function scaled(ink: Ink, [x0, x1]: Pt, [y0, y1]: Pt, on: string, dark: string, lit: string): void {
  for (let y = Math.floor(y0); y <= y1; y++)
    for (let x = Math.floor(x0); x <= x1; x++) {
      if (!on.includes(ink.get(x, y) || '!')) continue;
      const row = Math.floor(y / 3);
      const u = (((x + (row % 2) * 2) % 4) + 4) % 4;
      const v = ((y % 3) + 3) % 3;
      if ((v === 2 && u !== 1 && u !== 2) || (v === 1 && u === 0)) ink.set(x, y, dark);
      else if (v === 0 && u === 1) ink.set(x, y, lit);
    }
}
/** Loose money, heaped between two points. */
function heap(ink: Ink, [x0, x1]: Pt, y: number, high: number, seed: number): void {
  for (let i = 0; i < 30; i++) {
    const u = scatter(i * 3 + seed);
    const top = high * (1 - (2 * u - 1) ** 2);
    const q: Pt = [lerp(x0, x1, u), y - top * (i / 29)];
    ink.blob(q[0], q[1], 2.2, 1.4, i % 4 ? GOLD : FAR_GOLD);
    ink.set(q[0] - 0.5, q[1] - 0.6, 'Y');
  }
  ink.blob(lerp(x0, x1, 0.3), y - high * 0.5, 1.5, 1.4, ['r', 'q', 'u']);
  ink.blob(lerp(x0, x1, 0.7), y - high * 0.4, 1.3, 1.3, ['a', '2', '3']);
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: Cultist) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_cult_wings'] as SpritePart,
    ])
      this.parts.set(p.id, p);
  }

  private canvas = (): Ink => new Ink(this.stage.w, this.stage.h, this.stage.floor);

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
    const [ox, oy] = this.stage.fx;
    return [
      ...body,
      ...fx.map((f) => ({ ...f, x: Math.min(f.x + ox, this.stage.w - 9), y: Math.max(f.y + oy, 2) })),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const { floor } = this.stage;
    const small = body === 'kobold' || body === 'cart';
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const lean = p.lean ?? 0;
    const sink = p.sink ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const under = this.canvas();
    const over = this.canvas();
    const more = star - 1;
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);

    // ---- what carries him ----
    let seat: Pt | null = null;
    if (body === 'rider') {
      const m = drawDragon(under, this.stage.anchor.x - 12, floor, p, MOUNTS[star], (s) => {
        seat = s;
        // The saddle, over a cloth.
        under.pleats(s[1] - 1, s[1] + 9 + star, (t) => [s[0] - 6 - t * 2, s[0] + 4 + t * 2], 'TUVX', wave);
        under.limb([s[0] - 6, s[1] - 1], [s[0] + 4, s[1] - 1], 1.8, star === 1 ? LEATHER : GOLD);
        under.limb([s[0] - 6, s[1] - 1], [s[0] - 8, s[1] - 5], 1.4, star === 1 ? LEATHER : GOLD);
      });
      if (p.main[0] >= 16 && star === 3) breath(under, m.mouth, 14, wave);
    }
    if (body === 'cart') this.cart(under, x0, p);

    const stand = {
      votary: 17 + more * 0.8,
      scale: 14.6 + more * 0.8,
      breath: 15.4 + more,
      kobold: 10.2 + more * 0.8,
      cart: 24,
      hoard: 11.6 + more * 0.6,
      rider: 0,
    }[body];
    const back = {
      votary: 13 + more * 0.8,
      scale: 15 + more * 1.2,
      breath: 14 + more * 0.8,
      kobold: 10 + more * 0.6,
      cart: 11,
      hoard: 15 + more,
      rider: 12 + more * 0.4,
    }[body];
    const wide = {
      votary: 5.6 + more * 0.6,
      scale: 9.4 + more,
      breath: 8 + more * 0.8,
      kobold: 4.8 + more * 0.6,
      cart: 6,
      hoard: 8.4 + more * 0.8,
      rider: 6 + more * 0.6,
    }[body];
    const waist = {
      votary: 4.2,
      scale: 7.4 + more * 0.4,
      breath: 5 + more * 0.3,
      kobold: 5 + more * 0.4,
      cart: 5.6,
      hoard: 12 + more,
      rider: 4.6,
    }[body];
    const stoop = {
      votary: 0.6,
      scale: 1,
      breath: 2,
      kobold: 2,
      cart: 1,
      hoard: star === 3 ? 4 : 1,
      rider: 2,
    }[body];
    const saddle = seat as Pt | null;
    const hip: Pt = saddle
      ? [saddle[0] - 1, saddle[1] - 3]
      : [x0, floor - stand + (body === 'cart' ? sink * 0.4 : sink)];
    const chest: Pt = [
      hip[0] + lean * (saddle ? 0.6 : 1) + stoop,
      hip[1] - back + Math.max(0, sink - 6) * 0.3,
    ];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1.4, chest[1] + 3.4];
    const farSh: Pt = [chest[0] + wide - 1.6, chest[1] + 3.4];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-9, 12]);
    const line = (t: number): number => lerp(chest[0], hip[0], t);
    const trunk = (t: number, out = 0): Pt => {
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [line(t) - h, line(t) + h - 1];
    };

    // ---- behind him ----
    const cloak = (bottom: number, out: number, tones: Tones, torn: number): void =>
      under.cloth({
        top: cy + 1,
        bottom: Math.min(floor - 1, bottom),
        edges: (t) => [
          cx - wide - 0.6 - t * out - flow * 3.4 * t + sway(t),
          cx + wide - 2 + t * out * 0.3 - flow * 2.4 * t + sway(t),
        ],
        tones,
        torn,
        seed: star + 3,
      });
    const flap =
      0.66 + Math.sin(wave) * 0.08 - flow * 0.2 - Math.min(0.5, sink * 0.05) + (p.main[1] < -5 ? 0.24 : 0);
    if (star === 3 && (body === 'votary' || body === 'scale' || body === 'breath')) {
      // His own.
      const size = { votary: 27, scale: 30, breath: 29 }[body];
      const skin: Tones = body === 'breath' ? ['1', '2', '3'] : WINGSKIN;
      const bone: Tones = body === 'breath' ? ['1', '1', '2'] : SCALE;
      skinWing(
        under,
        [cx + 2, cy + 3],
        body === 'scale' ? -1 : 1,
        size * 0.8,
        body === 'scale' ? flap + 0.34 : flap,
        body === 'breath' ? ['2', '3', '3'] : ['9', 'g', 'g'],
        bone,
      );
      skinWing(under, [cx - 2, cy + 3], -1, size, flap, skin, bone);
      if (body !== 'votary' || !flow) this.tail(under, [hip[0] - 2, hip[1] + 2], 18, 2.6, wave, flow);
    }
    if (body === 'votary' && star === 2) {
      // He carries the fire with him.
      flame(under, [cx - 7, cy + 1], 15, 4.2, wave);
      flame(under, [cx + 7, cy + 1], 12, 3.6, wave + 2);
      under.limb([cx - 9, cy + 3], [cx + 9, cy + 3], 1.6, IRON);
    }
    if (body === 'scale' && star === 2) cloak(floor - 5, 4, TEAM, 5);
    if (body === 'rider') cloak(hip[1] + 4, 7, star === 2 ? TEAM : star === 3 ? ASH : RED, 7);
    if (body === 'kobold') {
      this.tail(under, [hip[0] - 2, hip[1] + 1], 13 + star, 2.4, wave, flow);
      if (star === 1 && !k.pup) {
        // Everything he has ever dug up, in a sack.
        under.blob(cx - 9 - flow, cy + 6, 6.4, 7.4, LEATHER);
        under.limb([cx - 9 - flow, cy - 1], [cx - 2, cy + 1], 1.4, ['M', 'N', 'N']);
        heap(under, [cx - 13 - flow, cx - 5 - flow], cy + 0.6, 2, 4);
      }
      if (star === 2) {
        // The colours of the fourth tunnel, second shaft.
        const top: Pt = [cx - 6 - flow, cy - 21];
        under.limb([cx - 3, cy + 8], top, 1, WOOD);
        under.cloth({
          top: top[1] + 1,
          bottom: top[1] + 15,
          edges: (t) => [top[0] - 10 - flow * 2 + sway(t) * 1.6, top[0] + sway(t)],
          tones: TEAM,
          torn: 4,
          seed: 2,
        });
        dragonHead(
          under,
          [top[0] - 5.6 - flow, top[1] + 6.6],
          { z: 0.36, horns: 1, tones: BONE, far: ['z', 'd', 'D'], eye: ['F', 'F', 'F'] },
          0,
        );
      }
    }
    if (body === 'hoard') this.load(under, [cx, cy], hip, wave, flow);

    // ---- legs ----
    if (body === 'rider') {
      const foot: Pt = [hip[0] + 4, hip[1] + 13];
      const knee: Pt = [hip[0] + 6, hip[1] + 6];
      under.limb([hip[0] + 1, hip[1] + 2], knee, 2.9, star === 1 ? RED : star === 2 ? GOLD : IRON);
      under.limb(knee, foot, 2.1, star === 2 ? RED : LEATHER);
      under.limb(foot, [foot[0] + 3.6, foot[1] + 0.4], 1.7, LEATHER);
    } else if (body !== 'votary' && body !== 'cart') {
      const spread = { scale: 5.4, breath: 5.6, kobold: 4, hoard: 6 }[body];
      const thick = { scale: 4, breath: 4.2, kobold: 2.4, hoard: 3.6 }[body];
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const from: Pt = [hip[0] + side * spread * 0.6, hip[1] + 1.4];
        const foot: Pt = [x0 + side * spread + (d?.[0] ?? 0), floor - 1.7 + (d?.[1] ?? 0)];
        const bone = Math.max(4, (stand - 2) / 2 + 0.8);
        const knee = joint(from, foot, bone, bone, body === 'breath' && !far ? 1 : -1);
        if (body === 'breath') {
          // Trousers with room in them, tied at the ankle.
          under.limb(from, knee, thick, far ? FAR_RED : RED);
          under.blob(knee[0], lerp(knee[1], foot[1], 0.3), thick + 0.8, thick, far ? FAR_RED : RED);
          under.limb([foot[0] - 2, foot[1] - 3], [foot[0] + 2, foot[1] - 3], 0.9, GOLD);
          under.limb(
            [foot[0] - 0.6, foot[1]],
            [foot[0] + 3.6, foot[1] + 0.2],
            1.7,
            star === 3 ? SCALE : far ? FAR_SKIN : SKIN,
          );
          if (star > 1) for (const c of [3.4, 5]) under.set(foot[0] + c, foot[1] + 1.4, 'W');
        } else if (small) {
          under.limb(from, knee, thick, far ? FAR_SCALE : SCALE);
          under.limb(knee, foot, thick - 0.6, far ? FAR_SCALE : SCALE);
          under.limb([foot[0] - 1, foot[1]], [foot[0] + 4.4, foot[1] + 0.2], 1.7, far ? FAR_SCALE : SCALE);
          for (const c of [2.6, 4.4, 6]) under.set(foot[0] + c, foot[1] + 1.4, 'W');
        } else {
          const mail = star === 3 ? (far ? FAR_SCALE : SCALE) : far ? FAR_IRON : IRON;
          const cloth: Tones = body === 'hoard' ? (far ? FAR_RED : RED) : mail;
          under.limb(from, knee, thick, cloth);
          under.limb(knee, foot, thick - 0.5, body === 'hoard' ? LEATHER : cloth);
          if (body === 'scale')
            under.blob(knee[0] + 0.8, knee[1], thick * 0.7, thick * 0.7, star === 1 ? RED : GOLD);
          under.limb(
            [foot[0] - 0.6, foot[1]],
            [foot[0] + 4, foot[1] + 0.2],
            2,
            body === 'hoard' ? (star === 1 ? LEATHER : GOLD) : cloth,
          );
          if (star === 3 && body === 'scale')
            for (const c of [3.6, 5.4]) under.set(foot[0] + c, foot[1] + 1.6, 'W');
        }
      }
    }

    this.trunk(under, { hip, chest, wide, waist, back, trunk, line, sway, flow, wave });

    // ---- over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(
        small ? 8.4 : 11.4,
        Math.max(small ? 4.4 : 6.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1),
      );
      return joint(from, to, r, r, 1);
    };
    raise(1, (ink) => {
      if (k.weapon !== 'hand') {
        const w = weaponAt(k.weapon, p.angle, null);
        ink.stamp(w.part.rows, Math.round(hand[0]) - w.grip[0], Math.round(hand[1]) - w.grip[1]);
      }
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true, wave);
    });
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [
      cx -
        5 +
        hx +
        { votary: 0, scale: 1, breath: 1, kobold: 2, cart: 2, hoard: star === 3 ? 4 : 1, rider: 1 }[body],
      cy -
        { votary: 12, scale: 10, breath: 11, kobold: 9, cart: 9, hoard: star === 3 ? 8 : 10, rider: 11 }[
          body
        ] +
        hy,
    ];
    const roar = p.main[0] >= 15 && (body === 'breath' || body === 'scale' || small);
    raise(2, (ink) => {
      const neck: Tones = small || star === 3 ? SCALE : FAR_SKIN;
      ink.limb(
        [cx, cy + 2],
        [headAt[0] + 6, headAt[1] + 8],
        { votary: 2.6, scale: 4, breath: 3.4, kobold: 2.8, cart: 2.8, hoard: 4, rider: 2.6 }[body],
        neck,
      );
      this.head(ink, headAt, wave, roar ? 1 : p.main[1] < -4 ? 0.4 : 0);
      if (body === 'breath' && p.main[0] >= 19)
        breath(ink, [headAt[0] + 11, headAt[1] + 9], 11 + star * 5, wave);
    });
    raise(1, (ink) => {
      if (k.shield) this.shield(ink, offHand);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false, wave);
      if (k.shield) this.shield(ink, offHand);
    });
    const sig = SIGNATURE_PARTS['sig_cult_wings'] as SpritePart;
    const place = at(
      sig.id,
      Math.max(2, cx - Math.floor((sig.rows[0]?.length ?? 0) / 2)),
      Math.max(2, cy - 10),
    );
    return [
      ...(saddle ? [...this.add(under, `${id}u`), place] : [place, ...this.add(under, `${id}u`)]),
      ...this.add(over, `${id}o`),
    ];
  }

  private tail(ink: Ink, root: Pt, len: number, r: number, wave: number, flow: number): void {
    let from = root;
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const to: Pt = [
        root[0] - Math.sin(t * 1.8) * len - flow * t * 2,
        Math.min(
          this.stage.floor - 1.4,
          root[1] + Math.sin(t * 2.6) * len * 0.44 - t * t * len * 0.3 + Math.sin(wave + t * 3) * 1.8 * t,
        ),
      ];
      ink.limb(from, to, r * (1 - t * 0.7), SCALE);
      if (i % 2) ink.leaf([to[0], to[1] - r * 0.5], [to[0] - 1.6, to[1] - r - 2 + t], 1, WINGSKIN);
      from = to;
    }
    ink.leaf([from[0] + 1, from[1]], [from[0] - 4, from[1] - 3], 1.8, WINGSKIN);
  }

  /** Whoever's head it is, its face's top left at x, y. */
  private head(ink: Ink, [x, y]: Pt, wave: number, open: number): void {
    const { k } = this;
    const { star, body } = k;
    if (body === 'kobold' || body === 'cart') {
      this.kobold(ink, [x + 5, y + 5], open);
      return;
    }
    if (k.gear === 'dragonhelm') {
      dragonHead(ink, [x + 3.4, y + 4], { z: 0.96, horns: 2 }, open);
      ink.limb([x - 2, y + 0.6], [x + 6, y - 0.6], 0.9, GOLD);
      return;
    }
    if (k.gear) gearBehind(ink, k.gear, x, y, wave);
    if (k.face) ink.stamp(CULT_FACES[k.face], x, y);
    if (k.gear) gearOver(ink, k.gear, x, y, wave);
    if (body === 'breath' && star === 2)
      for (const o of [0, 1])
        ink.blob(x + 13 + o * 3, y + 6 - o * 3 + Math.sin(wave + o), 1.4 - o * 0.3, 1.2, IRON);
  }

  private kobold(ink: Ink, [x, y]: Pt, open: number): void {
    const { star, body, pup } = this.k;
    const king = body === 'cart';
    // Ears like a bat's, for the dark.
    ink.leaf([x - 1, y - 1], [x - 5, y - 8], 2.6, FAR_SCALE);
    ink.limb([x + 1, y + 3], [x + 9 - open * 2, y + 4.6 + open * 2.6], 1.5, FAR_SCALE);
    if (open > 0.3) ink.limb([x + 3, y + 3.6], [x + 7.6, y + 4.4 + open], 0.9, ['r', 'q', 'u']);
    ink.blob(x, y, 5.6, 5, SCALE);
    ink.limb([x + 3, y + 1], [x + 10, y + 2.2], 2.3, SCALE);
    ink.set(x + 11, y + 1, 'F');
    ink.limb([x + 4, y + 3.8], [x + 11, y + 3.8], 0.45, ['@', '@', '@']);
    for (const i of [6, 9.6]) ink.limb([x + i, y + 4], [x + i, y + 5.6], 0.4, ['W', 'W', 'W']);
    // The eye is most of the head.
    ink.blob(x + 2.4, y - 0.8, 2.5, 2.5, ['Y', 'Y', 'G']);
    ink.limb([x + 3, y - 2], [x + 3, y + 0.2], 0.6, ['F', 'F', 'F']);
    ink.set(x + 1.6, y - 2, 'W');
    ink.leaf([x - 3, y], [x - 11, y - 5], 3, SCALE);
    ink.leaf([x - 3.6, y], [x - 9, y - 3.6], 1.4, WINGSKIN);
    for (const o of [-1, 2]) ink.limb([x + o, y - 4], [x + o - 1.6, y - 7], 0.9, BONE);
    if (pup) {
      // A pot. It has saved his life twice and dinner never.
      ink.form(y - 9, y - 3, (t) => [x - 4 - t * 0.8, x + 4.4 + t * 0.8], IRON);
      ink.limb([x - 5.6, y - 3], [x + 6.4, y - 3], 0.9, IRON);
      ink.limb([x - 5, y - 6], [x - 10, y - 7], 0.9, FAR_IRON);
      ink.set(x + 1, y - 7, 'W');
    } else if (king) {
      ink.limb([x - 6, y - 4.6], [x + 6.4, y - 4], 1.5, GOLD);
      for (let i = 0; i < 5; i++)
        ink.leaf([x - 5 + i * 2.7, y - 5], [x - 6.4 + i * 3.2, y - 13 + Math.abs(i - 2) * 1.2], 1.6, GOLD);
      for (let i = 0; i < 3; i++)
        ink.blob(x - 3 + i * 3.4, y - 4.4, 1, 1, [i === 1 ? 'a' : 'r', i === 1 ? '2' : 'q', 'u']);
    } else if (star === 1) {
      // A candle on a cap.
      ink.form(y - 7, y - 3, (t) => [x - 3 - t * 2.4, x + 3 + t * 2.6], LEATHER);
      ink.limb([x - 6, y - 3], [x + 7.4, y - 2.8], 0.9, LEATHER);
      ink.limb([x + 2, y - 7], [x + 2, y - 10], 1.2, BONE);
      flame(ink, [x + 2, y - 12], 4.6, 1.6, 0);
    } else {
      // The chief wears the skull of something larger, and says he killed it.
      ink.form(y - 9.8, y - 4.8, (t) => [x - 3.4 - t * 2.6, x + 3 + t * 5], BONE);
      ink.blob(x + 3, y - 6.8, 1.4, 1.2, ['F', 'F', 'F']);
      for (const s of [-1, 1]) {
        ink.limb([x + s * 3.4, y - 8.8], [x + s * 6.6, y - 11.8], 1.3, BONE);
        ink.limb([x + s * 6.6, y - 11.8], [x + s * 5.6, y - 15.8], 0.8, BONE);
      }
      for (const o of [2, 4.4, 6.8]) ink.limb([x + o, y - 4.8], [x + o, y - 3.6], 0.4, BONE);
    }
  }

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean, wave: number): void {
    const { body, star } = this.k;
    const small = body === 'kobold' || body === 'cart';
    const thick = { votary: 2.3, scale: 3.7, breath: 3.1, kobold: 1.9, cart: 2, hoard: 3.2, rider: 2.5 }[
      body
    ];
    const grown = star === 3;
    const flesh: Tones = small || grown ? (far ? FAR_SCALE : SCALE) : far ? FAR_SKIN : SKIN;
    const cloth: Tones =
      body === 'votary' || body === 'hoard'
        ? far
          ? FAR_RED
          : RED
        : body === 'scale'
          ? grown
            ? flesh
            : far
              ? FAR_RED
              : RED
          : body === 'rider'
            ? star === 1
              ? far
                ? FAR_RED
                : RED
              : star === 2
                ? far
                  ? FAR_GOLD
                  : GOLD
                : far
                  ? FAR_IRON
                  : IRON
            : flesh;
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    ink.blob(from[0], from[1], thick + 1, thick + 0.8, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(elbow, to, thick - 0.4, body === 'votary' ? flesh : cloth);
    if (body === 'votary') {
      // Sleeves cut like wings.
      ink.form(
        Math.min(elbow[1], to[1]) - 1,
        Math.min(elbow[1], to[1]) + 10 + star,
        (t) => [lerp(elbow[0], to[0], 0.35) - 3 - t, lerp(elbow[0], to[0], 0.35) + 3.4 - t * 2],
        cloth,
      );
      for (const o of [-3, 0])
        ink.limb(
          [lerp(elbow[0], to[0], 0.35) + o - 0.6, Math.min(elbow[1], to[1]) + 10 + star],
          [lerp(elbow[0], to[0], 0.35) + o - 1, Math.min(elbow[1], to[1]) + 12 + star],
          0.7,
          GOLD,
        );
    } else if (body === 'scale') {
      // Pauldrons, in plates, with a spike when he has earned it.
      for (let i = 0; i < 3; i++)
        ink.blob(
          from[0] + (far ? 0.6 : -0.6) * i,
          from[1] - 1.6 + i * 2.4,
          thick + 2.6 - i * 0.7,
          2.6,
          i % 2 ? (star === 1 ? IRON : GOLD) : grown ? IRON : RED,
        );
      if (star > 1)
        ink.leaf([from[0] + (far ? 2 : -2), from[1] - 2], [from[0] + (far ? 6 : -7), from[1] - 9], 2, BONE);
      ink.limb(mid(0.4), mid(0.85), thick + 0.2, star === 1 ? IRON : GOLD);
    } else if (body === 'breath') {
      if (star < 3)
        for (const f of star === 1 ? [0.55, 0.75] : [0.1, 0.35, 0.6, 0.8])
          ink.limb(mid(f), mid(f + 0.05), thick, star === 1 ? BONE : SCALE);
      else ink.limb(mid(0.45), mid(0.7), thick + 0.3, GOLD);
    } else if (body === 'hoard') {
      ink.limb(mid(0.5), mid(0.72), thick + 0.4, GOLD);
      if (star > 1) ink.blob(from[0], from[1], thick + 1.6, 2.4, GOLD);
    } else if (body === 'rider') ink.limb(mid(0.5), mid(0.85), thick, star === 2 ? RED : LEATHER);
    else ink.limb(mid(0.6), mid(0.75), thick, body === 'cart' ? GOLD : LEATHER);
    const r = { votary: 1.7, scale: 2.7, breath: 2.7, kobold: 1.9, cart: 1.9, hoard: 2.6, rider: 1.9 }[body];
    ink.blob(to[0], to[1], r, r, flesh);
    if (body === 'breath') {
      flame(ink, [to[0], to[1] - 0.6], 6 + star * 2.4, 2.8 + star * 0.5, wave + (far ? 2 : 0));
      ink.blob(to[0], to[1], r * 0.8, r * 0.8, star === 3 ? ['1', '2', '%'] : flesh);
    } else if (body === 'hoard' && !far) for (const o of [-1.4, 0.4]) ink.set(to[0] + o, to[1] + 1, 'Y');
    if ((small || grown) && !far && body !== 'breath')
      for (const o of [-1.4, 0.2, 1.8])
        ink.limb([to[0] + o, to[1] + r], [to[0] + o + 0.4, to[1] + r + 1.6], 0.45, BONE);
  }

  private trunk(
    ink: Ink,
    b: {
      hip: Pt;
      chest: Pt;
      wide: number;
      waist: number;
      back: number;
      trunk: (t: number, out?: number) => Pt;
      line: (t: number) => number;
      sway: (t: number) => number;
      flow: number;
      wave: number;
    },
  ): void {
    const { body, star, pup } = this.k;
    const { floor } = this.stage;
    const { hip, chest, wide, waist, back, trunk, line, sway, flow, wave } = b;
    const cy = Math.round(chest[1]);
    const belt = (r: number, t: Tones): void =>
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], r, t);
    const apron = (half: number, to: number, t: Tones, torn = 2): void =>
      ink.cloth({
        top: hip[1],
        bottom: Math.min(floor - 2, to),
        edges: (u) => [
          hip[0] - half - u - flow * u * 3 + sway(u),
          hip[0] + half + u - flow * u * 3 + sway(u),
        ],
        tones: t,
        torn,
        seed: star,
      });
    if (body === 'votary') {
      ink.pleats(
        hip[1] - 2,
        floor,
        (t) => [
          hip[0] - waist - t * (5.4 + star) - flow * t * 2.4 + sway(t) * 0.7,
          hip[0] + waist - 1 + t * (4.4 + star) - flow * t * 1.6 + sway(t) * 0.7,
        ],
        'PQRS',
        wave,
      );
      ink.form(cy, hip[1], (t) => trunk(t), RED);
      // A stole with a flame at each end, and another worked into the hem.
      ink.form(
        cy + 1,
        floor - 5,
        (t) => [
          line(Math.min(1, t * 2.4)) - 2.6 - t - flow * t * 2,
          line(Math.min(1, t * 2.4)) + 1.8 + t - flow * t * 2,
        ],
        TEAM,
      );
      const foot = hip[0] - 0.4 - flow * 1.7;
      ink.leaf([foot, floor - 6], [foot, floor - 14], 2.4, GOLD);
      ink.leaf([foot, floor - 6], [foot, floor - 11], 1.1, ['2', '2', '3']);
      for (let i = 0; i < 5 + star; i++) {
        const u = i / (4 + star);
        const x = lerp(hip[0] - waist - 4 - star - flow * 2.4, hip[0] + waist + 2 + star - flow * 1.6, u);
        ink.leaf([x, floor], [x, floor - 3 - (i % 2) * 1.6], 1.2, star === 1 ? ['2', '3', '3'] : GOLD);
      }
      belt(1.1, GOLD);
      ink.form(
        cy - 0.4,
        cy + 3.4,
        (t) => [chest[0] - wide - 0.6 + t, chest[0] + wide - 0.4 - t],
        star === 1 ? FAR_RED : GOLD,
      );
      if (star > 1) scaled(ink, [chest[0] - wide - 1, chest[0] + wide], [cy, cy + 4], 'YGH', '8', 'Y');
      ink.blob(line(0.1) - 0.4, cy + 4.4, 1.7, 1.7, ['Y', '1', '2']);
      return;
    }
    if (body === 'scale') {
      const plate: Tones = star === 3 ? SCALE : star === 2 ? RED : IRON;
      ink.form(cy, hip[1] + 2, (t) => trunk(t), plate);
      scaled(
        ink,
        [chest[0] - wide - 2, chest[0] + wide + 2],
        [cy + 2, hip[1] + 2],
        plate.join(''),
        star === 3 ? '@' : star === 2 ? 'S' : 'K',
        star === 3 ? '0' : star === 2 ? 'P' : 'I',
      );
      // Belly plates.
      for (let i = 0; i < 4; i++) {
        const t = 0.34 + i * 0.17;
        ink.limb(
          [line(t) - 3.6 + i * 0.3, cy + back * t],
          [line(t) + 3.6 - i * 0.3, cy + back * t],
          1.2,
          star === 1 ? RED : GOLD,
        );
      }
      apron(4 + star * 0.4, hip[1] + 11, TEAM, 3);
      for (const s of [-1, 1]) {
        ink.form(
          hip[1] + 0.6,
          hip[1] + 6.6,
          (t) => [hip[0] + s * (waist * 0.64) - 3 - t * 0.6, hip[0] + s * (waist * 0.64) + 2.6 + t * 0.6],
          plate,
        );
        scaled(
          ink,
          [hip[0] + s * waist * 0.64 - 4, hip[0] + s * waist * 0.64 + 4],
          [hip[1] + 1, hip[1] + 7],
          plate.join(''),
          star === 3 ? '@' : star === 2 ? 'S' : 'K',
          plate[0],
        );
      }
      belt(1.5, star === 1 ? LEATHER : GOLD);
      ink.blob(line(0.16), cy + 3, 2.2, 2, star === 1 ? RED : ['Y', '1', '2']);
      return;
    }
    if (body === 'breath') {
      const flesh = star === 3 ? SCALE : SKIN;
      const dark = star === 3 ? '@' : 'm';
      ink.form(cy, hip[1] + 1, (t) => trunk(t), flesh);
      for (const s of [-1, 1])
        ink.blob(line(0.24) + s * wide * 0.4 - 0.4, cy + back * 0.26, wide * 0.42, back * 0.17, [
          flesh[0],
          s < 0 ? flesh[0] : flesh[1],
          flesh[1],
        ]);
      for (let i = -wide * 0.7; i < wide * 0.6; i++)
        ink.set(line(0.44) + i, cy + back * 0.45 - Math.abs(Math.abs(i) - wide * 0.34) * 0.3, dark);
      for (const f of [0.6, 0.76])
        ink.limb([line(f) - 2.6, cy + back * f], [line(f) + 2, cy + back * f], 0.4, [dark, dark, dark]);
      ink.limb([line(0.46) - 0.4, cy + back * 0.46], [line(0.9) - 0.4, cy + back * 0.9], 0.4, [
        dark,
        dark,
        dark,
      ]);
      // Something is burning in there.
      if (star > 1) {
        ink.blob(line(0.3) - 0.4, cy + back * 0.3, 1.6 + star * 0.6, 2 + star * 0.6, ['1', '2', '3']);
        for (const [dx, dy] of [
          [-6, -2],
          [5.4, -2],
          [-4, 6],
          [4, 6],
        ] as const)
          ink.limb([line(0.3) - 0.4, cy + back * 0.3], [line(0.3) + dx, cy + back * 0.3 + dy], 0.5, [
            '2',
            '2',
            '3',
          ]);
      }
      // A sash across, and the ends of it.
      ink.limb([chest[0] - wide * 0.7, cy + 1], [hip[0] + waist * 0.7, hip[1] - 1], 1.7, TEAM);
      apron(2.6, hip[1] + 12, TEAM, 2);
      belt(1.9, TEAM);
      belt(0.6, GOLD);
      if (star === 1)
        for (let i = 0; i < 7; i++)
          ink.blob(
            chest[0] - 5 + i * 1.7,
            cy + 2 + Math.sin((i / 6) * Math.PI) * 4,
            1,
            1,
            i % 2 ? GOLD : BONE,
          );
      return;
    }
    if (body === 'kobold' || body === 'cart') {
      ink.form(cy, hip[1] + 2, (t) => trunk(t), SCALE);
      ink.blob(line(0.6) + 1, cy + back * 0.6, waist * 0.7, back * 0.42, ['W', 'z', 'd']);
      for (const f of [0.4, 0.6, 0.8])
        ink.limb([line(f) - 1.6, cy + back * f], [line(f) + 3.6, cy + back * f], 0.35, ['d', 'd', 'd']);
      if (body === 'cart') {
        // Robes of state. They were a curtain.
        ink.form(cy, hip[1] + 4, (t) => [line(t) - wide - 1 - t * 2, line(t) - 1.6 - t], RED);
        ink.form(cy, hip[1] + 4, (t) => [line(t) + 3 + t, line(t) + wide + t * 2], FAR_RED);
        ink.limb([chest[0] - wide, cy + 1], [chest[0] + wide - 1, cy + 1], 2.2, BONE);
        for (const o of [-4, 0, 4]) ink.set(chest[0] + o, cy + 1, 'F');
        ink.blob(line(0.4) + 0.6, cy + 5, 2, 2, GOLD);
        return;
      }
      if (pup) {
        ink.limb([chest[0] - wide * 0.8, cy + 1], [hip[0] + waist * 0.7, hip[1]], 1.2, LEATHER);
        apron(waist * 0.8, hip[1] + 7, TEAM, 3);
      } else {
        ink.form(
          cy,
          hip[1],
          (t) => [line(t) - wide - t * 0.6, line(t) - 0.6 - t * 1.6],
          star === 1 ? RED : LEATHER,
        );
        ink.form(
          cy,
          hip[1],
          (t) => [line(t) + 2.6 + t, line(t) + wide - 1 + t * 0.4],
          star === 1 ? FAR_RED : ['M', 'N', 'N'],
        );
        apron(waist * 0.86, hip[1] + 7, TEAM, 3);
        if (star === 2)
          for (let i = 0; i < 5; i++)
            ink.limb(
              [chest[0] - 4 + i * 2, cy + 2 + Math.sin((i / 4) * Math.PI) * 2.4],
              [chest[0] - 4 + i * 2, cy + 4.4 + Math.sin((i / 4) * Math.PI) * 2.4],
              0.7,
              BONE,
            );
        ink.limb([chest[0] - wide, cy + 1.6], [chest[0] + wide - 1, cy + 1.6], 1.4, star === 1 ? TEAM : GOLD);
      }
      belt(1.1, LEATHER);
      ink.blob(hip[0] + 1, hip[1], 1.4, 1.3, GOLD);
      return;
    }
    if (body === 'hoard') {
      // A robe with him well inside it.
      ink.form(
        cy,
        hip[1] + 1,
        (t) => [
          line(t) - lerp(wide, waist, Math.sin(t * 1.57)),
          line(t) + lerp(wide, waist, Math.sin(t * 1.57)) - 1,
        ],
        RED,
      );
      ink.pleats(
        hip[1],
        floor - 3.4,
        (t) => [
          hip[0] - waist - t - flow * t * 2 + sway(t) * 0.6,
          hip[0] + waist - 1 + t - flow * t * 1.4 + sway(t) * 0.6,
        ],
        'PQRS',
        wave,
      );
      if (star > 1) {
        // Coins, sewn on edge to edge.
        ink.form(
          cy + 3,
          hip[1] + 3,
          (t) => [line(t) - lerp(wide, waist, t) + 1, line(t) + lerp(wide, waist, t) - 2],
          GOLD,
        );
        scaled(ink, [chest[0] - waist - 3, chest[0] + waist + 3], [cy + 3, hip[1] + 3], 'YGH', '8', 'Y');
      }
      ink.form(
        cy + 2,
        floor - 4,
        (t) => [
          line(Math.min(1, t * 1.6)) - 3 - Math.sin(t * 2) * 1.6 - flow * t,
          line(Math.min(1, t * 1.6)) + 2.4 + Math.sin(t * 2) * 1.6 - flow * t,
        ],
        TEAM,
      );
      // The belt goes under what it can no longer go round.
      const sag = (y: number, half: number, dip: number, r: number, t: Tones): void => {
        for (let i = 0; i < 10; i++) {
          const q = (u: number): Pt => [hip[0] - 0.5 + (u * 2 - 1) * half, y + Math.sin(u * Math.PI) * dip];
          ink.limb(q(i / 10), q((i + 1) / 10), r, t);
        }
      };
      sag(floor - 5, waist - 0.6, 1.6, 0.8, GOLD);
      sag(hip[1] - 2.4, waist - 1.4, 3.4, 1.2, LEATHER);
      for (const o of star === 1 ? [-7, 7] : [-9, -5, 7]) {
        ink.blob(hip[0] + o, hip[1] + 3, 2.6, 3, LEATHER);
        ink.limb([hip[0] + o - 1, hip[1] + 0.6], [hip[0] + o + 1, hip[1] + 0.6], 0.6, GOLD);
      }
      // Chains of office. The offices are all his.
      for (let j = 0; j < star; j++)
        for (let i = 0; i < 9; i++) {
          const u = i / 8;
          ink.set(
            chest[0] - wide * 0.7 + u * wide * 1.4,
            cy + 2 + Math.sin(u * Math.PI) * (5 + j * 3),
            i % 2 ? 'Y' : 'H',
          );
        }
      ink.blob(line(0.5) - 0.4, cy + 7 + star, 2.6, 2.6, GOLD);
      ink.blob(line(0.5) - 0.4, cy + 7 + star, 1.2, 1.2, ['1', '2', '3']);
      return;
    }
    // The rider.
    const suit: Tones = star === 1 ? LEATHER : star === 2 ? GOLD : IRON;
    ink.form(cy, hip[1] + 3, (t) => trunk(t), suit);
    if (star > 1)
      scaled(
        ink,
        [chest[0] - wide - 1, chest[0] + wide + 1],
        [cy + 2, hip[1] + 3],
        suit.join(''),
        star === 2 ? '8' : '7',
        suit[0],
      );
    ink.limb([chest[0] - wide * 0.7, cy + 1], [hip[0] + waist * 0.6, hip[1]], 1.6, TEAM);
    ink.limb([hip[0] - waist, hip[1] + 1], [hip[0] + waist - 1, hip[1] + 1], 1.3, star === 1 ? RED : LEATHER);
    ink.limb(
      [chest[0] - wide * 0.8, cy + 0.6],
      [chest[0] + wide * 0.7, cy + 0.6],
      2,
      star === 1 ? BONE : RED,
    );
    if (star === 3) ink.blob(line(0.4), cy + 5, 2, 2, ['1', '2', '3']);
  }

  /** What a keeper keeps on him. */
  private load(ink: Ink, [cx, cy]: Pt, hip: Pt, wave: number, flow: number): void {
    const { star } = this.k;
    const x = cx - 11 - star * 2 - flow;
    if (star === 1) {
      ink.blob(x + 1, cy + 8, 8, 9, LEATHER);
      ink.limb([x + 3, cy - 1.4], [cx - 2, cy + 2], 1.6, ['M', 'N', 'N']);
      ink.limb([x, cy - 1], [x + 5, cy - 1.4], 1, GOLD);
      ink.blob(x - 1, cy + 9, 2.4, 2.4, GOLD);
    } else if (star === 2) {
      // The books, and what is in them.
      for (let i = 0; i < 4; i++) {
        const y = cy + 14 - i * 6;
        const o = (scatter(i + 4) - 0.5) * 4;
        ink.form(
          y - 5,
          y,
          () => [x - 7 + o, x + 8 + o],
          ([RED, FAR_IRON, TEAM, LEATHER] as const)[i] as Tones,
        );
        ink.limb([x - 6 + o, y - 1], [x + 7 + o, y - 1], 0.7, BONE);
        ink.limb([x + 5 + o, y - 5], [x + 5 + o, y], 0.7, GOLD);
      }
      heap(ink, [x - 6, x + 6], cy - 9.6, 4, 8);
    } else {
      // A chest that will not shut, over everything that would not go in it.
      const bob = Math.sin(wave) * 0.5;
      const y = cy + 13 + bob;
      ink.blob(x, y + 4, 13, 9, LEATHER);
      ink.blob(x - 5, y - 1, 9, 9, ['M', 'N', 'N']);
      heap(ink, [x - 14, x + 8], y - 3, 9, 21);
      const top = y - 19;
      ink.form(top, top + 13, (t) => [x - 11 + t, x + 10 - t], WOOD);
      for (const o of [-10, 0, 9]) ink.limb([x + o, top], [x + o * 0.92, top + 13], 1.1, GOLD);
      ink.limb([x - 11, top + 12.6], [x + 9, top + 12.6], 1.1, GOLD);
      heap(ink, [x - 11, x + 10], top + 1, 8, 33);
      ink.form(top - 13, top - 5, (t) => [x - 14 - t * 1.6, x + 5 - t * 1.6], ['x', 'y', 'y']);
      ink.limb([x - 14, top - 13], [x + 5, top - 13], 1.2, GOLD);
      ink.limb([x - 15.6, top - 5], [x + 3.4, top - 5], 1, GOLD);
      // Something with a red gem, on its way out.
      ink.limb([x + 6, top - 3], [x + 9, top - 10], 1.3, GOLD);
      ink.blob(x + 9.6, top - 11, 2, 2, ['r', 'q', 'u']);
      ink.limb([x + 10, top + 6], [cx - 2, cy + 3], 1.4, LEATHER);
    }
    void hip;
  }

  private cart(ink: Ink, x: number, p: Pose): void {
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const roll = p.gait === undefined ? 0 : (p.gait / 8) * Math.PI * 2;
    const bump = p.gait === undefined ? 0 : p.gait % 4 === 0 ? -1 : 0;
    const top = floor - 23 + bump;
    // The pole at the back, and what flies from it.
    ink.limb([x - 15, top + 6], [x - 17, top - 27], 1.1, WOOD);
    const flow = p.flow ?? 0;
    ink.cloth({
      top: top - 26,
      bottom: top - 10,
      edges: (t) => [x - 30 - flow * 2 + Math.sin(t * 3 + wave) * 1.6, x - 17 + t * 0.6],
      tones: TEAM,
      torn: 4,
      seed: 5,
    });
    dragonHead(
      ink,
      [x - 25 - flow, top - 19],
      { z: 0.5, horns: 1, tones: BONE, far: ['z', 'd', 'D'], eye: ['F', 'F', 'F'] },
      0,
    );
    ink.blob(x - 17, top - 28, 1.8, 1.8, GOLD);
    heap(ink, [x - 18, x + 19], top + 2, 12, 2);
    ink.form(top, floor - 7 + bump, (t) => [x - 20 + t * 4, x + 20 - t * 4], WOOD);
    for (const f of [0.34, 0.68]) {
      const y = lerp(top, floor - 7, f);
      ink.limb([x - 19 + f * 4, y], [x + 18 - f * 4, y], 0.4, ['y', 'y', 'y']);
    }
    for (const o of [-1, 1]) ink.limb([x + o * 19.4, top], [x + o * 15.4, floor - 7 + bump], 1.3, IRON);
    ink.limb([x - 21, top], [x + 20, top], 1.6, IRON);
    ink.limb([x - 16, floor - 7 + bump], [x + 15, floor - 7 + bump], 1.3, IRON);
    // The arms of a house he made up.
    ink.pleats(top + 2, top + 13, (t) => [x - 6 + t, x + 6 - t], 'TUVX', 0);
    ink.blob(x, top + 6, 3, 3, GOLD);
    ink.blob(x, top + 6, 1.4, 1.4, ['1', '2', '3']);
    for (const o of [-11, 11]) {
      const c: Pt = [x + o, floor - 5];
      ink.blob(c[0], c[1], 6, 6, IRON);
      ink.blob(c[0], c[1], 4, 4, ['7', '7', '7']);
      for (let i = 0; i < 4; i++) {
        const a = roll + (i * Math.PI) / 4;
        ink.limb(
          [c[0] - Math.cos(a) * 4, c[1] - Math.sin(a) * 4],
          [c[0] + Math.cos(a) * 4, c[1] + Math.sin(a) * 4],
          0.6,
          IRON,
        );
      }
      ink.blob(c[0], c[1], 1.6, 1.6, GOLD);
    }
  }

  private shield(ink: Ink, [x, y]: Pt): void {
    const kind = this.k.shield;
    if (kind === 'lid') {
      ink.blob(x - 1, y + 1, 6, 6, WOOD);
      ink.blob(x - 1, y + 1, 4.6, 4.6, TEAM);
      ink.blob(x - 1, y + 1, 1.6, 1.6, IRON);
      return;
    }
    const maw = kind === 'maw';
    const [cx, top] = [x - 2, y - 11];
    const half = (t: number): number =>
      (maw ? 9.6 : 8.4) * (t < 0.4 ? 0.86 + t * 0.35 : Math.sqrt(Math.max(0, 1 - ((t - 0.4) / 0.6) ** 2.2)));
    const tall = maw ? 25 : 23;
    ink.form(top - 1, top + tall + 1, (t) => [cx - half(t) - 1.4, cx + half(t) + 1.4], maw ? GOLD : IRON);
    ink.form(top + 1, top + tall - 1, (t) => [cx - half(t) + 0.4, cx + half(t) - 0.4], maw ? RED : TEAM);
    if (!maw) {
      // One real scale at the middle; the rest are painted.
      scaled(ink, [cx - 10, cx + 10], [top + 1, top + tall], 'TUV', 'X', 'T');
      ink.leaf([cx, top + 5], [cx, top + 18], 4.6, RED);
      ink.leaf([cx, top + 6], [cx, top + 15], 2, GOLD);
      return;
    }
    // A face on it, so that they are looked at while they think.
    scaled(ink, [cx - 10, cx + 10], [top + 1, top + tall], 'PQR', 'S', 'P');
    for (const s of [-1, 1]) {
      ink.limb([cx + s * 6, top + 2], [cx + s * 11, top - 3], 1.6, BONE);
      ink.limb([cx + s * 11, top - 3], [cx + s * 10, top - 8], 1, BONE);
      ink.limb([cx + s * 2, top + 8.6], [cx + s * 6, top + 6.4], 1.4, ['Y', '1', '2']);
      ink.limb([cx + s * 1.4, top + 6.6], [cx + s * 7, top + 3.4], 1, ['S', 'S', 'S']);
      ink.set(cx + s * 1.8, top + 13, 'F');
    }
    ink.limb([cx - 5, top + 16.4], [cx + 5, top + 16.4], 1.6, ['F', 'F', 'F']);
    for (const o of [-4.6, -2, 2, 4.6]) ink.limb([cx + o, top + 15], [cx + o * 0.92, top + 18.4], 0.7, BONE);
    ink.limb([cx - 6, top + 21], [cx + 6, top + 21], 1.1, TEAM);
  }

  /** Down. Riders come down with what they rode; kings, with the cart. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const small = body === 'kobold' || body === 'cart';
    if (body === 'rider') fallenDragon(ink, 34, f, MOUNTS[star]);
    if (body === 'cart') {
      heap(ink, [44, 74], f - 1, 6, 9);
      ink.form(f - 22, f - 2, (t) => [18 + t * 3, 36 - Math.abs(t - 0.5) * 3], WOOD);
      ink.limb([18, f - 22], [22, f - 2], 1.4, IRON);
      ink.limb([36, f - 23], [37, f - 2], 1.8, IRON);
      for (const o of [-17, -6]) {
        ink.blob(14, f + o, 5, 5, IRON);
        ink.blob(14, f + o, 1.6, 1.6, GOLD);
      }
    }
    const x0 = body === 'rider' ? 62 : body === 'cart' ? 44 : 14;
    const lift = body === 'rider' ? 0 : 0;
    const big = { votary: 0, scale: 2, breath: 1, kobold: -1, cart: -1, hoard: 4, rider: 0 }[body];
    const y = f - 4 - big * 0.7 - lift;
    const flesh: Tones = small || star === 3 ? SCALE : SKIN;
    if (body === 'hoard') {
      heap(ink, [x0 - 8, x0 + 12], f - 1, 5 + star * 2, 14);
      ink.blob(x0 + 14, y - 1, 10, 7, RED);
    }
    if (body === 'votary') ink.form(f - 6, f, (t) => [x0 - 3 - t * 2, x0 + 16], RED);
    else {
      const legs: Tones = small
        ? SCALE
        : body === 'scale'
          ? star === 3
            ? SCALE
            : IRON
          : body === 'rider'
            ? LEATHER
            : RED;
      ink.limb([x0 + 13, y + 1], [x0 + 5, f - 2], 2.6 + big * 0.4, legs);
      ink.limb([x0 + 5, f - 2], [x0, f - 2], 2 + Math.max(0, big) * 0.3, legs);
      ink.limb([x0, f - 2], [x0 - 1, f - 6], 1.7, body === 'breath' ? flesh : legs);
    }
    const coat: Tones =
      body === 'breath' || small
        ? flesh
        : body === 'scale'
          ? star === 3
            ? SCALE
            : star === 2
              ? RED
              : IRON
          : body === 'rider'
            ? star === 1
              ? LEATHER
              : star === 2
                ? GOLD
                : IRON
            : star > 1 && body === 'hoard'
              ? GOLD
              : RED;
    ink.limb([x0 + 14, y], [x0 + 24, y - 0.4], 4 + big, coat);
    if (star === 3 && (body === 'votary' || body === 'scale' || body === 'breath'))
      skinWing(
        ink,
        [x0 + 20, y - 2],
        -1,
        22,
        0.1,
        body === 'breath' ? ['2', '3', '3'] : WINGSKIN,
        body === 'breath' ? ['2', '2', '3'] : SCALE,
      );
    ink.limb([x0 + 12, y - 2 - big * 0.6], [x0 + 13, f - 1], 2.3, TEAM);
    ink.limb([x0 + 14, y - 3 - big * 0.6], [x0 + 20, y - 3 - big * 0.6], 1.4, TEAM);
    ink.limb([x0 + 23, y + 2], [x0 + 15, f - 1], 1.9 + Math.max(0, big) * 0.3, flesh);
    const head = new Ink(120, 120, 118);
    this.head(head, [50, 60], 0, 0);
    head.each((x, py, ch) => {
      if (py > 70 || x < 48) return;
      ink.set(x0 + 26 + big + (70 - py), Math.min(f, f + 1 - Math.max(0, x - 51)), ch);
    });
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    if (this.k.weapon === 'hand') return [];
    const ink = this.canvas();
    const w = weaponAt(this.k.weapon, 270, null);
    const { w: wide, floor } = this.stage;
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: Cultist, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  const spell =
    k.body === 'votary' || k.body === 'hoard' || k.body === 'cart' || (k.body === 'kobold' && !k.pup);
  return {
    holds: holdsOf(k),
    style: spell ? 'spell' : 'melee',
    hover: false,
    armBusy: k.shield !== undefined || k.body === 'rider',
    shield: k.shield !== undefined,
    slashX: 62,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 5, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 8, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function cultist(k: Cultist): SpriteDef {
  const s = stageOf(k);
  const lazy = drawnOnce(1, { w: s.w, h: s.h }, s.anchor, () => {
    const drawer = new Drawer(k);
    const anims = jointAnims(rigOf(k, drawer));
    return { anims, parts: [...drawer.parts.values()] };
  });
  const faction = factionOf(k.unit);
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.shield ?? null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'darkSteel', legs: 'darkSteel', garb: 'cult', trim: 'cult', headwear: 'cult' },
    },
    keys: cultKeys(k.unit, k),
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
