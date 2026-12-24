/**
 * The Hourglass Monks' body builder (spec 0157), drawn from joints (`joints.ts`) like the other faction kits:
 *
 *   clock   a knight, and more clock than knight with each star
 *   seer    shoots at where you are about to be
 *   sand    keeps the sand running, or stops it
 *   moth    wings the colour of dusk, and very little time
 *   dial    the sun, and what tells the time by it
 *   age     a boy, an old man, and both
 *   shade   whoever he was yesterday
 *
 * One idea grows with the stars: time gets hold of them. A first star carries the hour; a second wears it; a third has
 * stepped outside it.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import type { HourWeapon } from './hourArms';
import {
  dial,
  gearBehind,
  gearOver,
  HOUR_FACES,
  hourglass,
  mothWing,
  panel,
  type HourFace,
  type HourGear,
} from './hourHeads';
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

export interface HourFolk {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'clock' | 'seer' | 'sand' | 'moth' | 'dial' | 'age' | 'shade';
  readonly weapon: HourWeapon | 'bow' | 'hand';
  readonly face: HourFace;
  readonly gear: HourGear;
  readonly skin?: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair?: string;
}

const RAMP_LETTERS: readonly (readonly [string, string])[] = [
  ['hourglass', 'PQRS'],
  ['team', 'TUVX'],
  ['linen', 'WzdD'],
  ['night', 'nef'],
  ['gold', 'YGH8'],
  ['darkSteel', 'IJK7'],
  ['steel', 'st56'],
  ['wood', 'wxy'],
  ['leather', 'LMN'],
  ['umber', 'ABC'],
  ['stone', '49gp'],
  ['frost', '0%&'],
  ['ember', '123'],
  ['saffron', 'abc'],
  ['crimson', 'rqu'],
];
const DEEPER = deeper(['klm', 'hij', ...RAMP_LETTERS.map(([, l]) => l)]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const HAIR: Tones = ['h', 'i', 'j'];
const OCHRE: Tones = ['P', 'Q', 'R'];
const FAR_OCHRE: Tones = ['Q', 'R', 'S'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LINEN: Tones = ['W', 'z', 'd'];
const FAR_LINEN: Tones = ['z', 'd', 'D'];
const NIGHT: Tones = ['n', 'e', 'f'];
const FAR_NIGHT: Tones = ['e', 'f', 'f'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const IRON: Tones = ['I', 'J', 'K'];
const FAR_IRON: Tones = ['J', 'K', '7'];
const STEEL: Tones = ['s', 't', '5'];
const FAR_STEEL: Tones = ['t', '5', '6'];
const WOOD: Tones = ['w', 'x', 'y'];
const LEATHER: Tones = ['L', 'M', 'N'];
const UMBER: Tones = ['A', 'B', 'C'];
const FAR_UMBER: Tones = ['B', 'C', 'C'];
const STONE: Tones = ['4', '9', 'g'];
const GLASS: Tones = ['0', '%', '&'];
const FAR_GLASS: Tones = ['%', '&', '&'];
const FIRE: Tones = ['1', '2', '3'];
const DARK: Tones = ['F', 'F', 'F'];

function hourKeys(k: HourFolk): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(k.skin ?? 'skinLight', 'klm'),
    ...group(k.hair ?? 'hairDark', 'hij'),
    ...Object.fromEntries(RAMP_LETTERS.flatMap(([ramp, letters]) => Object.entries(group(ramp, letters)))),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

// ---------- how each body holds what it holds ----------

const BLOW: Record<Beat, Hold> = {
  rest: { main: [18, 12], off: [-10, 12], angle: 24 },
  up: { main: [12, -8], off: [-9, 10], angle: -26 },
  fwd: { main: [20, -1], off: [-9, 11], angle: 56 },
  strike: { main: [21, 9], off: [-11, 12], angle: 98 },
};
const AIM: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [-7, 12], angle: 24 },
  up: { main: [16, 3], off: [6, 3], angle: 8 },
  fwd: { main: [18, 2], off: [1, 3], angle: 0, drawn: true },
  strike: { main: [18, 2], off: [-3, 1], angle: 0 },
};
const PRAY: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [-7, 10], angle: 8 },
  up: { main: [13, -4], off: [-12, -3], angle: 0 },
  fwd: { main: [15, 1], off: [-9, 4], angle: 26 },
  strike: { main: [18, 5], off: [-9, 7], angle: 60 },
};
const HUG: Record<Beat, Hold> = {
  rest: { main: [8, 9], off: [-2, 10], angle: 0 },
  up: { main: [9, -7], off: [0, -6], angle: 0 },
  fwd: { main: [13, 1], off: [4, 2], angle: 0 },
  strike: { main: [16, 4], off: [8, 5], angle: 0 },
};
const SWING: Record<Beat, Hold> = {
  rest: { main: [12, 8], off: [-7, 10], angle: 40 },
  up: { main: [12, -5], off: [-9, 4], angle: 20 },
  fwd: { main: [15, 1], off: [-8, 6], angle: 60 },
  strike: { main: [18, 4], off: [-8, 8], angle: 94 },
};
const FLIT: Record<Beat, Hold> = {
  rest: { main: [15, 10], off: [-10, 12], angle: 62, offAngle: 214 },
  up: { main: [9, -8], off: [-12, 4], angle: -30, offAngle: 240 },
  fwd: { main: [17, -1], off: [-10, 9], angle: 54, offAngle: 222 },
  strike: { main: [20, 7], off: [-12, 7], angle: 100, offAngle: 250 },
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
const TALL = stage(W + 26, 26, 20, [20, 20]);
const SPREAD = stage(W + 44, 28, 34, [36, 14]);
const stageOf = (k: HourFolk): Stage =>
  k.body === 'moth' && k.star > 1 ? SPREAD : k.star === 3 || k.gear === 'longcase' ? TALL : STAND;
const holdsOf = (k: HourFolk): Record<Beat, Hold> =>
  ({
    clock: BLOW,
    seer: AIM,
    sand: k.star === 1 ? HUG : PRAY,
    moth: FLIT,
    dial: PRAY,
    age: k.star === 1 ? SWING : PRAY,
    shade: BLOW,
  })[k.body];
const hovers = (k: HourFolk): boolean =>
  k.body === 'shade' || (k.star === 3 && (k.body === 'seer' || k.body === 'moth' || k.body === 'age'));

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: HourFolk) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      // Half of it is still sand.
      { id: 'arrow', rows: ['P..........Y..', '.aPawwwwwwwsss', 'P..........G..'] },
      SIGNATURE_PARTS['sig_hourglass_badge'] as SpritePart,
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
      ...fx.map((f) => ({ ...f, x: Math.min(f.x + ox, this.stage.w - 16), y: Math.max(f.y + oy, 2) })),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const { floor } = this.stage;
    const more = star - 1;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const lean = p.lean ?? 0;
    const hover = hovers(k);
    const sink = p.sink ?? 0;
    const lift = p.main[1] < -3 ? 1 : 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const rear = this.canvas();
    const under = this.canvas();
    const over = this.canvas();
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);

    const table = {
      clock: {
        stand: 13 + more * 1.8,
        back: 15 + more * 2.4,
        wide: 7.6 + more * 1.4,
        waist: 6.6 + more * 0.9,
        neck: 10,
      },
      seer: {
        stand: star === 3 ? 25 : 17 + more,
        back: 12.4 + more * 0.8,
        wide: 5.4 + more * 0.6,
        waist: 4.4,
        neck: 11,
      },
      sand: {
        stand: [12, 15, 19][more] as number,
        back: [11, 13, 14][more] as number,
        wide: [5, 6.6, 7][more] as number,
        waist: [5, 6.4, 5.4][more] as number,
        neck: 10.6,
      },
      moth: {
        stand: star === 3 ? 28 : 17 + more,
        back: 11.6 + more * 0.8,
        wide: 5.4 + more * 0.4,
        waist: 3.8,
        neck: 10.6,
      },
      dial: {
        stand: 14 + more * 2,
        back: 13.4 + more,
        wide: 6.8 + more * 0.5,
        waist: 6 - more * 0.4,
        neck: 10.6,
      },
      age: {
        stand: [8.4, 13, 27][more] as number,
        back: [10, 12, 14][more] as number,
        wide: [5, 6, 6.6][more] as number,
        waist: [5.4, 5.6, 4.8][more] as number,
        neck: star === 2 ? 9 : 10.4,
      },
      shade: { stand: 19, back: 11, wide: 5.4, waist: 4.6, neck: 10.6 },
    }[body];
    const { stand, back, wide, waist, neck } = table;
    const stoop = body === 'age' && star === 2 ? 5 : body === 'clock' ? 0.6 : 1;
    const hip: Pt = [x0, floor - stand + sink];
    const chest: Pt = [hip[0] + lean + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [cx - 5 + hx + (body === 'age' && star === 2 ? 3 : 0), cy - neck + hy];
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.2];
    const farSh: Pt = [chest[0] + wide - 1.4, chest[1] + 3.2];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 12]);
    const line = (t: number): number => lerp(chest[0], hip[0], t);
    const trunk = (t: number, out = 0): Pt => {
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [line(t) - h, line(t) + h - 1];
    };
    const f = { hip, chest, wide, waist, back, trunk, line, sway, flow, wave, x0, lift };

    // ---- behind it all ----
    this.behind(rear, f, p);
    gearBehind(rear, k.gear, headAt[0], headAt[1], wave);

    // ---- legs ----
    const robed =
      (body === 'seer' && star === 2) ||
      (body === 'sand' && star > 1) ||
      (body === 'dial' && star > 1) ||
      body === 'age';
    if (body === 'shade') this.wisp(under, hip, waist, x0, wave);
    else if (body === 'seer' && star === 3) this.lotus(under, hip, wave);
    else if (!robed)
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const spread = body === 'clock' ? 5 + more : 4.2;
        const thick = body === 'clock' ? 3.2 + more * 0.3 : body === 'moth' ? 1.9 : 2.5;
        const from: Pt = [hip[0] + side * spread * 0.6, hip[1] + 1];
        const foot: Pt = hover
          ? [x0 + side * 3 - 4 - flow * 2, side > 0 ? floor - 6 + sink : floor - 1.4]
          : [x0 + side * spread + (d?.[0] ?? 0), floor - 1.7 + (d?.[1] ?? 0)];
        const bone = Math.max(3, (stand - 2) / 2 + 0.8);
        const knee = joint(from, foot, bone, bone, -1);
        const cloth: Tones =
          body === 'clock'
            ? star === 3
              ? far
                ? FAR_STEEL
                : STEEL
              : far
                ? FAR_GOLD
                : GOLD
            : body === 'moth'
              ? star === 3
                ? far
                  ? FAR_NIGHT
                  : NIGHT
                : far
                  ? FAR_UMBER
                  : UMBER
              : body === 'sand'
                ? far
                  ? FAR_SKIN
                  : SKIN
                : far
                  ? FAR_UMBER
                  : UMBER;
        under.limb(from, knee, thick, cloth);
        under.limb(
          knee,
          foot,
          thick - 0.4,
          body === 'moth' ? (far ? FAR_LINEN : LINEN) : body === 'dial' ? (far ? FAR_SKIN : SKIN) : cloth,
        );
        if (body === 'clock') under.blob(knee[0] + 0.6, knee[1], thick, thick - 0.2, far ? FAR_GOLD : GOLD);
        if (!hover)
          under.limb(
            [foot[0] - 0.6, foot[1]],
            [foot[0] + 3.6, foot[1] + 0.2],
            1.7,
            body === 'clock' ? (far ? FAR_IRON : IRON) : LEATHER,
          );
        else under.limb(foot, [foot[0] + 1.4, foot[1] + 1], 1, far ? FAR_LINEN : LINEN);
      }

    this.trunk(under, f);

    // ---- over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const long = body === 'clock' ? 12 : body === 'age' && star === 1 ? 9.4 : 11;
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(long, Math.max(5.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      return joint(from, to, r, r, 1);
    };
    const carry = (ink: Ink, kind: HourWeapon, angle: number, h: Pt): void => {
      const w = weaponAt(kind, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    raise(1, (ink) => {
      if (k.weapon === 'bow') this.bow(ink, hand, p.angle, p.drawn ? offHand : null, wave);
      else if (k.weapon !== 'hand') carry(ink, k.weapon, p.angle, hand);
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
    });
    raise(2, (ink) => {
      ink.limb(
        [cx, cy + 2],
        [headAt[0] + 6, headAt[1] + 8],
        body === 'clock' ? 3 : 2.2,
        body === 'shade' ? FAR_GLASS : body === 'moth' && star > 1 ? FAR_LINEN : FAR_SKIN,
      );
      if (body === 'moth')
        // The collar is his own.
        for (let i = -3; i <= 3; i++)
          ink.leaf(
            [cx - 0.5 + i * 1.7, cy - 2],
            [cx - 0.5 + i * 2.9, cy + 5 - Math.abs(i) * 0.7 + (star > 1 ? 1.4 : 0)],
            2.2,
            star === 3 ? (i % 2 ? GOLD : LINEN) : i % 2 ? HAIR : LINEN,
          );
      ink.stamp(HOUR_FACES[k.face], Math.round(headAt[0]), Math.round(headAt[1]));
      gearOver(ink, k.gear, headAt[0], headAt[1], wave);
      if (body === 'age' && star === 2) {
        // He started it as a boy.
        const from: Pt = [headAt[0] + 5, headAt[1] + 9];
        const end: Pt = [x0 + 5 - flow * 3 + Math.sin(wave), floor - 2];
        ink.form(
          from[1],
          end[1],
          (t) => {
            const mid = lerp(from[0], end[0], t) + Math.sin(t * 5 + wave) * 1.2;
            const h = 4.6 * (1 - t * 0.62);
            return [mid - h, mid + h];
          },
          HAIR,
        );
        for (const u of [0.42, 0.74])
          ink.limb(
            [lerp(from[0], end[0], u) - 3, lerp(from[1], end[1], u)],
            [lerp(from[0], end[0], u) + 3, lerp(from[1], end[1], u)],
            0.9,
            TEAM,
          );
        ink.leaf([end[0], end[1] - 1], [end[0] + 8, end[1] + 0.6], 2.4, HAIR);
      }
    });
    raise(1, (ink) => {
      if (body === 'moth') carry(ink, k.weapon as HourWeapon, p.offAngle ?? 214, offHand);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
      if (body === 'clock' && star === 1)
        dial(ink, [offHand[0] - 1, offHand[1]], 9.6, 10 + wave * 0.4, 2 + wave * 1.2);
      if (body === 'clock' && star === 2) {
        // The door, off its hinges and on his arm.
        ink.form(offHand[1] - 13, offHand[1] + 12, () => [offHand[0] - 7, offHand[0] + 6], WOOD);
        ink.form(offHand[1] - 11, offHand[1] + 10, () => [offHand[0] - 5, offHand[0] + 4], TEAM);
        dial(ink, [offHand[0] - 0.5, offHand[1] - 5], 5, 10 + wave * 0.4, 2 + wave);
        for (const y of [-13, 12])
          ink.limb([offHand[0] - 7.6, offHand[1] + y], [offHand[0] + 6.6, offHand[1] + y], 1, GOLD);
        ink.blob(offHand[0] - 0.5, offHand[1] + 5, 1.8, 1.8, GOLD);
      }
      if (body === 'sand' && star === 1) {
        const c: Pt = [(hand[0] + offHand[0]) / 2 + 0.6, (hand[1] + offHand[1]) / 2];
        hourglass(ink, [Math.round(c[0]), Math.round(c[1])], 7, 5, 0.5, wave);
        for (const h of [hand, offHand]) ink.blob(h[0], h[1], 1.7, 1.7, SKIN);
      }
      if (body === 'dial' && star === 1) this.sundial(ink, offHand);
    });
    if (body === 'dial' && star === 1)
      // He is never without a little of it.
      over.blob(hand[0] + 1, hand[1] - 5, 2.6 + lift, 2.6 + lift, ['W', 'Y', '1']);
    if (body === 'dial' && star === 3)
      over.blob(offHand[0], offHand[1] - 5, 3 + lift, 3 + lift, ['W', 'Y', '1']);

    if (body === 'sand' && star === 2) this.drift(over, [cx - 1, cy + 11 - lift * 6], wave, true);
    const pack: SpritePlacement =
      body === 'sand' && star === 3
        ? this.pack(cx + wide - 1, hip[1] - 1)
        : body === 'clock' && star === 2
          ? this.pack(hip[0] + waist - 1, hip[1] - 1)
          : body === 'moth' || (body === 'clock' && star > 1) || (body === 'age' && star === 3)
            ? this.pack(hip[0] - waist - 7, hip[1] - 1)
            : this.pack(cx - wide - 7 - flow, cy - 1);
    const front =
      body === 'moth' ||
      body === 'shade' ||
      (body === 'sand' && star === 3) ||
      (body === 'clock' && star > 1);
    return [
      ...this.add(rear, `${id}r`),
      ...(front ? [] : [pack]),
      ...this.add(under, `${id}u`),
      ...(front ? [pack] : []),
      ...this.add(over, `${id}o`),
    ];
  }

  private pack(x: number, y: number): SpritePlacement {
    return at(
      'sig_hourglass_badge',
      Math.max(2, Math.round(x)),
      Math.min(this.stage.floor - 13, Math.max(2, Math.round(y))),
    );
  }

  // ---------- behind ----------

  private behind(
    ink: Ink,
    b: {
      hip: Pt;
      chest: Pt;
      wide: number;
      waist: number;
      flow: number;
      wave: number;
      x0: number;
      lift: number;
    },
    p: Pose,
  ): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const { hip, chest, wide, flow, wave, x0, lift } = b;
    const [cx, cy] = chest;
    const cloak = (bottom: number, out: number, tones: Tones, torn: number): void =>
      ink.cloth({
        top: cy + 1,
        bottom: Math.min(floor - 1, bottom),
        edges: (t) => [
          cx - wide - 0.6 - t * out - flow * 3.4 * t + Math.sin(t * 3.4 + wave) * t,
          cx + wide - 2 + t * out * 0.3 - flow * 2.4 * t + Math.sin(t * 3.4 + wave) * t,
        ],
        tones,
        torn,
        seed: star + 3,
      });
    if (body === 'clock' && star === 3) {
      // The face he fell out of, or climbed out of. Its teeth still turn.
      const c: Pt = [cx - 1 - flow, cy - 3];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + wave * 0.05;
        ink.limb(
          [c[0] + Math.cos(a) * 24, c[1] + Math.sin(a) * 24],
          [c[0] + Math.cos(a) * 27, c[1] + Math.sin(a) * 27],
          1.7,
          FAR_GOLD,
        );
      }
      dial(ink, c, 25, 10.4 + wave * 0.1, 1.6 + wave * 0.5);
    }
    if (body === 'clock' && star === 3) cloak(floor - 2, 7, TEAM, 5);
    if (body === 'clock' && star === 2) cloak(floor - 3, 5, FAR_TEAM, 3);
    if (body === 'seer' && star === 2) {
      // Next week, and the week after.
      for (const [s, l, w] of [
        [-1, 27, 4],
        [-1, 20, 3],
        [1, 23, 3.4],
      ] as const) {
        let last: Pt = [cx + s * 3, cy + 3];
        for (let i = 1; i <= 14; i++) {
          const u = i / 14;
          const q: Pt = [
            cx + s * 3 + (s * 0.72 - flow * 0.12) * l * u,
            cy + 3 + Math.sin(u * 5 + wave + s) * 4 - u * 6 + (s > 0 ? u * 3 : 0),
          ];
          ink.limb(last, q, w * 0.5 + 0.6, LINEN);
          if (i % 3) ink.set(q[0], q[1], 'F');
          last = q;
        }
        ink.blob(last[0], last[1], 2.6, 3, FAR_OCHRE);
      }
    }
    if (body === 'seer' && star === 3) this.rings(ink, [cx, cy + 3], wave, false);
    if (body === 'sand' && star === 3) {
      // Whose hour it is, he will not say. It is running the wrong way.
      hourglass(ink, [Math.round(cx - 1 - flow), Math.round(floor - 38)], 33, 20, 0.5 + lift * 0.2, wave);
    }
    if (body === 'sand' && star === 2) this.drift(ink, [cx - 1, cy + 11 - lift * 6], wave, false);
    if (body === 'moth') {
      const flap =
        0.42 +
        Math.sin(wave * 1.1) * 0.16 +
        lift * 0.3 +
        (flow > 0 ? Math.sin((p.gait ?? 0) * 1.57) * 0.3 : 0);
      const size = [17, 30, 38][star - 1] as number;
      mothWing(ink, [cx + 1, cy + 5], 1, size * 0.86, flap + 0.1, star, 2 + wave * 0.2);
      mothWing(ink, [cx - 2, cy + 5], -1, size, flap, star, 10 + wave * 0.2);
    }
    if (body === 'dial' && star === 2) cloak(floor - 3, 4, OCHRE, 3);
    if (body === 'dial' && star === 3) {
      // Noon. There is no shadow behind him, because it is behind him.
      const c: Pt = [cx - 0.5, cy - 4];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + wave * 0.06;
        const l = (i % 2 ? 25 : 33) + Math.sin(wave + i) * 1.2 + lift * 2;
        ink.leaf(
          [c[0] + Math.cos(a) * 14, c[1] + Math.sin(a) * 14],
          [c[0] + Math.cos(a) * l, c[1] + Math.sin(a) * l],
          4,
          i % 2 ? FIRE : GOLD,
        );
      }
      ink.blob(c[0], c[1], 19, 19, GOLD);
      ink.blob(c[0], c[1], 16.6, 16.6, ['1', '1', 'a']);
      ink.blob(c[0], c[1], 13, 13, ['W', 'Y', '1']);
    }
    if (body === 'age' && star === 1) cloak(floor - 1, 8, FAR_OCHRE, 1);
    if (body === 'age' && star === 2) {
      // All of it, on his back. It chimes on the stairs.
      const [x, y] = [cx - 12 - flow, cy - 8];
      ink.form(y, y + 28, () => [x - 6, x + 7], WOOD);
      ink.form(y + 13, y + 26, () => [x - 3.4, x + 4], ['C', 'C', 'C']);
      const swing = Math.sin(wave * 1.4) * 2.4;
      ink.limb([x, y + 13], [x + swing, y + 20], 0.4, GOLD);
      ink.blob(x + swing, y + 21, 2.3, 2.3, GOLD);
      panel(
        ink,
        [
          [x - 9, y + 1],
          [x, y - 7],
          [x + 10, y + 1],
        ],
        (_, py) => (py > y - 1 ? 'y' : 'w'),
      );
      dial(ink, [x, y + 6], 5, 11, 11 + wave * 0.4);
      ink.limb([x - 7, y + 28], [x + 8, y + 28], 1.3, WOOD);
      ink.limb([x + 5, y + 4], [cx + 3, cy + 5], 1, LEATHER);
    }
    if (body === 'age' && star === 3) {
      // Round, and round again: it does not come out anywhere.
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        const den = 1 + Math.sin(a) ** 2;
        const q: Pt = [
          cx - 1 + (34 * Math.cos(a)) / den,
          cy + 1 + (52 * Math.sin(a) * Math.cos(a)) / den / 1.5,
        ];
        const u = (i / 120 + wave * 0.03) % 1;
        ink.blob(q[0], q[1], 2.7, 2.7, u < 0.25 ? NIGHT : u < 0.5 ? TEAM : u < 0.75 ? GOLD : OCHRE);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + wave * 0.12;
        const q: Pt = [cx - 1 + Math.cos(a) * 27, cy - 1 + Math.sin(a) * 24];
        ink.blob(q[0], q[1], 1.9, 1.9, i % 2 ? GOLD : LINEN);
      }
      // What holds him up is only sand.
      ink.form(hip[1], floor - 2, (t) => [x0 - 1 - 1.6 * (1 - t) - t * 2, x0 + 1.6 * (1 - t) + t * 2], [
        'P',
        'a',
        'b',
      ]);
      ink.form(floor - 5, floor, (t) => [x0 - 2 - t * 11, x0 + 2 + t * 11], ['P', 'a', 'b']);
    }
    if (body === 'shade') {
      // A moment ago, still catching up.
      cloak(hip[1] + 10, 6, FAR_GLASS, 8);
    }
  }

  /** A ring of sand, going round him: the far half of it, or the near. */
  private drift(ink: Ink, [x, y]: Pt, wave: number, near: boolean): void {
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2;
      if (Math.sin(a) > 0 !== near) continue;
      const r = 1 + (Math.sin(a * 3 - wave * 1.4) + 1) * 0.5;
      ink.blob(x + Math.cos(a) * 23, y + Math.sin(a) * 6, r, r, ['P', 'a', 'b']);
    }
  }

  /** The heavens as far as he has got with them. */
  private rings(ink: Ink, [x, y]: Pt, wave: number, front: boolean): void {
    for (const [rx, ry, tilt, t] of [
      [31, 9, -0.35, FAR_GOLD],
      [28, 28, 0, FAR_GOLD],
    ] as const) {
      for (let i = 0; i < 130; i++) {
        const a = (i / 130) * Math.PI * 2;
        if (front && (ry > 20 || Math.sin(a) < 0.1)) continue;
        const [u, v] = [Math.cos(a) * rx, Math.sin(a) * ry];
        ink.blob(
          x + u * Math.cos(tilt) - v * Math.sin(tilt),
          y + u * Math.sin(tilt) + v * Math.cos(tilt),
          1,
          1,
          t,
        );
      }
      if (front) continue;
      const a = wave * 0.3 + rx;
      const [u, v] = [Math.cos(a) * rx, Math.sin(a) * ry];
      const q: Pt = [
        x + u * Math.cos(tilt) - v * Math.sin(tilt),
        y + u * Math.sin(tilt) + v * Math.cos(tilt),
      ];
      ink.blob(q[0], q[1], 4.2, 3.4, LINEN);
      ink.blob(q[0], q[1], 1.9, 2.1, GLASS);
      ink.blob(q[0], q[1], 0.9, 1.1, DARK);
    }
  }

  // ---------- people ----------

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const thick = { clock: 2.9 + star * 0.3, seer: 2.1, sand: 2.2, moth: 1.8, dial: 2.4, age: 2.1, shade: 2 }[
      body
    ];
    const pick = (near: Tones, away: Tones): Tones => (far ? away : near);
    const cloth: Tones =
      body === 'clock'
        ? star === 3
          ? pick(STEEL, FAR_STEEL)
          : pick(GOLD, FAR_GOLD)
        : body === 'seer'
          ? star === 3
            ? pick(LINEN, FAR_LINEN)
            : pick(OCHRE, FAR_OCHRE)
          : body === 'sand'
            ? star > 1
              ? pick(UMBER, FAR_UMBER)
              : pick(OCHRE, FAR_OCHRE)
            : body === 'moth'
              ? star === 3
                ? pick(NIGHT, FAR_NIGHT)
                : pick(OCHRE, FAR_OCHRE)
              : body === 'dial'
                ? star === 1
                  ? pick(SKIN, FAR_SKIN)
                  : star === 2
                    ? pick(LINEN, FAR_LINEN)
                    : pick(UMBER, FAR_UMBER)
                : body === 'age'
                  ? star === 3
                    ? far
                      ? LINEN
                      : NIGHT
                    : star === 2
                      ? pick(UMBER, FAR_UMBER)
                      : pick(OCHRE, FAR_OCHRE)
                  : pick(GLASS, FAR_GLASS);
    const flesh: Tones =
      body === 'clock'
        ? pick(IRON, FAR_IRON)
        : body === 'shade'
          ? cloth
          : body === 'moth' && star > 1
            ? pick(LINEN, FAR_LINEN)
            : body === 'dial' && star === 3
              ? ['Y', '1', 'G']
              : pick(SKIN, FAR_SKIN);
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    ink.blob(from[0], from[1], thick + 0.8, thick + 0.6, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(elbow, to, thick - 0.4, cloth);
    if (body === 'clock') {
      const cap = pick(GOLD, FAR_GOLD);
      ink.blob(from[0], from[1] - 0.4, thick + 2, thick + 1.2, cap);
      ink.blob(from[0], from[1] - 0.4, thick - 0.4, thick - 0.8, star === 1 ? cap : LINEN);
      if (star > 1)
        ink.limb([from[0], from[1] - 0.4], [from[0] + (far ? 1.4 : -1.4), from[1] - 2], 0.4, DARK);
      ink.limb(mid(0.35), mid(0.8), thick + 0.2, star === 3 ? cap : pick(IRON, FAR_IRON));
    } else if (body === 'moth') {
      ink.limb(mid(0.1), mid(0.9), thick - 0.2, star === 3 ? pick(GOLD, FAR_GOLD) : pick(LINEN, FAR_LINEN));
      for (const f of [0.3, 0.6]) ink.limb(mid(f), mid(f + 0.04), thick, UMBER);
    } else if (body === 'dial' && star === 1) ink.limb(mid(0.5), mid(0.85), thick, TEAM);
    else if (body === 'seer' && star === 1) ink.limb(mid(0.3), mid(0.8), thick, LEATHER);
    else if (body === 'shade') ink.limb(mid(0.4), mid(0.8), thick - 0.2, pick(TEAM, FAR_TEAM));
    else {
      // Wide sleeves.
      const [sx, sy] = [lerp(elbow[0], to[0], 0.45), Math.min(elbow[1], to[1])];
      const drop = body === 'age' && star === 1 ? 8 : 5 + star;
      ink.form(sy - 1, sy + drop, (t) => [sx - 2.4 - t * 1.2, sx + 3 - t * 0.6], cloth);
      ink.limb([sx - 3.4, sy + drop], [sx + 2.4, sy + drop], 0.7, star === 3 ? GOLD : TEAM);
    }
    const r = { clock: 2.4, seer: 1.8, sand: 1.8, moth: 1.6, dial: 1.9, age: 1.7, shade: 1.7 }[body];
    ink.blob(to[0], to[1], r, r, flesh);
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
      x0: number;
    },
  ): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const { hip, chest, wide, waist, trunk, line, sway, flow, wave } = b;
    const cy = Math.round(chest[1]);
    const belt = (r: number, t: Tones): void =>
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], r, t);
    const skirt = (half: number, to: number, t: string, open: number): void =>
      ink.pleats(
        hip[1] - 1,
        Math.min(floor, to),
        (u) => [
          hip[0] - half - u * open - flow * u * 2.4 + sway(u) * 0.7,
          hip[0] + half - 1 + u * open - flow * u * 1.8 + sway(u) * 0.7,
        ],
        t,
        wave,
      );
    const stole = (half: number, to: number, t: Tones): void =>
      ink.form(
        cy + 1,
        to,
        (u) => [
          line(Math.min(1, u * 2.2)) - half - u - flow * u * 2,
          line(Math.min(1, u * 2.2)) + half - 1 + u - flow * u * 2,
        ],
        t,
      );
    const hem = (y: number, half: number, t: Tones): void =>
      ink.limb([hip[0] - half - flow * 2.2, y], [hip[0] + half - 1 - flow * 1.8, y], 0.9, t);
    if (body === 'clock') {
      skirt(waist + 0.6, hip[1] + 5 + star, 'PQRS', 2);
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3.1) * 0.8), star === 3 ? STEEL : GOLD);
      if (star === 1) {
        ink.form(
          cy + 3,
          hip[1] + 7,
          (t) => [line(Math.min(1, t * 1.5)) - 4 - t, line(Math.min(1, t * 1.5)) + 3.4 + t],
          TEAM,
        );
        dial(ink, [line(0.5), cy + 8], 3.4, 9, 0);
      } else if (star === 2) {
        // Open, so that it can be wound.
        const [l, r] = [line(0.5) - 6, line(0.5) + 5.4];
        ink.form(cy + 2, hip[1] + 1, () => [l, r], WOOD);
        ink.form(cy + 4, hip[1] - 0.6, () => [l + 2, r - 2], ['C', 'C', 'C']);
        const swing = Math.sin(wave * 1.3 + 0.6) * 2.4;
        ink.limb([line(0.4), cy + 4], [line(0.4) + swing, hip[1] - 5], 0.5, GOLD);
        ink.blob(line(0.4) + swing, hip[1] - 4.4, 2.4, 2.4, GOLD);
        ink.cloth({
          top: hip[1],
          bottom: hip[1] + 9,
          edges: () => [hip[0] - 4, hip[0] + 3],
          tones: TEAM,
          torn: 2,
          seed: 3,
        });
      } else {
        for (const s of [-1, 1])
          ink.limb([line(0.1) + s * wide * 0.7, cy + 2], [line(0.9), hip[1] - 2], 0.8, GOLD);
        ink.blob(line(0.5), cy + 8, 5, 5, GOLD);
        // A works, still working.
        ink.blob(line(0.5), cy + 8, 3.6, 3.6, DARK);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + wave * 0.3;
          ink.limb([line(0.5), cy + 8], [line(0.5) + Math.cos(a) * 3, cy + 8 + Math.sin(a) * 3], 0.4, FIRE);
        }
        ink.cloth({
          top: hip[1],
          bottom: hip[1] + 13,
          edges: (u) => [hip[0] - 4 - u, hip[0] + 3 + u],
          tones: TEAM,
          torn: 3,
          seed: 6,
        });
      }
      belt(1.4, star === 1 ? LEATHER : GOLD);
      return;
    }
    if (body === 'seer') {
      if (star === 1) {
        skirt(waist + 0.4, hip[1] + 11, 'PQRS', 2.4);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), OCHRE);
        ink.form(cy, cy + 4.6, (t) => [chest[0] - wide - 0.6 + t, chest[0] + wide - 0.6 - t], TEAM);
        belt(0.8, LINEN);
        ink.limb([hip[0] + 2, hip[1]], [hip[0] + 3 - flow, hip[1] + 9 + sway(1)], 0.7, LINEN);
        // Tomorrow, rolled up.
        ink.limb([hip[0] - 5, hip[1] + 3], [hip[0] - 2, hip[1] + 8], 1.7, LINEN);
        ink.limb([hip[0] - 4, hip[1] + 5], [hip[0] - 3, hip[1] + 6.4], 1.8, TEAM);
        return;
      }
      if (star === 2) {
        skirt(waist, floor, 'PQRS', 6);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), OCHRE);
        stole(2.6, floor - 5, TEAM);
        for (let y = cy + 6; y < floor - 7; y += 6) {
          // Eyes all the way down.
          const mid =
            line(Math.min(1, ((y - cy) / (floor - 5 - cy)) * 2.2)) -
            0.5 -
            flow * ((y - cy) / (floor - cy)) * 2;
          ink.limb([mid - 1.4, y], [mid + 1.4, y], 0.7, LINEN);
          ink.set(mid, y, 'F');
        }
        belt(1, UMBER);
        hem(floor - 1, 10, UMBER);
        return;
      }
      ink.form(cy, hip[1] + 2, (t) => trunk(t), LINEN);
      ink.form(cy, cy + 5, (t) => [chest[0] - wide - 0.6 + t, chest[0] + wide - 0.6 - t], OCHRE);
      ink.limb([chest[0] - wide + 1, cy + 2], [hip[0] + waist - 1, hip[1]], 2.2, TEAM);
      ink.blob(line(0.5), cy + 7, 2, 2, GOLD);
      belt(1.1, GOLD);
      return;
    }
    if (body === 'sand') {
      if (star === 1) {
        // They had one size.
        skirt(waist + 0.6, floor - 4, 'PQRS', 3.4);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), OCHRE);
        ink.form(cy, cy + 5, (t) => [chest[0] - wide - 0.8 + t, chest[0] + wide - 0.4 - t], TEAM);
        belt(1, LINEN);
        return;
      }
      if (star === 2) {
        skirt(waist, floor, 'PQRS', 4);
        ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3) * 0.8), OCHRE);
        // A shawl over one shoulder.
        ink.limb([chest[0] - wide + 0.6, cy + 1.6], [hip[0] + waist - 1.6, hip[1] - 1], 3, TEAM);
        ink.leaf(
          [hip[0] + waist - 2, hip[1] - 2],
          [hip[0] + waist + 1 - flow * 3, hip[1] + 11 + sway(1)],
          2.8,
          TEAM,
        );
        for (let i = 0; i <= 10; i++) {
          const u = i / 10;
          ink.blob(
            chest[0] - 5 + u * 10,
            cy + 3 + Math.sin(u * Math.PI) * 8,
            1.2,
            1.2,
            i === 5 ? GOLD : WOOD,
          );
        }
        hem(floor - 1, 10, UMBER);
        belt(1, UMBER);
        return;
      }
      skirt(waist, floor, 'ABCC', 8);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), UMBER);
      for (const s of [-1, 1])
        ink.limb([hip[0] + s * waist, hip[1]], [hip[0] + s * (waist + 7) - flow * 2, floor - 1], 1.2, GOLD);
      stole(3, floor - 4, TEAM);
      ink.form(cy, cy + 7, (t) => [chest[0] - wide - 1.6 + t * 3.4, chest[0] + wide + 0.6 - t * 3.4], GOLD);
      ink.form(cy + 1, cy + 5, (t) => [chest[0] - wide + 0.4 + t * 3, chest[0] + wide - 1.4 - t * 3], OCHRE);
      hourglass(ink, [Math.round(line(0.7)), cy + 11], 3, 2, 0.5);
      hem(floor - 1, 13, GOLD);
      belt(1, GOLD);
      return;
    }
    if (body === 'moth') {
      const dark = star === 3;
      ink.form(cy, hip[1] + 1, (t) => trunk(t), dark ? NIGHT : OCHRE);
      for (let i = 0; i < 4; i++) {
        const u = 0.42 + i * 0.16;
        ink.limb(
          [trunk(u)[0], lerp(cy, hip[1], u)],
          [trunk(u)[1], lerp(cy, hip[1], u) + 1],
          0.6,
          dark ? GOLD : UMBER,
        );
      }
      ink.cloth({
        top: hip[1],
        bottom: hip[1] + (star === 1 ? 8 : 12),
        edges: (u) => [hip[0] - 3.4 - u * 1.4 - flow * u * 3, hip[0] + 2.6 + u - flow * u * 2.4],
        tones: TEAM,
        torn: 4,
        seed: 4,
      });
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.4, TEAM);
      ink.leaf(
        [hip[0] - waist, hip[1]],
        [hip[0] - waist - 8 - flow * 3, hip[1] + 6 + sway(1) * 2],
        1.6,
        TEAM,
      );
      if (dark) ink.blob(hip[0] - 0.5, hip[1], 1.6, 1.6, GOLD);
      return;
    }
    if (body === 'dial') {
      if (star === 1) {
        skirt(waist + 0.4, hip[1] + 8, 'PQRS', 2);
        ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3) * 0.8), OCHRE);
        ink.limb([chest[0] - wide + 1, cy + 1], [hip[0] + waist - 2, hip[1]], 2, TEAM);
        belt(1.3, TEAM);
        ink.leaf([hip[0] + 3, hip[1]], [hip[0] + 5 - flow * 2, hip[1] + 9 + sway(1)], 2, TEAM);
        return;
      }
      skirt(waist, floor, star === 2 ? 'WzdD' : 'ABCC', 5 + star);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 2 ? LINEN : UMBER);
      stole(2.8, floor - 5, TEAM);
      for (const s of star === 2 ? [-1, 1] : [])
        for (let i = 1; i < 6; i++) {
          // One notch for each hour until noon, and then back down.
          const u = i / 6;
          const q: Pt = [hip[0] + s * (waist + u * 4) - flow * u * 2, lerp(hip[1], floor, u)];
          ink.limb([q[0], q[1]], [q[0] - s * (1 + i * 0.5), q[1]], 0.6, UMBER);
        }
      ink.form(
        cy,
        cy + 6,
        (t) => [chest[0] - wide - 1 + t * 3, chest[0] + wide - t * 3],
        star === 2 ? OCHRE : FIRE,
      );
      ink.blob(line(0.4), cy + 6, 2.6, 2.6, GOLD);
      ink.blob(line(0.4), cy + 6, 1.3, 1.3, ['W', 'Y', '1']);
      hem(floor - 1, 8 + star, star === 2 ? OCHRE : FIRE);
      belt(1, GOLD);
      return;
    }
    if (body === 'age') {
      if (star === 1) {
        // He will grow into it. That is rather the trouble.
        skirt(waist + 1, floor, 'PQRS', 6);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), OCHRE);
        ink.limb([chest[0] - wide, cy + 0.8], [chest[0] + wide - 1, cy + 0.8], 2.2, TEAM);
        ink.leaf([chest[0] - 3, cy + 1], [chest[0] - 6 - flow * 2, cy + 15 + sway(1)], 2.4, TEAM);
        belt(0.9, LINEN);
        return;
      }
      if (star === 2) {
        skirt(waist, floor, 'ABCC', 4);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), UMBER);
        ink.limb([chest[0] - wide, cy + 1], [chest[0] + wide - 1, cy + 1], 2.2, OCHRE);
        hem(floor - 1, 9, OCHRE);
        belt(1, TEAM);
        return;
      }
      // One half of the robe is before, the other after.
      const half = (s: -1 | 1, t: Tones, u0: string): void => {
        const edge = (u: number): number => waist + Math.sin(u * 2.4) * 5 * (1 - u * 0.5);
        ink.form(
          hip[1] - 1,
          hip[1] + 19,
          (u) => {
            const mid = hip[0] - 0.5 - flow * u * 3 + sway(u) * 1.6;
            const e = edge(u) * (1 - u * 0.72);
            return s < 0 ? [mid - e, mid] : [mid + 1, mid + e];
          },
          t,
        );
        ink.form(cy, hip[1], (u) => (s < 0 ? [trunk(u)[0], line(u) - 0.5] : [line(u) + 0.5, trunk(u)[1]]), t);
        for (let i = 0; i < 9; i++) {
          const q: Pt = [
            Math.round(hip[0] + s * (1.6 + scatter(i * 5) * 4)),
            Math.round(lerp(cy + 6, hip[1] + 12, scatter(i * 9 + 2))),
          ];
          if (ink.get(q[0], q[1])) ink.set(q[0], q[1], u0);
        }
      };
      half(-1, NIGHT, 'W');
      half(1, LINEN, 'G');
      ink.limb([chest[0] - wide * 0.9, cy + 1], [chest[0] + wide * 0.8, cy + 1], 2, GOLD);
      ink.limb([line(0.2), cy + 2], [hip[0], hip[1] + 8], 0.6, GOLD);
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.6, TEAM);
      for (const s of [-1, 1])
        ink.leaf([hip[0] + s * 3, hip[1]], [hip[0] + s * 8 - flow * 4, hip[1] + 15 + sway(1) * 2], 2.6, TEAM);
      return;
    }
    // Yesterday. You can see the wall through him.
    ink.form(cy, hip[1] + 1, (t) => trunk(t), GLASS);
    ink.limb([chest[0] - wide, cy + 0.8], [chest[0] + wide - 1, cy + 0.8], 2, TEAM);
    ink.leaf([chest[0] - 3, cy + 1], [chest[0] - 8 - flow * 3, cy + 15 + sway(1)], 2.4, TEAM);
    ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 0.9, LINEN);
  }

  /** Where he thins out. */
  private wisp(ink: Ink, hip: Pt, waist: number, x: number, wave: number): void {
    const { floor } = this.stage;
    ink.pleats(
      hip[1] - 1,
      floor,
      (t) => {
        const mid = lerp(hip[0], x - 7, t ** 1.6) + Math.sin(t * 6 + wave) * 1.4 * t;
        const h = (waist + 1.6) * (1 - t * 0.84);
        return [mid - h, mid + h - 1];
      },
      '0%&&',
      wave,
    );
    for (let y = Math.round(lerp(hip[1], floor, 0.4)); y < floor - 1; y++)
      for (let i = -9; i < 9; i++) if ((x + i + y) % 3 === 0 && (y * 3 + i) % 4 === 0) ink.set(x + i, y, '');
  }

  /** Cross-legged, on nothing, over a great deal of paper. */
  private lotus(ink: Ink, hip: Pt, wave: number): void {
    const { floor } = this.stage;
    const x = this.stage.anchor.x - 1;
    ink.form(floor - 4, floor, (t) => [x - 9 - t * 4, x + 8 + t * 4], LINEN);
    for (const [o, y] of [
      [-10, 2],
      [-2, 3.6],
      [7, 2.4],
      [-6, 6],
      [3, 6.6],
    ] as const) {
      ink.limb([x + o - 3.4, floor - y], [x + o + 3.4, floor - y], 1.8, LINEN);
      ink.blob(x + o + 3.6, floor - y, 1.5, 1.8, OCHRE);
      ink.limb([x + o - 0.6, floor - y - 1], [x + o - 0.6, floor - y + 1], 0.5, TEAM);
    }
    for (const s of [1, -1]) {
      const t = s > 0 ? FAR_OCHRE : OCHRE;
      ink.limb([hip[0] + s * 2, hip[1] + 1], [hip[0] + s * 10.6, hip[1] + 5], 3, t);
      ink.limb([hip[0] + s * 10.6, hip[1] + 5], [hip[0] - s * 3, hip[1] + 7], 2.5, t);
      ink.limb([hip[0] - s * 3, hip[1] + 7], [hip[0] - s * 6, hip[1] + 7], 1.5, s > 0 ? FAR_SKIN : SKIN);
    }
    ink.cloth({
      top: hip[1] + 6,
      bottom: Math.min(floor - 9, hip[1] + 15),
      edges: (u) => [hip[0] - 4 - u + Math.sin(wave) * u, hip[0] + 3 + u + Math.sin(wave) * u],
      tones: TEAM,
      torn: 3,
      seed: 7,
    });
  }

  /** The plate of it, held up to be read. */
  private sundial(ink: Ink, [x, y]: Pt): void {
    ink.blob(x - 1, y, 9.6, 10.4, STONE);
    ink.blob(x - 1, y, 7.4, 8.2, ['4', '4', '9']);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ink.limb(
        [x - 1 + Math.cos(a) * 6.6, y + 1 - Math.sin(a) * 7],
        [x - 1 + Math.cos(a) * 5.4, y + 1 - Math.sin(a) * 5.8],
        0.4,
        ['p', 'p', 'p'],
      );
    }
    // Its shadow, and then the thing that throws it.
    ink.limb([x - 1, y - 3], [x + 3.6, y + 4], 0.9, ['g', 'g', 'p']);
    panel(
      ink,
      [
        [x - 3, y - 5],
        [x + 5, y - 7],
        [x - 1, y + 2],
      ],
      (px) => (px < x ? 'Y' : 'G'),
    );
  }

  /** The line's bows: ash; a bent word; and a slice of the sky. */
  private bow(ink: Ink, [x, y]: Pt, angle: number, draw: Pt | null, wave: number): void {
    const { star } = this.k;
    const a = (angle * Math.PI) / 180;
    const half = 15 + star * 2.4;
    const at_ = (u: number, out = 0): Pt => {
      const back =
        -(u * u) * (draw ? 9 : 6.4) + (star === 2 ? Math.sin(Math.abs(u) * Math.PI * 1.5) * 2.4 : 0) + out;
      const along = u * half * (draw ? 0.94 : 1);
      return [x + back * Math.cos(a) - along * Math.sin(a), y + back * Math.sin(a) + along * Math.cos(a)];
    };
    const nock: Pt = draw ?? [lerp(at_(-1)[0], at_(1)[0], 0.5), lerp(at_(-1)[1], at_(1)[1], 0.5)];
    for (const u of [-1, 1]) ink.limb(at_(u), nock, 0.4, ['W', 'W', 'W']);
    const wood: Tones = star === 1 ? WOOD : star === 2 ? UMBER : GLASS;
    for (let i = -10; i < 10; i++) ink.limb(at_(i / 10), at_((i + 1) / 10), star === 3 ? 1.6 : 1.2, wood);
    if (star === 1) ink.limb(at_(-0.16), at_(0.16), 1.6, TEAM);
    if (star === 2) for (const u of [-1, 1]) ink.leaf(at_(u), at_(u * 1.24, 3), 2.2, GOLD);
    if (star === 3) {
      for (let i = -4; i <= 4; i++) ink.limb(at_(i / 5, 1.4), at_(i / 5, 3.6 + (i % 2 ? 0 : 1.4)), 0.4, GOLD);
      for (const u of [-1, 1]) {
        ink.blob(at_(u)[0], at_(u)[1], 2.8, 2.8, u < 0 ? ['W', 'Y', '1'] : NIGHT);
        if (u > 0) ink.set(at_(u)[0] + Math.sin(wave), at_(u)[1], 'W');
      }
    }
    if (!draw) return;
    ink.limb(draw, [x + 8, y], 0.5, ['w', 'x', 'x']);
    ink.leaf([x + 7, y], [x + 13, y], 1.7, ['W', 's', 't']);
    for (const s of [-1, 1])
      ink.leaf([draw[0] + 1, draw[1]], [draw[0] - 3, draw[1] + s * 2.4], 1, ['P', 'a', 'b']);
  }

  // ---------- down ----------

  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x = this.stage.anchor.x - 22;
    const y = f - 4;
    if (body === 'shade') {
      // Over. Again.
      ink.form(f - 4, f, (t) => [x + 8 - t * 8, x + 26 + t * 8], GLASS);
      ink.blob(x + 18, f - 4, 7, 3.6, GLASS);
      ink.limb([x + 10, f - 3], [x + 26, f - 2], 1.8, TEAM);
      ink.limb([x + 14, f - 6], [x + 17, f - 6.6], 0.6, LINEN);
      return this.add(ink, 'fallen');
    }
    if (body === 'moth')
      for (const [o, l] of [
        [4, 20],
        [12, 26],
      ] as const)
        panel(
          ink,
          [
            [x + o + 6, f - 3],
            [x + o - 6, f - 5 - star * 3],
            [x + o + l * 0.6, f - 7 - star * 4],
            [x + o + l * 0.8, f - 2],
          ],
          (px, py) => ((px + py) % 6 === 0 ? 'B' : star === 3 ? 'a' : star === 2 ? 'P' : 'z'),
        );
    if (body === 'dial' && star === 3) ink.blob(x + 25, f - 6, 11, 7, ['Y', '1', 'G']);
    if (body === 'age' && star === 2) {
      ink.form(f - 13, f, () => [x - 4, x + 9], WOOD);
      dial(ink, [x + 2, f - 7], 4.8, 12, 12);
    }
    // The sand ran out, and most of it ran out here.
    ink.form(f - 3, f, (t) => [x + 6 - t * 9, x + 24 + t * 12], ['P', 'a', 'b']);
    const coat: Tones =
      body === 'clock'
        ? star === 3
          ? STEEL
          : GOLD
        : body === 'seer'
          ? star === 3
            ? LINEN
            : OCHRE
          : body === 'dial'
            ? star === 1
              ? OCHRE
              : star === 2
                ? LINEN
                : GOLD
            : body === 'age'
              ? star === 1
                ? OCHRE
                : star === 2
                  ? UMBER
                  : NIGHT
              : body === 'moth' && star === 3
                ? NIGHT
                : OCHRE;
    const robed = body === 'age' || (star > 1 && (body === 'sand' || body === 'dial' || body === 'seer'));
    if (robed) ink.form(f - 7, f, (t) => [x + (body === 'age' && star === 1 ? 5 : -2) - t * 2, x + 17], coat);
    else {
      const legs: Tones = body === 'clock' ? coat : body === 'moth' && star === 3 ? NIGHT : UMBER;
      ink.limb([x + 13, y + 1], [x + 5, f - 2], body === 'clock' ? 3 : 2.2, legs);
      ink.limb([x + 5, f - 2], [x, f - 2], 1.9, legs);
      ink.limb([x, f - 2], [x - 1, f - 6], 1.6, body === 'clock' ? IRON : LEATHER);
    }
    ink.limb([x + 13, y], [x + 24, y - 0.4], body === 'clock' ? 4.6 : 3.8, coat);
    ink.limb([x + 12, y - 2.4], [x + 13, f - 1], 2.2, TEAM);
    ink.limb([x + 14, y - 3], [x + 20, y - 3], 1.4, TEAM);
    const head = new Ink(120, 120, 118);
    gearBehind(head, k.gear, 50, 60, 0);
    head.stamp(HOUR_FACES[k.face], 50, 60);
    gearOver(head, k.gear, 50, 60, 0);
    head.each((px, py, ch) => {
      if (py > 71 || py < 47 || px < 48) return;
      ink.set(x + 27 + (70 - py), Math.min(f, f + 1 - Math.max(0, px - 51)), ch);
    });
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'hand') return [];
    const ink = this.canvas();
    const { w: wide, floor } = this.stage;
    if (weapon === 'bow') {
      this.bow(ink, [wide - 20, floor - 3], 90, null, 0);
      return this.add(ink, 'dropped');
    }
    const w = weaponAt(weapon, 270, null);
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: HourFolk, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  const shield = k.body === 'clock' && k.star < 3;
  return {
    holds: holdsOf(k),
    style:
      k.body === 'seer'
        ? 'shoot'
        : k.body === 'clock' || k.body === 'moth' || k.body === 'shade'
          ? 'melee'
          : 'spell',
    hover: hovers(k),
    armBusy: shield || k.body === 'moth' || (k.star === 1 && (k.body === 'sand' || k.body === 'dial')),
    shield,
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
export function hourfolk(k: HourFolk): SpriteDef {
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
      offhand: k.body === 'clock' && k.star < 3 ? 'clockface' : null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'hourglass', legs: 'umber', garb: 'hourglass', trim: 'gold', headwear: 'hourglass' },
    },
    keys: hourKeys(k),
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
