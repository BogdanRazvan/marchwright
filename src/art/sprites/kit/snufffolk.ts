/**
 * The Unlit's body builder (spec 0160), drawn from joints (`joints.ts`) like the other faction kits:
 *
 *   soot   a chimney sweep, then what comes out of the chimney
 *   thief  candles, then lamps, then the lamppost
 *   maw    eats light; more of each one is mouth
 *   pale   what never sees any
 *   dusk   evening; she brings it with her
 *   ashen  the last one to leave, and it is dark after that
 *
 * Every one of them keeps a candle at the shoulder. One idea grows with the stars: the light goes out. A first star is
 * somebody sooty, a second is half smoke, a third is the dark, with whatever it took still burning in it.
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
import type { SnuffWeapon } from './snuffArms';
import {
  candle,
  farStars,
  gearBehind,
  gearOver,
  gullet,
  lantern,
  lightAt,
  smoke,
  SNUFF_FACES,
  type SnuffFace,
  type SnuffGear,
} from './snuffHeads';

export interface SnuffFolk {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'soot' | 'thief' | 'maw' | 'pale' | 'dusk' | 'ashen';
  readonly weapon: SnuffWeapon | 'bow';
  readonly face: SnuffFace;
  readonly gear: SnuffGear;
  readonly skin?: string;
  readonly hair?: string;
}

const RAMP_LETTERS: readonly (readonly [string, string])[] = [
  ['unlit', 'PQRS'],
  ['unlitAsh', '0%&@'],
  ['unlitIndigo', 'nefg'],
  ['unlitGlow', 'YGH8'],
  ['unlitEmber', '123v'],
  ['unlitViolet', 'ACEB'],
  ['team', 'TUVX'],
  ['linen', 'WzdD'],
  ['steel', 'st56'],
  ['darkSteel', 'IJK7'],
  ['wood', 'wxy'],
  ['leather', 'LMN'],
  ['crimson', 'rqu'],
];
const DEEPER = deeper(['klm', 'hij', ...RAMP_LETTERS.map(([, l]) => l)]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const ASH: Tones = ['0', '%', '&'];
const FAR_ASH: Tones = ['%', '&', '@'];
const SOOT: Tones = ['&', '@', '@'];
const FAR_SOOT: Tones = ['@', '@', '@'];
const DUSK: Tones = ['e', 'f', 'g'];
const FAR_DUSK: Tones = ['f', 'g', 'g'];
const LIGHT: Tones = ['Y', 'G', 'H'];
const FAR_LIGHT: Tones = ['G', 'H', '8'];
const EMBER: Tones = ['1', '2', '3'];
const VIOLET: Tones = ['A', 'C', 'E'];
const FAR_VIOLET: Tones = ['C', 'E', 'B'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const WAX: Tones = ['W', 'z', 'd'];
const FAR_WAX: Tones = ['z', 'd', 'D'];
const IRON: Tones = ['I', 'J', 'K'];
const FAR_IRON: Tones = ['J', 'K', '7'];
const STEEL: Tones = ['s', 't', '5'];
const WOOD: Tones = ['w', 'x', 'y'];
const HIDE: Tones = ['L', 'M', 'N'];
const VOID: Tones = ['g', 'g', 'g'];

function snuffKeys(k: SnuffFolk): Record<string, SpriteKey> {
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
  rest: { main: [17, 11], off: [-9, 11], angle: 26, offAngle: 212 },
  up: { main: [12, -8], off: [-10, 6], angle: -26, offAngle: 236 },
  fwd: { main: [19, -1], off: [-9, 9], angle: 56, offAngle: 222 },
  strike: { main: [21, 8], off: [-11, 8], angle: 98, offAngle: 246 },
};
/** Low, and from the side nobody was looking at. */
const SNEAK: Record<Beat, Hold> = {
  rest: { main: [16, 8], off: [6, 14], angle: 66, offAngle: 104 },
  up: { main: [11, -8], off: [-11, 3], angle: -34, offAngle: 300 },
  fwd: { main: [20, 0], off: [8, 5], angle: 60, offAngle: 70 },
  strike: { main: [23, 8], off: [15, 12], angle: 100, offAngle: 112 },
};
const PRAY: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [-7, 10], angle: 8 },
  up: { main: [13, -4], off: [-12, -3], angle: 0 },
  fwd: { main: [15, 1], off: [-9, 4], angle: 26 },
  strike: { main: [18, 5], off: [-9, 7], angle: 60 },
};
const GRAB: Record<Beat, Hold> = {
  rest: { main: [29, 24], off: [-27, 26], angle: 120, offAngle: 200 },
  up: { main: [27, -6], off: [-28, 0], angle: 20, offAngle: 330 },
  fwd: { main: [33, 8], off: [-26, 14], angle: 70, offAngle: 250 },
  strike: { main: [35, 19], off: [-25, 20], angle: 118, offAngle: 230 },
};
const AIM: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [-7, 12], angle: 24 },
  up: { main: [16, 3], off: [6, 3], angle: 8 },
  fwd: { main: [18, 2], off: [1, 3], angle: 0, drawn: true },
  strike: { main: [18, 2], off: [-3, 1], angle: 0 },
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
const SPREAD = stage(W + 46, 28, 34, [36, 14]);
const stageOf = (k: SnuffFolk): Stage =>
  k.star === 3
    ? k.body === 'soot' || k.body === 'pale'
      ? TALL
      : SPREAD
    : k.star === 2 && k.body !== 'soot'
      ? TALL
      : STAND;
const holdsOf = (k: SnuffFolk): Record<Beat, Hold> => {
  if (k.body === 'maw' && k.star === 3) return GRAB;
  if (k.body === 'thief') return AIM;
  if (k.body === 'dusk') return PRAY;
  return (k.body === 'soot' && k.star === 2) || (k.body === 'pale' && k.star < 3) ? SNEAK : BLOW;
};
const twoBlades = (k: SnuffFolk): boolean =>
  (k.body === 'soot' && k.star === 2) ||
  (k.body === 'pale' && k.star === 2) ||
  (k.body === 'maw' && k.star === 3);

