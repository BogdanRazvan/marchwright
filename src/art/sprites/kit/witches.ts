/**
 * The Coven's body builder (spec 0148), drawn from joints (`joints.ts`) like the other faction kits. One body
 * to a line, each known by the company she keeps (`familiars.ts`):
 *
 *   broom     side saddle on a flying broom, boots hanging
 *   crow      a cloak of feathers on a bird's thin legs, crows about her
 *   hag       a bent mountain of a woman with a swamp on her back
 *   cats      slender in a long gown; at three stars she rides the biggest cat of all
 *   cauldron  behind her pot, and at three stars in it: it walks
 *
 * One idea grows with the stars: the hex. A first star wears its charms, in what a second carries it burns
 * violet, and round a third it turns in rings of light. The side's colour is one large cloth: skirt, tabard,
 * apron, gown or robe.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { catHead, CROW_SHOT, drawCat, flyingCrow, perchedCrow, sittingCat, TOAD } from './familiars';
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
import type { WitchWeapon } from './witchArms';
import { WITCH_FACES, WITCH_GEAR, type WitchFace, type WitchGear } from './witchHeads';

export interface WitchColours {
  readonly garb: string;
  readonly hair: string;
  readonly skin: string;
  readonly headwear?: string;
}

export interface WitchUnit {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'broom' | 'crow' | 'hag' | 'cats' | 'cauldron';
  readonly weapon: WitchWeapon | 'hand';
  readonly style: 'melee' | 'spell';
  readonly face: WitchFace;
  readonly gear: WitchGear;
  readonly colours: WitchColours;
}

const DEEPER = deeper([
  'klm',
  'hij',
  'PQRS',
  'efgn',
  'TUVX',
  'LMN',
  'wxy',
  '5678',
  'abc',
  'Wzd',
  '0%&@',
  '$*^',
  'ABCD',
  '123',
  '~!?=',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const GARB: Tones = ['P', 'Q', 'R'];
const FAR_GARB: Tones = ['Q', 'R', 'S'];
const TEAM: Tones = ['T', 'U', 'V'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const WOOD: Tones = ['w', 'x', 'y'];
const IRON: Tones = ['5', '6', '7'];
const BONE: Tones = ['W', 'z', 'd'];
const MOSS: Tones = ['A', 'B', 'C'];
const MUD: Tones = ['1', '2', '3'];
const HEX: Tones = ['a', 'b', 'c'];
const BREW: Tones = ['0', '%', '&'];
const FEATHER: Tones = ['$', '*', '^'];
const STRAW: Tones = ['G', 'H', 'I'];

function witchKeys(unit: string, c: WitchColours): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    r: { ramp: c.hair, tone: 1 },
    q: { ramp: 'brass', tone: 1 },
    Y: { ramp: 'gold', tone: 0 },
    ...group(c.skin, 'klm'),
    ...group(c.hair, 'hij'),
    ...group(c.garb, 'PQRS'),
    ...group('umber', '123'),
    ...group(c.headwear ?? 'coven', 'efgn'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('darkSteel', '5678'),
    ...group('camel', 'GHIJ'),
    ...group('moss', 'ABCD'),
    ...group('magic', 'abc'),
    ...group('linen', 'Wzd'),
    ...group('jade', '0%&@'),
    ...group('night', '$*^'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

const CAST: Record<Beat, Hold> = {
  rest: { main: [14, 9], off: [-7, 12], angle: 0 },
  up: { main: [13, -6], off: [-12, 4], angle: 0 },
  fwd: { main: [16, 1], off: [-10, 8], angle: 0 },
  strike: { main: [18, 3], off: [-11, 9], angle: 0 },
};
const STAFF: Record<Beat, Hold> = {
  rest: { main: [17, 12], off: [-7, 12], angle: 3 },
  up: { main: [13, 4], off: [-13, 1], angle: 4 },
  fwd: { main: [14, 5], off: [-12, 7], angle: 42 },
  strike: { main: [15, 5], off: [-12, 9], angle: 62 },
};
const BRUTE: Record<Beat, Hold> = {
  rest: { main: [18, 15], off: [-11, 18], angle: 14 },
  up: { main: [17, -2], off: [-13, 14], angle: -24 },
  fwd: { main: [21, 4], off: [-12, 15], angle: 52 },
  strike: { main: [12, 13], off: [-13, 14], angle: 100 },
};
/** The spoon stands in the pot; it comes out dripping. */
const STIR: Record<Beat, Hold> = {
  rest: { main: [17, 5], off: [9, 9], angle: 172 },
  up: { main: [14, -3], off: [-10, 4], angle: 14 },
  fwd: { main: [16, 2], off: [-9, 8], angle: 48 },
  strike: { main: [17, 5], off: [-9, 9], angle: 84 },
};
const holdsOf = (k: WitchUnit): Record<Beat, Hold> =>
  k.body === 'hag' ? BRUTE : k.body === 'cauldron' ? STIR : k.weapon === 'hand' ? CAST : STAFF;

/** They stand further into the frame than most, for what follows them. */
const IN = 6;

/** A small flame of the hex, its foot at x, y. */
function witchfire(ink: Ink, x: number, y: number, s: number, wave: number, t: Tones = HEX): void {
  ink.blob(x, y - 1.6 * s, 2 * s, 1.9 * s, [t[1], t[1], t[2]]);
  ink.limb([x, y - 2 * s], [x + Math.sin(wave * 2) * s, y - 6 * s], 0.9 * s, [t[1], t[1], t[2]]);
  ink.limb([x - s, y - 2 * s], [x - 1.6 * s, y - 4 * s], 0.6 * s, [t[1], t[2], t[2]]);
  ink.blob(x, y - 1.4 * s, s, s, [t[0], t[0], t[0]]);
}

