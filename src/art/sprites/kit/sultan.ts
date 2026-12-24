/**
 * The Sun Sultanate's body builder (spec 0147), drawn from joints (`joints.ts`) like the other faction kits.
 * One body to a line, no two standing alike:
 *
 *   rider      on a camel that is drawn, not a horse redressed (`dromedary.ts`)
 *   runner     low and forward, a long scarf flying behind, a blade in each hand
 *   warden     as broad as a door, in great loose trousers, behind a shield like the sun
 *   priestess  slender and straight, the sun rising behind her head
 *   binder     cross legged on a flying carpet, his lamp smoking
 *   vizier     a tall column of cloth in a high collar, his shadow with a mind of its own
 *   djinn      muscle above, smoke below (`jinn.ts`)
 *
 * One idea grows with the stars: the desert. A first star wears its cloth, a second its gold, and a third
 * commands it: sand, sun, night and spirits move with him. The side's colour is one large cloth: scarf,
 * trousers, cape, carpet or the camel's blanket.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { camelDrop, CAMEL_SEAT, drawCamel, fallenCamel, type CamelTack } from './dromedary';
import { FACTION_KIT, factionOf, signatureKeys, SIGNATURE_PARTS } from './factions';
import { deeper, Ink, lerp, scatter, type Pt, type Tones } from './ink';
import { drawSpirit, HAND_LAMP, LAMP, smoke } from './jinn';
import {
  add,
  ANCHOR,
  ARROW,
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
import type { SultanWeapon } from './sultanArms';
import {
  SULTAN_BEARDS,
  SULTAN_FACES,
  SULTAN_GEAR,
  type SultanBeard,
  type SultanFace,
  type SultanGear,
} from './sultanHeads';
import { bowPart } from './weapons';

export type SultanTrinket =
  /** Arrows on his back. */
  | 'quiver'
  /** A standard with the sun on it. */
  | 'standard'
  /** A drawn blade in the other hand too. */
  | 'twin'
  /** Bottles and jars behind him on the carpet. */
  | 'wares'
  /** Smoke from the lamp with a hand of its own. */
  | 'helper'
  /** Two djinn at his back. */
  | 'court'
  /** Lanterns hung from the carpet's end. */
  | 'lanterns'
  /** His shadow stands up behind him. */
  | 'shadow'
  /** It is larger than he is, and it reaches. */
  | 'nightfall'
  /** From the waist down he is blowing sand. */
  | 'storm';

export interface SultanColours {
  readonly garb: string;
  readonly armour?: string;
  readonly hair?: string;
  readonly skin?: string;
  readonly headwear?: string;
  readonly legs?: string;
  readonly coat?: string;
  /** Glowing eyes and spells: turquoise unless named. */
  readonly light?: string;
}

export interface SultanUnit {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'rider' | 'runner' | 'warden' | 'priestess' | 'binder' | 'vizier' | 'djinn';
  readonly weapon: SultanWeapon | 'bow' | 'lamp' | 'hand';
  readonly style: 'melee' | 'shoot' | 'spell';
  readonly face: SultanFace;
  readonly beard?: SultanBeard;
  readonly gear?: SultanGear;
  readonly camel?: CamelTack;
  readonly cape?: boolean;
  readonly bulk?: number;
  readonly trinkets?: readonly SultanTrinket[];
  readonly colours: SultanColours;
}

