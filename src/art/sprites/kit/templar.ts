/**
 * The Templars' body builder (spec 0140): soldiers of the faith, drawn from joints (`joints.ts`) like the
 * Barrow Host and the Frostborn. Three bodies, and a horse under any of them:
 *
 *   knight  plate from pauldron to sabaton under a surcoat; `bulk` widens him
 *   yeoman  an archer: a padded coat, a belt, tall boots
 *   cleric  a robe to the ground, wide sleeves
 *
 * All wear the white badge with the crimson cross. One idea grows with the stars: the light. A first star is
 * plain, a second is gilded, a third shines. The side's colour is always one large cloth.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import type { Worn } from './frostHeads';
import { deeper, Ink, type Pt, type Tones, lerp } from './ink';
import {
  add,
  ANCHOR,
  ARROW,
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
import {
  TEMPLAR_BEARDS,
  TEMPLAR_FACES,
  TEMPLAR_GEAR,
  TEMPLAR_HAIR,
  type TemplarBeard,
  type TemplarFace,
  type TemplarGear,
  type TemplarHair,
} from './templarHeads';
import { bowPart, crossbowPart } from './weapons';
import { horseEye, horseIn, type Tack } from './warhorse';

export type TemplarWeapon =
  'sword' | 'gsword' | 'mace' | 'bow' | 'longbow' | 'xbow' | 'spear' | 'lance' | 'hand' | 'crossstaff';
export type TemplarTrinket =
  | 'bedroll'
  | 'spikes'
  | 'plume'
  | 'banner'
  | 'oaths'
  | 'pavise'
  | 'horn'
  | 'pennon'
  | 'saddlebag'
  | 'feathers'
  | 'lantern'
  | 'rope'
  | 'stole'
  | 'halo'
  | 'sunburst'
  | 'lightwings'
  | 'gorget'
  | 'embers';

export interface TemplarUnit {
  readonly unit: string;
  readonly body: 'knight' | 'yeoman' | 'cleric';
  readonly weapon: TemplarWeapon;
  readonly offhand?: 'shield_round' | 'shield_badge' | 'shield_kite' | 'book';
  readonly style: 'melee' | 'shoot' | 'spell';
  readonly face: TemplarFace;
  readonly hair?: TemplarHair;
  readonly beard?: TemplarBeard;
  readonly gear?: TemplarGear;
  /** Which cloth is in the side's colour; the surcoat is in the garb's otherwise. A shield is painted in it too. */
  readonly team: 'surcoat' | 'cape' | 'robe' | 'panel';
  /** Behind the shoulders: a cape to the heels, a short cloak, or a sheaf of arrows. */
  readonly back?: 'cape' | 'cloak' | 'quiver';
  readonly bulk?: number;
  readonly stoop?: number;
  readonly tall?: number;
  readonly mount?: { readonly coat: string; readonly mane: string; readonly tack: Tack };
  readonly trinkets?: readonly TemplarTrinket[];
  readonly scale?: 2;
  readonly colours: {
    /** Surcoat, habit or coat: what is not in the side's colour. */
    readonly garb: string;
    readonly armour: string;
    readonly trim: string;
    readonly hair?: string;
    readonly skin?: string;
    readonly headwear?: string;
    readonly legs?: string;
    /** The blade's ramp: gold light runs along a holy one, embers along a cursed one. */
    readonly blade?: 'light' | 'ember';
  };
}

const RAMPS = [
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
];
const DEEPER = deeper(RAMPS);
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
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const TRIM: Tones = ['G', 'H', 'I'];
const LIGHT: Tones = ['a', 'b', 'c'];

