/**
 * The Chess Court's body builder (spec 0158), drawn from joints (`joints.ts`) like the other faction kits:
 *
 *   pawn    a round head and somewhere to go
 *   rook    a wall; then a wall with a man in it; then a castle
 *   knight  a hobby horse, a carved horse, a horse's head as tall as a door
 *   bishop  the hat, the cut in the hat, and everything on the slant
 *   queen   goes where she likes
 *   royal   does not go anywhere, and everybody else sees to it
 *
 * They all stand on the turned foot of a chess piece, and get about as pieces do: picked up and put down. One idea grows
 * with the stars: the piece takes over. A first star is a person dressed as one; a second is half carved; a third is
 * the piece.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import type { CourtWeapon } from './courtArms';
import {
  checkered,
  COURT_FACES,
  crenels,
  gearBehind,
  gearOver,
  horseHead,
  turned,
  type CourtFace,
  type CourtGear,
} from './courtHeads';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { panel } from './hourHeads';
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

export interface CourtFolk {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'royal';
  /** What he is carved from; the other colour is his trim. */
  readonly side: 'ivory' | 'ebony';
  readonly weapon: CourtWeapon;
  readonly face: CourtFace;
  readonly gear: CourtGear;
  readonly skin?: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair?: string;
}

const RAMP_LETTERS: readonly (readonly [string, string])[] = [
  ['team', 'TUVX'],
  ['linen', 'WzdD'],
  ['gold', 'YGH8'],
  ['darkSteel', 'IJK7'],
  ['steel', 'st56'],
  ['wood', 'wxy'],
  ['leather', 'LMN'],
  ['crimson', 'rqu'],
  ['ember', '123'],
  ['saffron', 'abc'],
];
const DEEPER = deeper(['klm', 'hij', 'PQRS', '0%&@', ...RAMP_LETTERS.map(([, l]) => l)]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const HAIR: Tones = ['h', 'i', 'j'];
const OWN: Tones = ['P', 'Q', 'R'];
const FAR_OWN: Tones = ['Q', 'R', 'S'];
const OTHER: Tones = ['0', '%', '&'];
const FAR_OTHER: Tones = ['%', '&', '@'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LINEN: Tones = ['W', 'z', 'd'];
const FAR_LINEN: Tones = ['z', 'd', 'D'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const IRON: Tones = ['I', 'J', 'K'];
const FAR_IRON: Tones = ['J', 'K', '7'];
const STEEL: Tones = ['s', 't', '5'];
const RED: Tones = ['r', 'q', 'u'];
const FIRE: Tones = ['1', '2', '3'];
const DARK: Tones = ['F', 'F', 'F'];
const CARVED = ['P', 'Q', 'R', 'S'] as const;

function courtKeys(k: CourtFolk): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  const [own, other] = k.side === 'ivory' ? ['chessIvory', 'chessEbony'] : ['chessEbony', 'chessIvory'];
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(own, 'PQRS'),
    ...group(other, '0%&@'),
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
const THRUST: Record<Beat, Hold> = {
  rest: { main: [15, 11], off: [-9, 11], angle: 12 },
  up: { main: [6, 3], off: [-9, 9], angle: 76 },
  fwd: { main: [15, 4], off: [-9, 10], angle: 88 },
  strike: { main: [23, 6], off: [-10, 11], angle: 92 },
};
const RIDE: Record<Beat, Hold> = {
  rest: { main: [13, 9], off: [5, 9], angle: 40 },
  up: { main: [9, -7], off: [4, 8], angle: -8 },
  fwd: { main: [15, 1], off: [5, 8], angle: 66 },
  strike: { main: [19, 6], off: [6, 8], angle: 96 },
};
const HIGH: Record<Beat, Hold> = {
  rest: { main: [13, 9], off: [5, 10], angle: 2 },
  up: { main: [9, -7], off: [4, 9], angle: -16 },
  fwd: { main: [16, 0], off: [5, 9], angle: 60 },
  strike: { main: [20, 5], off: [6, 9], angle: 92 },
};
const ENTHRONED: Record<Beat, Hold> = {
  rest: { main: [25, 13], off: [-9, 11], angle: 6 },
  up: { main: [24, -3], off: [-13, 2], angle: 4 },
  fwd: { main: [25, 4], off: [-10, 7], angle: 26 },
  strike: { main: [26, 8], off: [-9, 9], angle: 52 },
};
const PRAY: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [-7, 10], angle: 8 },
  up: { main: [13, -4], off: [-12, -3], angle: 0 },
  fwd: { main: [15, 1], off: [-9, 4], angle: 26 },
  strike: { main: [18, 5], off: [-9, 7], angle: 56 },
};
const POUND: Record<Beat, Hold> = {
  rest: { main: [24, 18], off: [-22, 18], angle: 20 },
  up: { main: [19, -9], off: [-22, 8], angle: -24 },
  fwd: { main: [26, 1], off: [-22, 13], angle: 52 },
  strike: { main: [28, 13], off: [-23, 14], angle: 96 },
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
const mounted = (k: CourtFolk): boolean => k.body === 'knight' && k.star > 1;
const stageOf = (k: CourtFolk): Stage =>
  mounted(k) || (k.star === 3 && (k.body === 'rook' || k.body === 'queen' || k.body === 'royal'))
    ? SPREAD
    : k.star === 3 || (k.body === 'rook' && k.star === 2) || k.gear === 'highmitre' || k.gear === 'circlet'
      ? TALL
      : STAND;
const holdsOf = (k: CourtFolk): Record<Beat, Hold> =>
  k.body === 'rook' && k.star === 3
    ? POUND
    : {
        pawn: k.star === 2 ? THRUST : BLOW,
        rook: BLOW,
        knight: k.star === 1 ? BLOW : k.star === 2 ? RIDE : HIGH,
        bishop: PRAY,
        queen: BLOW,
        royal: k.star === 3 ? ENTHRONED : PRAY,
      }[k.body];

interface Frame {
  readonly hip: Pt;
  readonly chest: Pt;
  readonly wide: number;
  readonly waist: number;
  readonly back: number;
  /** Where he stands, and the ground under him while he is in the air. */
  readonly x: number;
  readonly foot: number;
  readonly wave: number;
  readonly flow: number;
  readonly lift: number;
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: CourtFolk) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_chess_column'] as SpritePart,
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
    const more = star - 1;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const lean = p.lean ?? 0;
    // Picked up, and put down again.
    const heavy = body === 'rook' || body === 'royal';
    const hop =
      p.gait === undefined ? 0 : Math.round(Math.abs(Math.sin((p.gait * Math.PI) / 4)) * (heavy ? 3 : 5));
    const sink = p.gait === undefined ? Math.max(0, p.sink ?? 0) : 0;
    const lift = p.main[1] < -3 ? 1 : 0;
    const rear = this.canvas();
    const under = this.canvas();
    const over = this.canvas();
    const x = this.stage.anchor.x - 1 + (p.dx ?? 0);
    const foot = floor - hop;
    const plinth = star === 3 ? 4 : 0;
    const table = {
      pawn: {
        up: 14 - Math.min(1, more) * 2,
        back: 9 + more * 2.6,
        wide: 5.8 + more * 1.4,
        waist: 5 + more * 0.8,
        neck: 10,
      },
      rook: {
        up: star === 3 ? 6 : 10,
        back: [14, 23, 32][more] as number,
        wide: [7.4, 10.4, 15][more] as number,
        waist: [7, 9.4, 14][more] as number,
        neck: star === 2 ? 13 : 10,
      },
      knight: {
        up: [15, 30, 37][more] as number,
        back: 11.6 + more * 0.8,
        wide: 5.8 + more * 0.7,
        waist: 4.6 + more * 0.4,
        neck: 10.6,
      },
      bishop: {
        up: 13 + more,
        back: 12.6 + more * 1.2,
        wide: 5 + more * 0.6,
        waist: 5.4 + more * 0.7,
        neck: 10.4,
      },
      queen: {
        up: 16 + more * 2,
        back: 11.6 + more * 0.8,
        wide: 5.2 + more * 0.3,
        waist: 3.6 + more * 0.2,
        neck: 10.8,
      },
      royal: {
        up: [12, 17, 17][more] as number,
        back: [8.6, 14, 17][more] as number,
        wide: [4.8, 6, 9][more] as number,
        waist: [4.8, 5, 9][more] as number,
        neck: 10.2,
      },
    }[body];
    const { up, back, wide, waist, neck } = table;
    // On the great piece the saddle goes well behind the ears.
    const hip: Pt = [x + lean * 0.3 - (body === 'knight' && star === 3 ? 10 : 0), foot - plinth - up + sink];
    const chest: Pt = [hip[0] + lean + 0.6, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [cx - 5 + hx, cy - neck + hy];
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.2 + (body === 'rook' ? more * 2 : 0)];
    const farSh: Pt = [chest[0] + wide - 1.4, nearSh[1]];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 11]);
    const f: Frame = { hip, chest, wide, waist, back, x, foot, wave, flow, lift };

    this.behind(rear, f);
    gearBehind(rear, k.gear, headAt[0], headAt[1], wave);
    if (star === 3) {
      turned(rear, x, foot - 4, foot, (t) => (heavy ? 17 : 12) + (t > 0.5 ? 2 : 0), CARVED);
      rear.limb([x - (heavy ? 16 : 11), foot - 4], [x + (heavy ? 16 : 11), foot - 4], 0.7, GOLD);
    }
    if (mounted(k)) this.steed(under, f, p);
    else this.trunk(under, f);
    if (mounted(k)) this.rider(under, f);

    const beneath = (px: number, py: number): string => over.get(px, py) || under.get(px, py);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const long = body === 'rook' ? 10 + more * 3 : body === 'royal' && star === 1 ? 9 : 11;
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(long, Math.max(5.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      return joint(from, to, r, r, 1);
    };
    const carry = (ink: Ink, angle: number, h: Pt): void => {
      const w = weaponAt(k.weapon, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    raise(1, (ink) => {
      carry(ink, p.angle, hand);
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
    });
    if (k.face !== 'none')
      raise(2, (ink) => {
        const bare: Tones =
          k.gear === 'greatcrown'
            ? FAR_LINEN
            : body === 'pawn' && star === 3
              ? FAR_IRON
              : body === 'knight' && star > 1
                ? FAR_OWN
                : FAR_SKIN;
        ink.limb([cx, cy + 2], [headAt[0] + 6, headAt[1] + 8], body === 'rook' ? 3 : 2, bare);
        ink.stamp(COURT_FACES[k.face], Math.round(headAt[0]), Math.round(headAt[1]));
        if (body === 'pawn') {
          // The ball sits in a collar, like every pawn's.
          turned(ink, cx, cy - 1, cy + 1, () => wide * 0.86, CARVED);
          ink.limb([cx - wide * 0.8, cy + 1.6], [cx + wide * 0.7, cy + 1.6], 0.6, GOLD);
        }
        if (body === 'rook' && star === 2) {
          // The parapet comes up to his chin.
          ink.form(cy - 1, cy + 4, () => [cx - 11.6, cx + 11], OWN);
          crenels(ink, cx - 12.4, cx + 12.4, cy - 1, 4, 4, OWN);
          ink.limb([cx - 11.6, cy + 4.4], [cx + 11, cy + 4.4], 0.9, GOLD);
        }
        gearOver(ink, k.gear, headAt[0], headAt[1], wave);
      });
    raise(1, (ink) => {
      if (body === 'queen' && star > 1) carry(ink, p.offAngle ?? 212, offHand);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
      this.held(ink, offHand, f);
    });

    // The turned foot shows wherever nothing hangs in front of it.
    const column = at('sig_chess_column', x - 7, foot - 13 - plinth);
    return [...this.add(rear, `${id}r`), column, ...this.add(under, `${id}u`), ...this.add(over, `${id}o`)];
  }

  // ---------- behind ----------

  private behind(ink: Ink, f: Frame): void {
    const { body, star } = this.k;
    const { chest, hip, wide, wave, flow, foot, x, lift } = f;
    const [cx, cy] = chest;
    const cloak = (bottom: number, out: number, tones: Tones, torn: number): void =>
      ink.cloth({
        top: cy + 1,
        bottom: Math.min(foot - 2, bottom),
        edges: (t) => [
          cx - wide - 0.6 - t * out - flow * 3.4 * t + Math.sin(t * 3.4 + wave) * t,
          cx + wide - 2 + t * out * 0.3 - flow * 2.4 * t + Math.sin(t * 3.4 + wave) * t,
        ],
        tones,
        torn,
        seed: star + 7,
      });
    if (body === 'pawn' && star > 1) cloak(foot - 3, 3 + star, TEAM, star * 2);
    if (body === 'knight' && star === 3) cloak(foot - 16, 13, TEAM, 7);
    if (body === 'knight' && star === 2) cloak(hip[1] + 4, 9, TEAM, 4);
    if (body === 'bishop' && star === 2) cloak(foot - 3, 5, OTHER, 0);
    if (body === 'bishop' && star === 3) {
      // Both diagonals, all the way to the edge of the board.
      const c: Pt = [cx - flow, cy + 3];
      const long = 27 + lift * 4;
      for (const s of [-1, 1]) {
        ink.limb([c[0] - s * long, c[1] - long], [c[0] + s * long * 0.86, c[1] + long * 0.86], 1.7, GOLD);
      }
      for (let i = 0; i < 4; i++) {
        const [sx, sy] = [i % 2 ? 1 : -1, i < 2 ? -1 : 1];
        const d = 23 + Math.sin(wave + i) * 1.6 + lift * 4;
        const q: Pt = [c[0] + sx * d, c[1] + sy * d * 0.9];
        const t = i === 0 || i === 3 ? OWN : OTHER;
        const r = 6;
        panel(
          ink,
          [
            [q[0], q[1] - r],
            [q[0] + r, q[1]],
            [q[0], q[1] + r],
            [q[0] - r, q[1]],
          ],
          (px, py) => (Math.abs(px - q[0]) + Math.abs(py - q[1]) > r - 1.6 ? 'G' : px < q[0] ? t[0] : t[1]),
        );
      }
      cloak(foot - 6, 6, RED, 0);
    }
    if (body === 'queen' && star === 1) cloak(hip[1] + 9, 3, TEAM, 4);
    if (body === 'queen' && star === 3) {
      // One for every piece she has given up. She has kept count.
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.0 - i / 6) + Math.sin(wave + i) * 0.03;
        const [r0, r1] = [17, 34 + (i % 2) * 3 + lift * 3];
        const p0: Pt = [cx - 1 - flow + Math.cos(a) * r0, cy + 1 - Math.sin(a) * r0];
        const p1: Pt = [cx - 1 - flow + Math.cos(a) * r1, cy + 1 - Math.sin(a) * r1];
        ink.leaf([lerp(p0[0], p1[0], -0.1), lerp(p0[1], p1[1], -0.1)], p1, 2.4, STEEL);
        const g: Pt = [lerp(p0[0], p1[0], 0.06), lerp(p0[1], p1[1], 0.06)];
        ink.limb(
          [g[0] - Math.sin(a) * 3, g[1] - Math.cos(a) * 3],
          [g[0] + Math.sin(a) * 3, g[1] + Math.cos(a) * 3],
          0.9,
          GOLD,
        );
      }
      cloak(foot - 3, 12, TEAM, 0);
    }
    if (body === 'queen' && star === 2) cloak(foot - 3, 6, TEAM, 0);
    if (body === 'royal' && star === 2) {
      cloak(foot - 3, 7, TEAM, 0);
      ink.limb([cx - wide - 1, cy + 2], [cx + wide - 1, cy + 2], 2.6, LINEN);
    }
    if (body === 'royal' && star === 3) {
      // He has not got up since the opening.
      const [l, r, top] = [x - 17, x + 16, cy - 20];
      ink.form(top, foot - 5, () => [l, r], OWN);
      ink.form(top + 4, foot - 8, () => [l + 4, r - 4], TEAM);
      checkered(ink, [l, r], [top, foot - 5], 'PQR', '0%&', 4);
      for (const [px, s] of [
        [l, -1],
        [r, 1],
      ] as const) {
        turned(
          ink,
          Math.round(px),
          top - 4,
          foot - 5,
          (t) => (t < 0.08 ? 1.6 + t * 20 : 2.4 + Math.sin(t * 22) * 0.6),
          ['Y', 'G', 'H', '8'],
        );
        ink.blob(px, top - 5, 3, 3, GOLD);
        ink.leaf([px, top + 2], [px + s * 5, top - 2], 2, GOLD);
      }
      panel(
        ink,
        [
          [l + 2, top],
          [x - 0.5, top - 11],
          [r - 2, top],
        ],
        (px, py) => (py > top - 2 ? 'H' : px < x ? 'Y' : 'G'),
      );
      ink.blob(x - 0.5, top - 4, 2.4, 2.6, RED);
    }
  }

  // ---------- the pieces ----------

  private trunk(ink: Ink, f: Frame): void {
    const { body, star, side } = this.k;
    const { hip, chest, wide, waist, back, foot, x, wave, flow } = f;
    const cy = Math.round(chest[1]);
    const line = (t: number): number => lerp(chest[0], hip[0], t);
    const trunk = (t: number, out = 0): Pt => {
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [line(t) - h, line(t) + h - 1];
    };
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const low = foot - (star === 3 ? 6 : 3);
    /** Hanging cloth, down to just over the turned foot. */
    const skirt = (half: number, to: number, tones: string, open: number): void =>
      ink.pleats(
        hip[1] - 1,
        Math.min(low, to),
        (u) => [
          lerp(hip[0], x, u) - half - u * open - flow * u * 1.6 + sway(u) * 0.6,
          lerp(hip[0], x, u) + half - 1 + u * open - flow * u * 1.2 + sway(u) * 0.6,
        ],
        tones,
        wave,
      );
    const belt = (r: number, t: Tones): void =>
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], r, t);
    const tabard = (half: number, to: number): void =>
      ink.form(
        cy + 1,
        to,
        (u) => [line(Math.min(1, u * 1.6)) - half - u, line(Math.min(1, u * 1.6)) + half - 1 + u],
        TEAM,
      );
    if (body === 'pawn') {
      skirt(waist + 0.4, hip[1] + 5 + star, star === 1 ? '0%&@' : star === 2 ? 'PQRS' : 'IJK7', 2);
      ink.form(
        cy,
        hip[1] + 1,
        (t) => trunk(t, Math.sin(t * 3.1) * 0.8),
        star === 1 ? OTHER : star === 2 ? OWN : IRON,
      );
      if (star === 1) {
        tabard(3, hip[1] + 7);
        ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.2, ['L', 'M', 'N']);
      } else {
        tabard(3.4, hip[1] + 5 + star);
        for (const s of [-1, 1])
          ink.limb(
            [line(0.1) + s * wide * 0.7, cy + 3],
            [line(0.9) + s * waist * 0.7, hip[1] - 1],
            0.7,
            star === 2 ? OTHER : GOLD,
          );
        belt(1.3, star === 2 ? OTHER : GOLD);
      }
      return;
    }
    if (body === 'rook' && star === 3) {
      this.castle(ink, f);
      return;
    }
    if (body === 'rook') {
      // Coursed stone, whoever is inside it.
      const half = (t: number): number =>
        lerp(wide, waist, Math.sin(t * Math.PI)) + (t > 0.86 ? (t - 0.86) * 14 : 0);
      turned(ink, Math.round(line(0.5)), cy, hip[1] + 4, half, CARVED);
      for (let y = cy + 5, i = 0; y < hip[1] + 2; y += 4, i++)
        for (let px = -14; px < 14; px++) {
          const on = ink.get(Math.round(line(0.5) + px), y);
          if (on) ink.set(line(0.5) + px, y, on === 'S' ? 'F' : 'S');
          if (on && (px + i * 4 + 40) % 8 === 0)
            for (const d of [1, 2, 3])
              if (ink.get(Math.round(line(0.5) + px), y + d)) ink.set(line(0.5) + px, y + d, 'S');
        }
      if (star === 1) {
        tabard(3.6, hip[1] + 5);
        ink.form(cy + 5, cy + 11, () => [line(0.5) - 2, line(0.5) + 1.4], OTHER);
        crenels(ink, line(0.5) - 2.4, line(0.5) + 2.6, cy + 5, 1.6, 1.2, OTHER);
      } else {
        for (const [dx, y] of [
          [-5, 9],
          [4, 9],
          [-0.5, 15],
        ] as const) {
          ink.limb([line(0.5) + dx, cy + y - 1.4], [line(0.5) + dx, cy + y + 1.6], 1, DARK);
          if (y === 15) ink.set(line(0.5) + dx, cy + y, '2');
        }
        ink.cloth({
          top: cy + 6,
          bottom: cy + 20,
          edges: () => [line(0.5) - 2.6 - 6.4, line(0.5) - 9 + 5],
          tones: TEAM,
          torn: 3,
          seed: 4,
        });
        ink.cloth({
          top: cy + 6,
          bottom: cy + 20,
          edges: () => [line(0.5) + 6, line(0.5) + 9],
          tones: FAR_TEAM,
          torn: 3,
          seed: 6,
        });
      }
      ink.limb([hip[0] - waist - 1, hip[1] + 3], [hip[0] + waist, hip[1] + 3], 1.1, GOLD);
      return;
    }
    if (body === 'knight') {
      // He is wearing the horse. He would rather it were not mentioned.
      ink.form(cy, hip[1] + 1, (t) => trunk(t), OWN);
      tabard(2.6, hip[1]);
      ink.limb([chest[0] - wide * 0.8, cy + 1], [chest[0] + wide * 0.7, cy + 1], 1.4, OTHER);
      const bob = Math.sin(wave) * 0.8;
      ink.leaf([hip[0] - 10, hip[1] + 2], [hip[0] - 18 - flow * 2, hip[1] + 11 + bob], 3.4, OTHER);
      ink.pleats(
        hip[1] + 1,
        low - 1,
        (u) => [hip[0] - 11 - u * 1.6 - flow * u, hip[0] + 11 + u * 1.6 - flow * u * 0.6],
        'TUVX',
        wave,
      );
      checkered(ink, [hip[0] - 16, hip[0] + 16], [low - 7, low], 'TUVX', 'PQRS', 4);
      ink.blob(hip[0], hip[1] + 1.4, 11.6, 3, OWN);
      ink.limb([hip[0] - 5, hip[1] + 0.4], [hip[0] + 4, hip[1] + 0.4], 1.6, ['L', 'M', 'N']);
      horseHead(ink, [hip[0] + 11.4, hip[1] + 5 + bob * 0.5], 19, 0.1, ['W', 'F', 'F'], OTHER);
      ink.limb([hip[0] + 17, hip[1] - 4.6 + bob * 0.5], [hip[0] + 4, hip[1] - 1], 0.5, GOLD);
      return;
    }
    if (body === 'bishop') {
      const robe = star === 1 ? '0%&@' : star === 2 ? 'PQRS' : 'rquu';
      skirt(waist, low, robe, 3 + star);
      ink.form(
        cy,
        hip[1] + 1,
        (t) => trunk(t, Math.sin(t * 3.1) * 0.6),
        star === 1 ? OTHER : star === 2 ? OWN : RED,
      );
      if (star === 3) checkered(ink, [hip[0] - 20, hip[0] + 18], [low - 11, low], 'rqu', '0%&', 4);
      // Everything he owns is cut on the slant.
      ink.limb([chest[0] - wide + 0.6, cy + 1.6], [hip[0] + waist - 1.4, hip[1] + 1], 2.1, TEAM);
      ink.leaf(
        [hip[0] + waist - 2, hip[1]],
        [hip[0] + waist + 2 - flow * 2, low - 1 + sway(1) * 0.4],
        2.6,
        TEAM,
      );
      if (star > 1) ink.limb([chest[0] + wide - 1.6, cy + 1.6], [hip[0] - waist + 1, hip[1] + 1], 1.4, GOLD);
      ink.form(
        cy,
        cy + 4,
        (t) => [chest[0] - wide - 0.6 + t * 2, chest[0] + wide - 0.4 - t * 2],
        star === 1 ? OWN : star === 2 ? GOLD : LINEN,
      );
      ink.blob(line(0.5), cy + 7.6, 1.8, 2.2, GOLD);
      ink.limb([hip[0] - waist - 3, low], [hip[0] + waist + 2, low], 0.8, star === 1 ? OWN : GOLD);
      return;
    }
    if (body === 'queen') {
      if (star === 1) {
        skirt(waist + 1, hip[1] + 9, 'PQRS', 5);
        for (const s of [-1, 0, 1])
          ink.leaf([hip[0] + s * 3.4, hip[1]], [hip[0] + s * 7 - flow, hip[1] + 9], 3, s ? OWN : TEAM);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), OWN);
        ink.limb([line(0.2) - 3, cy + 3], [line(0.2) + 2, cy + 3], 1.2, OTHER);
        belt(1, GOLD);
        return;
      }
      // A gown with the board in it, and room to move.
      const open = star === 2 ? 8 : 14;
      ink.form(
        hip[1] - 1,
        low,
        (u) => {
          const h = waist + Math.sin(u * 1.57) * open;
          const mid = lerp(hip[0], x, u) - flow * u * 1.6 + sway(u) * 0.6;
          return [mid - h, mid + h - 1];
        },
        OWN,
      );
      checkered(
        ink,
        [hip[0] - 26, hip[0] + 24],
        [hip[1] + 5, low],
        'PQR',
        '0%&',
        star === 2 ? 4 : 5,
        Math.round(flow),
      );
      ink.form(
        hip[1],
        low,
        (u) => [
          lerp(hip[0], x, u) - 1.6 - u * (star + 1) - flow * u,
          lerp(hip[0], x, u) + 0.8 + u * (star + 1) - flow * u,
        ],
        star === 2 ? TEAM : GOLD,
      );
      if (star === 3)
        ink.form(
          hip[1] + 1,
          low - 1,
          (u) => [lerp(hip[0], x, u) - 0.6 - u * 3 - flow * u, lerp(hip[0], x, u) - 0.2 + u * 3 - flow * u],
          TEAM,
        );
      ink.limb([x - waist - open - flow, low], [x + waist + open - 1 - flow, low], 0.9, GOLD);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 2 ? OWN : OTHER);
      for (let i = 0; i < 3; i++)
        ink.limb([line(0.4) - 1.4, cy + 4 + i * 2.6], [line(0.4) + 1.4, cy + 5 + i * 2.6], 0.4, GOLD);
      ink.form(
        cy,
        cy + 2.6,
        (t) => [chest[0] - wide + t, chest[0] + wide - 1 - t],
        star === 2 ? OTHER : GOLD,
      );
      belt(1, GOLD);
      return;
    }
    // Royalty.
    if (star === 1) {
      // His feet do not reach.
      ink.blob(hip[0], hip[1] + 2.4, 9.4, 3, TEAM);
      for (const s of [-1, 1]) ink.blob(hip[0] + s * 9, hip[1] + 2.6, 1.5, 1.8, GOLD);
      for (const s of [1, -1]) {
        const swing = Math.sin(wave + s) * 1.4;
        ink.limb(
          [hip[0] + s * 2, hip[1] + 1],
          [hip[0] + 5 + s * 1.6, hip[1] + 1.6],
          2,
          s > 0 ? FAR_LINEN : LINEN,
        );
        ink.limb(
          [hip[0] + 5 + s * 1.6, hip[1] + 1.6],
          [hip[0] + 5.6 + s * 1.6 + swing, hip[1] + 7.6],
          1.6,
          s > 0 ? FAR_LINEN : LINEN,
        );
        ink.limb(
          [hip[0] + 5.4 + s * 1.6 + swing, hip[1] + 8],
          [hip[0] + 8 + s * 1.6 + swing, hip[1] + 8],
          1.2,
          IRON,
        );
      }
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3) * 0.7), OWN);
      ink.limb([chest[0] - wide + 0.6, cy + 1.4], [hip[0] + waist - 1.4, hip[1] - 1], 1.6, TEAM);
      ink.form(cy, cy + 3, (t) => [chest[0] - wide - 1 + t, chest[0] + wide - t], LINEN);
      return;
    }
    if (star === 2) {
      skirt(waist, low, 'PQRS', 4);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), OWN);
      ink.form(
        cy + 1,
        low - 1,
        (u) => [line(Math.min(1, u * 2)) - 0.8 - u * 1.4, line(Math.min(1, u * 2)) + 0.4 + u * 1.4],
        GOLD,
      );
      ink.limb([chest[0] - wide + 0.6, cy + 2], [hip[0] + waist - 1.4, hip[1] - 1], 1.8, TEAM);
      for (let i = 0; i <= 8; i++)
        ink.blob(chest[0] - 5 + i * 1.2, cy + 2 + Math.sin((i / 8) * Math.PI) * 5, 0.9, 0.9, GOLD);
      ink.limb([x - 9 - flow, low], [x + 8 - flow, low], 0.8, GOLD);
      belt(1.1, OTHER);
      return;
    }
    // Knees, under a great deal of king.
    ink.form(hip[1] - 2, low, (u) => [x - 11 - Math.sin(u * 2) * 3, x + 11 + Math.sin(u * 2) * 3], OWN);
    ink.form(hip[1], low, (u) => [x - 3.4 - u, x + 3 + u], TEAM);
    for (const s of [-1, 1]) {
      ink.blob(x + s * 7, hip[1] + 2, 5, 3.6, s < 0 ? OWN : FAR_OWN);
      ink.limb([x + s * 6, low], [x + s * 9.6, low], 1.8, GOLD);
    }
    ink.form(cy, hip[1] + 2, (t) => trunk(t, Math.sin(t * 3) * 1.6), OWN);
    ink.form(cy + 3, hip[1] + 1, (t) => [line(t) - 4, line(t) + 3.4], GOLD);
    ink.form(cy, cy + back * 0.42, (t) => [chest[0] - wide - 2 + t * 3, chest[0] + wide + 1 - t * 3], LINEN);
    for (const [dx, dy] of [
      [-8, 2],
      [-4, 5],
      [5, 4],
      [8, 1.6],
      [0.4, 6.4],
    ] as const)
      ink.leaf([chest[0] + dx, cy + dy], [chest[0] + dx, cy + dy + 2.6], 0.9, DARK);
    const beard: Pt = [chest[0] + 0.4, cy - 1];
    ink.form(
      beard[1],
      beard[1] + 13,
      (t) => [
        beard[0] - 5.4 * (1 - t ** 1.6) + Math.sin(wave + t * 3) * t,
        beard[0] + 5 * (1 - t ** 1.6) + Math.sin(wave + t * 3) * t,
      ],
      HAIR,
    );
    ink.limb([x - 11, hip[1] + 1], [x + 10, hip[1] + 1], 1.2, side === 'ebony' ? GOLD : OTHER);
  }

  /** Three towers and a gate, and it is looking at you. */
  private castle(ink: Ink, f: Frame): void {
    const { hip, chest, foot, wave, x } = f;
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const low = foot - 5;
    const flag = (px: number, py: number, s: number): void => {
      ink.limb([px, py], [px, py - 10], 0.5, ['w', 'x', 'y']);
      ink.leaf([px, py - 8], [px - 10, py - 7 + Math.sin(wave * 1.4 + s) * 1.4], 3, TEAM);
    };
    flag(cx - 15, cy + 1, 0);
    flag(cx + 14, cy + 1, 1);
    flag(cx, cy - 15, 2);
    // The keep, then a turret either side of it.
    turned(ink, cx, cy - 8, low, () => 11, CARVED);
    ink.form(cy - 11, cy - 7, () => [cx - 13, cx + 12], OWN);
    crenels(ink, cx - 13.4, cx + 13.4, cy - 11, 4.4, 5, OWN);
    for (const s of [1, -1]) {
      const tx = cx + s * 14.4;
      turned(ink, Math.round(tx), cy + 4, low, (t) => 5.6 + t * 1.4, s < 0 ? CARVED : ['Q', 'Q', 'R', 'S']);
      ink.form(cy + 1, cy + 5, () => [tx - 7.4, tx + 6.8], s < 0 ? OWN : FAR_OWN);
      crenels(ink, tx - 7.6, tx + 7.6, cy + 1, 3.6, 3, s < 0 ? OWN : FAR_OWN);
      ink.limb([tx - 7, cy + 5.6], [tx + 6.6, cy + 5.6], 0.7, GOLD);
      ink.limb([tx, cy + 18], [tx, cy + 22], 1, DARK);
    }
    ink.each((px, py, ch) => (ch === 'W' ? ink.set(px, py, 'P') : undefined));
    for (let y = cy - 4, i = 0; y < low; y += 5, i++)
      for (let px = -24; px < 24; px++) {
        const on = ink.get(cx + px, y);
        if ('PQR'.includes(on || '!') && (px * 7 + i * 13 + 400) % 11 < 7) ink.set(cx + px, y, 'S');
      }
    ink.limb([cx - 12, cy - 6.4], [cx + 11.4, cy - 6.4], 0.9, GOLD);
    // Two lit windows. A frown, in lead.
    for (const s of [-1, 1]) {
      ink.blob(cx + s * 5, cy + 1.6, 2.8, 2.6, DARK);
      ink.blob(cx + s * 5, cy + 2, 1.7, 1.6, FIRE);
      ink.limb([cx + s * 8, cy - 2.6], [cx + s * 2, cy - 0.4], 1, DARK);
    }
    // The gate.
    ink.form(
      cy + 8,
      low,
      (t) => [cx - 7 * Math.min(1, 0.5 + t * 2), cx + 6.4 * Math.min(1, 0.5 + t * 2)],
      GOLD,
    );
    ink.form(
      cy + 10,
      low,
      (t) => [cx - 5.4 * Math.min(1, 0.5 + t * 2), cx + 4.8 * Math.min(1, 0.5 + t * 2)],
      DARK,
    );
    const drop = cy + 19 + Math.sin(wave) * 0.8;
    for (const o of [-4, -1.4, 1.2, 3.8]) ink.leaf([cx + o, cy + 10], [cx + o, drop + 2], 1, IRON);
    ink.limb([cx - 4.6, cy + 14], [cx + 4, cy + 14], 0.5, IRON);
    ink.limb([x - 20, low], [x + 19, low], 1.2, GOLD);
    ink.cloth({
      top: hip[1] - 1,
      bottom: low - 1,
      edges: () => [cx - 18, cx - 11],
      tones: TEAM,
      torn: 2,
      seed: 4,
    });
    ink.cloth({
      top: hip[1] - 1,
      bottom: low - 1,
      edges: () => [cx + 11, cx + 17],
      tones: FAR_TEAM,
      torn: 2,
      seed: 5,
    });
  }

  /** What the knight is on. */
  private steed(ink: Ink, f: Frame, p: Pose): void {
    const { star } = this.k;
    const { hip, foot, x, wave, flow } = f;
    if (star === 2) {
      // Carved in one piece, at the top of a leap, and pegged there.
      const rock = p.gait === undefined ? Math.sin(wave) * 0.03 : Math.sin((p.gait * Math.PI) / 4) * 0.16;
      const c: Pt = [x, foot - 22];
      const at_ = (u: number, v: number): Pt => [
        c[0] + u * Math.cos(rock) - v * Math.sin(rock),
        c[1] + u * Math.sin(rock) + v * Math.cos(rock),
      ];
      for (const [u, v, ku, kv, fu, fv, far] of [
        [12, 4, 21, 5, 19, 14, true],
        [-13, 4, -18, 11, -25, 14, true],
        [11, 5, 18, 9, 14, 16, false],
        [-14, 5, -20, 13, -27, 18, false],
      ] as const) {
        const t = far ? FAR_OWN : OWN;
        ink.limb(at_(u, v), at_(ku, kv), 3.4, t);
        ink.limb(at_(ku, kv), at_(fu, fv), 2.1, t);
        ink.limb(at_(fu, fv), at_(fu + (u > 0 ? -2 : 1), fv + 2), 2, far ? FAR_GOLD : GOLD);
      }
      ink.leaf(at_(-17, -3), at_(-32 - flow * 2, 6 + Math.sin(wave) * 2), 5, OTHER);
      ink.blob(at_(-9, 0)[0], at_(-9, 0)[1], 11, 8, OWN);
      ink.blob(at_(8, 0)[0], at_(8, 0)[1], 10, 7.6, OWN);
      ink.limb(at_(-10, -1), at_(9, -1), 6.6, OWN);
      ink.limb(at_(-14, -5), at_(-7, -6), 0.8, LINEN);
      horseHead(ink, at_(15, 4), 30, rock + 0.12, ['W', 'F', 'F'], OTHER);
      ink.limb(at_(20, -9), at_(24, -15), 0.7, GOLD);
      ink.limb(at_(24, -14), at_(5, -9), 0.5, GOLD);
      ink.pleats(
        at_(0, -8)[1],
        at_(0, 8)[1],
        (t) => [at_(-9, 0)[0] - t * 2, at_(7, 0)[0] + t * 2],
        'TUVX',
        wave,
      );
      checkered(ink, [x - 13, x + 12], [at_(0, 5)[1], at_(0, 9)[1]], 'TUVX', '0%&@', 3);
      ink.limb(at_(-7, -8.4), at_(6, -8.4), 1.6, ['L', 'M', 'N']);
      return;
    }
    // The piece itself. Something in there is still breathing.
    const bob = Math.sin(wave) * 0.5;
    turned(ink, x, foot - 20, foot - 5, (t) => 10 + Math.sin(t * 3.1) * -2 + t * 5, CARVED);
    ink.limb([x - 13, foot - 6], [x + 12, foot - 6], 1.3, GOLD);
    ink.limb([x - 9, foot - 19], [x + 9, foot - 19], 1.3, GOLD);
    horseHead(ink, [x + 9, foot - 18 + bob], 50, 0.04, FIRE, RED);
    for (const [u, v] of [
      [-10, -9],
      [-9, -17],
      [-6, -25],
    ] as const)
      ink.limb([x + 9 + u, foot - 18 + v + bob], [x + 9 + u + 13, foot - 18 + v + 4 + bob], 0.8, GOLD);
    ink.limb([x + 21, foot - 42 + bob], [x + 29, foot - 36 + bob], 0.9, GOLD);
    ink.limb([x + 24, foot - 39 + bob], [hip[0] + 6, hip[1] - 2], 0.6, GOLD);
    // The saddle goes on at the shoulder.
    ink.blob(hip[0] - 5, hip[1] + 4, 8, 4, ['L', 'M', 'N']);
    ink.pleats(hip[1] + 3, hip[1] + 15, (t) => [hip[0] - 13 - t, hip[0] + 1 - t], 'TUVX', wave);
  }

  /** Whoever is on it. */
  private rider(ink: Ink, f: Frame): void {
    const { star } = this.k;
    const { hip, chest, wide, waist } = f;
    const seat = star === 3 ? -4 : 0;
    const knee: Pt = [hip[0] + 5 + seat, hip[1] + 6];
    ink.limb([hip[0] + seat * 0.5, hip[1] + 1], knee, 2.8, OWN);
    ink.limb(knee, [hip[0] + 2 + seat, hip[1] + 14], 2.1, OWN);
    ink.limb([hip[0] + 1.6 + seat, hip[1] + 15], [hip[0] + 6 + seat, hip[1] + 15], 1.5, GOLD);
    ink.blob(knee[0], knee[1], 2.6, 2.4, star === 3 ? GOLD : OTHER);
    const cy = Math.round(chest[1]);
    const line = (t: number): number => lerp(chest[0], hip[0] + seat * 0.4, t);
    ink.form(
      cy,
      hip[1] + 3,
      (t) => {
        const h = lerp(wide, waist, t ** 0.8) + Math.sin(t * 3.1) * 0.6;
        return [line(t) - h, line(t) + h - 1];
      },
      OWN,
    );
    ink.form(cy + 2, hip[1] + 2, (t) => [line(t) - 3, line(t) + 2.4], TEAM);
    ink.blob(line(0.4), cy + 6, 1.7, 1.9, GOLD);
    ink.limb(
      [line(1) - waist, hip[1] + 1],
      [line(1) + waist - 1, hip[1] + 1],
      1.2,
      star === 3 ? GOLD : OTHER,
    );
  }

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const pick = (near: Tones, away: Tones): Tones => (far ? away : near);
    const thick = {
      pawn: 2.2 + star * 0.4,
      rook: 2.4 + star * 0.9,
      knight: 2.3,
      bishop: 2.1,
      queen: 1.8,
      royal: star === 3 ? 3 : 2,
    }[body];
    const own = pick(OWN, FAR_OWN);
    const other = pick(OTHER, FAR_OTHER);
    const cloth: Tones =
      body === 'pawn'
        ? star === 1
          ? other
          : star === 2
            ? own
            : pick(IRON, FAR_IRON)
        : body === 'bishop'
          ? star === 1
            ? other
            : star === 2
              ? own
              : pick(RED, ['q', 'u', 'u'])
          : body === 'queen' && star === 3
            ? other
            : own;
    const skin = pick(SKIN, FAR_SKIN);
    const flesh: Tones =
      body === 'pawn' && star === 3
        ? pick(IRON, FAR_IRON)
        : body === 'rook'
          ? star === 1
            ? skin
            : own
          : body === 'knight'
            ? star === 1
              ? skin
              : pick(IRON, FAR_IRON)
            : body === 'queen'
              ? pick(LINEN, FAR_LINEN)
              : body === 'royal' && star > 1
                ? pick(LINEN, FAR_LINEN)
                : skin;
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    ink.blob(from[0], from[1], thick + 0.8, thick + 0.6, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(elbow, to, thick - 0.3, cloth);
    if (body === 'rook' && star > 1) {
      // Blocks, on a rope, more or less.
      ink.limb(mid(-0.1), mid(0.1), thick + 0.7, pick(GOLD, FAR_GOLD));
      ink.limb(mid(0.3), mid(0.8), thick + 0.8, cloth);
      ink.form(to[1] - thick - 1, to[1] + thick + 1, () => [to[0] - thick - 1.4, to[0] + thick + 1], own);
      ink.limb([to[0] - thick, to[1]], [to[0] + thick, to[1]], 0.4, ['S', 'S', 'S']);
      return;
    }
    if (body === 'bishop' || body === 'royal') {
      const [sx, sy] = [lerp(elbow[0], to[0], 0.45), Math.min(elbow[1], to[1])];
      ink.form(sy - 1, sy + 4 + star, (t) => [sx - 2.4 - t * 1.2, sx + 3 - t * 0.6], cloth);
      ink.limb(
        [sx - 3.4, sy + 4 + star],
        [sx + 2.4, sy + 4 + star],
        0.8,
        body === 'royal' ? pick(LINEN, FAR_LINEN) : star === 1 ? own : pick(GOLD, FAR_GOLD),
      );
    } else if (body === 'queen') {
      ink.limb(mid(0.05), mid(1), thick - 0.2, flesh);
      ink.limb(mid(0), mid(0.08), thick + 0.5, pick(GOLD, FAR_GOLD));
      ink.blob(from[0], from[1] - 0.6, thick + 1.6, thick + 0.8, star === 2 ? other : pick(GOLD, FAR_GOLD));
    } else {
      ink.blob(
        from[0],
        from[1] - 0.4,
        thick + 1.6,
        thick + 0.8,
        body === 'pawn' && star === 1 ? own : star === 3 ? pick(GOLD, FAR_GOLD) : own,
      );
      ink.limb(
        mid(0.4),
        mid(0.8),
        thick,
        body === 'pawn' && star === 1 ? pick(['L', 'M', 'N'], ['M', 'N', 'N']) : other,
      );
    }
    const r = {
      pawn: 1.8 + star * 0.3,
      rook: 2.2,
      knight: 1.9,
      bishop: 1.8,
      queen: 1.6,
      royal: star === 3 ? 2.4 : 1.7,
    }[body];
    ink.blob(to[0], to[1], r, r, flesh);
  }

  /** What the other hand is for. */
  private held(ink: Ink, [x, y]: Pt, f: Frame): void {
    const { body, star } = this.k;
    const board = (w: number, h: number, size: number): void => {
      ink.form(y - h, y + h, () => [x - w, x + w - 1], OWN);
      checkered(ink, [x - w + 1, x + w - 2], [y - h + 1, y + h - 1], 'PQR', '0%&', size);
      for (const s of [-1, 1]) {
        ink.limb([x - w, y + s * h], [x + w - 1, y + s * h], 0.8, GOLD);
        ink.limb(
          [x + s * w - (s > 0 ? 1 : 0), y - h],
          [x + s * w - (s > 0 ? 1 : 0), y + h],
          0.6,
          s < 0 ? GOLD : FAR_GOLD,
        );
      }
    };
    if (body === 'pawn' && star === 1) board(6, 6, 3);
    else if (body === 'pawn' && star === 2) {
      board(7, 12, 4);
      ink.blob(x - 0.5, y, 3.4, 3.4, TEAM);
      ink.blob(x - 0.5, y, 1.3, 1.3, GOLD);
    } else if (body === 'rook' && star === 1) {
      // A piece of wall. There is a gap in one somewhere.
      ink.form(y - 9, y + 11, () => [x - 7.4, x + 6], OWN);
      crenels(ink, x - 7.6, x + 7, y - 9, 3.4, 3, OWN);
      for (const [i, o] of [-5, -1, 3, 7].entries()) {
        ink.limb([x - 7, y + o], [x + 6, y + o], 0.4, ['S', 'S', 'S']);
        for (const d of [-4, 2])
          ink.limb([x + d + (i % 2) * 3, y + o], [x + d + (i % 2) * 3, y + o + 3], 0.4, ['S', 'S', 'S']);
      }
      ink.form(y - 3, y + 5, (t) => [x - 3.6 + t * 1.6, x + 2.4 - t * 1.6], TEAM);
      ink.limb([x - 7.4, y + 11], [x + 6, y + 11], 0.9, GOLD);
    } else if (body === 'bishop') {
      if (star === 1) return;
      ink.form(y - 6, y + 5, () => [x - 5, x + 4], LINEN);
      ink.form(y - 7, y + 4, () => [x - 6, x + 3], star === 2 ? RED : GOLD);
      if (star === 3) checkered(ink, [x - 5, x + 2], [y - 6, y + 3], 'YGH', '0%&', 3);
      else ink.limb([x - 4, y + 2], [x + 1.6, y - 5], 0.8, GOLD);
    } else if (body === 'royal' && star === 2) {
      // Not his. He is only holding it.
      ink.blob(x, y - 1.6, 6.4, 2.4, RED);
      ink.form(y - 6, y - 3, () => [x - 4, x + 3.4], GOLD);
      for (const o of [-4, -0.3, 3.4]) {
        ink.leaf([x + o, y - 5], [x + o * 1.3, y - 10 + Math.sin(f.wave) * 0.3], 1.4, GOLD);
        ink.set(x + o * 1.3, y - 10, 'W');
      }
      ink.set(x, y - 4, 'r');
    } else if (body === 'royal' && star === 3) {
      ink.blob(x, y - 4.6, 4.6, 4.6, GOLD);
      ink.limb([x - 4, y - 4.6], [x + 4, y - 4.6], 0.8, OTHER);
      ink.limb([x, y - 13], [x, y - 9], 0.7, GOLD);
      ink.limb([x - 2, y - 11.4], [x + 2, y - 11.4], 0.7, GOLD);
    }
  }

  // ---------- off the board ----------

  /** A captured piece lies on its side. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x = this.stage.anchor.x - 24;
    const r = body === 'rook' ? 6 + star * 1.6 : 4.6 + star * 0.8;
    /** The profile of the piece from its foot (0) to its neck (1), laid along the ground. */
    const long = body === 'rook' ? 26 + star * 6 : 27 + star * 3;
    const own: Tones = body === 'pawn' && star === 3 ? IRON : body === 'bishop' && star === 3 ? RED : OWN;
    for (let i = 0; i <= long; i++) {
      const u = i / long;
      const h =
        u < 0.1
          ? r + 1.6
          : u < 0.16
            ? r - 0.4
            : u < 0.44
              ? lerp(r * 0.62, r * 0.5, (u - 0.16) / 0.28)
              : lerp(r * 0.62, r * 0.9, (u - 0.44) / 0.56);
      for (let j = 0; j <= h * 2; j++) {
        const v = j / (h * 2);
        ink.set(x + i, f - j, u > 0.1 && u < 0.14 ? 'G' : v > 0.8 ? own[0] : v > 0.35 ? own[1] : own[2]);
      }
    }
    checkered(ink, [x + long * 0.5, x + long - 3], [f - r * 2, f], own.join(''), '0%&', 4);
    ink.limb([x + long * 0.46, f - r * 1.2], [x + long * 0.56, f - 1], 2.3, TEAM);
    ink.limb([x + long * 0.56, f - r * 1.1], [x + long * 0.8, f - r * 1.3], 1.5, TEAM);
    if (body === 'rook' && star === 3) {
      crenels(ink, x + long - 6, x + long + 6, f - r * 2 + 2, 4, 3, OWN);
      for (const o of [0, 9, 15])
        ink.form(f - 4, f, () => [x + long + o, x + long + o + 5], o === 9 ? FAR_OWN : OWN);
      return this.add(ink, 'fallen');
    }
    if (mounted(k)) horseHead(ink, [x + long + 6, f - 1], 20 + star * 4, 0.9, DARK, star === 3 ? RED : OTHER);
    const head = new Ink(120, 120, 118);
    gearBehind(head, k.gear, 50, 60, 0);
    head.stamp(COURT_FACES[k.face], 50, 60);
    gearOver(head, k.gear, 50, 60, 0);
    head.each((px, py, ch) => {
      if (py > 71 || py < 44 || px < 48) return;
      ink.set(x + long - 1 + (70 - py), Math.min(f, f + 1 - Math.max(0, px - 51)), ch);
    });
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const ink = this.canvas();
    const w = weaponAt(this.k.weapon, 270, null);
    const { w: wide, floor } = this.stage;
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: CourtFolk, d: Drawer): Rig {
  const shield = k.star < 3 && (k.body === 'pawn' || (k.body === 'rook' && k.star === 1));
  return {
    holds: holdsOf(k),
    style: k.body === 'bishop' || k.body === 'royal' ? 'spell' : 'melee',
    hover: false,
    armBusy: k.body !== 'rook' || k.star === 1,
    shield,
    slashX: 62,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, sink: 1, head: [-2, 2] })),
        frame(pose('rest', { sink: 3, lean: 3, head: [2, 2] }), 2),
        frame(pose('rest', { sink: 5, lean: 5, dx: 2, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function courtfolk(k: CourtFolk): SpriteDef {
  const s = stageOf(k);
  const lazy = drawnOnce(1, { w: s.w, h: s.h }, s.anchor, () => {
    const drawer = new Drawer(k);
    const anims = jointAnims(rigOf(k, drawer));
    return { anims, parts: [...drawer.parts.values()] };
  });
  const faction = factionOf(k.unit);
  const [own, other] = k.side === 'ivory' ? ['chessIvory', 'chessEbony'] : ['chessEbony', 'chessIvory'];
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.star < 3 && k.body === 'pawn' ? 'board' : null,
      back: null,
      // Carved, not ridden: horseback is the Oathbound's (`FACTION_LOOKS`).
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: own,
        legs: own,
        garb: own,
        trim: other,
        headwear: own,
      },
    },
    keys: courtKeys(k),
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