const DEEPER = deeper([
  'klm',
  'hij',
  'ABCD',
  'PQRS',
  '123',
  'GHIJ',
  'efgn',
  'TUVX',
  'LMN',
  'wxy',
  'stuv',
  '5678',
  'KOq',
  'abc=',
  'Wzd',
  '0%&@',
  '$*^',
  '~!?=',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const GARB: Tones = ['P', 'Q', 'R'];
const FAR_GARB: Tones = ['Q', 'R', 'S'];
const ARMOUR: Tones = ['A', 'B', 'C'];
const LEGS: Tones = ['1', '2', '3'];
const FAR_LEGS: Tones = ['2', '3', '3'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const GOLD: Tones = ['G', 'H', 'I'];
const FAR_GOLD: Tones = ['H', 'I', 'J'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const WOOD: Tones = ['w', 'x', 'y'];
const LINEN: Tones = ['W', 'z', 'd'];
const NIGHT: Tones = ['$', '*', '^'];

const FIRE: Tones = ['K', 'O', 'q'];

function sultanKeys(unit: string, c: SultanColours): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    E: { ramp: 'white', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    r: { ramp: c.hair ?? 'hairDark', tone: 1 },
    ...group(c.skin ?? 'skinTan', 'klm'),
    ...group(c.hair ?? 'hairDark', 'hij'),
    ...group(c.armour ?? 'gold', 'ABCD'),
    ...group(c.garb, 'PQRS'),
    ...group(c.legs ?? 'linen', '123'),
    ...group('gold', 'GHIJ'),
    Y: { ramp: 'gold', tone: 0 },
    ...group(c.headwear ?? 'linen', 'efgn'),
    ...group('team', 'TUVX'),
    ...group('leather', 'LMN'),
    ...group('wood', 'wxy'),
    ...group('steel', 'stuv'),
    ...group('sand', '5678'),
    ...group('ember', 'KOq'),
    ...group(c.light ?? 'turquoise', 'abc'),
    ...group('linen', 'Wzd'),
    ...group(c.coat ?? 'camel', '0%&@'),
    ...group('night', '$*^'),
    ...signatureKeys(factionOf(unit), SPRITE_RAMPS),
  };
}

const BOW: Record<Beat, Hold> = {
  rest: { main: [12, 10], off: [-5, 12], angle: 20 },
  up: { main: [14, 4], off: [4, 6], angle: 6 },
  fwd: { main: [15, 2], off: [-1, 2], angle: 0, drawn: true },
  strike: { main: [15, 2], off: [-5, 3], angle: 0 },
};
const BLADES: Record<Beat, Hold> = {
  rest: { main: [14, 11], off: [-9, 12], angle: 62, offAngle: 240 },
  up: { main: [11, -5], off: [-9, 9], angle: -30, offAngle: 200 },
  fwd: { main: [16, 0], off: [-12, 6], angle: 50, offAngle: 250 },
  strike: { main: [16, 8], off: [-13, 2], angle: 106, offAngle: 286 },
};
const GUARD: Record<Beat, Hold> = {
  rest: { main: [17, 13], off: [-9, 12], angle: 22 },
  up: { main: [16, -3], off: [-9, 11], angle: -22 },
  fwd: { main: [19, 1], off: [-10, 11], angle: 54 },
  strike: { main: [18, 8], off: [-11, 11], angle: 100 },
};
const STAFF: Record<Beat, Hold> = {
  rest: { main: [18, 13], off: [-8, 13], angle: 3 },
  up: { main: [13, 5], off: [-14, 0], angle: 5 },
  fwd: { main: [14, 5], off: [-12, 7], angle: 42 },
  strike: { main: [15, 5], off: [-12, 9], angle: 62 },
};
const SEATED: Record<Beat, Hold> = {
  rest: { main: [14, 9], off: [-9, 12], angle: 0 },
  up: { main: [13, -5], off: [-12, 4], angle: 0 },
  fwd: { main: [16, 2], off: [-11, 8], angle: 0 },
  strike: { main: [18, 4], off: [-11, 9], angle: 0 },
};
const FISTS: Record<Beat, Hold> = {
  rest: { main: [16, 12], off: [-15, 11], angle: 0 },
  up: { main: [14, -7], off: [-16, 4], angle: 0 },
  fwd: { main: [19, 0], off: [-16, 6], angle: 0 },
  strike: { main: [23, 7], off: [-15, 3], angle: 0 },
};
const HOLDS: Record<SultanUnit['body'], Record<Beat, Hold>> = {
  rider: BOW,
  runner: BLADES,
  warden: GUARD,
  priestess: STAFF,
  binder: SEATED,
  vizier: STAFF,
  djinn: FISTS,
};

/** Everyone but the riders stands further into the frame, for all that flies behind them. */
const IN = 6;
/** The riders' frame, ground line and anchor. */
const RIDE = { w: 120, h: 102, floor: 96, anchor: { x: 48, y: 98 } } as const;

const bows = new Map<string, ReturnType<typeof bowPart>>();
function bowAt(long: number, angle: number, draw: Pt | null): ReturnType<typeof bowPart> {
  const id = `sbow${long}@${angle}:${draw?.join(',') ?? ''}`;
  let b = bows.get(id);
  if (!b) {
    b = bowPart(long, angle, id, draw);
    bows.set(id, b);
  }
  return b;
}

/** A storm of sand turning on its foot, from the ground up to `top`. */
function whirl(ink: Ink, x: number, top: number, floor: number, half: number, wave: number): void {
  for (let y = floor; y >= top; y--) {
    const t = (floor - y) / Math.max(1, floor - top);
    const r = lerp(half, half * 0.62, t) * (0.86 + 0.14 * Math.sin(y * 1.1 + wave * 2));
    const m = x + Math.sin(t * 4 + wave) * 1.6;
    for (let px = Math.round(m - r); px <= m + r; px++) {
      const u = (px - m) / r;
      const band = Math.sin(y * 0.85 + u * 2.2 + wave * 2);
      if (Math.abs(u) > 0.82 && band < -0.1) continue;
      ink.set(px, y, '5678'.charAt(Math.max(0, Math.min(3, Math.round(1 + u * 1.1 - band * 0.9)))));
    }
  }
  // Grit thrown wide of it.
  for (let i = 0; i < 9; i++) {
    const a = wave + i * 0.7;
    ink.set(x + Math.cos(a) * (half + 3), lerp(floor - 1, top, i / 9) + Math.sin(a) * 1.4, i % 2 ? '5' : '6');
  }
}

/** A cloth flying from a point: `long`, `wide`, more level the harder it `flow`s. */
function streamer(
  ink: Ink,
  from: Pt,
  long: number,
  wide: number,
  wave: number,
  flow: number,
  tones: string,
): void {
  let [x, y] = from;
  for (let i = 0; i < long * 2; i++) {
    const t = i / (long * 2);
    const fall = lerp(0.8, 0.05, Math.min(1, flow / 3)) * (0.35 + t);
    x -= 0.5;
    y += fall * 0.5 + Math.cos(t * 7 - wave * 1.2) * 0.3;
    const half = wide * (0.55 + t * 0.6);
    for (let v = -half; v <= half; v += 0.5) {
      const fold = Math.sin(t * 9 - wave * 1.2 + v * 0.3);
      const end = t > 0.93;
      // A swallow's tail.
      if (t > 0.86 && Math.abs(v) < (t - 0.86) * half * 7) continue;
      ink.set(
        x,
        y + v,
        end ? 'G' : tones.charAt(Math.max(0, Math.min(3, Math.round(1.1 - fold + (v / half) * 0.7)))),
      );
    }
  }
}

function sultanHead(ink: Ink, k: Pick<SultanUnit, 'face' | 'beard' | 'gear'>, x: number, y: number): void {
  ink.stamp(SULTAN_FACES[k.face], x, y);
  if (k.beard) {
    const b = SULTAN_BEARDS[k.beard];
    ink.stamp(b.rows, x + b.at[0], y + b.at[1]);
  }
  if (k.gear) {
    const g = SULTAN_GEAR[k.gear];
    ink.stamp(g.rows, x + g.at[0], y + g.at[1]);
  }
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly floor: number;
  private readonly w: number;
  private readonly h: number;

  constructor(private readonly k: SultanUnit) {
    const ride = k.body === 'rider';
    this.floor = ride ? RIDE.floor : FLOOR;
    this.w = ride ? RIDE.w : W;
    this.h = ride ? RIDE.h : H;
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      { id: 'arrow', rows: ARROW.map((r) => r.replaceAll('k', 'G').replaceAll('m', 'T')) },
      SIGNATURE_PARTS['sig_sultan_sash'] as SpritePart,
    ])
      this.parts.set(p.id, p);
  }

  private has(t: SultanTrinket): boolean {
    return this.k.trinkets?.includes(t) ?? false;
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
      const id = `p${this.seen.size}`;
      body = this.k.body === 'djinn' ? this.spirit(p, id) : this.body(p, id);
      this.seen.set(key, body);
    }
    const ride = this.k.body === 'rider';
    return [
      ...body,
      ...fx.map((f) =>
        ride
          ? { ...f, x: f.x + (f.part === 'arrow' ? 20 : 22), y: f.y + (f.part === 'arrow' ? -10 : 24) }
          : { ...f, x: f.x + IN },
      ),
    ];
  }

  // ---------- the djinn ----------

  private spirit(p: Pose, id: string): SpritePlacement[] {
    const { star } = this.k;
    const size = [0, 0.86, 1, 1.12][star] as number;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const sink = Math.min(10, p.sink ?? 0);
    const ink = new Ink(W, H, FLOOR);
    const base = 27 + IN + (p.dx ?? 0);
    const chest: Pt = [base + (p.lean ?? 0) + flow, [0, 38, 37, 37][star]! + sink];
    const tip: Pt = [star === 2 ? base + 8 : base - 6 - flow * 2.5, star === 2 ? FLOOR - 7 : FLOOR];
    const off = p.off ?? [-15, 11];
    const far = add(chest, [p.main[0] * size, p.main[1]]);
    const near = add(chest, [off[0] * size, off[1]]);
    const sway = Math.sin(wave) * 1.4;
    if (star === 2) ink.stamp(LAMP, base - 5, FLOOR - 8);
    if (star === 3) {
      // Sand and sparks climb with the smoke.
      whirl(ink, base - 3, FLOOR - 9, FLOOR, 10, wave);
      for (let i = 0; i < 8; i++) {
        const t = (i * 0.29 + wave / 6.28) % 1;
        ink.set(base - 16 + ((i * 13) % 34), FLOOR - 6 - t * 30, i % 2 ? 'K' : 'O');
      }
    }
    drawSpirit(ink, {
      chest,
      tip,
      size,
      star,
      wave,
      ...(p.head ? { head: p.head } : {}),
      hands:
        star === 3 ? [far, near, add(chest, [21, -3 + sway]), add(chest, [-20, -5 - sway])] : [far, near],
      sash: true,
    });
    // Gold edges, so the sash reads against skin of its own colour.
    ink.limb([chest[0] + 4.6, chest[1] + 5.4], [chest[0] - 3, chest[1] + 13], 3.2, GOLD);
    if (star === 3)
      // A flame in each raised palm.
      for (const [x, y] of [
        [21, -3 + sway],
        [-20, -5 - sway],
      ] as const)
        for (let i = -1; i <= 1; i++)
          ink.limb(
            [chest[0] + x + i * 1.5, chest[1] + y - 3],
            [chest[0] + x + i, chest[1] + y - 6 - (i ? 0 : 2) - Math.sin(wave * 2 + i)],
            1,
            FIRE,
          );
    return [
      ...this.add(ink, `${id}u`),
      at('sig_sultan_sash', Math.round(chest[0]) - 6, Math.round(chest[1]) + 4),
    ];
  }

  // ---------- everyone else ----------

  /** What rises, hangs or flies behind him. */
  private behind(ink: Ink, p: Pose, chest: Pt, hip: Pt, wide: number): void {
    const { k } = this;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const [cx, cy] = chest;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    if (k.body === 'priestess') this.halo(ink, [cx + (p.head?.[0] ?? 0), cy - 5 + (p.head?.[1] ?? 0)], wave);
    // The shadow keeps its place when he is thrown back.
    const stands = Math.max(cx, 25 + IN);
    if (this.has('shadow')) this.shadow(ink, [stands - 15, cy - 1], wave, 1);
    if (this.has('nightfall')) this.shadow(ink, [stands - 7, cy - 4], wave, 2);
    if (this.has('court'))
      for (const [side, y] of [
        [-1, -4],
        [1, -5],
      ] as const) {
        const c: Pt = [cx + side * 16 - 1, cy + y + Math.sin(wave + side) * 1.2];
        drawSpirit(ink, {
          chest: c,
          tip: [hip[0] + side * 3, hip[1] + 1],
          size: 0.62,
          star: 1,
          wave: wave + side,
          hands: [
            [c[0] + 9, c[1] + (side > 0 ? -5 : 7)],
            [c[0] - 9, c[1] + (side < 0 ? -5 : 7)],
          ],
          sash: false,
        });
      }
    if (this.has('helper')) {
      // An arm of smoke out of the lamp, a fist at the end of it.
      const top: Pt = [cx - 15, cy - 9 + Math.sin(wave) * 1.5];
      smoke(ink, [hip[0] - 14, hip[1] + 2], [cx - 16, cy - 2], 5, wave);
      ink.limb([cx - 16, cy], top, 4, ['a', 'b', 'c']);
      ink.limb([top[0] - 4, top[1] + 1], [top[0] + 4, top[1] + 1], 1.5, GOLD);
      ink.blob(top[0], top[1] - 4, 5, 4.4, ['a', 'b', 'c']);
      for (let i = 0; i < 4; i++)
        ink.limb(
          [top[0] - 4 + i * 2.6, top[1] - 7],
          [top[0] - 4 + i * 2.6, top[1] - 10 + (i % 3 ? 0 : 1)],
          1.1,
          ['a', 'b', 'c'],
        );
      ink.limb([top[0] + 4, top[1] - 4], [top[0] + 7, top[1] - 7], 1.2, ['a', 'b', 'c']);
    }
    if (this.has('wares')) {
      for (const [x, y, t] of [
        [-17, 0, ['a', 'b', 'c']],
        [-11, -1, FIRE],
      ] as const) {
        const [bx, by] = [hip[0] + x, hip[1] + y];
        ink.blob(bx, by, 3.6, 4.4, t);
        ink.limb([bx, by - 4], [bx, by - 8], 1.2, t);
        ink.limb([bx - 1, by - 9], [bx + 1, by - 9], 1, LEATHER);
        ink.set(bx - 1.6, by - 2, 'W');
      }
    }
    if (this.has('standard')) {
      const foot: Pt = [cx - 9, hip[1] + 4];
      const top: Pt = [cx - 19 - (p.lean ?? 0) * 0.4, 16];
      ink.limb(foot, top, 0.8, WOOD);
      ink.blob(top[0], top[1] - 2.6, 3.2, 3.2, GOLD);
      ink.blob(top[0], top[1] - 2.6, 1.6, 1.6, FIRE);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ink.set(top[0] + Math.cos(a) * 4.6, top[1] - 2.6 + Math.sin(a) * 4.6, 'G');
      }
      streamer(ink, [top[0] - 1, top[1] + 9], 17, 5, wave, 2.4 + flow, 'TUVX');
    }
    if (this.has('quiver')) {
      const [a, b]: [Pt, Pt] = [
        [cx - 9, cy],
        [cx - 3, cy + 13],
      ];
      for (const [x, y] of [
        [-14, -6],
        [-11, -8],
        [-8, -7],
      ] as const) {
        ink.limb(a, [cx + x, cy + y], 0.5, WOOD);
        ink.stamp(['WW', 'Wz', 'zd'], cx + x - 1, cy + y - 1);
      }
      ink.limb(a, b, 3, LEATHER);
      ink.limb([a[0] - 2.6, a[1] + 1.4], [a[0] + 2.8, a[1] - 0.6], 0.9, GOLD);
    }
    if (k.body === 'runner') {
      const neck: Pt = [cx - 4, cy - 0.5];
      streamer(
        ink,
        [neck[0], neck[1] + 2],
        [0, 18, 20, 20][k.star] as number,
        2.8,
        wave + 1.6,
        flow + 1,
        'UVXX',
      );
      streamer(ink, neck, [0, 22, 24, 24][k.star] as number, 3.6, wave, flow + 1.4, 'TUVX');
    }
    if (k.cape) {
      const seated = k.body === 'rider';
      const hem = seated ? hip[1] + 11 : this.floor - 1 - flow * 1.4;
      const out = k.body === 'warden' ? 7 + k.star : 5;
      ink.pleats(
        cy,
        hem,
        (t) => [
          cx - wide - 1 - t * out - flow * 3.4 * t + sway(t),
          cx + wide - 1 + (seated ? -t * 4 : t) - flow * 3.4 * t + sway(t),
        ],
        k.body === 'vizier' && k.star > 1 ? 'UVXX' : 'TUVX',
        wave,
      );
      for (let px = 2; px < this.w - 2; px++) {
        const y = Math.round(hem);
        if ('TUVX'.includes(ink.get(px, y) || '-') && Math.abs(px - cx) < 40) {
          ink.set(px, y, 'H');
          ink.set(px, y - 1, 'G');
        }
      }
    }
    if (k.body === 'vizier') {
      // The collar, a fan of stiff cloth from ear to ear.
      const r = 9 + k.star * 1.6;
      for (let a = -205; a <= 25; a += 2.4) {
        const rad = (a * Math.PI) / 180;
        for (let d = 3; d <= r; d += 0.5) {
          const rib = Math.round((a + 205) / 2.4) % 8 === 0;
          ink.set(
            cx + Math.cos(rad) * d * 1.05,
            cy + 1 + Math.sin(rad) * d,
            d > r - 1.2 ? (a < -90 ? 'G' : 'H') : rib ? 'I' : a < -90 ? 'Q' : 'R',
          );
        }
      }
    }
  }

  /** The sun behind a priestess: a disc, a disc with rays, then noon itself. */
  private halo(ink: Ink, [x, y]: Pt, wave: number): void {
    const { star } = this.k;
    const r = [0, 11, 10.8, 12][star] as number;
    const long = [0, 0, 4.2, 5][star] as number;
    const rays = star === 3 ? 12 : 9;
    for (let v = -18; v <= 18; v++)
      for (let u = -18; u <= 18; u++) {
        const d = Math.hypot(u, v);
        if (d > r) {
          if (!long || d > r + long) continue;
          const a = Math.atan2(v, u) + Math.sin(wave) * 0.12;
          const beam = Math.cos(a * rays);
          if (beam > 0.1 + ((d - r) / long) * 0.8)
            ink.set(x + u, y + v, star === 3 ? (d > r + 3 ? 'O' : 'K') : u + v < 0 ? 'G' : 'H');
          continue;
        }
        const rim = d > r - 1.4;
        const ring = star > 1 && d > r - 3.6 && d < r - 2.4;
        ink.set(
          x + u,
          y + v,
          rim
            ? u + v < 0
              ? 'G'
              : 'H'
            : ring
              ? 'O'
              : star === 1
                ? u + v < -3
                  ? 'G'
                  : 'H'
                : u + v < 0
                  ? 'Y'
                  : 'K',
        );
      }
  }

  /** The vizier's shadow, standing where no light would throw it. */
  private shadow(ink: Ink, [x, y]: Pt, wave: number, size: 1 | 2): void {
    const big = size === 2;
    const s = big ? 1.5 : 1;
    const lean = Math.sin(wave) * 1.2;
    const half = (t: number): number =>
      (big ? lerp(13, 21, t) : lerp(6, 9, t)) * (0.94 + 0.06 * Math.sin(t * 20 + wave * 2));
    for (let py = Math.round(y); py <= FLOOR - 1; py++) {
      const t = (py - y) / (FLOOR - y);
      const h = half(t);
      for (let u = -h; u <= h; u++) {
        // Its hem comes apart.
        if (t > 0.8 && scatter(Math.floor((u + 40) / 2) * 13) < (t - 0.8) * 4) continue;
        ink.set(x + u + lean * (1 - t), py, u < -h * 0.5 ? '$' : u > h * 0.7 ? '^' : '*');
      }
    }
    const [hx, hy] = [x + lean - (big ? 10 : 1), y - (big ? 7 : 6)];
    ink.blob(hx, hy, 5.4 * s, 6 * s, NIGHT);
    // A hat like his, or horns.
    if (big)
      for (const side of [-1, 1]) ink.limb([hx + side * 5, hy - 5], [hx + side * 9, hy - 9], 1.6, NIGHT);
    else ink.limb([hx, hy - 4], [hx - 1, hy - 9], 2.4, NIGHT);
    for (const side of [-1, 1]) {
      const e: Pt = [hx + side * 2.4 * s + 1, hy - 0.5];
      ink.limb([e[0] - 1, e[1] - side * -0.6], [e[0] + 1, e[1]], big ? 1 : 0.6, ['W', 'a', 'a']);
    }
    // Its fingers.
    const claw = (from: Pt, to: Pt): void => {
      ink.limb(from, to, 2 * s, NIGHT);
      for (const [fx, fy] of [
        [4, -3],
        [5, 0],
        [4, 3],
      ] as const)
        ink.limb(to, [to[0] + fx * Math.sign(to[0] - from[0]), to[1] + fy], 0.8, NIGHT);
    };
    if (big) {
      claw([x - 11, y + 8], [x - 16, y + 17 + lean]);
      claw([x + 14, y + 6], [x + 28, y + 14 - lean]);
    }
  }

  /** The carpet, rippling, tassels at both ends. */
  private carpet(ink: Ink, x: number, y: number, wave: number, flow: number): void {
    const half = [0, 21, 23, 25][this.k.star] as number;
    const lift = (u: number): number =>
      Math.sin(u * 0.17 - wave) * (1 + flow * 0.3) -
      Math.max(0, u - half + 7) ** 1.5 * 0.42 -
      Math.max(0, -u - half + 5) * 0.4;
    for (let u = -half; u <= half; u++) {
      const top = y + lift(u);
      for (let v = 0; v < 8; v++) {
        const rim = v === 0 || v >= 6 || Math.abs(u) > half - 2;
        const woven = Math.abs(((((u + 60) % 10) + 10) % 10) - 5) + Math.abs(v - 3) < 2.4;
        const fold = Math.cos(u * 0.17 - wave);
        ink.set(
          x + u + v * 0.3,
          top + v,
          v === 7
            ? u % 2
              ? 'I'
              : 'J'
            : rim
              ? fold > 0
                ? 'G'
                : 'H'
              : woven
                ? v === 3
                  ? 'K'
                  : 'G'
                : 'TUVX'.charAt(Math.max(0, Math.min(3, Math.round(1.2 - fold + (v - 3) * 0.2)))),
        );
      }
    }
    for (const side of [-1, 1])
      for (let v = 0; v < 7; v += 2) {
        const from: Pt = [x + side * half + v * 0.3, y + lift(side * half) + v];
        ink.limb(from, [from[0] + side * 3 - flow, from[1] + 1.6 + Math.sin(wave + v)], 0.6, GOLD);
      }
    // Long tassels down to the sand under it.
    for (const u of [-half + 3, -7, 8, half - 8]) {
      const from: Pt = [x + u, y + lift(u) + 7];
      const reach = Math.max(1, FLOOR - from[1]);
      ink.limb(from, [from[0] - flow, from[1] + reach], 0.6, GOLD);
      ink.limb(
        [from[0] - flow * 0.8, from[1] + reach * 0.6],
        [from[0] - flow, from[1] + reach],
        1.3,
        FAR_GOLD,
      );
    }
    if (this.has('lanterns'))
      for (const u of [-half + 2, half - 3]) {
        const l: Pt = [x + u + Math.sin(wave) * 0.6, y + lift(u) - 9];
        ink.limb([x + u, y + lift(u)], [l[0], l[1] - 3], 0.6, WOOD);
        ink.blob(l[0], l[1], 2.8, 3.4, FIRE);
        ink.limb([l[0] - 1.6, l[1] - 3], [l[0] + 1.6, l[1] - 3], 0.8, GOLD);
        ink.limb([l[0] - 1.6, l[1] + 3], [l[0] + 1.6, l[1] + 3], 0.8, GOLD);
      }
  }

  private body(p: Pose, id: string): SpritePlacement[] {
    const { k } = this;
    const { body, star } = k;
    const bulk = k.bulk ?? 0;
    const wave = p.wave ?? 0;
    const flow = p.flow ?? 0;
    const dx = p.dx ?? 0;
    const sink = p.sink ?? 0;
    const lean = p.lean ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.5 + wave) * t;
    const under = new Ink(this.w, this.h, this.floor);
    const over = new Ink(this.w, this.h, this.floor);
    const rider = body === 'rider';
    const storm = this.has('storm');
    const robed = body === 'priestess' || body === 'vizier';

    const hip: Pt = rider
      ? [CAMEL_SEAT[0] + dx * 0.5, CAMEL_SEAT[1] + camelDrop(p)]
      : body === 'binder'
        ? [28 + IN + dx, Math.min(60, 57 + sink)]
        : body === 'warden'
          ? [25 + IN + dx, 53 + sink]
          : [25 + IN + dx, (body === 'runner' ? 55 : 53) + sink];
    const stoop = body === 'runner' ? 4 : 0;
    const back = { rider: 14, runner: 12, warden: 15, priestess: 15, binder: 13, vizier: 14, djinn: 0 }[body];
    const chest: Pt = [hip[0] + lean + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const wide =
      { rider: 6.6, runner: 6, warden: 8.6, priestess: 6.4, binder: 7.4, vizier: 6.2, djinn: 0 }[body] + bulk;
    const waist =
      { rider: 5.6, runner: 4.8, warden: 7.4, priestess: 4, binder: 8, vizier: 5.4, djinn: 0 }[body] + bulk;
    const drop = body === 'priestess' ? 3.6 : 2.4;
    const nearSh: Pt = [chest[0] - wide + 1, chest[1] + drop];
    const farSh: Pt = [chest[0] + wide - 1, chest[1] + drop];
    const cx = Math.round(chest[0]);
    const cy = Math.round(chest[1]);
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-8, 12]);

    if (rider)
      drawCamel(
        under,
        p,
        k.camel ?? 'blanket',
        p.drawn ? [hip[0] + 6, hip[1] - 2] : [offHand[0] + 4, hip[1] - 2],
      );
    if (body === 'binder') this.carpet(under, hip[0] - 1, hip[1] + 4, wave, flow);
    this.behind(under, p, chest, hip, wide);

    // ---- what he stands on ----
    const feet: readonly (readonly [Pt, Pt, boolean])[] = [
      [
        add(hip, [3 + bulk * 0.4, 0]),
        add([30 + IN + dx + (body === 'runner' ? 4 : 1), FLOOR - 1], p.far ?? [0, 0]),
        true,
      ],
      [
        add(hip, [-3 - bulk * 0.4, 0]),
        add([19 + IN + dx - (body === 'runner' ? 3 : 1), FLOOR - 1], p.near ?? [0, 0]),
        false,
      ],
    ];
    const slipper = (f: Pt, far: boolean, t: Tones): void => {
      under.limb([f[0] - 1.6, f[1] - 0.8], [f[0] + 3.6, f[1] - 0.6], 1.7, t);
      // The toe curls back on itself.
      under.limb([f[0] + 4.6, f[1] - 1], [f[0] + 5.4, f[1] - 3.4], 0.7, far ? FAR_GOLD : GOLD);
    };
    if (rider) {
      const heel: Pt = [hip[0] + 8, hip[1] + 15 + Math.min(0, flow ? -1 : 0)];
      const knee = joint(add(hip, [0, 1]), heel, 9, 9, -1);
      under.limb(add(hip, [0, 1]), knee, 3.6, LEGS);
      under.limb(knee, heel, 3, LEGS);
      under.limb([heel[0], heel[1] - 3], heel, 2.4, LEATHER);
      under.limb(heel, [heel[0] + 4, heel[1] + 0.6], 1.6, LEATHER);
      under.limb([heel[0] + 5, heel[1]], [heel[0] + 5.6, heel[1] - 2.2], 0.7, GOLD);
      // The saddle's two horns.
      under.limb([hip[0] - 8, hip[1] + 2], [hip[0] - 9, hip[1] - 4], 1.2, WOOD);
      under.limb([hip[0] + 8, hip[1] + 2], [hip[0] + 9.4, hip[1] - 4], 1.2, WOOD);
      under.blob(hip[0] + 9.6, hip[1] - 5, 1.4, 1.4, GOLD);
    } else if (storm) {
      whirl(under, hip[0] - flow * 1.5, hip[1] - 1, FLOOR, body === 'warden' ? 14 : 11, wave);
      // A loincloth over the storm.
      under.pleats(
        hip[1],
        hip[1] + 11,
        (t) => [hip[0] - 4 - t * 2 - flow * 2 * t + sway(t), hip[0] + 5 + t - flow * 2 * t + sway(t)],
        'TUVX',
        wave,
      );
      under.limb([hip[0] - 5 - flow * 2, hip[1] + 11], [hip[0] + 5 - flow * 2, hip[1] + 11], 0.7, GOLD);
    } else if (body === 'runner') {
      for (const [from, foot, far] of feet) {
        const knee = joint(from, foot, 8.4, 8.4, -1);
        under.limb(from, knee, 3, far ? FAR_LEGS : LEGS);
        // Bound from ankle to knee.
        under.limb(knee, [foot[0], foot[1] - 2], 2, far ? ['z', 'd', 'd'] : LINEN);
        for (const f of [0.25, 0.55, 0.85]) {
          const m: Pt = [lerp(knee[0], foot[0], f), lerp(knee[1], foot[1], f)];
          under.limb([m[0] - 2, m[1] + 1], [m[0] + 2, m[1] - 1], 0.4, ['d', 'd', 'd']);
        }
        slipper(foot, far, far ? FAR_LEATHER : LEATHER);
      }
    } else if (body === 'warden') {
      // Trousers a man could sleep in, gathered in gold at the ankle.
      for (const [from, foot, far] of feet) {
        const t = far ? FAR_TEAM : TEAM;
        const ankle: Pt = [foot[0], foot[1] - 4];
        const knee: Pt = [lerp(from[0], ankle[0], 0.6) + (far ? 1.6 : -1.6), lerp(from[1], ankle[1], 0.55)];
        slipper(foot, far, far ? FAR_GOLD : GOLD);
        under.limb([foot[0], foot[1] - 5], [foot[0], foot[1] - 2.6], 1.8, far ? FAR_SKIN : SKIN);
        under.limb(from, knee, 5 + bulk * 0.3, t);
        under.limb(knee, [ankle[0], ankle[1] - 2], 4.8, t);
        for (const o of [-2, 1])
          under.limb(
            [knee[0] + o, knee[1] - 2],
            [ankle[0] + o * 0.5, ankle[1] - 1],
            0.4,
            far ? ['X', 'X', 'X'] : ['V', 'V', 'V'],
          );
        under.limb(
          [ankle[0] - 2.4, ankle[1] + 0.4],
          [ankle[0] + 2.4, ankle[1] + 0.4],
          0.8,
          far ? FAR_GOLD : GOLD,
        );
      }
    } else if (robed) {
      const flare = body === 'priestess' ? 4.6 : 3.4;
      const spread = Math.max(0, ((p.far?.[0] ?? 0) - (p.near?.[0] ?? 0)) / 2);
      const edges = (t: number): Pt => {
        const m = hip[0] - flow * t * 2.4 + sway(t) * 0.8;
        const h = waist + (body === 'priestess' ? Math.sin(t * 2.2) * 1.8 : 0) + t ** 1.6 * (flare + spread);
        return [m - h, m + h - 1];
      };
      for (const [, f, far] of feet) under.limb([f[0], FLOOR], [f[0] + 3, FLOOR], 1.2, far ? FAR_GOLD : GOLD);
      under.pleats(hip[1] - 1, FLOOR - 1, edges, 'PQRS', wave);
      const [l, r] = edges(1).map(Math.round) as [number, number];
      for (let x = l; x <= r; x++) {
        under.set(x, FLOOR - 1, x < hip[0] ? 'G' : 'H');
        if (star > 1) under.set(x, FLOOR - 3, x % 3 ? 'H' : 'K');
      }
      if (star === 3 && body === 'vizier')
        // The night sky is woven into it.
        for (let i = 0; i < 12; i++)
          under.set(hip[0] - 6 + ((i * 5) % 13), hip[1] + 2 + ((i * 7) % 13), i % 3 ? 'a' : 'W');
      // A panel down the front.
      const panel = (t: number): Pt => {
        const [a, b] = edges(t);
        const m = (a + b) / 2 + 1.4;
        return [m - 2 - t * 1.4, m + 2 + t * 1.4];
      };
      under.pleats(hip[1] + 1, FLOOR - 1, panel, 'TUVX', wave);
      const [pl, pr] = panel(1).map(Math.round) as [number, number];
      for (let x = pl; x <= pr; x++) under.set(x, FLOOR - 1, 'K');
    } else if (body === 'binder') {
      // Knees out, slippers crossed.
      const y = hip[1] + 2;
      under.limb([hip[0] + 2, y - 2], [hip[0] + 12, y], 3.6, FAR_LEGS);
      under.limb([hip[0] - 2, y - 2], [hip[0] - 12, y], 3.6, LEGS);
      under.limb([hip[0] - 12, y + 1], [hip[0] + 4, y + 2.6], 2.6, LEGS);
      under.limb([hip[0] + 5, y + 2.6], [hip[0] + 9, y + 2], 1.8, GOLD);
      under.limb([hip[0] + 10, y + 1.4], [hip[0] + 11, y - 1], 0.7, GOLD);
    }

    // ---- the trunk ----
    const bare = body === 'warden' && star === 1;
    const flank = (t: number): Pt => {
      const m = lerp(chest[0], hip[0], t);
      const h =
        lerp(wide, waist, body === 'binder' ? t : t ** 0.8) +
        (body === 'binder' ? Math.sin(t * 2.8) * 1.6 : 0);
      return [m - h, m + h - 1];
    };
    under.form(cy, hip[1] + 1, flank, bare ? SKIN : body === 'warden' && star > 1 ? ARMOUR : GARB);
    if (bare) {
      under.blob(cx - 4, cy + 4, 4.6, 3.6, ['k', 'k', 'l']);
      under.blob(cx + 4, cy + 4, 4.2, 3.6, ['k', 'l', 'm']);
      for (let x = -7; x <= 6; x++) under.set(cx + x, cy + 8 - (Math.abs(x) > 5 ? 1 : 0), 'm');
      for (const y of [10, 12]) for (const x of [-2, 2]) under.set(cx + x, cy + y, 'm');
    } else if (body === 'warden') {
      // Gilt scales, row over row.
      for (let y = cy + 1; y < hip[1]; y++) {
        const [l, r] = flank((y - cy) / (hip[1] - cy)).map(Math.round) as [number, number];
        for (let x = l; x <= r; x++) {
          const row = Math.floor((y - cy) / 3);
          const u = (x - l + (row % 2) * 2) % 4;
          if ((y - cy) % 3 === 2 || u === 0)
            under.set(x, y, (y - cy) % 3 === 2 && u !== 0 ? 'B' : x > cx + 3 ? 'D' : 'C');
        }
      }
    } else if (!robed && body !== 'binder') {
      // A tunic's skirt, and its opening.
      const skirt = rider ? 5 : 6;
      if (!storm)
        under.pleats(
          hip[1],
          hip[1] + skirt,
          (t) => [hip[0] - waist - t * 2.6 - flow * t * 1.6, hip[0] + waist - 1 + t * 2.6 - flow * t],
          'PQRS',
          wave,
        );
      under.limb([cx + 2, cy + 1], [cx + 1, cy + 7], 0.7, ['5', '6', '7']);
    } else if (body === 'binder') {
      // An open coat over a round belly.
      under.limb([cx + 1, cy + 3], [hip[0] + 1, hip[1] - 2], 3.6, LINEN);
      for (const y of [4, 7, 10]) under.set(cx + 1, cy + y, 'G');
    }
    // The belt or waistcloth.
    if (!storm || body === 'warden') {
      const y = hip[1] - 0.6;
      under.limb(
        [hip[0] - waist + 0.4, y],
        [hip[0] + waist - 1.4, y],
        body === 'warden' ? 2.3 : 1.5,
        star === 1 ? LINEN : GOLD,
      );
      if (star > 1) under.blob(hip[0] + 1, y, 2, 2, ['K', 'O', 'O']);
    }

    // ---- the sash, then everything over it ----
    const sash = SIGNATURE_PARTS['sig_sultan_sash']?.rows ?? [];
    const [sx, sy] = [cx - 5, cy + 1];
    const beneath = (x: number, y: number): string => {
      const mark = sash[y - sy]?.[x - sx];
      return over.get(x, y) || (mark && mark !== '.' ? mark : under.get(x, y));
    };
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);

    const arm = (ink: Ink, from: Pt, to: Pt, far: boolean): void => {
      // A bent arm is seen partly from the front, so it reads shorter than a straight one.
      const reach = Math.min(
        body === 'warden' ? 9.4 : 8.7,
        Math.max(6.2, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1),
      );
      const elbow = joint(from, to, reach, reach, 1);
      const wrist = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
      const skin = far ? FAR_SKIN : SKIN;
      const gold = far ? FAR_GOLD : GOLD;
      if (body === 'warden' || body === 'priestess') {
        const thick = body === 'warden' ? 3 + bulk * 0.35 : 1.7;
        ink.limb(from, elbow, thick, skin);
        ink.limb(elbow, to, thick - 0.4, skin);
        if (body === 'warden' && star > 1)
          ink.limb(
            from,
            [lerp(from[0], elbow[0], 0.5), lerp(from[1], elbow[1], 0.5)],
            thick + 0.5,
            far ? ['B', 'C', 'D'] : ARMOUR,
          );
        const mid: Pt = [lerp(from[0], elbow[0], 0.75), lerp(from[1], elbow[1], 0.75)];
        ink.limb(mid, mid, thick + 0.5, gold);
        ink.limb(wrist(body === 'warden' ? 0.35 : 0.6), wrist(0.8), thick + 0.2, gold);
      } else if (robed) {
        // Sleeves that hang to the knee.
        const cloth = far ? FAR_GARB : GARB;
        ink.limb(from, elbow, 2.7, cloth);
        ink.limb(elbow, wrist(0.85), 2.8, cloth);
        const w = wrist(0.8);
        const drop = 8 + star;
        for (let i = 0; i <= drop; i++) {
          const t = i / drop;
          ink.limb(
            [w[0] - 3.4 + t * 1.5 - flow * t, w[1] + i],
            [w[0] + 1.6 - t * 2 - flow * t, w[1] + i],
            0.6,
            i === drop ? gold : cloth,
          );
        }
      } else {
        const cloth = far ? FAR_GARB : GARB;
        ink.limb(from, elbow, body === 'binder' ? 3 : 2.5, cloth);
        ink.limb(elbow, to, 2, cloth);
        ink.limb(
          wrist(0.35),
          wrist(0.8),
          2.2,
          body === 'binder' || star > 1 ? gold : far ? ['z', 'd', 'd'] : LINEN,
        );
      }
    };
    const fist = (ink: Ink, h: Pt, far: boolean): void => {
      const t = far ? FAR_SKIN : SKIN;
      if (body === 'warden') ink.blob(h[0], h[1], 2.4, 2.4, t);
      else
        ink.stamp(
          [`${t[0]}${t[0]}${t[1]}`, `${t[0]}${t[1]}${t[2]}`, `${t[1]}${t[2]}${t[2]}`],
          Math.round(h[0]) - 1,
          Math.round(h[1]) - 1,
        );
    };
    const wield = (ink: Ink): void => {
      const [x, y] = [Math.round(hand[0]), Math.round(hand[1])];
      if (k.weapon === 'lamp') {
        ink.stamp(HAND_LAMP, x - 1, y - 6);
        // A thread of smoke from its spout.
        for (let i = 0; i < 9; i++)
          ink.limb(
            [x + 9 + Math.sin(i * 0.8 + wave) * 1.6, y - 7 - i],
            [x + 9 + Math.sin(i * 0.8 + wave) * 1.6, y - 7 - i],
            0.6 + i * 0.12,
            ['a', 'b', 'b'],
          );
        return;
      }
      if (k.weapon === 'hand') {
        for (const [i, [u, v]] of (
          [
            [0, -5],
            [3, -4],
            [-3, -4],
            [0, -7],
          ] as const
        ).entries())
          ink.set(x + u + Math.sin(wave + i), y + v, i % 2 ? 'a' : 'W');
        return;
      }
      const w =
        k.weapon === 'bow'
          ? bowAt(
              [0, 30, 33, 38][star] as number,
              p.angle,
              p.drawn ? [offHand[0] - hand[0], offHand[1] - hand[1]] : null,
            )
          : weaponAt(k.weapon, p.angle, null);
      ink.stamp(w.part.rows, x - w.grip[0], y - w.grip[1]);
    };

    if (p.main[0] < 9) {
      arm(under, farSh, hand, true);
      wield(under);
      fist(under, hand, true);
    } else
      raise(1, (ink) => {
        if (k.weapon !== 'lamp') wield(ink);
        arm(ink, farSh, hand, true);
        if (k.weapon === 'lamp') wield(ink);
        fist(ink, hand, true);
      });

    if (body === 'priestess')
      raise(1, (ink) => {
        // A broad collar in rings.
        for (let i = -6; i <= 6; i++)
          for (let r = 0; r < 4; r++)
            ink.set(
              cx + i * (0.7 + r * 0.12),
              cy - 1 + r + Math.max(0, 2 - (i * i) / 14),
              ['G', 'b', 'H', 'G'][r] as string,
            );
      });
    if (body === 'warden' && star > 1)
      raise(1, (ink) => {
        for (const [s, far] of [
          [farSh, true],
          [nearSh, false],
        ] as const) {
          const o = far ? 1.4 : -1.4;
          ink.blob(s[0] + o, s[1] - 1, 5, 3.8, far ? ['B', 'C', 'D'] : ARMOUR);
          ink.limb([s[0] + o - 3.6, s[1] + 1.6], [s[0] + o + 3.6, s[1] + 1.6], 0.6, ['K', 'O', 'O']);
        }
      });

    // ---- the head ----
    const [hx, hy] = p.head ?? [0, 0];
    const headX = cx - 5 + hx + (stoop ? 2 : 0);
    const headY = cy - 10 + hy + (stoop ? 2 : 0);
    if (body === 'warden' && storm)
      raise(1, (ink) => {
        // A mane of flying sand.
        for (let i = 0; i < 17; i++) {
          const a = (i / 17) * Math.PI * 2;
          const root: Pt = [headX + 5 + Math.cos(a) * 5, headY + 5 + Math.sin(a) * 5];
          const r = 9.5 + Math.sin(i * 2.4 + wave) * 1.6;
          ink.limb(
            root,
            [headX + 5 + Math.cos(a) * r - 1.5 - flow, headY + 4.6 + Math.sin(a) * r],
            1.7,
            i % 3 ? ['6', '6', '7'] : ['5', '6', '7'],
          );
        }
      });
    raise(2, (ink) => {
      ink.limb([cx, cy + 1], [headX + 5, headY + 8], body === 'warden' ? 3.4 : 2, FAR_SKIN);
      sultanHead(ink, k, headX, headY);
    });

    // ---- the near arm, and what it holds ----
    raise(1, (ink) => {
      if (this.has('twin')) {
        const w = weaponAt(k.weapon as SultanWeapon, p.offAngle ?? 236, null);
        ink.stamp(w.part.rows, Math.round(offHand[0]) - w.grip[0], Math.round(offHand[1]) - w.grip[1]);
      }
      arm(ink, nearSh, offHand, false);
      if (body !== 'warden') fist(ink, offHand, false);
    });
    if (body === 'warden')
      raise(2, (ink) => this.shield(ink, [offHand[0], Math.max(offHand[1], cy + 10)], wave));
    if (storm)
      for (let i = 0; i < 10; i++) {
        const t = (i * 0.31 + wave / 6.28) % 1;
        over.set(cx - 18 + ((i * 11) % 38), hip[1] + 8 - t * 34, i % 2 ? '5' : '6');
      }
    return [...this.add(under, `${id}u`), at('sig_sultan_sash', sx, sy), ...this.add(over, `${id}o`)];
  }

  /** A shield like the sun: bronze, gold with rays, then a wheel of it in flying sand. */
  private shield(ink: Ink, [x, y]: Pt, wave: number): void {
    const { star } = this.k;
    const r = [0, 9.4, 10.4, 10][star] as number;
    const cy = Math.min(y, FLOOR - r - 2);
    const spin = star === 3 ? wave * 0.4 : 0;
    const reach = star === 3 ? 4 : star === 2 ? 2 : 0;
    for (let v = -16; v <= 16; v++)
      for (let u = -16; u <= 16; u++) {
        const d = Math.hypot(u, v);
        const a = Math.atan2(v, u);
        if (d > r) {
          if (d > r + reach) continue;
          if (star === 2 && Math.cos(a * 12) > 0.1) ink.set(x + u, cy + v, u + v < 0 ? 'G' : 'I');
          if (star === 3 && Math.sin(a * 5 + d * 0.9 + spin * 5) > -0.1)
            ink.set(x + u, cy + v, u + v < 0 ? '5' : '7');
          continue;
        }
        const lit = u + v < -r * 0.35;
        const dark = u + v > r * 0.7;
        const beam = Math.cos(a * 8 + spin * 8);
        let ch: string;
        if (d > r - 1.6) ch = lit ? 'G' : dark ? 'I' : 'H';
        else if (d < 2.6) ch = star === 1 ? (u + v < 0 ? 'Y' : 'H') : d < 1.4 ? 'W' : 'K';
        else if (d < r * 0.72 && beam > (d - 2.6) / (r * 0.5) - 0.35) ch = lit ? 'Y' : dark ? 'H' : 'G';
        else ch = lit ? 'T' : dark ? 'X' : d > r * 0.72 ? 'V' : 'U';
        ink.set(x + u, cy + v, ch);
      }
    if (star === 1)
      for (const [u, v] of [
        [-7, 0],
        [7, 0],
        [0, -7],
        [0, 7],
      ] as const)
        ink.set(x + u, cy + v, 'G');
  }

  // ---------- the end ----------

  /** What is left on the ground. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const ink = new Ink(this.w, this.h, this.floor);
    const f = this.floor;
    const storm = this.has('storm');
    if (body === 'djinn') {
      // The last of the smoke, and its gold.
      for (const [x, y, r] of [
        [18, 4, 4.6],
        [27, 6, 6],
        [37, 5, 5],
        [45, 3, 3],
      ] as const)
        ink.blob(x + 4, f - y, r * 1.4 * (0.8 + star * 0.1), r * (0.8 + star * 0.1), ['a', 'b', 'c']);
      ink.limb([22, f - 1], [46, f - 1], 1.4, TEAM);
      if (star === 2) ink.stamp(LAMP, 50, f - 8);
      for (const x of [16, 40]) ink.limb([x, f - 1], [x + 4, f - 1], 1.4, GOLD);
      if (star === 3) ink.stamp(['K..K..K', 'GG.G.GH', 'GGGGHHH', 'GKGKHKH', 'HHHHHII'], 53, f - 4);
      return this.add(ink, 'fallen');
    }
    if (body === 'rider') fallenCamel(ink, k.camel ?? 'blanket', 40, f);
    if (body === 'binder') {
      this.carpet(ink, 34, f - 8, 1, 0);
      for (let x = 10; x < 60; x++) if (x % 3) ink.set(x, f, 'H');
    }
    const x0 = 9;
    const y = f - (body === 'binder' ? 11 : 5);
    if (k.cape) ink.limb([x0 - 2, f - 1], [x0 + 30, f - 1], 2, FAR_TEAM);
    if (body === 'runner') ink.limb([x0 - 4, f - 1], [x0 + 26, f - 1], 2, TEAM);
    if (storm) {
      // The desert takes him back.
      for (let u = -2; u <= 34; u++) {
        const h = 6.5 * Math.sin(((u + 2) / 36) * Math.PI) + scatter(u) * 1.2;
        for (let v = 0; v <= h; v++) ink.set(x0 + u, f - v, v > h - 1.4 ? '5' : u > 20 ? '7' : '6');
      }
    } else {
      const legs = body === 'warden' ? TEAM : body === 'priestess' || body === 'vizier' ? GARB : LEGS;
      const r = body === 'warden' ? 4.6 : 3.2;
      ink.limb([x0 + 12, y + 1], [x0 + 2, f - 3], r, legs);
      ink.limb([x0 + 1, f - 3], [x0 - 2, f - 5], 1.7, star > 1 || body !== 'runner' ? GOLD : LEATHER);
      ink.limb(
        [x0 + 13, y],
        [x0 + 24, y],
        body === 'warden' ? 5.4 : 4.2,
        body === 'warden' ? (star === 1 ? SKIN : ARMOUR) : GARB,
      );
      ink.limb([x0 + 13, y - 3], [x0 + 13, y + 4], 1.2, ['~', '!', '?']);
      ink.limb([x0 + 23, y + 2], [x0 + 14, f - 1], 1.9, body === 'warden' ? SKIN : GARB);
    }
    const head = new Ink(70, 70, 68);
    sultanHead(head, k, 30, 30);
    // Turned on its back: the crown to the right, the nose up. The feather and the horns stay short.
    head.each((x, py, ch) => {
      const nx = x0 + 25 + (40 - py);
      const ny = y + 6 - (x - 30) - 1;
      if (nx < x0 + 45) ink.set(nx, Math.min(f, ny), ch);
    });
    if (body === 'warden') {
      const s = new Ink(W, H, FLOOR);
      this.shield(s, [30, 50], 0);
      s.each((x, py, ch) => {
        if (py % 2 === 0) ink.set(x + 30, f - 11 + (py - 38) / 2 + 1, ch);
      });
    }
    return this.add(ink, 'fallen');
  }

  /** The weapon left lying on the ground. */
  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    const ink = new Ink(this.w, this.h, this.floor);
    if (weapon === 'hand') return [];
    if (weapon === 'lamp') {
      ink.stamp(HAND_LAMP, 66, this.floor - 5);
      return this.add(ink, 'dropped');
    }
    const w = weapon === 'bow' ? bowAt(30, 84, null) : weaponAt(weapon, 272, null);
    ink.stamp(w.part.rows, this.w - 4 - (w.part.rows[0]?.length ?? 0), this.floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

/** The arc of a blow lands just past the weapon's reach. */
const REACH: Partial<Record<SultanUnit['weapon'], number>> = {
  cleaver: 67,
  khopesh: 67,
  stormglaive: 70,
  hand: 60,
};

function rigOf(k: SultanUnit, d: Drawer): Rig {
  const wide = { near: [-3, 0], far: [3, 0] } as const;
  const lunge = { near: [-6, 0], far: [6, 0] } as const;
  const deep = k.body === 'rider' ? 8 : 0;
  return {
    holds: HOLDS[k.body],
    style: k.style,
    hover: k.body === 'binder' || k.body === 'djinn' || (k.trinkets?.includes('storm') ?? false),
    armBusy: k.body !== 'runner' && k.body !== 'priestess' && k.body !== 'vizier',
    shield: k.body === 'warden',
    slashX: REACH[k.weapon] ?? 64,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: Math.max(6, deep), lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 10 + deep / 2, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function sultan(k: SultanUnit): SpriteDef {
  const ride = k.body === 'rider';
  const lazy = drawnOnce(
    1,
    ride ? { w: RIDE.w, h: RIDE.h } : { w: W, h: H },
    ride ? RIDE.anchor : { x: ANCHOR.x + IN, y: ANCHOR.y },
    () => {
      const drawer = new Drawer(k);
      const anims = jointAnims(rigOf(k, drawer));
      return { anims, parts: [...drawer.parts.values()] };
    },
  );
  const faction = factionOf(k.unit);
  const c = k.colours;
  return {
    unit: k.unit,
    kit: {
      build: k.body,
      weapon: k.weapon,
      offhand: k.body === 'warden' ? 'shield_sun' : null,
      back: k.cape ? 'cape' : null,
      mounted: ride,
      camel: ride,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: {
        armour: c.armour ?? 'gold',
        legs: c.legs ?? 'linen',
        garb: c.garb,
        trim: 'turquoise',
        headwear: c.headwear ?? null,
      },
    },
    keys: sultanKeys(k.unit, c),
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
