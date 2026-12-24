/**
 * The Moonbound's body builder (spec 0152), drawn from joints (`joints.ts`) like the other faction kits. This is
 * what they are by day; `werewolf.ts` is the rest of it. One body to a line:
 *
 *   hunter   thin in a long coat, a bow, a hood he does not take off
 *   farm     square in his dungarees, a hayfork
 *   runner   barefoot and bent forward, never quite standing still
 *   seer     a gown to the ground, a staff with a moon on it
 *   brute    twice as wide as the door, and the irons he broke
 *   alpha    a greatcloak, wild hair, two hands on the sword
 *
 * One idea grows with the stars: the moon fills and the wolf comes through. A first star is a person under a
 * crescent; a second has the ears and one arm that is no longer his; a third stands under a full moon, furred to
 * the shoulder. The side's colour is a scarf, dungarees, a sash, a lining.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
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
import type { MoonWeapon } from './moonArms';
import { MOON_FACES, MOON_GEAR, type MoonFace, type MoonGear } from './moonHeads';
import { bowPart } from './weapons';

export interface MoonUnit {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'hunter' | 'farm' | 'runner' | 'seer' | 'brute' | 'alpha';
  readonly weapon: MoonWeapon | 'bow';
  readonly offhand?: MoonWeapon;
  readonly face: MoonFace;
  readonly gear: MoonGear;
  readonly skin: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair: string;
  /** The fur that is coming through. */
  readonly coat: string;
}

export const MOON_DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'TUVX',
  'st56',
  'WzdD',
  'nef',
  'abc',
  'IJK',
  'wxy',
  'LMN',
  '0%&@',
  'ABCE',
  'YGH',
  'rqu',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const FUR: Tones = ['0', '%', '&'];
