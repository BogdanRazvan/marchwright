/**
 * The Grand Carnival's body builder (spec 0151), drawn from joints (`joints.ts`) like the other faction kits.
 * One body to a line:
 *
 *   clown    baggy motley and shoes too long for him, knives in the air; on a wheel, then on a ball
 *   strong   a chest like a barrel on legs like pegs, more iron with each star
 *   flyer    long legs and a stiff little skirt; on a trapeze hung from balloons, then on a falling star
 *   fire     bare to the waist, breeches like two sails, something alight in each hand
 *   tamer    drill jacket, tall boots, a whip that never stops moving
 *   master   a tailcoat to the calves and a hat to match; the last has brought his stage with him
 *
 * One idea grows with the stars: the show. A first star has its props, a second is dressed in gold, and a third
 * has the whole act, lights and all. Everyone wears the ruff.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import type { CarnivalWeapon } from './carnivalArms';
import { CARNIVAL_FACES, CARNIVAL_GEAR, type CarnivalFace, type CarnivalGear } from './carnivalHeads';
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

export interface CarnivalUnit {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'clown' | 'strong' | 'flyer' | 'fire' | 'tamer' | 'master';
  readonly weapon: CarnivalWeapon;
  readonly offhand?: CarnivalWeapon;
  readonly style: 'melee' | 'throw' | 'spell';
  readonly face: CarnivalFace;
  readonly gear: CarnivalGear;
  readonly skin: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair: string;
}

export const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'TUVX',
  'YGHI',
  'WzdD',
  'nef',
  'abc',
  '5678',
  'wxy',
  'LMN',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const ROSE: Tones = ['P', 'Q', 'R'];
const FAR_ROSE: Tones = ['Q', 'R', 'S'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
export const GOLD: Tones = ['Y', 'G', 'H'];
const WHITE: Tones = ['W', 'z', 'd'];
const FAR_WHITE: Tones = ['z', 'd', 'D'];
const BLACK: Tones = ['n', 'e', 'f'];
const FAR_BLACK: Tones = ['e', 'f', 'f'];
const FIRE: Tones = ['a', 'b', 'c'];
const WOOD: Tones = ['w', 'x', 'y'];
const IRON: Tones = ['5', '6', '7'];
const LEATHER: Tones = ['L', 'M', 'N'];
const ROPE: Tones = ['z', 'd', 'D'];

export function carnivalKeys(unit: string, skin = 'skinLight', hair = 'hairDark'): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(skin, 'klm'),
    ...group(hair, 'hij'),
    ...group('circus', 'PQRS'),
    ...group('team', 'TUVX'),
    ...group('gold', 'YGHI'),
    ...group('linen', 'WzdD'),
    ...group('night', 'nef'),
    ...group('ember', 'abc'),
    ...group('darkSteel', '5678'),
    ...group('steel', 'st'),
    ...group('wood', 'wxy'),
    ...group('leather', 'LMN'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

// ---------- how each body holds what it holds ----------

const JUGGLE: Record<Beat, Hold> = {
  rest: { main: [13, 9], off: [-12, 9], angle: 24 },
  up: { main: [-6, -3], off: [13, 2], angle: 76 },
  fwd: { main: [10, -6], off: [6, 10], angle: 82 },
  strike: { main: [17, 5], off: [-10, 8], angle: 100 },
};
const CURL: Record<Beat, Hold> = {
  rest: { main: [16, 16], off: [-16, -5], angle: 90 },
  up: { main: [12, -10], off: [-16, 4], angle: 80 },
  fwd: { main: [21, -1], off: [-15, 6], angle: 96 },
  strike: { main: [22, 12], off: [-12, 12], angle: 108 },
};
const PRESS: Record<Beat, Hold> = {
  rest: { main: [12, 9], off: [-12, 9], angle: 90 },
  up: { main: [12, -14], off: [-10, -14], angle: 90 },
  fwd: { main: [18, -4], off: [-1, -4], angle: 94 },
  strike: { main: [19, 12], off: [1, 10], angle: 98 },
};
const OVERHEAD: Record<Beat, Hold> = {
  rest: { main: [14, -21], off: [-14, -21], angle: 90 },
  up: { main: [13, -25], off: [-15, -24], angle: 86 },
  fwd: { main: [20, -12], off: [-6, -14], angle: 94 },
  strike: { main: [22, 12], off: [0, 8], angle: 100 },
};
const DANCE: Record<Beat, Hold> = {
  rest: { main: [13, 6], off: [-12, -3], angle: 58, offAngle: -24 },
  up: { main: [8, -10], off: [-12, 2], angle: -18, offAngle: -50 },
  fwd: { main: [15, -2], off: [-13, 1], angle: 66, offAngle: -40 },
  strike: { main: [17, 5], off: [-13, -2], angle: 94, offAngle: -64 },
};
const BLAZE: Record<Beat, Hold> = {
  rest: { main: [14, 5], off: [-13, 5], angle: 12, offAngle: -14 },
  up: { main: [11, -9], off: [-12, -7], angle: 4, offAngle: -8 },
  fwd: { main: [15, -2], off: [-13, 1], angle: 26, offAngle: -26 },
  strike: { main: [17, 9], off: [-13, 3], angle: 62, offAngle: -44 },
};
const CRACK: Record<Beat, Hold> = {
  rest: { main: [14, 9], off: [-13, 6], angle: 62, offAngle: 226 },
  up: { main: [8, -8], off: [-12, 5], angle: -32, offAngle: 232 },
  fwd: { main: [15, -3], off: [-12, 5], angle: 50, offAngle: 228 },
  strike: { main: [17, 4], off: [-13, 5], angle: 92, offAngle: 232 },
};
const PRESENT: Record<Beat, Hold> = {
  rest: { main: [13, 9], off: [-13, -1], angle: 5, offAngle: -30 },
  up: { main: [11, -5], off: [-14, -5], angle: 8, offAngle: -36 },
  fwd: { main: [15, 0], off: [-13, 2], angle: 34, offAngle: -40 },
  strike: { main: [17, 5], off: [-14, 1], angle: 70, offAngle: -50 },
};

// ---------- where it all stands ----------

interface Stage {
  readonly w: number;
  readonly h: number;
  readonly floor: number;
  readonly anchor: { readonly x: number; readonly y: number };
  /** Where the shared effects go on this frame. */
  readonly fx: Pt;
}
const IN = 6;
const MORE = 24;
const STAND: Stage = {
  w: W + 12,
  h: H,
  floor: FLOOR,
  anchor: { x: ANCHOR.x + IN + 8, y: ANCHOR.y },
  fx: [IN + 10, 0],
};
/** For whoever stands on something, or holds something over his head. */
const TALL: Stage = {
  w: W + 14,
  h: H + MORE,
  floor: FLOOR + MORE,
  anchor: { x: ANCHOR.x + IN + 8, y: ANCHOR.y + MORE },
  fx: [IN + 14, 6],
};
type Mount = 'wheel' | 'ball' | 'trapeze' | 'comet';
const mountOf = (k: CarnivalUnit): Mount | null =>
  k.body === 'clown' && k.star > 1
    ? k.star === 2
      ? 'wheel'
      : 'ball'
    : k.body === 'flyer' && k.star > 1
      ? k.star === 2
        ? 'trapeze'
        : 'comet'
      : null;
