/**
 * The Orc Warbands' body builder (spec 0150), drawn from joints (`joints.ts`) like the other faction kits. No
 * necks, long arms, heads carried low in front of the shoulders, and one body to a line:
 *
 *   reaver   hunched and wiry, a chopper in each fist
 *   hurler   all leg and arm, a bundle of spears on the back
 *   rider    on a war wolf (`warwolf.ts`)
 *   shaman   bent double under her hides, a skull on her rod
 *   gut      mostly stomach
 *   boss     shoulders like a door, war banners behind them; the Bloodking stands a head over everyone
 *
 * One idea grows with the stars: the rage. A first star wears paint, a second wears what it killed, and a third
 * burns: the blood on its weapons has caught fire. The side's colour is the loincloth, the banners, the blanket.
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
  FLOOR,
  H,
  joint,
  jointAnims,
  plantedAnims,
  SLASH,
  W,
  weaponAt,
  type Beat,
  type Hold,
  type Pose,
  type Rig,
} from './joints';
import type { OrcWeapon } from './orcArms';
import { ORC_FACES, ORC_GEAR, type OrcFace, type OrcGear } from './orcHeads';
import { drawWolf, fallenWolf, wolfDrop, WOLF_SEAT } from './warwolf';

export interface OrcUnit {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'reaver' | 'hurler' | 'rider' | 'shaman' | 'gut' | 'boss';
  readonly weapon: OrcWeapon;
  readonly offhand?: OrcWeapon;
  readonly style: 'melee' | 'throw' | 'spell';
  readonly face: OrcFace;
  readonly gear: OrcGear;
  /** Hair, and a rider's wolf. */
  readonly hair?: string;
  readonly coat?: string;
  /** An act boss stands twice as large. */
  readonly scale?: 2;
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'efgn',
  '123',
  'TUVX',
  'LMN',
  'wxy',
  '5678',
  'abc',
  'Wzd',
  'ABCD',
  'GHI',
  '0%&@',
  '~!?=',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const HIDE: Tones = ['P', 'Q', 'R'];
const FAR_HIDE: Tones = ['Q', 'R', 'S'];
const LEATHER: Tones = ['L', 'M', 'N'];
const TEAM: Tones = ['T', 'U', 'V'];
const WOOD: Tones = ['w', 'x', 'y'];
const IRON: Tones = ['5', '6', '7'];
const BONE: Tones = ['W', 'z', 'd'];
const FIRE: Tones = ['a', 'b', 'c'];
const ROCK: Tones = ['A', 'B', 'C'];
const MOSS: Tones = ['G', 'H', 'I'];