const FAR_FUR: Tones = ['%', '&', '@'];
const SLATE: Tones = ['P', 'Q', 'R'];
const FAR_SLATE: Tones = ['Q', 'R', 'S'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LINEN: Tones = ['W', 'z', 'd'];
const FAR_LINEN: Tones = ['z', 'd', 'D'];
const LEATHER: Tones = ['L', 'M', 'N'];
const IRON: Tones = ['I', 'J', 'K'];
const SILVER: Tones = ['s', 't', '5'];
const MOONLIGHT: Tones = ['W', 'a', 'b'];
const HAIR: Tones = ['h', 'i', 'j'];
const BLOOD: Tones = ['r', 'q', 'u'];

export function moonKeys(
  unit: string,
  skin = 'skinLight',
  hair = 'hairDark',
  coat = 'hairDark',
): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(skin, 'klm'),
    ...group(hair, 'hij'),
    ...group(coat, '0%&@'),
    ...group('moonbound', 'PQRS'),
    ...group('team', 'TUVX'),
    ...group('steel', 'st56'),
    ...group('linen', 'WzdD'),
    ...group('night', 'nef'),
    ...group('frost', 'abc'),
    ...group('darkSteel', 'IJK'),
    ...group('wood', 'wxy'),
    ...group('leather', 'LMN'),
    ...group('stone', 'ABCE'),
    ...group('gold', 'YGH'),
    ...group('crimson', 'rqu'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

// ---------- how each body holds what it holds ----------

const SHOOT: Record<Beat, Hold> = {
  rest: { main: [14, 9], off: [-5, 14], angle: 24 },
  up: { main: [15, 4], off: [8, 4], angle: 12, drawn: true },
  fwd: { main: [17, 2], off: [-1, 1], angle: 0, drawn: true },
  strike: { main: [17, 2], off: [-5, 0], angle: 0 },
};
const PITCH: Record<Beat, Hold> = {
  rest: { main: [13, 9], off: [-9, 13], angle: 8 },
  up: { main: [6, 6], off: [-8, 10], angle: 62 },
  fwd: { main: [14, 4], off: [-1, 9], angle: 80 },
  strike: { main: [19, 7], off: [5, 9], angle: 94 },
};
const STALK: Record<Beat, Hold> = {
  rest: { main: [13, 11], off: [-11, 11], angle: 70, offAngle: 236 },
  up: { main: [6, -8], off: [-10, 4], angle: -30, offAngle: 260 },
  fwd: { main: [16, -1], off: [-9, 7], angle: 60, offAngle: 250 },
  strike: { main: [18, 7], off: [6, 9], angle: 104, offAngle: 84 },
};
const PRAY: Record<Beat, Hold> = {
  rest: { main: [13, 8], off: [-9, 7], angle: 4 },
  up: { main: [11, -4], off: [-13, -5], angle: 6 },
  fwd: { main: [14, 1], off: [-11, 3], angle: 24 },
  strike: { main: [17, 5], off: [-11, 7], angle: 56 },
};
const SWING: Record<Beat, Hold> = {
  rest: { main: [18, 16], off: [-16, 16], angle: 172 },
  up: { main: [12, -10], off: [-17, 6], angle: -24 },
  fwd: { main: [21, 0], off: [-16, 8], angle: 58 },
  strike: { main: [22, 13], off: [-12, 14], angle: 106 },
};
const HEFT: Record<Beat, Hold> = {
  rest: { main: [21, 18], off: [-20, 17], angle: 38 },
  up: { main: [14, -10], off: [-20, 8], angle: -18 },
  fwd: { main: [23, 0], off: [-18, 10], angle: 56 },
  strike: { main: [24, 14], off: [-14, 16], angle: 104 },
};
const REND: Record<Beat, Hold> = {
  rest: { main: [15, 12], off: [-12, 13], angle: 34 },
  up: { main: [7, -8], off: [-1, -4], angle: -36 },
  fwd: { main: [16, -1], off: [6, 3], angle: 52 },
  strike: { main: [18, 9], off: [9, 11], angle: 100 },
};

// ---------- where it all stands ----------

interface Stage {
  readonly w: number;
  readonly h: number;
  readonly floor: number;
  readonly anchor: { readonly x: number; readonly y: number };
  readonly fx: Pt;
}
const IN = 10;
const MORE = 24;
const STAND: Stage = {
  w: W + 14,
  h: H,
  floor: FLOOR,
  anchor: { x: ANCHOR.x + IN, y: ANCHOR.y },
  fx: [IN + 2, 0],
};
const TALL: Stage = {
  w: W + 20,
  h: H + MORE,
  floor: FLOOR + MORE,
  anchor: { x: ANCHOR.x + IN + 4, y: ANCHOR.y + MORE },
  fx: [IN + 10, 10],
};
const stageOf = (k: MoonUnit): Stage =>
  k.star === 3 || k.body === 'seer' || k.body === 'alpha' ? TALL : STAND;
const colossal = (k: MoonUnit): boolean => k.body === 'brute' && k.star === 3;
const holdsOf = (k: MoonUnit): Record<Beat, Hold> =>
  colossal(k)
    ? HEFT
    : { hunter: SHOOT, farm: PITCH, runner: STALK, seer: PRAY, brute: SWING, alpha: REND }[k.body];

const bows = new Map<string, ReturnType<typeof bowPart>>();
const bowAt = (length: number, angle: number, draw: Pt | null): ReturnType<typeof bowPart> => {
  const id = `moonbow${length}@${angle}:${draw?.join(',') ?? ''}`;
  let b = bows.get(id);
  if (!b) bows.set(id, (b = bowPart(length, angle, id, draw)));
  return b;
};

/** The moon behind them, grown full: seas on it, and a ring of light. */
export function fullMoon(ink: Ink, [x, y]: Pt, r: number, wave: number): void {
  for (let dy = -Math.ceil(r); dy <= r; dy++)
    for (let dx = -Math.ceil(r); dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      const sea =
        Math.hypot(dx + r * 0.3, dy - r * 0.15) < r * 0.26 ||
        Math.hypot(dx - r * 0.36, dy + r * 0.4) < r * 0.2 ||
        Math.hypot(dx - r * 0.2, dy - r * 0.5) < r * 0.17;
      ink.set(x + dx, y + dy, d > r - 1.3 ? 'a' : sea ? 't' : dx + dy < r * 0.5 ? 's' : 'z');
    }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const far = r + 3.4 + Math.sin(wave + i * 2.1) * 0.8;
    ink.limb(
      [x + Math.cos(a) * far, y + Math.sin(a) * far],
      [x + Math.cos(a) * (far + 1.6), y + Math.sin(a) * (far + 1.6)],
      0.7,
      ['a', 'a', 'b'],
    );
  }
}

/** Claws off a hand, toward `ang` degrees (0 up, 90 forward). */
export function claws(ink: Ink, [x, y]: Pt, r: number, ang: number, wet: boolean): void {
  for (const spread of [-38, -8, 24]) {
    const a = ((ang + spread) * Math.PI) / 180;
    const root: Pt = [x + Math.sin(a) * r, y - Math.cos(a) * r];
    const tip: Pt = [
      root[0] + Math.sin(a + 0.3) * (r * 0.5 + 2),
      root[1] - Math.cos(a + 0.3) * (r * 0.5 + 2),
    ];
    ink.limb(root, tip, 0.7, ['W', 'W', 'z']);
    if (wet) ink.set(tip[0], tip[1], 'r');
  }
}

const BACKED: ReadonlySet<MoonGear> = new Set(['moonveil', 'moonhalo', 'stonemane', 'greymane', 'wolfcrown']);

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: MoonUnit) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ['tt........W.', '.wwwwwwwwasW', 'tt........W.'] },
      SIGNATURE_PARTS['sig_moon_crescent'] as SpritePart,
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
      ...fx.map((f) => ({ ...f, x: Math.min(f.x + ox, this.stage.w - 15), y: Math.max(f.y + oy, 2) })),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const lean = p.lean ?? 0;
    const sink = p.sink ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const huge = colossal(k);
    const under = this.canvas();
    const over = this.canvas();
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);
    const more = star - 1;
    const stand = {
      hunter: 18 + more * 0.6,
      farm: 15.4 + more,
      runner: 14.4 + more * 0.6,
      seer: 17 + more,
      brute: huge ? 19 : 13.6 + more,
      alpha: 17 + more * 1.4,
    }[body];
    const back = {
      hunter: 13.6,
      farm: 13.6 + more * 0.8,
      runner: 11.6 + more * 0.4,
      seer: 13 + more * 0.6,
      brute: huge ? 23 : 17 + more,
      alpha: 15 + more * 1.2,
    }[body];
    const wide = {
      hunter: 6.2 + more * 0.5,
      farm: 7.8 + more * 0.9,
      runner: 6.2 + more * 0.6,
      seer: 5.4 + more * 0.3,
      brute: huge ? 17 : 12.4 + more,
      alpha: 9.4 + more * 0.9,
    }[body];
    const waist = {
      hunter: 4.6,
      farm: 6.6,
      runner: 4,
      seer: 4,
      brute: huge ? 10 : 8,
      alpha: 6 + more * 0.4,
    }[body];
    const stoop = { hunter: 2, farm: 1 + more, runner: 5, seer: 0, brute: 2 + more, alpha: 1.4 }[body];
    const hip: Pt = [x0, floor - stand + sink];
    const chest: Pt = [hip[0] + lean + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1.4, chest[1] + 3.4];
    const farSh: Pt = [chest[0] + wide - 1.6, chest[1] + 3.4];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-9, 12]);
    const trunk = (t: number, out = 0): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [m - h, m + h - 1];
    };

    this.behind(under, p, hip, chest, wide);

    // ---- legs ----
    if (body !== 'seer') {
      const spread = { hunter: 3.4, farm: 4.4, runner: 5.4, brute: huge ? 9 : 7, alpha: 4.8 }[body];
      const thick = { hunter: 2.4, farm: 3.1, runner: 2.5, brute: huge ? 6 : 4.4, alpha: 3.2 }[body];
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const from: Pt = [hip[0] + side * spread * 0.6, hip[1] + 1.4];
        const foot: Pt = [x0 + side * spread + (d?.[0] ?? 0), floor - 1.7 + (d?.[1] ?? 0)];
        const bone = (stand - 2) / 2 + (body === 'runner' ? 2 : 0.8);
        this.leg(under, from, joint(from, foot, bone, bone, -1), foot, thick, far);
      }
    }

    // ---- the trunk ----
    this.trunk(under, { hip, chest, wide, waist, back, trunk, sway, flow, wave });

    // ---- everything over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void =>
      over.raise(deep, draw, beneath, MOON_DEEPER);
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(
        huge ? 15 : body === 'brute' ? 12.4 : 10.6,
        Math.max(6.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1),
      );
      return joint(from, to, r, r, 1);
    };
    const hold = (ink: Ink, what: MoonWeapon, h: Pt, angle: number): void => {
      const w = weaponAt(what, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    raise(1, (ink) => {
      if (k.weapon === 'bow') {
        const pulled: Pt | null = p.drawn
          ? [Math.round(offHand[0] - hand[0]), Math.round(offHand[1] - hand[1])]
          : null;
        const w = bowAt(32 + star * 3, p.angle, pulled);
        ink.stamp(w.part.rows, Math.round(hand[0]) - w.grip[0], Math.round(hand[1]) - w.grip[1]);
      } else hold(ink, k.weapon, hand, p.angle);
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
    });

    // ---- the head ----
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 5 + hx + { hunter: 1, farm: 1, runner: 3, seer: 0, brute: 2, alpha: 1 }[body];
    const headY =
      cy - { hunter: 11, farm: 11, runner: 9, seer: 12, brute: huge ? 9 : 8, alpha: 11 }[body] + hy;
    raise(2, (ink) => {
      ink.limb(
        [cx, cy + 2],
        [headX + 6, headY + 8],
        body === 'brute' ? 5 : 2.6,
        star === 3 ? FAR_FUR : FAR_SKIN,
      );
      // Hair behind the brow, or the crown and the mane would show daylight between them.
      if (BACKED.has(k.gear)) ink.blob(headX + 5.5, headY, 6, 5, HAIR);
      ink.stamp(MOON_FACES[k.face], headX, headY);
      const g = MOON_GEAR[k.gear];
      ink.stamp(g.rows, headX + g.at[0], headY + g.at[1]);
      if (body === 'hunter' || body === 'runner') this.scarf(ink, [cx, cy], wide, flow, wave);
    });

    // ---- the near arm ----
    raise(1, (ink) => {
      if (k.offhand) hold(ink, k.offhand, offHand, p.offAngle ?? 200);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
    });
    const moon: Pt = [cx - wide - (huge ? 1 : 2), cy - (huge ? 8 : 9)];
    const sky = this.canvas();
    if (star === 3) fullMoon(sky, moon, huge ? 13 : 11, wave);
    return [
      ...this.add(sky, `${id}m`),
      at('sig_moon_crescent', Math.max(2, Math.round(moon[0]) - 9), Math.max(2, Math.round(moon[1]) - 9)),
      ...this.add(under, `${id}u`),
      ...this.add(over, `${id}o`),
    ];
  }

  private scarf(ink: Ink, [cx, cy]: Pt, wide: number, flow: number, wave: number): void {
    ink.limb([cx - wide * 0.7, cy + 1], [cx + wide * 0.8, cy + 1.4], 2, TEAM);
    const from: Pt = [cx - wide * 0.7, cy + 1.4];
    for (const [i, long] of [11, 8].entries()) {
      const tip: Pt = [
        from[0] - 4 - i * 2 - flow * 3.4,
        from[1] + long - flow * 2 + Math.sin(wave + i) * 1.4,
      ];
      const mid: Pt = [lerp(from[0], tip[0], 0.6) - 1, lerp(from[1], tip[1], 0.45)];
      ink.limb(from, mid, 1.7, i ? FAR_TEAM : TEAM);
      ink.limb(mid, tip, 1.5, i ? FAR_TEAM : TEAM);
    }
  }

  private leg(ink: Ink, from: Pt, knee: Pt, foot: Pt, thick: number, far: boolean): void {
    const { body, star } = this.k;
    const furred = star === 3 || body === 'runner';
    const cloth: Tones =
      body === 'farm'
        ? far
          ? FAR_TEAM
          : TEAM
        : body === 'hunter'
          ? LEATHER
          : body === 'alpha'
            ? ['n', 'e', 'f']
            : far
              ? FAR_SLATE
              : SLATE;
    const bare: Tones = star === 3 ? (far ? FAR_FUR : FUR) : far ? FAR_SKIN : SKIN;
    ink.limb(from, knee, thick, cloth);
    if (furred || (body !== 'hunter' && star > 1) || body === 'brute') {
      // Trousers that end where they tore.
      const hem: Pt = [lerp(knee[0], foot[0], 0.35), lerp(knee[1], foot[1], 0.35)];
      ink.limb(knee, foot, thick - 0.7, bare);
      ink.limb(knee, hem, thick, cloth);
      for (const o of [-1.6, 0.4, 2])
        ink.limb([hem[0] + o, hem[1]], [hem[0] + o - 0.3, hem[1] + 1.6 + (Math.abs(o) % 1)], 0.6, cloth);
      // Bare feet; by the third star, paws.
      ink.limb(
        [foot[0] - 0.6, foot[1]],
        [foot[0] + 3.4, foot[1] + 0.2],
        star === 3 ? thick * 0.5 + 0.8 : 1.6,
        bare,
      );
      if (star > 1)
        for (const c of [3, 4.6]) ink.set(foot[0] + c + (body === 'brute' ? 1 : 0), foot[1] + 1.4, 'W');
      if (body === 'brute' && !far) {
        // The iron stayed on.
        const cuff: Pt = [lerp(knee[0], foot[0], 0.7), lerp(knee[1], foot[1], 0.7)];
        ink.limb([cuff[0] - thick, cuff[1]], [cuff[0] + thick, cuff[1]], 1.3, IRON);
      }
      return;
    }
    ink.limb(knee, foot, thick - 0.4, LEATHER);
    ink.limb(
      [knee[0] - 1.6, knee[1] + 1.6],
      [knee[0] + 1.8, knee[1] + 1.6],
      0.9,
      body === 'hunter' ? SLATE : LINEN,
    );
    ink.limb([foot[0] - 0.6, foot[1]], [foot[0] + 3.6, foot[1] + 0.2], 1.8, LEATHER);
  }

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const huge = colossal(this.k);
    const thick = {
      hunter: 2.2,
      farm: 2.9,
      runner: 2.2,
      seer: 2.1,
      brute: huge ? 6 : 4.8,
      alpha: 3.2,
    }[body];
    // The second star's near arm has gone over; by the third it is both.
    const wolf = star === 3 || (star === 2 && !far);
    const own: Tones = far ? FAR_SKIN : SKIN;
    const fur: Tones = far ? FAR_FUR : FUR;
    const flesh = wolf ? fur : own;
    const sleeve: Tones =
      body === 'farm'
        ? far
          ? FAR_LINEN
          : LINEN
        : body === 'seer'
          ? far
            ? FAR_SLATE
            : SLATE
          : far
            ? FAR_SLATE
            : SLATE;
    const grown = wolf ? 0.6 : 0;
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    const bare = body === 'brute' || body === 'runner';
    ink.blob(from[0], from[1], thick + 1, thick + 0.8, bare ? flesh : sleeve);
    ink.limb(from, elbow, thick + (bare ? grown : 0), bare ? flesh : sleeve);
    ink.limb(elbow, to, thick - 0.5 + grown, wolf || bare || body === 'farm' ? flesh : sleeve);
    if (wolf) {
      // Fur off the elbow, and the sleeve in ribbons above it.
      for (const [f, l] of [
        [0, 4],
        [0.3, 3.4],
        [0.6, 2.6],
      ] as const)
        ink.limb(mid(f), [mid(f)[0] - l * 0.8, mid(f)[1] + l * 0.7], 1.1, fur);
      if (!bare)
        for (const o of [-1.8, 0, 1.8])
          ink.limb([elbow[0] + o, elbow[1] - 1], [elbow[0] + o * 1.3, elbow[1] + 1.8], 0.7, sleeve);
    } else if (body === 'farm') ink.limb(elbow, mid(0.2), thick + 0.3, sleeve);
    else if (body === 'seer') {
      // A sleeve wide enough to hide the hand it is losing.
      ink.form(
        elbow[1],
        elbow[1] + 9,
        (t) => [lerp(elbow[0], to[0], 0.4) - 2.4 - t * 1.6, lerp(elbow[0], to[0], 0.4) + 2 + t * 1.2],
        sleeve,
      );
    } else if (!bare) ink.limb(mid(0.5), mid(0.85), thick, LEATHER);
    if (body === 'brute') {
      const cuff = mid(0.72);
      const [dx, dy] = [to[0] - elbow[0], to[1] - elbow[1]];
      const len = Math.hypot(dx, dy) || 1;
      ink.limb(mid(0.6), cuff, thick + 0.6, IRON);
      if (!far)
        // Two links of what used to hold him.
        for (let i = 0; i < (star === 1 ? 3 : 2); i++)
          ink.limb(
            [cuff[0] - (dy / len) * 2 - 2, cuff[1] + 3 + i * 3],
            [cuff[0] - (dy / len) * 2 - 2.6, cuff[1] + 5 + i * 3],
            i % 2 ? 0.7 : 1.3,
            IRON,
          );
    }
    if (body === 'alpha' && !wolf) ink.limb(mid(0.35), mid(0.8), thick, SILVER);
    const r =
      { hunter: 1.7, farm: 2.2, runner: 1.8, seer: 1.6, brute: huge ? 5 : 3.9, alpha: 2.4 }[body] + grown;
    ink.blob(to[0], to[1], r, r, flesh);
    const empty = !far && !this.k.offhand;
    if (wolf && empty) claws(ink, to, r, to[1] > from[1] + 6 ? 166 : 60, star === 3 && body !== 'seer');
    else for (const o of [-0.7, 0.7]) ink.set(to[0] + r * 0.6, to[1] + o * r * 0.6, wolf ? '@' : 'm');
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
      sway: (t: number) => number;
      flow: number;
      wave: number;
    },
  ): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const { hip, chest, wide, waist, back, trunk, sway, flow, wave } = b;
    const cy = Math.round(chest[1]);
    const m = chest[0] + 0.6;
    const line = (t: number): number => lerp(m, hip[0] + 0.6, t);
    const flesh: Tones = star === 3 ? FUR : SKIN;
    const chestHair = (from: number, to: number, r: number): void => {
      for (let i = 0; i < 10; i++) {
        const t = lerp(from, to, i / 9);
        const o = (i % 3) - 1;
        ink.limb(
          [line(t) + o * r, cy + back * t],
          [line(t) + o * r * 0.7, cy + back * t + 2],
          0.7,
          star === 1 ? HAIR : FUR,
        );
      }
    };
    if (body === 'hunter') {
      // The coat: to the knee, open at the front, worse at each star.
      for (const side of [1, -1])
        ink.cloth({
          top: hip[1] - 2,
          bottom: Math.min(floor - 3, hip[1] + 12),
          edges: (t) => {
            const o = hip[0] + side * (2.8 + t * 2) - flow * t * 3 + sway(t);
            return [o - 3 - t, o + 2.6 + t];
          },
          tones: side > 0 ? FAR_SLATE : SLATE,
          torn: star * 2.4,
          seed: side + star * 3,
        });
      ink.form(cy, hip[1] + 1, (t) => trunk(t), SLATE);
      ink.form(cy + 2, hip[1], (t) => [line(t) - 1.8, line(t) + 1.4], LEATHER);
      for (const f of [0.35, 0.6, 0.85]) ink.set(line(f) + 2.6, cy + back * f, 's');
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.2, LEATHER);
      ink.cloth({
        top: hip[1] + 1,
        bottom: hip[1] + 11,
        edges: (t) => [hip[0] - 1.6 - flow * t * 3 + sway(t), hip[0] + 2.6 - flow * t * 3 + sway(t)],
        tones: TEAM,
        torn: star,
        seed: star,
      });
      // Silver, to be on the safe side.
      ink.blob(line(0.5), cy + back * 0.5, 1.7, 1.7, SILVER);
      ink.set(line(0.5) + 0.6, cy + back * 0.5 - 0.6, 'R');
      return;
    }
    if (body === 'farm') {
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 1 ? LINEN : flesh);
      if (star > 1) {
        // What is left of the shirt.
        ink.form(cy, cy + 5, (t) => [chest[0] - wide, chest[0] - wide + 6 - t * 5], LINEN);
        ink.form(cy, cy + 6, (t) => [chest[0] + wide - 6 + t * 5, chest[0] + wide - 1], FAR_LINEN);
        chestHair(0.16, 0.5, 2.6);
      } else
        // A check.
        for (let i = 0; i < 5; i++) {
          ink.limb(
            [chest[0] - wide + 1 + i * 3.4, cy + 1],
            [chest[0] - wide + 2 + i * 3.2, cy + back * 0.6],
            0.4,
            ['d', 'd', 'd'],
          );
          if (i < 3)
            ink.limb([chest[0] - wide + 1, cy + 2 + i * 3], [chest[0] + wide - 2, cy + 2 + i * 3], 0.4, [
              'd',
              'd',
              'd',
            ]);
        }
      // Dungarees: a bib, two straps (then one).
      ink.form(
        cy + back * 0.42,
        hip[1] + 4,
        (t) => [line(0.4 + t * 0.6) - lerp(4.6, waist, t), line(0.4 + t * 0.6) + lerp(4.2, waist - 1, t)],
        TEAM,
      );
      for (const side of star === 1 ? [-1, 1] : [1])
        ink.limb([line(0) + side * (wide - 3.4), cy], [line(0.4) + side * 4, cy + back * 0.46], 1.2, TEAM);
      for (const side of [-1, 1]) ink.set(line(0.44) + side * 3.6, cy + back * 0.5, 's');
      ink.form(cy + back * 0.62, cy + back * 0.84, () => [line(0.7) - 2, line(0.7) + 2], FAR_TEAM);
      if (star > 1) {
        for (const [x, y] of [
          [-4, 0.7],
          [3, 0.55],
          [0, 0.95],
        ] as const)
          ink.limb([line(y) + x, cy + back * y], [line(y) + x + 1, cy + back * y + 1.6], 0.8, BLOOD);
      }
      return;
    }
    if (body === 'runner') {
      ink.form(cy, hip[1] + 1, (t) => trunk(t), flesh);
      // A tunic with one shoulder, belted.
      ink.form(
        cy + 1,
        hip[1] + 1,
        (t) => [trunk(t)[0] + (1 - t) * (star > 1 ? 7 : 4), trunk(t, 0.4)[1]],
        SLATE,
      );
      ink.cloth({
        top: hip[1],
        bottom: hip[1] + 7,
        edges: (t) => [
          hip[0] - waist - t * 2 - flow * t * 2 + sway(t),
          hip[0] + waist + t * 1.4 - flow * t * 2 + sway(t),
        ],
        tones: SLATE,
        torn: 2 + star,
        seed: star,
      });
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.5, TEAM);
      ink.limb([chest[0] + wide - 3, cy + 1], [hip[0] - waist + 1, hip[1] - 1], 0.9, LEATHER);
      for (let i = 1; i < 2 + star; i++) {
        const t = i / (2 + star);
        ink.limb(
          [lerp(chest[0] + wide - 3, hip[0] - waist + 1, t), lerp(cy + 1, hip[1] - 1, t)],
          [lerp(chest[0] + wide - 3, hip[0] - waist + 1, t) + 0.4, lerp(cy + 1, hip[1] - 1, t) + 2.4],
          0.7,
          LINEN,
        );
      }
      return;
    }
    if (body === 'seer') {
      const hem = floor;
      ink.pleats(
        hip[1] - 2,
        hem,
        (t) => [
          hip[0] - waist - t * (5 + star) - flow * t * 2.4 + sway(t) * 0.7,
          hip[0] + waist - 1 + t * (4 + star) - flow * t * 1.6 + sway(t) * 0.7,
        ],
        'PQRS',
        wave,
      );
      ink.form(cy, hip[1], (t) => trunk(t), SLATE);
      // A stole down the front in the side's colour, moons on it.
      ink.form(
        cy + 1,
        hem - 3,
        (t) => [
          line(Math.min(1, t * 2.4)) - 2.4 - t - flow * t * 2,
          line(Math.min(1, t * 2.4)) + 1.8 + t - flow * t * 2,
        ],
        TEAM,
      );
      for (const [i, y] of [cy + 7, hip[1] + 5, hip[1] + 11].entries()) {
        const x = Math.round(hip[0] + 0.4 - (i ? flow * i * 0.6 : -0.4));
        if (i > star - 1 && star === 1) continue;
        ink.blob(x, y, 1.9, 1.9, SILVER);
        if (i !== 1 || star < 3) ink.blob(x + 1, y - 0.8, 1.2, 1.2, ['U', 'U', 'V']);
      }
      ink.limb([hip[0] - waist, hip[1] - 1], [hip[0] + waist - 1, hip[1] - 1], 1, SILVER);
      if (star > 1)
        for (let i = 0; i < 9; i++) {
          const t = i / 8;
          const x = lerp(hip[0] - waist - 5 - star - flow * 2.4, hip[0] + waist + 3 + star - flow * 1.6, t);
          ink.limb([x, hem - 1], [x + 1.2, hem - 1], 0.5, star === 3 ? MOONLIGHT : SILVER);
        }
      return;
    }
    if (body === 'brute') {
      const huge = colossal(this.k);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), flesh);
      const [lit, dim]: [Tones, Tones] =
        star === 3
          ? [
              ['0', '0', '%'],
              ['0', '%', '%'],
            ]
          : [
              ['k', 'k', 'l'],
              ['k', 'l', 'l'],
            ];
      ink.blob(m - wide * 0.42, cy + back * 0.3, wide * 0.44, back * 0.2, lit);
      ink.blob(m + wide * 0.38, cy + back * 0.3, wide * 0.4, back * 0.2, dim);
      const dark = star === 3 ? '&' : 'm';
      for (let i = -wide * 0.7; i < wide * 0.66; i++)
        ink.set(m + i, cy + back * 0.51 - Math.abs(Math.abs(i) - wide * 0.36) * 0.3, dark);
      for (const f of [0.64, 0.78])
        for (const s of [-1, 1])
          ink.limb([line(f) + s * 1.6, cy + back * f], [line(f) + s * 4, cy + back * f], 0.5, [
            dark,
            dark,
            dark,
          ]);
      if (star > 1) chestHair(0.14, 0.6, wide * 0.24);
      if (star > 1) {
        // The collar, and a plate of the door he came through.
        ink.limb([cx(chest) - wide * 0.5, cy + 0.6], [cx(chest) + wide * 0.5, cy + 0.6], 1.6, IRON);
        for (const o of [-0.4, 0, 0.4])
          ink.limb([cx(chest) + wide * o, cy], [cx(chest) + wide * o, cy - 2.6], 0.6, SILVER);
      }
      if (huge)
        // Moonlight in the cracks.
        for (const [x, y, dx, dy] of [
          [-0.7, 0.2, 5, 4],
          [-0.42, 0.42, -3, 5],
          [0.5, 0.16, -4, 5],
          [0.24, 0.42, 4, 4],
          [-0.1, 0.62, 3, 4],
        ] as const) {
          const q: Pt = [m + x * wide, cy + y * back];
          ink.limb(q, [q[0] + dx, q[1] + dy], 0.7, MOONLIGHT);
          ink.limb([q[0] + dx, q[1] + dy], [q[0] + dx * 0.6, q[1] + dy + 3], 0.5, ['a', 'b', 'b']);
        }
      ink.cloth({
        top: hip[1],
        bottom: Math.min(floor - 2, hip[1] + (huge ? 14 : 9)),
        edges: (t) => [
          hip[0] - waist * 0.8 - flow * t * 2 + sway(t),
          hip[0] + waist * 0.8 - flow * t * 2 + sway(t),
        ],
        tones: TEAM,
        torn: 4,
        seed: star,
      });
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], huge ? 2.2 : 1.7, LEATHER);
      ink.blob(hip[0] + 0.6, hip[1], huge ? 3 : 2.2, huge ? 3 : 2, star === 3 ? MOONLIGHT : IRON);
      return;
    }
    // The alpha: slate and leather, a chest he does not cover for anyone.
    ink.form(cy, hip[1] + 1, (t) => trunk(t), SLATE);
    ink.form(
      cy,
      cy + back * 0.72,
      (t) => [line(t * 0.7) - (1 - t) * wide * 0.6, line(t * 0.7) + (1 - t) * wide * 0.55],
      flesh,
    );
    chestHair(0.06, 0.4, 2);
    ink.cloth({
      top: hip[1],
      bottom: Math.min(floor - 3, hip[1] + 11 + star),
      edges: (t) => [
        hip[0] - waist - t * 2.6 - flow * t * 3 + sway(t),
        hip[0] + waist + t * 1.6 - flow * t * 2 + sway(t),
      ],
      tones: SLATE,
      torn: 4,
      seed: star,
    });
    ink.cloth({
      top: hip[1],
      bottom: Math.min(floor - 3, hip[1] + 13),
      edges: (t) => [hip[0] - 3.4 - flow * t * 3 + sway(t), hip[0] + 4 - flow * t * 3 + sway(t)],
      tones: TEAM,
      torn: 3,
    });
    ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.7, LEATHER);
    ink.blob(hip[0] + 0.6, hip[1], 2.3, 2.1, SILVER);
    // Teeth on a cord, from the ones who asked.
    for (let i = 0; i < 3 + star * 2; i++) {
      const u = i / (2 + star * 2);
      const q: Pt = [m - wide * 0.55 + u * wide * 1.1, cy + 2 + Math.sin(u * Math.PI) * (3 + star)];
      ink.limb(q, [q[0], q[1] + 1.8], 0.6, LINEN);
    }
  }

  /** Cloaks. */
  private behind(ink: Ink, p: Pose, hip: Pt, chest: Pt, wide: number): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const cloak = (bottom: number, out: number, tones: Tones, torn: number): void =>
      ink.cloth({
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
    if (body === 'hunter' && star === 3) cloak(floor - 3, 6, SLATE, 9);
    if (body === 'farm' && star === 3) cloak(hip[1] + 9, 3, LINEN, 9);
    if (body === 'runner' && star === 3) cloak(hip[1] + 8, 6, TEAM, 7);
    if (body === 'seer' && star > 1) cloak(floor - 1, star * 3, star === 3 ? TEAM : LINEN, 4);
    if (body === 'alpha') {
      cloak(floor - (star === 1 ? 7 : 2), 4 + star, star === 1 ? SLATE : TEAM, 7);
      if (star > 1) cloak(hip[1] + 5, 3 + star, SLATE, 5);
    }
    if (star === 3 && body !== 'seer') {
      // It would be easier to hide the tail if it kept still.
      let from: Pt = [hip[0] - 3, hip[1] + 1];
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const to: Pt = [
          hip[0] - 3 - t * 15 - flow * t * 2,
          hip[1] + 1 + Math.sin(t * 2.6) * 8 - t * 6 + Math.sin(wave + t * 3) * 2 * t,
        ];
        ink.limb(from, to, 1.2 + Math.sin(t * Math.PI * 0.9) * 2.4, t > 0.8 ? HAIR : FUR);
        from = to;
      }
    }
  }

  /** Face up, under it. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x0 = 12;
    const big = body === 'brute' ? 2 + (star === 3 ? 2 : 0) : body === 'alpha' ? 1 : 0;
    const y = f - 4 - big * 0.7;
    const flesh: Tones = star === 3 ? FUR : SKIN;
    const legs: Tones = body === 'farm' ? TEAM : body === 'hunter' ? LEATHER : SLATE;
    if (body === 'alpha' || body === 'hunter') ink.limb([x0 + 6, f - 1], [x0 + 28, f - 1], 2, SLATE);
    if (body === 'seer') ink.form(f - 6, f, (t) => [x0 - 2 - t * 2, x0 + 16], SLATE);
    else {
      ink.limb([x0 + 13, y + 1], [x0 + 5, f - 2], 2.6 + big * 0.5, legs);
      ink.limb([x0 + 5, f - 2], [x0, f - 2], 2 + big * 0.4, body === 'hunter' ? LEATHER : flesh);
      ink.limb([x0, f - 2], [x0 - 1, f - 6], 1.6 + big * 0.3, body === 'hunter' ? LEATHER : flesh);
    }
    const coat: Tones =
      body === 'brute' || (body === 'farm' && star > 1) ? flesh : body === 'farm' ? LINEN : SLATE;
    ink.limb([x0 + 14, y], [x0 + 24, y - 0.4], 4 + big, coat);
    ink.limb([x0 + 12, y - 2 - big * 0.4], [x0 + 13, f - 1], 2.2, TEAM);
    if (body === 'farm' || body === 'seer') ink.limb([x0 + 13, y - 2], [x0 + 20, y - 2], 1.8, TEAM);
    ink.limb([x0 + 23, y + 2], [x0 + 15, f - 1], 1.8 + big * 0.5, star > 1 ? FUR : coat);
    if (star > 1) claws(ink, [x0 + 14, f - 1.4], 1.8, 270, false);
    const head = new Ink(90, 90, 88);
    head.stamp(MOON_FACES[k.face], 32, 40);
    const g = MOON_GEAR[k.gear];
    head.stamp(g.rows, 32 + g.at[0], 40 + g.at[1]);
    head.each((x, py, ch) => {
      if (py > 50 || x < 31) return;
      ink.set(x0 + 26 + big + (50 - py), Math.min(f, f + 1 - Math.max(0, x - 33)), ch);
    });
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const ink = this.canvas();
    const w = this.k.weapon === 'bow' ? bowAt(32, 84, null) : weaponAt(this.k.weapon, 270, null);
    const { w: wide, floor } = this.stage;
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}
const cx = (p: Pt): number => Math.round(p[0]);

function rigOf(k: MoonUnit, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  return {
    holds: holdsOf(k),
    style: k.weapon === 'bow' ? 'shoot' : k.body === 'seer' ? 'spell' : 'melee',
    hover: false,
    armBusy: k.offhand !== undefined,
    shield: false,
    slashX: 64,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 6, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 9, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function moonfolk(k: MoonUnit): SpriteDef {
  const stage = stageOf(k);
  const lazy = drawnOnce(1, { w: stage.w, h: stage.h }, stage.anchor, () => {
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
      offhand: k.offhand ?? null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: 'leather',
        legs: 'leather',
        garb: 'moonbound',
        trim: 'moonbound',
        headwear: 'moonbound',
      },
    },
    keys: moonKeys(k.unit, k.skin, k.hair, k.coat),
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
