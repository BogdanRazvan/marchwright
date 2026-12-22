/**
 * The Barrow Host's body builder (spec 0131). The shared humanoid kit dresses a living body: thick
 * arms, trousers, boots. The dead are drawn from joints instead, so bone reads as bone:
 *
 *   skeleton  thin limbs with knuckles, a spine and pelvis, bare feet; it falls into a heap of bones
 *   ghost     no legs: a shroud that narrows to rags and floats; it comes apart when it dies
 *   rot       a hunched, long armed corpse with the ribs torn open; it drops where it stood
 *
 * Every frame is a pose (hips, lean, hands, feet, weapon angle) drawn onto a letter canvas, on the same
 * frame size, ground line and timings as the humanoid kit. The side's colour is always one cloth: the
 * sash, the cape or the hood.
 */
import { anim, at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type {
  SpriteAnim,
  SpriteDef,
  SpriteFrame,
  SpriteKey,
  SpritePart,
  SpritePlacement,
  SpriteRole,
} from '../types';
import { FACTION_KIT, factionOf, SIGNATURE_PARTS } from './factions';
import { Ink, scatter, type Pt, type Tones } from './ink';
import { FACES, GEAR, type Face, type Gear } from './undeadHeads';
import { bowPart, curvedPart, weaponPart, type CurvedKind, type WeaponKind } from './weapons';

export type UndeadBody = 'skeleton' | 'ghost' | 'rot';
export type UndeadWeapon =
  | 'scythe'
  | 'greatscythe'
  | 'sickle'
  | 'sickles'
  | 'bonebow'
  | 'skullstaff'
  | 'claws'
  | 'censer'
  | 'gsword'
  | 'spear'
  | 'shovel';

export interface UndeadUnit {
  readonly unit: string;
  readonly body: UndeadBody;
  readonly weapon: UndeadWeapon;
  readonly face: Face;
  readonly gear?: Gear;
  /** `melee`: a blow. `shoot`: an arrow. `spell`: a bolt from the raised weapon. */
  readonly style: 'melee' | 'shoot' | 'spell';
  /** Which cloth is in the side's colour. */
  readonly team: 'sash' | 'cape' | 'hood' | 'robe';
  readonly cape?: 'ragged' | 'long';
  /** An open robe over the bones. */
  readonly robe?: true;
  /** Plate: `broken` is one shoulder and half a breastplate, `full` both shoulders and greaves. */
  readonly plate?: 'broken' | 'full';
  readonly offhand?: 'shield' | 'book' | 'lantern';
  /** Bulk of a rotting body, 0 to 3. */
  readonly bulk?: number;
  /** How far it bends forward, head first, and how much longer (or shorter) its back is: its own stance. */
  readonly stoop?: number;
  readonly tall?: number;
  /**
   * Things worn: bones strung at the belt, spines along the back, a stole, a quiver of bones. A `pelt` over the
   * shoulders and a `jerkin` open over the ribs take the armour colour, a `beard` the trim. A `coffin` is carried
   * on the back; `arrows` are the ones that killed it.
   */
  readonly trinkets?: readonly (
    | 'bones'
    | 'spines'
    | 'stole'
    | 'quiver'
    | 'chains'
    | 'boils'
    | 'pelt'
    | 'jerkin'
    | 'beard'
    | 'coffin'
    | 'arrows'
  )[];
  /** A greatsword's or a scythe's angle at rest (0 up, 90 forward, 180 down). */
  readonly restAngle?: number;
  readonly floats?: true;
  readonly colours: {
    readonly garb: string;
    readonly trim: string;
    readonly armour?: string;
    readonly headwear?: string;
    /** Bone, or a ghost's own light. */
    readonly bone?: string;
    readonly flesh?: string;
    readonly eyes?: string;
    readonly haft?: string;
    readonly blade?: string;
  };
}

const W = 88;
const H = 74;
/** The lowest drawn row; the outline sits under it, on the ground line. */
const FLOOR = 70;
const ANCHOR = { x: 26, y: 72 } as const;

const BONE: Tones = ['k', 'l', 'm'];
const FAR_BONE: Tones = ['l', 'm', 'n'];
const FLESH: Tones = ['1', '2', '3'];
const FAR_FLESH: Tones = ['2', '3', '4'];
const GARB: Tones = ['P', 'Q', 'R'];
const TEAM: Tones = ['T', 'U', 'V'];
const PLATE: Tones = ['A', 'B', 'C'];
const TRIM: Tones = ['G', 'H', 'I'];

function keysOf(k: UndeadUnit): Record<string, SpriteKey> {
  const c = k.colours;
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  const bone = c.bone ?? 'linen';
  const flesh = c.flesh ?? 'moss';
  const hollow: SpriteKey =
    k.body === 'ghost'
      ? { ramp: c.garb, tone: (SPRITE_RAMPS[c.garb]?.length ?? 1) - 1 }
      : k.body === 'rot'
        ? { ramp: 'crimson', tone: 2 }
        : { ramp: 'outline', tone: 0 };
  return {
    o: { ramp: 'outline', tone: 0 },
    W: { ramp: 'white', tone: 0 },
    z: { ramp: 'cloth', tone: 0 },
    ...group(bone, 'klmn'),
    ...group(flesh, '1234'),
    ...group(c.garb, 'PQRS'),
    ...group(c.trim, 'GHIJ'),
    ...group(c.armour ?? 'stone', 'ABCD'),
    ...group(c.headwear ?? c.garb, 'efgh'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group(c.haft ?? 'umber', 'wxy'),
    ...group(c.blade ?? 'steel', 'stuv'),
    ...group(c.eyes ?? 'spectre', 'KO'),
    ...group('spectre', 'abcd'),
    Y: { ramp: 'gold', tone: 0 },
    Z: { ramp: 'gold', tone: 2 },
    ...group(bone, '~!?'),
    '=': hollow,
  };
}

interface Pose {
  /** Body shift, and how far the hips sink. */
  readonly dx?: number;
  readonly sink?: number;
  /** Shoulders ahead of the hips. */
  readonly lean?: number;
  readonly head?: Pt;
  /** Near and far foot from where they stand. */
  readonly near?: Pt;
  readonly far?: Pt;
  /** The weapon hand and the other hand, from between the shoulders. */
  readonly main: Pt;
  readonly off?: Pt;
  readonly angle: number;
  readonly offAngle?: number;
  readonly drawn?: boolean;
  /** Where the hanging cloth is in its sway, and how hard it streams behind. */
  readonly wave?: number;
  readonly flow?: number;
  readonly fx?: readonly SpritePlacement[];
  readonly gone?: number;
}

interface Hold {
  readonly main: Pt;
  readonly off?: Pt;
  readonly angle: number;
  readonly offAngle?: number;
  readonly drawn?: boolean;
}
type Beat = 'rest' | 'up' | 'fwd' | 'strike';

const REAPER: Record<Beat, Hold> = {
  rest: { main: [9, 9], angle: 6 },
  up: { main: [4, -4], angle: -58 },
  fwd: { main: [13, 2], angle: 48 },
  strike: { main: [13, 8], angle: 92 },
};
const CASTER: Record<Beat, Hold> = {
  rest: { main: [10, 10], off: [-5, 13], angle: 0 },
  up: { main: [8, -3], off: [-6, 3], angle: 8 },
  fwd: { main: [14, 4], off: [9, 6], angle: 48 },
  strike: { main: [15, 4], off: [10, 5], angle: 62 },
};
/** Where the hands and the weapon go on each beat of a swing. */
const HOLDS: Record<UndeadWeapon, Record<Beat, Hold>> = {
  scythe: REAPER,
  greatscythe: REAPER,
  sickle: {
    rest: { main: [10, 10], off: [-5, 13], angle: 35 },
    up: { main: [6, -9], off: [-7, 8], angle: -40 },
    fwd: { main: [14, -1], off: [-6, 9], angle: 60 },
    strike: { main: [14, 9], off: [-7, 7], angle: 112 },
  },
  sickles: {
    rest: { main: [11, 9], off: [-7, 11], angle: 40, offAngle: -28 },
    up: { main: [8, -9], off: [-4, -8], angle: -35, offAngle: -62 },
    fwd: { main: [15, 0], off: [4, -8], angle: 65, offAngle: -10 },
    strike: { main: [13, 11], off: [15, 3], angle: 125, offAngle: 88 },
  },
  bonebow: {
    rest: { main: [11, 10], off: [-5, 13], angle: 24 },
    up: { main: [14, 0], off: [6, 0], angle: 0 },
    fwd: { main: [15, 0], off: [-2, -1], angle: 0, drawn: true },
    strike: { main: [15, 0], off: [-6, -1], angle: 0 },
  },
  skullstaff: CASTER,
  censer: {
    rest: { main: [11, 3], off: [-5, 13], angle: 180 },
    up: { main: [7, -10], off: [-6, 6], angle: 235 },
    fwd: { main: [14, -4], off: [-5, 8], angle: 130 },
    strike: { main: [15, -1], off: [-6, 8], angle: 105 },
  },
  claws: {
    rest: { main: [11, 13], off: [-2, 15], angle: 150 },
    up: { main: [9, -10], off: [1, -8], angle: 20 },
    fwd: { main: [16, -3], off: [7, -6], angle: 80 },
    strike: { main: [15, 9], off: [16, 3], angle: 130 },
  },
  gsword: {
    rest: { main: [9, 8], angle: 128 },
    up: { main: [5, -8], angle: -42 },
    fwd: { main: [13, 0], angle: 70 },
    strike: { main: [13, 8], angle: 108 },
  },
  spear: {
    rest: { main: [10, 17], off: [-5, 11], angle: 0 },
    up: { main: [3, 3], off: [-6, 8], angle: 88 },
    fwd: { main: [12, 3], off: [-6, 8], angle: 90 },
    strike: { main: [15, 4], off: [-7, 8], angle: 90 },
  },
  shovel: {
    rest: { main: [10, 10], off: [-5, 13], angle: 0 },
    up: { main: [7, -2], off: [-6, 3], angle: 20 },
    fwd: { main: [14, 4], off: [9, 6], angle: 62 },
    strike: { main: [15, 5], off: [9, 7], angle: 82 },
  },
};
/** Held in both hands: the other hand closes on the haft this far below the first. */
const TWO_HANDS: Partial<Record<UndeadWeapon, number>> = { scythe: 9, greatscythe: 9, gsword: 5 };

/** Weapons repeat their angles across frames and units, so each turn is drawn once. */
const turned = new Map<string, { part: SpritePart; grip: Pt }>();
function weaponAt(
  kind: CurvedKind | WeaponKind | 'bow',
  angle: number,
  draw: Pt | null,
): { part: SpritePart; grip: Pt } {
  const id = `${kind}@${angle}${draw ? `:${draw.join(',')}` : ''}`;
  let w = turned.get(id);
  if (!w) {
    w =
      kind === 'bow'
        ? bowPart(34, angle, id, draw)
        : kind === 'scythe' || kind === 'greatscythe' || kind === 'sickle' || kind === 'skullstaff'
          ? curvedPart(kind, angle, id)
          : weaponPart(kind, angle, id);
    turned.set(id, w);
  }
  return w;
}

/** The elbow or knee of a two-bone limb; `side` picks which way it bends. */
function joint(a: Pt, b: Pt, upper: number, lower: number, side: 1 | -1): Pt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.max(0.01, Math.hypot(dx, dy));
  const reach = Math.min(d, upper + lower - 0.01);
  const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * side;
  return [a[0] + (dx / d) * along - (dy / d) * out, a[1] + (dy / d) * along + (dx / d) * out];
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];

const SHIELD = [
  '...xxxxx...',
  '..xwwwwxx..',
  '.xwwxwwwxy.',
  'xwwwxwwwwxy',
  'xwwxttuwwxy',
  'xxxxtuuxxxy',
  'xwwxuuvwwxy',
  'xwwwxwwwwxy',
  '.xwwxwwo.y.',
  '..xxwxo.y..',
  '...xxyy....',
];
const BOOK = ['LLLL.LLLL', 'LWzzMzzWL', 'LzzzMzzzL', 'LWzzMzWzL', 'LzzzMzzzL', 'MMMMMMMMM'];
const LANTERN = ['..ss..', '.s..u.', '.YYYZ.', '.YKKZ.', '.YKOZ.', '.YKKZ.', 'YYYZZZ'];
const COFFIN = [
  '...LLLLL...',
  '..LMMMMMN..',
  '.LMMMYMMMN.',
  'LMMMMYMMMMN',
  'LMMYYYYYMMN',
  'LMMMMYMMMMN',
  '.LMMMYMMMN.',
  '.LMMMYMMMN.',
  '.LMMMYMMMN.',
  '.LMMMMMMMN.',
  '..LMMMMMN..',
  '..LMMMMMN..',
  '..LMMMMMN..',
  '..LMMMMMN..',
  '..LMMMMMN..',
  '...LMMMN...',
  '...LMMMN...',
  '...LMMMN...',
  '...NNNNN...',
];
const BEARD = [
  'GGGHGGHH..',
  '.GHGGHGH..',
  '.GGHGHHI..',
  '..GHGHI...',
  '..GGHHI...',
  '...GHI....',
  '....H.....',
];
const BOLT = ['..a..', '.aba.', 'abWba', '.aba.', '..a..'];
const SLASH = ['WW....', '..WW..', '...WW.', '....WW', '....WW', '....WW', '...WW.', '..WW..', 'WW....'];
const ARROW = ['..........k.', 'mk.kkkkkkkkk', '..........k.'];
const HEAP = [
  '............kkkkk.........',
  '......k....kkkkkkl..k.....',
  '.....kl.o.kkkkkkkkl.kl....',
  '...k.okl.okkookoollo.lkk..',
  '..kklo.mkllkoKokoKlokloko.',
  '...omkklolllookool.kokm...',
  '.kkkloomkkomllollmokkkklo.',
  'oomokkkkloomkokokomoookkkl',
  'kkkkoomllkkkkloolkkkklomm.',
];
const CORPSE = [
  '...............11.........',
  '..........1112211122......',
  '.33...11112~!~!21112kkk2..',
  '3322211122=~=!=2222kkkk22.',
  '.332222222~=~=~22212ookoo2',
  '...3322333333333332222kok3',
];
const RAGS = [
  '.......QQP..........',
  '...PPQQPPPQQ..PP....',
  '.PQQRRQQPPQRRQQPQQ..',
  'QRRSRQQRRQQSRRQQRRQQ',
  '.RS.SRR.SSR.RSS.RR..',
];

/** One unit's drawing hand: every pose becomes the layer under the ribs, the ribs, and the layer over them. */
class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();

  constructor(private readonly k: UndeadUnit) {
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ARROW },
      { id: 'heap', rows: HEAP },
      { id: 'corpse', rows: CORPSE },
      { id: 'rags', rows: RAGS },
    ])
      this.parts.set(p.id, p);
    const ribs = SIGNATURE_PARTS['sig_barrow_ribs'] as SpritePart;
    this.parts.set(ribs.id, ribs);
  }

  private add(ink: Ink, id: string): SpritePlacement[] {
    const cut = ink.toPart(id);
    if (!cut) return [];
    this.parts.set(id, cut.part);
    return [at(id, cut.x, cut.y)];
  }

  draw(p: Pose, bare = false): SpritePlacement[] {
    const { fx = [], ...shape } = p;
    const key = JSON.stringify(shape) + (bare ? 'bare' : '');
    let body = this.seen.get(key);
    if (!body) {
      body = this.body(p, `p${this.seen.size}`, bare);
      this.seen.set(key, body);
    }
    return [...body, ...fx];
  }

  private body(p: Pose, id: string, bare: boolean): SpritePlacement[] {
    const k = this.k;
    const rot = k.body === 'rot';
    const ghost = k.body === 'ghost';
    const hover = ghost || k.floats === true;
    const bulk = k.bulk ?? 0;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const dx = p.dx ?? 0;
    const sink = p.sink ?? 0;
    const hip: Pt = [25 + dx, (hover ? 50 : 53) + sink];
    const stoop = k.stoop ?? 0;
    const lean = (p.lean ?? 0) + (rot ? 4 : 0) + stoop;
    const back = (rot ? 11 : 13) + (k.tall ?? 0) - Math.round(stoop / 3);
    const chest: Pt = [hip[0] + lean, hip[1] - back];
    const wide = rot ? 6 + bulk : 6;
    const nearSh: Pt = [chest[0] - wide, chest[1] + 1];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 1];
    const cloak = k.team === 'cape' ? TEAM : GARB;
    const sash = k.team === 'sash' ? TEAM : GARB;
    const limb = (ink: Ink, a: Pt, b: Pt, far: boolean, r: number): void => {
      if (rot) ink.limb(a, b, r + bulk * 0.3, far ? FAR_FLESH : FLESH);
      else ink.bone(a, b, far ? FAR_BONE : BONE);
    };

    // The cape hangs behind everything.
    if (k.cape) {
      const hem = k.cape === 'long' ? (hover ? 64 : 69) : 63;
      const bottom = Math.min(hem - flow * 1.2, hem);
      under.cloth({
        top: chest[1] - 1,
        bottom: Math.max(chest[1] + 8, bottom),
        edges: (t) => [
          chest[0] - 7 - t * (k.cape === 'long' ? 7 : 4) - flow * t * 2 + Math.sin(t * 4 + wave) * t * 1.5,
          chest[0] + 6 + t * 3 - flow * t * 2.4 + Math.sin(t * 4 + wave) * t,
        ],
        tones: cloak,
        torn: k.cape === 'long' ? 7 : 12,
        seed: k.unit.length,
      });
    }
    if (k.trinkets?.includes('coffin'))
      under.stamp(COFFIN, Math.round(chest[0]) - 17, Math.round(chest[1]) - 6);
    if (k.trinkets?.includes('quiver')) {
      under.limb([chest[0] - 9, chest[1] - 3], [chest[0] - 5, chest[1] + 9], 2, ['L', 'M', 'N']);
      for (const [x, y] of [
        [-12, -7],
        [-10, -8],
        [-8, -7],
      ] as const)
        under.limb([chest[0] + x, chest[1] + y], [chest[0] + x + 1, chest[1] - 3], 0.6, BONE);
    }
    if (k.trinkets?.includes('spines'))
      for (let i = 0; i < 4; i++)
        under.limb(
          [chest[0] - wide + 1 - i, chest[1] - 1 + i * 3],
          [chest[0] - wide - 4 - i, chest[1] - 5 + i * 3],
          0.9,
          BONE,
        );

    // The far arm carries the weapon.
    const hand = add(chest, p.main);
    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean, side: 1 | -1): void => {
      const upper = rot ? 9 : 8.5;
      const elbow = joint(from, to, upper, upper, side);
      limb(ink, from, elbow, far, 1.7);
      limb(ink, elbow, to, far, 1.4);
      if (k.robe || ghost) {
        // A torn sleeve hangs from the elbow and stops short of the wrist.
        const cloth = k.team === 'robe' ? TEAM : GARB;
        ink.limb(from, elbow, 1.9, cloth);
        const cuff: Pt = [lerp(elbow[0], to[0], 0.55), lerp(elbow[1], to[1], 0.55)];
        ink.limb(elbow, cuff, 2.3, cloth);
        ink.set(cuff[0], cuff[1] + 3, cloth[2]);
        ink.set(cuff[0] - 2, cuff[1] + 3, cloth[1]);
        ink.set(cuff[0] - 2, cuff[1] + 4, cloth[2]);
      }
      if (k.plate === 'full')
        ink.limb(elbow, [lerp(elbow[0], to[0], 0.7), lerp(elbow[1], to[1], 0.7)], 1.7, PLATE);
    };
    const claw = (ink: Ink, h: Pt, angle: number): void => {
      if (k.weapon !== 'claws') return;
      for (const spread of [-28, 0, 28]) {
        const a = ((angle + spread) * Math.PI) / 180;
        ink.limb(h, [h[0] + Math.sin(a) * (5 + bulk), h[1] - Math.cos(a) * (5 + bulk)], 0.7, BONE);
      }
    };
    const fist = (ink: Ink, h: Pt): void => {
      const t = rot ? FLESH : BONE;
      ink.stamp(
        [`${t[0]}${t[1]}`, `${t[1]}${t[2]}`, `${t[0]}${t[2]}`],
        Math.round(h[0]),
        Math.round(h[1]) - 1,
      );
    };
    const wield = (ink: Ink): void => {
      const { weapon } = k;
      if (weapon === 'claws') return;
      if (weapon === 'censer') {
        // A thurible on its chain, smoking.
        const a = (p.angle * Math.PI) / 180;
        const pot: Pt = [hand[0] + Math.sin(a) * 13, hand[1] - Math.cos(a) * 13];
        for (let t = 1; t < 10; t++)
          if (t % 3 !== 0)
            ink.set(hand[0] + Math.sin(a) * t, hand[1] - Math.cos(a) * t, t % 3 === 1 ? 's' : 'u');
        ink.stamp(
          ['..Y..', '.YYZ.', 'YKOKZ', 'YYYZZ', '.YZZ.', '..Z..'],
          Math.round(pot[0]) - 2,
          Math.round(pot[1]) - 2,
        );
        for (let i = 0; i < 3; i++)
          ink.blob(
            pot[0] - 4 - i * 4 + Math.sin(wave + i) * 1.5,
            pot[1] - 4 - i * 4,
            1.4 + i * 0.5,
            1.2 + i * 0.4,
            ['1', '2', '3'],
          );
        return;
      }
      const kind = weapon === 'sickles' ? 'sickle' : weapon === 'bonebow' ? 'bow' : weapon;
      const pull: Pt | null =
        p.drawn && p.off ? [Math.round(p.off[0] - p.main[0]), Math.round(p.off[1] - p.main[1])] : null;
      const w = weaponAt(kind, p.angle, pull);
      ink.stamp(w.part.rows, Math.round(hand[0]) - w.grip[0], Math.round(hand[1]) - w.grip[1]);
    };
    // Raised behind the head or resting at the side, the weapon is behind the body; swung, before it.
    const inFront = p.main[0] >= 12 || k.weapon === 'bonebow';
    if (!inFront) {
      arm(under, farSh, hand, true, 1);
      wield(under);
      fist(under, hand);
      claw(under, hand, p.angle);
    }

    // What floats leaves its light on the ground.
    const wisps = (): void => {
      for (const [x, y, r] of [
        [-9, 69, 1.2],
        [-2, 70, 0.9],
        [4, 69, 1.1],
      ] as const)
        under.blob(25 + dx + x + Math.sin(wave + x) * 1.4, y, r + 0.4, r, ['a', 'b', 'c']);
    };
    if (ghost) {
      // The shroud: full at the hips, then drawn out to a tail that trails and sways.
      const tail = 66 + Math.sin(wave) * 1;
      under.cloth({
        top: chest[1] - 1,
        bottom: tail,
        edges: (t) => {
          const half = t < 0.45 ? lerp(6.5, 9, t / 0.45) : lerp(9, 1.5, (t - 0.45) / 0.55);
          const mid =
            lerp(chest[0], hip[0] - 2 - flow * 1.5, t) +
            Math.sin(t * 5 + wave) * t * 2 -
            t * t * (3 + flow * 2);
          return [mid - half, mid + half];
        },
        tones: GARB,
        torn: 9,
        seed: 3,
      });
      // Wisps of it touch the ground.
      wisps();
    } else {
      if (k.floats) wisps();
      const lift = k.floats ? -7 : 0;
      const nearFoot = add([20 + dx, FLOOR - 1 + lift], p.near ?? [0, 0]);
      const farFoot = add([28 + dx, FLOOR - 1 + lift], p.far ?? [0, 0]);
      const legs = [
        [add(hip, [3, 1]), farFoot, true],
        [add(hip, [-3, 1]), nearFoot, false],
      ] as const;
      for (const [from, foot, far] of legs) {
        const knee = joint(from, foot, 8.6, 8.6, -1);
        limb(under, from, knee, far, 2.2);
        limb(under, knee, foot, far, 1.7);
        const t = rot ? (far ? FAR_FLESH : FLESH) : far ? FAR_BONE : BONE;
        // A long bony foot, toes forward.
        for (let x = -1; x <= 4; x++) under.set(foot[0] + x, foot[1] + 1, x > 2 ? t[2] : t[1]);
        for (let x = 0; x <= 2; x++) under.set(foot[0] + x, foot[1], t[0]);
        if (rot)
          under.limb(
            from,
            [lerp(from[0], knee[0], 0.9), lerp(from[1], knee[1], 0.9)],
            2.6 + bulk * 0.3,
            GARB,
          );
        if (k.plate) {
          under.limb(
            [lerp(knee[0], foot[0], 0.15), lerp(knee[1], foot[1], 0.15)],
            [lerp(knee[0], foot[0], 0.8), lerp(knee[1], foot[1], 0.8)],
            1.8,
            PLATE,
          );
          if (k.plate === 'full') under.limb(from, knee, 2, PLATE);
        }
      }
      if (rot) {
        const mid: Pt = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 + 1];
        under.blob(mid[0], mid[1] + 3, 5.5 + bulk, 6.5 + bulk * 0.6, FLESH);
        under.blob(chest[0], chest[1] + 4, 7 + bulk, 6 + bulk * 0.5, FLESH);
      } else {
        // Spine and pelvis.
        for (let y = chest[1]; y <= hip[1]; y++) {
          const x = lerp(chest[0], hip[0], (y - chest[1]) / back);
          under.set(x, y, y % 2 ? 'k' : 'm');
          under.set(x + 1, y, y % 2 ? 'l' : 'n');
        }
        under.stamp(
          ['kk....kl', 'kklkklll', '.klookl.', '..mllm..'],
          Math.round(hip[0]) - 4,
          Math.round(hip[1]) - 1,
        );
      }
      if (k.robe) {
        // Two torn panels, open over the leg bones.
        const cloth = k.team === 'robe' ? TEAM : GARB;
        const bottom = hover ? 64 : 69;
        const panel = (l0: number, r0: number, l1: number, r1: number, seed: number): void =>
          under.cloth({
            top: chest[1] + 7,
            bottom,
            edges: (t) => {
              const s = Math.sin(t * 4 + wave) * t - flow * t * 2.5;
              const mid = lerp(chest[0], hip[0], Math.min(1, t * 2));
              return [mid + lerp(l0, l1, t) + s, mid + lerp(r0, r1, t) + s];
            },
            tones: cloth,
            torn: hover ? 12 : 6,
            seed,
          });
        panel(2, 6, 4, 11, 11);
        panel(-6, 0, -11, -2, 5);
      }
    }

    // The sash: a belt and a torn front flap.
    if (!ghost || k.team === 'sash') {
      const y = ghost ? hip[1] - 3 : hip[1] - 1;
      const half = rot ? 6 + bulk : ghost ? 8 : 5;
      under.limb([hip[0] - half, y], [hip[0] + half - 1, y], 1.3, k.robe || k.plate ? TRIM : sash);
      under.cloth({
        top: y + 1,
        bottom: y + (rot ? 11 : 13),
        edges: (t) => {
          const s = Math.sin(t * 3 + wave) * t * 1.2 - flow * t * 2;
          return [hip[0] - 4 + s - t, hip[0] + 3 + s + t];
        },
        tones: sash,
        torn: 6,
        seed: 21,
      });
    }

    const ribsAt: Pt = rot ? [chest[0] - 3, chest[1] + 1] : [chest[0] - 5, chest[1] + 1];

    // Over the ribs.
    if (k.robe) {
      const cloth = k.team === 'robe' ? TEAM : GARB;
      over.cloth({
        top: chest[1] - 1,
        bottom: chest[1] + 10,
        edges: (t) => [chest[0] - 7, chest[0] - 3 - t],
        tones: cloth,
        torn: 1,
      });
      over.cloth({
        top: chest[1] - 1,
        bottom: chest[1] + 10,
        edges: (t) => [chest[0] + 3 + t, chest[0] + 6],
        tones: cloth,
        torn: 1,
        seed: 2,
      });
    }
    if (ghost) {
      over.cloth({
        top: chest[1] - 1,
        bottom: chest[1] + 9,
        edges: (t) => [chest[0] - 7 - t, chest[0] - 4 + t * 2],
        tones: GARB,
        torn: 3,
      });
      over.cloth({
        top: chest[1] - 1,
        bottom: chest[1] + 9,
        edges: (t) => [chest[0] + 4 - t * 2, chest[0] + 7],
        tones: GARB,
        torn: 3,
        seed: 2,
      });
    }
    if (k.trinkets?.includes('jerkin'))
      for (const [l0, r0, l1, r1] of [
        [-7, -4, -7, -3],
        [3, 6, 2, 6],
      ] as const)
        over.cloth({
          top: chest[1] - 1,
          bottom: hip[1] + 2,
          edges: (t) => [
            lerp(chest[0], hip[0], t) + lerp(l0, l1, t),
            lerp(chest[0], hip[0], t) + lerp(r0, r1, t),
          ],
          tones: PLATE,
          torn: 3,
          seed: 4,
        });
    if (k.trinkets?.includes('arrows'))
      for (const [x0, y0, x1, y1] of [
        [-1, 5, -12, -2],
        [1, 9, -11, 9],
        [3, 3, 9, -7],
      ] as const) {
        over.limb([chest[0] + x0, chest[1] + y0], [chest[0] + x1, chest[1] + y1], 0.6, ['w', 'w', 'x']);
        over.stamp(['Wz', 'zW'], Math.round(chest[0] + x1), Math.round(chest[1] + y1) - 1);
      }
    if (k.trinkets?.includes('stole')) {
      over.limb([chest[0] - 4, chest[1]], [chest[0] - 3, chest[1] + 21], 1.1, TRIM);
      over.limb([chest[0] + 4, chest[1]], [chest[0] + 3, chest[1] + 20], 1.1, TRIM);
    }
    if (k.plate) {
      // Half a breastplate, broken open over the ribs.
      over.stamp(
        k.plate === 'full'
          ? ['AAB...BBC', 'AABB.BBCC', 'AABBoBBC.', 'ABBo..oC.', 'ABB.....C', 'BBCo...CC', '.CCC..CC.']
          : ['AAB......', 'AABB.....', 'AABBo....', 'ABBo.....', 'ABB......', 'BCo......', '.C.......'],
        Math.round(chest[0]) - 5,
        Math.round(chest[1]) + 1,
      );
      if (k.plate === 'full') over.blob(farSh[0] + 1, farSh[1], 3.6, 3, PLATE);
    }
    if (k.trinkets?.includes('chains'))
      for (let i = 0; i < 12; i++)
        over.set(chest[0] - 6 + i, chest[1] + 2 + Math.sin((i / 11) * Math.PI) * 6, i % 2 ? 'Y' : 'Z');
    if (k.trinkets?.includes('bones'))
      for (const x of [-6, -3, 4])
        over.bone([hip[0] + x, hip[1]], [hip[0] + x + Math.sin(wave) * 0.6, hip[1] + 5], BONE);
    if (k.trinkets?.includes('boils'))
      for (let i = 0; i < 6; i++) {
        const x = chest[0] - 7 + scatter(i * 9 + 1) * 13;
        const y = chest[1] - 1 + scatter(i * 5 + 2) * 15;
        over.stamp(['Gb', 'bc'], Math.round(x), Math.round(y));
      }

    if (k.trinkets?.includes('pelt'))
      // A pelt round the shoulders, its fur in points.
      over.cloth({
        top: chest[1] - 3,
        bottom: chest[1] + 7,
        edges: (t) => [chest[0] - 8 - Math.sin(t * 3) * 2, chest[0] + 7 + Math.sin(t * 3) * 2],
        tones: PLATE,
        torn: 8,
        seed: 9,
      });

    // Head: the face, then what it wears.
    const [hx, hy] = p.head ?? [0, 0];
    const headX = Math.round(chest[0]) - 6 + hx + (rot ? 3 : Math.round(stoop / 2));
    const headY = Math.round(chest[1]) - 12 + hy + (rot ? 2 : Math.round(stoop / 3));
    if (k.gear === 'hair') over.stamp(GEAR.hair.rows, headX + GEAR.hair.at[0], headY + GEAR.hair.at[1]);
    over.stamp(FACES[k.face], headX, headY);
    if (k.trinkets?.includes('beard')) over.stamp(BEARD, headX + 2, headY + 9);
    if (k.gear && k.gear !== 'hair') {
      const g = GEAR[k.gear];
      over.stamp(
        g.rows,
        headX + g.at[0],
        headY + g.at[1],
        k.team === 'hood' ? { P: 'T', Q: 'U', R: 'V' } : undefined,
      );
    }

    // The near arm, and the weapon when it is swung before the body.
    const span = TWO_HANDS[k.weapon];
    const turn = (p.angle * Math.PI) / 180;
    const offHand: Pt =
      span !== undefined
        ? [hand[0] - Math.sin(turn) * span, hand[1] + Math.cos(turn) * span]
        : add(chest, p.off ?? [-5, 13]);
    if (inFront) {
      arm(over, farSh, hand, true, 1);
      wield(over);
      fist(over, hand);
      claw(over, hand, p.angle);
    }
    if (k.weapon === 'sickles') {
      const w = weaponAt('sickle', p.offAngle ?? 0, null);
      over.stamp(w.part.rows, Math.round(offHand[0]) - w.grip[0], Math.round(offHand[1]) - w.grip[1]);
    }
    arm(over, nearSh, offHand, false, 1);
    fist(over, offHand);
    claw(over, offHand, p.angle);
    if (k.plate) over.blob(nearSh[0], nearSh[1], 4, 3.4, PLATE);
    if (k.plate === 'full')
      over.limb([nearSh[0] - 2, nearSh[1] - 3], [nearSh[0] - 4, nearSh[1] - 7], 0.9, BONE);
    if (k.offhand === 'shield') over.stamp(SHIELD, Math.round(offHand[0]) - 5, Math.round(offHand[1]) - 6);
    if (k.offhand === 'lantern') over.stamp(LANTERN, Math.round(offHand[0]) - 2, Math.round(offHand[1]) + 1);
    if (k.offhand === 'book') over.stamp(BOOK, Math.round(offHand[0]) - 3, Math.round(offHand[1]) - 5);

    if (p.gone) {
      under.dissolve(p.gone);
      over.dissolve(p.gone);
    }
    return [
      ...this.add(under, `${id}u`),
      ...(bare || p.gone ? [] : [at('sig_barrow_ribs', Math.round(ribsAt[0]), Math.round(ribsAt[1]))]),
      ...this.add(over, `${id}o`),
    ];
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'claws' || weapon === 'censer') return [];
    const kind = weapon === 'sickles' ? 'sickle' : weapon === 'bonebow' ? 'bow' : weapon;
    const ink = new Ink(W, H, FLOOR);
    const w = weaponAt(kind, kind === 'sickle' ? 270 : kind === 'bow' ? 84 : 272, null);
    ink.stamp(w.part.rows, 40 - w.grip[0], Math.max(0, FLOOR + 1 - w.part.rows.length));
    return this.add(ink, 'dropped');
  }
}

