/**
 * The Dreamwalkers' body builder (spec 0159), drawn from joints (`joints.ts`) like the other faction kits:
 *
 *   drowser  asleep on her feet; on a pillow; in a bed that has gone for a walk
 *   waker    armour over pyjamas, and nobody else is to sleep either
 *   mare     what sits on your chest; the last one has hooves
 *   flock    a shepherd, a ram, and what they were counting
 *   dune     sand: a sack of it, a bin of it, all of it
 *   vigil    has not slept, and has started to grow eyes
 *   woolly   one sheep. Two sheep.
 *
 * All of them wear the nightcap with the moon on it. One idea grows with the stars: the dream gets deeper. A first star
 * is somebody up past bedtime, a second is half asleep, a third is the dream.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import type { DreamWeapon } from './dreamArms';
import {
  cloudBank,
  DREAM_FACES,
  eyedWing,
  gearBehind,
  gearOver,
  openEye,
  patches,
  pillow,
  ramHorn,
  shadeArm,
  wool,
  type DreamFace,
  type DreamGear,
} from './dreamHeads';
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

export interface DreamFolk {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'drowser' | 'waker' | 'mare' | 'flock' | 'dune' | 'vigil' | 'woolly';
  readonly weapon: DreamWeapon | 'bow' | 'hand';
  readonly face: DreamFace;
  readonly gear: DreamGear;
  readonly skin?: string;
  readonly hair?: string;
}

const RAMP_LETTERS: readonly (readonly [string, string])[] = [
  ['dream', 'PQRS'],
  ['dreamMoon', '0%&'],
  ['team', 'TUVX'],
  ['linen', 'WzdD'],
  ['night', 'nef'],
  ['gold', 'YGH8'],
  ['steel', 'st56'],
  ['darkSteel', 'IJK7'],
  ['wood', 'wxy'],
  ['leather', 'LMN'],
  ['sand', 'abcv'],
  ['ember', '123'],
  ['crimson', 'rqu'],
];
const DEEPER = deeper(['klm', 'hij', ...RAMP_LETTERS.map(([, l]) => l)]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const MAUVE: Tones = ['P', 'Q', 'R'];
const FAR_MAUVE: Tones = ['Q', 'R', 'S'];
const DEEP: Tones = ['Q', 'R', 'S'];
const MOON: Tones = ['0', '%', '&'];
const FAR_MOON: Tones = ['%', '&', '&'];
const TEAM: Tones = ['T', 'U', 'V'];
const LINEN: Tones = ['W', 'z', 'd'];
const FAR_LINEN: Tones = ['z', 'd', 'D'];
const NIGHT: Tones = ['n', 'e', 'f'];
const FAR_NIGHT: Tones = ['e', 'f', 'f'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const STEEL: Tones = ['s', 't', '5'];
const FAR_STEEL: Tones = ['t', '5', '6'];
const WOOD: Tones = ['w', 'x', 'y'];
const SAND: Tones = ['a', 'b', 'c'];
const FAR_SAND: Tones = ['b', 'c', 'v'];
const RED: Tones = ['r', 'q', 'u'];
const QUILT = ['PQRS', '0%&&', 'TUVX', 'YGH8', 'WzdD'] as const;

function dreamKeys(k: DreamFolk): Record<string, SpriteKey> {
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
/** Arms straight out, and mind the stairs. */
const SLEEPWALK: Record<Beat, Hold> = {
  rest: { main: [20, 4], off: [15, 6], angle: 30 },
  up: { main: [13, -8], off: [14, 3], angle: -24 },
  fwd: { main: [20, -1], off: [14, 5], angle: 56 },
  strike: { main: [22, 8], off: [13, 7], angle: 98 },
};
const CLAWS: Record<Beat, Hold> = {
  rest: { main: [17, 7], off: [5, 14], angle: 62, offAngle: 96 },
  up: { main: [13, -9], off: [-11, -5], angle: -10, offAngle: 320 },
  fwd: { main: [20, -1], off: [8, 4], angle: 56, offAngle: 60 },
  strike: { main: [22, 9], off: [15, 13], angle: 104, offAngle: 112 },
};
const PRAY: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [-7, 10], angle: 8 },
  up: { main: [13, -4], off: [-12, -3], angle: 0 },
  fwd: { main: [15, 1], off: [-9, 4], angle: 26 },
  strike: { main: [18, 5], off: [-9, 7], angle: 60 },
};
const FISTS: Record<Beat, Hold> = {
  rest: { main: [25, 12], off: [-24, 14], angle: 0 },
  up: { main: [24, -11], off: [-25, -9], angle: 0 },
  fwd: { main: [29, 0], off: [-23, 6], angle: 0 },
  strike: { main: [32, 9], off: [-22, 12], angle: 0 },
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
const stageOf = (k: DreamFolk): Stage =>
  k.star === 3 ? (k.body === 'waker' ? TALL : SPREAD) : k.star === 2 && k.body !== 'waker' ? TALL : STAND;
const holdsOf = (k: DreamFolk): Record<Beat, Hold> => {
  if (k.body === 'dune' && k.star === 3) return FISTS;
  if (k.body === 'waker' && k.star === 2) return SLEEPWALK;
  if (k.body === 'mare' && k.star < 3) return CLAWS;
  if (k.body === 'vigil') return AIM;
  return k.body === 'waker' || k.body === 'mare' || k.body === 'woolly' ? BLOW : PRAY;
};
/** It goes on its own legs, not on a person's. */
const beast = (k: DreamFolk): boolean =>
  k.body === 'woolly' || (k.star === 3 && (k.body === 'drowser' || k.body === 'mare' || k.body === 'flock'));

interface Frame {
  readonly hip: Pt;
  readonly chest: Pt;
  readonly wide: number;
  readonly waist: number;
  readonly back: number;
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

  constructor(private readonly k: DreamFolk) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ['0.........YY.', '.%wwwwwwwwwGY', '0.........YY.'] },
      SIGNATURE_PARTS['sig_dream_cap'] as SpritePart,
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
      drowser: { up: [15, 17, 36][more] as number, back: 11.4, wide: 5.2, waist: 5, neck: 10.4 },
      waker: {
        up: 16 + more,
        back: 12.4 + more * 1.4,
        wide: 6.6 + more * 1.2,
        waist: 5.4 + more * 0.6,
        neck: 10.4,
      },
      mare: {
        up: [15, 20, 37][more] as number,
        back: [10.4, 13, 13][more] as number,
        wide: 5.2 + more * 0.3,
        waist: 3.8,
        neck: [9, 6, 10.6][more] as number,
      },
      flock: {
        up: [15, 15, 43][more] as number,
        back: [11, 14, 9][more] as number,
        wide: [5.6, 11, 5.4][more] as number,
        waist: [5.4, 12, 5.4][more] as number,
        neck: 10,
      },
      dune: {
        up: [13, 15, 17][more] as number,
        back: [12, 14, 24][more] as number,
        wide: [6.4, 7.4, 13][more] as number,
        waist: [7.4, 7, 11][more] as number,
        neck: [9.6, 9, 9][more] as number,
      },
      vigil: {
        up: 17 + more * 2,
        back: 11.6 + more * 1.2,
        wide: 5.2 + more * 0.7,
        waist: 4.6 + more * 0.4,
        neck: 10.4,
      },
      woolly: { up: 17, back: 5, wide: 8, waist: 8, neck: 9 },
    }[body];
    const ahead =
      star === 3
        ? (({ drowser: -10, mare: 11, flock: -4 } as Record<string, number>)[body] ?? 0)
        : body === 'mare'
          ? star === 2
            ? -3
            : -1
          : 0;
    const hunch = body === 'mare' ? ([4, 7, 0][more] as number) : body === 'dune' && star === 2 ? 2 : 0;
    const drop = beast(k) ? sink * 0.6 : sink;
    const hip: Pt = [x + ahead + lean * 0.3, foot - up + drop];
    const chest: Pt = [hip[0] + lean + hunch + 0.6, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [cx - 5 + hx + (hunch ? 3 : 0) + (body === 'woolly' ? 13 : 0), cy - neck + hy];
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.2];
    const farSh: Pt = [chest[0] + wide - 1.4, chest[1] + 3.2];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 11]);
    const f: Frame = {
      hip,
      chest,
      wide,
      waist,
      back,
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
    if (beast(k)) this.beast(under, f);
    if (body !== 'woolly') this.trunk(under, f);

    const beneath = (px: number, py: number): string => over.get(px, py) || under.get(px, py);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const long = body === 'dune' && star === 3 ? 18 : body === 'mare' ? 12 : 11;
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(long, Math.max(5.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      return joint(from, to, r, r, 1);
    };
    const carry = (ink: Ink, angle: number, h: Pt): void => {
      if (k.weapon === 'hand') return;
      if (k.weapon === 'bow') {
        this.bow(ink, h, angle, p.drawn ? offHand : null, wave);
        return;
      }
      const w = weaponAt(k.weapon, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    const head = (ink: Ink): void => {
      if (body !== 'woolly')
        ink.limb(
          [cx, cy + 2],
          [headAt[0] + 6, headAt[1] + 8],
          2,
          body === 'dune' && star === 3 ? FAR_SAND : FAR_SKIN,
        );
      ink.stamp(DREAM_FACES[k.face], Math.round(headAt[0]), Math.round(headAt[1]));
      gearOver(ink, k.gear, headAt[0], headAt[1], wave);
      if (body === 'woolly') {
        for (const s of [-1, 1])
          ink.leaf(
            [headAt[0] + 5.6 + s * 4, headAt[1] + 2],
            [headAt[0] + 5.6 + s * 10, headAt[1] + 5 + Math.sin(wave) * 0.6],
            3,
            s < 0 ? MAUVE : FAR_MAUVE,
          );
      }
    };
    if (body !== 'woolly')
      raise(1, (ink) => {
        carry(ink, p.angle, hand);
        this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
        if (body === 'dune' && star < 3 && k.weapon === 'hand') this.handful(ink, hand, wave, f.lift);
      });
    raise(2, head);
    if (body !== 'woolly')
      raise(1, (ink) => {
        if (body === 'mare' && star < 3) carry(ink, p.offAngle ?? 100, offHand);
        this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
        this.held(ink, offHand, f);
      });

    const cap = at(
      'sig_dream_cap',
      Math.max(1, Math.round(headAt[0]) - 5),
      Math.max(1, Math.round(headAt[1]) - 8),
    );
    return [...this.add(rear, `${id}r`), ...this.add(under, `${id}u`), ...this.add(over, `${id}o`), cap];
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
    if (body === 'drowser' && star === 1) {
      // The bed came some of the way.
      cloak(foot - 1, 7, MAUVE, 0);
      patches(ink, [x - 40, x + 30], [cy + 1, foot], 'PQRS', QUILT, 5);
    }
    if (body === 'drowser' && star === 2) cloak(hip[1] + 6, 9, TEAM, 0);
    if (body === 'waker' && star === 2) cloak(foot - 2, 7, LINEN, 0);
    if (body === 'waker' && star === 3) {
      // A cock's tail. He was the first one up.
      const root: Pt = [hip[0] - 3, hip[1] + 1];
      for (let i = 6; i >= 0; i--) {
        const sway = Math.sin(wave + i * 0.7) * 1.2 - flow * 2;
        const top: Pt = [root[0] - 13 - i * 3.4 + sway * 0.4, root[1] - 47 + i * 6.4 - lift * 3];
        const tip: Pt = [root[0] - 25 - Math.sin(i * 0.5) * 5 + sway, root[1] - 15 + i * 4.4 - lift * 2];
        const t = [RED, GOLD, MAUVE, RED, GOLD, DEEP, RED][i] as Tones;
        const on = (u: number): Pt => [
          (1 - u) ** 2 * root[0] + 2 * u * (1 - u) * top[0] + u * u * tip[0],
          (1 - u) ** 2 * root[1] + 2 * u * (1 - u) * top[1] + u * u * tip[1],
        ];
        for (let n = 0; n < 12; n++) {
          const r = 1.2 + Math.sin(((n + 1) / 13) * Math.PI * 0.86) * 1.7;
          ink.limb(on(n / 12), on((n + 1) / 12), r, t);
        }
      }
      cloak(foot - 4, 7, TEAM, 0);
    }
    if (body === 'mare' && star === 2) {
      // She has brought her own hands.
      for (const [i, [ex, ey, tx, ty]] of (
        [
          [-16, -13, -27, -26],
          [-19, -3, -34, -8],
          [-15, 9, -31, 14],
          [7, -16, 16, -30],
        ] as const
      ).entries()) {
        const bob = Math.sin(wave + i * 1.4) * 1.6 - lift * 4;
        shadeArm(ink, [cx - 2, cy + 5], [cx + ex, cy + ey + bob * 0.5], [cx + tx - flow, cy + ty + bob]);
      }
    }
    if (body === 'dune' && star === 1) {
      // It leaks.
      const s: Pt = [cx - 11, cy + 5];
      ink.limb([s[0] + 2, s[1] - 7], [cx + 2, cy + 2], 1.2, ['L', 'M', 'N']);
      ink.blob(s[0], s[1] + 1, 8, 9.4, SAND);
      ink.blob(s[0] + 2, s[1] - 8, 2.8, 2, SAND);
      ink.limb([s[0] - 1, s[1] - 6.4], [s[0] + 5, s[1] - 6.4], 0.8, TEAM);
      ink.leaf([s[0] - 6, s[1] + 6], [s[0] - 8 - flow * 3, foot], 2, SAND);
      ink.blob(s[0] - 8 - flow * 3, foot - 1, 4, 1.6, SAND);
    }
    if (body === 'dune' && star === 2) {
      // Every bin on the street, and what was in it.
      const s: Pt = [cx - 14, cy + 7];
      ink.form(s[1] - 11, s[1] + 12, (t) => [s[0] - 9 + t * 1.6, s[0] + 8 - t * 1.6], STEEL);
      for (const o of [-6, -2, 2, 6])
        ink.limb([s[0] + o, s[1] - 9], [s[0] + o * 0.86, s[1] + 11], 0.4, ['5', '5', '6']);
      ink.blob(s[0], s[1] - 12, 8, 4.6, SAND);
      ink.limb([s[0] - 9.4, s[1] - 11], [s[0] + 8, s[1] - 11], 1.1, STEEL);
      ink.limb([s[0] - 12, s[1] - 19], [s[0] + 5, s[1] - 16 + Math.sin(wave)], 1.4, STEEL);
      cloak(foot - 3, 5, TEAM, 6);
    }
    if (body === 'vigil' && star === 1) cloak(foot - 6, 5, TEAM, 0);
    if (body === 'vigil' && star === 2) {
      cloak(foot - 1, 10, DEEP, 7);
      for (const [ox, oy] of [
        [-11, 13],
        [-15, 22],
        [-9, 24],
      ] as const)
        openEye(ink, [cx + ox - flow * oy * 0.09, cy + oy + Math.sin(wave) * 0.4], 1.7, GOLD);
    }
    if (body === 'vigil' && star === 3) {
      for (const s of [1, -1] as const) eyedWing(ink, [cx + s * 4, cy + 5], s, lift, wave);
      cloak(foot - 3, 6, TEAM, 0);
    }
  }

  // ---------- on foot ----------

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
    const boots = (cloth: Tones, away: Tones, shoe: Tones, r: number): void => {
      for (const s of [1, -1]) {
        const step = s > 0 ? f.far : f.near;
        const to: Pt = [x + s * 3.4 + step[0], foot - 1.4 + step[1]];
        const from: Pt = [hip[0] + s * 2.4, hip[1] + 1];
        const l = Math.max(5, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.51);
        const knee = joint(from, to, l, l, -1);
        ink.limb(from, knee, r, s > 0 ? away : cloth);
        ink.limb(knee, to, r - 0.5, s > 0 ? away : cloth);
        // Slippers.
        ink.limb([to[0] - 0.6, to[1]], [to[0] + 3, to[1]], 1.8, shoe);
        ink.blob(to[0] + 4, to[1] - 1, 1.3, 1.3, LINEN);
      }
    };
    const stripes = (from: number, to: number, on: string, tone: string): void => {
      for (let y = Math.round(from); y <= to; y++)
        for (let px = Math.round(x) - 16; px < x + 18; px++)
          if ((px - Math.round(line(0.5)) + 400) % 4 === 0 && on.includes(ink.get(px, y) || '!'))
            ink.set(px, y, tone);
    };
    if (body === 'drowser') {
      if (star === 3) {
        // Sitting up in it.
        ink.form(cy, hip[1] + 4, (t) => trunk(t), LINEN);
        ink.limb([chest[0] - 4, cy + 2], [chest[0] + 3, cy + 2], 1.2, MOON);
        ink.blob(line(0.5), cy + 6, 1.4, 1.6, GOLD);
        return;
      }
      if (star === 2) {
        cloudBank(ink, x, foot, 13, wave);
        pillow(ink, [x, hip[1] + 6], 13, 5, TEAM);
        for (const s of [-1, 1]) ink.blob(x + s * 14.6, hip[1] + 11, 1.4, 1.8, GOLD);
        for (const s of [1, -1]) {
          const knee: Pt = [hip[0] + s * 9.4, hip[1] + 1];
          ink.limb([hip[0], hip[1]], knee, 2.8, s > 0 ? FAR_LINEN : LINEN);
          ink.limb(knee, [hip[0] - s * 3, hip[1] + 3], 2.2, s > 0 ? FAR_LINEN : LINEN);
          ink.blob(hip[0] - s * 4.4, hip[1] + 3.4, 1.8, 1.4, SKIN);
        }
        ink.form(cy, hip[1] + 1, (t) => trunk(t), LINEN);
        ink.form(cy + 1, hip[1], (t) => [line(t) - 1.6, line(t) + 1], MAUVE);
        belt(1.2, MAUVE);
        return;
      }
      skirt(waist, foot - 3, 'WzdD', 3.4);
      ink.limb([x - 3, foot - 1], [x, foot - 1], 1.5, MAUVE);
      ink.limb([x + 2, foot - 1], [x + 6, foot - 1], 1.5, MAUVE);
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3.1) * 0.5), LINEN);
      ink.limb([hip[0] - waist - 2.6, foot - 4], [hip[0] + waist + 2, foot - 4], 0.8, MOON);
      ink.limb([chest[0] - wide + 1, cy + 2], [chest[0] + wide - 2, cy + 2], 1.8, TEAM);
      belt(1.3, TEAM);
      ink.leaf([hip[0] + 1, hip[1]], [hip[0] + 3 - flow, hip[1] + 10 + sway(1)], 3.6, TEAM);
      return;
    }
    if (body === 'waker') {
      boots(
        star === 3 ? STEEL : LINEN,
        star === 3 ? FAR_STEEL : FAR_LINEN,
        star === 3 ? GOLD : MAUVE,
        2.7 + star * 0.2,
      );
      if (star < 3) stripes(hip[1] + 1, foot - 3, 'Wzd', 'Q');
      else
        for (const s of [f.near, f.far])
          ink.leaf([x - 2 + s[0], foot - 5 + s[1]], [x - 9 + s[0], foot - 7 + s[1]], 2, GOLD);
      if (star === 2) skirt(waist + 0.6, foot - 7, 'TUVX', 2);
      else
        ink.pleats(
          hip[1] - 1,
          hip[1] + 6 + star,
          (u) => [hip[0] - waist - 1 - u * 2, hip[0] + waist + u * 2],
          star === 1 ? 'PQRS' : 'TUVX',
          wave,
        );
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3.1) * 0.7), star === 1 ? MAUVE : STEEL);
      if (star === 1) {
        // Quilted. It was a quilt.
        for (let y = cy + 1; y < hip[1]; y++)
          for (let px = -9; px < 9; px++)
            if (
              ((px + y + 400) % 6 === 0 || (px - y + 400) % 6 === 0) &&
              'PQR'.includes(ink.get(line(0.4) + px, y) || '!')
            )
              ink.set(line(0.4) + px, y, 'S');
      } else {
        ink.form(cy + 2, hip[1], (t) => [line(t) - 3 + t, line(t) + 2.6 - t], star === 2 ? MAUVE : GOLD);
        for (const o of [4, 8])
          ink.limb([line(0.3) - wide * 0.8, cy + o], [line(0.3) + wide * 0.6, cy + o], 0.4, ['5', '5', '6']);
      }
      ink.limb([chest[0] - wide + 1, cy + 1.6], [hip[0] + waist - 1.6, hip[1] - 1], 1.5, TEAM);
      belt(1.3, star === 1 ? ['L', 'M', 'N'] : GOLD);
      return;
    }
    if (body === 'mare') {
      if (star === 3) {
        // Where the woman stops.
        ink.form(cy, hip[1] + 5, (t) => trunk(t, t > 0.7 ? (t - 0.7) * 10 : 0), SKIN);
        ink.form(cy, hip[1] + 3, (t) => trunk(t, 0.4), DEEP);
        ink.form(cy + 1, hip[1] + 2, (t) => [line(t) - 1.6, line(t) + 1.2], MOON);
        ink.limb([hip[0] - 5, hip[1] + 3], [hip[0] + 5, hip[1] + 3], 1.4, GOLD);
        return;
      }
      // There is nothing under it. That is the trouble.
      ink.cloth({
        top: hip[1] - 3,
        bottom: foot,
        edges: (u) => [
          lerp(hip[0], x, u) - waist - Math.sin(u * 2.4) * (5 + star * 3) - flow * u * 5 + sway(u) * 1.6,
          lerp(hip[0], x, u) + waist - 1 + Math.sin(u * 2.4) * (3 + star * 2) - flow * u * 3 + sway(u) * 1.6,
        ],
        tones: NIGHT,
        torn: 9,
        seed: star + 3,
      });
      ink.form(foot - 2, foot, () => [x - 3 - flow * 2, x + 3 - flow * 2], NIGHT);
      for (const s of [-1, 0, 1])
        ink.leaf(
          [hip[0] + s * 3, hip[1]],
          [hip[0] + s * 8 - flow * 3, hip[1] + 11 + sway(1)],
          3.4,
          s === 0 ? TEAM : DEEP,
        );
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 1 ? DEEP : MAUVE);
      ink.limb([chest[0] - wide, cy + 2], [chest[0] + wide - 1, cy + 3], 1.6, star === 1 ? NIGHT : MOON);
      if (star === 2)
        for (const [ox, oy] of [
          [-3, 6],
          [2, 8],
          [-1, 11],
        ] as const)
          ink.blob(line(0.4) + ox, cy + oy, 1.1, 1.3, LINEN);
      belt(1.2, TEAM);
      return;
    }
    if (body === 'flock') {
      if (star === 2) {
        for (const s of [1, -1]) {
          const step = s > 0 ? f.far : f.near;
          const to: Pt = [x + s * 5 + step[0], foot - 2 + step[1]];
          ink.limb([hip[0] + s * 5, hip[1] + 5], [to[0] - 1.6, to[1] - 4], 2.6, s > 0 ? FAR_MAUVE : MAUVE);
          ink.form(to[1] - 3, to[1] + 2, () => [to[0] - 3, to[0] + 2.6], NIGHT);
        }
        wool(ink, [line(0.6), cy + 11], 14.5, 13, LINEN, 13, wave);
        ink.limb([line(0.1) - 7, cy + 1], [line(0.1) + 7, cy + 1], 2, TEAM);
        ink.leaf([line(0.1) + 3, cy + 2], [line(0.1) + 6 - flow, cy + 13 + sway(1)], 4, TEAM);
        return;
      }
      if (star === 3) {
        for (const s of [1, -1])
          ink.limb([hip[0], hip[1] + 1], [hip[0] + 7 + s, hip[1] + 6], 2.4, s > 0 ? FAR_LINEN : LINEN);
        ink.limb([hip[0] + 7, hip[1] + 8], [hip[0] + 9, hip[1] + 13], 1.8, LINEN);
        ink.limb([hip[0] + 9, hip[1] + 14], [hip[0] + 12, hip[1] + 14], 1.7, MAUVE);
      } else {
        boots(LINEN, FAR_LINEN, MAUVE, 2.3);
        stripes(hip[1] + 6, foot - 3, 'Wzd', 'Q');
        skirt(waist, hip[1] + 7, 'PQRS', 2.4);
      }
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3.1) * 0.6), MAUVE);
      ink.form(cy, cy + 4, (t) => [chest[0] - wide + t * 2, chest[0] + wide - 1 - t * 2], TEAM);
      for (const o of [6, 9]) ink.blob(line(0.6), cy + o, 0.9, 0.9, GOLD);
      belt(1.4, TEAM);
      if (star === 1) ink.leaf([hip[0] + 2, hip[1]], [hip[0] + 5 - flow, hip[1] + 9 + sway(1)], 4, TEAM);
      return;
    }
    if (body === 'dune') {
      if (star === 3) {
        this.dune(ink, f);
        return;
      }
      skirt(waist, foot - (star === 1 ? 2 : 3), star === 1 ? 'PQRS' : '0%&&', 3 + star);
      ink.form(cy, hip[1] + 1, (t) => trunk(t, Math.sin(t * 3.1)), star === 1 ? MAUVE : MOON);
      if (star === 1) {
        for (const s of [-1, 1]) {
          ink.limb([x + s * 4, foot - 1], [x + s * 4 + 3, foot - 1], 1.5, DEEP);
          ink.blob(x + s * 4 + 5, foot - 2, 1.2, 1.2, GOLD);
        }
        for (const [ox, oy] of [
          [-6, 4],
          [2, 7],
          [6, 2],
          [-2, 9],
        ] as const)
          ink.set(hip[0] + ox, hip[1] + oy, 'Y');
        belt(1.5, TEAM);
        ink.leaf([hip[0] + 3, hip[1]], [hip[0] + 5 - flow, hip[1] + 8 + sway(1)], 2.4, TEAM);
      } else {
        // Coming to bits at the bottom, as dust does.
        for (let i = 0; i < 9; i++) ink.blob(x - 13 + i * 3.2 - flow, foot - 1.6 - (i % 3), 2.8, 1.6, SAND);
        ink.form(foot - 1, foot, () => [x - 13 - flow, x + 12 - flow], SAND);
        ink.limb([hip[0] - 8, foot - 5], [hip[0] - 4, foot - 10], 0.5, SAND);
        ink.form(cy, cy + 5, (t) => [chest[0] - wide - 1 + t * 2, chest[0] + wide - t * 2], MAUVE);
        belt(1.4, MAUVE);
        ink.form(hip[1] + 1, hip[1] + 9, (t) => [hip[0] - 2.4 - t, hip[0] + 2 + t], TEAM);
      }
      return;
    }
    // The vigil.
    if (star === 3) {
      skirt(waist, foot, 'WzdD', 5);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), LINEN);
      ink.form(
        hip[1],
        foot - 2,
        (u) => [lerp(hip[0], x, u) - 2 - u * 1.6 - flow * u, lerp(hip[0], x, u) + 1.4 + u * 1.6 - flow * u],
        TEAM,
      );
      for (let i = 0; i < 9; i++) {
        const [u, r] = [i % 3, Math.floor(i / 3)];
        ink.leaf(
          [line(0.3) - 4 + u * 4, cy + 2 + r * 4],
          [line(0.3) - 4 + u * 4, cy + 7 + r * 4],
          3.6,
          r % 2 ? MAUVE : MOON,
        );
      }
      openEye(ink, [line(0.5), cy + 7], 2.6, ['1', '2', '3']);
      belt(1.1, GOLD);
      return;
    }
    boots(star === 1 ? MAUVE : DEEP, FAR_MAUVE, star === 1 ? LINEN : NIGHT, 2.4);
    if (star === 1) stripes(hip[1] + 1, foot - 3, 'PQRS', '0');
    ink.pleats(
      hip[1] - 1,
      hip[1] + 5 + star,
      (u) => [hip[0] - waist - u * 2, hip[0] + waist - 1 + u * 2],
      'PQRS',
      wave,
    );
    ink.form(cy, hip[1] + 1, (t) => trunk(t), MAUVE);
    if (star === 1) {
      stripes(cy, hip[1] + 6, 'PQR', '0');
      for (const o of [3, 6, 9]) ink.set(line(0.5), cy + o, 'G');
      ink.limb([chest[0] - wide, cy + 1.6], [chest[0] + wide - 1, cy + 1.6], 1.6, TEAM);
    } else {
      ink.limb([chest[0] - wide, cy + 1.6], [chest[0] + wide - 1, cy + 1.6], 2.2, DEEP);
      openEye(ink, [line(0.5), cy + 7], 2, GOLD);
      belt(1.3, TEAM);
      ink.leaf([hip[0] - 2, hip[1]], [hip[0] - 5 - flow, hip[1] + 9], 3.4, TEAM);
      // It is not even his owl.
      const o: Pt = [chest[0] - wide - 3, cy - 4];
      ink.blob(o[0], o[1], 4.4, 5.6, MOON);
      ink.leaf([o[0] - 2, o[1] - 2], [o[0] - 5, o[1] + 6], 4, DEEP);
      for (const s of [-1, 1]) {
        ink.leaf([o[0] + s * 2, o[1] - 4], [o[0] + s * 4, o[1] - 8], 1.8, MOON);
        ink.blob(o[0] + s * 1.9, o[1] - 2.4, 1.6, 1.6, GOLD);
        ink.set(o[0] + s * 1.9, o[1] - 2.4, 'F');
      }
    }
  }

  /** All of the sand there is. */
  private dune(ink: Ink, f: Frame): void {
    const { hip, chest, wide, waist, foot, x, wave } = f;
    const cy = Math.round(chest[1]);
    // Somebody's bed went under here.
    ink.limb([x - 28, foot - 4], [x - 31, foot - 17], 1.3, WOOD);
    ink.limb([x - 19, foot - 6], [x - 22, foot - 19], 1.3, WOOD);
    ink.limb([x - 30, foot - 14], [x - 21, foot - 16], 1.6, WOOD);
    ink.leaf([x - 22, foot - 9], [x - 14, foot - 14], 5, TEAM);
    ink.form(
      hip[1] - 8,
      foot,
      (t) => {
        const h = waist + (31 - waist) * t ** 1.7;
        return [x - h + Math.sin(t * 9 + wave) * 0.8, x + h - 1 + Math.sin(t * 8 - wave) * 0.8];
      },
      SAND,
    );
    ink.form(
      cy,
      hip[1] + 1,
      (t) => {
        const h = lerp(wide, waist, t ** 0.8) + Math.sin(t * 3) * 1.4;
        const m = lerp(chest[0], hip[0], t);
        return [m - h, m + h - 1];
      },
      SAND,
    );
    for (let i = 0; i < 6; i++) {
      const y = foot - 3 - i * 4;
      const h = 27 - i * 4.4;
      ink.limb([x - h + 5, y + Math.sin(i + wave) * 0.6], [x + h * 0.4, y - 1.4], 0.4, ['c', 'c', 'c']);
    }
    // A robe, as far as sand can be asked to hold one.
    ink.leaf([chest[0] - 11, cy + 2], [hip[0] + 4, hip[1] + 11], 9, MAUVE);
    ink.leaf([chest[0] + 11, cy + 2], [hip[0] - 1, hip[1] + 11], 9, DEEP);
    ink.limb([hip[0] - waist, hip[1] - 1], [hip[0] + waist - 1, hip[1] - 1], 1.8, TEAM);
    ink.leaf([hip[0], hip[1]], [hip[0] + 3, foot - 2], 5, TEAM);
    ink.blob(hip[0], hip[1] - 1, 2.6, 2.4, GOLD);
    // Somebody built on him while he was lying down.
    for (const s of [-1, 1]) {
      const [tx, ty] = [chest[0] + s * 13, cy - 2];
      ink.form(ty - 7, ty + 3, (t) => [tx - 4 - t, tx + 3.4 + t], s < 0 ? SAND : FAR_SAND);
      for (const o of [-4, -0.6, 2.8])
        ink.form(ty - 10, ty - 6, () => [tx + o - 0.6, tx + o + 1], s < 0 ? SAND : FAR_SAND);
      ink.form(ty - 4, ty, () => [tx - 1, tx + 0.6], ['F', 'F', 'F']);
      ink.limb([tx, ty - 9], [tx, ty - 17], 0.4, WOOD);
      ink.leaf([tx, ty - 15], [tx - 6, ty - 14 + Math.sin(wave + s)], 2.6, TEAM);
    }
    // The beard runs, and does not run out.
    ink.form(
      cy - 2,
      hip[1] - 4,
      (t) => [
        chest[0] - 6 * (1 - t ** 1.5) + Math.sin(wave + t * 4) * t,
        chest[0] + 6 * (1 - t ** 1.5) + Math.sin(wave + t * 4) * t,
      ],
      ['a', 'a', 'b'],
    );
  }

  // ---------- on four legs ----------

  private beast(ink: Ink, f: Frame): void {
    const { body } = this.k;
    const { hip, foot, x, wave, flow, near, far } = f;
    /** Four legs: two and two, as a trot goes. */
    const legs = (
      from: number,
      at_: readonly [number, number],
      r: number,
      cloth: Tones,
      away: Tones,
      hoof: (p: Pt, far: boolean) => void,
    ): void => {
      for (const [lx, step, back, isFar] of [
        [at_[1] + 4, near, false, true],
        [at_[0] + 4, far, true, true],
        [at_[1], far, false, false],
        [at_[0], near, true, false],
      ] as const) {
        const top: Pt = [x + lx, from];
        const to: Pt = [x + lx + step[0] * 0.7, foot - 1.6 + step[1]];
        const l = Math.max(4, Math.hypot(to[0] - top[0], to[1] - top[1]) * 0.51);
        const knee = joint(top, to, l, l, back ? 1 : -1);
        ink.limb(top, knee, r, isFar ? away : cloth);
        ink.limb(knee, to, r * 0.66, isFar ? away : cloth);
        hoof(to, isFar);
      }
    };
    const hooves =
      (t: Tones) =>
      ([hx, hy]: Pt): void =>
        ink.form(hy - 2, hy + 1.6, () => [hx - 2.6, hx + 2.6], t);
    if (body === 'woolly') {
      legs(foot - 11, [-11, 6], 1.7, MAUVE, FAR_MAUVE, ([hx, hy]) =>
        ink.form(hy - 1, hy + 1.6, () => [hx - 1.4, hx + 1.4], NIGHT),
      );
      const c: Pt = [x - 2, hip[1] - 1];
      ink.blob(c[0] - 15, c[1] - 2 + Math.sin(wave), 3.4, 3.2, LINEN);
      wool(ink, c, 14, 9.6, LINEN, 12, wave);
      // Somebody has given it a number.
      ink.form(c[1] - 7, c[1] + 6, (t) => [c[0] - 6 - t, c[0] + 4 + t], TEAM);
      ink.limb([c[0] - 1, c[1] - 4], [c[0] - 1, c[1] + 3], 0.8, LINEN);
      return;
    }
    if (body === 'drowser') {
      // The bed. It knows the way.
      const top = hip[1] + 5;
      legs(top + 6, [-24, 18], 2.3, WOOD, ['x', 'y', 'y'], ([hx, hy], isFar) => {
        ink.limb([hx - 1, hy], [hx + 4, hy], 1.9, isFar ? FAR_MAUVE : MAUVE);
        ink.blob(hx + 5, hy - 1.4, 1.5, 1.5, LINEN);
      });
      const [l, r] = [x - 29, x + 27];
      ink.form(top - 21, top + 9, (t) => [l - 2, l + 4 + Math.sin(t * 3.1) * 1.4], WOOD);
      ink.blob(l + 1.4, top - 23, 3.4, 3.4, GOLD);
      ink.form(top, top + 9, () => [l, r], WOOD);
      ink.form(top - 7, top + 9, () => [r - 2, r + 3], WOOD);
      ink.blob(r + 0.6, top - 9, 2.8, 2.8, GOLD);
      ink.form(top - 3, top + 3, () => [l + 4, r - 3], LINEN);
      pillow(ink, [l + 11, top - 8], 7, 6, LINEN);
      // Hills, for the length of her.
      ink.form(
        top - 7,
        top + 6,
        (t) => [lerp(hip[0] - 2, hip[0] - 7, t), r - 3 + Math.sin(t * 3.1) * 1.4],
        MAUVE,
      );
      ink.blob(x + 15, top - 5, 8, 5, MAUVE);
      ink.cloth({
        top: top + 5,
        bottom: top + 13,
        edges: (t) => [x - 14 - flow * t * 2, x + 20 - flow * t * 2 + Math.sin(wave + t * 3)],
        tones: MAUVE,
        torn: 0,
        seed: 2,
      });
      patches(ink, [l, r + 2], [top - 10, top + 14], 'PQRS', QUILT, 6);
      return;
    }
    if (body === 'mare') {
      const c: Pt = [x - 8, hip[1] + 6];
      for (let i = 0; i < 5; i++)
        ink.leaf(
          [c[0] - 15, c[1] - 3],
          [c[0] - 27 - (i % 2) * 4 - flow * 2, c[1] - 6 + i * 6 + Math.sin(wave + i) * 1.6],
          5,
          i % 2 ? MAUVE : MOON,
        );
      legs(c[1] + 3, [-21, 9], 3.6, NIGHT, FAR_NIGHT, ([hx, hy], isFar) => {
        // Where she treads, it glows.
        ink.leaf([hx, hy - 2], [hx - 6 - flow, hy - 6 + Math.sin(wave + hx) * 0.8], 3, isFar ? DEEP : MAUVE);
        ink.form(hy - 2, hy + 1.6, () => [hx - 2.8, hx + 2.8], isFar ? FAR_MOON : MOON);
      });
      ink.blob(c[0] - 9, c[1], 10, 9, NIGHT);
      ink.blob(c[0] + 14, c[1] - 1, 9, 9.6, NIGHT);
      ink.limb([c[0] - 9, c[1] + 0.6], [c[0] + 12, c[1] + 0.6], 7.6, NIGHT);
      ink.limb([c[0] - 12, c[1] - 6.6], [c[0] + 2, c[1] - 6], 0.7, ['&', '&', '&']);
      ink.form(c[1] - 8, c[1] + 7, (t) => [c[0] - 11 - t * 2, c[0] + 5 + t * 2], TEAM);
      ink.limb([c[0] - 13, c[1] + 7], [c[0] + 7, c[1] + 7], 0.9, GOLD);
      openEye(ink, [c[0] - 3, c[1]], 2.4, MAUVE);
      return;
    }
    // One thousand, or thereabouts.
    const c: Pt = [x - 5, hip[1] + 15];
    legs(c[1] + 8, [-16, 8], 2.8, MAUVE, FAR_MAUVE, hooves(NIGHT));
    wool(ink, c, 22, 14, GOLD, 15, wave);
    ink.form(c[1] - 13, c[1] + 7, (t) => [c[0] - 5 - t * 3, c[0] + 9 + t * 3], TEAM);
    ink.limb([c[0] - 8, c[1] + 7], [c[0] + 12, c[1] + 7], 1, MOON);
    const h: Pt = [x + 23, c[1] - 7 + Math.sin(wave) * 0.6];
    ink.limb([h[0] - 8, h[1] + 4], [h[0], h[1]], 6, GOLD);
    ink.limb([h[0], h[1] - 1], [h[0] + 10, h[1] + 6], 4.4, MAUVE);
    ink.blob(h[0] + 12, h[1] + 7, 3, 2.6, FAR_MAUVE);
    ink.set(h[0] + 13, h[1] + 6, 'F');
    ink.limb([h[0] + 9, h[1] + 9.6], [h[0] + 12, h[1] + 9.4], 0.4, ['F', 'F', 'F']);
    ink.limb([h[0] + 3.6, h[1] - 0.4], [h[0] + 6.4, h[1] + 0.6], 0.6, ['F', 'F', 'F']);
    wool(ink, [h[0] - 1, h[1] - 6], 6, 4, GOLD, 7, wave);
    ramHorn(ink, [h[0] - 5, h[1] - 1], 6.6, 1, MOON);
  }

  // ---------- hands ----------

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const pick = (near: Tones, away: Tones): Tones => (far ? away : near);
    const mauve = pick(MAUVE, FAR_MAUVE);
    const linen = pick(LINEN, FAR_LINEN);
    const skin = pick(SKIN, FAR_SKIN);
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    if (body === 'dune' && star === 3) {
      const t = pick(SAND, FAR_SAND);
      ink.blob(from[0], from[1], 6, 5.4, mauve);
      ink.limb(from, elbow, 4.4, t);
      ink.limb(elbow, to, 4.8, t);
      ink.blob(to[0], to[1], 6.4, 5.8, t);
      for (const o of [-3.6, -0.6, 2.4])
        ink.limb([to[0] + o, to[1] + 1], [to[0] + o + 0.6, to[1] + 6], 1.6, t);
      for (const o of [-2, 1])
        ink.limb([to[0] + o, to[1] + 2], [to[0] + o + 0.4, to[1] + 6], 0.4, ['c', 'c', 'c']);
      ink.leaf([to[0], to[1] + 5], [to[0] - 1, to[1] + 19], 2.4, t);
      return;
    }
    const thick =
      body === 'waker' ? 2.3 + star * 0.4 : body === 'mare' ? 1.6 : body === 'flock' && star === 2 ? 3 : 2.1;
    const cloth: Tones =
      body === 'drowser'
        ? linen
        : body === 'waker'
          ? star === 1
            ? mauve
            : pick(STEEL, FAR_STEEL)
          : body === 'mare'
            ? star === 3
              ? pick(DEEP, DEEP)
              : skin
            : body === 'flock'
              ? star === 2
                ? linen
                : mauve
              : body === 'dune'
                ? star === 1
                  ? mauve
                  : pick(MOON, FAR_MOON)
                : mauve;
    ink.blob(from[0], from[1], thick + 0.8, thick + 0.6, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(elbow, to, thick - 0.3, cloth);
    if (body === 'waker') {
      ink.blob(
        from[0],
        from[1] - 0.4,
        thick + 1.8,
        thick + 1,
        star === 3 ? pick(GOLD, FAR_GOLD) : star === 2 ? pick(STEEL, FAR_STEEL) : pick(MOON, FAR_MOON),
      );
      ink.limb(mid(0.4), mid(0.85), thick, pick(STEEL, FAR_STEEL));
    } else if (body === 'mare') {
      ink.limb(mid(0.35), mid(0.8), thick + 0.3, star === 3 ? pick(GOLD, FAR_GOLD) : pick(NIGHT, FAR_NIGHT));
    } else if (body === 'flock' && star === 2) {
      wool(ink, [lerp(from[0], elbow[0], 0.5), lerp(from[1], elbow[1], 0.5)], 4.6, 4.2, linen, 6, 0);
    } else {
      const [sx, sy] = [lerp(elbow[0], to[0], 0.45), Math.min(elbow[1], to[1])];
      const deep = body === 'vigil' && star < 3 ? 2 : 4 + star;
      ink.form(sy - 1, sy + deep, (t) => [sx - 2.4 - t * 1.2, sx + 3 - t * 0.6], cloth);
      ink.limb(
        [sx - 3.4, sy + deep],
        [sx + 2.4, sy + deep],
        0.8,
        body === 'drowser' ? mauve : pick(MOON, FAR_MOON),
      );
    }
    const flesh = body === 'waker' && star > 1 ? pick(STEEL, FAR_STEEL) : skin;
    ink.blob(to[0], to[1], 1.8, 1.8, flesh);
    if (body === 'mare')
      for (const o of [-0.5, 0.3, 1])
        ink.leaf(to, [to[0] + Math.cos(o) * 5, to[1] + Math.sin(o) * 5], 1.3, skin);
  }

  /** A pinch of it. */
  private handful(ink: Ink, [x, y]: Pt, wave: number, lift: number): void {
    ink.blob(x + 1, y - 2, 3, 2, SAND);
    for (let i = 0; i < 7; i++) {
      const a = wave * 0.7 + i * 0.9;
      const r = 4 + i * 1.3 + lift * 2;
      ink.blob(
        x + 3 + Math.cos(a) * r * 0.7,
        y - 6 - i * 0.6 + Math.sin(a) * r * 0.5,
        1.1,
        1.1,
        i % 3 ? SAND : ['Y', 'Y', 'G'],
      );
    }
  }

  /** What the other hand is for. */
  private held(ink: Ink, [x, y]: Pt, f: Frame): void {
    const { body, star } = this.k;
    if (body === 'drowser' && star === 1) pillow(ink, [x + 1, y - 1], 6, 4.6, MOON);
    else if (body === 'waker' && star === 1) {
      // The moon, on his side for once.
      ink.blob(x - 0.5, y, 8.6, 8.6, STEEL);
      ink.blob(x - 0.5, y, 7, 7, MAUVE);
      ink.blob(x - 1, y, 5.4, 5.4, GOLD);
      ink.blob(x + 1.6, y - 1, 4.2, 4.4, MAUVE);
      ink.set(x + 3, y - 2, 'Y');
      ink.set(x + 1, y + 2, 'Y');
    } else if (body === 'waker' && star === 3) {
      const swing = Math.sin(f.wave) * 0.8;
      ink.form(
        y,
        y + 9,
        (t) => [x - 1.6 - t ** 1.6 * 4.4 + swing * t, x + 1.4 + t ** 1.6 * 4.4 + swing * t],
        GOLD,
      );
      ink.limb([x - 6 + swing, y + 9.4], [x + 6 + swing, y + 9.4], 0.9, FAR_GOLD);
      ink.blob(x + swing * 2, y + 11, 1.4, 1.4, NIGHT);
    } else if (body === 'flock' && star === 1) {
      // This one would not settle.
      for (const o of [-4, 3])
        ink.limb([x + o, y + 3], [x + o - 1, y + 9 + Math.sin(f.wave + o) * 0.5], 1, DEEP);
      wool(ink, [x, y + 1], 7.4, 4.8, LINEN, 9, f.wave);
      ink.blob(x - 7, y - 2, 3.4, 3, MAUVE);
      ink.leaf([x - 5, y - 3], [x - 2, y - 5], 2, DEEP);
      ink.limb([x - 9, y - 2], [x - 7.6, y - 2], 0.4, ['F', 'F', 'F']);
    } else if (body === 'drowser' && star === 2) {
      for (const [ox, oy] of [
        [-3, -5],
        [2, -8],
        [-1, -12],
      ] as const) {
        const d = Math.sin(f.wave + oy) * 0.8;
        ink.limb([x + ox - 1.2, y + oy + d], [x + ox + 1.2, y + oy + d], 0.4, GOLD);
        ink.limb([x + ox, y + oy - 1.2 + d], [x + ox, y + oy + 1.2 + d], 0.4, GOLD);
      }
    }
  }

  /** The vigil's bows: a bent bedslat; one with an eye to it; a gold one, for company. */
  private bow(ink: Ink, [x, y]: Pt, angle: number, draw: Pt | null, wave: number): void {
    const { star } = this.k;
    const a = (angle * Math.PI) / 180;
    // `u` runs up the bow, `v` out towards what it is aimed at.
    const at_ = (u: number, v: number): Pt => [
      x + Math.sin(a) * u + Math.cos(a) * v,
      y - Math.cos(a) * u + Math.sin(a) * v,
    ];
    const half = 14 + star * 2;
    const bend = (u: number): number => -((u / half) ** 2) * (draw ? 8 : 5.4);
    const tones = star === 1 ? WOOD : star === 2 ? DEEP : GOLD;
    for (let u = -half; u < half; u += 2) {
      const r = 1.6 - Math.abs(u / half) * 0.7;
      ink.limb(at_(u, bend(u)), at_(u + 2, bend(u + 2)), r, tones);
    }
    const [top, low] = [at_(half, bend(half)), at_(-half, bend(-half))];
    const pull = draw ?? at_(0, bend(half));
    ink.limb(top, pull, 0.3, ['0', '0', '0']);
    ink.limb(pull, low, 0.3, ['0', '0', '0']);
    if (draw) {
      ink.limb(draw, at_(0, 7), 0.4, ['w', 'w', 'w']);
      ink.leaf(at_(0, 5), at_(0, 10), 2.4, GOLD);
    }
    for (const e of [top, low]) ink.blob(e[0], e[1], 1.3, 1.3, GOLD);
    if (star > 1) openEye(ink, at_(0, 1.4 + Math.sin(wave) * 0.1), 2, star === 2 ? GOLD : ['1', '2', '3']);
    else ink.limb(at_(-2.4, 0), at_(2.4, 0), 1.8, MAUVE);
  }

  // ---------- off to sleep ----------

  /** Nobody dies of it. They are tucked in. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x = this.stage.anchor.x - 24;
    if (body === 'woolly') {
      wool(ink, [x + 24, f - 8], 15, 8, LINEN, 12, 0);
      ink.form(f - 13, f - 1, (t) => [x + 16 - t, x + 27 + t], TEAM);
      ink.stamp(DREAM_FACES.sheep, x + 34, f - 12);
      return [...this.add(ink, 'fallen'), at('sig_dream_cap', x + 29, f - 20)];
    }
    const big = beast(k) || (body === 'dune' && star === 3);
    const long = big ? 46 : 32 + star * 2;
    const high = big ? 15 : 8 + star;
    pillow(ink, [x + long + 5, f - 4], 9, 4.4, LINEN);
    const head = new Ink(120, 120, 118);
    gearBehind(head, k.gear, 50, 60, 0);
    head.stamp(DREAM_FACES[k.face], 50, 60);
    gearOver(head, k.gear, 50, 60, 0);
    head.each((px, py, ch) => {
      if (py > 71 || py < 53 || px < 46) return;
      ink.set(x + long - 1 + (70 - py), Math.min(f, f - 4 - Math.max(-3, px - 52)), ch);
    });
    if (body === 'mare' && star === 3)
      for (const o of [4, 14]) ink.limb([x + o, f - 3], [x + o - 7, f - 1], 2, NIGHT);
    ink.form(f - high, f, (t) => [x + 3 - t * 4 + (1 - t) ** 3 * 14, x + long + 1 + t], MAUVE);
    patches(ink, [x - 6, x + long + 4], [f - high, f], 'PQRS', QUILT, 6);
    ink.limb([x + long, f - high], [x + long + 1, f - 1], 1.4, LINEN);
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const ink = this.canvas();
    const { w: wide, floor } = this.stage;
    if (this.k.weapon === 'hand') return [];
    if (this.k.weapon === 'bow') {
      this.bow(ink, [wide - 22, floor - 1], 270, null, 0);
      return this.add(ink, 'dropped');
    }
    const w = weaponAt(this.k.weapon, 270, null);
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: DreamFolk, d: Drawer): Rig {
  return {
    holds: holdsOf(k),
    style: k.body === 'vigil' ? 'shoot' : ['waker', 'mare', 'woolly'].includes(k.body) ? 'melee' : 'spell',
    hover: false,
    armBusy: k.body !== 'dune',
    shield: k.body === 'waker' && k.star === 1,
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
export function dreamfolk(k: DreamFolk): SpriteDef {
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
      offhand: k.body === 'waker' && k.star === 1 ? 'moon_shield' : null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'dream', legs: 'linen', garb: 'dream', trim: 'dreamMoon', headwear: 'dreamMoon' },
    },
    keys: dreamKeys(k),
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