/** Runes going round her, the near half or the far half. */
function ring(ink: Ink, x: number, y: number, r: number, wave: number, near: boolean): void {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + wave / 3;
    if (Math.sin(a) > 0 !== near) continue;
    ink.stamp(
      [
        ['.a.', 'aWa', '.a.'],
        ['.b.', 'bab', '.b.'],
        ['...', '.a.', '...'],
      ][i % 3] as string[],
      Math.round(x + Math.cos(a) * r) - 1,
      Math.round(y + Math.sin(a) * r * 0.3) - 1,
    );
  }
}

/** An iron pot on three feet, or on a bird's two legs; what boils in it lit from inside. */
function pot(
  ink: Ink,
  [x, y]: Pt,
  rx: number,
  ry: number,
  o: { legs: 'iron' | 'bird'; skull: boolean; wave: number; gait?: number; tipped?: boolean },
): void {
  const { wave } = o;
  if (o.legs === 'bird')
    for (const [side, far] of [
      [1, true],
      [-1, false],
    ] as const) {
      const g = o.gait === undefined ? 0 : (o.gait + (far ? 4 : 0)) % 8;
      const d: Pt =
        o.gait === undefined
          ? [0, 0]
          : g < 4
            ? [5 - g * 2.5, 0]
            : [-5 + (g - 4) * 2.5, -Math.sin(((g - 4) / 4) * Math.PI) * 5];
      const from: Pt = [x + side * rx * 0.45, y + ry * 0.7];
      const foot: Pt = [x + side * rx * 0.55 + d[0], FLOOR - 1 + d[1]];
      const knee = joint(from, foot, 6.5, 6.5, -1);
      const t: Tones = far ? ['H', 'I', 'J'] : STRAW;
      ink.limb(from, knee, 2.1, t);
      ink.limb(knee, foot, 1.1, t);
      for (const tx of [-3.4, 0.6, 4.4]) ink.limb(foot, [foot[0] + tx, FLOOR + d[1]], 0.8, t);
    }
  else
    for (const lx of [-0.62, 0.62])
      ink.limb([x + rx * lx, y + ry * 0.6], [x + rx * lx * 1.15, FLOOR], 1.5, IRON);
  ink.blob(x, y, rx, ry, IRON);
  ink.limb([x - rx * 0.62, y - ry * 0.2], [x - rx * 0.5, y + ry * 0.4], 0.7, ['5', '5', '5']);
  const top = y - ry * 0.72;
  // The brew stands over the rim, bubbles breaking.
  ink.blob(x, top - 1.6, rx * 0.86, 2.6, BREW);
  for (let i = 0; i < 4; i++) {
    const t = (i * 0.29 + wave / 6.28) % 1;
    const bx = x - rx * 0.6 + ((i * 7) % (rx * 1.3));
    ink.blob(bx, top - 2 - t * 3, 1.7 - t * 0.5, 1.7 - t * 0.5, ['0', '0', '%']);
  }
  for (let i = 0; i < 3; i++) {
    const t = (i / 3 + wave / 6.28) % 1;
    ink.blob(
      x - 3 + i * 3 + Math.sin(wave + i * 2) * 1.5,
      top - 5 - t * 8,
      1.5 * (1 - t) + 0.4,
      1.3 * (1 - t) + 0.4,
      ['0', '%', '%'],
    );
  }
  ink.limb([x - rx * 0.92, top + 0.6], [x + rx * 0.92, top + 0.6], 1.4, IRON);
  ink.limb([x - rx * 0.9, top - 0.4], [x + rx * 0.5, top - 0.4], 0.4, ['5', '5', '5']);
  for (const [dx, len] of [
    [-0.55, 4],
    [0.1, 7],
    [0.6, 3],
  ] as const)
    ink.limb([x + rx * dx, top + 1.4], [x + rx * dx, top + 1.4 + len], 0.9, BREW);
  for (const s of [-1, 1])
    ink.limb([x + s * rx * 0.96, y - ry * 0.3], [x + s * (rx + 1), y + ry * 0.1], 0.8, ['5', '6', '8']);
  if (o.skull) {
    // A face worn into the iron, lit from inside.
    for (const s of [-1, 1]) {
      ink.blob(x + s * rx * 0.36, y - ry * 0.02, rx * 0.2, ry * 0.2, BREW);
      ink.set(x + s * rx * 0.36, y, 'W');
    }
    for (let i = -4; i <= 4; i++) {
      const tx = x + i * rx * 0.13;
      const ty = y + ry * (0.56 - i * i * 0.008);
      ink.limb([tx, ty - 1.4], [tx, ty + 1.4], 0.5, i % 2 ? ['8', '8', '8'] : BREW);
    }
  }
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();

  constructor(private readonly k: WitchUnit) {
    for (const p of [
      { id: 'bolt', rows: k.body === 'crow' ? CROW_SHOT : BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_coven_shawl'] as SpritePart,
    ])
      this.parts.set(p.id, p);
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
    return [...body, ...fx.map((f) => ({ ...f, x: Math.min(f.x + IN, W - 14), y: Math.max(f.y, 2) }))];
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const dx = p.dx ?? 0;
    const sink = p.sink ?? 0;
    const lean = p.lean ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const under = new Ink(W, H, FLOOR);
    const over = new Ink(W, H, FLOOR);
    const broom = body === 'broom';
    const crow = body === 'crow';
    const hag = body === 'hag';
    const riding = body === 'cats' && star === 3;
    const potted = body === 'cauldron' && star === 3;
    const x0 = 25 + IN + dx;
    const low = Math.max(0, sink);

    const hip: Pt = broom
      ? [x0, Math.min(62, 55 + sink - flow * 1.4)]
      : riding
        ? [x0, Math.min(56, 48 + sink)]
        : potted
          ? [x0 + 2, 46 + low * 1.2 + (p.gait === undefined ? 0 : p.gait % 4 === 1 ? 1 : 0)]
          : [x0 - (body === 'cauldron' ? 7 : 0), (hag ? 56 : crow ? 51 : 53) + sink];
    const back = {
      broom: 13,
      crow: 13,
      hag: 13,
      cats: riding ? 12 : 14,
      cauldron: star === 1 ? 10 : potted ? 11 : 14,
    }[body];
    const stoop = hag ? 7 : body === 'cauldron' && star === 1 ? 3 : 0;
    const chest: Pt = [hip[0] + lean + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const wide = { broom: 5.8, crow: 6, hag: 10.4, cats: 5.4, cauldron: star === 1 ? 6.4 : 6 }[body];
    const waist = { broom: 4.8, crow: 6.4, hag: 11, cats: 4, cauldron: star === 1 ? 6.8 : 4.8 }[body];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + 3.4];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + 3.4];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 12]);
    const middle: Pt = [hip[0], hip[1] + 2];

    if (star === 3) ring(under, middle[0] + (potted ? 0 : 1), middle[1] - 2, hag ? 24 : 22, wave, false);
    this.behind(under, p, hip, chest, wide);

    // ---- from the waist down ----
    if (broom) this.onBroom(under, p, hip, sway);
    else if (crow) {
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const from: Pt = [hip[0] + side * 3, hip[1] + 3];
        const foot: Pt = [x0 + side * 3.6 + (d?.[0] ?? 0), FLOOR - 1 + (d?.[1] ?? 0)];
        // A bird's knee bends the other way.
        const knee = joint(from, foot, 8, 8.6, 1);
        const t: Tones = far ? ['H', 'I', 'J'] : STRAW;
        under.limb(from, knee, 2, far ? ['*', '^', '^'] : FEATHER);
        under.limb(knee, foot, 0.9, t);
        for (const tx of [-3, 1.6, 5])
          under.limb(foot, [foot[0] + tx, foot[1] + (tx > 0 && tx < 3 ? 1 : 0.6)], 0.7, t);
      }
      this.feathers(under, hip, chest, flow, wave);
    } else if (hag) {
      // She does not have feet that anyone has seen: a skirt of rags, and mud that comes along.
      under.blob(hip[0] + 1, FLOOR - 1.4, 19 + star * 1.4 + Math.sin(wave), 3.4, MUD);
      under.cloth({
        top: hip[1] - 3,
        bottom: FLOOR,
        edges: (t) => [
          hip[0] - 11.4 - t * 4 - flow * t * 2 + sway(t),
          hip[0] + 11 + t * 3 - flow * t + sway(t),
        ],
        tones: GARB,
        torn: 5,
      });
      under.cloth({
        top: hip[1] - 2,
        bottom: FLOOR - 1,
        edges: (t) => [
          hip[0] - 4 - t * 2.4 - flow * t * 2 + sway(t),
          hip[0] + 9 + t * 2 - flow * t + sway(t),
        ],
        tones: TEAM,
        torn: 6,
        seed: 3,
      });
      for (let i = 0; i < 3 + star; i++) {
        const t = (i * 0.37 + wave / 6.28) % 1;
        under.blob(hip[0] - 16 + ((i * 13) % 35), FLOOR - 1 - t * 2, 1.3 - t * 0.4, 1.2, ['A', 'B', 'B']);
      }
    } else if (riding) {
      // Side saddle on the cat: her gown over its flank.
      const g = p.gait;
      drawCat(under, {
        x: x0 + 4,
        floor: FLOOR,
        size: 1.72,
        wave,
        ...(g !== undefined ? { gait: g } : {}),
        crouch: Math.min(0.9, low / 11),
        reach: p.main[0] > 17 ? 0.35 : 0,
        head: [0, -1 + (p.head?.[1] ?? 0) * 0.5],
      });
      for (const [f, far] of [
        [7, true],
        [2, false],
      ] as const) {
        const foot: Pt = [hip[0] + f - flow * 1.4, Math.min(FLOOR - 2, hip[1] + 17 + Math.sin(wave) * 0.4)];
        under.limb([hip[0] + f, hip[1] + 8], foot, 1.8, far ? FAR_LEATHER : LEATHER);
        under.limb(foot, [foot[0] + 4, foot[1] + 0.4], 1.3, far ? FAR_LEATHER : LEATHER);
      }
      under.pleats(
        hip[1] - 1,
        Math.min(FLOOR - 5, hip[1] + 11),
        (t) => [hip[0] - 6 - t * 5 - flow * t * 2.4 + sway(t), hip[0] + 6 + t * 5 - flow * t * 2 + sway(t)],
        'TUVX',
        wave,
      );
      const hem = Math.min(FLOOR - 5, hip[1] + 11);
      for (let x = -14; x < 14; x++) {
        const px = Math.round(hip[0] + x - flow * 2.4);
        if ('TUVX'.includes(under.get(px, Math.round(hem)) || '-')) under.set(px, hem, 'e');
      }
    } else if (!potted) {
      const cats = body === 'cats';
      const flare = cats ? 8 + star * 1.5 : 4.6;
      const spread = Math.max(0, ((p.far?.[0] ?? 0) - (p.near?.[0] ?? 0)) / 3);
      const edges = (t: number): Pt => {
        const m = hip[0] - flow * t * 2.4 + sway(t) * 0.8;
        const h = waist + t ** (cats ? 1.3 : 1.7) * (flare + spread);
        return [m - h, m + h - 1];
      };
      under.pleats(hip[1] - 1, FLOOR - 1, edges, 'TUVX', wave);
      const [l, r] = edges(1).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) {
        under.set(x, FLOOR - 1, x < hip[0] ? 'e' : 'f');
        if (cats && x % 3) under.set(x, FLOOR - 2, x < hip[0] ? 'e' : 'g');
      }
      for (const [f, t] of [
        [4, FAR_LEATHER],
        [-3, LEATHER],
      ] as const)
        under.limb([hip[0] + f, FLOOR], [hip[0] + f + 3, FLOOR], 1.1, t);
      if (cats) {
        // Eyes open in the folds.
        const eyes: readonly Pt[] =
          star === 1
            ? []
            : [
                [-6, 11],
                [5, 8],
              ];
        for (const [ex, ey] of eyes) {
          under.limb([hip[0] + ex - 1, hip[1] + ey], [hip[0] + ex, hip[1] + ey + 0.4], 0.5, HEX);
          under.limb([hip[0] + ex + 3, hip[1] + ey + 0.4], [hip[0] + ex + 4, hip[1] + ey], 0.5, HEX);
        }
      }
    }

    // ---- the trunk ----
    under.form(
      cy,
      hip[1] + 1,
      (t) => {
        const m = lerp(chest[0], hip[0], t);
        const h = lerp(wide, waist, t ** 0.8);
        return [m - h, m + h - 1];
      },
      crow ? FEATHER : GARB,
    );
    if (!hag && !crow) under.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.2, LEATHER);
    if (crow)
      // A tabard in the side's colour down the front of the feathers.
      under.pleats(
        cy + 5,
        Math.min(FLOOR - 4, hip[1] + 13),
        (t) => [
          lerp(chest[0], hip[0], t) - 3 - t * 1.4 - flow * t * 2 + sway(t),
          lerp(chest[0], hip[0], t) + 4 + t * 1.6 - flow * t * 1.6 + sway(t),
        ],
        'TUVX',
        wave,
      );
    if (potted)
      pot(under, [hip[0] - 1, hip[1] + 9], 16.5, 11, {
        legs: 'bird',
        skull: true,
        wave,
        ...(p.gait !== undefined ? { gait: p.gait } : {}),
      });

    if (potted) {
      // Her robe hangs over the rim, in the side's colour, clear of the pot's face.
      const [rx, ry] = [Math.round(hip[0] - 1), Math.round(hip[1] + 1)];
      for (let x = -17; x <= 16; x++) {
        const long =
          Math.abs(x) > 9 ? 13 - Math.abs(Math.abs(x) - 13) * 0.9 : 3.4 + Math.sin(x * 0.9 + wave) * 0.6;
        const tone = 'TUVU'[(x + 20) % 4] as string;
        for (let y = 0; y < long; y++)
          under.set(rx + x, ry + y, y > long - 1.6 ? 'e' : x > 8 && tone === 'T' ? 'U' : tone);
      }
    }

    // ---- the shawl, then everything over it ----
    const shawl = SIGNATURE_PARTS['sig_coven_shawl']?.rows ?? [];
    const [sx, sy] = [cx - 9, cy - 1];
    const beneath = (x: number, y: number): string => {
      const mark = shawl[y - sy]?.[x - sx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      const reach = Math.min(
        hag ? 13 : 8.7,
        Math.max(6, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1),
      );
      const elbow = joint(from, to, reach, reach, 1);
      const wrist = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
      const cloth = crow ? (far ? (['*', '^', '^'] as const) : FEATHER) : far ? FAR_GARB : GARB;
      if (hag) {
        // Long bare arms, bands of weed on them.
        ink.limb(from, elbow, 3.6, far ? FAR_SKIN : SKIN);
        ink.limb(elbow, to, 2.7, far ? FAR_SKIN : SKIN);
        for (const f of [0.35, 0.5])
          ink.limb([wrist(f)[0] - 2.6, wrist(f)[1] + 1], [wrist(f)[0] + 2.6, wrist(f)[1] - 1], 0.7, MOSS);
        return;
      }
      ink.limb(from, elbow, 2.5, cloth);
      ink.limb(elbow, wrist(0.8), 2.5, cloth);
      ink.limb(wrist(0.7), to, 1.2, far ? FAR_SKIN : SKIN);
      const w = wrist(0.7);
      if (crow)
        for (let i = 0; i < 4 + star; i++) {
          const m: Pt = [
            lerp(from[0], w[0], (i + 1) / (4 + star)),
            lerp(from[1], w[1], (i + 1) / (4 + star)),
          ];
          ink.leaf(m, [m[0] - 3 - flow, m[1] + 7 + star], 1.6, cloth);
        }
      else
        // The sleeve hangs open, in points.
        for (let i = 0; i <= 4; i++)
          ink.limb(
            [w[0] - 2.4 + i, w[1]],
            [w[0] - 3 + i * 0.9 - flow * 0.6, w[1] + 7 - Math.abs(i - 1) * 1.6],
            0.6,
            cloth,
          );
    };
    const palm = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      if (!hag) {
        ink.stamp(
          [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
          Math.round(h[0]) - 1,
          Math.round(h[1]) - 1,
        );
        return;
      }
      ink.blob(h[0], h[1], 3.2, 2.9, t);
      // Nails like roofing.
      if (!far)
        for (const o of [-2, 0.4, 2.8])
          ink.limb([h[0] + o, h[1] + 2], [h[0] + o + 0.8, h[1] + 5.4], 0.7, BONE);
    };
    const wield = (ink: Ink): void => {
      const [x, y] = [Math.round(hand[0]), Math.round(hand[1])];
      if (k.weapon === 'hand') {
        if (crow) perchedCrow(ink, x + 2, y - 2);
        else witchfire(ink, x + 1, y - 2, broom && star === 1 ? 0.8 : 1 + star * 0.14, wave);
        return;
      }
      const w = weaponAt(k.weapon, p.angle, null);
      ink.stamp(w.part.rows, x - w.grip[0], y - w.grip[1]);
      if (k.weapon === 'perch' && Math.abs(p.angle) < 20) {
        perchedCrow(ink, x - 4, y - 21);
        perchedCrow(ink, x + 8, y - 21, true);
      }
    };

    const inPot = body === 'cauldron' && Math.abs(p.angle) > 120;
    if (!potted && inPot) {
      // Spoon first, then the pot over its bowl.
      raise(1, (ink) => {
        wield(ink);
        arm(ink, farSh, hand, true);
        palm(ink, hand, true);
      });
    }
    if (body === 'cauldron' && !potted)
      raise(1, (ink) =>
        pot(ink, [x0 + 15, star === 1 ? 61 : 57], star === 1 ? 10.6 : 11.6, star === 1 ? 8.6 : 9.4, {
          legs: star === 1 ? 'iron' : 'bird',
          skull: star > 1,
          wave,
          ...(p.gait !== undefined ? { gait: p.gait } : {}),
        }),
      );
    if (!inPot || potted)
      raise(1, (ink) => {
        wield(ink);
        arm(ink, farSh, hand, true);
        palm(ink, hand, true);
      });

    // ---- the head ----
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 5 + hx + (hag ? 2 : stoop ? 1 : 0);
    const headY =
      cy - 9 + hy + (hag ? 1 : stoop ? 1 : 0) - (k.face === 'cattle' ? 2 : 0) - (k.face === 'hag' ? 1 : 0);
    raise(2, (ink) => {
      ink.limb([cx, cy + 1], [headX + 5, headY + 8], hag ? 3.4 : 1.8, FAR_SKIN);
      ink.stamp(WITCH_FACES[k.face], headX, headY);
      const g = WITCH_GEAR[k.gear];
      ink.stamp(g.rows, headX + g.at[0], headY + g.at[1]);
    });
    if (body === 'cats' && star === 1)
      raise(1, (ink) => {
        // The kitten rides on her shoulder.
        const s = 0.62;
        const at0: Pt = [cx - 7, cy - 1 + Math.sin(wave) * 0.4];
        ink.limb([at0[0] - 5, at0[1] + 1], [at0[0] + 1, at0[1]], 2.6, FEATHER);
        ink.limb([at0[0] - 6, at0[1] + 1], [at0[0] - 8 + Math.sin(wave), at0[1] + 9], 0.9, FEATHER);
        ink.limb([at0[0] - 1, at0[1] + 2], [at0[0], at0[1] + 5], 1, FEATHER);
        catHead(ink, [at0[0] - 2, at0[1] - 5], s);
      });

    // ---- the near arm ----
    raise(1, (ink) => {
      arm(ink, nearSh, offHand, false);
      palm(ink, offHand, false);
      if (broom && star === 2 && p.angle === 0 && (p.off?.[0] ?? 0) > -9) {
        // Her book, open on her knee.
        ink.stamp(
          ['.eeee.eeee.', 'eWWWWgWWzze', 'eWaaWgWbbze', 'eWWWWgWWzze', 'eWaaWgWbbze', 'eeeeeggeeee'],
          Math.round(offHand[0]) - 5,
          Math.round(offHand[1]) - 4,
        );
      }
    });
    if (star === 3) ring(over, middle[0] + (potted ? 0 : 1), middle[1] - 2, hag ? 24 : 22, wave, true);
    return [...this.add(under, `${id}u`), at('sig_coven_shawl', sx, sy), ...this.add(over, `${id}o`)];
  }

  /** The broom under her, her skirt over it and her boots under that. */
  private onBroom(ink: Ink, p: Pose, hip: Pt, sway: (t: number) => number): void {
    const { star } = this.k;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const tail: Pt = [hip[0] - 13, hip[1] + 5];
    const tip: Pt = [hip[0] + 27, hip[1] - 1];
    // Twigs bound to the stick, streaming behind.
    const twigs = star === 3 ? 13 : 14;
    for (let i = -5; i <= 5; i++) {
      const u = i / 5;
      const end: Pt = [
        tail[0] - twigs + Math.abs(u) * 4 + scatter(i + 9) * 3,
        tail[1] + 2.4 + u * 6.4 + Math.sin(wave + i) * 0.7 - flow * 0.6,
      ];
      ink.limb(
        [tail[0], tail[1] + u * 1.6],
        [lerp(tail[0], end[0], 0.45), lerp(tail[1], end[1], 0.75)],
        1.1,
        STRAW,
      );
      ink.limb(
        [lerp(tail[0], end[0], 0.45), lerp(tail[1], end[1], 0.75)],
        end,
        0.8,
        i % 2 ? STRAW : ['H', 'I', 'J'],
      );
      if (star > 1 && i % 2 === 0)
        ink.limb(end, [end[0] - 2 - Math.sin(wave * 2 + i), end[1]], star === 3 ? 1.2 : 0.7, HEX);
    }
    ink.limb(tail, tip, 1.3, WOOD);
    ink.limb([tip[0], tip[1]], [tip[0] + 2, tip[1] - 2], 1.1, WOOD);
    for (const o of [-1, 1.6])
      ink.limb([tail[0] + o, tail[1] - 2.4], [tail[0] + o, tail[1] + 2.4], 0.7, LEATHER);
    // What hangs from the front of it: a charm, a lantern, a lantern and a moon.
    const l: Pt = [tip[0] - 4 + Math.sin(wave) * 0.8, tip[1] + 7];
    ink.limb([tip[0] - 4, tip[1]], [l[0], l[1] - 2], 0.5, LEATHER);
    if (star === 1) ink.stamp(['.WW.', 'WFWF', 'WWWz', '.zd.'], Math.round(l[0]) - 2, Math.round(l[1]) - 2);
    else {
      ink.form(l[1] - 1, l[1] + 5, () => [l[0] - 2.4, l[0] + 2.4], IRON);
      witchfire(ink, l[0], l[1] + 5, 0.8, wave);
      ink.limb([l[0] - 2.6, l[1] - 1.4], [l[0] + 2.6, l[1] - 1.4], 0.8, IRON);
      ink.limb([l[0] - 2.6, l[1] + 5.6], [l[0] + 2.6, l[1] + 5.6], 0.8, IRON);
    }
    // Boots, crossed at the ankle, their toes brushing the ground.
    for (const [x, far] of [
      [9, true],
      [5, false],
    ] as const) {
      const t = far ? FAR_LEATHER : LEATHER;
      const knee: Pt = [hip[0] + x, hip[1] + 5];
      const foot: Pt = [
        hip[0] + x - 1 - flow * 1.6 + Math.sin(wave) * 0.4,
        Math.min(FLOOR - 1.4, hip[1] + 13.6),
      ];
      const stripes: Tones = far ? ['f', 'g', 'n'] : ['e', 'f', 'g'];
      ink.limb(knee, foot, 1.9, stripes);
      for (const f of [0.3, 0.62])
        ink.limb(
          [lerp(knee[0], foot[0], f) - 1.6, lerp(knee[1], foot[1], f)],
          [lerp(knee[0], foot[0], f) + 1.6, lerp(knee[1], foot[1], f)],
          0.5,
          BONE,
        );
      ink.limb([foot[0], foot[1] - 1.4], [foot[0] + 0.4, foot[1]], 2, t);
      ink.limb([foot[0], foot[1]], [foot[0] + 4.4, foot[1] + 0.4], 1.2, t);
      ink.set(foot[0] + 5.4, foot[1] - 1, t[0]);
    }
    ink.pleats(
      hip[1] - 1,
      hip[1] + 8 + star,
      (t) => [
        hip[0] - 5 - t * 5 - flow * t * 2.4 + sway(t),
        hip[0] + 5 + t ** 0.6 * 7 - flow * t * 1.6 + sway(t),
      ],
      'TUVX',
      wave,
    );
    const hem = Math.round(hip[1] + 8 + star);
    for (let x = -18; x < 18; x++) {
      const px = Math.round(hip[0]) + x;
      if ('TUVX'.includes(ink.get(px, hem) || '-')) ink.set(px, hem, px % 4 === 0 ? 'W' : 'e');
    }
  }

  /** A cloak all of feathers, row over row, down to the shins. */
  private feathers(ink: Ink, hip: Pt, chest: Pt, flow: number, wave: number): void {
    const { star } = this.k;
    for (let row = 5; row >= 0; row--) {
      const f = row / 5;
      const y = lerp(chest[1] + 2, hip[1] + 4, f);
      const m = lerp(chest[0], hip[0], f) - flow * f * 1.6;
      const half = lerp(6, 10 + star, f ** 0.7);
      for (let i = -4; i <= 4; i++) {
        const u = i / 4 + (row % 2 ? 0.12 : 0);
        const from: Pt = [m + u * half, y];
        ink.leaf(
          from,
          [from[0] + u * 3 - flow * 1.4 + Math.sin(wave + row + i) * 0.5, y + 9 + (i % 2)],
          2.1,
          u > 0.45 ? ['*', '^', '^'] : FEATHER,
        );
        if (row === 5 && star > 1 && i % 2 === 0) ink.set(from[0] + u * 3 - flow * 1.4, y + 8, 'a');
      }
    }
  }

  /** What is behind her. */
  private behind(ink: Ink, p: Pose, hip: Pt, chest: Pt, wide: number): void {
    const { k } = this;
    const { star, body } = k;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    if (body === 'broom' && star > 1)
      // A short cloak on the wind.
      ink.pleats(
        cy,
        cy + 17,
        (t) => [
          cx - wide - 1 - t * (8 + star) - flow * t * 4 + sway(t),
          cx + wide - 3 - t * 3 - flow * t * 3 + sway(t),
        ],
        'PQRS',
        wave,
      );
    if (body === 'crow') {
      const open = star === 1 ? 0 : 0.35 + Math.sin(wave) * 0.16 + (p.main[1] < 5 ? 0.45 : 0) + flow * 0.12;
      if (star > 1) {
        const size = star === 3 ? 22 : 15;
        ink.wing(
          [cx + 3, cy + 5],
          1,
          size * 0.86,
          Math.min(1.1, open),
          ['*', '^', '^'],
          ['*', '*', '^'],
          '^',
        );
        ink.wing(
          [cx - 3, cy + 5],
          -1,
          size,
          Math.min(1.1, open),
          ['$', '*', '^'],
          ['$', '*', '*'],
          star === 3 ? 'a' : '^',
        );
      }
      const birds: readonly Pt[] = star === 1 ? [] : star === 2 ? [[-22, -14]] : [[-20, -17]];
      for (const [i, b] of birds.entries())
        flyingCrow(
          ink,
          cx + b[0] + Math.sin(wave + i) * 1.4,
          Math.max(19, cy + b[1] + Math.cos(wave + i * 2)),
          wave * 2 + i * 2,
          i === 1,
        );
    }
    if (body === 'hag') {
      // Her hump, and what has taken root in it.
      const [hx, hy] = [cx - 9, cy + 1];
      if (star === 3) {
        // A drowned tree, skulls hung in it for lamps.
        const root: Pt = [hx - 1, hy];
        const boughs: readonly (readonly [Pt, Pt])[] = [
          [
            [-5, -12],
            [-14, -19],
          ],
          [
            [-5, -12],
            [1, -22],
          ],
          [
            [-9, -7],
            [-17, -6],
          ],
        ];
        for (const [mid, tip] of boughs) {
          const m = add(root, mid);
          const e: Pt = [root[0] + tip[0], Math.max(17, root[1] + tip[1])];
          ink.limb(root, m, 2.6, MUD);
          ink.limb(m, e, 1.3, MUD);
        }
        for (const [x, y] of [
          [-14, -14],
          [-17, -1],
        ] as const) {
          const l: Pt = [root[0] + x + Math.sin(wave + x) * 0.7, root[1] + y];
          ink.limb([l[0], l[1] - 5], l, 0.5, MOSS);
          ink.blob(l[0], l[1] + 1.6, 3, 2.8, BONE);
          ink.set(l[0] - 1, l[1] + 1.6, 'a');
          ink.set(l[0] + 1.4, l[1] + 1.6, 'a');
          ink.limb([l[0] - 1, l[1] + 4.4], [l[0] + 1, l[1] + 4.4], 0.6, ['z', 'd', 'd']);
        }
      }
      if (star === 2)
        // Reeds, and a lantern on a pole.
        for (const [x, y] of [
          [-8, -15],
          [-3, -18],
          [-12, -9],
        ] as const) {
          ink.limb([hx, hy], [hx + x, hy + y], 0.7, ['A', 'B', 'B']);
          ink.limb([hx + x * 0.86, hy + y * 0.86], [hx + x, hy + y], 1.5, ['1', '2', '2']);
        }
      ink.blob(hx, hy + 4, 11 + star * 0.7, 10.6 + star * 0.5, GARB);
      for (let i = 0; i < 12; i++) {
        // Moss over it, hanging.
        const x = hx - 10 + i * 1.7;
        const y = hy - 5 + ((i - 5.5) / 3) ** 2;
        ink.limb([x, y], [x - 0.6 + Math.sin(wave + i) * 0.4, y + 4 + scatter(i) * 8], 1, MOSS);
      }
      if (star === 1) ink.stamp(TOAD, Math.round(hx) - 9, Math.round(hy) - 13);
    }
    if (body === 'cats' && star < 3)
      ink.pleats(
        cy,
        FLOOR - 1 - flow * 1.4,
        (t) => [
          cx - wide - 1 - t * (star === 2 ? 11 : 6) - flow * 3 * t + sway(t),
          cx + wide - 1 + t * (star === 2 ? 6 : 1) - flow * 3 * t + sway(t),
        ],
        'PQRS',
        wave,
      );
    if (body === 'cats' && star === 2) {
      if (p.gait === undefined) {
        sittingCat(ink, hip[0] - 18, FLOOR, 0.82, -1, wave);
        sittingCat(ink, hip[0] + 19, FLOOR, 0.82, 1, wave + 2);
      } else {
        drawCat(ink, { x: hip[0] - 17, floor: FLOOR, size: 0.72, wave, gait: p.gait });
        drawCat(ink, { x: hip[0] + 18, floor: FLOOR, size: 0.72, wave, gait: (p.gait + 3) % 8 });
      }
    }
    if (body === 'cats' && star === 3)
      ink.pleats(
        cy,
        hip[1] + 13,
        (t) => [cx - wide - 1 - t * 8 - flow * 3 * t + sway(t), cx + wide - 2 - flow * 3 * t + sway(t)],
        'PQRS',
        wave,
      );
    if (body === 'cauldron' && star > 1) {
      const hem = star === 2 ? FLOOR - 1 : hip[1] + 4;
      ink.pleats(
        cy,
        hem,
        (t) => [cx - wide - 1 - t * 6 - flow * 3 * t + sway(t), cx + wide - 2 - flow * 3 * t + sway(t)],
        'PQRS',
        wave,
      );
      // A collar of ribs.
      for (const [i, a] of [-150, -125, -100, -75, -50, -28].entries()) {
        const rad = (a * Math.PI) / 180;
        const r = star === 3 ? 15 : 12;
        const mid: Pt = [cx + Math.cos(rad) * r * 0.7, cy + 3 + Math.sin(rad) * r * 0.6];
        ink.limb([cx + Math.cos(rad) * 4, cy + 3], mid, 1.1, i < 3 ? BONE : ['z', 'd', 'd']);
        ink.limb(
          mid,
          [cx + Math.cos(rad) * r, cy + 1 + Math.sin(rad) * r],
          0.7,
          i < 3 ? BONE : ['z', 'd', 'd'],
        );
      }
    }
    if (body === 'cauldron' && star === 3)
      for (const [side, y] of [
        [-1, -8],
        [1, -3],
      ] as const) {
        // Souls that boiled over.
        const s: Pt = [cx + side * 19 + Math.sin(wave + side) * 1.4, cy + y + Math.cos(wave + side)];
        for (let i = 0; i < 9; i++)
          ink.blob(
            s[0] - side * i * 1.1 + Math.sin(i * 0.8 + wave) * 1.2,
            s[1] + i * 1.7,
            3.2 - i * 0.3,
            2.2,
            ['0', '%', '&'],
          );
        ink.blob(s[0], s[1], 3.8, 4, ['0', '0', '%']);
        ink.limb([s[0] - 1.6, s[1] - 0.6], [s[0] - 1.6, s[1] + 0.4], 0.5, ['F', 'F', 'F']);
        ink.limb([s[0] + 1.4, s[1] - 0.6], [s[0] + 1.4, s[1] + 0.4], 0.5, ['F', 'F', 'F']);
        ink.set(s[0], s[1] + 2.4, 'F');
      }
  }

  // ---------- the end ----------

  /** What is left on the ground. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const ink = new Ink(W, H, FLOOR);
    const f = FLOOR;
    const x0 = 9;
    const y = f - 5;
    if (body === 'hag') {
      // The bog closes over her.
      ink.blob(30, f - 1, 25, 4, MUD);
      ink.blob(24, f - 5, 13, 7 + star, GARB);
      for (let i = 0; i < 11; i++)
        ink.limb(
          [14 + i * 2, f - 10 - star + ((i - 5) / 3) ** 2],
          [14 + i * 2, f - 5 + scatter(i) * 4],
          1,
          MOSS,
        );
      ink.limb([26, f - 2], [38, f - 1], 2.4, TEAM);
      if (star === 1) ink.stamp(TOAD, 15, f - 19);
    } else {
      if (body === 'broom') {
        ink.limb([14, f - 1], [62, f - 1], 1.2, WOOD);
        for (let i = -2; i <= 2; i++) ink.limb([14, f - 1.4], [4, f - 2 + i], 1, STRAW);
      }
      const cloth = body === 'crow' ? FEATHER : TEAM;
      ink.limb([x0 - 2, f - 1], [x0 + 26, f - 1], 2, body === 'crow' ? TEAM : FAR_GARB);
      ink.limb([x0 + 12, y + 1], [x0 + 2, f - 2.6], 3.6, cloth);
      ink.limb([x0 + 1, f - 3], [x0 - 2, f - 5], 1.5, body === 'crow' ? STRAW : LEATHER);
      ink.limb([x0 + 13, y], [x0 + 24, y], 4.2, body === 'crow' ? FEATHER : GARB);
      ink.limb([x0 + 16, y - 3.4], [x0 + 24, y - 3], 1.5, ['~', '!', '?']);
      ink.limb([x0 + 23, y + 2], [x0 + 14, f - 1], 1.8, body === 'crow' ? FEATHER : FAR_GARB);
    }
    const head = new Ink(70, 70, 68);
    head.stamp(WITCH_FACES[k.face], 30, 30);
    const g = WITCH_GEAR[k.gear];
    head.stamp(g.rows, 30 + g.at[0], 30 + g.at[1]);
    // Turned on its back: the crown to the right, the nose up. Long hair stays under her.
    head.each((x, py, ch) => {
      if (py > 42) return;
      const nx = x0 + 25 + (40 - py) + (body === 'hag' ? 7 : 0);
      ink.set(nx, Math.min(f, y + 6 - (x - 30) - 1), ch);
    });
    if (body === 'crow') {
      // One crow stays with her.
      perchedCrow(ink, 26, f - 11);
      for (const [i, x] of [14, 60, 52].entries()) ink.leaf([x, f - 1], [x + 5, f - 1 - i], 1, FEATHER);
    }
    if (body === 'cats') sittingCat(ink, star === 3 ? 66 : 62, f, star === 3 ? 1.3 : 0.8, -1, 0);
    if (body === 'cauldron') {
      // The pot on its side, the brew running out of it.
      ink.blob(66, f - 1, 14, 2, BREW);
      ink.blob(70, f - 7, 8 + star, 7, IRON);
      ink.blob(62, f - 6.6, 2.8, 5.6, BREW);
    }
    return this.add(ink, 'fallen');
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon, body } = this.k;
    if (weapon === 'hand' || body === 'cauldron') return [];
    const ink = new Ink(W, H, FLOOR);
    const w = weaponAt(weapon, 272, null);
    ink.stamp(w.part.rows, W - 4 - (w.part.rows[0]?.length ?? 0), FLOOR + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: WitchUnit, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  return {
    holds: holdsOf(k),
    style: k.style,
    hover: k.body === 'broom',
    armBusy: k.body === 'hag' || k.body === 'broom' || k.body === 'cauldron',
    shield: false,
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
export function witch(k: WitchUnit): SpriteDef {
  const lazy = drawnOnce(1, { w: W, h: H }, { x: ANCHOR.x + IN, y: ANCHOR.y }, () => {
    const drawer = new Drawer(k);
    const anims = jointAnims(rigOf(k, drawer));
    return { anims, parts: [...drawer.parts.values()] };
  });
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.garb,
        legs: 'umber',
        garb: c.garb,
        trim: 'coven',
        headwear: c.headwear ?? 'coven',
      },
    },
    keys: witchKeys(k.unit, c),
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

// ---------- the black cat ----------

const CAT = { w: 60, h: 46, x: 24, floor: 42 } as const;

/** The familiar itself: the same cat, on its own feet, with the same animations as everyone else. */
export function familiarCat(unit: string): SpriteDef {
  const lazy = drawnOnce(1, { w: CAT.w, h: CAT.h }, { x: CAT.x, y: CAT.floor + 2 }, () => {
    const parts = new Map<string, SpritePart>([
      ['bolt', { id: 'bolt', rows: BOLT }],
      ['slash', { id: 'slash', rows: SLASH }],
    ]);
    const seen = new Map<string, SpritePlacement[]>();
    const keep = (ink: Ink, id: string): SpritePlacement[] => {
      const cut = ink.toPart(id);
      if (!cut) return [];
      parts.set(id, cut.part);
      return [at(id, cut.x, cut.y)];
    };
    const draw = (p: Pose): SpritePlacement[] => {
      const { fx = [], ...shape } = p;
      const key = JSON.stringify(shape);
      let body = seen.get(key);
      if (!body) {
        const ink = new Ink(CAT.w, CAT.h, CAT.floor);
        const sink = p.sink ?? 0;
        // The angle of the "weapon" is how far the paws are thrown out.
        drawCat(ink, {
          x: CAT.x + (p.dx ?? 0) + (p.lean ?? 0) * 0.4,
          floor: CAT.floor,
          size: 1.06,
          wave: p.wave ?? 0,
          crouch: Math.max(0, Math.min(1, sink / 9)),
          reach: Math.max(0, p.angle / 100),
          lift: p.angle > 60 ? 3 : (p.near?.[1] ?? 0) < -3 && p.gait === undefined ? 4 : 0,
          ...(p.gait !== undefined ? { gait: p.gait } : {}),
          ...(p.head ? { head: p.head } : {}),
        });
        body = keep(ink, `c${seen.size}`);
        seen.set(key, body);
      }
      return [
        ...body,
        ...fx.map((f) => ({
          ...f,
          x: Math.min(CAT.w - 9, Math.max(2, f.x - (f.part === 'slash' ? 18 : 6))),
          y: Math.max(2, f.y - 28),
        })),
      ];
    };
    const still: Hold = { main: [0, 0], off: [0, 0], angle: 0 };
    const anims = jointAnims({
      holds: {
        rest: still,
        up: { ...still, angle: 20 },
        fwd: { ...still, angle: 55 },
        strike: { ...still, angle: 90 },
      },
      style: 'melee',
      hover: false,
      armBusy: true,
      shield: false,
      slashX: 64,
      draw,
      fall: (reel, pose) => {
        const ink = new Ink(CAT.w, CAT.h, CAT.floor);
        drawCat(ink, {
          x: CAT.x - 2,
          floor: CAT.floor + 1,
          size: 1.06,
          wave: 0,
          crouch: 1,
          head: [1, 2],
          asleep: true,
        });
        const down = keep(ink, 'fallen');
        return [
          frame(pose('rest', reel)),
          frame(pose('rest', { ...reel, sink: 2 })),
          frame(pose('rest', { sink: 5, head: [1, 1] }), 2),
          frame(pose('rest', { sink: 8, head: [1, 1] }), 2),
          frame(down),
          frame(down, 6),
        ];
      },
    });
    return { anims, parts: [...parts.values()] };
  });
  return {
    unit,
    keys: witchKeys(unit, { garb: 'coven', hair: 'hairDark', skin: 'skinDark' }),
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