function animsFor(k: UndeadUnit, d: Drawer): Record<SpriteRole, SpriteAnim> {
  const holds = HOLDS[k.weapon];
  const hold = (b: Beat): Hold =>
    b === 'rest' && k.restAngle !== undefined ? { ...holds.rest, angle: k.restAngle } : holds[b];
  const pose = (b: Beat, p: Partial<Pose> = {}): SpritePlacement[] => d.draw({ ...hold(b), ...p });
  const hover = k.body === 'ghost' || k.floats === true;
  const rest = pose('rest');
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  const crouch: Partial<Pose> = { sink: 2, ...wide };

  const idle = hover
    ? [0, 1, 2, 3, 4, 5].map((i) =>
        frame(
          i === 0 ? rest : pose('rest', { sink: [0, -1, -2, -2, -2, -1][i] as number, wave: i * 1.05 }),
          3,
        ),
      )
    : [
        frame(rest, 3),
        frame(pose('rest', { wave: 0.8 }), 2),
        frame(pose('rest', { sink: 1, wave: 1.6, head: [0, 0] }), 3),
        frame(pose('rest', { sink: 1, wave: 2.4, head: [1, 0] }), 3),
        frame(pose('rest', { sink: 1, wave: 1.6 }), 2),
        frame(pose('rest', { wave: 0.8 }), 2),
      ];

  // Eight steps: each foot planted and drawn back for half the cycle, lifted and swung for the rest.
  const step = (phase: number): Pt => {
    const t = (phase % 8) / 8;
    return t < 0.5 ? [8 - t * 32, 0] : [-8 + (t - 0.5) * 32, -Math.sin((t - 0.5) * Math.PI * 2) * 6];
  };
  const run = Array.from({ length: 8 }, (_, i): SpriteFrame => {
    const [nx, ny] = step(i);
    const [fx, fy] = step(i + 4);
    const swing = Math.sin((i / 8) * Math.PI * 2);
    return frame(
      pose('rest', {
        dx: 1,
        lean: hover ? 5 : 3,
        sink: hover ? -1 + Math.round(swing) : i % 4 === 1 ? 2 : i % 4 === 3 ? 0 : 1,
        near: [nx + 3, ny],
        far: [fx - 3, fy],
        wave: i * 0.79,
        flow: hover ? 3 : 2.5,
        main: add(hold('rest').main, [Math.round(-swing), 0]),
        ...(TWO_HANDS[k.weapon] === undefined && k.offhand === undefined
          ? { off: add(hold('rest').off ?? [-5, 13], [Math.round(swing * 3), -Math.round(Math.abs(swing))]) }
          : {}),
      }),
    );
  });

  // The arc of the blow lands just past the weapon's reach.
  const reach: Partial<Record<UndeadWeapon, number>> = { claws: 53, sickle: 58, sickles: 58, spear: 79 };
  const slash = [at('slash', reach[k.weapon] ?? 68, 46)];
  const shot = [at('arrow', 58, 40)];
  const bolt = (x: number, y: number): SpritePlacement[] => [at('bolt', x, y)];
  const attack: SpriteFrame[] =
    k.style === 'shoot'
      ? [
          frame(rest),
          frame(pose('up', { ...wide })),
          frame(pose('fwd', { ...crouch }), 2),
          frame(pose('fwd', { ...crouch, lean: -1, head: [0, 0] }), 2),
          frame(pose('strike', { ...crouch, lean: -1, fx: shot }), 2),
          frame(pose('strike', { ...crouch, lean: -1 })),
          frame(pose('up', { ...wide })),
          frame(rest, 2),
        ]
      : k.style === 'spell'
        ? [
            frame(rest),
            frame(pose('up', { lean: -1, wave: 1 })),
            frame(pose('up', { lean: -2, wave: 2, fx: bolt(37, 6) }), 2),
            frame(pose('fwd', { ...wide, dx: 1, lean: 2, flow: 1 })),
            frame(pose('strike', { ...lunge, dx: 2, sink: 1, lean: 3, flow: 1.5, fx: bolt(68, 40) }), 2),
            frame(pose('strike', { ...lunge, dx: 2, sink: 1, lean: 3 })),
            frame(pose('fwd', { ...wide, dx: 1 })),
            frame(rest, 2),
          ]
        : [
            frame(rest),
            frame(pose('up', { ...crouch, dx: -1, lean: -1 })),
            frame(pose('up', { ...wide, dx: -2, lean: -3, head: [-1, 0], wave: 1 }), 2),
            frame(pose('fwd', { ...wide, dx: 1, lean: 3, flow: 1.5 })),
            frame(pose('strike', { ...lunge, dx: 3, sink: 3, lean: 4, flow: 2, fx: slash }), 2),
            frame(pose('strike', { ...lunge, dx: 2, sink: 3, lean: 4, flow: 1 }), 2),
            frame(pose('rest', { ...crouch, dx: 1, lean: 1 })),
            frame(rest, 2),
          ];

  // Soul fire gathers and rises, then leaves with the blow or the spell.
  const rise = (n: number): SpritePlacement[] =>
    [4, 11, 46].map((x, i) => at('bolt', x, 60 - n * 7 - (i % 2) * 6));
  const cast: SpriteFrame[] = [
    frame(pose('rest', crouch)),
    frame(pose('up', { ...wide, wave: 1, fx: rise(0) })),
    frame(pose('up', { ...wide, sink: -1, wave: 2, fx: rise(1) })),
    frame(pose('up', { ...wide, sink: -1, wave: 3, head: [0, -1], fx: rise(2) }), 2),
    frame(
      pose(k.style === 'spell' ? 'up' : 'strike', {
        ...(k.style === 'spell' ? wide : lunge),
        sink: k.style === 'spell' ? -1 : 2,
        lean: k.style === 'spell' ? 0 : 3,
        wave: 4,
        fx: [...rise(3), ...(k.style === 'melee' ? slash : k.style === 'shoot' ? shot : bolt(37, 6))],
      }),
      2,
    ),
    frame(pose(k.style === 'spell' ? 'fwd' : 'strike', { ...wide, lean: 1, wave: 5, fx: rise(4) }), 2),
    frame(pose('rest', { ...crouch, wave: 1 })),
    frame(rest, 2),
  ];

  const shield = k.offhand === 'shield';
  const brace = (p: Partial<Pose>): SpritePlacement[] =>
    shield ? pose('rest', { ...p, off: [7, 4] }) : pose('fwd', p);
  const guard = [
    frame(pose('rest', crouch)),
    frame(brace({ ...crouch, dx: -1 })),
    frame(brace({ ...crouch, dx: -2, lean: -1 }), 2),
    frame(brace({ ...crouch, dx: -3, lean: -2 }), 2),
    frame(brace({ ...crouch, dx: -2, lean: -1 }), 2),
    frame(pose('rest', crouch)),
  ];

  const reel: Partial<Pose> = { dx: -2, lean: -3, head: [-2, 1] };
  const heap = k.body === 'rot' ? at('corpse', 12, FLOOR - 5) : at('heap', 12, FLOOR - 8);
  const fall: SpriteFrame[] =
    k.body === 'ghost'
      ? [
          frame(d.draw({ ...hold('rest'), ...reel }, true)),
          frame(pose('up', { ...reel, sink: -2, wave: 1, gone: 0.15 }), 2),
          frame(pose('up', { ...reel, sink: -4, wave: 2, gone: 0.4 }), 2),
          frame([at('rags', 14, FLOOR - 4), ...pose('up', { ...reel, sink: -6, wave: 3, gone: 0.7 })], 2),
          frame([...d.dropped(), at('rags', 14, FLOOR - 4), at('bolt', 24, 48), at('bolt', 31, 38)], 2),
          frame([...d.dropped(), at('rags', 14, FLOOR - 4)], 6),
        ]
      : [
          frame(d.draw({ ...hold('rest'), ...reel }, true)),
          frame(d.draw({ ...hold('rest'), ...reel, ...wide, sink: 4, head: [-3, 2] }, true)),
          frame(d.draw({ ...hold('rest'), ...lunge, sink: 9, lean: 2, head: [2, 3] }, true), 2),
          frame([heap, ...d.draw({ ...hold('rest'), ...lunge, sink: 13, lean: 4, head: [4, 6] }, true)], 2),
          frame([...d.dropped(), { ...heap, y: heap.y - 1 }]),
          frame([...d.dropped(), heap], 6),
        ];

  return {
    idle: anim(idle, true),
    run: anim(run, true),
    attack: anim(attack, false, 4),
    cast: anim(cast, false, 4),
    hit: anim(
      [
        frame(pose('rest', reel), 1, true),
        frame(pose('rest', reel)),
        frame(pose('rest', { ...crouch, dx: -2, lean: -2, head: [-1, 0] }), 2),
        frame(pose('rest', { ...crouch, dx: -1, lean: -1 })),
        frame(pose('rest', { dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    guard: anim(guard, false),
    death: anim(fall, false),
    dodge: anim(
      [
        frame(pose('rest', crouch)),
        frame(pose('rest', { ...crouch, dx: -2, lean: -2 })),
        frame(pose('rest', { dx: -4, sink: -2, near: [2, -4], far: [-1, -3], lean: -2, flow: -1 })),
        frame(pose('rest', { ...crouch, dx: -3 })),
        frame(pose('rest', { ...crouch, dx: -1 })),
        frame(rest),
      ],
      false,
    ),
    victory: anim(
      [
        frame(rest),
        frame(pose('rest', crouch)),
        frame(pose('up', { wave: 1 }), 2),
        frame(pose('up', { sink: -1, head: [0, -1], wave: 2 }), 2),
        frame(pose('up', { wave: 3 }), 2),
        frame(pose('up', { sink: -1, head: [0, -1], wave: 4 }), 3),
      ],
      false,
    ),
    stunned: anim(
      (
        [
          [0, 1, 1],
          [-1, 0, 2],
          [-1, -1, 1],
          [0, 0, 2],
          [1, 1, 1],
          [1, 0, 2],
        ] as const
      ).map(([dx, hx, hy], i) =>
        frame(pose('rest', { ...crouch, dx, lean: hx, head: [hx, hy], wave: i }), 3),
      ),
      true,
    ),
  };
}

/** The unit's sprite, drawn from joints. */
export function undead(k: UndeadUnit): SpriteDef {
  // Drawn when first shown: a page that never meets the Barrow Host never pays for its thirty units.
  let drawn: Pick<SpriteDef, 'parts' | 'anims'> | undefined;
  const draw = (): Pick<SpriteDef, 'parts' | 'anims'> => {
    if (!drawn) {
      const drawer = new Drawer(k);
      const anims = animsFor(k, drawer);
      drawn = { anims, parts: [...drawer.parts.values()] };
    }
    return drawn;
  };
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.offhand ?? null,
      back: k.cape ? 'cape' : null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour ?? c.bone ?? 'linen',
        legs: c.bone ?? 'linen',
        garb: c.garb,
        trim: c.trim,
        headwear: c.headwear ?? null,
      },
    },
    keys: keysOf(k),
    get parts() {
      return draw().parts;
    },
    get anims() {
      return draw().anims;
    },
    size: { w: W, h: H },
    anchor: ANCHOR,
  };
}