function keysOf(k: TemplarUnit): Record<string, SpriteKey> {
  const c = k.colours;
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  const ember = c.blade === 'ember';
  return {
    o: { ramp: 'outline', tone: 0 },
    W: { ramp: 'white', tone: 0 },
    z: { ramp: 'linen', tone: 1 },
    d: { ramp: 'linen', tone: 2 },
    E: { ramp: 'white', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    r: { ramp: c.hair ?? 'hairBrown', tone: 2 },
    ...group(c.skin ?? 'skinLight', 'klm'),
    ...group(c.hair ?? 'hairBrown', 'hij'),
    ...group(c.garb, 'PQRS'),
    ...group(c.armour, 'ABCD'),
    ...group(c.trim, 'GHI'),
    ...group(c.headwear ?? 'steel', 'efgn'),
    ...group(c.legs ?? 'umber', '123'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...(ember
      ? { ...group('ember', 'stu'), v: { ramp: 'ember', tone: 2 } }
      : c.blade === 'light'
        ? {
            s: { ramp: 'white', tone: 0 },
            t: { ramp: 'trimTemplars', tone: 0 },
            u: { ramp: 'gold', tone: 0 },
            v: { ramp: 'gold', tone: 1 },
          }
        : group('steel', 'stuv')),
    ...(ember
      ? group('ember', 'abc')
      : { a: { ramp: 'trimTemplars', tone: 0 }, b: { ramp: 'gold', tone: 0 }, c: { ramp: 'gold', tone: 1 } }),
    Y: { ramp: 'gold', tone: 0 },
    Z: { ramp: 'gold', tone: 1 },
    K: { ramp: 'ember', tone: 0 },
    O: { ramp: 'ember', tone: 1 },
    ...(k.mount ? { ...group(k.mount.coat, '0894'), ...group(k.mount.mane, '56') } : {}),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

const ONE_HAND: Record<Beat, Hold> = {
  rest: { main: [13, 13], off: [-9, 10], angle: 38 },
  up: { main: [14, -4], off: [-7, 9], angle: -16 },
  fwd: { main: [16, 1], off: [-9, 9], angle: 58 },
  strike: { main: [15, 9], off: [-10, 9], angle: 104 },
};
const TWO_HANDS: Record<Beat, Hold> = {
  rest: { main: [12, 9], angle: 24 },
  // Held high beside the far shoulder: over the head, the near arm would cross his face.
  up: { main: [14, 0], angle: -24 },
  fwd: { main: [14, 1], angle: 50 },
  strike: { main: [14, 8], angle: 98 },
};
const BOWMAN: Record<Beat, Hold> = {
  rest: { main: [13, 11], off: [-6, 12], angle: 14 },
  up: { main: [14, 4], off: [4, 6], angle: 6 },
  fwd: { main: [15, 2], off: [-1, 2], angle: 0, drawn: true },
  strike: { main: [15, 2], off: [-5, 3], angle: 0 },
};
const PREACHER: Record<Beat, Hold> = {
  rest: { main: [11, 9], off: [-10, 12], angle: 0 },
  up: { main: [12, -5], off: [-12, 9], angle: 0 },
  fwd: { main: [15, 1], off: [-11, 10], angle: 0 },
  strike: { main: [17, 3], off: [-11, 11], angle: 0 },
};
const STAFF: Record<Beat, Hold> = {
  rest: { main: [16, 13], off: [-7, 12], angle: 0 },
  up: { main: [14, 6], off: [-14, 6], angle: 6 },
  fwd: { main: [14, 5], off: [-12, 9], angle: 42 },
  strike: { main: [15, 5], off: [-12, 10], angle: 58 },
};
const HOLDS: Record<TemplarWeapon, Record<Beat, Hold>> = {
  sword: ONE_HAND,
  mace: { ...ONE_HAND, rest: { main: [14, 13], off: [-9, 10], angle: 24 } },
  gsword: TWO_HANDS,
  bow: BOWMAN,
  longbow: BOWMAN,
  xbow: {
    // Carried upright, the bow of it clear of his shoulder.
    rest: { main: [13, 12], off: [-6, 12], angle: 16, drawn: true },
    up: { main: [5, 5], off: [12, 6], angle: 92, drawn: true },
    fwd: { main: [5, 3], off: [12, 4], angle: 90, drawn: true },
    strike: { main: [3, 3], off: [10, 4], angle: 86 },
  },
  spear: {
    rest: { main: [13, 12], off: [6, 13], angle: 6 },
    up: { main: [3, 3], off: [7, 11], angle: 88 },
    fwd: { main: [12, 4], off: [6, 12], angle: 92 },
    strike: { main: [15, 6], off: [5, 12], angle: 94 },
  },
  lance: {
    rest: { main: [14, 13], off: [6, 13], angle: 4 },
    up: { main: [6, 6], off: [7, 12], angle: 74 },
    fwd: { main: [9, 7], off: [6, 12], angle: 90 },
    strike: { main: [13, 8], off: [5, 12], angle: 92 },
  },
  hand: PREACHER,
  crossstaff: STAFF,
};
/** How far below the first the other hand closes on the grip. */
const GRIP: Partial<Record<TemplarWeapon, number>> = { gsword: 5 };

/** A plated man stands on longer legs than a robe's height shows. */
const RISE = 3;
/** The rider's frame: the horse stands in it at `HORSE`, its hooves on `RIDE_FLOOR`. */
const RIDE = { w: 120, h: 102, floor: 96, anchor: { x: 48, y: 98 } } as const;
const HORSE = [12, 45] as const;
/** The rider's hips over the standing horse. */
const SADDLE: Pt = [40, 65];
/** How far the horse's back rises or falls in each step of the gallop. */
const GALLOP_LIFT = [0, 0, -1, -1, -1, -2, -1, 0] as const;

const BOOK = [
  '.LLLL.LLLL.',
  'LWWWWMzzzzL',
  'L~WWWMz~~zL',
  'LWWWWMzzzzL',
  'LWWWWMzzzzL',
  'LWWWWMzzzzL',
  'MMMMMMMMMMM',
];
const LANTERN = ['..GG..', '.G..H.', '.GGGH.', 'GaaabH', 'GaWabH', 'GaaabH', '.GGHH.'];
/** Bows and crossbows are not in the shared weapon list; each turn of one is drawn once. */
const shots = new Map<string, ReturnType<typeof bowPart>>();
function held(kind: TemplarWeapon, angle: number, draw: Pt | null): ReturnType<typeof bowPart> | null {
  if (kind === 'hand') return null;
  if (kind !== 'bow' && kind !== 'longbow' && kind !== 'xbow') return weaponAt(kind, angle, null);
  const id = `${kind}@${angle}:${draw?.join(',') ?? ''}`;
  let w = shots.get(id);
  if (!w) {
    w =
      kind === 'xbow'
        ? crossbowPart(angle, id, draw !== null)
        : bowPart(kind === 'longbow' ? 42 : 31, angle, id, draw);
    shots.set(id, w);
  }
  return w;
}

/** One unit's drawing hand: every pose becomes the layer under the badge, the badge, and the layer over it. */
class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly floor: number;
  private readonly w: number;
  private readonly h: number;

  constructor(private readonly k: TemplarUnit) {
    const ride = k.mount !== undefined;
    this.floor = ride ? RIDE.floor : FLOOR;
    this.w = ride ? RIDE.w : W;
    this.h = ride ? RIDE.h : H;
    const badge = SIGNATURE_PARTS['sig_templar_badge'] as SpritePart;
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ARROW.map((r) => r.replace(/k/g, 'w').replace(/m/g, 'W')) },
      badge,
      ...(k.mount ? horseIn(k.mount.tack) : []),
    ])
      this.parts.set(p.id, p);
    this.parts.set('fallen', this.fallen());
  }

  /** The body on the ground, lying on its back under its own head, so it is still known who fell. */
  private fallen(): SpritePart {
    const { k } = this;
    const ink = new Ink(60, 40, 37);
    const plate = k.body === 'knight';
    const cloth = k.team === 'surcoat' || k.team === 'robe' ? TEAM : GARB;
    const boot = plate ? ARMOUR : LEATHER;
    const r = 4.6 + (k.bulk ?? 0) * 0.5;
    if (k.back === 'cape' || k.back === 'cloak')
      ink.limb([5, 36], [27, 35], 2.4, k.team === 'cape' ? TEAM : FAR_GARB);
    if (k.body === 'cleric') ink.limb([7, 34.5], [16, 33], 3.4, cloth);
    else {
      ink.limb([6, 33], [15, 31.5], 2.2, plate ? FAR_ARMOUR : FAR_LEGS);
      ink.limb([5, 35.5], [15, 34], 2.4, plate ? ARMOUR : LEGS);
    }
    ink.limb([5, 33], [5, 36], 1.6, boot);
    ink.limb([16, 37 - r], [25, 36.5 - r], r, cloth);
    if (k.team === 'panel') ink.limb([8, 34], [17, 32], 1.8, TEAM);
    ink.stamp(['..~..', '..~..', '~~~~~', '..~..'], 19, Math.round(33 - r));
    ink.blob(27, 36 - r, 3.6, r, plate ? ARMOUR : FAR_GARB);
    ink.limb([24, 36], [15, 36.5], 1.7, plate ? ARMOUR : GARB);
    // The head on its side, crown to the right. A brimmed hat rolls away.
    const gear = k.gear ? TEMPLAR_GEAR[k.gear] : undefined;
    const rolls = gear !== undefined && (gear.rows[0]?.length ?? 0) > 19;
    const head = new Ink(48, 48, 46);
    const put = (w: Worn): void => head.stamp(w.rows, 16 + w.at[0], 22 + w.at[1]);
    head.stamp(TEMPLAR_FACES[k.face], 16, 22);
    if (k.hair) put(TEMPLAR_HAIR[k.hair]);
    if (gear && !rolls) put(gear);
    if (k.beard) put(TEMPLAR_BEARDS[k.beard]);
    let low = 0;
    head.each((x) => (low = Math.max(low, x)));
    head.each((x, y, ch) => ink.set(29 + (34 - y), 37 - (low - x), ch));
    if (rolls) ink.stamp(gear.rows, 40, 38 - gear.rows.length);
    const cut = ink.toPart('fallen');
    return cut ? cut.part : { id: 'fallen', rows: ['.'] };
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
    // The effects are placed for a man on foot; a rider's are up and ahead of him.
    return [...body, ...(this.k.mount ? fx.map((f) => ({ ...f, x: f.x + 15, y: f.y + 12 })) : fx)];
  }

  /** A feather, or a ray: `angle` as the weapons (0 up), -90 straight behind. */
  private plume(ink: Ink, from: Pt, angle: number, len: number, r: number, t: Tones, tip?: string): void {
    const a = (angle * Math.PI) / 180;
    const end: Pt = [from[0] + Math.sin(a) * len, from[1] - Math.cos(a) * len];
    ink.limb(from, end, r, t);
    if (tip) ink.set(end[0], end[1], tip);
  }

  /** A shield in the side's colour with a cross: gold on a knight's, white on a recruit's. */
  private shield(ink: Ink, c: Pt): void {
    const [cx, cy] = [Math.round(c[0]), Math.round(c[1])];
    const kind = this.k.offhand;
    const [half, up, down] =
      kind === 'shield_kite' ? [6, 9, 13] : kind === 'shield_badge' ? [6, 7, 8] : [6, 6, 6];
    const inside = (x: number, y: number): boolean => {
      if (kind === 'shield_round') return Math.hypot(x, y) <= 6.5;
      if (y < -up || y > down || Math.abs(x) > half) return false;
      // Flat across the top, drawn in to a point.
      const t = Math.max(0, (y + up * 0.15) / (down + up * 0.15));
      return Math.abs(x) <= half * Math.sqrt(Math.max(0, 1 - t * t)) + 0.2;
    };
    for (let y = -up - 1; y <= down + 1; y++)
      for (let x = -half - 1; x <= half + 1; x++) {
        if (!inside(x, y)) continue;
        const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
        const lit = x * 1.2 + y < 0;
        const bar = kind === 'shield_kite' ? -3 : -1;
        const cross =
          Math.abs(x) <= (kind === 'shield_round' ? 0 : 1) ||
          Math.abs(y - bar) <= (kind === 'shield_round' ? 0 : 1);
        let ch = lit ? 'T' : x > half * 0.4 ? 'V' : 'U';
        if (cross) ch = kind === 'shield_round' ? 'W' : x === 1 || y - bar === 1 ? 'H' : 'G';
        if (rim)
          ch =
            kind === 'shield_round'
              ? lit
                ? 'w'
                : 'y'
              : kind === 'shield_kite'
                ? lit
                  ? 'Y'
                  : 'Z'
                : lit
                  ? 'A'
                  : 'C';
        if (kind === 'shield_round' && Math.hypot(x, y) < 1.6) ch = lit ? 'A' : 'C';
        ink.set(cx + x, cy + y, ch);
      }
  }

  get fallenRows(): number {
    return this.parts.get('fallen')?.rows.length ?? 0;
  }

  /** The horse for this pose, and how far it carries the rider down. */
  private horse(p: Pose): { id: string; lift: number } {
    if (p.gait !== undefined) return { id: `horse_g${p.gait + 1}`, lift: GALLOP_LIFT[p.gait] ?? 0 };
    if ((p.sink ?? 0) >= 7) return { id: 'horse_kneel', lift: 10 };
    if ((p.near?.[1] ?? 0) < 0) return { id: 'horse_gather', lift: -1 };
    if ((p.near?.[0] ?? 0) <= -6) return { id: 'horse_reach', lift: 1 };
    return { id: 'horse_stand', lift: 0 };
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const k = this.k;
    const cleric = k.body === 'cleric';
    const knight = k.body === 'knight';
    const bulk = k.bulk ?? 0;
    const has = (t: TemplarTrinket): boolean => k.trinkets?.includes(t) ?? false;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(this.w, this.h, this.floor);
    const over = new Ink(this.w, this.h, this.floor);
    const steed = k.mount ? this.horse(p) : null;
    const dx = p.dx ?? 0;
    const stoop = k.stoop ?? 0;
    const rise = knight ? RISE : 0;
    const hip: Pt = steed
      ? [SADDLE[0] + dx * 0.5, SADDLE[1] + steed.lift]
      : [25 + dx, 53 - rise + (p.sink ?? 0)];
    const back = 14 + (k.tall ?? 0) - Math.round(stoop / 3);
    const chest: Pt = [hip[0] + (p.lean ?? 0) + stoop, hip[1] - back];
    const wide = (cleric ? 6.5 : knight ? 7.5 : 6.5) + bulk;
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 2];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 2];
    const cx = Math.round(chest[0]);
    const cy = Math.round(chest[1]);
    const coat = k.team === 'surcoat' ? 'TUVX' : 'PQRS';
    const COAT: Tones = k.team === 'surcoat' ? TEAM : GARB;

    // Behind everything: wings, a banner, the cape, and what is carried on the back.
    if (has('lightwings')) {
      const open = Math.max(
        0,
        Math.min(1.4, 0.6 + Math.sin(wave) * 0.25 + flow * 0.2 + (p.angle < 0 ? 0.4 : 0)),
      );
      under.wing([chest[0] + 3, chest[1] + 4], 1, 18, open, LIGHT, ['W', 'a', 'b'], 'a');
      under.wing([chest[0] - 4, chest[1] + 4], -1, 19, open, LIGHT, ['W', 'a', 'b'], 'a');
    }
    if (has('feathers'))
      // The winged riders' frames: two tall curved rods of feathers standing over his back.
      for (const [ox, tone] of [
        [-2, ['z', 'd', 'd']],
        [-7, ['W', 'W', 'z']],
      ] as const) {
        const curve = (t: number): Pt => [
          chest[0] + ox - 5 - Math.sin(t * 2.4) * 7 + t * t * 13 - flow * t * 2 + sway(t) * 0.5,
          chest[1] + 10 - t * 38,
        ];
        for (let i = 0; i <= 11; i++) {
          const f = i / 11;
          this.plume(under, curve(f), -112 + f * 62, 7.5 - f * 1.5, 1.9, tone, i % 2 ? 'T' : undefined);
        }
        for (let t = 0; t < 1; t += 0.05) under.limb(curve(t), curve(t + 0.05), 0.8, ['Y', 'Z', 'Z']);
      }
    if (has('banner')) {
      const pole: Pt = [chest[0] - 5, chest[1] + 16];
      const top: Pt = [chest[0] - 7 - (p.lean ?? 0) * 0.5, Math.max(cy - 22, 18)];
      under.limb(pole, top, 0.8, ['w', 'x', 'y']);
      // The flag streams behind him, swallow tailed, a white cross on it.
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const x = top[0] - 1 - i;
        const y0 = top[1] + 1 + Math.sin(t * 4 - wave * 1.3) * 1.6 * t + t * (3 - flow);
        const cut = i > 10 ? (i - 10) * 1.4 : 0;
        for (let j = 0; j <= 14; j++) {
          if (cut && Math.abs(j - 7) < cut) continue;
          const cross = Math.abs(j - 7) <= 1 || (i >= 5 && i <= 6);
          const fold = Math.sin(t * 7 - wave * 1.3);
          under.set(
            x,
            y0 + j,
            j === 0 || j === 14
              ? 'G'
              : cross
                ? fold > 0.4
                  ? 'z'
                  : 'W'
                : fold > 0.5
                  ? 'V'
                  : fold < -0.4
                    ? 'T'
                    : 'U',
          );
        }
      }
      under.stamp(['.Y.', 'YYZ', '.Z.'], Math.round(top[0]) - 1, Math.round(top[1]) - 2);
    }
    if (has('pavise')) {
      // A shield as tall as his body, slung on his back to load behind.
      const [x0, y0] = [cx - 21, cy - 3];
      for (let y = 0; y < 31; y++)
        for (let x = 0; x < 15; x++) {
          if ((y === 0 || y === 30) && (x < 2 || x > 12)) continue;
          const rim = x === 0 || x === 14 || y === 0 || y === 30;
          const ridge = x >= 6 && x <= 8;
          const bar = y >= 8 && y <= 10;
          const ch = rim
            ? x < 7
              ? 'w'
              : 'y'
            : ridge || bar
              ? x === 8 || y === 10
                ? 'z'
                : 'W'
              : x < 4
                ? 'T'
                : x > 10
                  ? 'V'
                  : 'U';
          under.set(x0 + x, y0 + y, ch);
        }
    }
    if (has('bedroll')) {
      // His knight's spare sword and a blanket, tied on in a hurry.
      const w = weaponAt('sword', 152, null);
      under.stamp(w.part.rows, cx - 7 - w.grip[0], cy - 6 - w.grip[1]);
      under.limb([cx - 13, cy + 3], [cx - 5, cy - 3], 3.4, ['P', 'Q', 'R']);
      under.limb([cx - 12, cy - 1], [cx - 9, cy + 4], 0.6, LEATHER);
      under.limb([cx - 8, cy - 4], [cx - 5, cy + 1], 0.6, LEATHER);
    }
    if (k.back === 'cape' || k.back === 'cloak') {
      const long = k.back === 'cape';
      const hem = steed ? hip[1] + (long ? 15 : 5) : (long ? this.floor - 2 : hip[1] + 9) - flow * 1.5;
      const team = k.team === 'cape';
      const streams = flow * (steed ? 4.5 : 3);
      under.pleats(
        chest[1],
        Math.max(chest[1] + 9, hem),
        (t) => [
          chest[0] - wide - 1 - t * (long ? 6 : 4) - streams * t + sway(t),
          chest[0] + wide - 2 - t - streams * t + sway(t),
        ],
        team ? 'TUVX' : 'QRSS',
        wave,
      );
      if (team || has('embers'))
        for (let x = -20; x < 14; x++) {
          const [hx, hy] = [chest[0] + x - streams, Math.round(Math.max(chest[1] + 9, hem))];
          if (under.get(Math.round(hx), hy)) under.set(hx, hy, has('embers') ? (x % 3 ? 'O' : 'K') : 'H');
        }
    }
    if (k.back === 'quiver') {
      const far = k.weapon === 'longbow';
      const [a, b]: [Pt, Pt] = [
        [cx - 10, cy - 1],
        [cx - 4, cy + 13],
      ];
      for (const [x, y] of far
        ? [
            [-16, -7],
            [-14, -9],
            [-12, -8],
            [-10, -10],
            [-8, -8],
            [-15, -4],
          ]
        : [
            [-13, -6],
            [-11, -8],
            [-9, -6],
          ]) {
        under.limb(a, [cx + (x as number), cy + (y as number)], 0.5, ['w', 'x', 'x']);
        under.stamp(['TT', 'WW', 'WU'], cx + (x as number) - 1, cy + (y as number) - 1);
      }
      under.limb(a, b, far ? 3.6 : 2.8, LEATHER);
      under.limb([a[0] - 2, a[1] + 1.5], [a[0] + 3, a[1] - 0.5], 0.9, TRIM);
    }

    // Arms: plate and a gauntlet, a padded sleeve and a bracer, or a wide sleeve.
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const elbow = joint(from, to, 8.7, 8.7, 1);
      const wrist: Pt = [lerp(elbow[0], to[0], 0.85), lerp(elbow[1], to[1], 0.85)];
      const cuff: Pt = [lerp(elbow[0], to[0], 0.4), lerp(elbow[1], to[1], 0.4)];
      if (cleric) {
        const cloth = k.team === 'robe' ? (far ? FAR_TEAM : TEAM) : far ? FAR_GARB : GARB;
        ink.limb(from, elbow, 2.7, cloth);
        ink.limb(elbow, wrist, 2.6, cloth);
        for (let i = 0; i < 5; i++)
          ink.limb(
            [wrist[0] - 2 + i * 0.4, wrist[1]],
            [wrist[0] - 3 + i * 0.7, wrist[1] + 5 - i * 0.6],
            0.7,
            cloth,
          );
        ink.limb([wrist[0] - 1, wrist[1] - 2], [wrist[0] + 1, wrist[1] + 2], 0.8, TRIM);
      } else if (knight) {
        const plate = far ? FAR_ARMOUR : ARMOUR;
        const thick = 2.3 + bulk * 0.25;
        ink.limb(from, elbow, thick, plate);
        ink.limb(elbow, to, thick - 0.2, plate);
        // The elbow cop, and a flared cuff on the gauntlet.
        ink.blob(elbow[0], elbow[1], thick + 0.6, thick + 0.4, plate);
        ink.set(elbow[0], elbow[1], far ? 'H' : 'G');
        ink.limb(cuff, wrist, thick + 0.3, far ? ['H', 'I', 'I'] : TRIM);
        ink.limb([lerp(cuff[0], wrist[0], 0.4), lerp(cuff[1], wrist[1], 0.4)], wrist, thick + 0.2, plate);
      } else {
        ink.limb(from, elbow, 2.4, far ? FAR_GARB : GARB);
        ink.limb(elbow, to, 1.9, far ? FAR_GARB : GARB);
        ink.limb(cuff, wrist, 2.3, far ? FAR_LEATHER : LEATHER);
      }
    };
    const fist = (ink: Ink, h: Pt, far: boolean): void => {
      const t = knight ? (far ? FAR_ARMOUR : ARMOUR) : far ? FAR_SKIN : SKIN;
      ink.stamp(
        [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
        Math.round(h[0]) - 1,
        Math.round(h[1]) - 1,
      );
    };
    const hand = add(chest, p.main);
    const offAt = add(chest, p.off ?? [-6, 12]);
    const wield = (ink: Ink): void => {
      const w = held(k.weapon, p.angle, p.drawn ? [offAt[0] - hand[0], offAt[1] - hand[1]] : null);
      if (w && has('pennon')) {
        // A swallow tail under the spearhead, streaming behind it.
        const a = (p.angle * Math.PI) / 180;
        const tie: Pt = [hand[0] + Math.sin(a) * 32, hand[1] - Math.cos(a) * 32];
        for (let i = 0; i <= 11; i++) {
          const y = tie[1] + Math.sin(i * 0.5 - wave * 1.2) * (i / 9) + (i * (2 - flow)) / 9;
          for (let j = 0; j <= 6; j++) {
            if (i > 7 && Math.abs(j - 3) < i - 7) continue;
            ink.set(
              tie[0] - 1 - i,
              y + j,
              j === 0 || j === 6 ? 'H' : j === 3 || i === 4 ? 'W' : i % 5 < 2 ? 'T' : 'U',
            );
          }
        }
      }
      if (w) ink.stamp(w.part.rows, Math.round(hand[0]) - w.grip[0], Math.round(hand[1]) - w.grip[1]);
      // A preacher's bare hand holds the light itself.
      else if (p.main[0] >= 12)
        ink.stamp(
          ['..a..', '.aWa.', 'aWWWa', '.aWa.', '..a..'],
          Math.round(hand[0]) - 1,
          Math.round(hand[1]) - 5,
        );
    };
    const inFront = p.main[0] >= 12 || k.weapon === 'xbow';
    if (!inFront) {
      arm(under, farSh, hand, true);
      wield(under);
      fist(under, hand, true);
    }

    const waist = cleric ? 6 + bulk * 0.9 : knight ? 5.6 + bulk * 0.9 : 5 + bulk;
    const leg = (from: Pt, knee: Pt, foot: Pt, far: boolean): void => {
      if (knight) {
        const plate = far ? FAR_ARMOUR : ARMOUR;
        under.limb(from, knee, 2.9 + bulk * 0.2, plate);
        under.limb(knee, foot, 2.4 + bulk * 0.15, plate);
        under.blob(knee[0] + 0.5, knee[1], 3, 2.4, plate);
        under.set(knee[0] + 1, knee[1], far ? 'H' : 'G');
        under.limb([foot[0] - 1, foot[1]], [foot[0] + 4, foot[1]], 1.4, plate);
        under.set(foot[0] + 1, foot[1] - 1, 'D');
      } else {
        const boot = far ? FAR_LEATHER : LEATHER;
        under.limb(from, knee, 2.6, far ? FAR_LEGS : LEGS);
        under.limb(knee, foot, 2, far ? FAR_LEGS : LEGS);
        under.limb([lerp(knee[0], foot[0], 0.25), lerp(knee[1], foot[1], 0.25)], foot, 2.2, boot);
        const cuffY = lerp(knee[1], foot[1], 0.25);
        const cuffX = lerp(knee[0], foot[0], 0.25);
        under.limb([cuffX - 2.4, cuffY], [cuffX + 2.4, cuffY], 0.9, [boot[0], boot[0], boot[1]]);
        under.limb([foot[0] - 1, foot[1]], [foot[0] + 4, foot[1]], 1.3, boot);
      }
    };
    const nearFoot = add([19 + dx, FLOOR - 1], p.near ?? [0, 0]);
    const farFoot = add([28 + dx, FLOOR - 1], p.far ?? [0, 0]);
    if (!steed)
      for (const [from, foot, far] of [
        [add(hip, [3.5, 1]), farFoot, true],
        [add(hip, [-3.5, 1]), nearFoot, false],
      ] as const)
        leg(from, joint(from, foot, 8.8 + rise / 2, 8.8 + rise / 2, -1), foot, far);

    // The trunk, and the surcoat over it.
    const bareSteel = knight && k.team === 'cape' && k.colours.garb === k.colours.armour;
    under.form(
      chest[1],
      hip[1] + 1,
      (t) => {
        const half =
          lerp(wide - 0.5, waist, Math.min(1, t * 1.25)) + (bulk && cleric ? Math.sin(t * 2.6) * 2 : 0);
        const m = lerp(chest[0], hip[0], t);
        return [m - half, m + half - 1];
      },
      cleric ? (k.team === 'robe' ? TEAM : GARB) : bareSteel ? ARMOUR : COAT,
    );
    if (cleric) {
      const left = Math.min(nearFoot[0], farFoot[0]) - (19 + dx);
      const right = Math.max(nearFoot[0], farFoot[0]) - (28 + dx);
      const grow = 4.5 + bulk * 0.6;
      under.pleats(
        hip[1] - 2,
        FLOOR - 1,
        (t) => {
          const m = lerp(hip[0], hip[0] + 0.5, t) - flow * t * 2 + sway(t);
          return [m - 6 - bulk - t * (grow - left), m + 5.5 + bulk + t * (grow + right)];
        },
        k.team === 'robe' ? 'TUVX' : 'PQRS',
        wave,
      );
      for (let x = -24; x <= 24; x++)
        for (const y of [FLOOR - 1, FLOOR - 2])
          if (under.get(Math.round(hip[0] + x), y)) under.set(hip[0] + x, y, y === FLOOR - 1 ? 'H' : 'G');
      for (const [f, far] of [
        [farFoot, true],
        [nearFoot, false],
      ] as const)
        under.limb([f[0] + 1, FLOOR], [f[0] + 4, FLOOR], 0.9, far ? FAR_LEATHER : LEATHER);
      if (k.team === 'panel') this.flap(under, hip, 4.4, FLOOR - 3, 'TUVX', sway, flow, wave);
    } else if (steed) {
      this.tack(under, steed.id, hip, add(chest, p.off ?? [-6, 12]), wave, flow);
      // Seated: the skirt spreads over the saddle, the near leg down the horse's side.
      const knee: Pt = [hip[0] + 7, hip[1] + 6];
      const foot: Pt = [hip[0] + 5, hip[1] + 17];
      leg([hip[0] - 1, hip[1] + 1], knee, foot, false);
      under.pleats(
        hip[1] - 1,
        hip[1] + 6,
        (t) => [hip[0] - waist - 1 - t * 3 - flow * t, hip[0] + 2 + t * 4],
        coat,
        wave,
      );
      for (let x = -waist - 4 - flow; x <= 6; x++) under.set(hip[0] + x, hip[1] + 6, x < 0 ? 'G' : 'H');
    } else {
      // The coat's skirt: long and split before a knight's legs, short on an archer.
      const drop = knight ? 13 : 7;
      const half = waist - 0.3;
      under.pleats(
        hip[1],
        hip[1] + drop,
        (t) => {
          const m = hip[0] - flow * t * 1.6 + sway(t);
          return [m - half - t * 2.4, m + half - 1 + t * 2.2];
        },
        bareSteel ? 'ABCD' : coat,
        wave,
      );
      const hemY = Math.round(hip[1] + drop);
      for (let x = -18; x < 18; x++) {
        const px = Math.round(hip[0] + x);
        if (under.get(px, hemY) && Math.abs(x + flow * 1.6) < half + 4)
          under.set(px, hemY, x < 0 ? 'G' : 'H');
      }
      if (bareSteel)
        // Bands of plate, one over the next.
        for (let y = 3; y < drop; y += 3)
          for (let x = -18; x < 18; x++) {
            const [px, py] = [Math.round(hip[0] + x), Math.round(hip[1] + y)];
            if (Math.abs(x) < half + 2 && under.get(px, py)) under.set(px, py, x < 0 ? 'C' : 'D');
          }
      if (knight)
        for (let y = 5; y <= drop; y++)
          for (let x = 0; x <= (y - 5) / 4; x++)
            under.set(hip[0] + 1 - flow * (y / drop) * 1.6 + sway(y / drop) + x, hip[1] + y, 'D');
    }
    // The belt.
    const by = Math.round(hip[1]) - 1;
    if (has('rope')) {
      under.limb([hip[0] - waist - 0.5, by], [hip[0] + waist - 0.5, by], 0.9, ['W', 'z', 'd']);
      under.limb([hip[0] + 3, by], [hip[0] + 4 + sway(1), by + 11], 0.7, ['W', 'z', 'd']);
      for (const y of [4, 7, 10]) under.set(hip[0] + 4 + sway(y / 11), by + y, 'd');
    } else {
      under.limb([hip[0] - waist, by], [hip[0] + waist - 1, by], 1.3, LEATHER);
      under.stamp(['GGG', 'GoH', 'HHI'], Math.round(hip[0]) - 1, by - 1);
    }
    if (has('horn')) {
      under.limb([cx + 5, cy + 3], [hip[0] - 6, by], 0.6, LEATHER);
      under.limb([hip[0] - 7, by + 1], [hip[0] - 4, by + 4], 1.8, ['w', 'x', 'y']);
      under.limb([hip[0] - 4, by + 4], [hip[0], by + 3], 1, ['w', 'x', 'y']);
      under.limb([hip[0] - 8, by - 1], [hip[0] - 5, by + 1], 0.8, TRIM);
      under.set(hip[0], by + 3, 'G');
    }
    if (has('stole'))
      for (const x of [-5, 5]) {
        under.limb([chest[0] + x, chest[1] + 2], [hip[0] + x * 1.15 + sway(0.6), hip[1] + 11], 1.4, TRIM);
        under.limb(
          [hip[0] + x * 1.15 - 1 + sway(0.6), hip[1] + 10],
          [hip[0] + x * 1.15 + 1 + sway(0.6), hip[1] + 10],
          0.5,
          ['~', '~', '!'],
        );
      }

    // What lies over the body throws a shadow on it, the badge included.
    const badge = SIGNATURE_PARTS['sig_templar_badge']?.rows ?? [];
    const [bx, byy] = [cx - 3, cy + 2];
    const beneath = (x: number, y: number): string => {
      const mark = badge[y - byy]?.[x - bx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    if (has('oaths'))
      // Vows on strips of parchment, sealed in wax, pinned where he can read them.
      raise(1, (ink) => {
        for (const [x, y, n] of [
          [wide - 4, 9, 9],
          [-wide + 5, 12, 8],
        ] as const)
          for (let i = 0; i < n; i++) {
            const s = Math.round(Math.sin(i * 0.5 + wave) * (i / n) * 1.4);
            ink.stamp([i === 0 ? '.~.' : i % 2 ? 'WWz' : 'Wdz'], cx + x + s, cy + y + i);
          }
      });
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 6 + hx + Math.round(stoop / 2);
    const headY = cy - 11 + hy + Math.round(stoop / 3);
    if (has('halo') || has('sunburst')) {
      // Light stands behind the head: a ring, and rays out of it for the highest.
      const m: Pt = [headX + 6, headY + (has('sunburst') ? 2 : 3)];
      const r = has('sunburst') ? 10.5 : 10;
      if (has('sunburst'))
        for (let i = 0; i < 16; i++)
          this.plume(over, m, i * 22.5 + Math.sin(wave) * 3, i % 2 ? 13 : 15, 0.8, ['a', 'b', 'b'], 'a');
      for (let y = -12; y <= 12; y++)
        for (let x = -12; x <= 12; x++) {
          const d = Math.hypot(x, y);
          if (d <= r && (d > r - 1.8 || has('sunburst')))
            over.set(m[0] + x, m[1] + y, d > r - 1.8 ? (x + y < 0 ? 'a' : 'b') : 'c');
        }
    }
    if (has('gorget'))
      raise(1, (ink) => {
        ink.limb([cx - 7, cy + 1], [cx + 6, cy + 1], 2.2, ARMOUR);
        ink.limb([cx - 7, cy - 1], [cx + 6, cy - 1], 0.6, TRIM);
      });
    if (has('plume'))
      // Horsehair in the side's colour, streaming from the helm.
      raise(1, (ink) => {
        // Full at the crest, falling behind the neck in a tail of loose hair.
        let from: Pt = [headX + 6, headY - (steed ? 5 : 6)];
        for (let i = 0; i < 9; i++) {
          const to: Pt = [
            from[0] - (i < 5 ? 1.9 : 0.8) - flow * 0.4,
            from[1] + (i < 2 ? -0.6 : i * 0.42) + Math.sin(wave + i * 0.6) * 0.4 - flow * 0.3,
          ];
          ink.limb(from, to, 2.2 + Math.sin(((i + 1) / 10) * Math.PI) * 1.3, TEAM);
          if (i > 2) ink.set(to[0] - 1, to[1] + 1, 'V');
          from = to;
        }
      });
    const put = (ink: Ink, w: Worn): void => ink.stamp(w.rows, headX + w.at[0], headY + w.at[1]);
    raise(2, (ink) => {
      ink.stamp(TEMPLAR_FACES[k.face], headX, headY);
      if (k.hair) put(ink, TEMPLAR_HAIR[k.hair]);
      if (k.gear) put(ink, TEMPLAR_GEAR[k.gear]);
      if (k.beard) put(ink, TEMPLAR_BEARDS[k.beard]);
    });

    const span = GRIP[k.weapon];
    const turn = (p.angle * Math.PI) / 180;
    const offHand: Pt =
      span !== undefined ? [hand[0] - Math.sin(turn) * span, hand[1] + Math.cos(turn) * span] : offAt;
    if (inFront)
      raise(1, (ink) => {
        arm(ink, farSh, hand, true);
        wield(ink);
        fist(ink, hand, true);
      });
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      fist(ink, offHand, false);
    });
    // The shoulder the arm hangs from: a pauldron of lames, or the coat's cap.
    raise(1, (ink) => {
      const [sx, sy] = nearSh;
      if (knight) {
        const r = 4.2 + bulk * 0.5;
        ink.blob(sx - 0.5, sy + 2.4, r - 0.6, r - 1, FAR_ARMOUR);
        ink.blob(sx - 0.5, sy, r + 0.4, r - 0.4, ARMOUR);
        ink.limb([sx - r + 0.5, sy + 2.4], [sx + r - 1.5, sy + 2.4], 0.5, TRIM);
        if (has('spikes'))
          for (const [x, a] of [
            [-3.5, -42],
            [0, -12],
            [3, 14],
          ] as const) {
            this.plume(ink, [sx + x, sy - 2], a, 6.5, 0.9, ['A', 'B', 'C'], 'A');
          }
      } else if (cleric) ink.blob(sx + 0.5, sy + 0.5, 3.6, 3.2, k.team === 'robe' ? TEAM : GARB);
      else {
        ink.blob(sx + 0.3, sy + 0.4, 3.4, 3, LEATHER);
        ink.set(sx - 1, sy, 'G');
      }
    });
    if (has('lantern')) {
      const l: Pt = [hip[0] + 8 + sway(0.8), hip[1] + 5];
      raise(1, (ink) => {
        ink.limb([hip[0] + 6, by], l, 0.5, LEATHER);
        ink.stamp(LANTERN, Math.round(l[0]) - 2, Math.round(l[1]));
      });
    }
    if (k.offhand === 'book')
      raise(1, (ink) => ink.stamp(BOOK, Math.round(offHand[0]) - 5, Math.round(offHand[1]) - 6));
    else if (k.offhand) {
      // Raised to guard it stops at the chin: his face stays in sight.
      const y = Math.max(offHand[1], cy + (k.offhand === 'shield_kite' ? 11 : 9));
      raise(2, (ink) => this.shield(ink, [offHand[0], y]));
    }

    if (has('embers'))
      for (let i = 0; i < 9; i++) {
        // Ash and sparks lift off him.
        const t = (i * 0.37 + wave / 6.28) % 1;
        over.set(cx - 14 + ((i * 11) % 30), cy + 24 - t * 34, i % 3 ? 'O' : 'K');
      }

    return [
      ...(steed ? [at(steed.id, HORSE[0], HORSE[1])] : []),
      ...this.add(under, `${id}u`),
      at('sig_templar_badge', bx, byy),
      ...this.add(over, `${id}o`),
    ];
  }

  /** What stands off the horse: its reins, the saddle and its cloth, and on a plated one a horn and a plume. */
  private tack(ink: Ink, horse: string, hip: Pt, rein: Pt, wave: number, flow: number): void {
    const { k } = this;
    const eye = add(horseEye(horse), HORSE);
    const kind = k.mount?.tack;
    if (kind === 'blanket') {
      // A square cloth with a gilt border, a cross in its corner; the saddle's edge over it.
      const [x0, y0] = [Math.round(hip[0]) - 14, Math.round(hip[1]) + 3];
      for (let y = 0; y <= 13; y++)
        for (let x = 0; x <= 23; x++) {
          const rim = y >= 12 || x === 0 || x === 23;
          const cross = (x === 12 && y > 2 && y < 10) || (y === 5 && x > 9 && x < 15);
          const fold = 'TUVX'.charAt(
            Math.max(0, Math.min(3, Math.round(Math.sin(x * 0.9 + wave * 0.5) * 0.6 + x / 11))),
          );
          ink.set(x0 + x - (y * flow) / 14, y0 + y, rim ? (x + y < 16 ? 'G' : 'H') : cross ? 'W' : fold);
        }
      ink.limb([hip[0] - 11, hip[1] + 3], [hip[0] + 8, hip[1] + 3], 1.2, LEATHER);
    }
    if (k.trinkets?.includes('saddlebag')) {
      ink.limb([hip[0] - 15, hip[1] + 1], [hip[0] - 9, hip[1] + 1], 2.4, ['W', 'z', 'd']);
      ink.limb([hip[0] - 13, hip[1] + 6], [hip[0] - 11, hip[1] + 9], 3, LEATHER);
      ink.limb([hip[0] - 15, hip[1] + 5], [hip[0] - 9, hip[1] + 5], 0.8, ['M', 'N', 'N']);
      ink.set(hip[0] - 12, hip[1] + 7, 'G');
    }
    // The reins, slack, from the bit to his hand.
    const bit = add(eye, [4, 6]);
    const hand: Pt = [Math.max(rein[0], hip[0] + 6), Math.min(rein[1], hip[1] - 1)];
    const curve = (t: number): Pt => [
      lerp(bit[0], hand[0], t),
      lerp(bit[1], hand[1], t) + Math.sin(t * Math.PI) * (3 + Math.sin(wave)),
    ];
    const strap: Tones = kind === 'blanket' ? ['M', 'N', 'N'] : ['H', 'I', 'I'];
    for (let i = 0; i < 12; i++) ink.limb(curve(i / 12), curve((i + 1) / 12), 0.5, strap);
    if (kind !== 'barding') return;
    // A tuft in the side's colour behind the ears, and a gilt horn on the brow.
    let from = add(eye, [-4, -5]);
    for (let i = 0; i < 6; i++) {
      const to: Pt = [
        from[0] - 1.6 - flow * 0.4,
        from[1] + (i < 2 ? -1.6 : i * 0.5) + Math.sin(wave + i * 0.7) * 0.4,
      ];
      ink.limb(from, to, 1.4 + Math.sin(((i + 1) / 7) * Math.PI), TEAM);
      from = to;
    }
    for (let i = 0; i <= 9; i++) {
      const c = add(eye, [3 + i * 0.75, -1 - i]);
      ink.limb(c, c, i < 3 ? 1.1 : 0.5, i % 3 === 2 ? ['H', 'I', 'I'] : ['a', 'a', 'G']);
    }
  }

  /** The cloth down a robe's front. */
  private flap(
    ink: Ink,
    hip: Pt,
    half: number,
    bottom: number,
    tones: string,
    sway: (t: number) => number,
    flow: number,
    wave: number,
  ): void {
    const edges = (t: number): Pt => {
      const m = hip[0] - flow * t * 1.6 + sway(t);
      return [m - half - t, m + half - 1 + t];
    };
    ink.pleats(hip[1] - 1, bottom, edges, tones, wave);
    const [l, r] = edges(1).map(Math.round) as [number, number];
    for (let x = l; x <= r; x++) ink.set(x, bottom, x < (l + r) / 2 ? 'G' : 'H');
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    const flat = weapon === 'bow' || weapon === 'longbow' ? 84 : weapon === 'xbow' ? 90 : 272;
    const w = held(weapon, flat, null);
    if (!w) return [];
    const ink = new Ink(this.w, this.h, this.floor);
    ink.stamp(w.part.rows, (this.k.mount ? 78 : 68) - w.grip[0], this.floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<TemplarWeapon, number>> = {
  sword: 64,
  mace: 66,
  gsword: 74,
  spear: 78,
  lance: 84,
};

function rigOf(k: TemplarUnit, d: Drawer): Rig {
  const all = HOLDS[k.weapon];
  // In the saddle a sword is carried upright, clear of the horse's neck.
  const rest: Hold = k.mount && k.weapon === 'sword' ? { ...all.rest, main: [13, 8], angle: 10 } : all.rest;
  const holds: Record<Beat, Hold> = {
    ...all,
    rest: {
      ...rest,
      main: add(rest.main, [0, Math.max(0, k.tall ?? 0) + (k.body === 'knight' && !k.mount ? RISE - 1 : 0)]),
    },
  };
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  return {
    holds,
    style: k.style,
    hover: false,
    armBusy:
      GRIP[k.weapon] !== undefined || k.offhand !== undefined || k.weapon === 'xbow' || k.mount !== undefined,
    shield: k.offhand !== undefined && k.offhand !== 'book',
    slashX: REACH[k.weapon] ?? 66,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = at('fallen', k.mount ? 6 : 4, d.floor + 1 - d.fallenRows);
      const horse = k.mount ? [at('horse_heap', HORSE[0] + 4, HORSE[1])] : [];
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 7, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 11, lean: 5, head: [3, 4] }), 2),
        frame([...horse, ...d.dropped(), { ...down, y: down.y - 1 }]),
        frame([...horse, ...d.dropped(), down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function templar(k: TemplarUnit): SpriteDef {
  const ride = k.mount !== undefined;
  const lazy = drawnOnce(
    k.scale ?? 1,
    ride ? { w: RIDE.w, h: RIDE.h } : { w: W, h: H },
    ride ? RIDE.anchor : ANCHOR,
    () => {
      const drawer = new Drawer(k);
      const anims = jointAnims(rigOf(k, drawer));
      return { anims, parts: [...drawer.parts.values()] };
    },
  );
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon === 'longbow' ? 'bow' : k.weapon,
      offhand: k.offhand ?? null,
      back: k.back === 'cloak' ? 'cape' : (k.back ?? null),
      mounted: ride,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour,
        legs: c.legs ?? 'umber',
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