/** How far above the ground the feet are. */
const LIFT: Readonly<Record<Mount, number>> = { wheel: 9, ball: 24, trapeze: 15, comet: 15 };
const stageOf = (k: CarnivalUnit): Stage =>
  mountOf(k) || k.body === 'master' || (k.star === 3 && k.body === 'strong') ? TALL : STAND;
const holdsOf = (k: CarnivalUnit): Record<Beat, Hold> =>
  k.body === 'strong'
    ? ([CURL, PRESS, OVERHEAD][k.star - 1] as Record<Beat, Hold>)
    : { clown: JUGGLE, flyer: DANCE, fire: BLAZE, tamer: CRACK, master: PRESENT }[k.body];

// ---------- things drawn more than once ----------

/** Five points and a glint. */
export function stageStar(ink: Ink, [x, y]: Pt, r: number, turn = 0, tones: Tones = GOLD): void {
  for (let dy = -Math.ceil(r); dy <= r; dy++)
    for (let dx = -Math.ceil(r); dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      const a = ((((Math.atan2(dx, -dy) + turn) / (Math.PI * 2)) * 5 + 10.5) % 1) - 0.5;
      if (d > r * (0.44 + 0.56 * (1 - Math.abs(a) * 2) ** 1.5)) continue;
      ink.set(
        x + dx,
        y + dy,
        d < r * 0.3 ? 'W' : dx + dy < 0 ? tones[0] : dx + dy < r * 0.6 ? tones[1] : tones[2],
      );
    }
}
const lick = (ink: Ink, x: number, y: number, up: number, r: number, side = 0): void => {
  ink.limb([x, y], [x + side * 0.5, y - up * 0.6], r, ['b', 'b', 'c']);
  ink.limb([x + side * 0.5, y - up * 0.6], [x + side, y - up], r * 0.45, ['b', 'c', 'c']);
  ink.blob(x, y, r * 0.7, r * 0.8, ['a', 'a', 'b']);
};
/** Draws through a pattern: each letter is swapped where `test` holds. */
function patterned(
  ink: Ink,
  draw: (i: Ink) => void,
  test: (x: number, y: number) => boolean,
  swap: Readonly<Record<string, string>>,
): void {
  const own = new Ink(ink.w, ink.h, ink.floor);
  draw(own);
  own.each((x, y, ch) => ink.set(x, y, test(x, y) ? (swap[ch] ?? ch) : ch));
}
const TO_TEAM = { P: 'T', Q: 'U', R: 'V', S: 'X' };
const TO_WHITE = { T: 'W', U: 'z', V: 'd', X: 'D', P: 'W', Q: 'z', R: 'd', S: 'D' };
/** Harlequin diamonds, taller than they are wide, hung from `ox`, `oy`. */
const diamonds =
  (ox: number, oy: number, size: number) =>
  (x: number, y: number): boolean => {
    const [u, v] = [(x - ox) / size, (y - oy) / (size * 1.5)];
    return (((Math.floor(u + v) + Math.floor(u - v)) % 2) + 2) % 2 === 0;
  };

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;
  private readonly mount: Mount | null;

  constructor(private readonly k: CarnivalUnit) {
    this.stage = stageOf(k);
    this.mount = mountOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_circus_ruff'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    if (k.style === 'throw')
      this.parts.set('flight', { id: 'flight', rows: weaponAt(k.weapon, 90, null).part.rows });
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
      ...fx.map((f) =>
        f.part === 'flight'
          ? { ...f, x: this.stage.w - 3 - (this.parts.get('flight')?.rows[0]?.length ?? 0) }
          : { ...f, x: Math.min(f.x + ox, this.stage.w - 14), y: Math.max(f.y + oy, 2) },
      ),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k, mount } = this;
    const { body, star } = k;
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const lean = p.lean ?? 0;
    const lift = mount ? LIFT[mount] : 0;
    const ground = floor - lift;
    // On a wheel the legs have less room to give.
    const sink = Math.min(p.sink ?? 0, mount ? 5 : 99);
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const under = this.canvas();
    const over = this.canvas();
    const titan = body === 'strong' && star === 3;
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);
    const stand = {
      clown: mount === 'wheel' ? 19 : 15.4,
      strong: titan ? 17 : 13,
      flyer: 19,
      fire: star === 3 ? 14.6 : 16,
      tamer: 17,
      master: star === 3 ? 21 : 17,
    }[body];
    const back = {
      clown: 12,
      strong: titan ? 20 : 16,
      flyer: 11.6,
      fire: 13,
      tamer: 13.4,
      master: star === 3 ? 17 : 14,
    }[body];
    const wide = {
      clown: 7,
      strong: 11 + star,
      flyer: 5.2,
      fire: 7.6,
      tamer: 7.8,
      master: star === 3 ? 8.6 : 7,
    }[body];
    const waist = { clown: 7, strong: titan ? 7.4 : 6, flyer: 3.4, fire: 5, tamer: 5.4, master: 5.4 }[body];
    const hip: Pt = [x0, ground - stand + sink];
    const chest: Pt = [hip[0] + lean + 1, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.4];
    const farSh: Pt = [chest[0] + wide - 1.4, chest[1] + 3.4];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-9, 12]);
    const trunk = (t: number, more = 0): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const h = lerp(wide, waist, t ** 0.8) + more;
      return [m - h, m + h - 1];
    };

    this.behind(under, p, hip, chest, wide);
    if (mount) this.ride(under, p, mount, x0, ground);

    // ---- legs ----
    const spread = { clown: 4.4, strong: titan ? 6 : 5, flyer: 2.6, fire: 5.8, tamer: 4, master: 3.6 }[body];
    const thick = { clown: 3.6, strong: titan ? 3.6 : 3, flyer: 2, fire: 4, tamer: 2.7, master: 2.3 }[body];
    for (const [side, d, far] of [
      [1, p.far, true],
      [-1, p.near, false],
    ] as const) {
      const from: Pt = [hip[0] + side * spread * 0.6, hip[1] + 1.4];
      let foot: Pt = [x0 + side * spread + (d?.[0] ?? 0), ground - 1.6 + (d?.[1] ?? 0)];
      if (mount === 'wheel') {
        // Round and round.
        const a = (p.gait === undefined ? wave * 0.35 : -(p.gait / 8) * Math.PI * 2) + (far ? Math.PI : 0);
        foot = [x0 + Math.cos(a) * 4 - 1, floor - 10 + Math.sin(a) * 4];
      } else if (mount)
        foot = [x0 + side * (spread + 0.6) + (d?.[0] ?? 0) * 0.35, ground - 1.6 + (d?.[1] ?? 0) * 0.4];
      const bone = Math.max(stand - 2, mount === 'wheel' ? 18 : 0) / 2 + 0.8;
      const knee = joint(from, foot, bone, bone, -1);
      this.leg(under, from, knee, foot, thick, far);
    }

    // ---- the trunk ----
    this.trunk(under, { hip, chest, wide, waist, back, trunk, sway, flow, wave, ground });

    // ---- everything over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const reach = Math.min(
        titan ? 14 : body === 'strong' ? 12 : 10.4,
        Math.max(6.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1),
      );
      // Raised arms bend outward, hanging ones back.
      const raised = to[1] < from[1] - 2;
      const elbow = joint(from, to, reach, reach, raised && !far ? -1 : 1);
      this.arm(ink, from, elbow, to, far);
    };
    const hold = (ink: Ink, what: CarnivalWeapon, h: Pt, angle: number): void => {
      const w = weaponAt(what, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    const both = body === 'strong' && star > 1;
    raise(1, (ink) => {
      if (both) hold(ink, k.weapon, [(hand[0] + offHand[0]) / 2, (hand[1] + offHand[1]) / 2], p.angle);
      else if (!p.thrown) hold(ink, k.weapon, hand, p.angle);
      arm(ink, farSh, hand, true);
    });

    // ---- the head ----
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 5 + hx + (body === 'strong' ? 1 : 0);
    const headY = cy - 13 + hy;
    raise(1, (ink) => {
      ink.limb([cx, cy + 1], [headX + 6, headY + 9], body === 'strong' ? 3.6 : 2.2, FAR_SKIN);
      ink.stamp(CARNIVAL_FACES[k.face], headX, headY);
      const g = CARNIVAL_GEAR[k.gear];
      ink.stamp(g.rows, headX + g.at[0], headY + g.at[1]);
      if (body === 'fire' && p.main[0] >= 17) this.breath(ink, [headX + 12, headY + 8], wave);
    });

    // ---- the near arm ----
    raise(1, (ink) => {
      if (k.offhand) hold(ink, k.offhand, offHand, p.offAngle ?? 200);
      arm(ink, nearSh, offHand, false);
    });
    if (body === 'clown') this.juggle(over, chest, wave, p.gait, p.thrown === true);
    if (star === 3) this.lights(over, chest, wave);
    return [
      ...this.add(under, `${id}u`),
      ...this.add(over, `${id}o`),
      at('sig_circus_ruff', cx - 9 + Math.round(hx * 0.4), cy - 1),
    ];
  }

  private leg(ink: Ink, from: Pt, knee: Pt, foot: Pt, thick: number, far: boolean): void {
    const { body, star } = this.k;
    const toe = (r: number, long: number, tones: Tones): void =>
      ink.limb([foot[0] - 0.6, foot[1]], [foot[0] + long, foot[1] + 0.4], r, tones);
    if (body === 'clown') {
      patterned(
        ink,
        (i) => {
          i.limb(from, knee, thick, far ? FAR_ROSE : ROSE);
          i.limb(
            knee,
            [lerp(knee[0], foot[0], 0.75), lerp(knee[1], foot[1], 0.75)],
            thick + 0.2,
            far ? FAR_ROSE : ROSE,
          );
        },
        diamonds(from[0], from[1], 3.4),
        far ? TO_WHITE : TO_TEAM,
      );
      const cuff: Pt = [lerp(knee[0], foot[0], 0.8), lerp(knee[1], foot[1], 0.8)];
      ink.limb([cuff[0] - 2.4, cuff[1]], [cuff[0] + 2.4, cuff[1]], 1, WHITE);
      // Shoes: his father's, and his father was a big man.
      toe(1.8, 7, star > 1 ? GOLD : far ? FAR_ROSE : ROSE);
      ink.blob(foot[0] + 7, foot[1] - 0.6, 2.4, 2.2, star > 1 ? GOLD : far ? FAR_ROSE : ROSE);
      return;
    }
    if (body === 'fire') {
      // One sail to each leg, gathered at the ankle.
      const mid: Pt = [lerp(from[0], foot[0], 0.5) - 0.6, lerp(from[1], foot[1], 0.52)];
      const t = far ? FAR_ROSE : ROSE;
      ink.limb(from, mid, thick, t);
      ink.blob(mid[0], mid[1] + 1, thick + 1.2, 5, t);
      ink.limb(mid, [foot[0], foot[1] - 2], thick - 1.4, t);
      for (const o of [-1.6, 1.4])
        ink.limb([mid[0] + o, mid[1] - 3], [lerp(mid[0] + o, foot[0], 0.6), mid[1] + 4], 0.5, [
          t[2],
          t[2],
          t[2],
        ]);
      ink.limb([foot[0] - 1.6, foot[1] - 2], [foot[0] + 1.6, foot[1] - 2], 0.9, GOLD);
      toe(1.5, 3.4, star > 1 ? GOLD : LEATHER);
      ink.set(foot[0] + 5, foot[1] - 2, star > 1 ? 'Y' : 'M');
      return;
    }
    const [upper, lower]: [Tones, Tones] =
      body === 'strong'
        ? far
          ? [FAR_ROSE, FAR_ROSE]
          : [ROSE, ROSE]
        : body === 'flyer'
          ? far
            ? [FAR_WHITE, FAR_WHITE]
            : [WHITE, WHITE]
          : body === 'tamer'
            ? [far ? FAR_WHITE : WHITE, star > 1 ? (far ? FAR_BLACK : BLACK) : LEATHER]
            : far
              ? [FAR_BLACK, FAR_BLACK]
              : [BLACK, BLACK];
    ink.limb(from, knee, thick, upper);
    ink.limb(knee, foot, thick - (body === 'strong' ? 1 : 0.5), lower);
    if (body === 'strong') {
      // Laced boots.
      const shin: Pt = [lerp(knee[0], foot[0], 0.3), lerp(knee[1], foot[1], 0.3)];
      ink.limb(shin, foot, thick - 0.6, star === 3 ? GOLD : LEATHER);
      ink.set(foot[0] + 1, foot[1] - 2, 'W');
      ink.set(foot[0] + 1, foot[1] - 4, 'W');
      toe(1.9, 3.6, star === 3 ? GOLD : LEATHER);
      return;
    }
    if (body === 'flyer') {
      // Ribbons up the calf to the knee.
      for (const f of [0.35, 0.6, 0.85]) {
        const q: Pt = [lerp(knee[0], foot[0], f), lerp(knee[1], foot[1], f)];
        ink.limb([q[0] - 1.6, q[1] - 0.7], [q[0] + 1.6, q[1] + 0.7], 0.5, star === 3 ? GOLD : ROSE);
      }
      toe(1.7, 3, star === 3 ? GOLD : ROSE);
      return;
    }
    if (body === 'tamer') {
      ink.limb(
        [knee[0] - 1.4, knee[1] + 0.4],
        [knee[0] + 1.6, knee[1] + 0.4],
        1.1,
        star > 1 ? GOLD : LEATHER,
      );
      toe(1.7, 3.6, star > 1 ? BLACK : LEATHER);
      return;
    }
    // White spats over black shoes.
    ink.limb(
      [lerp(knee[0], foot[0], 0.7), lerp(knee[1], foot[1], 0.7)],
      foot,
      thick - 0.2,
      far ? FAR_WHITE : WHITE,
    );
    toe(1.5, 4, BLACK);
  }

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const titan = body === 'strong' && star === 3;
    const thick = {
      clown: 2.7,
      strong: titan ? 4.8 : 3.8 + star * 0.2,
      flyer: 1.7,
      fire: 2.5,
      tamer: 2.6,
      master: 2.5,
    }[body];
    const bare = body === 'strong' || body === 'flyer' || body === 'fire';
    const tones: Tones = bare
      ? far
        ? FAR_SKIN
        : SKIN
      : body === 'tamer'
        ? far
          ? FAR_BLACK
          : BLACK
        : far
          ? FAR_ROSE
          : ROSE;
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    const limbs = (i: Ink): void => {
      i.blob(from[0], from[1], thick + 0.9, thick + 0.7, tones);
      i.limb(from, elbow, thick, tones);
      i.limb(elbow, to, thick - (body === 'clown' ? -0.4 : 0.6), tones);
    };
    if (body === 'clown') patterned(ink, limbs, diamonds(from[0], from[1], 3), far ? TO_WHITE : TO_TEAM);
    else limbs(ink);
    if (body === 'strong') {
      // The biceps, and what is written on it.
      ink.blob(lerp(from[0], elbow[0], 0.55), lerp(from[1], elbow[1], 0.55) - 0.8, thick + 0.4, thick, tones);
      ink.limb(mid(0.5), mid(0.9), thick - 0.1, star === 1 ? LEATHER : star === 2 ? IRON : GOLD);
      if (!far) {
        const heart: Pt = [lerp(from[0], elbow[0], 0.5), lerp(from[1], elbow[1], 0.5)];
        for (const [x, y] of [
          [-1, 0],
          [1, 0],
          [0, 1],
          [-1, 1],
          [1, 1],
          [0, 2],
        ] as const)
          ink.set(heart[0] + x, heart[1] + y, 'Q');
      }
    } else if (body === 'fire') {
      ink.limb(mid(0.45), mid(0.8), thick - 0.1, star === 1 ? LEATHER : GOLD);
      if (star === 3) lick(ink, mid(0.3)[0], mid(0.3)[1] - 1, 5, 1.4, -2);
    } else if (body === 'flyer') {
      ink.limb(mid(0.72), mid(0.86), thick + 0.2, star === 1 ? ROSE : GOLD);
      if (star > 1) ink.blob(from[0], from[1], 2.6, 2.2, far ? FAR_ROSE : ROSE);
    } else {
      // Cuffs, and white gloves.
      const cuff = body === 'clown' ? WHITE : star === 1 && body === 'tamer' ? ROSE : GOLD;
      ink.limb(mid(0.66), mid(0.82), thick + 0.1, cuff);
      if (body === 'tamer' || (body === 'master' && star > 1)) {
        // Epaulettes.
        ink.limb([from[0] - 3, from[1] - 2], [from[0] + 2.6, from[1] - 2.6], 1.5, GOLD);
        for (const o of [-3, -1, 1, 3]) ink.set(from[0] + o, from[1] + 0.4, o % 3 ? 'G' : 'Y');
      }
    }
    const r = { clown: 2.4, strong: titan ? 3.6 : 2.9, flyer: 1.5, fire: 1.9, tamer: 2, master: 2 }[body];
    ink.blob(to[0], to[1], r, r, bare ? (far ? FAR_SKIN : SKIN) : WHITE);
    for (const o of [-0.7, 0.7]) ink.set(to[0] + r * 0.6, to[1] + o * r * 0.6, bare ? 'm' : 'd');
  }

  private trunk(
    ink: Ink,
    b: {
      hip: Pt;
      chest: Pt;
      wide: number;
      waist: number;
      back: number;
      trunk: (t: number, more?: number) => Pt;
      sway: (t: number) => number;
      flow: number;
      wave: number;
      ground: number;
    },
  ): void {
    const { body, star } = this.k;
    const { hip, chest, wide, waist, back, trunk, sway, flow, ground } = b;
    const cy = Math.round(chest[1]);
    const m = chest[0] + 0.6;
    const line = (t: number): number => lerp(m, hip[0] + 0.6, t);
    if (body === 'clown') {
      patterned(
        ink,
        (i) => {
          i.form(cy, hip[1] + 2, (t) => trunk(t, Math.sin(t * Math.PI) * 1.6), ROSE);
          i.blob(hip[0], hip[1] - 1, waist + 1.2, 5, ROSE);
        },
        diamonds(line(0.5), cy, 4),
        TO_TEAM,
      );
      for (const f of [0.35, 0.7]) ink.blob(line(f), cy + back * f + 1, 2, 2, star > 1 ? GOLD : WHITE);
      if (star > 1)
        // A peplum, one point to each bell.
        for (let i = -2; i <= 2; i++) {
          const from: Pt = [hip[0] + i * 3, hip[1]];
          const tip: Pt = [hip[0] + i * 4.4 - flow * 1.6 + sway(0.5), hip[1] + 6 - Math.abs(i) * 0.6];
          ink.limb(from, tip, 1.7, i % 2 ? TEAM : ROSE);
          ink.blob(tip[0], tip[1] + 1, 1.2, 1.2, GOLD);
        }
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1, star > 1 ? GOLD : WHITE);
      return;
    }
    if (body === 'strong') {
      ink.form(cy, hip[1] + 1, (t) => trunk(t), SKIN);
      ink.blob(m - wide * 0.42, cy + 5, wide * 0.44, 3.4, ['k', 'k', 'l']);
      ink.blob(m + wide * 0.38, cy + 5, wide * 0.4, 3.4, ['k', 'l', 'l']);
      for (let i = -wide * 0.7; i < wide * 0.66; i++)
        ink.set(m + i, cy + 8.6 - Math.abs(Math.abs(i) - wide * 0.36) * 0.3, 'm');
      // The singlet: striped, over one shoulder.
      patterned(
        ink,
        (i) => {
          i.form(cy + back * 0.55, hip[1] + 3, (t) => trunk(0.55 + t * 0.45, 0.6), TEAM);
          i.limb([chest[0] + wide - 5, cy + 1], [hip[0] - waist + 3, cy + back * 0.62], 2.6, TEAM);
        },
        (x) => (((x - Math.round(hip[0])) % 4) + 4) % 4 === 0,
        TO_WHITE,
      );
      ink.form(hip[1], hip[1] + 4, (t) => [hip[0] - waist - 0.6 + t, hip[0] + waist - t], TEAM);
      const belt = star === 1 ? LEATHER : GOLD;
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], star === 1 ? 1.5 : 2, belt);
      if (star === 1) ink.blob(hip[0] + 1, hip[1], 2.2, 2, GOLD);
      else {
        // Champion of everywhere he has been.
        ink.blob(hip[0] + 0.6, hip[1], star + 2, star + 1, GOLD);
        stageStar(ink, [Math.round(hip[0] + 0.6), Math.round(hip[1])], star + 1, 0, ROSE);
      }
      if (star === 3)
        // Medals.
        for (const o of [0, 4, 8]) {
          ink.limb([m - 9 + o, cy + 5], [m - 9 + o, cy + 7], 0.9, o % 8 ? ROSE : TEAM);
          ink.blob(m - 9 + o, cy + 9, 1.4, 1.4, GOLD);
        }
      return;
    }
    if (body === 'flyer') {
      ink.form(cy, hip[1] + 1, (t) => trunk(t, t < 0.4 ? 0 : -0.2), ROSE);
      ink.limb([line(0.1) - 2.6, cy + 1], [line(0.3), cy + 5], 1.2, WHITE);
      ink.limb([line(0.1) + 2.6, cy + 1], [line(0.3), cy + 5], 1.2, WHITE);
      for (const f of [0.45, 0.65, 0.85]) ink.set(line(f), cy + back * f, 'Y');
      if (star === 3) stageStar(ink, [Math.round(line(0.4)), Math.round(cy + 5)], 3);
      // The skirt: stiff, and stacked in layers.
      const layers = 3;
      for (let i = layers - 1; i >= 0; i--) {
        const y = hip[1] - 1 + i * 2;
        const r = 9 + star + i * 1.3;
        for (let j = -r; j <= r; j++) {
          const dip = (j / r) ** 2 * (3.4 - i * 0.6) - 0.6 + Math.sin(j * 1.1 + b.wave) * 0.5;
          const tones: Tones = i % 2 ? WHITE : TEAM;
          const ch = j < -r * 0.3 ? tones[0] : j < r * 0.5 ? tones[1] : tones[2];
          for (let d = 0; d < 3; d++)
            ink.set(hip[0] + j - flow * 0.6, y + dip + d, d === 2 ? (i % 2 ? 'P' : 'W') : ch);
        }
      }
      ink.limb([hip[0] - waist, hip[1] - 2], [hip[0] + waist - 1, hip[1] - 2], 0.9, GOLD);
      return;
    }
    if (body === 'fire') {
      ink.form(cy, hip[1] + 1, (t) => trunk(t), SKIN);
      ink.blob(m - 2.6, cy + 4.4, 2.8, 2.2, ['k', 'k', 'l']);
      ink.blob(m + 2.8, cy + 4.4, 2.6, 2.2, ['k', 'l', 'l']);
      for (let y = cy + 6; y < hip[1] - 1; y++) ink.set(line((y - cy) / back), y, 'm');
      // An open waistcoat.
      const coat = star === 3 ? BLACK : ROSE;
      for (const side of [-1, 1]) {
        ink.limb([m + side * (wide - 2.4), cy + 1], [hip[0] + side * (waist - 0.6), hip[1] - 2], 2, coat);
        ink.limb([m + side * (wide - 4.4), cy + 2], [hip[0] + side * (waist - 2.6), hip[1] - 2], 0.5, GOLD);
      }
      if (star > 1) {
        ink.limb([m - 4, cy + 3], [m, cy + 6.6], 0.6, GOLD);
        ink.limb([m + 4, cy + 3], [m, cy + 6.6], 0.6, GOLD);
        ink.blob(m, cy + 8, 1.7, 1.7, FIRE);
      }
      ink.limb([hip[0] - waist, hip[1] - 0.4], [hip[0] + waist - 1, hip[1] - 0.4], 2.2, TEAM);
      ink.cloth({
        top: hip[1] + 1,
        bottom: hip[1] + 11 + star,
        edges: (t) => [hip[0] - 2.4 - flow * 3 * t + sway(t), hip[0] + 2 - flow * 3 * t + sway(t)],
        tones: TEAM,
        torn: 2,
        seed: star,
      });
      if (star > 1) ink.blob(hip[0] + 0.6, hip[1] - 0.4, 2, 2, GOLD);
      return;
    }
    if (body === 'tamer') {
      ink.form(cy, hip[1] + 1, (t) => trunk(t), BLACK);
      // Frogging: a bar of gold to each button, wide at the top.
      for (const f of [0.22, 0.42, 0.62, 0.8]) {
        const y = cy + back * f + 1;
        const r = lerp(wide, waist, f) - 2.6;
        ink.limb([line(f) - r, y], [line(f) + r, y], 0.5, star === 1 ? ['P', 'Q', 'Q'] : ['Y', 'G', 'G']);
        ink.set(line(f), y, 'W');
      }
      // The short skirt of the jacket, then the sash.
      ink.form(
        hip[1],
        hip[1] + 5,
        (t) => [hip[0] - waist - t * 2 - flow * t, hip[0] + waist + t * 1.6 - flow * t],
        BLACK,
      );
      ink.limb([hip[0] - waist - 1, hip[1] + 5], [hip[0] + waist, hip[1] + 5], 0.6, star === 1 ? ROSE : GOLD);
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.8, TEAM);
      ink.cloth({
        top: hip[1],
        bottom: hip[1] + 10,
        edges: (t) => [
          hip[0] - waist - t * 2 - flow * 3 * t + sway(t),
          hip[0] - waist + 5 - flow * 3 * t + sway(t),
        ],
        tones: TEAM,
        torn: 3,
      });
      if (star === 3) this.lionFace(ink, [m, cy + 7]);
      return;
    }
    // The master: tails to the calf, the side's colour for a waistcoat.
    const hem = ground - (star === 1 ? 7 : 5);
    for (const side of [1, -1])
      ink.cloth({
        top: hip[1] - 1,
        bottom: hem,
        edges: (t) => {
          const o = hip[0] + side * (3.6 + t * 2.4) - flow * t * 3 + sway(t);
          return [o - 3.4 - t * 1.4, o + 2.6 + t * 1.4];
        },
        tones: side > 0 ? FAR_ROSE : ROSE,
        torn: 1,
        seed: side + 4,
      });
    ink.form(cy, hip[1] + 1, (t) => trunk(t), ROSE);
    ink.form(cy + 2, hip[1] + 2, (t) => [line(t) - lerp(3.4, 2.6, t), line(t) + lerp(3.4, 2.6, t)], TEAM);
    for (const f of [0.4, 0.6, 0.8]) ink.set(line(f), cy + back * f, 'Y');
    for (const side of [-1, 1])
      ink.limb(
        [line(0) + side * 4.6, cy + 1],
        [line(0.6) + side * 2.6, cy + back * 0.62],
        0.9,
        star > 1 ? GOLD : FAR_ROSE,
      );
    if (star > 1)
      for (const side of [-1, 1])
        ink.limb([hip[0] + side * 3, hip[1] + 1], [hip[0] + side * 4 - flow * 2, hem - 1], 0.5, GOLD);
    // A watch chain.
    ink.limb([line(0.8) - 3, cy + back * 0.8], [line(0.86), cy + back * 0.9], 0.5, GOLD);
  }

  /** A lion's face in gold, worn on the breast. */
  private lionFace(ink: Ink, [x, y]: Pt): void {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      ink.limb([x, y], [x + Math.cos(a) * 5.4, y + Math.sin(a) * 5], 1, ['G', 'H', 'H']);
    }
    ink.blob(x, y, 3.4, 3.4, ['Y', 'Y', 'G']);
    for (const o of [-1.4, 1.4]) ink.set(x + o, y - 0.6, 'F');
    ink.limb([x - 1, y + 2], [x + 1, y + 2], 0.5, ['F', 'F', 'F']);
    ink.set(x, y + 0.6, 'I');
  }

  /** What he stands on. */
  private ride(ink: Ink, p: Pose, mount: Mount, x0: number, ground: number): void {
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const turn = p.gait === undefined ? wave * 0.12 : (p.gait / 8) * Math.PI * 2;
    if (mount === 'wheel') {
      const c: Pt = [x0, floor - 9];
      for (let y = -9; y <= 9; y++)
        for (let x = -9; x <= 9; x++) {
          const d = Math.hypot(x, y);
          if (d > 9.3 || d < 6.8) continue;
          ink.set(c[0] + x, c[1] + y, d > 8.2 ? '7' : x + y < 0 ? 'Y' : 'G');
        }
      for (let i = 0; i < 4; i++) {
        const a = turn + (i * Math.PI) / 4;
        ink.limb(
          [c[0] - Math.cos(a) * 7, c[1] - Math.sin(a) * 7],
          [c[0] + Math.cos(a) * 7, c[1] + Math.sin(a) * 7],
          0.5,
          i % 2 ? ['P', 'P', 'Q'] : ['s', 't', 't'],
        );
      }
      ink.blob(c[0], c[1], 2, 2, GOLD);
      ink.limb([x0, floor - 9], [x0, floor - 26], 1, ['s', 't', '6']);
      return;
    }
    if (mount === 'ball') {
      const r = 12;
      const c: Pt = [x0, floor - r + 0.4];
      for (let y = -14; y <= 14; y++)
        for (let x = -14; x <= 14; x++) {
          const d = Math.hypot(x, y);
          if (d > r) continue;
          // Panels run to a star that turns with the ball.
          const a = Math.atan2(y, x) - turn;
          const bend = d / r;
          const panel = Math.floor((((a / (Math.PI * 2)) * 8 + bend * 0.7) % 8) + 16) % 2;
          const shade = (x + y) / r < -0.55 ? 0 : (x + y) / r < 0.45 ? 1 : 2;
          const tones = d > r - 2.6 && d < r - 1.2 ? GOLD : panel ? TEAM : ROSE;
          ink.set(c[0] + x, c[1] + y, tones[shade] ?? 'Q');
        }
      stageStar(ink, [Math.round(c[0]), Math.round(c[1])], 6, turn);
      return;
    }
    if (mount === 'trapeze') {
      const tilt = Math.sin(wave) * 1.2 - flow;
      // A bar on two ropes, and enough balloons to lift her.
      for (const [side, far] of [
        [1, true],
        [-1, false],
      ] as const) {
        const end: Pt = [x0 + side * 11, ground + 0.4];
        const knot: Pt = [x0 + side * 14 + tilt, 25];
        ink.limb(end, knot, 0.6, ROPE);
        const bunch: readonly (readonly [number, number, Tones])[] = [
          [side * 7, -4, far ? FAR_TEAM : TEAM],
          [side * -3, -6, GOLD],
          [side * 3.4, -14, far ? FAR_ROSE : ROSE],
        ];
        for (const [bx, by, tones] of bunch) {
          const q: Pt = [knot[0] + bx + tilt, knot[1] + by + Math.sin(wave + bx) * 0.8];
          ink.limb(knot, [q[0], q[1] + 5], 0.4, ROPE);
          ink.blob(q[0], q[1], 5.4, 6, tones);
          ink.set(q[0], q[1] + 7, tones[1]);
          ink.limb([q[0] - 2.4, q[1] - 3], [q[0] - 1.6, q[1] - 3.6], 0.8, ['W', 'W', 'W']);
        }
      }
      ink.limb([x0 - 13, ground + 1], [x0 + 13, ground + 1], 1.3, WOOD);
      for (const side of [-1, 1])
        ink.limb([x0 + side * 11, ground - 0.4], [x0 + side * 11, ground + 2.4], 1.6, GOLD);
      // Ballast, or she would be gone by now.
      const bag: Pt = [x0 - flow * 2, floor - 3.6];
      ink.limb([x0, ground + 2], [bag[0], bag[1] - 3], 0.5, ROPE);
      ink.blob(bag[0], bag[1], 4, 4, ['z', 'd', 'D']);
      ink.limb([bag[0] - 1.6, bag[1] - 4], [bag[0] + 1.6, bag[1] - 4], 0.8, ROSE);
      return;
    }
    // The star she came in on, and the light behind it.
    const c: Pt = [Math.round(x0), floor - 7];
    for (let i = 13; i >= 1; i--) {
      const t = i / 13;
      const y = c[1] - 1 - t * 9 + Math.sin(wave + t * 5) * 2.4 * t + flow * 2 * t;
      const tones: Tones = i % 4 === 0 ? ['W', 'W', 'Y'] : i % 4 === 2 ? ROSE : GOLD;
      ink.limb([c[0] - 4 - t * 24, y], [c[0] - t * 22, y - 1], 3.8 * (1 - t) + 0.7, tones);
    }
    stageStar(ink, c, 10, Math.sin(wave) * 0.08 + (p.gait === undefined ? 0 : 0.12));
    for (const o of [-2.4, 2.4]) ink.limb([c[0] + o, c[1] - 1], [c[0] + o, c[1] + 1], 0.6, ['F', 'F', 'F']);
  }

  /** Capes, hoops of fire, a stage. */
  private behind(ink: Ink, p: Pose, hip: Pt, chest: Pt, wide: number): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const cape = (bottom: number, out: number, tones: string): void =>
      ink.pleats(
        cy + 1,
        Math.min(floor - 1, bottom),
        (t) => [
          cx - wide - t * out - flow * 3.4 * t + sway(t),
          cx + wide - 2 + t * out * 0.3 - flow * 2.4 * t + sway(t),
        ],
        tones,
        wave,
      );
    if (body === 'fire' && star === 3) {
      // A hoop he has already jumped through.
      const c: Pt = [cx - 1, cy + 3];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        ink.blob(c[0] + Math.cos(a) * 19, c[1] + Math.sin(a) * 19, 1.5, 1.5, i % 8 < 4 ? GOLD : ROSE);
      }
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + 0.1;
        const up = 4.6 + 2.6 * Math.sin(wave * 2 + i * 2.3);
        const q: Pt = [c[0] + Math.cos(a) * 20, c[1] + Math.sin(a) * 20];
        if (q[1] > floor - 6) continue;
        lick(ink, q[0], q[1], up, 2, Math.cos(a) * 3 - flow);
      }
    }
    if (body === 'strong' && star === 3) cape(floor - 3, 6, 'PQRS');
    if (body === 'tamer' && star === 3) cape(floor - 2, 7, 'TUVX');
    if (body === 'tamer' && star === 2) cape(hip[1] + 4, 5, 'PQRS');
    if (body === 'master' && star === 2) cape(floor - 3, 6, 'TUVX');
    if (body === 'master' && star === 3) {
      // The arch, the curtain drawn to both sides, and the bulbs that chase each other round it.
      const c: Pt = [cx - lerp(0, 1, 0.5), floor - 46];
      const r = 31;
      for (const side of [1, -1])
        ink.pleats(
          c[1] - r + 2,
          floor - 1,
          (t) => {
            const y = lerp(c[1] - r + 2, floor - 1, t);
            const out = y < c[1] ? Math.sqrt(Math.max(0, r * r - (y - c[1]) ** 2)) : r;
            // Gathered at the tie, two thirds of the way down.
            const from =
              t < 0.62 ? 24 * Math.sin((t / 0.62) * Math.PI * 0.5) ** 1.6 : lerp(24, 19, (t - 0.62) / 0.38);
            const [a, b] = [c[0] + side * Math.min(from, out), c[0] + side * out];
            return side < 0 ? [b, a] : [a, b];
          },
          side > 0 ? 'UVXX' : 'TUVX',
          wave * 0.5,
        );
      for (const side of [1, -1]) {
        const tie = c[0] + side * (r - 5);
        ink.limb([tie - 4, floor - 29], [tie + 4, floor - 29], 1.2, GOLD);
        ink.limb([c[0] + side * r, c[1]], [c[0] + side * r, floor], 2.2, side < 0 ? ROSE : FAR_ROSE);
        ink.limb([c[0] + side * r - 3, floor - 1], [c[0] + side * r + 3, floor - 1], 1.4, GOLD);
      }
      for (let i = 0; i <= 60; i++) {
        const a = Math.PI + (i / 60) * Math.PI;
        ink.blob(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, 2.4, 2.4, i < 34 ? ROSE : FAR_ROSE);
      }
      const lit = Math.round(wave * 1.3);
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI + (i / 10) * Math.PI;
        const on = (i + lit) % 2 === 0;
        ink.blob(
          c[0] + Math.cos(a) * r,
          c[1] + Math.sin(a) * r,
          1.5,
          1.5,
          on ? ['W', 'Y', 'Y'] : ['G', 'H', 'H'],
        );
      }
      for (const side of [-1, 1])
        for (const [i, y] of [10, 20, 30, 38].entries())
          ink.blob(c[0] + side * r, c[1] + y, 1.5, 1.5, (i + lit) % 2 ? ['W', 'Y', 'Y'] : ['G', 'H', 'H']);
    }
  }

  /** What is in the air at the moment. */
  private juggle(ink: Ink, [cx, cy]: Pt, wave: number, gait: number | undefined, thrown: boolean): void {
    const { star } = this.k;
    const n = star === 1 ? 3 : star + 1;
    const turn = gait === undefined ? wave * 0.14 : gait / 8 / n;
    for (let i = thrown ? 1 : 0; i < n; i++) {
      const u = (((i + 0.5) / n + turn) % 1) * 0.92 + 0.04;
      const r = star === 1 ? 17 : 24;
      const x = cx - r + u * r * 2;
      const y = cy + 2 - Math.sin(u * Math.PI) * Math.min(cy - 10, star === 1 ? 27 : 40);
      if (star === 1) {
        // He is allowed one knife. The rest are balls.
        ink.blob(x, y, 2.6, 2.6, i % 3 === 0 ? GOLD : i % 3 === 1 ? ROSE : TEAM);
        ink.set(x - 1, y - 1, 'W');
        continue;
      }
      // Point outward, turning as they go.
      const a = (u - 0.5) * 2.5 + Math.sin(u * 9) * 0.3;
      const [ux, uy] = [Math.sin(a), -Math.cos(a)];
      const along = (d: number): Pt => [x + ux * d, y + uy * d];
      if (star === 3) {
        ink.limb(along(-1), along(5), 2.8, ['c', 'c', 'c']);
        ink.limb(along(0), along(7), 1.9, ['b', 'b', 'b']);
      }
      ink.limb(along(-6), along(-2), 0.9, ROSE);
      ink.limb([x - uy * 2 - ux, y + ux * 2 - uy], [x + uy * 2 - ux, y - ux * 2 - uy], 0.6, GOLD);
      ink.limb(along(0), along(7), 1.1, star === 3 ? ['W', 'a', 'a'] : ['s', 's', 't']);
    }
  }

  /** Stars, the kind that hang on wires. */
  private lights(ink: Ink, [cx, cy]: Pt, wave: number): void {
    const { body } = this.k;
    if (body === 'fire' || body === 'clown') return;
    for (const [i, [dx, dy]] of (
      [
        [-24, -4],
        [23, -12],
        [-21, 20],
      ] as const
    ).entries()) {
      const [x, y] = [Math.round(cx + dx), Math.round(cy + dy + Math.sin(wave + i * 2) * 1.4)];
      if (!ink.get(x, y)) stageStar(ink, [x, y], 3.4, Math.sin(wave + i) * 0.2);
    }
  }

  /** The fire itself: from the lips, widening, breaking up at the end. */
  private breath(ink: Ink, [x, y]: Pt, wave: number): void {
    const { star } = this.k;
    const len = Math.min(18 + star * 5, this.stage.w - 5 - x);
    for (const [tones, share] of [
      [['c', 'c', 'c'], 1],
      [['b', 'b', 'b'], 0.72],
      [['a', 'a', 'a'], 0.4],
    ] as const)
      for (let i = 0; i <= len; i += 1.5) {
        const u = i / len;
        if (u > 0.55 + share * 0.45) break;
        const r = (1 + u * (4 + star * 1.3)) * share;
        ink.blob(x + i, y + u * 3 + Math.sin(i * 0.9 + wave) * u * 2, r, r, tones);
      }
  }

  /** Flat on the boards. */
  fallen(): SpritePlacement[] {
    const { k, mount } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x0 = 14;
    const big = body === 'strong' ? 2 : 0;
    const y = f - 4 - big * 0.6;
    if (mount === 'ball') this.ride(ink, { main: [0, 0], angle: 0, wave: 3 }, 'ball', this.stage.w - 18, 0);
    if (mount === 'wheel') this.ride(ink, { main: [0, 0], angle: 0, wave: 2 }, 'wheel', this.stage.w - 16, 0);
    if (mount === 'comet') stageStar(ink, [this.stage.w - 16, f - 5], 6, 0.4);
    if (mount === 'trapeze') ink.limb([this.stage.w - 34, f - 1], [this.stage.w - 8, f - 1], 1.3, WOOD);
    const legs: Tones = body === 'flyer' || body === 'tamer' ? WHITE : body === 'master' ? BLACK : ROSE;
    const coat: Tones = body === 'strong' || body === 'fire' ? SKIN : body === 'tamer' ? BLACK : ROSE;
    if (body === 'master' || (star > 1 && body === 'tamer'))
      ink.limb([x0 + 8, f - 1], [x0 + 27, f - 1], 2, ROSE);
    ink.limb([x0 + 13, y + 1], [x0 + 2, f - 2], body === 'flyer' ? 1.8 : 2.6, legs);
    ink.limb([x0 + 13, y], [x0 + 7, y - 5], body === 'flyer' ? 1.8 : 2.6, legs);
    ink.limb([x0 + 7, y - 5], [x0 + 3, f - 3], body === 'flyer' ? 1.6 : 2.2, legs);
    const shoe: Tones =
      body === 'clown' && star === 1
        ? ROSE
        : body === 'tamer' || body === 'master'
          ? BLACK
          : star > 1
            ? GOLD
            : LEATHER;
    ink.limb([x0 + 1, f - 2], [x0 - 1, f - (body === 'clown' ? 9 : 5)], 1.6, shoe);
    ink.limb([x0 + 14, y], [x0 + 24, y - 0.4], (body === 'flyer' ? 3 : 4) + big, coat);
    ink.limb([x0 + 13, y - 2], [x0 + 13, f - 1], 2.4, TEAM);
    if (body === 'master' || body === 'clown' || body === 'strong')
      ink.limb([x0 + 15, y - 1.6], [x0 + 21, y - 2], 1.8, TEAM);
    ink.limb([x0 + 23, y + 2], [x0 + 15, f - 0.8], 1.7 + big * 0.5, coat);
    const head = new Ink(90, 90, 88);
    head.stamp(CARNIVAL_FACES[k.face], 32, 40);
    const g = CARNIVAL_GEAR[k.gear];
    head.stamp(g.rows, 32 + g.at[0], 40 + g.at[1]);
    head.each((x, py, ch) => {
      if (py > 50 || x < 31) return;
      ink.set(x0 + 26 + (50 - py), Math.min(f, f + 1 - Math.max(0, x - 33)), ch);
    });
    // The ruff, from the side.
    for (let i = 0; i < 5; i++)
      ink.limb([x0 + 25, f - 1 - i * 2.4], [x0 + 27, f - 1.6 - i * 2.4], 0.9, i % 2 ? ROSE : WHITE);
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    if (this.mount) return [];
    const ink = this.canvas();
    const w = weaponAt(this.k.weapon, 270, null);
    const { w: wide, floor } = this.stage;
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: CarnivalUnit, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  return {
    holds: holdsOf(k),
    style: k.style,
    hover: false,
    armBusy: k.offhand !== undefined || (k.body === 'strong' && k.star > 1),
    shield: false,
    slashX: 64,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 6, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 8, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function carnival(k: CarnivalUnit): SpriteDef {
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
      build: mountOf(k) ?? (k.body === 'master' && k.star === 3 ? 'stage' : k.body),
      weapon: k.weapon,
      offhand: k.offhand ?? null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'circus', legs: 'circus', garb: 'circus', trim: 'gold', headwear: 'circus' },
    },
    keys: carnivalKeys(k.unit, k.skin, k.hair),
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