function orcKeys(unit: string, hair = 'hairDark', coat = 'stone'): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    Y: { ramp: 'gold', tone: 0 },
    s: { ramp: 'steel', tone: 0 },
    ...group('skinOrc', 'klm'),
    ...group(hair, 'hij'),
    ...group('orcHide', 'PQRS'),
    ...group('orcHide', 'efgn'),
    ...group('umber', '123'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('darkSteel', '5678'),
    ...group('ember', 'abc'),
    ...group('linen', 'Wzd'),
    ...group('stone', 'ABCD'),
    ...group('moss', 'GHI'),
    ...group(coat, '0%&@'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

const CHOP: Record<Beat, Hold> = {
  rest: { main: [16, 13], off: [-10, 13], angle: 52, offAngle: 214 },
  up: { main: [13, -4], off: [-12, -1], angle: -24, offAngle: -52 },
  fwd: { main: [18, 4], off: [-13, 6], angle: 62, offAngle: -80 },
  strike: { main: [18, 9], off: [7, 13], angle: 98, offAngle: 74 },
};
const HURL: Record<Beat, Hold> = {
  rest: { main: [16, 12], off: [-7, 14], angle: 9 },
  up: { main: [-6, -3], off: [15, 2], angle: 76 },
  fwd: { main: [10, -6], off: [6, 10], angle: 82 },
  strike: { main: [18, 6], off: [-9, 10], angle: 100 },
};
const RIDE: Record<Beat, Hold> = {
  rest: { main: [16, 6], off: [9, 11], angle: 30 },
  up: { main: [11, -6], off: [9, 10], angle: -28 },
  fwd: { main: [18, 2], off: [8, 10], angle: 62 },
  strike: { main: [18, 9], off: [7, 11], angle: 102 },
};
const ROD: Record<Beat, Hold> = {
  rest: { main: [15, 10], off: [-6, 13], angle: 3 },
  up: { main: [13, 2], off: [-12, 0], angle: 4 },
  fwd: { main: [14, 4], off: [-11, 7], angle: 34 },
  strike: { main: [14, 5], off: [-11, 9], angle: 56 },
};
const SMASH: Record<Beat, Hold> = {
  rest: { main: [18, 14], off: [-14, 15], angle: 20 },
  up: { main: [15, -5], off: [-13, 11], angle: -30 },
  fwd: { main: [20, 3], off: [-14, 13], angle: 54 },
  strike: { main: [16, 12], off: [-15, 13], angle: 104 },
};
const isKing = (k: OrcUnit): boolean => k.body === 'boss' && k.star === 3;
function holdsOf(k: OrcUnit): Record<Beat, Hold> {
  if (k.style === 'throw') return HURL;
  if (k.style === 'spell') return ROD;
  if (k.body === 'rider') return RIDE;
  if (k.body === 'reaver') return CHOP;
  if (!isKing(k)) return SMASH;
  const far = (h: Hold): Hold => ({
    ...h,
    main: [h.main[0] + 4, h.main[1] + 5],
    off: [(h.off?.[0] ?? 0) - 4, (h.off?.[1] ?? 0) + 6],
  });
  return {
    rest: far(SMASH.rest),
    up: far(SMASH.up),
    fwd: far(SMASH.fwd),
    strike: { ...far(SMASH.strike), main: [15, 18] },
  };
}

interface Stage {
  readonly w: number;
  readonly h: number;
  readonly floor: number;
  readonly anchor: { readonly x: number; readonly y: number };
  /** Where the shared effects go on this frame. */
  readonly fx: Pt;
}
const IN = 6;
const KING = 24;
const STAND: Stage = { w: W, h: H, floor: FLOOR, anchor: { x: ANCHOR.x + IN, y: ANCHOR.y }, fx: [IN, 0] };
const TALL: Stage = {
  w: W + 10,
  h: H + KING,
  floor: FLOOR + KING,
  anchor: { x: ANCHOR.x + IN + 4, y: ANCHOR.y + KING },
  fx: [IN + 14, 14],
};
const MOUNTED: Stage = { w: 120, h: 102, floor: 96, anchor: { x: 48, y: 98 }, fx: [22, 4] };
const stageOf = (k: OrcUnit): Stage => (k.body === 'rider' ? MOUNTED : isKing(k) ? TALL : STAND);

/** Tongues of burning blood along a line, licking up. */
function blaze(ink: Ink, a: Pt, b: Pt, n: number, tall: number, wave: number): void {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const at0: Pt = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    const up = tall * (0.6 + 0.4 * Math.sin(wave * 2 + i * 2.1)) * (0.7 + scatter(i + 3) * 0.5);
    const tip: Pt = [at0[0] - 1.6 + Math.sin(wave + i) * 1.4, at0[1] - up];
    ink.limb(at0, [lerp(at0[0], tip[0], 0.6), lerp(at0[1], tip[1], 0.6)], 1.9, ['b', 'c', 'c']);
    ink.limb([lerp(at0[0], tip[0], 0.5), lerp(at0[1], tip[1], 0.5)], tip, 0.9, ['b', 'b', 'c']);
    ink.blob(at0[0], at0[1] - 1, 1, 1.2, ['a', 'a', 'b']);
  }
}

/** A skull that hangs from things. */
function trophy(ink: Ink, x: number, y: number, r: number, eyes = 'F'): void {
  ink.blob(x, y - r * 0.15, r * 1.08, r * 0.85, BONE);
  // The jaw is narrower than the brow, with gaps between the teeth.
  ink.limb([x - r * 0.45, y + r * 0.85], [x + r * 0.45, y + r * 0.85], r * 0.4, ['z', 'z', 'd']);
  if (r >= 3) for (const dx of [-1, 1]) ink.set(x + dx, y + r * 1.15, 'F');
  const wide = r >= 3 ? 2 : 1;
  for (const side of [-1, 1])
    for (let i = 0; i < wide; i++)
      for (let k = 0; k < wide; k++) ink.set(x + side * (r * 0.42 + i * 0.9), y + k * 0.9 - 0.2, eyes);
  if (r >= 3) ink.set(x, y + r * 0.55, 'F');
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: OrcUnit) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_orc_skull'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    if (k.style === 'throw')
      this.parts.set('flight', {
        id: 'flight',
        rows: weaponAt(k.weapon, 90, null).part.rows.map((r) => r.slice(-24)),
      });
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
          ? { ...f, x: this.stage.w - 27 }
          : { ...f, x: Math.min(f.x + ox, this.stage.w - 14), y: Math.max(f.y + oy, 2) },
      ),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sink = p.sink ?? 0;
    const lean = p.lean ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const under = this.canvas();
    const over = this.canvas();
    const king = isKing(k);
    const rider = body === 'rider';
    const gut = body === 'gut';
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);
    // Reavers and brutes put on height and bulk with each star.
    const grown = star - 1;
    const stand = {
      reaver: 15.4 + grown * 0.8,
      hurler: 20,
      rider: 0,
      shaman: 14.6,
      gut: 13,
      boss: king ? 22 : 16.4,
    }[body];
    const hip: Pt = rider
      ? [WOLF_SEAT[0] + (p.dx ?? 0) * 0.6, WOLF_SEAT[1] + wolfDrop(p)]
      : [x0, floor - stand + sink];
    const back = {
      reaver: 12.4 + grown * 1.4,
      hurler: 13,
      rider: 13,
      shaman: 11,
      gut: 17 + grown,
      boss: king ? 20 : 15.6,
    }[body];
    const stoop = { reaver: 4, hurler: 2, rider: 2, shaman: 5, gut: 1, boss: 1 }[body];
    const chest: Pt = [hip[0] + lean + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const wide = {
      reaver: 8.6 + grown * 0.8,
      hurler: 6.8 + grown * 0.5,
      rider: 8,
      shaman: 6.4,
      gut: 10.4,
      boss: king ? 14.4 : 11.4,
    }[body];
    const waist = {
      reaver: 5.2 + grown * 0.5,
      hurler: 4.4,
      rider: 5.4,
      shaman: 6.4,
      gut: 10,
      boss: king ? 8.4 : 6.6,
    }[body];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1.4, chest[1] + 3.6];
    const farSh: Pt = [chest[0] + wide - 1.4, chest[1] + 3.6];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-9, 13]);

    if (body === 'reaver' && star === 3) this.whirl(under, chest, wave, false);
    this.behind(under, p, hip, chest, wide);
    if (rider) drawWolf(under, p, star, floor);

    // ---- legs ----
    if (rider) {
      const foot: Pt = [hip[0] + 6 - flow, hip[1] + 15];
      const knee: Pt = [hip[0] + 8, hip[1] + 6];
      under.limb([hip[0], hip[1] + 1], knee, 3.4, SKIN);
      under.limb(knee, foot, 2.6, HIDE);
      under.limb(foot, [foot[0] + 4, foot[1] + 0.6], 1.9, LEATHER);
    } else if (body !== 'shaman') {
      const spread = { reaver: 5.4, hurler: 4.6, gut: 7.4, boss: king ? 7.4 : 5.8 }[body];
      const thick = { reaver: 3.1, hurler: 2.4, gut: 4.2, boss: king ? 5 : 3.9 }[body];
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const from: Pt = [hip[0] + side * spread * 0.6, hip[1] + 2];
        const foot: Pt = [x0 + side * spread + (d?.[0] ?? 0), floor - 1.6 + (d?.[1] ?? 0)];
        const bone = (stand - 3) / 2 + (body === 'reaver' ? 1.6 : 0.8);
        const knee = joint(from, foot, bone, bone, -1);
        const skin = far ? FAR_SKIN : SKIN;
        under.limb(from, knee, thick, skin);
        under.limb(knee, foot, thick - 0.8, skin);
        // Hide wrapped round the shin, big bare toes.
        const mid: Pt = [lerp(knee[0], foot[0], 0.25), lerp(knee[1], foot[1], 0.25)];
        under.limb(
          mid,
          [lerp(knee[0], foot[0], 0.8), lerp(knee[1], foot[1], 0.8)],
          thick - 0.4,
          star === 1 ? (far ? ['2', '3', '3'] : ['1', '2', '3']) : far ? FAR_HIDE : HIDE,
        );
        if (star > 1) under.limb([knee[0], knee[1] + 1], [knee[0] + 3, knee[1] - 1], 1.1, king ? FIRE : BONE);
        under.limb(foot, [foot[0] + 4, foot[1] + 0.4], 1.9, skin);
        for (const t of [3, 5]) under.set(foot[0] + t, foot[1] + 1.4, 'W');
      }
    }

    // ---- the trunk ----
    if (body === 'shaman') {
      // Hides over hides, down to the ground.
      under.cloth({
        top: hip[1] - 5,
        bottom: floor,
        edges: (t) => [hip[0] - 6 - t * 5 - flow * t * 2 + sway(t), hip[0] + 6 + t * 4 - flow * t + sway(t)],
        tones: HIDE,
        torn: 4,
      });
      for (const f of [3, -4]) under.limb([hip[0] + f, floor - 0.6], [hip[0] + f + 3.4, floor], 1.4, SKIN);
    }
    under.form(
      cy,
      hip[1] + 1,
      (t) => {
        const m = lerp(chest[0], hip[0], t);
        const h = lerp(wide, waist, t ** 0.75);
        return [m - h, m + h - 1];
      },
      body === 'shaman' ? HIDE : SKIN,
    );
    if (gut) this.gut(under, hip, chest, wave);
    if (gut && star === 2)
      // A butcher's harness: two broad straps down to the belt.
      for (const side of [-1, 1]) {
        const top: Pt = [chest[0] + side * (wide - 3), cy + 1];
        under.limb(top, [hip[0] + side * (waist - 1) + 1, hip[1] - 1], 1.7, HIDE);
        under.limb(top, [top[0] + side * 0.6, top[1] + 3], 0.7, BONE);
      }
    if (!gut && body !== 'shaman') {
      // Slabs of chest, a line down the belly.
      const m = chest[0] + 0.6;
      under.blob(m - wide * 0.4, cy + 4.4, wide * 0.4, 2.6, ['k', 'k', 'l']);
      under.blob(m + wide * 0.36, cy + 4.4, wide * 0.36, 2.6, ['k', 'l', 'l']);
      for (let i = -wide * 0.7; i < wide * 0.64; i++)
        under.set(m + i, cy + 7.4 - Math.abs(Math.abs(i) - wide * 0.35) * 0.3, 'm');
      for (let y = cy + 5; y < hip[1] - 1; y++) under.set(lerp(m, hip[0], (y - cy) / back), y, 'm');
      for (const f of [0.6, 0.78])
        for (const s of [-1, 1])
          under.limb(
            [lerp(m, hip[0], f) + s * 1.4, cy + back * f],
            [lerp(m, hip[0], f) + s * 3, cy + back * f],
            0.4,
            ['m', 'm', 'm'],
          );
      if (star > 1 || body === 'boss')
        // War paint, in what paints best.
        for (const i of [0, 1, 2])
          under.limb([m - wide * 0.7 + i * 2.6, cy + 2], [m - wide * 0.7 + i * 2.6 + 1, cy + 8], 0.6, HIDE);
      if (body === 'hurler' && star > 1) {
        // A jerkin of raw hide, laced down the front and open at the neck.
        under.form(
          cy + 2,
          hip[1],
          (t) => {
            const c = lerp(chest[0], hip[0], t);
            const h = lerp(wide, waist, t ** 0.75) + 0.4;
            return [c - h, c + h - 1];
          },
          HIDE,
        );
        under.form(cy, cy + 6, (t) => [m - 3 + t * 3, m + 3 - t * 3], SKIN);
        for (let y = cy + 7; y < hip[1] - 2; y += 2) under.limb([m - 2, y], [m + 1.4, y + 0.6], 0.5, BONE);
      }
      if (body === 'reaver' && star > 1) {
        // The ribs of something large, worn as a breastplate.
        for (const f of [0.14, 0.34, 0.54, 0.74]) {
          const c = lerp(m, hip[0], f);
          const h = lerp(wide, waist, f) - 0.6;
          const y = cy + 1 + back * f;
          under.limb([c - h, y - 1.4], [c, y + 0.8], 0.9, BONE);
          under.limb([c + h, y - 1.4], [c, y + 0.8], 0.9, ['z', 'd', 'd']);
        }
        under.limb([m, cy + 2], [hip[0], hip[1] - 2], 1.1, BONE);
      }
      // One strap over the shoulder, teeth on it.
      const [a, b]: [Pt, Pt] = [
        [farSh[0] - 2, cy],
        [hip[0] - waist, hip[1] - 2],
      ];
      under.limb(a, b, 1.5, LEATHER);
      for (let i = 1; i < 6; i++)
        under.limb(
          [lerp(a[0], b[0], i / 6), lerp(a[1], b[1], i / 6)],
          [lerp(a[0], b[0], i / 6) + 0.6, lerp(a[1], b[1], i / 6) + 2],
          0.5,
          BONE,
        );
    }
    if (body === 'shaman') {
      // Strings of teeth.
      for (const r of [3.4, 6])
        for (let i = 0; i <= 8; i++)
          under.set(chest[0] - 5 + i * 1.25, cy + 3 + Math.sin((i / 8) * Math.PI) * r, i % 2 ? 'W' : 'z');
    }

    // ---- the loincloth ----
    const long = { reaver: 10 + star, hurler: 13, rider: 5, shaman: 12, gut: 10, boss: king ? 18 : 13 }[body];
    under.cloth({
      top: hip[1] - (gut ? -1 : 1),
      bottom: Math.min(floor - 1, hip[1] + long),
      edges: (t) => [
        hip[0] - waist * 0.72 - t * 1.4 - flow * t * 3 + sway(t),
        hip[0] + waist * 0.72 + t - flow * t * 2.4 + sway(t),
      ],
      tones: TEAM,
      torn: 4,
      seed: star,
    });
    under.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], gut ? 1.4 : 1.8, HIDE);
    trophy(under, hip[0] + 1, hip[1] + 0.4, king ? 3.4 : 2.4, king ? 'a' : 'F');
    if (star > 1 && !rider) {
      trophy(under, hip[0] - waist - 0.4, hip[1] + 5 + sway(0.5), 2.4);
      if (star === 3) trophy(under, hip[0] + waist, hip[1] + 5 + sway(0.6), 2.2);
    }

    // ---- everything over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const reach = Math.min(
        king ? 15 : body === 'hurler' ? 11 : 10.4,
        Math.max(6.6, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1.2),
      );
      const elbow = joint(from, to, reach, reach, 1);
      const thick = { reaver: 3.2, hurler: 2.3, rider: 3.1, shaman: 2.2, gut: 4, boss: king ? 5 : 4 }[body];
      const skin = far ? FAR_SKIN : SKIN;
      const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
      ink.blob(from[0], from[1], thick + 1, thick + 0.8, skin);
      ink.limb(from, elbow, thick, skin);
      ink.limb(elbow, to, thick - 0.7, skin);
      ink.limb(mid(0.3), mid(0.8), thick - 0.3, body === 'boss' && star > 1 ? IRON : far ? FAR_HIDE : HIDE);
      if (star > 1)
        for (const f of [0.35, 0.7])
          ink.limb(
            mid(f),
            [mid(f)[0] - 1.6, mid(f)[1] - thick - 1.2],
            0.6,
            king ? FIRE : body === 'boss' ? ['s', '5', '6'] : BONE,
          );
      if (gut && star === 3) {
        // Rock over the shoulder, and down the arm.
        ink.blob(from[0] - (far ? -1 : 1), from[1] - 2, 6.6, 5, ROCK);
        ink.limb([from[0] - 4, from[1] - 2], [from[0] + 2, from[1] + 1], 0.6, FIRE);
        ink.limb([from[0] - 4, from[1] - 6], [from[0] + 2, from[1] - 6.6], 1.2, MOSS);
        ink.blob(elbow[0], elbow[1], thick, thick - 0.6, ROCK);
      }
    };
    const fist = (ink: Ink, h: Pt, far: boolean): void => {
      const r = { reaver: 2.4, hurler: 2, rider: 2.4, shaman: 1.8, gut: 3, boss: king ? 3.6 : 2.9 }[body];
      ink.blob(h[0], h[1], r, r, far ? FAR_SKIN : SKIN);
      for (const o of [-0.8, 0.8]) ink.set(h[0] + r * 0.6, h[1] + o * r * 0.6, 'm');
    };
    const hold = (ink: Ink, what: OrcWeapon, h: Pt, angle: number): void => {
      const w = weaponAt(what, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    raise(1, (ink) => {
      if (!p.thrown) hold(ink, k.weapon, hand, p.angle);
      arm(ink, farSh, hand, true);
      fist(ink, hand, true);
    });

    // ---- the head, low and forward ----
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 8 + hx + { reaver: 4, hurler: 2, rider: 3, shaman: 4, gut: 2, boss: 2 }[body];
    const headY = cy - { reaver: 6, hurler: 9, rider: 7, shaman: 6, gut: 6, boss: 7 }[body] + hy;
    raise(2, (ink) => {
      ink.limb([cx, cy + 2], [headX + 8, headY + 7], gut || king ? 5 : 3.4, FAR_SKIN);
      ink.stamp(ORC_FACES[k.face], headX, headY);
      const g = ORC_GEAR[k.gear];
      ink.stamp(g.rows, headX + g.at[0], headY + g.at[1]);
    });

    // ---- the near arm ----
    raise(1, (ink) => {
      if (k.offhand) hold(ink, k.offhand, offHand, p.offAngle ?? 200);
      arm(ink, nearSh, offHand, false);
      fist(ink, offHand, false);
      if (body === 'boss' && star === 1) {
        // A shield of hide, stretched on whatever was round.
        const [x, y] = [offHand[0] - 1, offHand[1]];
        ink.blob(x, y, 9, 9, WOOD);
        ink.blob(x, y, 7.4, 7.4, TEAM);
        for (let i = 0; i < 8; i++)
          ink.limb(
            [x + Math.cos(i * 0.785) * 8, y + Math.sin(i * 0.785) * 8],
            [x + Math.cos(i * 0.785) * 9.6, y + Math.sin(i * 0.785) * 9.6],
            0.6,
            BONE,
          );
        trophy(ink, x, y - 0.4, 3.4);
      }
      if (body === 'shaman' && star === 1) {
        // A bowl of it.
        ink.form(
          offHand[1] - 3,
          offHand[1] + 1,
          (t) => [offHand[0] - 4 + t * 1.6, offHand[0] + 5 - t * 1.6],
          BONE,
        );
        ink.limb([offHand[0] - 3, offHand[1] - 3], [offHand[0] + 4, offHand[1] - 3], 0.8, ['e', 'P', 'Q']);
      }
    });
    if (body === 'reaver' && star === 3) this.whirl(over, chest, wave, true);
    const sig = SIGNATURE_PARTS['sig_orc_skull']?.rows ?? [];
    const spot: Pt = [Math.round(nearSh[0]) - 8, Math.round(nearSh[1]) - Math.round(sig.length / 2) - 2];
    return [
      ...this.add(under, `${id}u`),
      ...this.add(over, `${id}o`),
      at('sig_orc_skull', Math.max(2, spot[0]), spot[1]),
    ];
  }

  /** Burning blood flung round him as he spins, the near half or the far half. */
  private whirl(ink: Ink, [cx, cy]: Pt, wave: number, near: boolean): void {
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + wave / 2;
      if (Math.sin(a) > 0 !== near) continue;
      const spot = (b: number): Pt => [cx - 3 + Math.cos(b) * 23, cy + 13 + Math.sin(b) * 8 + (i % 3) - 1];
      const r = 0.9 + scatter(i + 5) * 1.1;
      ink.limb(spot(a - 0.26), spot(a), r * 0.6, ['c', 'c', 'c']);
      const q = spot(a);
      ink.blob(q[0], q[1], r, r, ['a', 'b', 'c']);
    }
  }

  /** The stomach, and what each star has done to it. */
  private gut(ink: Ink, hip: Pt, chest: Pt, wave: number): void {
    const { star } = this.k;
    const [bx, by] = [lerp(chest[0], hip[0], 0.5) + 2.4, hip[1] - 6 + Math.sin(wave) * 0.4];
    ink.blob(bx, by, 13 + star * 0.4, 11, star === 3 ? ROCK : SKIN);
    ink.blob(bx + 1, by - 1, 10, 8.4, ['k', 'k', 'l']);
    if (star === 2) {
      // A second mouth, painted on.
      for (let i = -8; i <= 8; i++) {
        const y = by + 2 - (i / 8) ** 2 * 4.6;
        ink.limb([bx + 1 + i, y - 1.6], [bx + 1 + i, y + 2.6 - Math.abs(i) * 0.2], 0.6, HIDE);
        if (i % 2 === 0) {
          ink.limb([bx + 1 + i, y - 1.8], [bx + 1 + i, y - 0.4], 0.5, BONE);
          ink.set(bx + 1 + i, y + 2.4 - Math.abs(i) * 0.2, 'W');
        }
      }
      for (const s of [-1, 1]) ink.limb([bx + 1 + s * 5, by - 6], [bx + 1 + s * 2.4, by - 4.6], 1, HIDE);
      return;
    }
    ink.blob(bx + 3, by + 1, 1, 1, ['m', 'm', 'm']);
    if (star === 1) {
      for (const i of [0, 1, 2])
        ink.limb([bx - 6 + i * 3, by - 5], [bx - 5 + i * 3, by + 1], 0.5, ['m', 'm', 'm']);
      return;
    }
    // Plates of stone, fire in the cracks between them.
    for (const [x, y, rx, ry] of [
      [-7, -3, 5, 5],
      [-8, 5, 5, 4],
      [1, 8, 6, 3.4],
      [9, 4, 4, 4.4],
    ] as const) {
      ink.blob(bx + x, by + y, rx + 0.9, ry + 0.9, ['b', 'b', 'c']);
      ink.blob(bx + x, by + y, rx, ry, ROCK);
    }
  }

  /** Banners, spears, spirits. */
  private behind(ink: Ink, p: Pose, hip: Pt, chest: Pt, wide: number): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const king = isKing(this.k);
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const top = this.stage === STAND ? 17 : 5;
    const rags = (bottom: number, out: number, tones: Tones, seed: number): void =>
      ink.cloth({
        top: cy + 1,
        bottom: Math.min(floor - 1, bottom),
        edges: (t) => [
          cx - wide - 1 - t * out - flow * 3.2 * t + sway(t),
          cx + wide - 3 - flow * 3 * t + sway(t),
        ],
        tones,
        torn: 6,
        seed,
      });
    if (body === 'reaver' && star > 1) rags(hip[1] + 7 + star, 4, HIDE, 5);
    if (body === 'rider' && star > 1) rags(hip[1] + 6, 8, HIDE, 2);
    if (body === 'hurler') {
      const n = 2 + star;
      if (star < 3)
        for (let i = 0; i < n; i++) {
          const a = ((-58 + i * 17) * Math.PI) / 180;
          const root: Pt = [cx - 2, cy + 11];
          const tip: Pt = [root[0] + Math.sin(a) * 27, Math.max(top, root[1] - Math.cos(a) * 27)];
          ink.limb(root, tip, 0.9, WOOD);
          // A leaf shaped head, lashed on.
          const neck: Pt = [lerp(root[0], tip[0], 0.7), lerp(root[1], tip[1], 0.7)];
          ink.leaf(
            neck,
            [lerp(root[0], tip[0], 1.08), Math.max(top, lerp(root[1], tip[1], 1.08))],
            2.4,
            i % 2 ? ROCK : IRON,
          );
          ink.limb(neck, neck, 1.3, HIDE);
          if (star === 2 && i % 2) trophy(ink, lerp(root[0], tip[0], 0.62), lerp(root[1], tip[1], 0.62), 2.6);
        }
      else {
        // The ribs of whatever the spine came out of.
        for (let i = 0; i < 5; i++) {
          const from: Pt = [cx - 3, cy + 2 + i * 3];
          for (const s of [-1, 1]) {
            const out: Pt = [from[0] + s * (15 - i * 1.4), from[1] - 6 + i * 0.6];
            const tip: Pt = [out[0] + s * -1.4, Math.max(top, out[1] - 7 + i)];
            ink.limb(from, out, 1.2, s < 0 ? BONE : ['z', 'd', 'd']);
            ink.limb(out, tip, 0.8, s < 0 ? BONE : ['z', 'd', 'd']);
            ink.set(tip[0], tip[1] - 1, 'b');
          }
        }
      }
      if (star > 1) rags(hip[1] + 8, 3, HIDE, 3);
    }
    if (body === 'shaman') {
      // The hump of hides.
      ink.blob(cx - 6, cy + 5, 9, 8.4, star === 1 ? ['1', '2', '3'] : HIDE);
      for (let i = 0; i < 9; i++)
        ink.limb(
          [cx - 13 + i * 1.6, cy + 8],
          [cx - 14 + i * 1.6, cy + 12 + scatter(i) * 5],
          1,
          star === 1 ? ['1', '2', '3'] : HIDE,
        );
      if (star > 1)
        for (let i = 0; i < 6; i++)
          ink.leaf(
            [cx - 8 + i * 1.6, cy - 1],
            [cx - 18 + i * 3 - flow, Math.max(top, cy - 10 - (i % 3) * 2)],
            1.6,
            i % 2 ? HIDE : ['3', 'F', 'F'],
          );
      if (star === 3)
        for (const [i, [x, y]] of (
          [
            [-19, -6],
            [-23, 9],
            [17, -14],
          ] as const
        ).entries()) {
          // The dead she calls, in their own blood.
          const s: Pt = [
            cx + x + Math.sin(wave + i * 2) * 1.6,
            Math.max(top + 5, cy + y + Math.cos(wave + i * 2) * 1.4),
          ];
          // Three thin wisps for a body, then a skull with an open jaw.
          for (const w of [-2.4, 0, 2.2]) {
            const end: Pt = [s[0] + w * 1.3 - 3 + Math.sin(wave + w) * 1.6, s[1] + 11 - Math.abs(w) * 1.4];
            const mid: Pt = [s[0] + w + Math.sin(wave + w + 1) * 1.2, s[1] + 6];
            ink.limb([s[0] + w * 0.8, s[1] + 2], mid, 1, ['b', 'c', 'c']);
            ink.limb(mid, end, 0.6, ['c', 'c', 'c']);
          }
          ink.blob(s[0], s[1] - 0.6, 4, 3.6, ['a', 'a', 'b']);
          ink.limb([s[0] - 1.4, s[1] + 3.4], [s[0] + 1.4, s[1] + 3.4], 1.2, ['a', 'b', 'c']);
          for (const e of [-1.8, 1.6]) ink.blob(s[0] + e, s[1] - 0.4, 1, 1.2, ['F', 'F', 'F']);
          ink.limb([s[0] - 0.8, s[1] + 2.6], [s[0] + 0.8, s[1] + 2.6], 0.7, ['F', 'F', 'F']);
        }
    }
    if (body === 'gut' && star === 3) {
      ink.blob(cx - 7, cy + 4, 9, 8, ROCK);
      for (const [x, y] of [
        [-14, -6],
        [-9, -10],
        [-3, -9],
      ] as const) {
        ink.limb([cx - 7, cy + 2], [cx + x, cy + y], 2.6, ROCK);
        ink.limb([cx + x - 1, cy + y], [cx + x + 1, cy + y - 1], 1.4, MOSS);
      }
    }
    if (body === 'boss') {
      // Poles on his back, a banner on each, what is left of the last chief on top.
      const poles: readonly Pt[] =
        star === 1
          ? [[-13, -15]]
          : star === 2
            ? [
                [-16, -15],
                [12, -17],
              ]
            : [
                [-22, -18],
                [19, -20],
              ];
      for (const [i, d] of poles.entries()) {
        const foot: Pt = [cx + d[0] * 0.3, cy + 8];
        const tip: Pt = [cx + d[0], Math.max(top + 4, cy + d[1])];
        ink.limb(foot, tip, 1.1, WOOD);
        const long = king ? 24 : 15;
        const half = king ? 6 : 4.6;
        ink.limb([tip[0] - half - 1, tip[1] + 3], [tip[0] + half + 1, tip[1] + 3], 0.9, WOOD);
        ink.cloth({
          top: tip[1] + 4,
          bottom: tip[1] + 4 + long,
          edges: (t) => [tip[0] - half - flow * 3 * t + sway(t), tip[0] + half - flow * 3 * t + sway(t)],
          tones: TEAM,
          torn: 5,
          seed: i + 2,
        });
        // A red axe, daubed.
        ink.limb([tip[0] - flow, tip[1] + 7], [tip[0] - flow, tip[1] + 15], 0.7, HIDE);
        ink.blob(tip[0] + 1.6 - flow, tip[1] + 9, 2.4, 2.2, HIDE);
        trophy(ink, tip[0], tip[1] - 0.6, king ? 3.6 : 3, king ? 'a' : 'F');
      }
      rags(star === 1 ? hip[1] + 5 : floor - 2, king ? 6 : 3, HIDE, 7);
      if (king) blaze(ink, [cx - wide - 1, cy + 3], [cx + wide, cy + 2], 9, 11, wave);
    }
    if (body === 'rider' && star === 3) blaze(ink, [cx - wide, cy + 5], [cx + 2, cy + 1], 5, 9, wave);
  }

  // ---------- the end ----------

  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    if (body === 'rider') fallenWolf(ink, star, 40, f);
    const x0 = body === 'rider' ? 6 : 9;
    const fat = body === 'gut' ? 5 : body === 'boss' ? 2 : 0;
    const y = f - 5 - fat * 0.4;
    ink.limb([x0, f - 1], [x0 + 26, f - 1], 2, HIDE);
    ink.limb([x0 + 9, y + 2], [x0 + 1, f - 2.4], 2.8, SKIN);
    ink.limb([x0 + 1, f - 3], [x0 - 2, f - 7], 1.9, SKIN);
    ink.limb([x0 + 14, y + 1], [x0 + 6, f - 2.6], 3.6, TEAM);
    ink.limb([x0 + 14, y], [x0 + 24, y], 5 + fat * 0.6, SKIN);
    if (fat > 2) ink.blob(x0 + 17, y - 1, 11, 8, star === 3 ? ROCK : SKIN);
    ink.limb([x0 + 12, y - 3], [x0 + 12, f - 2], 1.2, HIDE);
    ink.limb([x0 + 25, y + 2], [x0 + 14, f - 1.4], 2.6, SKIN);
    const head = new Ink(80, 80, 78);
    head.stamp(ORC_FACES[k.face], 30, 34);
    const g = ORC_GEAR[k.gear];
    head.stamp(g.rows, 30 + g.at[0], 34 + g.at[1]);
    head.each((x, py, ch) => {
      if (py > 46) return;
      ink.set(x0 + 26 + (45 - py), Math.min(f, f + 1 - Math.max(0, x - 32)), ch);
    });
    if (body === 'boss') {
      ink.cloth({ top: f - 6, bottom: f, edges: (t) => [58 - t * 2, 76 + t * 3], tones: TEAM, torn: 2 });
      trophy(ink, 58, f - 4, 3);
    }
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    if (this.k.body === 'boss') return [];
    const ink = this.canvas();
    const w = weaponAt(this.k.weapon, 270, null);
    const { w: wide, floor } = this.stage;
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: OrcUnit, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  return {
    holds: holdsOf(k),
    style: k.style,
    hover: false,
    armBusy:
      k.body === 'rider' || (k.body === 'boss' && k.star === 1) || (k.body === 'shaman' && k.star === 1),
    shield: k.body === 'boss' && k.star === 1,
    slashX: 67,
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
export function orcish(k: OrcUnit): SpriteDef {
  const stage = stageOf(k);
  const lazy = drawnOnce(k.scale ?? 1, { w: stage.w, h: stage.h }, stage.anchor, () => {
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
      mounted: k.body === 'rider',
      camel: false,
      wolf: k.body === 'rider',
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'skinOrc', legs: 'umber', garb: 'orcHide', trim: 'orcHide', headwear: 'orcHide' },
    },
    keys: orcKeys(k.unit, k.hair, k.coat),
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

// ---------- the totems ----------

const POST = { w: 52, h: 72, x: 25 } as const;

/** A shaman's totem: orc faces carved one on the other, a skull on top that wakes when blood is spilled. */
export function totem(unit: string, star: 1 | 2): SpriteDef {
  const floor = POST.h - 4;
  const lazy = drawnOnce(1, { w: POST.w, h: POST.h }, { x: POST.x, y: floor + 2 }, () => {
    const parts = new Map<string, SpritePart>();
    const keep = (ink: Ink, id: string): SpritePlacement[] => {
      const cut = ink.toPart(id);
      if (!cut) return [];
      parts.set(id, cut.part);
      return [at(id, cut.x, cut.y)];
    };
    const { x } = POST;
    const pool = (ink: Ink): void => {
      ink.blob(x, floor - 0.6, 13 + star * 2, 2.8, HIDE);
      for (const [i, r] of [
        [-7, 2.6],
        [6, 2.8],
        [10, 1.8],
      ] as const)
        ink.blob(x + i, floor - 1.6, r, r * 0.8, ROCK);
    };
    const upright = (n: number, tilt = 0): SpritePlacement[] => {
      const wave = (n / 6) * Math.PI * 2;
      const lit = n === 2 || n === 3 || star === 2;
      const ink = new Ink(POST.w, POST.h, floor);
      const mid = (up: number): number => x + (tilt * up) / 40;
      const faces = star + 1;
      const each = 13;
      const topY = floor - faces * each;
      if (star === 2)
        for (const s of [-1, 1]) {
          // Ribs for arms, a bowl of fire hung from each.
          const tip: Pt = [mid(30) + s * 17, topY + 5];
          ink.limb([mid(26), topY + 12], [mid(28) + s * 12, topY + 11], 1.5, BONE);
          ink.limb([mid(28) + s * 12, topY + 11], tip, 1.1, BONE);
          ink.limb(tip, [tip[0], tip[1] + 7], 0.5, LEATHER);
          ink.form(tip[1] + 8, tip[1] + 11, (t) => [tip[0] - 3.4 + t * 1.6, tip[0] + 3.4 - t * 1.6], IRON);
          blaze(ink, [tip[0] - 1.6, tip[1] + 8], [tip[0] + 1.6, tip[1] + 8], 3, 7, wave + s);
        }
      for (let i = 0; i < faces; i++) {
        const y = floor - i * each;
        const m = mid(i * each + 6);
        const half = 7.4 - i * 0.5;
        ink.form(y - each, y, () => [m - half, m + half], WOOD);
        ink.limb(
          [m - half - 1, y - each + 1],
          [m + half + 1, y - each + 1],
          1.1,
          i % 2 ? HIDE : ['x', 'y', 'y'],
        );
        // Brow, eyes, a mouth full of tusks.
        ink.limb([m - 5, y - each + 3.6], [m - 1.4, y - each + 4.6], 0.8, ['y', 'y', 'y']);
        ink.limb([m + 5, y - each + 3.6], [m + 1.4, y - each + 4.6], 0.8, ['y', 'y', 'y']);
        for (const s of [-1, 1]) ink.blob(m + s * 3.2, y - each + 6, 1.3, 1.1, lit ? FIRE : ['F', 'F', 'F']);
        ink.form(y - 5.4, y - 2, () => [m - 4.4, m + 4.4], i % 2 ? HIDE : ['F', 'F', 'F']);
        for (const s of [-1, 1]) ink.limb([m + s * 3.4, y - 2], [m + s * 3.8, y - 6.4], 0.8, BONE);
        for (const o of [-1.4, 0.8]) ink.set(m + o, y - 5, 'W');
        for (const s of [-1, 1])
          ink.limb([m + s * (half - 0.6), y - 5], [m + s * (half - 0.6), y - 1], 0.6, HIDE);
      }
      // A cloth in the side's colour knotted round it.
      const by = floor - each;
      const m = mid(each);
      ink.limb([m - 8, by - 0.6], [m + 8, by + 0.6], 2, TEAM);
      for (const [s, long] of [
        [-1, 11],
        [1, 8],
      ] as const)
        ink.cloth({
          top: by,
          bottom: by + long,
          edges: (t) => [
            m + s * 8 - 2.4 + Math.sin(wave + t * 3) * t * 1.4,
            m + s * 8 + 2.4 + Math.sin(wave + t * 3) * t * 1.4,
          ],
          tones: TEAM,
          torn: 3,
          seed: s + 4,
        });
      // The skull.
      const [sx, sy] = [mid(faces * each + 5), topY - 5];
      for (const s of [-1, 1]) {
        const out: Pt = [sx + s * (star === 2 ? 11 : 8), sy - 3];
        ink.limb([sx + s * 4, sy - 1], out, 1.6, BONE);
        ink.limb(out, [out[0] + s * 1.6, sy - (star === 2 ? 11 : 7)], 1, BONE);
      }
      ink.blob(sx, sy, 6.2, 5.4, BONE);
      ink.form(sy + 3, sy + 7, () => [sx - 3.6, sx + 3.6], BONE);
      for (const o of [-2, 0, 2]) ink.limb([sx + o, sy + 5], [sx + o, sy + 7], 0.4, ['F', 'F', 'F']);
      for (const s of [-1, 1]) ink.blob(sx + s * 2.6, sy + 0.4, 1.8, 1.7, lit ? FIRE : ['F', 'F', 'F']);
      if (lit) blaze(ink, [sx - 3, sy - 5], [sx + 3, sy - 5], 3, star === 2 ? 6 : 5, wave);
      // It drips.
      for (const [i, o] of [-5, -1, 4].entries())
        ink.limb([m + o, topY + 1], [m + o, topY + 3 + ((n + i * 2) % 6)], 0.6, HIDE);
      pool(ink);
      return keep(ink, `t${n}_${tilt}`);
    };
    const lying = new Ink(POST.w, POST.h, floor);
    lying.limb([6, floor - 4], [36, floor - 4], 4.4, WOOD);
    for (const i of [13, 25]) lying.limb([i, floor - 8], [i, floor], 1, HIDE);
    lying.cloth({ top: floor - 8, bottom: floor, edges: (t) => [15 - t, 23 + t * 2], tones: TEAM, torn: 3 });
    trophy(lying, 42, floor - 4.6, 4.6);
    pool(lying);
    const anims = plantedAnims(upright, keep(lying, 'lying'));
    return { anims, parts: [...parts.values()] };
  });
  return {
    unit,
    keys: orcKeys(unit),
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
