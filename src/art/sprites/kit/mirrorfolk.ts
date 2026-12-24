/**
 * The Mirror Order's body builder (spec 0155), drawn from joints (`joints.ts`) like the other faction kits.
 * One body to a line:
 *
 *   ward     a looking glass to stand behind, larger each time
 *   shard    quick, and hung with broken glass
 *   lens     bent over a bench for forty years
 *   sister   a bell of a habit; the last stands in the frame of her own mirror
 *   echo     thin, masked, and less himself with every star
 *   glass    never was a person: it floats, and the last is in pieces
 *   sliver   a piece
 *
 * One idea grows with the stars: the glass gets in. A first star carries a mirror; a second has silvered in places;
 * a third is glass.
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
  SLASH,
  W,
  weaponAt,
  type Beat,
  type Hold,
  type Pose,
  type Rig,
} from './joints';
import type { MirrorWeapon } from './mirrorArms';
import {
  crystal,
  FAR_SILVER,
  gearBehind,
  gearOver,
  GLASS,
  looking,
  MIRROR_FACES,
  PANES,
  SILVER,
  type MirrorFace,
  type MirrorGear,
} from './mirrorHeads';

export interface MirrorFolk {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body: 'ward' | 'shard' | 'lens' | 'sister' | 'echo' | 'glass' | 'sliver';
  readonly weapon: MirrorWeapon | 'glassbow' | 'hand';
  readonly face?: MirrorFace;
  readonly gear?: MirrorGear;
  readonly skin?: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair?: string;
}

const RAMP_LETTERS = [
  'klm',
  'hij',
  'PQRS',
  'TUVX',
  'WzdD',
  'nef',
  'YGH8',
  'IJK7',
  'wxy',
  'LMN',
  'abc',
  '123',
  'rqu',
  '0%&',
  '49g',
] as const;
const DEEPER = deeper(RAMP_LETTERS);
/** How deep in its ramp a letter is, 0 to 3. */
const DEPTH: ReadonlyMap<string, number> = new Map(
  RAMP_LETTERS.flatMap((r) => [...r].map((ch, i): [string, number] => [ch, i])),
);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const FAR_GLASS: Tones = ['b', 'c', 'c'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const IRON: Tones = ['I', 'J', 'K'];
const FAR_IRON: Tones = ['J', 'K', '7'];
const LINEN: Tones = ['W', 'z', 'd'];
const FAR_LINEN: Tones = ['z', 'd', 'D'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const NIGHT: Tones = ['n', 'e', 'f'];
const FAR_NIGHT: Tones = ['e', 'f', 'f'];

function mirrorKeys(k: MirrorFolk): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(k.skin ?? 'skinLight', 'klm'),
    ...group(k.hair ?? 'hairDark', 'hij'),
    ...group('mirror', 'PQRS'),
    ...group('team', 'TUVX'),
    ...group('linen', 'WzdD'),
    ...group('night', 'nef'),
    ...group('gold', 'YGH8'),
    ...group('darkSteel', 'IJK7'),
    ...group('wood', 'wxy'),
    ...group('leather', 'LMN'),
    ...group('frost', 'abc'),
    ...group('ember', '123'),
    ...group('crimson', 'rqu'),
    ...group('jade', '0%&'),
    ...group('magic', '49g'),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

// ---------- how each body holds what it holds ----------

const WARD: Record<Beat, Hold> = {
  rest: { main: [16, 11], off: [-8, 12], angle: 26 },
  up: { main: [10, -8], off: [-8, 10], angle: -28 },
  fwd: { main: [18, -1], off: [-8, 11], angle: 56 },
  strike: { main: [20, 8], off: [-10, 12], angle: 98 },
};
const FLING: Record<Beat, Hold> = {
  rest: { main: [12, 9], off: [-7, 12], angle: 40 },
  up: { main: [-3, -8], off: [10, 2], angle: -40 },
  fwd: { main: [13, -6], off: [2, 8], angle: 40 },
  strike: { main: [18, 3], off: [-8, 9], angle: 96 },
};
const DRAW: Record<Beat, Hold> = {
  rest: { main: [13, 9], off: [-6, 12], angle: 24 },
  up: { main: [15, 4], off: [12, 5], angle: 4 },
  fwd: { main: [18, 2], off: [1, 3], angle: 0, drawn: true },
  strike: { main: [18, 2], off: [-4, 3], angle: 0 },
};
const STAFF: Record<Beat, Hold> = {
  rest: { main: [17, 10], off: [-8, 9], angle: 14 },
  up: { main: [15, -3], off: [-12, -3], angle: 12 },
  fwd: { main: [15, 2], off: [-9, 5], angle: 26 },
  strike: { main: [18, 6], off: [-9, 8], angle: 60 },
};
const BLESS: Record<Beat, Hold> = {
  rest: { main: [15, 8], off: [-7, 8], angle: 18 },
  up: { main: [14, -4], off: [-11, -5], angle: 12 },
  fwd: { main: [15, 0], off: [-9, 3], angle: 22 },
  strike: { main: [17, 4], off: [-9, 6], angle: 48 },
};
const TWIN: Record<Beat, Hold> = {
  rest: { main: [13, 11], off: [-11, 12], angle: 62, offAngle: 226 },
  up: { main: [5, -8], off: [-12, 6], angle: -40, offAngle: 214 },
  fwd: { main: [18, -1], off: [-9, 8], angle: 50, offAngle: 218 },
  strike: { main: [20, 8], off: [-12, 5], angle: 104, offAngle: 244 },
};
const REACH: Record<Beat, Hold> = {
  rest: { main: [11, 7], off: [-9, 8], angle: 0 },
  up: { main: [11, -7], off: [-11, -7], angle: 0 },
  fwd: { main: [15, 0], off: [-8, 2], angle: 0 },
  strike: { main: [18, 3], off: [12, 6], angle: 0 },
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
const TALL = stage(W + 22, 26, 16, [18, 20]);
/** Room behind for the second blade, and for whoever else is holding one. */
const DUEL = stage(W + 38, 0, 28, [30, 0]);
const DUEL_TALL = stage(W + 46, 26, 36, [38, 20]);
const stageOf = (k: MirrorFolk): Stage =>
  k.body === 'echo' && k.star > 1
    ? k.star === 2
      ? DUEL
      : DUEL_TALL
    : k.star === 3 || k.gear === 'lamphat' || k.gear === 'panes'
      ? TALL
      : STAND;
const holdsOf = (k: MirrorFolk): Record<Beat, Hold> =>
  ({
    ward: WARD,
    shard: k.weapon === 'glassbow' ? DRAW : FLING,
    lens: STAFF,
    sister: BLESS,
    echo: TWIN,
    glass: REACH,
    sliver: REACH,
  })[k.body];

/** Turns what is drawn to silver where `where` says so; eyes, gold and the side's colours stay. */
function silvered(ink: Ink, where: (x: number, y: number) => boolean): void {
  const to: [number, number, string][] = [];
  ink.each((x, y, ch) => {
    if ('FYGH8TUVXPQRSW'.includes(ch) || !where(x, y)) return;
    to.push([x, y, 'PQRS'.charAt(DEPTH.get(ch) ?? 1)]);
  });
  for (const [x, y, ch] of to) ink.set(x, y, ch);
}

/** Polished: the sky above, a dark horizon, the ground below, and a glint across it that moves. */
function chrome(ink: Ink, [x0, x1]: Pt, [y0, y1]: Pt, on: string, wave: number): void {
  for (let y = Math.floor(y0); y <= y1; y++)
    for (let x = Math.floor(x0); x <= x1; x++) {
      const ch = ink.get(x, y);
      if (!ch || !on.includes(ch)) continue;
      const v = (y - y0) / Math.max(1, y1 - y0) + Math.sin((x - x0) * 0.42) * 0.05;
      const g = (((x + y * 0.8 + Math.sin(wave) * 2) % 17) + 17) % 17;
      ink.set(
        x,
        y,
        g < 1.5 ? 'W' : v < 0.4 ? (ch === on[2] ? 'Q' : 'P') : v < 0.52 ? 'S' : v < 0.74 ? 'R' : 'Q',
      );
    }
}

/** A drawing broken into pieces that have drifted from `[cx, cy]`. */
function shattered(from: Ink, to: Ink, [cx, cy]: Pt, spread: number, wave: number): void {
  const cell = 10;
  const seat = (i: number, j: number): Pt => [
    (i + 0.2 + scatter(i * 31 + j * 57) * 0.6) * cell,
    (j + 0.2 + scatter(i * 13 + j * 91 + 7) * 0.6) * cell,
  ];
  const pieces = new Map<string, { home: Pt; px: [number, number, string][] }>();
  from.each((x, y, ch) => {
    const [ci, cj] = [Math.floor(x / cell), Math.floor(y / cell)];
    const near: { d: number; id: string; home: Pt }[] = [];
    for (let i = ci - 1; i <= ci + 1; i++)
      for (let j = cj - 1; j <= cj + 1; j++) {
        const home = seat(i, j);
        near.push({ d: Math.hypot(x - home[0], y - home[1]), id: `${i},${j}`, home });
      }
    near.sort((a, b) => a.d - b.d);
    const [first, second] = near as [(typeof near)[0], (typeof near)[0]];
    const edge = second.d - first.d;
    if (edge < 0.8) return;
    const piece = pieces.get(first.id) ?? { home: first.home, px: [] };
    pieces.set(first.id, piece);
    piece.px.push([x, y, edge < 2 ? 'W' : ch]);
  });
  for (const { home, px } of pieces.values()) {
    // Crumbs are lost.
    if (px.length < 12) continue;
    const drift = spread * (1 + Math.sin(wave + home[0]) * 0.2);
    const [ox, oy] = [Math.round((home[0] - cx) * drift), Math.round((home[1] - cy) * drift * 0.6)];
    for (const [x, y, ch] of px) to.set(x + ox, y + oy, ch);
  }
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: MirrorFolk) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      {
        id: 'arrow',
        rows:
          k.star === 3
            ? ['.....rrqq...', '..YYYGGG....', 'WaaaaaaaaaWW', '..000%%%....', '.....4499...']
            : ['.........a..', 'QbaaaaaaaaWW', '.........b..'],
      },
      { id: 'flight', rows: ['....aa...', '.WaaaaaWW', '..bbbb...'] },
      SIGNATURE_PARTS['sig_mirror_halo'] as SpritePart,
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
      ...fx.map((f) => ({ ...f, x: Math.min(f.x + ox, this.stage.w - 13), y: Math.max(f.y + oy, 2) })),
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
    const sink = p.sink ?? 0;
    const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
    const rear = this.canvas();
    let under = this.canvas();
    const over = this.canvas();
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);
    const stand = {
      ward: 15 + more * 1.4,
      shard: 17 + more * 1.2,
      lens: 13 + more * 1.6,
      sister: 16 + more * 2,
      echo: 18 + more,
      glass: 12 + more * 5.5,
      sliver: 18,
    }[body];
    const back = {
      ward: 14 + more,
      shard: 12.4 + more * 0.8,
      lens: 13 + more * 0.8,
      sister: 12.6 + more * 0.6,
      echo: 13.4 + more * 0.6,
      glass: 11 + more * 2,
      sliver: 10,
    }[body];
    const wide = {
      ward: 7.4 + more * 1.2,
      shard: 5.8 + more * 0.5,
      lens: 7 + more * 0.6,
      sister: 5.4 + more * 0.5,
      echo: 6.2 + more * 0.6,
      glass: 5 + more * 1.2,
      sliver: 4,
    }[body];
    const waist = {
      ward: 5.6 + more * 0.6,
      shard: 4.2,
      lens: 7.2,
      sister: 4.4,
      echo: 3.6,
      glass: 3.4 + more * 0.3,
      sliver: 4,
    }[body];
    const stoop = { ward: 1, shard: 1, lens: 4.4 - more * 1.4, sister: 0, echo: 2.4, glass: 0, sliver: 0 }[
      body
    ];
    const hip: Pt = [x0, floor - stand + sink];
    const chest: Pt = [hip[0] + lean + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [
      cx - 5 + hx + { ward: 0, shard: 1, lens: 3, sister: 0, echo: 2, glass: 0, sliver: 0 }[body],
      cy -
        { ward: 11, shard: 11, lens: star === 1 ? 8 : 10, sister: 11, echo: 11, glass: 11, sliver: 0 }[body] +
        hy,
    ];
    if (body === 'sliver') {
      this.sliver(under, x0 + lean, floor + sink * 0.5, wave, p.main[0]);
      return [this.halo(x0 + lean, floor - 23 + sink), ...this.add(under, `${id}u`)];
    }
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.2];
    const farSh: Pt = [chest[0] + wide - 1.4, chest[1] + 3.2];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 12]);
    const line = (t: number): number => lerp(chest[0], hip[0], t);
    const trunk = (t: number, out = 0): Pt => {
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [line(t) - h, line(t) + h - 1];
    };

    // ---- behind it all ----
    const cloak = (ink: Ink, bottom: number, out: number, tones: Tones, torn: number): void =>
      ink.cloth({
        top: cy + 1,
        bottom: Math.min(floor - 1, bottom),
        edges: (t) => [
          cx - wide - 0.6 - t * out - flow * 3.4 * t + sway(t),
          cx + wide - 2 + t * out * 0.3 - flow * 2.4 * t + sway(t),
        ],
        tones,
        torn,
        seed: star + 5,
      });
    if (body === 'ward' && star === 3) cloak(rear, floor - 3, 6, TEAM, 3);
    if (body === 'shard') {
      if (star === 1) cloak(rear, cy + 20, 5, TEAM, 7);
      if (star === 2) cloak(rear, floor - 6, 5, NIGHT, 6);
      if (star === 3)
        // White light goes in at the back. This is where it comes out.
        PANES.forEach((t, i) => {
          const a = lerp(-0.35, 1.05, i / 4) + Math.sin(wave + i) * 0.04 - flow * 0.08;
          const root: Pt = [cx - 4 - Math.cos(a) * 9, cy + 4 - Math.sin(a) * 9];
          const len = 21 - Math.abs(i - 2.6) * 2.4;
          crystal(rear, root, [root[0] - Math.cos(a) * len, root[1] - Math.sin(a) * len], 3, t);
        });
    }
    if (body === 'lens') {
      if (star === 1) this.bench(rear, [cx - 11 - flow, cy + 5]);
      if (star === 2) cloak(rear, floor - 2, 5, NIGHT, 2);
      if (star === 3) {
        // The great lens rides on his back, on arms, and turns to face whatever he does.
        cloak(rear, floor - 2, 5, GOLD, 2);
        for (const [ox, oy, r] of [
          [-20, 1, 7],
          [-17, 19, 5.4],
        ] as const) {
          const c: Pt = [cx + ox - flow, cy + oy + Math.sin(wave + oy) * 0.7];
          rear.limb([cx - 3, cy + 6], c, 1.1, IRON);
          rear.blob(c[0], c[1], r, r, GOLD);
          looking(rear, c[0], c[1], r - 1.8, r - 1.8, wave);
        }
      }
    }
    if (body === 'sister' && star > 1) this.shrine(rear, [cx, cy], wave, flow);
    if (body === 'echo')
      cloak(rear, star === 3 ? floor - 3 : cy + 21, 5, star === 2 ? NIGHT : TEAM, star === 3 ? 3 : 8);
    if (body === 'glass' && star === 2) this.wheel(rear, [cx, cy - 5], wave);
    if (body === 'glass' && star === 3)
      for (let i = 0; i < 9; i++) {
        // What has come off him has not gone far.
        const a = (i / 9) * Math.PI * 2 + Math.sin(wave) * 0.06;
        const [rx, ry] = [24 + (i % 3) * 2, 25 + (i % 2) * 4];
        const c: Pt = [cx + Math.cos(a) * rx, Math.min(floor - 6, cy + 8 + Math.sin(a) * ry)];
        crystal(rear, [c[0] - 1.6, c[1] + 4], [c[0] + 2, c[1] - 6], 2.4, PANES[i % 5] as Tones);
      }

    // ---- legs ----
    if (body === 'ward' || body === 'shard' || body === 'lens' || body === 'echo') {
      const spread = { ward: 5, shard: 4.4, lens: 4.6, echo: 4.6 }[body];
      const thick = { ward: 3.1, shard: 2.4, lens: 2.8, echo: 2.1 }[body];
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const from: Pt = [hip[0] + side * spread * 0.55, hip[1] + 1];
        const foot: Pt = [x0 + side * spread + (d?.[0] ?? 0), floor - 1.7 + (d?.[1] ?? 0)];
        const bone = Math.max(4, (stand - 2) / 2 + 0.8);
        const knee = joint(from, foot, bone, bone, -1);
        const plated = body === 'ward' && star > 1;
        const cloth: Tones = plated
          ? far
            ? FAR_SILVER
            : SILVER
          : star === 3
            ? far
              ? FAR_GLASS
              : GLASS
            : body === 'lens'
              ? far
                ? FAR_LEATHER
                : LEATHER
              : body === 'ward'
                ? far
                  ? FAR_LINEN
                  : LINEN
                : far
                  ? FAR_NIGHT
                  : NIGHT;
        const boot: Tones = star === 3 ? (far ? FAR_GOLD : GOLD) : far ? FAR_IRON : IRON;
        under.limb(from, knee, thick, cloth);
        under.limb(
          knee,
          foot,
          thick - 0.4,
          plated ? cloth : body === 'ward' || body === 'shard' ? boot : cloth,
        );
        if (plated) under.blob(knee[0] + 0.6, knee[1], thick * 0.8, thick * 0.8, star === 3 ? GOLD : IRON);
        if (body === 'echo' || (body === 'shard' && star === 1))
          for (const f of [0.3, 0.55, 0.8])
            under.limb(
              [lerp(knee[0], foot[0], f) - 1.6, lerp(knee[1], foot[1], f)],
              [lerp(knee[0], foot[0], f) + 1.6, lerp(knee[1], foot[1], f) - 0.6],
              0.4,
              far ? FAR_LINEN : LINEN,
            );
        under.limb(
          [foot[0] - 0.6, foot[1]],
          [foot[0] + 3.8, foot[1] + 0.2],
          body === 'ward' ? 1.9 : 1.6,
          boot,
        );
      }
    }

    // Hair and veils fall behind him; a hood sits on his shoulders.
    const loose = body === 'sister' || body === 'shard' || body === 'lens';
    if (k.gear && loose) {
      const back = this.canvas();
      gearBehind(back, k.gear, headAt[0], headAt[1], wave);
      back.each((x, y, ch) => {
        if (!under.get(x, y)) under.set(x, y, ch);
      });
    }

    this.trunk(under, { hip, chest, wide, waist, back, trunk, line, sway, flow, wave });

    // ---- over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(11, Math.max(6.2, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      return joint(from, to, r, r, 1);
    };
    const carry = (ink: Ink, kind: MirrorWeapon, angle: number, h: Pt): void => {
      const w = weaponAt(kind, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    raise(1, (ink) => {
      if (k.weapon === 'glassbow') this.bow(ink, hand, p.angle, p.drawn ? offHand : null);
      else if (k.weapon !== 'hand' && !p.thrown) carry(ink, k.weapon, p.angle, hand);
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
    });
    raise(2, (ink) => {
      const flesh: Tones = star === 3 || body === 'glass' ? FAR_GLASS : FAR_SKIN;
      ink.limb([cx, cy + 2], [headAt[0] + 6, headAt[1] + 8], body === 'ward' ? 3 : 2.3, flesh);
      if (k.gear && !loose) gearBehind(ink, k.gear, headAt[0], headAt[1], wave);
      if (k.face) ink.stamp(MIRROR_FACES[k.face], Math.round(headAt[0]), Math.round(headAt[1]));
      if (k.gear) gearOver(ink, k.gear, headAt[0], headAt[1], wave);
    });
    raise(1, (ink) => {
      if (body === 'echo' && k.weapon !== 'hand' && k.weapon !== 'glassbow')
        carry(ink, k.weapon, p.offAngle ?? 226, offHand);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
      if (body === 'ward') this.mirror(ink, [offHand[0], offHand[1]], wave);
    });
    // The Sun Lens looks at you.
    if (k.gear === 'sunlens' && p.angle >= 50)
      for (let x = headAt[0] + 10; x < this.stage.w - 3; x++) {
        const y = headAt[1] + 5 + (x - headAt[0] - 10) * 0.34;
        const r = 1 + (x - headAt[0] - 10) * 0.05;
        for (let o = -r; o <= r; o += 0.8)
          over.set(x, y + o, Math.abs(o) < r * 0.4 ? 'W' : Math.abs(o) < r * 0.75 ? '1' : '2');
      }

    // ---- and what the glass has done to it ----
    if (body === 'echo' && star === 2)
      for (const ink of [under, over]) silvered(ink, (x, y) => x > cx + (y - cy) * -0.1);
    if (body === 'echo' && star === 3) {
      // The original, a step behind.
      for (const ink of [under, over])
        ink.each((x, y, ch) => {
          rear.set(x - 12 - flow, y, ch === 'F' ? 'S' : 'QRRS'.charAt(DEPTH.get(ch) ?? 1));
        });
    }
    if (body === 'glass' && star === 3) {
      const a = this.canvas();
      const core: Pt = [cx, cy + 6];
      a.blob(core[0], core[1], 6.4, 9, ['4', '4', '9']);
      a.blob(core[0], core[1], 3, 5, ['W', 'W', '4']);
      shattered(under, a, core, 0.32, wave);
      under = a;
    }
    return [
      ...this.add(rear, `${id}r`),
      this.halo(headAt[0] + 6, headAt[1] + 4),
      ...this.add(under, `${id}u`),
      ...this.add(over, `${id}o`),
    ];
  }

  private halo(x: number, y: number): SpritePlacement {
    const sig = SIGNATURE_PARTS['sig_mirror_halo'] as SpritePart;
    const r = Math.floor((sig.rows[0]?.length ?? 0) / 2);
    return at(sig.id, Math.max(2, Math.round(x) - r), Math.max(2, Math.round(y) - r));
  }

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const thick = { ward: 2.8, shard: 2.1, lens: 2.5, sister: 2.2, echo: 1.9, glass: 1.8, sliver: 1 }[body];
    const silver = far ? FAR_SILVER : SILVER;
    const glass = far ? FAR_GLASS : GLASS;
    const flesh: Tones =
      star === 3 || body === 'glass' ? glass : star === 2 && !far ? silver : far ? FAR_SKIN : SKIN;
    const cloth: Tones = {
      ward: star === 1 ? (far ? FAR_LINEN : LINEN) : silver,
      shard: star === 1 ? silver : flesh,
      lens: star === 1 ? (far ? FAR_LINEN : LINEN) : star === 2 ? silver : far ? FAR_GOLD : GOLD,
      sister: silver,
      echo: star === 3 ? silver : far ? FAR_NIGHT : NIGHT,
      glass,
      sliver: glass,
    }[body];
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    ink.blob(from[0], from[1], thick + 0.8, thick + 0.6, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(elbow, to, thick - 0.4, body === 'lens' && star === 1 ? flesh : cloth);
    if (body === 'ward') {
      if (star > 1) {
        ink.blob(from[0], from[1] - 0.6, thick + 2.4, thick + 1.2, silver);
        ink.limb(
          [from[0] - 3.6, from[1] + 2.4],
          [from[0] + 3.4, from[1] + 2.4],
          0.7,
          star === 3 ? GOLD : IRON,
        );
      }
      if (star === 3)
        crystal(ink, [from[0], from[1] - 1], [from[0] + (far ? 6 : -7), from[1] - 10], 2.3, GLASS);
      ink.limb(mid(0.35), mid(0.85), thick, star === 1 ? LEATHER : star === 2 ? IRON : GOLD);
    } else if (body === 'shard') {
      if (star === 1) for (const f of [0.35, 0.6, 0.85]) ink.limb(mid(f), mid(f + 0.05), thick, LINEN);
      if (star === 2) {
        ink.blob(from[0], from[1], thick + 1.4, thick + 1, far ? FAR_NIGHT : NIGHT);
        ink.limb(mid(0.4), mid(0.85), thick, far ? FAR_LEATHER : LEATHER);
      }
      if (star === 3) ink.limb(mid(0.4), mid(0.7), thick + 0.2, GOLD);
    } else if (body === 'sister') {
      // Sleeves to the knee.
      const [sx, sy] = [lerp(elbow[0], to[0], 0.4), Math.min(elbow[1], to[1])];
      ink.form(sy - 1, sy + 9 + star, (t) => [sx - 2.6 - t * 1.4, sx + 3 - t * 0.6], cloth);
      ink.limb([sx - 3.8, sy + 9 + star], [sx + 2.4, sy + 9 + star], 0.8, star === 3 ? GOLD : LINEN);
    } else if (body === 'lens') {
      if (star === 1) ink.limb(elbow, mid(0.2), thick, LINEN);
      else ink.limb(mid(0.6), mid(0.85), thick + 0.5, star === 2 ? LINEN : ['1', '2', '3']);
    } else if (body === 'echo') {
      for (const f of [0.2, 0.45, 0.7]) ink.limb(mid(f), mid(f + 0.04), thick, star === 3 ? GOLD : LINEN);
      if (star === 3) ink.blob(from[0], from[1], thick + 1.8, thick + 1, GOLD);
    }
    const r = { ward: 2.2, shard: 1.8, lens: 2, sister: 1.8, echo: 1.8, glass: 1.7, sliver: 1 }[body];
    if (body === 'glass')
      for (const o of [-1.4, 0.4, 2])
        crystal(ink, to, [to[0] + o + (far ? 2 : -1), to[1] + 5 - o], 0.9, glass);
    ink.blob(to[0], to[1], r, r, flesh);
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
      line: (t: number) => number;
      sway: (t: number) => number;
      flow: number;
      wave: number;
    },
  ): void {
    const { body, star } = this.k;
    const { floor } = this.stage;
    const { hip, chest, wide, waist, back, trunk, line, sway, flow, wave } = b;
    const cy = Math.round(chest[1]);
    const belt = (r: number, t: Tones): void =>
      ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], r, t);
    const skirt = (half: number, to: number, t: string, open: number): void =>
      ink.pleats(
        hip[1] - 1,
        Math.min(floor - 2, to),
        (u) => [
          hip[0] - half - u * open - flow * u * 2.4 + sway(u) * 0.7,
          hip[0] + half - 1 + u * open - flow * u * 1.8 + sway(u) * 0.7,
        ],
        t,
        wave,
      );
    const apron = (half: number, to: number, t: Tones): void =>
      ink.cloth({
        top: hip[1],
        bottom: Math.min(floor - 2, to),
        edges: (u) => [
          hip[0] - half - u - flow * u * 3 + sway(u),
          hip[0] + half + u - flow * u * 3 + sway(u),
        ],
        tones: t,
        torn: 1,
        seed: star,
      });
    if (body === 'ward') {
      const plated = star > 1;
      skirt(waist, hip[1] + (star === 3 ? 9 : 8), 'PQRS', 2.4);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), SILVER);
      if (plated) {
        chrome(ink, [chest[0] - wide - 1, chest[0] + wide], [cy + 1, hip[1]], 'PQR', wave);
        for (const s of [-1, 1])
          ink.limb([line(0.3) + s * wide * 0.1, cy + 1], [line(0.6) + s * waist * 0.9, hip[1] - 2], 0.4, [
            'S',
            'S',
            'S',
          ]);
      }
      apron(3 + star * 0.5, hip[1] + 10 + star, TEAM);
      if (star === 1) {
        // The habit is one size. He is not, yet.
        ink.limb([chest[0] - wide * 0.8, cy + 1], [hip[0] + waist * 0.8, hip[1] - 1], 1.3, TEAM);
        ink.limb([chest[0] - 4, cy + 1], [chest[0] + 4, cy + 1], 1.2, LINEN);
      } else
        ink.limb(
          [chest[0] - wide * 0.7, cy + 0.6],
          [chest[0] + wide * 0.6, cy + 0.6],
          1.6,
          star === 3 ? GOLD : IRON,
        );
      belt(1.3, star === 1 ? LEATHER : star === 2 ? IRON : GOLD);
      ink.blob(hip[0] - 0.4, hip[1], 1.9, 1.9, star === 3 ? GLASS : SILVER);
      return;
    }
    if (body === 'shard') {
      const coat = star === 1 ? LINEN : star === 2 ? SILVER : GLASS;
      skirt(waist + 0.4, hip[1] + 6, star === 1 ? 'WzdD' : 'PQRS', 2);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), coat);
      if (star === 3) {
        for (const [i, t] of PANES.entries())
          ink.limb([line(0.2) + 1, cy + 3], [hip[0] - 3.6 + i * 1.8, hip[1] + 5], 0.6, t);
        ink.blob(line(0.2) + 0.6, cy + 3.4, 1.9, 1.9, ['W', 'W', 'a']);
      }
      apron(2.4, hip[1] + 11, TEAM);
      if (star < 3) {
        // Everything he has broken, in order.
        const [p0, p1]: [Pt, Pt] = [
          [chest[0] - wide * 0.8, cy + 1],
          [hip[0] + waist * 0.9, hip[1] - 0.6],
        ];
        ink.limb(p0, p1, 1.4, LEATHER);
        for (let i = 0; i < 3; i++) {
          const c: Pt = [lerp(p0[0], p1[0], 0.15 + i * 0.32), lerp(p0[1], p1[1], 0.15 + i * 0.32)];
          crystal(ink, [c[0] + 0.6, c[1] - 2], [c[0] - 0.6, c[1] + 4], 1.4, GLASS);
        }
      }
      ink.limb(
        [chest[0] - wide * 0.8, cy + 0.8],
        [chest[0] + wide * 0.7, cy + 0.8],
        1.5,
        star === 3 ? GOLD : TEAM,
      );
      belt(1.1, star === 3 ? GOLD : LEATHER);
      return;
    }
    if (body === 'lens') {
      const robe = star === 1 ? 'PQRS' : star === 2 ? 'PQRS' : 'WzdD';
      if (star > 1) skirt(waist, floor - 4, robe, 2.4);
      else skirt(waist - 0.4, hip[1] + 5, robe, 1);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 3 ? LINEN : SILVER);
      if (star === 1) {
        // Forty years of rouge and pumice, on leather.
        ink.form(
          cy + 4,
          hip[1] + 9,
          (t) => [line(Math.min(1, t * 1.6)) - 3.6 - t * 2, line(Math.min(1, t * 1.6)) + 4 + t * 2],
          LEATHER,
        );
        ink.limb([chest[0] - 3, cy + 0.6], [chest[0] - 3, cy + 4], 0.9, LEATHER);
        ink.limb([chest[0] + 3, cy + 0.6], [chest[0] + 3, cy + 4], 0.9, LEATHER);
        ink.form(hip[1] + 1, hip[1] + 5, () => [hip[0] - 3.4, hip[0] + 3], ['M', 'N', 'N']);
        for (const o of [-2, 0.4]) ink.limb([hip[0] + o, hip[1] + 1.4], [hip[0] + o, hip[1] - 2], 0.6, IRON);
        ink.limb([chest[0] - wide * 0.8, cy + 1], [chest[0] + wide * 0.7, cy + 1], 1.7, TEAM);
        ink.leaf([chest[0] - 3, cy + 1], [chest[0] - 9 - flow, cy + 9 + sway(1)], 2.4, TEAM);
      } else {
        ink.form(
          cy + 1,
          floor - 6,
          (t) => [
            line(Math.min(1, t * 2.2)) - 2.8 - t * 1.4 - flow * t * 2,
            line(Math.min(1, t * 2.2)) + 2.2 + t * 1.4 - flow * t * 2,
          ],
          TEAM,
        );
        // Lenses down the front, each for a different distance.
        for (let i = 0; i < 3; i++) {
          const c: Pt = [line(Math.min(1, i * 0.5)) - 0.4, cy + 4 + i * 6.6];
          ink.blob(c[0], c[1], 2.8 - i * 0.2, 2.8 - i * 0.2, star === 3 ? GOLD : IRON);
          ink.blob(c[0], c[1], 1.7, 1.7, star === 3 ? ['W', '1', '2'] : ['W', 'a', 'b']);
        }
        ink.limb(
          [chest[0] - wide * 0.9, cy + 1],
          [chest[0] + wide * 0.8, cy + 1],
          1.7,
          star === 3 ? GOLD : IRON,
        );
      }
      belt(1.1, star === 3 ? GOLD : LEATHER);
      return;
    }
    if (body === 'sister') {
      const under = star === 3 ? 'WzdD' : 'PQRS';
      ink.pleats(
        hip[1] - 2,
        floor,
        (t) => [
          hip[0] - waist - Math.sin(t * 1.4) * (6.4 + star * 1.4) - flow * t * 2.4 + sway(t) * 0.7,
          hip[0] + waist - 1 + Math.sin(t * 1.4) * (5.6 + star * 1.4) - flow * t * 1.6 + sway(t) * 0.7,
        ],
        under,
        wave,
      );
      const rim = waist + 5 + star * 1.4;
      for (let x = -rim - 1; x <= rim - 1; x++)
        if (ink.get(Math.round(hip[0] + x - flow * 2), floor - 1))
          ink.set(hip[0] + x - flow * 2, floor - 1, star === 1 ? 'S' : (Math.round(x) & 1) === 0 ? 'Y' : 'G');
      ink.form(cy, hip[1], (t) => trunk(t), star === 3 ? LINEN : SILVER);
      ink.form(
        cy + 2,
        floor - 5,
        (t) => [
          line(Math.min(1, t * 2.4)) - 2.6 - t * 1.8 - flow * t * 2,
          line(Math.min(1, t * 2.4)) + 1.8 + t * 1.8 - flow * t * 2,
        ],
        TEAM,
      );
      if (star > 1)
        for (const s of [-1, 1])
          for (let i = 0; i < 3 + star; i++)
            ink.set(
              hip[0] + s * (6 + i * 0.7) - flow,
              hip[1] + 6 + i * 3,
              i % 2 ? 'W' : star === 3 ? 'Y' : 'P',
            );
      ink.blob(chest[0] - 0.4, cy + 1.6, wide + 0.4, 3, star === 1 ? LINEN : star === 2 ? SILVER : GOLD);
      belt(0.9, star === 1 ? IRON : GOLD);
      // A little round mirror on a cord, where the others keep a saint.
      ink.blob(line(0.45) - 0.4, cy + 7, 2.6, 2.6, star === 1 ? IRON : GOLD);
      ink.blob(line(0.45) - 0.4, cy + 7, 1.5, 1.5, ['W', 'a', 'b']);
      return;
    }
    if (body === 'echo') {
      const suit = star === 3 ? SILVER : NIGHT;
      skirt(waist, hip[1] + 6, star === 3 ? 'PQRS' : 'neff', 2);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), suit);
      if (star === 3) chrome(ink, [chest[0] - wide - 1, chest[0] + wide], [cy + 1, hip[1]], 'PQR', wave);
      else {
        ink.limb(
          [chest[0] - wide * 0.7, cy + 1.6],
          [hip[0] + waist * 0.7, hip[1] - 1],
          1,
          star === 1 ? SILVER : LEATHER,
        );
        ink.limb(
          [chest[0] + wide * 0.6, cy + 1.6],
          [hip[0] - waist * 0.8, hip[1] - 1],
          1,
          star === 1 ? SILVER : LEATHER,
        );
        ink.blob(line(0.5) - 0.4, cy + back * 0.46, 2.4, 2.4, IRON);
        ink.blob(line(0.5) - 0.4, cy + back * 0.46, 1.4, 1.4, ['W', 'a', 'b']);
      }
      apron(2.8, hip[1] + 12, TEAM);
      ink.limb(
        [chest[0] - wide * 0.7, cy + 0.8],
        [chest[0] + wide * 0.6, cy + 0.8],
        2,
        star === 3 ? GOLD : TEAM,
      );
      belt(1.3, star === 3 ? GOLD : TEAM);
      return;
    }
    // Glass, cut: facets over a point.
    const tip: Pt = [hip[0] - flow * 5 + sway(1), floor];
    const facets = 5;
    for (let y = Math.round(cy); y <= floor; y++) {
      const t = (y - cy) / (hip[1] - cy);
      const u = Math.max(0, (y - hip[1]) / (floor - hip[1]));
      const flare = star === 1 ? 5 : 6;
      const half =
        t < 1
          ? lerp(wide, waist, t)
          : waist + (u < 0.3 ? (u / 0.3) * flare : ((1 - u) / 0.7) * (flare + waist) - waist);
      const mid = t < 1 ? line(t) : lerp(hip[0], tip[0], u);
      for (let x = Math.round(mid - Math.max(1, half)); x <= mid + Math.max(1, half) - 1; x++) {
        const f = (x - mid + half) / Math.max(1, half * 2);
        const i = Math.min(facets - 1, Math.floor(f * facets));
        const row = Math.floor((y - cy + (i % 2) * 4) / 8);
        const pane = star === 2 && t >= 1 && (i + row) % 2 ? (PANES[4] as Tones) : GLASS;
        const edge = f * facets - i < facets / Math.max(2, half * 2) && i > 0;
        ink.set(
          x,
          y,
          edge
            ? 'W'
            : (pane[Math.min(2, Math.max(0, Math.round(f * 1.6 + ((row + i) % 2) * 0.8 - 0.2)))] as string),
        );
      }
    }
    ink.limb([chest[0] - wide, cy + 1], [chest[0] + wide - 1, cy + 1], 1.7, TEAM);
    ink.leaf([chest[0] - wide + 1, cy + 1], [chest[0] - wide - 9 - flow * 3, cy + 8 + sway(1) * 2], 3, TEAM);
    ink.limb([hip[0] - waist, hip[1]], [hip[0] + waist - 1, hip[1]], 1.3, TEAM);
    ink.cloth({
      top: hip[1],
      bottom: hip[1] + 7 + star * 1.6,
      edges: (u) => [hip[0] - 2.4 - u - flow * u * 3 + sway(u), hip[0] + 2 + u - flow * u * 3 + sway(u)],
      tones: TEAM,
      torn: 2,
      seed: 4,
    });
    // It turns, in there. It is best not to follow it.
    PANES.forEach((t, i) => {
      const a = (i / 5) * Math.PI * 2 + wave * 0.2;
      ink.blob(line(0.4) - 0.4 + Math.cos(a) * 2, cy + 5.4 + Math.sin(a) * 2, 1.3, 1.3, t);
    });
    ink.set(line(0.4) - 0.4, cy + 5.4, 'W');
  }

  /** The looking glass he stands behind. */
  private mirror(ink: Ink, [x, y]: Pt, wave: number): void {
    const { star } = this.k;
    if (star === 1) {
      ink.blob(x - 1, y, 9.4, 9.4, TEAM);
      ink.blob(x - 1, y, 7.6, 7.6, FAR_SILVER);
      looking(ink, x - 1, y, 6.6, 6.6, wave);
      return;
    }
    const [rx, ry] = star === 2 ? [8, 13.4] : [9.6, 17];
    if (star === 3) x -= 4;
    const cy = y - (star === 2 ? 1 : 3);
    const metal: Tones = star === 2 ? IRON : GOLD;
    ink.blob(x - 1, cy, rx + 1.8, ry + 1.8, metal);
    ink.blob(x - 1, cy, rx, ry, ['S', 'S', 'S']);
    looking(ink, x - 1, cy, rx - 1, ry - 1, wave);
    if (star === 2) {
      for (const s of [-1, 1]) ink.blob(x - 1, cy + s * (ry + 1.6), 2, 2, metal);
      ink.leaf([x - 1, cy + ry], [x - 5, cy + ry + 8], 2.4, TEAM);
      ink.leaf([x - 1, cy + ry], [x + 2, cy + ry + 7], 2, FAR_TEAM);
      return;
    }
    // His own back, in the glass, walking away.
    ink.blob(x, cy - 2.6, 2, 2.2, ['R', 'S', 'S']);
    ink.form(cy, cy + 9, (t) => [x - 2.6 - t * 1.6, x + 2.6 + t * 1.6], ['R', 'S', 'S']);
    for (const [dx, dy, i] of [
      [0, -1, 1],
      [-0.8, -0.55, 0],
      [0.8, -0.55, 3],
      [-0.8, 0.55, 2],
      [0.8, 0.55, 4],
    ] as const)
      ink.blob(x - 1 + dx * (rx + 0.6), cy + dy * (ry + 0.8), 1.8, 1.8, PANES[i] as Tones);
    ink.leaf([x - 2, cy + ry], [x - 7, cy + ry + 6], 2.2, TEAM);
    ink.leaf([x, cy + ry], [x + 4, cy + ry + 6], 2.2, FAR_TEAM);
  }

  /** A bow with no wood in it. */
  private bow(ink: Ink, [x, y]: Pt, angle: number, pull: Pt | null): void {
    const { star } = this.k;
    const a = (angle * Math.PI) / 180;
    const half = star === 2 ? 17 : 21;
    const bend = pull ? 8 : 5.6;
    const put = (t: number, s: number): Pt => [
      x + Math.sin(a) * t + Math.cos(a) * s,
      y - Math.cos(a) * t + Math.sin(a) * s,
    ];
    const limb = (u: number): Pt => put(u * half, 1 - u * u * bend + Math.max(0, Math.abs(u) - 0.82) * 14);
    for (const u of [-1, 1]) {
      const nock = limb(u * 0.96);
      ink.limb(pull ?? put(0, 1 - bend * 0.8), nock, 0.35, ['W', 'W', 'W']);
    }
    for (let i = -20; i < 20; i++) {
      const u = i / 20;
      const t = star === 3 ? (PANES[Math.min(4, Math.floor((u + 1) * 2.5))] as Tones) : GLASS;
      ink.limb(limb(u), limb(u + 0.05), 2 - Math.abs(u) * 1, t);
      if (i % 5 === 0) ink.set(...limb(u), 'W');
    }
    if (star === 3)
      for (const u of [-0.55, 0.55])
        crystal(ink, limb(u), put(u * half * 1.2, 6), 1.8, u < 0 ? PANES[4]! : PANES[0]!);
    ink.limb(put(-2.4, 1), put(2.4, 1), 1.5, star === 3 ? GOLD : LEATHER);
    if (pull) {
      ink.limb(pull, put(0, 9), 0.5, GLASS);
      crystal(ink, put(0, 5), put(0, 13), 1.6, GLASS);
    }
  }

  /** What a grinder of lenses walks about under. */
  private bench(ink: Ink, [x, y]: Pt): void {
    ink.form(y - 6, y + 11, (t) => [x - 7 + t, x + 6], ['w', 'x', 'y']);
    for (const o of [-5.4, 2.4, 10]) ink.limb([x - 6, y + o], [x + 6, y + o], 0.7, LEATHER);
    for (const [ox, oy, r] of [
      [-4, -9, 4],
      [3, -11, 5],
      [-7, 4, 3.6],
    ] as const) {
      ink.blob(x + ox, y + oy, r, r, GOLD);
      ink.blob(x + ox, y + oy, r - 1.3, r - 1.3, ['W', 'a', 'b']);
    }
    ink.limb([x - 2, y - 5], [x - 6, y - 15], 0.8, IRON);
  }

  /** The lights that follow a saint; the frame an abbess never quite leaves. */
  private shrine(ink: Ink, [cx, cy]: Pt, wave: number, flow: number): void {
    const { floor } = this.stage;
    if (this.k.star === 2) {
      for (const s of [-1, 1]) {
        const c: Pt = [cx + s * 15 - flow, cy + 1 + Math.sin(wave + s) * 1.4];
        ink.blob(c[0], c[1], 4.6, 6, s < 0 ? GOLD : SILVER);
        looking(ink, c[0], c[1], 3.2, 4.6, wave + s);
        ink.limb([c[0], c[1] + 6], [c[0], c[1] + 9], 0.7, s < 0 ? GOLD : SILVER);
      }
      return;
    }
    const [x, y, rx, ry] = [cx - 1 - flow, cy + 9, 20, Math.min(33, floor - cy - 9)];
    ink.blob(x, y, rx + 2.6, ry, GOLD);
    ink.blob(x, y, rx, ry - 2.6, ['S', 'S', 'S']);
    looking(ink, x, y, rx - 1, ry - 3.6, wave);
    // On the other side it is night, and there are candles.
    ink.each((px, py, ch) => {
      if ('PQRW'.includes(ch)) ink.set(px, py, ch === 'W' ? 'b' : ch === 'P' ? 'R' : 'S');
    });
    for (const [ox, oy] of [
      [-15, -8],
      [-13, 8],
      [15, -6],
      [13, 9],
    ] as const) {
      ink.limb([x + ox, y + oy], [x + ox, y + oy + 4], 0.8, LINEN);
      ink.blob(x + ox, y + oy - 2 + Math.sin(wave + ox) * 0.4, 1.2, 1.8, ['W', '1', '2']);
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      ink.blob(x + Math.cos(a) * (rx + 1.6), y + Math.sin(a) * (ry - 1), 2.2, 2.2, i % 2 ? GLASS : GOLD);
    }
  }

  /** Panes round a middle, turning. */
  private wheel(ink: Ink, [cx, cy]: Pt, wave: number): void {
    const turn = wave / 2;
    for (let y = -27; y <= 27; y++)
      for (let x = -27; x <= 27; x++) {
        const d = Math.hypot(x, y);
        const a = (((Math.atan2(y, x) + turn) / (Math.PI * 2)) * 10 + 20) % 10;
        const i = Math.floor(a);
        const f = Math.abs(a - i - 0.5) * 2;
        const reach = (i % 2 ? 21 : 27) - f * (i % 2 ? 2 : 7);
        if (d > reach || d < 8) continue;
        const t = PANES[i % 5] as Tones;
        const ring = Math.abs(d - 16.6) < 0.7;
        ink.set(
          cx + x,
          cy + y,
          f > 0.9 - 1.2 / d || ring ? 'S' : d > 16.6 ? (x + y < 0 ? t[0] : t[1]) : x + y < 0 ? t[1] : t[2],
        );
      }
  }

  /** One piece, on end, with something looking out of it. */
  private sliver(ink: Ink, x: number, floor: number, wave: number, reach: number): void {
    const y = Math.min(this.stage.floor, floor);
    const push = reach > 13 ? 3 : 0;
    for (const [ox, h, r, t] of [
      [-9, 17, 3, PANES[4]],
      [9, 20, 3.2, PANES[0]],
      [-5.4, 27, 3.6, GLASS],
      [5.6, 30, 3.8, PANES[2]],
    ] as const)
      crystal(
        ink,
        [x + ox * 0.5, y - 1],
        [x + ox * 1.8 + push + Math.sin(wave + ox) * 0.6, y - h],
        r,
        t as Tones,
      );
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      const half = u < 0.36 ? 1.6 + (u / 0.36) * 5.8 : ((1 - u) / 0.64) * 7.4;
      for (let o = -half; o <= half; o += 0.5)
        ink.set(
          x + push * u + o,
          y - i,
          Math.abs(o) < 0.5 && u > 0.55 ? 'W' : o < -half * 0.2 ? 'a' : o < half * 0.5 ? 'b' : 'c',
        );
    }
    ink.limb([x - 7, y - 10], [x + 6.6, y - 8.6], 1.8, TEAM);
    ink.leaf([x + 5, y - 9], [x + 11, y - 3 + Math.sin(wave)], 2.4, TEAM);
    ink.leaf([x + 4, y - 9], [x + 5.6, y - 1.6], 2, FAR_TEAM);
    for (const o of [-2.6, 2.6]) {
      ink.blob(x + o + 0.6 + push * 0.5, y - 19, 1.7, 2.2, ['F', 'F', 'F']);
      ink.set(x + o + push * 0.5, y - 20, 'W');
    }
    if (push) ink.blob(x + 1.6, y - 14.6, 1.4, 1.2, ['F', 'F', 'F']);
  }

  /** Down. Glass goes the way glass goes. */
  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x0 = this.stage.anchor.x - 22;
    if (body === 'glass' || body === 'sliver') {
      const n = body === 'sliver' ? 9 : 10 + star * 4;
      for (let i = 0; i < n; i++) {
        const u = scatter(i * 5 + star);
        const c: Pt = [x0 + 2 + u * (30 + star * 6), f - 1 - scatter(i * 3 + 9) * 3 * Math.sin(u * 3)];
        const up = i % 2 ? 0.25 : 1;
        crystal(
          ink,
          [c[0] - 2, c[1]],
          [c[0] + (scatter(i * 11 + 2) - 0.5) * 12, c[1] - (4 + scatter(i * 17) * (5 + star)) * up],
          2.1,
          i % 3 ? GLASS : (PANES[i % 5] as Tones),
        );
      }
      ink.limb([x0 + 10, f - 2], [x0 + 26, f - 1], 2, TEAM);
      return this.add(ink, 'fallen');
    }
    const y = f - 4;
    const flesh = star === 3 ? GLASS : SKIN;
    const legs: Tones =
      body === 'ward'
        ? star === 1
          ? LINEN
          : SILVER
        : star === 3
          ? GLASS
          : body === 'lens'
            ? LEATHER
            : NIGHT;
    if (body === 'sister') ink.form(f - 7, f, (t) => [x0 - 3 - t * 2, x0 + 17], star === 3 ? LINEN : SILVER);
    else {
      ink.limb([x0 + 13, y + 1], [x0 + 5, f - 2], 2.6, legs);
      ink.limb([x0 + 5, f - 2], [x0, f - 2], 2, legs);
      ink.limb([x0, f - 2], [x0 - 1, f - 6], 1.7, IRON);
    }
    const coat: Tones =
      body === 'echo' && star < 3
        ? NIGHT
        : star === 3 && (body === 'lens' || body === 'sister')
          ? LINEN
          : SILVER;
    ink.limb([x0 + 13, y], [x0 + 24, y - 0.4], body === 'ward' ? 5 : 4, coat);
    ink.limb([x0 + 12, y - 2.4], [x0 + 13, f - 1], 2.3, TEAM);
    ink.limb([x0 + 14, y - 3], [x0 + 20, y - 3], 1.4, TEAM);
    ink.limb([x0 + 23, y + 2], [x0 + 15, f - 1], 1.9, flesh);
    const head = new Ink(120, 120, 118);
    if (k.gear) gearBehind(head, k.gear, 50, 60, 0);
    if (k.face) head.stamp(MIRROR_FACES[k.face], 50, 60);
    if (k.gear) gearOver(head, k.gear, 50, 60, 0);
    head.each((x, py, ch) => {
      if (py > 71 || py < 48 || x < 48) return;
      ink.set(x0 + 27 + (70 - py), Math.min(f, f + 1 - Math.max(0, x - 51)), ch);
    });
    if (body === 'echo' && star === 2) silvered(ink, (x) => x > x0 + 18);
    // What he was carrying has come to more of it.
    for (let i = 0; i < 4 + star * 2; i++) {
      const c: Pt = [x0 - 6 + scatter(i * 7) * 48, f - 0.6];
      crystal(ink, [c[0] - 2, c[1]], [c[0] + 3, c[1] - 2 - scatter(i) * 3], 1.5, GLASS);
    }
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'hand' || weapon === 'splinter') return [];
    const ink = this.canvas();
    const { w: wide, floor } = this.stage;
    if (weapon === 'glassbow') this.bow(ink, [wide - 26, floor - 2], 90, null);
    else {
      const w = weaponAt(weapon, 270, null);
      ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    }
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: MirrorFolk, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  const glass = k.body === 'glass' || k.body === 'sliver';
  return {
    holds: holdsOf(k),
    style:
      k.weapon === 'glassbow'
        ? 'shoot'
        : k.body === 'shard'
          ? 'throw'
          : k.body === 'ward' || k.body === 'echo'
            ? 'melee'
            : 'spell',
    hover: glass,
    armBusy: k.body === 'ward' || k.body === 'echo',
    shield: k.body === 'ward',
    slashX: 62,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: glass ? 0 : 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: glass ? 1 : 5, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: glass ? 2 : 8, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function mirrorfolk(k: MirrorFolk): SpriteDef {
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
      offhand: k.body === 'ward' ? 'looking glass' : null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'mirror', legs: 'mirror', garb: 'mirror', trim: 'mirror', headwear: 'mirror' },
    },
    keys: mirrorKeys(k),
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