interface Frame {
  readonly hip: Pt;
  readonly chest: Pt;
  readonly wide: number;
  readonly waist: number;
  readonly x: number;
  readonly foot: number;
  readonly wave: number;
  readonly flow: number;
  readonly near: Pt;
  readonly far: Pt;
  readonly lift: number;
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: SnuffFolk) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT.map((r) => r.replace(/a/g, 'C').replace(/b/g, 'A')) },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ['@.........AC.', '.&wwwwwwwwwCE', '@.........AC.'] },
      SIGNATURE_PARTS['sig_unlit_candle'] as SpritePart,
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
      ...fx.map((f) => ({
        ...f,
        x: Math.min(f.x + ox, this.stage.w - (f.part === 'arrow' ? 15 : 9)),
        y: Math.max(f.y + oy, 2),
      })),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const { floor: foot } = this.stage;
    const more = star - 1;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const lean = p.lean ?? 0;
    const sink = p.sink ?? 0;
    const rear = this.canvas();
    const under = this.canvas();
    const over = this.canvas();
    const x = this.stage.anchor.x - 1 + (p.dx ?? 0);
    const { up, back, wide, waist, neck } = {
      soot: {
        up: [14, 17, 24][more] as number,
        back: 11 + more,
        wide: 5.4 + more * 0.4,
        waist: 5 - more * 0.5,
        neck: 10,
      },
      thief: {
        up: [15, 18, 38][more] as number,
        back: [11, 13, 13][more] as number,
        wide: [5.6, 6.6, 5.6][more] as number,
        waist: [5.6, 6.2, 4.4][more] as number,
        neck: [9, 10, 10][more] as number,
      },
      maw: {
        up: [11, 13, 15][more] as number,
        back: [16, 22, 32][more] as number,
        wide: [8, 11, 14][more] as number,
        waist: [11, 14, 17][more] as number,
        neck: 9,
      },
      pale: {
        up: [18, 27, 21][more] as number,
        back: [12, 11, 16][more] as number,
        wide: [5.4, 5, 8][more] as number,
        waist: [4.2, 3.6, 5.6][more] as number,
        neck: [10.4, 7, 10][more] as number,
      },
      dusk: {
        up: [16, 19, 24][more] as number,
        back: 11.6 + more * 0.6,
        wide: 5.2,
        waist: 3.8 + more * 0.2,
        neck: 10.6,
      },
      ashen: {
        up: [15, 17, 24][more] as number,
        back: [13, 15, 25][more] as number,
        wide: [7.2, 8.4, 13][more] as number,
        waist: [6, 6.6, 12][more] as number,
        neck: 10,
      },
    }[body];
    const hunch =
      body === 'pale' && star === 2
        ? 8
        : body === 'thief' && star === 1
          ? 4
          : body === 'soot' && star === 2
            ? 4
            : 0;
    const hip: Pt = [
      x + lean * 0.3 - (hunch > 6 ? 3 : 0),
      foot - up + (body === 'thief' && star === 3 ? sink * 1.6 : sink),
    ];
    const chest: Pt = [hip[0] + lean + hunch + 0.6, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [cx - 5 + hx + (hunch ? 3 : 0), cy - neck + hy];
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.2 + (body === 'maw' ? 2 + star : 0)];
    const farSh: Pt = [chest[0] + wide - 1.4, nearSh[1]];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 11]);
    const f: Frame = {
      hip,
      chest,
      wide,
      waist,
      x,
      foot,
      wave,
      flow,
      near: p.near ?? [0, 0],
      far: p.far ?? [0, 0],
      lift: p.main[1] < -3 ? 1 : 0,
    };

    this.behind(rear, f);
    gearBehind(rear, k.gear, headAt[0], headAt[1], wave);
    this.trunk(under, f);

    const beneath = (px: number, py: number): string => over.get(px, py) || under.get(px, py);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const long =
      body === 'maw' ? 11 + star * 2.4 : body === 'pale' ? 13 : body === 'ashen' && star === 3 ? 14 : 11;
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(long, Math.max(5.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      return joint(from, to, r, r, 1);
    };
    const carry = (ink: Ink, angle: number, h: Pt): void => {
      if (k.weapon === 'bow') {
        this.bow(ink, h, angle, p.drawn ? offHand : null, wave);
        return;
      }
      const w = weaponAt(k.weapon, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    raise(1, (ink) => {
      carry(ink, p.angle, hand);
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
    });
    if (k.face !== 'none')
      raise(2, (ink) => {
        const neckOf: Tones =
          body === 'pale' || (body === 'soot' && star === 2)
            ? ASH
            : k.face === 'cinder'
              ? SOOT
              : k.face === 'dark'
                ? VOID
                : k.face === 'charred'
                  ? FAR_ASH
                  : ['grille', 'slit'].includes(k.face)
                    ? FAR_IRON
                    : FAR_SKIN;
        ink.limb([cx, cy + 2], [headAt[0] + 6, headAt[1] + 8], body === 'maw' ? 3 : 2, neckOf);
        ink.stamp(SNUFF_FACES[k.face], Math.round(headAt[0]), Math.round(headAt[1]));
        gearOver(ink, k.gear, headAt[0], headAt[1], wave);
      });
    raise(1, (ink) => {
      if (twoBlades(k)) carry(ink, p.offAngle ?? 212, offHand);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
      this.held(ink, offHand, f);
    });

    const cs: Pt =
      body === 'maw' && star === 3
        ? [cx - 21, cy - 9]
        : [nearSh[0] - 8 - (body === 'ashen' ? 1 : 0), nearSh[1] - 13];
    const lit = at('sig_unlit_candle', Math.max(1, Math.round(cs[0])), Math.max(1, Math.round(cs[1])));
    return [...this.add(rear, `${id}r`), ...this.add(under, `${id}u`), lit, ...this.add(over, `${id}o`)];
  }

  // ---------- behind ----------

  private behind(ink: Ink, f: Frame): void {
    const { body, star } = this.k;
    const { chest, wide, wave, flow, foot, x, hip, lift } = f;
    const [cx, cy] = chest;
    const cloak = (bottom: number, out: number, tones: Tones, torn: number): void =>
      ink.cloth({
        top: cy + 1,
        bottom: Math.min(foot - 1, bottom),
        edges: (t) => [
          cx - wide - 0.6 - t * out - flow * 3.4 * t + Math.sin(t * 3.4 + wave) * t,
          cx + wide - 2 + t * out * 0.3 - flow * 2.4 * t + Math.sin(t * 3.4 + wave) * t,
        ],
        tones,
        torn,
        seed: star + 5,
      });
    if (body === 'soot' && star === 2) {
      cloak(foot - 2, 7, ASH, 9);
      for (const [ox, oy] of [
        [-15, 20],
        [-18, 14],
        [-13, 27],
        [-20, 24],
      ] as const)
        ink.blob(cx + ox - flow * 2 + Math.sin(wave + oy), cy + oy, 1.3, 1.1, ASH);
    }
    if (body === 'thief' && star === 1) {
      // Forty-one of them. The forty-second is on her shoulder.
      const s: Pt = [cx - 11, cy + 7];
      for (const [i, o] of [-6, -3, 0, 3, 6].entries())
        candle(ink, [s[0] + o, s[1] - 6], 5 + (i % 2) * 2, false, wave + i);
      ink.blob(s[0], s[1] + 2, 9, 8.6, HIDE);
      ink.form(s[1] - 8, s[1] - 3, () => [s[0] - 7.4, s[0] + 6.6], HIDE);
      ink.limb([s[0] - 7.4, s[1] - 7.6], [s[0] + 6.8, s[1] - 7.6], 0.8, TEAM);
      ink.form(s[1], s[1] + 5, () => [s[0] - 5, s[0]], TEAM);
    }
    if (body === 'thief' && star === 3) cloak(hip[1] + 16, 8, VIOLET, 7);
    if (body === 'pale' && star === 1) cloak(hip[1] + 11, 3, SOOT, 4);
    if (body === 'pale' && star === 3) {
      // She brings her own.
      const [l, r, top] = [x - 17, x + 15, foot - 80];
      for (const px of [l, r]) ink.form(top, foot, () => [px - 1.6, px + 1.6], WOOD);
      ink.form(top - 2, top + 3, () => [l - 4, r + 4], WOOD);
      ink.form(foot - 5, foot, () => [l - 5, r + 5], WOOD);
      const y = top + 7 + Math.sin(wave) * 0.6 + lift * 4;
      for (let i = l + 2; i <= r - 2; i++) {
        const edge = y + 9 + ((i - l) / (r - l)) * 9;
        ink.form(y, edge, () => [i, i], [i < x ? 's' : 't', i < x ? 's' : 't', '5']);
        ink.set(i, edge, 'W');
      }
      ink.form(y - 3, y + 1, () => [l + 2, r - 2], IRON);
      ink.limb([x - 1, top + 2], [x - 1, y - 3], 0.5, HIDE);
      for (const s of [l, r]) ink.leaf([s, top + 4], [s - 3 - flow, top + 17 + Math.sin(wave + s)], 4, TEAM);
      cloak(foot - 6, 4, SOOT, 8);
    }
    if (body === 'dusk' && star === 3) {
      // They follow her about.
      for (const [i, [ox, oy]] of (
        [
          [-33, 30],
          [29, 24],
          [-30, 10],
        ] as const
      ).entries()) {
        const q: Pt = [cx + ox - flow, cy + oy + Math.sin(wave + i * 2) * 2];
        smoke(ink, [q[0], q[1] - 2], 9, 2.4, -4, ASH, wave + i);
        ink.blob(q[0], q[1], 4.4, 4.2, SOOT);
        ink.leaf([q[0], q[1] + 2], [q[0] - 3, q[1] + 9], 4, EMBER);
        for (const s of [-1.6, 1.4]) ink.blob(q[0] + s, q[1] - 0.4, 0.8, 1, ['Y', 'Y', 'Y']);
      }
    }
    if (body === 'ashen' && star === 1) {
      cloak(foot - 3, 4, TEAM, 3);
      // Somebody's. He has never said whose.
      const u: Pt = [cx - 11, cy + 9];
      ink.form(
        u[1] - 6,
        u[1] + 7,
        (t) => [u[0] - 3 - Math.sin(t * 2.9) * 4, u[0] + 2 + Math.sin(t * 2.9) * 4],
        ASH,
      );
      ink.limb([u[0] - 5, u[1] - 7], [u[0] + 4, u[1] - 7], 1.2, FAR_ASH);
    }
    if (body === 'ashen' && star === 2) {
      cloak(foot - 1, 11, ASH, 10);
      for (let i = 0; i < 6; i++)
        ink.blob(
          cx - 14 - (i % 3) * 5 - flow * 2 + Math.sin(wave + i),
          cy + 12 + i * 4,
          1.6,
          1.3,
          i % 2 ? ASH : EMBER,
        );
    }
  }

  // ---------- standing ----------

  private trunk(ink: Ink, f: Frame): void {
    const { body, star } = this.k;
    const { hip, chest, wide, waist, foot, x, wave, flow } = f;
    const cy = Math.round(chest[1]);
    const line = (t: number): number => lerp(chest[0], hip[0], t);
    const trunk = (t: number, out = 0): Pt => {
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [line(t) - h, line(t) + h - 1];
    };
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const skirt = (half: number, to: number, tones: string, open: number): void =>
      ink.pleats(
        hip[1] - 1,
        Math.min(foot, to),
        (u) => [
          lerp(hip[0], x, u) - half - u * open - flow * u * 1.6 + sway(u) * 0.6,
          lerp(hip[0], x, u) + half - 1 + u * open - flow * u * 1.2 + sway(u) * 0.6,
        ],
        tones,
        wave,
      );
    const belt = (r: number, t: Tones): void =>
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], r, t);
    const boots = (cloth: Tones, away: Tones, shoe: Tones, r: number, apart = 3.4): void => {
      for (const s of [1, -1]) {
        const step = s > 0 ? f.far : f.near;
        const to: Pt = [x + s * apart + step[0], foot - 1.4 + step[1]];
        const from: Pt = [hip[0] + s * 2.4, hip[1] + 1];
        const l = Math.max(5, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.51);
        const knee = joint(from, to, l, l, -1);
        ink.limb(from, knee, r, s > 0 ? away : cloth);
        ink.limb(knee, to, r - 0.5, s > 0 ? away : cloth);
        ink.limb([to[0] - 0.6, to[1]], [to[0] + 3.4, to[1]], 1.8, shoe);
      }
    };
    /** Going up in it from the feet. */
    const smoked = (tones: Tones, half: number): void => {
      for (let i = 0; i < 7; i++) {
        const u = i / 6;
        const w = lerp(half, waist, u ** 0.7);
        ink.blob(
          lerp(x, hip[0], u) - flow * (1 - u) * 5 + Math.sin(wave + i * 1.3) * (1 - u) * 2.4,
          lerp(foot - 4, hip[1], u),
          w,
          4.6,
          tones,
        );
      }
      ink.form(foot - 1, foot, () => [x - half - 3 - flow * 4, x + half + 2 - flow * 4], tones);
      for (const o of [-9, 8]) ink.blob(x + o - flow * 5 + Math.sin(wave + o), foot - 2, 2.6, 2, tones);
    };
    if (body === 'soot') {
      if (star === 3) {
        smoked(SOOT, 5);
        for (const [ox, oy] of [
          [-4, 6],
          [3, 9],
          [-1, 14],
          [5, 17],
          [-6, 18],
        ] as const)
          ink.limb(
            [hip[0] + ox - flow * oy * 0.16, hip[1] + oy],
            [hip[0] + ox + 2 - flow * oy * 0.16, hip[1] + oy - 3],
            0.6,
            EMBER,
          );
        ink.form(cy, hip[1] + 2, (t) => trunk(t), SOOT);
        // The cracks are where she shows.
        for (const [a, b] of [
          [
            [-4, 3],
            [-1, 6],
          ],
          [
            [-1, 6],
            [-3, 10],
          ],
          [
            [-1, 6],
            [3, 8],
          ],
          [
            [3, 8],
            [2, 13],
          ],
        ] as const)
          ink.limb([line(0.4) + a[0], cy + a[1]], [line(0.4) + b[0], cy + b[1]], 0.6, ['Y', '1', '2']);
        ink.blob(line(0.4) - 1, cy + 6, 1.8, 1.8, ['Y', 'Y', '1']);
        ink.leaf([hip[0] - 2, hip[1] - 1], [hip[0] - 12 - flow * 3, hip[1] + 13 + sway(1)], 6, TEAM);
        ink.leaf([hip[0] + 2, hip[1] - 1], [hip[0] + 6 - flow * 3, hip[1] + 11 + sway(1)], 4, TEAM);
        belt(1.4, TEAM);
        return;
      }
      boots(star === 1 ? SOOT : FAR_ASH, star === 1 ? FAR_SOOT : ['&', '@', '@'], HIDE, 2.5);
      ink.pleats(
        hip[1] - 1,
        hip[1] + 5 + star,
        (u) => [hip[0] - waist - u * 2, hip[0] + waist - 1 + u * 2],
        star === 1 ? '&@@@' : '0%&@',
        wave,
      );
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 1 ? WAX : ASH);
      if (star === 1) {
        ink.form(cy + 1, hip[1], (t) => [line(t) - 5, line(t) - 1.6], SOOT);
        ink.form(cy + 1, hip[1], (t) => [line(t) + 1.6, line(t) + 4], SOOT);
        for (const o of [4, 7]) ink.set(line(0.5), cy + o, '&');
        ink.limb([chest[0] - wide + 1, cy + 1.4], [chest[0] + wide - 2, cy + 1.4], 1.7, TEAM);
        ink.leaf([chest[0] - 3, cy + 1], [chest[0] - 6 - flow, cy + 10 + sway(1)], 3.4, TEAM);
      } else {
        ink.limb([chest[0] - wide + 1, cy + 2], [hip[0] + waist - 1.4, hip[1] - 1], 1.3, HIDE);
        belt(1.6, TEAM);
        ink.leaf([hip[0] - 2, hip[1]], [hip[0] - 5 - flow, hip[1] + 11 + sway(1)], 3.6, TEAM);
        for (const o of [-2, 2]) ink.set(line(0.5) + o, cy + 6, '1');
      }
      return;
    }
    if (body === 'thief') {
      boots(
        star === 3 ? DUSK : SOOT,
        star === 3 ? FAR_DUSK : FAR_SOOT,
        HIDE,
        star === 3 ? 1.7 : 2.4,
        star === 3 ? 7 : 3.4,
      );
      const coat = star === 1 ? DUSK : star === 2 ? DUSK : VIOLET;
      skirt(waist + 0.4, hip[1] + ([6, 13, 9][star - 1] as number), star === 3 ? 'ACEB' : 'efgg', 2 + star);
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3) * 0.6), coat);
      if (star === 1) {
        for (let y = cy + 3; y < hip[1]; y += 4) ink.limb([line(0.5) - 5, y], [line(0.5) + 4, y], 0.7, WAX);
        belt(1.2, HIDE);
        ink.limb([chest[0] - wide, cy + 2], [hip[0] + waist - 2, hip[1] - 1], 1, HIDE);
        return;
      }
      ink.form(cy + 1, hip[1], (t) => [line(t) - 1.8, line(t) + 1.4], TEAM);
      for (const s of [-1, 1])
        ink.leaf(
          [chest[0] + s * 1.4, cy + 1],
          [chest[0] + s * 5, cy + 8],
          3.4,
          star === 2 ? FAR_DUSK : FAR_VIOLET,
        );
      if (star === 2) {
        // Each of them was the only one in its street.
        for (const [i, [ox, oy]] of (
          [
            [-7, 2],
            [6, 3],
            [-10, 9],
            [9, 10],
            [-1, 7],
          ] as const
        ).entries())
          lantern(
            ink,
            [hip[0] + ox - flow * oy * 0.1 + Math.sin(wave + i) * 0.7, hip[1] + oy - 5],
            4.4,
            i !== 3,
            wave + i,
          );
        belt(1, HIDE);
      } else {
        belt(1.3, LIGHT);
        ink.leaf([hip[0], hip[1]], [hip[0] + 2 - flow * 2, hip[1] + 15 + sway(1)], 5, TEAM);
        lantern(ink, [hip[0] - 7 - flow, hip[1] + 5], 5, false, wave);
        lantern(ink, [hip[0] + 7 - flow, hip[1] + 6], 5, false, wave);
      }
      return;
    }
    if (body === 'maw') {
      if (star === 3) {
        this.angler(ink, f);
        return;
      }
      const cloth = star === 1 ? VIOLET : DUSK;
      boots(SOOT, FAR_SOOT, HIDE, 3.2 + star * 0.5, 5 + star);
      const c: Pt = [line(0.6), lerp(cy, hip[1], 0.62)];
      ink.form(cy, hip[1], (t) => trunk(t, Math.sin(t * 3) * 2), cloth);
      ink.blob(c[0], c[1] + 1, 11 + star * 2.6, 9 + star * 2.4, cloth);
      ink.limb([chest[0] - wide + 2, cy + 2], [chest[0] + wide - 3, cy + 2], 2, TEAM);
      if (star === 1) {
        // It shows through.
        ink.blob(c[0] + 1, c[1] + 1, 8, 7.4, EMBER);
        ink.blob(c[0] + 1, c[1] + 1, 5.6, 5.2, LIGHT);
        lightAt(ink, [c[0] + 1, c[1] + 5], 7, wave);
        for (const o of [-6, -2.6, 0.8, 4.2, 7.6])
          ink.limb(
            [c[0] + o, c[1] - 6 + Math.abs(o) * 0.3],
            [c[0] + o, c[1] + 8 - Math.abs(o) * 0.3],
            0.5,
            IRON,
          );
        ink.limb([c[0] - 7, c[1] + 1], [c[0] + 8.6, c[1] + 1], 0.5, IRON);
      } else gullet(ink, [c[0] + 1, c[1] + 1], 12, 8.4, f.lift, wave);
      ink.form(c[1] + (star === 1 ? 9 : 11), hip[1] + 7, (t) => [hip[0] - 6 - t, hip[0] + 5 + t], TEAM);
      return;
    }
    if (body === 'pale') {
      if (star === 2) {
        // Knees where nobody keeps knees.
        for (const [s, r, step, isFar] of [
          [1, 21, f.far, true],
          [-1, 13, f.near, true],
          [1, 13, f.near, false],
          [-1, 24, f.far, false],
        ] as const) {
          const to: Pt = [x + s * r + step[0], foot - 1 + step[1]];
          const knee: Pt = [
            lerp(hip[0], to[0], 0.62),
            hip[1] - (r > 18 ? 20 : 13) + step[1] * 0.4 + Math.sin(wave + r) * 0.6,
          ];
          const t = isFar ? FAR_ASH : (['W', '0', '%'] as const);
          ink.limb(hip, knee, 2, t);
          ink.limb(knee, to, 1.5, t);
          ink.blob(knee[0], knee[1], 2.1, 2.1, t);
          ink.leaf([to[0] - s, to[1]], [to[0] + s * 4, to[1] + 1], 2, SOOT);
        }
        ink.limb(hip, [chest[0], cy + 3], 5, SOOT);
        ink.blob(hip[0] - 2, hip[1] - 1, 7, 5.6, SOOT);
        for (let i = 0; i < 5; i++)
          ink.blob(lerp(hip[0] - 5, chest[0], i / 4), lerp(hip[1] - 5, cy - 1, i / 4), 1.1, 1, ASH);
        ink.leaf([hip[0] - 1, hip[1]], [hip[0] - 6 - flow * 2, hip[1] + 15 + sway(1)], 7, TEAM);
        ink.limb([chest[0] - 5, cy + 2], [chest[0] + 4, cy + 5], 1.6, TEAM);
        return;
      }
      boots(SOOT, FAR_SOOT, star === 1 ? HIDE : IRON, star === 1 ? 2 : 3);
      skirt(waist, star === 1 ? hip[1] + 9 : foot - 5, '&@@@', star === 1 ? 1.6 : 2.4);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), SOOT);
      if (star === 1) {
        ink.form(cy + 1, hip[1], (t) => [line(t) - 1.8 + t, line(t) + 1.6 - t], WAX);
        ink.limb([line(0) - 2, cy + 2], [line(0) + 2, cy + 2], 1.4, TEAM);
        ink.leaf([line(0), cy + 2], [line(0) + 1 - flow, cy + 12 + sway(1)], 4, TEAM);
        for (const o of [6, 9]) ink.set(line(0.5) + 3, cy + o, 'G');
        return;
      }
      // An apron. It has been washed as often as you would think.
      ink.form(
        cy + 3,
        foot - 7,
        (t) => [lerp(chest[0], x, t) - 4.6 - t * 2, lerp(chest[0], x, t) + 4 + t * 2],
        WAX,
      );
      for (const [ox, oy] of [
        [-3, 14],
        [2, 19],
        [-1, 25],
        [4, 11],
      ] as const)
        ink.blob(x + ox, cy + oy, 1.6, 2, ['r', 'q', 'u']);
      ink.limb([hip[0] - waist - 1, hip[1]], [hip[0] + waist, hip[1]], 1.8, TEAM);
      ink.leaf([hip[0] + 4, hip[1]], [hip[0] + 8 - flow, hip[1] + 13 + sway(1)], 4, TEAM);
      return;
    }
    if (body === 'dusk') {
      if (star === 3) {
        // The skirt is a stove. The door does not shut.
        const top = hip[1] - 1;
        for (let y = Math.round(top); y <= foot; y++) {
          const u = (y - top) / (foot - top);
          const h = waist + Math.sin(Math.min(1, u * 1.1) * 1.5) * 20;
          const m = lerp(hip[0], x, u) - flow * u * 1.4;
          ink.form(y, y + 1, () => [m - h, m + h - 1], DUSK);
          if (u > 0.24 && u < 0.94) {
            const d = Math.sin(((u - 0.24) / 0.7) * Math.PI) ** 0.6 * 11;
            ink.form(
              y,
              y + 1,
              () => [m - d, m + d - 1],
              u > 0.72 ? EMBER : u > 0.5 ? ['3', '2', '3'] : ['v', '3', 'v'],
            );
          }
        }
        for (const [i, o] of [-7, -3.6, 0, 3.6, 7].entries())
          lightAt(ink, [x + o - flow, foot - 4], 8 + (i % 2) * 4, wave + i);
        for (let i = 0; i < 7; i++) ink.blob(x - 9 + i * 3 - flow, foot - 3, 2.2, 1.8, i % 2 ? SOOT : EMBER);
        for (const o of [-8, -2.6, 2.6, 8]) ink.limb([x + o * 0.6, hip[1] + 6], [x + o, foot - 2], 0.6, IRON);
        ink.limb([x - 23 - flow, foot - 1], [x + 21 - flow, foot - 1], 1.2, LIGHT);
        for (const s of [-1, 1]) {
          ink.cloth({
            top: hip[1],
            bottom: foot - 2,
            edges: (t) => [
              hip[0] + s * (5 + t * 12) - 3 - t * 2 - flow * t * 2,
              hip[0] + s * (5 + t * 12) + 2 + t * 3 - flow * t * 2,
            ],
            tones: s < 0 ? TEAM : FAR_TEAM,
            torn: 0,
            seed: 4,
          });
        }
      } else {
        skirt(waist + 0.6, foot, 'efgg', star === 1 ? 5 : 11);
        if (star === 2) {
          // It gets later towards the hem.
          ink.limb([x - waist - 11 - flow * 2, foot - 1], [x + waist + 9 - flow * 2, foot - 1], 1.4, VIOLET);
          ink.limb([x - waist - 9 - flow * 2, foot - 5], [x + waist + 7 - flow * 2, foot - 5], 0.7, [
            '1',
            '2',
            '2',
          ]);
          farStars(ink, [x - 18, x + 17], [hip[1] + 4, foot - 6], 'efg', wave);
        } else ink.limb([x - waist - 5 - flow, foot - 2], [x + waist + 4 - flow, foot - 2], 0.9, VIOLET);
        ink.form(
          hip[1],
          foot - 2,
          (u) => [
            lerp(hip[0], x, u) - 1.6 - u * star * 1.2 - flow * u,
            lerp(hip[0], x, u) + 1 + u * star * 1.2 - flow * u,
          ],
          TEAM,
        );
      }
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 1 ? DUSK : VIOLET);
      ink.form(
        cy,
        cy + 3,
        (t) => [chest[0] - wide + t * 2, chest[0] + wide - 1 - t * 2],
        star === 3 ? SOOT : star === 2 ? DUSK : VIOLET,
      );
      ink.blob(line(0.4), cy + 5, 1.5, 1.7, LIGHT);
      belt(1.1, LIGHT);
      return;
    }
    // The last watch.
    if (star === 3) {
      this.nothing(ink, f);
      return;
    }
    boots(IRON, FAR_IRON, star === 1 ? IRON : SOOT, 2.9 + star * 0.3, 4);
    skirt(waist + 0.6, hip[1] + 8 + star, star === 1 ? 'TUVX' : '0%&@', 2.4);
    ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3.1) * 0.8), star === 1 ? IRON : SOOT);
    if (star === 1) {
      ink.form(cy + 2, hip[1], (t) => [line(t) - 3 + t, line(t) + 2.6 - t], ASH);
      candle(ink, [line(0.5), cy + 10], 4, false, wave);
    } else {
      for (const [a, b] of [
        [
          [-6, 3],
          [-2, 6],
        ],
        [
          [-2, 6],
          [-4, 11],
        ],
        [
          [-2, 6],
          [4, 9],
        ],
        [
          [4, 9],
          [3, 14],
        ],
        [
          [4, 9],
          [7, 6],
        ],
      ] as const)
        ink.limb([line(0.4) + a[0], cy + a[1]], [line(0.4) + b[0], cy + b[1]], 0.6, EMBER);
      ink.form(hip[1] + 1, hip[1] + 11, (t) => [hip[0] - 2.6 - t, hip[0] + 2 + t], TEAM);
      ink.limb([chest[0] - wide, cy + 1.6], [chest[0] + wide - 1, cy + 1.6], 1.8, ASH);
    }
    belt(1.5, LIGHT);
  }

  /** The Umbral Warden: a mouth, with a warden to carry it about, and a light so that you will come closer. */
  private angler(ink: Ink, f: Frame): void {
    const { foot, x, wave, chest, flow, lift } = f;
    const c: Pt = [x - 1 + (chest[0] - x) * 0.6, foot - 34 + (f.hip[1] - (foot - 15)) * 0.7];
    for (const s of [1, -1]) {
      const step = s > 0 ? f.far : f.near;
      const to: Pt = [x + s * 13 + step[0] * 0.7, foot - 2 + step[1]];
      ink.limb([c[0] + s * 11, c[1] + 16], to, 5.4, s > 0 ? FAR_DUSK : DUSK);
      for (const o of [-3, 0.6, 4.2]) ink.leaf([to[0] + o, to[1]], [to[0] + o + 3, to[1] + 2], 2.6, WAX);
    }
    // Fins, which have not been any use for some time.
    for (let i = 0; i < 5; i++)
      ink.leaf(
        [c[0] - 10 + i * 4, c[1] - 18],
        [c[0] - 22 + i * 6 - flow, c[1] - 30 - Math.sin(i * 0.8) * 5 + Math.sin(wave + i) * 0.6],
        6,
        i % 2 ? DUSK : VIOLET,
      );
    ink.blob(c[0], c[1], 26, 23, DUSK);
    ink.blob(c[0], c[1] + 15, 21, 9, ['f', 'g', 'g']);
    for (const [ox, oy] of [
      [-18, -8],
      [-14, -15],
      [-20, 2],
      [12, -17],
      [18, -10],
    ] as const)
      ink.blob(c[0] + ox, c[1] + oy, 1.6, 1.4, VIOLET);
    gullet(ink, [c[0] + 3, c[1] + 6], 20, 12.6, lift, wave);
    for (const [ox, r] of [
      [-7, 3.4],
      [13, 3],
    ] as const) {
      ink.blob(c[0] + ox, c[1] - 13, r, r, LIGHT);
      ink.limb([c[0] + ox + 0.6, c[1] - 14.4], [c[0] + ox + 0.6, c[1] - 11.6], 0.5, ['F', 'F', 'F']);
      ink.limb(
        [c[0] + ox - r - 1, c[1] - 16.4 + (ox < 0 ? 0 : 1.4)],
        [c[0] + ox + r + 1, c[1] - 16.4 + (ox < 0 ? 1.4 : 0)],
        1.1,
        FAR_DUSK,
      );
    }
    // The lure. Whoever carried it last is no longer asking for it.
    const tip: Pt = [c[0] + 25 + Math.sin(wave) * 1.4, c[1] - 33 + Math.sin(wave * 1.3)];
    const mid: Pt = [c[0] + 7, c[1] - 42];
    let from: Pt = [c[0] + 2, c[1] - 20];
    for (let i = 1; i <= 12; i++) {
      const u = i / 12;
      const to: Pt = [
        (1 - u) ** 2 * (c[0] + 2) + 2 * u * (1 - u) * mid[0] + u * u * tip[0],
        (1 - u) ** 2 * (c[1] - 20) + 2 * u * (1 - u) * mid[1] + u * u * tip[1],
      ];
      ink.limb(from, to, 1.7 - u * 0.7, DUSK);
      from = to;
    }
    lantern(ink, tip, 8, true, wave);
    ink.cloth({
      top: c[1] + 20,
      bottom: foot - 3,
      edges: (t) => [c[0] - 9 - t * 2 - flow * t, c[0] + 8 + t * 2 - flow * t],
      tones: TEAM,
      torn: 5,
      seed: 6,
    });
  }

  /** The Long Dark: a cloak with the clasp done up, and nobody in it, for a very long way. */
  private nothing(ink: Ink, f: Frame): void {
    const { hip, chest, wide, foot, x, wave, flow } = f;
    const cy = Math.round(chest[1]);
    const mid = (t: number): number => lerp(chest[0], x, t);
    const half = (t: number): number => wide + 2 + t ** 1.3 * 15;
    ink.cloth({
      top: cy,
      bottom: foot,
      edges: (t) => [
        mid(t) - half(t) - flow * 3 * t + Math.sin(t * 5 + wave) * t * 1.4,
        mid(t) + half(t) - 1 - flow * 2 * t + Math.sin(t * 5 + wave + 1) * t * 1.4,
      ],
      tones: SOOT,
      torn: 0,
      seed: 5,
    });
    ink.form(
      cy + 1,
      foot,
      (t) => {
        const h = Math.min(half(t) - 4.4, 2 + t ** 0.6 * 21);
        return [mid(t) - h - flow * 2 * t, mid(t) + h - 1 - flow * 2 * t];
      },
      VOID,
    );
    farStars(ink, [x - 30, x + 30], [cy + 2, foot - 1], 'g', wave);
    // One window, still lit, at the end of it.
    ink.form(hip[1] + 2, hip[1] + 6, () => [mid(0.5) - 1.4, mid(0.5) + 1], LIGHT);
    ink.blob(mid(0.5), hip[1] + 4, 0.8, 1, ['W', 'W', 'Y']);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const t = i / 13;
        const h = Math.min(half(t) - 4.4, 2 + t ** 0.6 * 21) + 0.6;
        ink.blob(mid(t) + s * h - flow * 2 * t, lerp(cy + 1, foot - 1, t), 1.3, 1.6, s < 0 ? TEAM : FAR_TEAM);
      }
      ink.blob(chest[0] + s * (wide - 1), cy + 3, 6, 4.4, s < 0 ? IRON : FAR_IRON);
      for (const o of [-3, 1])
        ink.leaf([chest[0] + s * (wide + o), cy], [chest[0] + s * (wide + 4 + o), cy - 8], 2.6, IRON);
    }
    ink.blob(chest[0], cy + 2.6, 2.6, 2.6, LIGHT);
  }

  // ---------- hands ----------

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const pick = (near: Tones, away: Tones): Tones => (far ? away : near);
    const soot = pick(SOOT, FAR_SOOT);
    const dusk = pick(DUSK, FAR_DUSK);
    const ash = pick(ASH, FAR_ASH);
    const iron = pick(IRON, FAR_IRON);
    const violet = pick(VIOLET, FAR_VIOLET);
    const skin = pick(SKIN, FAR_SKIN);
    const wax = pick(WAX, FAR_WAX);
    const thick = {
      soot: 1.9,
      thief: 2.1,
      maw: 2.6 + star * 0.7,
      pale: star === 3 ? 2.9 : 1.6,
      dusk: 1.8,
      ashen: 2.4 + star * 0.4,
    }[body];
    const cloth: Tones = {
      soot: star === 1 ? wax : star === 2 ? ash : soot,
      thief: star === 3 ? violet : dusk,
      maw: star === 1 ? violet : dusk,
      pale: star === 2 ? pick(['W', '0', '%'], FAR_ASH) : soot,
      dusk: star === 1 ? dusk : violet,
      ashen: star === 1 ? iron : soot,
    }[body];
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    ink.blob(from[0], from[1], thick + 0.8, thick + 0.6, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(elbow, to, thick - 0.3, cloth);
    if (body === 'ashen') {
      ink.blob(from[0], from[1] - 0.4, thick + 2.2, thick + 1.2, star === 1 ? pick(STEEL, FAR_IRON) : iron);
      ink.limb(mid(0.35), mid(0.85), thick + 0.3, star === 2 ? pick(EMBER, ['2', '3', 'v']) : iron);
    } else if (body === 'dusk') {
      const [sx, sy] = [lerp(elbow[0], to[0], 0.45), Math.min(elbow[1], to[1])];
      ink.form(sy - 1, sy + 6 + star, (t) => [sx - 2.4 - t * 1.6, sx + 3 - t * 0.6], cloth);
      ink.limb([sx - 3.8, sy + 6 + star], [sx + 2.4, sy + 6 + star], 0.8, pick(LIGHT, FAR_LIGHT));
    } else if (body === 'soot' && star === 3) {
      ink.limb(mid(0.1), mid(0.9), 0.6, EMBER);
    } else if (body === 'maw' && star < 3) {
      ink.limb(mid(0.5), mid(0.85), thick + 0.4, iron);
    } else if (body !== 'maw') {
      ink.limb(
        mid(0.4),
        mid(0.8),
        thick + 0.2,
        body === 'pale' ? (star === 3 ? iron : wax) : star === 1 ? soot : pick(HIDE, ['M', 'N', 'N']),
      );
    }
    const flesh: Tones =
      body === 'pale'
        ? pick(['W', '0', '%'], FAR_ASH)
        : body === 'soot'
          ? star === 1
            ? skin
            : star === 2
              ? ash
              : soot
          : body === 'ashen'
            ? iron
            : body === 'maw' && star === 3
              ? dusk
              : body === 'thief' && star > 1
                ? soot
                : skin;
    const r = body === 'maw' ? 2 + star * 0.7 : body === 'ashen' ? 1.8 + star * 0.3 : 1.8;
    ink.blob(to[0], to[1], r, r, flesh);
  }

  /** What the other hand is for. */
  private held(ink: Ink, [x, y]: Pt, f: Frame): void {
    const { body, star } = this.k;
    const { wave } = f;
    if (body === 'soot' && star === 1) {
      // A bucket of it.
      const s = Math.sin(wave) * 0.6;
      ink.limb([x - 3 + s, y + 4], [x, y], 0.4, IRON);
      ink.limb([x + 3 + s, y + 4], [x, y], 0.4, IRON);
      ink.blob(x + s, y + 4.4, 3.8, 1.8, SOOT);
      ink.form(y + 4, y + 11, (t) => [x - 4 + t + s, x + 3.6 - t + s], IRON);
    } else if (body === 'maw' && star === 1) lantern(ink, [x, y], 7, true, wave);
    else if (body === 'maw' && star === 2) {
      // Afters.
      lantern(ink, [x - 3, y], 6, true, wave);
      lantern(ink, [x + 5, y + 2], 5, true, wave + 2);
    } else if (body === 'dusk' && star === 1) {
      ink.limb([x - 3, y], [x + 3, y], 1, LIGHT);
      candle(ink, [x, y - 0.6], 4, f.lift === 0, wave);
    } else if (body === 'dusk' && star === 2) {
      smoke(ink, [x, y - 2], 12, 2.6, -3, VIOLET, wave);
      ink.blob(x, y - 2, 1.4, 1.4, LIGHT);
    } else if (body === 'dusk' && star === 3) {
      ink.blob(x, y - 2, 2, 1.8, EMBER);
      lightAt(ink, [x, y - 3], 5, wave);
    } else if (body === 'ashen' && star < 3) {
      // A lid, off something large; it keeps the air out.
      const r = 8.4 + star * 1.6;
      ink.blob(x - 0.5, y, r, r, star === 1 ? IRON : SOOT);
      ink.blob(x - 0.5, y, r - 2, r - 2, star === 1 ? DUSK : ASH);
      if (star === 1) {
        ink.form(y - 4, y + 5, () => [x - 1.6, x + 1], WAX);
        ink.set(x - 0.5, y - 5, 'F');
        for (let i = 0; i < 3; i++) ink.set(x - 0.5 + (i % 2), y - 6 - i, '%');
      } else {
        for (const a of [0.4, 1.6, 2.9, 4.2, 5.4])
          ink.limb(
            [x - 0.5, y],
            [x - 0.5 + Math.cos(a) * (r - 2.4), y + Math.sin(a) * (r - 2.4)],
            0.5,
            EMBER,
          );
        ink.blob(x - 0.5, y, 2.4, 2.4, EMBER);
      }
    } else if (body === 'ashen') {
      // He puts it out himself.
      candle(ink, [x, y - 1], 5, f.lift === 0, wave);
    } else if (body === 'pale' && star === 3) {
      ink.limb([x, y], [x + 1, y + 9], 0.7, HIDE);
      ink.blob(x + 1, y + 10, 1.6, 2, HIDE);
    }
  }

  /** The thieves' bows: a stick; a pair of tongs; and the lamppost, strung. */
  private bow(ink: Ink, [x, y]: Pt, angle: number, draw: Pt | null, wave: number): void {
    const { star } = this.k;
    const a = (angle * Math.PI) / 180;
    // `u` runs up the bow, `v` out towards what it is aimed at.
    const at_ = (u: number, v: number): Pt => [
      x + Math.sin(a) * u + Math.cos(a) * v,
      y - Math.cos(a) * u + Math.sin(a) * v,
    ];
    const half = [14, 17, 23][star - 1] as number;
    const bend = (u: number): number => -((u / half) ** 2) * (draw ? 9 : 6);
    const tones = star === 1 ? WOOD : IRON;
    for (let u = -half; u < half; u += 2)
      ink.limb(at_(u, bend(u)), at_(u + 2, bend(u + 2)), 1.7 - Math.abs(u / half) * 0.6, tones);
    const [top, low] = [at_(half, bend(half)), at_(-half, bend(-half))];
    const pull = draw ?? at_(0, bend(half));
    ink.limb(top, pull, 0.3, ['%', '%', '%']);
    ink.limb(pull, low, 0.3, ['%', '%', '%']);
    if (draw) {
      ink.limb(draw, at_(0, 7), 0.4, ['w', 'w', 'w']);
      ink.leaf(at_(0, 5), at_(0, 11), 2.6, VIOLET);
    }
    if (star === 3) {
      lantern(ink, [top[0], top[1] - 9], 6, false, wave);
      ink.leaf(low, at_(-half - 5, bend(half)), 3, IRON);
    } else if (star === 2) for (const e of [top, low]) ink.blob(e[0], e[1], 1.5, 1.5, LIGHT);
    ink.limb(at_(-2.4, 0), at_(2.4, 0), 1.8, star === 1 ? HIDE : VIOLET);
  }

  // ---------- out ----------

  /** Clothes on the floor, and a thread of smoke. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x = this.stage.anchor.x - 2;
    const cloth: Tones = {
      soot: star === 2 ? ASH : SOOT,
      thief: star === 3 ? VIOLET : DUSK,
      maw: star === 1 ? VIOLET : DUSK,
      pale: SOOT,
      dusk: star === 2 ? VIOLET : DUSK,
      ashen: star === 2 ? ASH : SOOT,
    }[body];
    const half = 17 + star * 3 + (body === 'maw' ? 4 : 0);
    const high = 6 + star * 2 + (body === 'maw' ? 3 : 0);
    smoke(ink, [x - half * 0.4, f - high], 16 + star * 4, 3, 5, ASH, 1);
    ink.form(f - high, f, (t) => [x - half * t ** 0.6 - 3, x + half * t ** 0.7 + 3], cloth);
    for (const [u, r] of [
      [-0.6, 4],
      [-0.2, 5],
      [0.3, 4.4],
      [0.7, 3.4],
    ] as const)
      ink.blob(x + u * half, f - r + 0.6, r * 1.7, r, cloth);
    ink.leaf([x - half * 0.7, f - 3], [x + half * 0.3, f - high + 1], 5, TEAM);
    ink.limb([x - half * 0.2, f - 2], [x + half * 0.7, f - 1], 1.4, TEAM);
    if (body === 'maw' && star === 3) {
      for (let i = 0; i < 8; i++)
        ink.leaf([x - 14 + i * 4, f - high + 2], [x - 13 + i * 4, f - high - 5], 3, WAX);
      lantern(ink, [x + half - 2, f - 12], 6, false, 0);
    } else {
      // The hat is on top.
      const head: Pt = [x + 2, f - high - (body === 'maw' || body === 'pale' ? 8 : 3)];
      if (body === 'maw' || body === 'pale' || k.gear === 'snuffer')
        ink.stamp(SNUFF_FACES[k.face], Math.round(head[0]), Math.round(head[1]));
      if (k.gear !== 'smokehair' && k.gear !== 'coalhair' && k.gear !== 'ashhood')
        gearOver(ink, k.gear, head[0], head[1], 0);
      else for (const o of [0, 5, 9]) ink.blob(head[0] + o, head[1] + 3, 1.6, 1.2, EMBER);
    }
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const ink = this.canvas();
    const { w: wide, floor } = this.stage;
    if (this.k.weapon === 'bow') {
      this.bow(ink, [wide - 27, floor - 1], 270, null, 0);
      return this.add(ink, 'dropped');
    }
    if (this.k.weapon === 'gulletclaw') return [];
    const w = weaponAt(this.k.weapon, 270, null);
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: SnuffFolk, d: Drawer): Rig {
  return {
    holds: holdsOf(k),
    style: k.body === 'thief' ? 'shoot' : k.body === 'dusk' ? 'spell' : 'melee',
    hover: false,
    armBusy: true,
    shield: k.body === 'ashen' && k.star < 3,
    slashX: 62,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, sink: 1, head: [-2, 2] })),
        frame(pose('rest', { sink: 3, lean: 3, head: [2, 2] }), 2),
        frame(pose('rest', { sink: 6, lean: 4, dx: 1, head: [1, 4] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function snufffolk(k: SnuffFolk): SpriteDef {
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
      offhand: k.body === 'ashen' && k.star < 3 ? 'lid' : null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: 'unlitAsh',
        legs: 'unlitIndigo',
        garb: 'unlitIndigo',
        trim: 'unlitGlow',
        headwear: 'unlitAsh',
      },
    },
    keys: snuffKeys(k),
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
