/**
 * The Legion's body builder (spec 0149), drawn from joints (`joints.ts`) like the other faction kits. Bare
 * arms and legs, a short tunic, the red strips of the war belt, and one body to a line:
 *
 *   wall      crouched behind a tower shield
 *   thrower   lean, stripped for running, a fan of pila on the back
 *   officer   broad, medals on the chest, the crest from ear to ear, the vine staff
 *   blade     low and forward, a second gladius from two stars
 *   bearer    a long gown and mail, the standard over everyone's head
 *   general   the great cloak, the toga, and at three stars a shield on two soldiers' shoulders
 *
 * One idea grows with the stars: the eagle's gold. A first star has iron, a second is gilded, and by a third the
 * gold has turned to light. The side's colour is the tunic, the shield and the cloak.
 */
import { anim, at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteFrame, SpriteKey, SpritePart, SpritePlacement } from '../types';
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
import type { LegionWeapon } from './legionArms';
import { LEGION_FACES, LEGION_GEAR, SHIELD_ART, type LegionFace, type LegionGear } from './legionHeads';

export interface LegionColours {
  /** Breastplate, helmet and greaves. */
  readonly armour: string;
  readonly skin: string;
  readonly hair: string;
  readonly headwear?: string;
}

export interface LegionUnit {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'wall' | 'thrower' | 'officer' | 'blade' | 'bearer' | 'general';
  readonly weapon: LegionWeapon;
  readonly offhand?: LegionWeapon;
  readonly style: 'melee' | 'throw' | 'spell';
  readonly face: LegionFace;
  readonly gear: LegionGear;
  /** Horsehair: two feathers, a brush from brow to nape, a tall plume, or a fan from ear to ear. */
  readonly crest?: 'feathers' | 'brush' | 'plume' | 'fan';
  readonly chest: 'mail' | 'bands' | 'muscle' | 'bare' | 'toga';
  readonly colours: LegionColours;
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'ABCD',
  'GHIJ',
  'efgn',
  'TUVX',
  'LMN',
  'wxy',
  'stuv',
  'abc',
  'Wzd',
  '5678',
  '~!?=',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const RED: Tones = ['P', 'Q', 'R'];
const METAL: Tones = ['A', 'B', 'C'];
const FAR_METAL: Tones = ['B', 'C', 'D'];
const GOLD: Tones = ['G', 'H', 'I'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const WOOD: Tones = ['w', 'x', 'y'];
const LIGHT: Tones = ['a', 'b', 'c'];
const LINEN: Tones = ['W', 'z', 'd'];
const IRON: Tones = ['5', '6', '7'];

function legionKeys(unit: string, c: LegionColours): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    r: { ramp: c.hair, tone: 1 },
    a: { ramp: 'white', tone: 0 },
    b: { ramp: 'gold', tone: 0 },
    c: { ramp: 'gold', tone: 1 },
    ...group(c.skin, 'klm'),
    ...group(c.hair, 'hij'),
    ...group('legion', 'PQRS'),
    ...group(c.armour, 'ABCD'),
    ...group('gold', 'GHIJ'),
    ...group(c.headwear ?? 'legion', 'efgn'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('steel', 'stuv'),
    ...group('linen', 'Wzd'),
    ...group('darkSteel', '5678'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

const SWORD: Record<Beat, Hold> = {
  rest: { main: [14, 13], off: [-9, 12], angle: 58 },
  up: { main: [11, -4], off: [-10, 9], angle: -18 },
  fwd: { main: [17, 4], off: [-9, 10], angle: 66 },
  strike: { main: [18, 8], off: [-10, 11], angle: 94 },
};
/** Always a thrust. */
const DRILL: Record<Beat, Hold> = {
  rest: { main: [15, 9], off: [4, 14], angle: 66, offAngle: 96 },
  up: { main: [2, 6], off: [12, 9], angle: 84, offAngle: 70 },
  fwd: { main: [14, 6], off: [3, 11], angle: 88, offAngle: 80 },
  strike: { main: [20, 6], off: [-6, 11], angle: 91, offAngle: 118 },
};
const SPEAR: Record<Beat, Hold> = {
  rest: { main: [16, 12], off: [-1, 11], angle: 4 },
  up: { main: [-3, 3], off: [2, 9], angle: 84 },
  fwd: { main: [3, 5], off: [1, 10], angle: 88 },
  strike: { main: [9, 7], off: [-3, 11], angle: 92 },
};
const THROW: Record<Beat, Hold> = {
  rest: { main: [14, 11], off: [-8, 12], angle: 10 },
  up: { main: [-7, -3], off: [13, 3], angle: 76 },
  fwd: { main: [9, -6], off: [5, 10], angle: 82 },
  strike: { main: [16, 6], off: [-9, 9], angle: 100 },
};
const POLE: Record<Beat, Hold> = {
  rest: { main: [15, 12], off: [-7, 12], angle: 2 },
  up: { main: [13, 5], off: [-12, 1], angle: 2 },
  fwd: { main: [14, 5], off: [-11, 7], angle: 30 },
  strike: { main: [14, 5], off: [-11, 9], angle: 52 },
};
const holdsOf = (k: LegionUnit): Record<Beat, Hold> => {
  if (k.style === 'throw') return THROW;
  if (k.style === 'spell') return POLE;
  if (k.weapon === 'hasta' || k.weapon === 'goldhasta') return SPEAR;
  if (k.body === 'blade')
    return k.offhand === 'knobstaff'
      ? {
          rest: { ...DRILL.rest, off: [-9, 11], offAngle: 2 },
          up: { ...DRILL.up, off: [-10, 10], offAngle: -6 },
          fwd: { ...DRILL.fwd, off: [-10, 10], offAngle: 2 },
          strike: { ...DRILL.strike, off: [-12, 10], offAngle: 8 },
        }
      : DRILL;
  if (k.body === 'wall') return { ...SWORD, rest: { main: [16, 10], off: [-1, 11], angle: 40 } };
  return SWORD;
};

const IN = 6;
/** How much higher the Imperator's frame is: he does not walk. */
const UP = 24;

/** Horsehair on a helmet whose bowl is centred on x, y. */
function crest(
  ink: Ink,
  [x, y]: Pt,
  kind: NonNullable<LegionUnit['crest']>,
  star: number,
  wave: number,
  flow: number,
): void {
  const hair = (angle: number, from: number, to: number, i: number): void => {
    const a = (angle * Math.PI) / 180;
    for (let r = from; r <= to; r += 0.5) {
      const u = (r - from) / (to - from);
      const drift = u * u * (flow * 1.4 + Math.sin(wave + angle / 40) * 0.6);
      const ch =
        r < from + 1
          ? 'G'
          : star === 3 && u > 0.78
            ? i % 2
              ? 'a'
              : 'b'
            : i % 3 === 0
              ? 'g'
              : u > 0.7
                ? 'e'
                : 'f';
      ink.set(x + Math.sin(a) * r - drift, y - Math.cos(a) * r, ch);
    }
  };
  if (kind === 'feathers') {
    for (const [dx, tall] of [
      [-3.4, 10],
      [3.4, 10],
      [0, 14.5],
    ] as const)
      ink.leaf([x + dx * 0.5, y - 4], [x + dx - flow * 1.4, y - tall], 1.9, ['e', 'f', 'g']);
    return;
  }
  if (kind === 'fan') {
    let i = 0;
    for (let a = -84; a <= 84; a += 3) hair(a, 5.6, 11.5 + star * 0.9, Math.floor(i++ / 2));
    return;
  }
  const tall = kind === 'plume' ? 6 + star : 3.4 + star * 0.8;
  let i = 0;
  for (let a = 34; a >= -128; a -= 2.5)
    hair(a, 6, 6.6 + tall * (a < -60 ? 1 - (-60 - a) / 130 : 1), Math.floor(i++ / 2));
  if (kind === 'plume')
    // Its tail down the back.
    for (let j = 0; j < 5; j++)
      ink.limb(
        [x - 6 - j * 0.7, y + 4],
        [x - 8 - j - flow * 2 + Math.sin(wave) * 0.8, y + 13 - j],
        0.8,
        j % 2 ? ['e', 'f', 'g'] : ['f', 'g', 'n'],
      );
}

/** The tower shield, curved round the man behind it; `ghost` is one made of light. */
function scutum(ink: Ink, [x, y]: Pt, half: number, tall: number, star: 1 | 2 | 3, ghost = false): void {
  const rows = SHIELD_ART[star];
  for (let j = -tall; j <= tall; j++) {
    const bow = half - (Math.abs(j) > tall - 2 ? 1 : 0);
    for (let i = -bow; i <= bow; i++) {
      const u = i / half;
      const rim = Math.abs(i) >= bow - 0.6 || Math.abs(j) >= tall - 0.6;
      let ch = ghost
        ? rim
          ? 'a'
          : (i + j) % 4 === 0
            ? 'a'
            : 'b'
        : rim
          ? star === 1
            ? u < 0
              ? 'L'
              : 'M'
            : u < 0
              ? 'G'
              : 'H'
          : u < -0.35
            ? 'T'
            : u < 0.35
              ? 'U'
              : 'V';
      const mark = rows[Math.round(j + rows.length / 2 - 0.5)]?.[6 - Math.abs(Math.round(i))];
      if (mark && mark !== '.' && !rim) ch = ghost ? 'c' : mark === 'G' && u > 0.3 ? 'H' : mark;
      // Bent: the edges sit a little lower than the middle.
      ink.set(x + i, y + j + Math.round(u * u * 1.4), ch);
    }
  }
}

/** One of the two who carry the Imperator. */
function carrier(
  ink: Ink,
  x: number,
  floor: number,
  top: number,
  gait: number | undefined,
  far: boolean,
  wave: number,
): void {
  const skin: Tones = far ? FAR_SKIN : SKIN;
  const hip: Pt = [x, floor - 9];
  const chest: Pt = [x + 1, floor - 16];
  for (const s of [1, -1]) {
    const t = gait === undefined ? null : ((gait + (s > 0 ? 4 : 0)) % 8) / 8;
    const foot: Pt =
      t === null
        ? [x + s * 2.6, floor - 0.6]
        : [
            x + (t < 0.5 ? 4 - t * 16 : -4 + (t - 0.5) * 16),
            floor - 0.6 - (t < 0.5 ? 0 : Math.sin((t - 0.5) * Math.PI * 2) * 3),
          ];
    ink.limb([hip[0] + s, hip[1] + 2], foot, 1.5, s > 0 ? FAR_SKIN : skin);
    ink.limb(foot, [foot[0] + 2.4, foot[1]], 0.9, LEATHER);
  }
  ink.form(chest[1], hip[1] + 1, () => [x - 4, x + 4], METAL);
  for (let y = chest[1] + 2; y < hip[1]; y += 2) for (let i = -4; i <= 4; i++) ink.set(x + i, y, 'C');
  ink.form(hip[1], hip[1] + 5, (t) => [x - 4 - t * 1.4, x + 4 + t * 1.4], ['T', 'U', 'V']);
  for (const s of [-1, 1])
    ink.limb([chest[0] + s * 4, chest[1] + 2], [chest[0] + s * 6, top + 1], 1.4, s > 0 ? FAR_SKIN : skin);
  const [hx, hy] = [Math.round(chest[0]), chest[1] - 3 + Math.round(Math.sin(wave) * 0.4)];
  ink.stamp(
    ['..ABBC..', '.ABBBBC.', 'GGGGGGGH', 'BkkkkkkC', 'BkFkkFkC', 'BCkkkkBC', '.CkmmkC.'],
    hx - 4,
    hy - 4,
  );
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  private readonly borne: boolean;
  readonly floor: number;
  readonly tall: number;

  constructor(private readonly k: LegionUnit) {
    this.borne = k.body === 'general' && k.star === 3;
    this.floor = FLOOR + (this.borne ? UP : 0);
    this.tall = H + (this.borne ? UP : 0);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_legion_strips'] as SpritePart,
    ])
      this.parts.set(p.id, p);
    if (k.style === 'throw')
      this.parts.set('flight', {
        id: 'flight',
        rows: weaponAt(k.weapon, 90, null).part.rows.map((r) => r.slice(-24)),
      });
  }

  private canvas = (): Ink => new Ink(W, this.tall, this.floor);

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
    return [
      ...body,
      ...fx.map((f) => ({
        ...f,
        x: Math.min(f.x + (f.part === 'flight' ? 0 : IN), W - (f.part === 'flight' ? 27 : 14)),
        y: Math.max(f.y, 2),
      })),
    ];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k, floor } = this;
    const { body, star } = k;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sink = p.sink ?? 0;
    const lean = p.lean ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const under = this.canvas();
    const over = this.canvas();
    const { borne } = this;
    const x0 = 25 + IN + (p.dx ?? 0);
    // The shield he stands on dips as its bearers step.
    const deck =
      floor -
      25 +
      (borne ? Math.max(0, sink) * 0.8 : 0) +
      (p.gait !== undefined ? (p.gait % 4 === 1 ? 1 : 0) : 0);
    const ground = borne ? deck - 2 : floor;
    const stand = { wall: 15.4, thrower: 18, officer: 17, blade: 15, bearer: 17.4, general: 17 }[body];
    const hip: Pt = [x0, ground - stand + (borne ? 0 : sink)];
    const back = { wall: 12.6, thrower: 13, officer: 14, blade: 12.4, bearer: 14, general: 14.4 }[body];
    const fore = { wall: 2, thrower: 2, officer: 0, blade: 4, bearer: 0, general: 0 }[body];
    const chest: Pt = [hip[0] + lean * (borne ? 0.7 : 1) + fore, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const wide = {
      wall: 7,
      thrower: star === 2 ? 7.4 : 5.8,
      officer: 8.2,
      blade: 6.4,
      bearer: 5.6,
      general: 7.4,
    }[body];
    const waist = { wall: 5.6, thrower: 4.4, officer: 6.4, blade: 4.8, bearer: 4.6, general: 5.8 }[body];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 3.4];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 3.4];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-8, 12]);
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 5 + hx + (fore > 1 ? 1 : 0);
    const headY = cy - 9 + hy;

    this.behind(under, p, hip, chest, wide, ground);

    if (borne) {
      const g = p.gait;
      carrier(under, x0 + 9, floor - 1, deck, g === undefined ? undefined : g + 2, true, wave);
      carrier(under, x0 - 9, floor, deck, g, false, wave);
      // Their shield under his feet, face down, its rim gold.
      under.blob(x0, deck + 1, 20, 3.4, ['T', 'U', 'V']);
      under.limb([x0 - 19, deck], [x0 + 19, deck], 0.9, GOLD);
      under.blob(x0, deck + 4, 3, 1.6, GOLD);
    }

    // ---- legs ----
    const gown = body === 'bearer';
    const toga = k.chest === 'toga';
    const spread = { wall: 5, thrower: 4.4, officer: 4.2, blade: 6, bearer: 3, general: 4 }[body];
    const step = borne ? 0.2 : 1;
    // Soldiers stand straight; the shield man and the swordsman keep their knees bent.
    const bone = body === 'wall' || body === 'blade' ? stand * 0.5 : (stand - 3) / 2 + 0.7;
    for (const [side, d, far] of [
      [1, p.far, true],
      [-1, p.near, false],
    ] as const) {
      const from: Pt = [hip[0] + side * 2.6, hip[1] + 2];
      const foot: Pt = [x0 + side * spread + (d?.[0] ?? 0) * step, ground - 1 + (d?.[1] ?? 0) * step];
      const knee = joint(from, foot, bone, bone, -1);
      const thick = body === 'thrower' || body === 'bearer' ? 2.1 : 2.6;
      under.limb(from, knee, thick, far ? FAR_SKIN : SKIN);
      under.limb(knee, foot, thick - 0.5, far ? FAR_SKIN : SKIN);
      const shin = (f: number): Pt => [lerp(knee[0], foot[0], f), lerp(knee[1], foot[1], f)];
      if (body === 'thrower' || gown || toga)
        // Sandals laced to the calf.
        for (const f of [0.25, 0.55, 0.85])
          under.limb(
            [shin(f)[0] - 2, shin(f)[1] + 0.6],
            [shin(f)[0] + 2, shin(f)[1] - 0.6],
            0.5,
            far ? FAR_LEATHER : LEATHER,
          );
      else {
        const plate = star === 3 || body === 'general' ? GOLD : far ? FAR_METAL : METAL;
        under.limb(shin(0.05), shin(0.8), thick - 0.1, plate);
        under.set(knee[0] + 1, knee[1], 'G');
      }
      under.limb(foot, [foot[0] + 3.2, foot[1] + 0.2], 1.4, far ? FAR_LEATHER : LEATHER);
    }

    // ---- the tunic ----
    const hem = Math.min(ground - 1, hip[1] + (gown ? 15 : toga ? 13 : 8.4));
    under.pleats(
      hip[1] - 1,
      hem,
      (t) => [
        hip[0] - waist - t * (gown ? 4 : 2.6) - flow * t * 1.6 + sway(t) * 0.7,
        hip[0] + waist - 1 + t * (gown ? 3.6 : 2.4) - flow * t + sway(t) * 0.7,
      ],
      'TUVX',
      wave,
    );
    for (let x = -18; x < 18; x++) {
      const px = Math.round(hip[0]) + x;
      const py = Math.round(hem);
      if ('TUVX'.includes(under.get(px, py) || '-')) under.set(px, py, star === 1 ? 'Q' : x < 2 ? 'G' : 'H');
    }

    // ---- the trunk ----
    const edges = (t: number): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const h = lerp(wide, waist, t ** 0.8);
      return [m - h, m + h - 1];
    };
    const trunk: Tones = k.chest === 'bare' ? SKIN : METAL;
    under.form(cy, hip[1] + 1, edges, trunk);
    for (let y = cy; y <= hip[1]; y++) {
      const t = (y - cy) / (hip[1] - cy);
      const [l, r] = edges(t).map(Math.round) as [number, number];
      const row = y - cy;
      for (let x = l; x <= r; x++) {
        const u = (x - l) / Math.max(1, r - l);
        if (k.chest === 'mail' && (x + y) % 2 === 0) under.set(x, y, u > 0.6 ? 'D' : 'C');
        if (k.chest === 'bands' && row % 3 === 2) under.set(x, y, u < 0.5 ? 'C' : 'D');
      }
      if (k.chest === 'bands' && row % 3 === 0) under.set((l + r) / 2, y, 'G');
    }
    if (k.chest === 'muscle' || k.chest === 'bare') {
      const [lit, dark] = k.chest === 'bare' ? ['k', 'm'] : [star === 3 ? 'a' : 'A', 'C'];
      const m = Math.round(chest[0]);
      for (let i = -4; i <= 3; i++) under.set(m + i, cy + 6 + (i === 0 || i === -1 ? -1 : 0), dark);
      under.limb([m - 4, cy + 3], [m - 2, cy + 3], 0.8, [lit, lit, lit] as unknown as Tones);
      under.limb([m + 1, cy + 3], [m + 2, cy + 3], 0.6, [lit, lit, lit] as unknown as Tones);
      for (let y = cy + 7; y < hip[1] - 1; y++) under.set(lerp(m, hip[0], 0.5), y, dark);
      for (const i of [-2, 2]) under.set(m + i, cy + 9, dark);
    }
    if (k.chest === 'bare') {
      under.limb([chest[0] - 6, cy + 1], [hip[0] + 4, hip[1] - 1], 1.1, LEATHER);
      under.limb([chest[0] + 5, cy + 1], [hip[0] - 4, hip[1] - 1], 1.1, LEATHER);
      under.blob(chest[0] - 0.4, cy + 6, 2, 2, star > 1 ? GOLD : IRON);
    }
    if (body === 'thrower' && k.chest !== 'bare')
      // The tunic hangs from one shoulder.
      under.form(
        cy,
        hip[1],
        (t) => [lerp(chest[0], hip[0], t) - lerp(wide, waist, t), lerp(chest[0] + 1, hip[0] + waist - 1, t)],
        ['T', 'U', 'V'],
      );
    if (body === 'officer') {
      // Medals on their harness.
      for (const [i, j] of [
        [-3.4, 5],
        [1.4, 5],
        [-3, 9.4],
        [1.2, 9.4],
      ] as const) {
        under.blob(chest[0] + i, cy + j, 1.9, 1.9, GOLD);
        under.set(chest[0] + i, cy + j, star === 3 ? 'a' : 'P');
      }
    }
    if (body === 'bearer') under.limb([chest[0] - 5, cy + 2], [hip[0] + 4, hip[1] - 1], 1, LEATHER);
    if (body === 'general' && !toga) {
      // The sash of a general, knotted.
      under.limb([hip[0] - waist, hip[1] - 2.4], [hip[0] + waist - 1, hip[1] - 2.4], 0.8, RED);
      under.limb([hip[0] + 1, hip[1] - 2], [hip[0] + 2 - flow, hip[1] + 5], 0.8, RED);
    }
    under.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1, LEATHER);

    // ---- the war belt's strips, then all that lies over them ----
    const strips = SIGNATURE_PARTS['sig_legion_strips']?.rows ?? [];
    const [sx, sy] = [Math.round(hip[0]) - 9, Math.round(hip[1])];
    const beneath = (x: number, y: number): string => {
      const mark = strips[y - sy]?.[x - sx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const reach = Math.min(8.7, Math.max(6, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      const elbow = joint(from, to, reach, reach, 1);
      const mid = (a: Pt, b: Pt, f: number): Pt => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
      const skin = far ? FAR_SKIN : SKIN;
      const thick = body === 'officer' || k.chest === 'bare' ? 2.6 : 2.2;
      ink.limb(from, elbow, thick, skin);
      ink.limb(elbow, to, thick - 0.5, skin);
      if (body === 'blade' && star > 1) {
        // The sword arm in bands of iron.
        const plate = far ? FAR_METAL : METAL;
        ink.limb(from, elbow, 2.8, plate);
        ink.limb(elbow, mid(elbow, to, 0.8), 2.4, plate);
        for (const f of [0.3, 0.6, 0.9])
          for (const [a, b] of [
            [from, elbow],
            [elbow, to],
          ] as const)
            ink.limb(
              [mid(a, b, f)[0] - 1.6, mid(a, b, f)[1]],
              [mid(a, b, f)[0] + 1.6, mid(a, b, f)[1]],
              0.4,
              ['D', 'D', 'D'],
            );
      } else
        ink.limb(
          mid(elbow, to, 0.35),
          mid(elbow, to, 0.8),
          thick - 0.1,
          star === 3 ? GOLD : far ? FAR_LEATHER : LEATHER,
        );
      if (toga || body === 'thrower') return;
      if (gown) {
        ink.limb(from, mid(from, elbow, 0.6), 2.7, far ? ['U', 'V', 'X'] : ['T', 'U', 'V']);
        return;
      }
      // Shoulder plates, one over the other.
      const plate = far ? FAR_METAL : METAL;
      const big = body === 'officer' ? 1.2 : 1;
      for (const i of [2, 1, 0]) {
        const c: Pt = [from[0] + (far ? 0.8 : -0.8) * i, from[1] - 1 + i * 1.9];
        ink.blob(c[0], c[1], (3.6 - i * 0.2) * big, 2.2 * big, plate);
        if (star > 1) ink.limb([c[0] - 2.6 * big, c[1] + 1.4], [c[0] + 2.4 * big, c[1] + 1.4], 0.45, GOLD);
      }
      if (body === 'officer' && star === 3 && !far)
        ink.stamp(['.bab.', 'bFbFc', 'bbbbc', '.cFc.'], from[0] - 3, from[1] - 2);
    };
    const palm = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      ink.stamp(
        [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
        Math.round(h[0]) - 1,
        Math.round(h[1]) - 1,
      );
    };
    const hold = (ink: Ink, what: LegionWeapon, h: Pt, angle: number): void => {
      const w = weaponAt(what, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };

    if (body === 'bearer' && !p.thrown)
      // The vexillum: a square of the side's cloth from a bar across the pole.
      raise(1, (ink) => {
        const a = (p.angle * Math.PI) / 180;
        const up = star === 1 ? 7 : 12;
        const [bx, by] = [hand[0] + Math.sin(a) * up, hand[1] - Math.cos(a) * up];
        const half = 4.4 + star;
        ink.pleats(
          by,
          by + 8 + star,
          (t) => [bx - half - flow * t * 2 + sway(t), bx + half - flow * t * 2 + sway(t)],
          'TUVX',
          wave,
        );
        for (let x = -9; x <= 9; x += 1)
          if ('TUVX'.includes(ink.get(bx + x - flow * 2, by + 8 + star) || '-'))
            ink.set(bx + x - flow * 2, by + 8 + star, x % 2 ? 'G' : 'H');
        ink.limb([bx - half - 1, by], [bx + half + 1, by], 0.8, GOLD);
      });
    raise(1, (ink) => {
      if (!p.thrown) hold(ink, k.weapon, hand, p.angle);
      arm(ink, farSh, hand, true);
      palm(ink, hand, true);
    });

    // ---- the head ----
    raise(2, (ink) => {
      ink.limb([cx, cy + 1], [headX + 5, headY + 8], 2.2, FAR_SKIN);
      if (k.crest) crest(ink, [headX + 5, headY + 2], k.crest, star, wave, flow);
      ink.stamp(LEGION_FACES[k.face], headX, headY);
      const g = LEGION_GEAR[k.gear];
      ink.stamp(g.rows, headX + g.at[0], headY + g.at[1]);
      if (body === 'thrower' || body === 'general' || body === 'blade') {
        // A scarf at the neck.
        if (k.face !== 'patch') ink.limb([cx - 4, cy + 1], [cx + 4, cy + 1], 1.2, RED);
      }
    });

    if (toga)
      // The toga: over the near shoulder, across the body, down past the knee.
      raise(1, (ink) => {
        ink.form(
          cy + 1,
          hip[1] + 11,
          (t) => [
            lerp(chest[0], hip[0], t) - lerp(wide + 1, waist + 3.4, t) - flow * t,
            lerp(chest[0] - 1, hip[0] + waist + 1, Math.min(1, t * 1.5)) -
              (t > 0.67 ? (t - 0.67) * 22 : 0) -
              flow * t,
          ],
          LINEN,
        );
        for (const i of [0, 3.4, 6.8])
          ink.limb(
            [chest[0] - 5 + i * 0.4, cy + 3 + i],
            [hip[0] + waist - 2 - i * 0.6, hip[1] - 1 + i],
            0.5,
            ['z', 'd', 'd'],
          );
        ink.limb([chest[0] - 1, cy + 1.6], [hip[0] + waist + 1, hip[1] - 3], 1.3, RED);
        ink.limb([hip[0] + waist + 0.6, hip[1] - 2], [hip[0] - waist - 1 - flow, hip[1] + 11], 1.1, RED);
      });

    // ---- the near arm ----
    raise(1, (ink) => {
      if (k.offhand) hold(ink, k.offhand, offHand, p.offAngle ?? (k.offhand === 'vine' ? 152 : 4));
      arm(ink, nearSh, offHand, false);
      palm(ink, offHand, false);
    });
    if (body === 'wall') {
      raise(1, (ink) =>
        scutum(
          ink,
          [Math.round(offHand[0]) + 1, Math.min(floor - 14, Math.round(offHand[1]) + 5)],
          star === 1 ? 7 : 8,
          star === 1 ? 11 : 13,
          star,
        ),
      );
    }
    if (body === 'thrower' && star !== 2)
      raise(1, (ink) => {
        // A skirmisher's little round shield.
        const [x, y] = [offHand[0], offHand[1] + 1];
        ink.blob(x, y, 6.6, 6.8, star === 3 ? GOLD : LEATHER);
        ink.blob(x, y, 5.2, 5.4, ['T', 'U', 'V']);
        for (let i = 0; i < 6; i++)
          ink.set(x + Math.cos((i * Math.PI) / 3) * 3.6, y + Math.sin((i * Math.PI) / 3) * 3.6, 'G');
        ink.blob(x, y, 1.9, 1.9, star === 3 ? LIGHT : IRON);
      });
    if (body === 'blade' && star === 3)
      // Blades of light keep time with his own.
      for (const [i, [x, y, a]] of (
        [
          [-17, -5, 24],
          [-20, 8, 50],
          [17, -12, 60],
        ] as const
      ).entries()) {
        const w = weaponAt('goldgladius', a, null);
        over.stamp(
          w.part.rows,
          Math.round(chest[0] + x) - w.grip[0],
          Math.max(4, Math.round(chest[1] + y + 5 + Math.sin(wave + i * 2) * 1.6) - w.grip[1]),
        );
      }
    if (body === 'wall' && star === 3) this.testudo(over, chest, wave);
    return [...this.add(under, `${id}u`), at('sig_legion_strips', sx, sy), ...this.add(over, `${id}o`)];
  }

  /** The cohort that is not there: a shield of light over his head. */
  private testudo(ink: Ink, [cx, cy]: Pt, wave: number): void {
    const y = Math.max(17, cy - 21 + Math.sin(wave) * 0.8);
    for (let x = -15; x <= 15; x++) {
      const drop = Math.round((x / 15) ** 2 * 3);
      for (let j = 0; j < 4; j++)
        ink.set(cx + x, y + j + drop, Math.abs(x % 10) === 5 ? 'c' : j === 0 ? 'a' : j === 3 ? 'c' : 'b');
    }
  }

  /** Cloaks, pila on the back, wings of light. */
  private behind(ink: Ink, p: Pose, hip: Pt, chest: Pt, wide: number, ground: number): void {
    const { body, star } = this.k;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    if (body === 'wall' && star === 3)
      scutum(ink, [Math.round(cx) - 17, Math.round(cy) + 13 + Math.round(Math.sin(wave))], 6, 13, 3, true);
    if (body === 'thrower') {
      const n = star === 1 ? 2 : star === 2 ? 5 : 5;
      for (let i = 0; i < n; i++) {
        const a = ((star === 1 ? -30 - i * 16 : -62 + i * 15) * Math.PI) / 180;
        const root: Pt = [cx - 3, cy + 10];
        const long = star === 1 ? 24 : 27;
        const tip: Pt = [root[0] + Math.sin(a) * long, Math.max(17, root[1] - Math.cos(a) * long)];
        const m: Pt = [lerp(root[0], tip[0], 0.55), lerp(root[1], tip[1], 0.55)];
        ink.limb(root, m, 1, WOOD);
        ink.limb(m, tip, star === 3 ? 0.9 : 0.6, star === 3 ? LIGHT : ['s', 't', 't']);
        ink.blob(tip[0], tip[1], 1.4, 1.6, star === 3 ? LIGHT : ['s', 't', 'u']);
        if (star === 3)
          ink.limb(tip, [tip[0] - 1 - Math.sin(wave + i), Math.max(15, tip[1] - 3)], 0.7, ['b', 'c', 'c']);
      }
      if (star > 1) ink.limb([cx - 7, cy + 5], [cx - 1, cy + 15], 3.2, LEATHER);
      if (star === 3)
        ink.pleats(
          cy,
          cy + 17,
          (t) => [cx - wide - t * 6 - flow * 3 * t + sway(t), cx + 1 - t * 3 - flow * 3 * t + sway(t)],
          'PQRS',
          wave,
        );
    }
    const cape = (bottom: number, out: number, tones: string): void => {
      ink.pleats(
        cy,
        Math.min(ground - 1, bottom),
        (t) => [
          cx - wide - 1 - t * out - flow * 3.4 * t + sway(t),
          cx + wide - 2 + t * 1.5 - flow * 3 * t + sway(t),
        ],
        tones,
        wave,
      );
      if (star > 1)
        for (let x = -30; x < 14; x++) {
          const [px, py] = [Math.round(cx) + x, Math.round(Math.min(ground - 1, bottom))];
          if (tones.includes(ink.get(px, py) || '-')) ink.set(px, py, x % 2 ? 'G' : 'H');
        }
    };
    if (body === 'officer') cape(star === 1 ? hip[1] + 6 : ground - 2, star === 1 ? 3 : 4 + star * 2, 'TUVX');
    if (body === 'blade' && star === 1) cape(hip[1] + 3, 3, 'PQRS');
    if (body === 'blade' && star === 3) cape(ground - 3, 6, 'PQRS');
    if (body === 'general')
      cape(ground - 1, star === 1 ? 7 : star === 2 ? 3 : 9, star === 2 ? 'TUVX' : 'PQRS');
    if (body === 'bearer') {
      if (star === 2) cape(ground - 3, 5, 'PQRS');
      if (star === 3) {
        // The eagle itself, risen behind her.
        const open = 0.35 + Math.sin(wave) * 0.2 + (p.main[1] < 8 ? 0.4 : 0);
        ink.wing([cx + 2, cy + 8], 1, 18, Math.min(1, open), ['b', 'c', 'c'], ['a', 'b', 'c'], 'a');
        ink.wing([cx - 2, cy + 8], -1, 25, Math.min(1, open), ['b', 'b', 'c'], ['a', 'a', 'b'], 'a');
      }
    }
  }

  // ---------- the end ----------

  fallen(): SpritePlacement[] {
    const { k, floor: f, borne } = this;
    const { star, body } = k;
    const ink = this.canvas();
    const x0 = 9;
    const y = f - 5;
    const cape: Tones = body === 'officer' || k.chest === 'toga' ? ['U', 'V', 'X'] : ['Q', 'R', 'S'];
    ink.limb([x0 - 2, f - 1], [x0 + 26, f - 1], 2, cape);
    ink.limb([x0 + 8, y + 2], [x0, f - 2], 2, SKIN);
    ink.limb([x0, f - 2], [x0 - 3, f - 5], 1.4, LEATHER);
    ink.limb([x0 + 14, y + 1], [x0 + 6, f - 3], 3.8, ['T', 'U', 'V']);
    ink.limb([x0 + 14, y], [x0 + 24, y], 4.2, k.chest === 'bare' ? SKIN : k.chest === 'toga' ? LINEN : METAL);
    for (let i = 0; i < 4; i++) ink.limb([x0 + 10, y - 2 + i * 1.8], [x0 + 13, y - 2 + i * 1.8], 0.5, RED);
    ink.limb([x0 + 23, y + 2], [x0 + 14, f - 1], 1.8, SKIN);
    const head = new Ink(70, 70, 68);
    if (k.crest) crest(head, [35, 32], k.crest, star, 0, 0);
    head.stamp(LEGION_FACES[k.face], 30, 30);
    const g = LEGION_GEAR[k.gear];
    head.stamp(g.rows, 30 + g.at[0], 30 + g.at[1]);
    head.each((x, py, ch) => {
      if (py > 42) return;
      ink.set(x0 + 25 + (40 - py), Math.min(f, y + 6 - (x - 30) - 1), ch);
    });
    if (body === 'wall') {
      // His shield over him, the last thing he does.
      ink.form(f - 9, f - 1, () => [x0 + 2, x0 + 22], ['T', 'U', 'V']);
      ink.limb([x0 + 2, f - 9], [x0 + 22, f - 9], 0.8, star === 1 ? LEATHER : GOLD);
      ink.blob(x0 + 12, f - 5, 2.6, 2.6, star === 1 ? IRON : GOLD);
    }
    if (borne) {
      ink.blob(64, f - 2, 17, 3, ['T', 'U', 'V']);
      ink.limb([48, f - 3], [80, f - 3], 0.8, GOLD);
    }
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    if (this.borne) return [];
    const ink = this.canvas();
    const w = weaponAt(this.k.weapon, 270, null);
    ink.stamp(w.part.rows, W - 4 - (w.part.rows[0]?.length ?? 0), this.floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: LegionUnit, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  return {
    holds: holdsOf(k),
    style: k.style,
    hover: false,
    armBusy: k.body !== 'officer',
    shield: k.body === 'wall',
    slashX: 67,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 6, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 10, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function legionary(k: LegionUnit): SpriteDef {
  const up = k.body === 'general' && k.star === 3 ? UP : 0;
  const lazy = drawnOnce(1, { w: W, h: H + up }, { x: ANCHOR.x + IN, y: ANCHOR.y + up }, () => {
    const drawer = new Drawer(k);
    const anims = jointAnims(rigOf(k, drawer));
    return { anims, parts: [...drawer.parts.values()] };
  });
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: up ? 'borne' : k.body,
      weapon: k.weapon,
      offhand: k.offhand ?? null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour,
        legs: c.skin,
        garb: 'legion',
        trim: 'gold',
        headwear: c.headwear ?? 'legion',
      },
    },
    keys: legionKeys(k.unit, c),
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

// ---------- the planted standards ----------

const POST = { w: 52, h: 68, x: 25 } as const;

/** A standard in the ground: the bearers' own, their side's cloth on the wind. It never moves or strikes. */
export function plantedStandard(unit: string, star: 1 | 2 | 3): SpriteDef {
  // The great eagle's wings need the room.
  const h = POST.h + (star === 3 ? 8 : 0);
  const floor = h - 4;
  const lazy = drawnOnce(1, { w: POST.w, h }, { x: POST.x, y: floor + 2 }, () => {
    const parts = new Map<string, SpritePart>();
    const keep = (ink: Ink, id: string): SpritePlacement[] => {
      const cut = ink.toPart(id);
      if (!cut) return [];
      parts.set(id, cut.part);
      return [at(id, cut.x, cut.y)];
    };
    const { x } = POST;
    const mound = (ink: Ink): void => {
      ink.blob(x, floor - 0.6, 8 + star, 2.6, LEATHER);
      for (const [i, r] of [
        [-6, 2.4],
        [-1.6, 3],
        [3.6, 2.6],
        [7, 1.8],
      ] as const)
        ink.blob(x + i, floor - 1.4, r, r * 0.8, IRON);
    };
    const upright = (n: number, tilt = 0): SpritePlacement[] => {
      const wave = (n / 6) * Math.PI * 2;
      const ink = new Ink(POST.w, h, floor);
      const at0 = (up: number): Pt => [x + (tilt * up) / 40, floor - up];
      if (star === 3) {
        // The eagle spreads its light over the ground it holds.
        const open = 0.45 + Math.sin(wave) * 0.35;
        const root = at0(41);
        ink.wing([root[0] + 1, root[1]], 1, 17, open, ['b', 'c', 'c'], ['a', 'b', 'c'], 'a');
        ink.wing([root[0] - 1, root[1]], -1, 17, open, ['b', 'b', 'c'], ['a', 'a', 'b'], 'a');
      }
      ink.limb(at0(0), at0(star === 1 ? 44 : 42), 1.2, WOOD);
      const weapon = weaponAt(star === 1 ? 'signum' : star === 2 ? 'aquila' : 'sunaquila', tilt * 2, null);
      const grip = at0(star === 1 ? 18 : 21);
      ink.stamp(weapon.part.rows, Math.round(grip[0]) - weapon.grip[0], Math.round(grip[1]) - weapon.grip[1]);
      const half = 8 + star;
      const [bx, by] = at0(star === 1 ? 25 : 31);
      const long = 12 + star * 2;
      ink.pleats(
        by,
        by + long,
        (t) => {
          const s = Math.sin(t * 3 + wave) * t * 1.6;
          return [bx - half + s, bx + half + s];
        },
        'TUVX',
        wave,
      );
      for (let i = -14; i <= 14; i++) {
        const top = Math.round(by + long);
        if (!'TUVX'.includes(ink.get(bx + i, top) || '-')) continue;
        ink.set(bx + i, top - 2, 'Q');
        ink.set(bx + i, top, i % 2 ? 'G' : 'H');
        if (i % 2) ink.set(bx + i, top + 1, 'I');
      }
      // A wreath round the number, sewn in gold.
      const mid: Pt = [bx + Math.sin(1.4 + wave) * 0.8, by + long / 2 - 0.6];
      for (let a = 0; a < 20; a++) {
        const r = (a / 20) * Math.PI * 2;
        if (a > 13 && a < 17) continue;
        ink.set(mid[0] + Math.cos(r) * 4.4, mid[1] + Math.sin(r) * 4.4, a % 2 ? 'G' : 'H');
      }
      ink.stamp(
        star === 1
          ? ['G', 'G', 'G', 'G']
          : star === 2
            ? ['G.G', 'G.G', 'G.G', 'G.G']
            : ['G.G', '.G.', '.G.', 'G.G'],
        Math.round(mid[0]) - (star === 1 ? 0 : 1),
        Math.round(mid[1]) - 2,
      );
      ink.limb([bx - half - 1.4, by], [bx + half + 1.4, by], 1, star === 1 ? WOOD : GOLD);
      for (const s of [-1, 1]) {
        ink.blob(bx + s * (half + 1.6), by, 1.4, 1.4, GOLD);
        ink.limb(
          [bx + s * (half + 1.4), by + 2],
          [bx + s * (half + 1.4) + Math.sin(wave) * 0.8, by + 8],
          0.8,
          RED,
        );
      }
      mound(ink);
      return keep(ink, `s${n}_${tilt}`);
    };
    const lying = new Ink(POST.w, h, floor);
    lying.limb([6, floor - 1], [46, floor - 1], 1.2, WOOD);
    lying.cloth({
      top: floor - 6,
      bottom: floor,
      edges: (t) => [16 - t * 4, 34 + t * 3],
      tones: ['T', 'U', 'V'],
      torn: 2,
    });
    lying.blob(45, floor - 3, 3, 3, GOLD);
    mound(lying);
    const down = keep(lying, 'lying');
    const sway = [0, 1, 2, 3, 4, 5].map((n) => frame(upright(n), 3));
    const still = [0, 1, 2, 3, 4, 5].map((n) => frame(upright(n)));
    const shaken: SpriteFrame[] = [
      frame(upright(2, -3), 1, true),
      frame(upright(2, -3), 2),
      frame(upright(3, 2)),
      frame(upright(4, -1)),
      frame(upright(5)),
      frame(upright(0)),
    ];
    const idle = anim(sway, true);
    const once = anim(sway, false);
    const anims = {
      idle,
      run: idle,
      attack: anim(still, false, 2),
      cast: anim(still, false, 2),
      hit: anim(shaken, false),
      guard: once,
      death: anim(
        [
          frame(upright(2, -3)),
          frame(upright(3, 4)),
          frame(upright(4, 8), 2),
          frame(down, 2),
          frame(down, 3),
          frame(down, 4),
        ],
        false,
      ),
      dodge: once,
      victory: once,
      stunned: idle,
    };
    return { anims, parts: [...parts.values()] };
  });
  return {
    unit,
    keys: legionKeys(unit, { armour: 'steel', skin: 'skinTan', hair: 'hairDark' }),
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
