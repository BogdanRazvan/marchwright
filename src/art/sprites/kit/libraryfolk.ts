/**
 * The Living Library's body builder (spec 0156), drawn from joints (`joints.ts`) like the other faction kits:
 *
 *   quill    writes; the second does it with four hands
 *   stacks   carries the shelves; the last is one
 *   note     very small, at the foot of things
 *   snail    a knight on a snail, as found in margins
 *   errata   a man who has been struck out
 *   worm     a boy with a book on his nose
 *   wyrm     paper from the waist down
 *   dragon   paper altogether
 *   ink      spilled, and got up again
 *   tale     somebody telling a story, and then the end of it
 *   paper    a worm folded out of a page
 *
 * One idea grows with the stars: the book takes over. A first star reads it; a second has its pages in him; a third is in it.
 */
import { at, frame } from '../build';
import { SPRITE_RAMPS } from '../ramps';
import type { SpriteDef, SpriteKey, SpritePart, SpritePlacement } from '../types';
import { drawDragon, fallenDragon, type DragonLook } from './dragons';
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
import type { LibraryWeapon } from './libraryArms';
import {
  fold,
  gearBehind,
  gearOver,
  LIBRARY_FACES,
  openBook,
  pages,
  shelf,
  written,
  type LibraryFace,
  type LibraryGear,
} from './libraryHeads';

export interface LibraryFolk {
  readonly unit: string;
  readonly star: 1 | 2 | 3;
  readonly body:
    'quill' | 'stacks' | 'note' | 'snail' | 'errata' | 'worm' | 'wyrm' | 'dragon' | 'ink' | 'tale' | 'paper';
  readonly weapon: LibraryWeapon | 'hand';
  readonly face?: LibraryFace;
  readonly gear?: LibraryGear;
  readonly skin?: 'skinLight' | 'skinTan' | 'skinDark';
  readonly hair?: string;
}

const DEEPER = deeper([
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
  'rqu',
  '123',
  '0%&@',
  '49g',
]);
const SKIN: Tones = ['k', 'l', 'm'];
const FAR_SKIN: Tones = ['l', 'm', 'm'];
const VELLUM: Tones = ['P', 'Q', 'R'];
const FAR_VELLUM: Tones = ['Q', 'R', 'S'];
const PAGE: Tones = ['W', 'z', 'd'];
const FAR_PAGE: Tones = ['z', 'd', 'D'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const INK: Tones = ['n', 'e', 'f'];
const FAR_INK: Tones = ['e', 'f', 'f'];
const GOLD: Tones = ['Y', 'G', 'H'];
const IRON: Tones = ['I', 'J', 'K'];
const FAR_IRON: Tones = ['J', 'K', '7'];
const LEATHER: Tones = ['L', 'M', 'N'];
const FAR_LEATHER: Tones = ['M', 'N', 'N'];
const WOOD: Tones = ['w', 'x', 'y'];
const RED: Tones = ['r', 'q', 'u'];
const FAR_RED: Tones = ['q', 'u', 'u'];

function libraryKeys(k: LibraryFolk): Record<string, SpriteKey> {
  const group = (ramp: string, letters: string): Record<string, SpriteKey> => {
    const n = SPRITE_RAMPS[ramp]?.length ?? 1;
    return Object.fromEntries([...letters].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
  };
  return {
    o: { ramp: 'outline', tone: 0 },
    F: { ramp: 'outline', tone: 0 },
    ...group(k.skin ?? 'skinLight', 'klm'),
    ...group(k.hair ?? 'hairDark', 'hij'),
    ...group('vellum', 'PQRS'),
    ...group('team', 'TUVX'),
    ...group('linen', 'WzdD'),
    ...group('night', 'nef'),
    ...group('gold', 'YGH8'),
    ...group('darkSteel', 'IJK7'),
    ...group('wood', 'wxy'),
    ...group('leather', 'LMN'),
    ...group('crimson', 'rqu'),
    ...group('ember', '123'),
    ...group('saffron', 'abc'),
    // The paper dragon's scales and wings.
    ...group('vellum', '0%&@'),
    ...group('linen', '49g'),
    ...signatureKeys(factionOf(k.unit), SPRITE_RAMPS),
  };
}

// ---------- how each body holds what it holds ----------

const WRITE: Record<Beat, Hold> = {
  rest: { main: [14, 9], off: [-8, 9], angle: 14 },
  up: { main: [13, -4], off: [-12, -3], angle: 10 },
  fwd: { main: [15, 1], off: [-9, 4], angle: 30 },
  strike: { main: [18, 5], off: [-9, 7], angle: 64 },
};
const HUSH: Record<Beat, Hold> = {
  rest: { main: [18, 12], off: [-9, 12], angle: 20 },
  up: { main: [12, -8], off: [-9, 10], angle: -26 },
  fwd: { main: [20, -1], off: [-9, 11], angle: 56 },
  strike: { main: [21, 9], off: [-11, 12], angle: 98 },
};
const READ: Record<Beat, Hold> = {
  rest: { main: [9, 8], off: [-4, 9], angle: 0 },
  up: { main: [12, -6], off: [-6, 8], angle: 0 },
  fwd: { main: [15, 1], off: [-5, 8], angle: 0 },
  strike: { main: [19, 4], off: [-6, 8], angle: 0 },
};
const JOUST: Record<Beat, Hold> = {
  rest: { main: [10, 8], off: [6, 10], angle: 44 },
  up: { main: [7, -3], off: [5, 9], angle: 22 },
  fwd: { main: [11, 3], off: [6, 9], angle: 74 },
  strike: { main: [15, 6], off: [7, 9], angle: 92 },
};
const DAUB: Record<Beat, Hold> = {
  rest: { main: [15, 12], off: [-13, 14], angle: 40, offAngle: 214 },
  up: { main: [9, -9], off: [-15, 4], angle: -30, offAngle: 236 },
  fwd: { main: [18, -1], off: [-12, 9], angle: 54, offAngle: 222 },
  strike: { main: [21, 9], off: [-14, 8], angle: 100, offAngle: 246 },
};
const POUND: Record<Beat, Hold> = {
  rest: { main: [22, 20], off: [-20, 21], angle: 28 },
  up: { main: [13, -10], off: [-14, 6], angle: -30 },
  fwd: { main: [21, 1], off: [-13, 14], angle: 50 },
  strike: { main: [23, 13], off: [-15, 15], angle: 96 },
};

const KEEP: Record<Beat, Hold> = {
  rest: { main: [23, 16], off: [-20, 18], angle: 16 },
  up: { main: [17, -9], off: [-20, 12], angle: -26 },
  fwd: { main: [25, 0], off: [-20, 14], angle: 56 },
  strike: { main: [26, 11], off: [-20, 15], angle: 98 },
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
const TALL = stage(W + 24, 26, 18, [20, 20]);
const SPREAD = stage(W + 58, 28, 34, [42, 14]);
const stageOf = (k: LibraryFolk): Stage =>
  k.body === 'snail' || k.body === 'dragon' || (k.body === 'tale' && k.star === 3)
    ? SPREAD
    : k.star === 3 || k.gear === 'flathat' || (k.body === 'tale' && k.star === 2) || k.body === 'wyrm'
      ? TALL
      : STAND;
const holdsOf = (k: LibraryFolk): Record<Beat, Hold> =>
  ({
    quill: WRITE,
    stacks: k.star === 3 ? KEEP : HUSH,
    note: WRITE,
    snail: JOUST,
    errata: WRITE,
    worm: READ,
    wyrm: WRITE,
    dragon: WRITE,
    ink: k.star === 1 ? DAUB : POUND,
    tale: k.star === 3 ? WRITE : READ,
    paper: READ,
  })[k.body];

const PAPER_DRAGON: DragonLook = {
  legs: 4,
  leg: 20,
  long: 24,
  deep: 9.4,
  neck: 25,
  wing: 42,
  tail: 32,
  z: 1.16,
  horns: 1,
  tones: ['0', '%', '&'],
  far: ['%', '&', '@'],
  eye: ['1', '2', 'F'],
};

/** Flat facets over what is drawn in vellum and linen: folded, not grown. */
function creased(ink: Ink): void {
  const to: [number, number, string][] = [];
  ink.each((x, y, ch) => {
    const ramp = '0%&@'.includes(ch) ? '0%&@' : '49g'.includes(ch) ? '49g' : '';
    if (!ramp) return;
    const [a, b] = [Math.floor((x + y) / 14), Math.floor((x - y + 200) / 19)];
    const crease = (x + y) % 14 === 0 || (x - y + 200) % 19 === 0;
    const i = ramp.indexOf(ch) + (crease ? 1 : (a + b) % 2 ? -1 : 0);
    to.push([x, y, ramp.charAt(Math.max(0, Math.min(ramp.length - 1, i)))]);
  });
  for (const [x, y, ch] of to) ink.set(x, y, ch);
}

class Drawer {
  readonly parts = new Map<string, SpritePart>();
  private readonly seen = new Map<string, SpritePlacement[]>();
  readonly stage: Stage;

  constructor(private readonly k: LibraryFolk) {
    this.stage = stageOf(k);
    for (const p of [
      { id: 'bolt', rows: BOLT },
      { id: 'slash', rows: SLASH },
      SIGNATURE_PARTS['sig_library_books'] as SpritePart,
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

  private books(x: number, y: number): SpritePlacement {
    return at(
      'sig_library_books',
      Math.max(2, Math.round(x)),
      Math.min(this.stage.floor - 16, Math.max(2, Math.round(y))),
    );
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
    const under = this.canvas();
    const over = this.canvas();
    const x0 = this.stage.anchor.x - 1 + (p.dx ?? 0);
    if (body === 'dragon') return this.dragon(under, over, p, id);
    if (body === 'paper') {
      const top = this.worm(under, x0 + lean, p);
      return [this.books(top[0] - 7, top[1] - 13), ...this.add(under, `${id}u`)];
    }
    const seat = body === 'snail' ? this.snail(under, x0, p) : null;
    const shelved = body === 'stacks' && star === 3;

    const table = {
      quill: { stand: 16 + more, back: 12.6 + more * 0.8, wide: 5.6 + more * 0.7, waist: 4.6, neck: 11 },
      stacks: {
        stand: 13.6 + more * 2,
        back: 15 + more * (star === 3 ? 4 : 2),
        wide: 8 + more * 1.8,
        waist: 7.4 + more,
        neck: 10,
      },
      note: { stand: 9, back: 10, wide: 5, waist: 4.8, neck: 10 },
      snail: { stand: 0, back: 11, wide: 5.6, waist: 4.6, neck: 11 },
      errata: { stand: 24, back: 14, wide: 6.6, waist: 4, neck: 12 },
      worm: { stand: 13, back: 12, wide: 6.2, waist: 6, neck: 10 },
      wyrm: { stand: 19, back: 13, wide: 6.6, waist: 4.8, neck: 11 },
      ink: {
        stand: 7 + more * 3.4,
        back: 15 + more * 5.4,
        wide: 7 + more * 4.4,
        waist: 7.4 + more * 1.2,
        neck: 9,
      },
      tale: { stand: 17 + more * 2, back: 12.6 + more * 0.8, wide: 5.6 + more * 0.7, waist: 4.6, neck: 11 },
    }[body];
    const { stand, back, wide, waist, neck } = table;
    const stoop = {
      quill: 1,
      stacks: 1,
      note: 0,
      snail: 1,
      errata: 1,
      worm: 2,
      wyrm: 1,
      ink: more * 1.6,
      tale: 0,
    }[body];
    const hip: Pt = seat ? [seat[0], seat[1] - 2] : [x0, floor - stand + sink];
    const chest: Pt = [hip[0] + lean * (seat ? 0.6 : 1) + stoop, hip[1] - back + Math.max(0, sink - 6) * 0.3];
    const [cx, cy] = [Math.round(chest[0]), Math.round(chest[1])];
    const [hx, hy] = p.head ?? [0, 0];
    const headAt: Pt = [
      cx -
        5 +
        hx +
        { quill: 1, stacks: 0, note: 0, snail: 1, errata: 1, worm: 2, wyrm: 1, ink: 1 + more, tale: 0 }[body],
      cy - neck + hy,
    ];
    const nearSh: Pt = [chest[0] - wide + 1.2, chest[1] + 3.2 + (shelved ? 3 : 0)];
    const farSh: Pt = [chest[0] + wide - 1.4, chest[1] + 3.2 + (shelved ? 3 : 0)];
    const hand = add(chest, p.main);
    const offHand = add(chest, p.off ?? [-7, 12]);
    const line = (t: number): number => lerp(chest[0], hip[0], t);
    const trunk = (t: number, out = 0): Pt => {
      const h = lerp(wide, waist, t ** 0.8) + out;
      return [line(t) - h, line(t) + h - 1];
    };

    // ---- behind it all ----
    const cloak = (bottom: number, out: number, tones: Tones, torn: number): void =>
      rear.cloth({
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
    if (body === 'quill' && star === 3) this.capital(rear, [cx - 1 - flow, cy + 3], wave);
    if (body === 'errata') {
      // The strokes went through the paper.
      const c: Pt = [cx - flow, cy + 4];
      for (const s of [-1, 1]) {
        rear.limb([c[0] - s * 23, c[1] - 25], [c[0] + s * 21, c[1] + 23], 3, s < 0 ? RED : FAR_RED);
        rear.leaf([c[0] + s * 18, c[1] + 20], [c[0] + s * 27, c[1] + 28], 2.6, s < 0 ? RED : FAR_RED);
      }
      pages(
        rear,
        [
          [c[0] - 25, c[1] + 2],
          [c[0] + 25, c[1] - 6],
          [c[0] - 3, c[1] - 32],
        ],
        wave,
        4,
      );
    }
    if (body === 'wyrm') {
      for (const [s, a, l] of [
        [1, 0.5, 20],
        [-1, 0.9, 24],
        [-1, 0.4, 26],
      ] as const) {
        const b = a + Math.sin(wave) * 0.08 + (p.main[1] < -3 ? 0.2 : 0);
        const tip: Pt = [cx + s * Math.cos(b) * l, cy + 4 - Math.sin(b) * l];
        fold(rear, [[cx, cy + 3], tip, [cx + s * l * 0.8, cy + 10], [cx, cy + 9]], s < 0 ? PAGE : FAR_PAGE);
      }
      written(rear, [cx - 26, cx + 20], [cy - 14, cy + 9], 'Wz', 'D');
    }
    if (body === 'tale') this.story(rear, [cx, cy], wave, flow, p.main[1] < -3 ? 1 : 0);
    if (body === 'stacks' && star === 1) cloak(cy + 19, 2, FAR_VELLUM, 2);
    if (body === 'snail') cloak(hip[1] + 2, 6, TEAM, 5);
    if (body === 'note') cloak(floor - 3, 4, TEAM, 3);
    if (k.gear && body !== 'ink') gearBehind(rear, k.gear, headAt[0], headAt[1], wave);

    // ---- legs ----
    if (seat) {
      const foot: Pt = [hip[0] + 3, hip[1] + 11];
      under.limb([hip[0] + 1, hip[1] + 1], [hip[0] + 5, hip[1] + 5], 2.6, IRON);
      under.limb([hip[0] + 5, hip[1] + 5], foot, 2, IRON);
      under.limb(foot, [foot[0] + 3.6, foot[1] + 0.4], 1.6, FAR_IRON);
    } else if (body === 'wyrm') this.coil(under, hip, x0, wave, p.gait);
    else if (
      body !== 'errata' &&
      !(body === 'tale' || (body === 'quill' && star > 1)) &&
      !(body === 'ink' && star === 1)
    ) {
      const spread =
        body === 'ink' ? 6 + more * 1.6 : body === 'stacks' ? 5.4 + more * 1.2 : body === 'note' ? 3 : 4.4;
      const thick = body === 'ink' ? 4 + more * 0.8 : body === 'stacks' ? 3.2 + more * 0.3 : 2.5;
      for (const [side, d, far] of [
        [1, p.far, true],
        [-1, p.near, false],
      ] as const) {
        const from: Pt = [hip[0] + side * spread * 0.6, hip[1] + 1];
        const foot: Pt = [x0 + side * spread + (d?.[0] ?? 0), floor - 1.7 + (d?.[1] ?? 0)];
        const bone = Math.max(3, (stand - 2) / 2 + 0.8);
        const knee = joint(from, foot, bone, bone, -1);
        const cloth: Tones =
          body === 'ink'
            ? far
              ? FAR_INK
              : INK
            : shelved
              ? far
                ? FAR_IRON
                : IRON
              : body === 'note'
                ? far
                  ? FAR_RED
                  : RED
                : far
                  ? FAR_LEATHER
                  : LEATHER;
        under.limb(from, knee, thick, cloth);
        under.limb(knee, foot, thick - 0.3, body === 'note' ? (far ? FAR_PAGE : PAGE) : cloth);
        under.limb(
          [foot[0] - (body === 'ink' ? 3 : 0.6), foot[1]],
          [foot[0] + 3.8, foot[1] + 0.2],
          body === 'ink' ? 2 : 1.8,
          body === 'ink' ? cloth : far ? FAR_IRON : IRON,
        );
      }
    }

    if (body === 'ink') this.ink(under, { hip, chest, wide, waist, back, x0, wave, flow });
    else if (shelved) this.bookcase(under, [cx, cy], hip, wave);
    else this.trunk(under, { hip, chest, wide, waist, back, trunk, line, sway, flow, wave });

    // ---- over it ----
    const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
    const raise = (deep: number, draw: (ink: Ink) => void): void => over.raise(deep, draw, beneath, DEEPER);
    const long = body === 'ink' ? 9 + more * 3 : body === 'stacks' ? 12 : body === 'note' ? 9 : 11;
    const reachOf = (from: Pt, to: Pt): Pt => {
      const r = Math.min(long, Math.max(5.4, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
      return joint(from, to, r, r, 1);
    };
    const carry = (ink: Ink, kind: LibraryWeapon, angle: number, h: Pt): void => {
      const w = weaponAt(kind, angle, null);
      ink.stamp(w.part.rows, Math.round(h[0]) - w.grip[0], Math.round(h[1]) - w.grip[1]);
    };
    if (body === 'quill' && star === 2)
      // The other two hands. They are on a different page.
      for (const [far, s] of [
        [true, 1],
        [false, -1],
      ] as const) {
        const h: Pt = [cx + s * 15, cy - 3 + Math.sin(wave + s) * 1.6 + p.main[1] * 0.2];
        const from: Pt = [far ? farSh[0] : nearSh[0], cy + 6];
        raise(1, (ink) => {
          carry(ink, 'bigquill', s * 24 + Math.round(Math.sin(wave + s) * 1.4) * 6, h);
          this.arm(ink, from, joint(from, h, 9, 9, s), h, far);
        });
      }
    raise(1, (ink) => {
      if (k.weapon !== 'hand') carry(ink, k.weapon, p.angle, hand);
      this.arm(ink, farSh, reachOf(farSh, hand), hand, true);
    });
    raise(2, (ink) => {
      if (body === 'ink') {
        this.inkHead(ink, [headAt[0] + 5, headAt[1] + 5], wave, p.main[0] >= 19);
        return;
      }
      const flesh: Tones =
        body === 'errata' || (body === 'tale' && star === 3)
          ? FAR_INK
          : body === 'wyrm'
            ? FAR_VELLUM
            : FAR_SKIN;
      ink.limb([cx, cy + 2], [headAt[0] + 6, headAt[1] + 8], body === 'stacks' ? 3.4 : 2.3, flesh);
      if (k.gear === 'stackhood' || k.gear === 'patchhood' || k.gear === 'endhood')
        gearBehind(ink, k.gear, headAt[0], headAt[1], wave);
      if (k.face) ink.stamp(LIBRARY_FACES[k.face], Math.round(headAt[0]), Math.round(headAt[1]));
      if (k.gear) gearOver(ink, k.gear, headAt[0], headAt[1], wave);
    });
    raise(1, (ink) => {
      if (body === 'ink' && star === 1) carry(ink, 'nibknife', p.offAngle ?? 214, offHand);
      this.arm(ink, nearSh, reachOf(nearSh, offHand), offHand, false);
      if (body === 'stacks' && !shelved) this.guard(ink, offHand);
      if (body === 'quill' && star !== 2) this.held(ink, offHand, star === 3 ? GOLD : LEATHER);
      if (body === 'worm') openBook(ink, [offHand[0] + 3, offHand[1] + 3], 8, 8, RED, wave);
      if (body === 'tale' && star < 3) {
        openBook(ink, [offHand[0] + 3, offHand[1] + 3], star === 1 ? 8 : 9, 6, star === 1 ? TEAM : RED, wave);
        ink.leaf(
          [offHand[0] + 3, offHand[1] + 4],
          [offHand[0] + 2, offHand[1] + 13 + Math.sin(wave)],
          1.4,
          RED,
        );
      }
    });
    if (body === 'tale' && star < 3) this.rising(over, [offHand[0] + 3, offHand[1] - 6], wave);

    const pack: SpritePlacement =
      body === 'snail'
        ? this.books(x0 - 22, floor - 47 + sink * 0.4)
        : this.books(
            cx - wide - (body === 'ink' ? 5 + more * 2 : 9) - flow,
            cy + (body === 'note' ? -3 : body === 'ink' ? -7 : -2),
          );
    return [...this.add(rear, `${id}r`), pack, ...this.add(under, `${id}u`), ...this.add(over, `${id}o`)];
  }

  // ---------- people ----------

  private arm(ink: Ink, from: Pt, elbow: Pt, to: Pt, far: boolean): void {
    const { body, star } = this.k;
    const shelved = body === 'stacks' && star === 3;
    const more = star - 1;
    const thick = {
      quill: 2.1,
      stacks: 3 + more * 0.3,
      note: 1.8,
      snail: 2.3,
      errata: 2,
      worm: 2.4,
      wyrm: 2.2,
      dragon: 1,
      ink: 2.4 + more * 1.5,
      tale: 2.1,
      paper: 1,
    }[body];
    const paper = far ? FAR_PAGE : PAGE;
    const ink_ = far ? FAR_INK : INK;
    const flesh: Tones =
      body === 'ink' || body === 'errata'
        ? ink_
        : body === 'wyrm' || (body === 'tale' && star === 3)
          ? paper
          : shelved
            ? far
              ? FAR_IRON
              : IRON
            : far
              ? FAR_SKIN
              : SKIN;
    const cloth: Tones = {
      quill: star === 2 ? (far ? FAR_RED : RED) : far ? FAR_VELLUM : VELLUM,
      stacks: shelved ? flesh : star === 2 ? paper : far ? FAR_LEATHER : LEATHER,
      note: far ? FAR_VELLUM : VELLUM,
      snail: far ? FAR_IRON : IRON,
      errata: paper,
      worm: far ? FAR_TEAM : TEAM,
      wyrm: far ? FAR_RED : RED,
      dragon: paper,
      ink: ink_,
      tale: star === 3 ? ink_ : star === 2 ? (far ? FAR_VELLUM : VELLUM) : far ? FAR_RED : RED,
      paper,
    }[body];
    const mid = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
    ink.blob(from[0], from[1], thick + 0.8, thick + 0.6, cloth);
    ink.limb(from, elbow, thick, cloth);
    ink.limb(
      elbow,
      to,
      thick - (body === 'ink' ? -0.6 : 0.4),
      body === 'stacks' && star === 2 ? flesh : cloth,
    );
    if (body === 'ink') {
      // It has not dried.
      for (const [f, h] of [
        [0.2, 5],
        [0.6, 3.6],
      ] as const)
        ink.leaf([mid(f)[0], mid(f)[1]], [mid(f)[0] - 0.4, mid(f)[1] + thick + h], 1.2, cloth);
      ink.set(from[0] - thick * 0.4, from[1] - thick * 0.4, 'W');
      ink.set(mid(0.4)[0] - 1, mid(0.4)[1] - thick * 0.6, 'W');
      ink.blob(to[0], to[1], thick + 0.8 + more * 0.6, thick + 0.8 + more * 0.6, cloth);
      return;
    }
    if (body === 'tale' || (body === 'quill' && star === 3) || body === 'errata') {
      const [sx, sy] = [lerp(elbow[0], to[0], 0.4), Math.min(elbow[1], to[1])];
      ink.form(sy - 1, sy + 7 + star, (t) => [sx - 2.4 - t * 1.2, sx + 3 - t * 0.6], cloth);
      ink.limb(
        [sx - 3.4, sy + 7 + star],
        [sx + 2.4, sy + 7 + star],
        0.7,
        star === 3 ? GOLD : star === 2 ? RED : GOLD,
      );
    } else if (body === 'quill') {
      // Sleeve guards, black to the elbow.
      ink.limb(mid(0.2), mid(0.8), thick, ink_);
    } else if (body === 'snail') {
      ink.blob(from[0], from[1] - 0.6, thick + 1.8, thick + 1, far ? FAR_IRON : IRON);
      ink.limb(mid(0.4), mid(0.8), thick, GOLD);
    } else if (shelved) {
      ink.blob(from[0], from[1], thick + 2.2, thick + 1.6, far ? FAR_IRON : IRON);
      ink.limb([from[0] - 3, from[1] + 2], [from[0] + 3, from[1] + 2], 0.6, GOLD);
      for (const f of [0.3, 0.7]) ink.limb(mid(f), mid(f + 0.05), thick + 0.4, GOLD);
    } else if (body === 'stacks') ink.limb(mid(0.7), mid(0.85), thick, star === 1 ? PAGE : LEATHER);
    else if (body === 'worm' || body === 'note') ink.limb(mid(0.7), mid(0.9), thick, PAGE);
    else if (body === 'wyrm') {
      ink.limb(mid(0.1), mid(1), thick - 0.6, flesh);
      ink.limb(mid(0.1), mid(0.15), thick + 0.4, GOLD);
    }
    const r = {
      quill: 1.8,
      stacks: 2.5,
      note: 1.6,
      snail: 2,
      errata: 1.8,
      worm: 2,
      wyrm: 1.8,
      dragon: 1,
      tale: 1.8,
      paper: 1,
    }[body];
    ink.blob(to[0], to[1], r, r, body === 'snail' ? (far ? FAR_IRON : IRON) : flesh);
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
        Math.min(floor, to),
        (u) => [
          hip[0] - half - u * open - flow * u * 2.4 + sway(u) * 0.7,
          hip[0] + half - 1 + u * open - flow * u * 1.8 + sway(u) * 0.7,
        ],
        t,
        wave,
      );
    const stole = (half: number, to: number, t: Tones): void =>
      ink.form(
        cy + 1,
        to,
        (u) => [
          line(Math.min(1, u * 2.2)) - half - u - flow * u * 2,
          line(Math.min(1, u * 2.2)) + half - 1 + u - flow * u * 2,
        ],
        t,
      );
    if (body === 'quill') {
      if (star === 1) {
        skirt(waist + 0.4, hip[1] + 8, 'PQRS', 2);
        ink.form(cy, hip[1] + 1, (t) => trunk(t), VELLUM);
        // An apron. It was one colour once.
        ink.form(
          cy + 3,
          hip[1] + 9,
          (t) => [line(Math.min(1, t * 1.6)) - 3.4 - t, line(Math.min(1, t * 1.6)) + 3 + t],
          TEAM,
        );
        for (const [dx, dy, r] of [
          [-1.6, 7, 1.5],
          [1.8, 13, 1.9],
          [-2.4, 17, 1.2],
        ] as const)
          ink.blob(hip[0] + dx, cy + dy, r, r, INK);
        belt(1, LEATHER);
        ink.form(hip[1] + 0.6, hip[1] + 5.4, () => [hip[0] + 3, hip[0] + 6.6], IRON);
        ink.limb([hip[0] + 3.4, hip[1]], [hip[0] + 6, hip[1]], 0.8, GOLD);
        return;
      }
      const cloth = star === 2 ? 'PQRS' : 'WzdD';
      skirt(waist, floor, cloth, 5 + star);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 2 ? VELLUM : PAGE);
      written(ink, [hip[0] - 16, hip[0] + 14], [cy + 6, floor - 5], 'PQWz', star === 2 ? 'S' : 'H', 3);
      if (star === 3) {
        // A border down each side, vines and all.
        for (const s of [-1, 1])
          for (let i = 0; i < 9; i++) {
            const u = i / 8;
            const c: Pt = [hip[0] + s * (waist + u * 6) - flow * u * 2, lerp(hip[1], floor - 2, u)];
            ink.blob(c[0] - s * 1.4, c[1], 1.5, 1.5, i % 3 === 0 ? RED : i % 3 === 1 ? GOLD : TEAM);
          }
      }
      stole(2.8, floor - 5, TEAM);
      ink.limb([hip[0] - 4.4 - flow * 2, floor - 5], [hip[0] + 3.4 - flow * 2, floor - 5], 1, GOLD);
      ink.form(cy, cy + 3.4, (t) => [chest[0] - wide + t, chest[0] + wide - 1 - t], star === 2 ? RED : GOLD);
      belt(1.1, star === 2 ? RED : GOLD);
      return;
    }
    if (body === 'stacks') {
      const coat = star === 1 ? 'PQRS' : 'wxyy';
      skirt(waist, hip[1] + (star === 1 ? 9 : 6), coat, 1.6);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 1 ? VELLUM : PAGE);
      if (star === 1) {
        ink.form(cy, hip[1] + 2, (t) => [line(t) - 2.6 + t, line(t) + 2 - t], PAGE);
        for (let i = 0; i < 4; i++) ink.set(line(0.5), cy + 4 + i * 3, 'F');
        ink.limb([chest[0] - wide * 0.6, cy + 0.6], [chest[0], cy + 4], 1.6, TEAM);
        ink.limb([chest[0] + wide * 0.5, cy + 0.6], [chest[0], cy + 4], 1.6, TEAM);
        ink.leaf([chest[0], cy + 3], [chest[0] - 1, cy + 13], 2.2, TEAM);
      } else {
        // Shirt, waistcoat, and index cards in every pocket.
        ink.form(cy, hip[1] + 2, (t) => [trunk(t)[0], line(t) - 1.6 - t * 1.4], TEAM);
        ink.form(cy, hip[1] + 2, (t) => [line(t) + 1.8 + t, trunk(t)[1]], FAR_TEAM);
        for (const s of [-1, 1]) {
          const px = hip[0] + s * waist * 0.56;
          ink.form(hip[1] - 7, hip[1] - 4, () => [px - 2, px + 1.6], PAGE);
          ink.limb([px - 3, hip[1] - 3.6], [px + 2.6, hip[1] - 3.6], 0.6, GOLD);
        }
        ink.leaf([chest[0] - 0.4, cy + 3], [chest[0] - 5, cy + 1], 2, RED);
        ink.leaf([chest[0] - 0.4, cy + 3], [chest[0] + 4.6, cy + 1], 2, RED);
      }
      belt(1.4, LEATHER);
      for (const o of [-2, 0, 2])
        ink.limb(
          [hip[0] - waist * 0.6 + o, hip[1] + 1],
          [hip[0] - waist * 0.6 + o * 1.6, hip[1] + 6],
          0.6,
          o ? GOLD : IRON,
        );
      return;
    }
    if (body === 'note') {
      skirt(waist, hip[1] + 5, 'PQRS', 2);
      ink.form(cy, hip[1] + 1, (t) => trunk(t), VELLUM);
      written(ink, [chest[0] - 7, chest[0] + 7], [cy + 5, hip[1] + 4], 'PQ', 'S');
      belt(1, RED);
      // A ruff cut from a doily, or a doily from a ruff.
      for (let i = -3; i <= 3; i++)
        fold(
          ink,
          [
            [chest[0] - 0.5, cy - 1],
            [chest[0] + i * 2.8 - 1.8, cy + 4.6],
            [chest[0] + i * 2.8 + 1.8, cy + 4],
          ],
          PAGE,
        );
      return;
    }
    if (body === 'snail') {
      ink.form(cy, hip[1] + 2, (t) => trunk(t), IRON);
      ink.form(cy + 2, hip[1] + 5, (t) => [line(t) - 3.6 - t, line(t) + 3.4 + t], TEAM);
      ink.blob(line(0.5), cy + 6.6, 2.2, 2.2, RED);
      ink.limb([chest[0] - wide * 0.8, cy + 1], [chest[0] + wide * 0.7, cy + 1], 1.5, GOLD);
      belt(1.1, LEATHER);
      return;
    }
    if (body === 'errata') {
      // Strips of proof, wound round nobody.
      ink.pleats(
        hip[1] - 2,
        floor,
        (t) => [
          hip[0] - waist - t * 5 - flow * t * 4 + sway(t) * 1.4,
          hip[0] + waist - 1 + t * 3 - flow * t * 3 + sway(t) * 1.4,
        ],
        'neff',
        wave,
      );
      ink.form(cy, hip[1], (t) => trunk(t), INK);
      for (let i = 0; i < 8; i++) {
        const y = cy + 3 + i * 4.6;
        const u = Math.max(0, (y - hip[1]) / (floor - hip[1]));
        const mid = y < hip[1] ? line((y - cy) / back) : hip[0] - u - flow * u * 3.5 + sway(u) * 1.4;
        const half = y < hip[1] ? lerp(wide, waist, (y - cy) / back) : waist + u * 3.6;
        if (y > floor - 2) break;
        ink.limb(
          [mid - half, y + (i % 2 ? 1.4 : -0.6)],
          [mid + half - 1, y + (i % 2 ? -0.8 : 1.2)],
          1.3,
          i % 2 ? PAGE : VELLUM,
        );
        if (i % 3 === 1) ink.limb([mid - half - 1, y + 1.4], [mid + half, y - 0.8], 0.5, RED);
      }
      for (const o of [-4, 3])
        ink.leaf([hip[0] + o, floor - 9], [hip[0] + o * 1.6 - flow * 5 + sway(1) * 2, floor - 1], 1.6, PAGE);
      ink.limb([chest[0] - wide * 0.8, cy + 0.8], [chest[0] + wide * 0.7, cy + 0.8], 1.8, TEAM);
      ink.leaf([chest[0] - 3, cy + 1], [chest[0] - 9 - flow * 2, cy + 15 + sway(1)], 2.4, TEAM);
      belt(1.4, TEAM);
      return;
    }
    if (body === 'worm') {
      // Somebody else's jumper.
      ink.form(
        cy,
        hip[1] + 4,
        (t) => [trunk(t)[0] - Math.sin(t * 3) * 1, trunk(t)[1] + Math.sin(t * 3) * 1],
        TEAM,
      );
      for (let y = cy + 4; y < hip[1] + 3; y += 4)
        for (let x = -9; x < 9; x++)
          if (ink.get(Math.round(chest[0] + x), y) && (x + y) % 3) ink.set(chest[0] + x, y, 'W');
      ink.limb([hip[0] - waist, hip[1] + 4], [hip[0] + waist - 1, hip[1] + 4], 1.2, FAR_TEAM);
      ink.limb([chest[0] - 3.6, cy + 0.6], [chest[0] + 3.4, cy + 0.6], 1.6, PAGE);
      return;
    }
    if (body === 'wyrm') {
      ink.form(cy, hip[1] + 3, (t) => trunk(t), RED);
      ink.form(cy, hip[1] + 5, (t) => [line(t) - 2.8, line(t) + 2.4], VELLUM);
      for (let i = 0; i < 4; i++)
        ink.limb([line(0.3) - 2.4, cy + 4 + i * 3], [line(0.3) + 2, cy + 4 + i * 3], 0.4, ['S', 'S', 'S']);
      ink.limb([chest[0] - wide * 0.8, cy + 1], [chest[0] + wide * 0.7, cy + 1], 1.9, TEAM);
      ink.leaf([chest[0] - 4, cy + 1], [chest[0] - 9 - flow * 2, cy + 13 + sway(1)], 2.4, TEAM);
      ink.limb([hip[0] - waist, hip[1] + 2], [hip[0] + waist - 1, hip[1] + 2], 1.5, GOLD);
      return;
    }
    // Whoever is telling it.
    const robe = star === 1 ? 'PQRS' : star === 2 ? 'LMNN' : 'neff';
    skirt(waist, floor, robe, 5 + star);
    ink.form(cy, hip[1] + 1, (t) => trunk(t), star === 1 ? VELLUM : star === 2 ? LEATHER : INK);
    if (star === 2)
      // Every patch is from a different story, and he will tell you which.
      for (const [dx, dy, i] of [
        [-7, 6, 0],
        [5, 9, 1],
        [-6, 14, 2],
        [6, 2, 3],
        [-3, 1, 1],
      ] as const) {
        const c: Pt = [hip[0] + dx - flow * dy * 0.12, hip[1] + dy];
        ink.form(c[1], c[1] + 3.4, () => [c[0] - 1.8, c[0] + 1.8], [RED, VELLUM, GOLD, TEAM][i] as Tones);
      }
    if (star === 3) written(ink, [hip[0] - 16, hip[0] + 14], [cy + 5, floor - 4], 'ne', 'd', 3);
    stole(star === 1 ? 2.4 : 2.8, floor - (star === 1 ? 7 : 5), TEAM);
    if (star === 3) {
      // THE, and under it, END.
      for (const [dx, dy, w] of [
        [-2, 8, 3],
        [-2, 11, 3],
      ] as const)
        ink.limb([line(0.5) + dx, cy + dy], [line(0.5) + dx + w, cy + dy], 0.4, ['W', 'W', 'W']);
      ink.limb(
        [hip[0] - waist - 7 - flow * 2, floor - 1],
        [hip[0] + waist + 6 - flow * 2, floor - 1],
        0.9,
        GOLD,
      );
    }
    ink.form(
      cy,
      cy + 3,
      (t) => [chest[0] - wide + t, chest[0] + wide - 1 - t],
      star === 1 ? RED : star === 2 ? VELLUM : PAGE,
    );
    belt(1, star === 2 ? RED : GOLD);
  }

  /** A closed book, held by the clasp. */
  private held(ink: Ink, [x, y]: Pt, cover: Tones): void {
    ink.form(y - 4, y + 6, () => [x - 4.6, x + 3.6], PAGE);
    ink.form(y - 5, y + 5, () => [x - 5.4, x + 2.6], cover);
    ink.limb([x - 5, y - 5], [x - 5, y + 5], 0.6, FAR_LEATHER);
    ink.form(y - 2, y + 1, () => [x - 2.6, x + 0.6], RED);
  }

  /** What a keeper of books keeps in front of him. */
  private guard(ink: Ink, [x, y]: Pt): void {
    if (this.k.star === 1) {
      // Overdue since before the building.
      ink.form(y - 11, y + 11, () => [x - 6, x + 8], PAGE);
      for (let i = -9; i < 11; i += 2) ink.limb([x + 6.4, y + i], [x + 8, y + i], 0.3, ['D', 'D', 'D']);
      ink.form(y - 12, y + 10, () => [x - 8, x + 6], TEAM);
      ink.form(y - 12, y + 10, () => [x - 8, x - 6], FAR_TEAM);
      for (const [ox, oy] of [
        [-4.6, -11],
        [5, -11],
        [-4.6, 9],
        [5, 9],
      ] as const)
        ink.blob(x + ox, y + oy, 1.8, 1.8, GOLD);
      ink.blob(x + 0.4, y - 1, 3.6, 4.4, GOLD);
      ink.blob(x + 0.4, y - 1, 2.2, 3, ['F', 'F', 'F']);
      ink.set(x, y - 2, 'Y');
      return;
    }
    // A to F.
    const [l, t] = [x - 13, y - 8];
    ink.form(t, t + 27, () => [l, l + 18], WOOD);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 3; c++) {
        const [dx, dy] = [l + 1.6 + c * 5.6, t + 2 + r * 6.2];
        const open = r === 1 && c === 2;
        ink.form(dy, dy + 4.6, () => [dx, dx + 4], open ? ['F', 'F', 'F'] : ['w', 'w', 'x']);
        if (open) {
          ink.form(dy - 2.4, dy + 1, () => [dx + 0.4, dx + 4.4], PAGE);
          ink.form(dy + 2, dy + 6, () => [dx - 0.4, dx + 5], WOOD);
        }
        ink.limb([dx + 1.4, dy + (open ? 4 : 2.6)], [dx + 2.6, dy + (open ? 4 : 2.6)], 0.6, GOLD);
      }
    ink.limb([l - 0.6, t], [l + 18.6, t], 1.1, LEATHER);
    ink.limb([l - 0.6, t + 27], [l + 18.6, t + 27], 1.1, LEATHER);
    ink.limb([l + 2, t - 1], [l + 2, t - 5], 1.6, RED);
    ink.limb([l + 6, t - 1], [l + 7, t - 6], 1.6, VELLUM);
  }

  /** The closed stacks. */
  private bookcase(ink: Ink, [cx, cy]: Pt, hip: Pt, wave: number): void {
    const [l, r, top, low] = [cx - 15, cx + 14, cy - 1, hip[1] + 7];
    ink.form(top, low, () => [l, r], ['y', 'y', 'y']);
    const rows = 3;
    const high = (low - top - 3) / rows;
    for (let i = 0; i < rows; i++)
      shelf(ink, [l + 2, r - 2], top + 1 + high * (i + 1), high - 2.4, i * 5 + 3);
    for (const x of [l, r]) ink.limb([x, top], [x, low], 1.4, WOOD);
    ink.limb([l - 2, top - 0.6], [r + 2, top - 0.6], 1.8, WOOD);
    ink.limb([l - 1, low], [r + 1, low], 1.6, WOOD);
    ink.limb([l - 2, top - 2.4], [r + 2, top - 2.4], 0.6, GOLD);
    // Chained, for your safety.
    for (const s of [-1, 1])
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const q: Pt = [
          lerp(s < 0 ? l : r, s < 0 ? r : l, u),
          lerp(top + 3, low - 3, u) + Math.sin(u * Math.PI) * 2,
        ];
        ink.blob(q[0], q[1], i % 2 ? 1.2 : 0.7, 1.1, i % 2 ? IRON : FAR_IRON);
      }
    const [mx, my] = [cx - 0.5, (top + low) / 2 + 2 + Math.sin(wave) * 0.4];
    ink.limb([mx - 2, my - 4], [mx + 2, my - 4], 1, IRON);
    ink.form(my - 2, my + 3, () => [mx - 2.6, mx + 2.6], GOLD);
    ink.limb([mx, my - 0.6], [mx, my + 1.6], 0.8, ['F', 'F', 'F']);
    ink.cloth({
      top: low,
      bottom: Math.min(this.stage.floor - 3, low + 8),
      edges: () => [cx - 6, cx + 5],
      tones: TEAM,
      torn: 2,
      seed: 3,
    });
    ink.leaf([l + 3, top], [l - 1, top + 13 + Math.sin(wave)], 2, TEAM);
    ink.leaf([r - 4, top], [r - 2, top + 12 + Math.sin(wave + 1)], 2, TEAM);
  }

  /** The first letter of the page he is on. */
  private capital(ink: Ink, [x, y]: Pt, wave: number): void {
    const [w, h] = [17, 24];
    ink.form(y - h, y + h - 6, () => [x - w, x + w], GOLD);
    ink.form(y - h + 2, y + h - 8, () => [x - w + 2, x + w - 2], RED);
    for (let i = 0; i < 26; i++) {
      // Vines. There is a rabbit in there somewhere, doing something to a bishop.
      const u = i / 25;
      const s = i % 2 ? 1 : -1;
      const c: Pt = [x + s * (w - 5 + Math.sin(u * 14 + wave * 0.3) * 2), lerp(y - h + 5, y + h - 11, u)];
      ink.blob(c[0], c[1], 1.5, 1.4, i % 3 === 0 ? GOLD : i % 3 === 1 ? VELLUM : TEAM);
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const c: Pt = [x + s * w, t < 0 ? y - h : y + h - 6];
        ink.blob(c[0], c[1], 3.4, 3.4, GOLD);
        ink.blob(c[0], c[1], 1.7, 1.7, t * s > 0 ? TEAM : RED);
      }
  }

  // ---------- not people ----------

  /** The snail. Returns where he sits. */
  private snail(ink: Ink, x: number, p: Pose): Pt {
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const crawl = p.gait === undefined ? 0 : (p.gait / 8) * Math.PI * 2;
    const drop = Math.min(5, (p.sink ?? 0) * 0.4);
    const charge = p.main[0] >= 14 ? 3 : 0;
    // The foot, rippling.
    for (let i = -26; i <= 24; i++) {
      const u = (i + 26) / 50;
      const high = 3.6 + Math.sin(u * 2.6) * 3 + (p.gait === undefined ? 0 : Math.sin(u * 14 - crawl) * 1.1);
      for (let j = 0; j <= high; j++)
        ink.set(
          x + i + charge * u,
          floor - j,
          j > high - 1.4 ? 'P' : j < 1.4 ? 'S' : j < high * 0.5 ? 'R' : 'Q',
        );
    }
    const nod = Math.sin(wave) * 0.6;
    const neck: Pt = [x + 27 + charge, floor - 18 + drop + nod];
    ink.limb([x + 17, floor - 5], neck, 4.6, VELLUM);
    ink.blob(neck[0] + 1.6, neck[1] - 0.6, 5.4, 4.6, VELLUM);
    ink.limb([neck[0] + 3, neck[1] + 2], [neck[0] + 6, neck[1] + 1.4], 0.4, ['F', 'F', 'F']);
    for (const [dx, dy, t] of [
      [5, -12, FAR_VELLUM],
      [-1, -13, VELLUM],
    ] as const) {
      const eye: Pt = [neck[0] + dx + Math.sin(wave + dx) * 0.8, neck[1] + dy];
      ink.limb([neck[0] + dx * 0.4, neck[1] - 3], eye, 1.1, t);
      ink.blob(eye[0], eye[1], 2.6, 2.6, PAGE);
      ink.blob(eye[0] + 0.9, eye[1], 1.2, 1.3, ['F', 'F', 'F']);
    }
    // Bridled. Nobody has established whether this does anything.
    ink.limb([neck[0] - 2, neck[1] + 4], [neck[0] + 4, neck[1] + 3], 0.9, TEAM);
    const c: Pt = [x - 5, floor - 19 + drop];
    const r = 15.4;
    for (let y = -r; y <= r; y++)
      for (let i = -r; i <= r; i++) {
        const d = Math.hypot(i, y);
        if (d > r) continue;
        const turn = (d / 4.6 + Math.atan2(y, i) / (Math.PI * 2) + 10) % 1;
        const lit = i + y < -r * 0.3 ? 0 : i + y < r * 0.7 ? 1 : 2;
        ink.set(c[0] + i, c[1] + y, turn < 0.2 ? 'N' : turn < 0.36 ? 'YGH'.charAt(lit) : 'rqu'.charAt(lit));
      }
    // His colours, over the shell.
    ink.pleats(c[1] - r - 1, c[1] - r + 13, (t) => [c[0] - 1 - t * 1.6, c[0] + 12 + t * 2], 'TUVX', wave);
    ink.limb([c[0] - 3, c[1] - r + 13], [c[0] + 14, c[1] - r + 13], 0.8, GOLD);
    ink.limb([c[0] - 1, c[1] - r - 1], [c[0] + 12, c[1] - r - 1], 1.7, LEATHER);
    ink.limb([c[0] + 11, c[1] - r - 1], [neck[0] - 2, neck[1] + 3], 0.4, LEATHER);
    return [c[0] + 5, c[1] - r - 1];
  }

  /** A long strip of story, coiled under him. */
  private coil(ink: Ink, hip: Pt, x: number, wave: number, gait: number | undefined): void {
    const { floor } = this.stage;
    const slip = gait === undefined ? wave * 0.12 : (gait / 8) * Math.PI * 2;
    const n = 34;
    const at_ = (u: number): Pt =>
      u < 0.3
        ? [lerp(hip[0], x + 9, Math.sin((u / 0.3) * 1.57)), lerp(hip[1] + 2, floor - 5, u / 0.3)]
        : [
            lerp(x + 9, x - 30, (u - 0.3) / 0.7),
            floor - 4.4 - Math.max(0, Math.sin((u - 0.3) * 13 + slip) * 6.4) * (1 - u * 0.3) + (u - 0.3) * 2,
          ];
    for (let i = n; i >= 0; i--) {
      const u = i / n;
      const c = at_(u);
      const r = Math.max(1.4, 5.4 * (1 - u * 0.72));
      ink.blob(
        c[0],
        Math.min(c[1], floor - r * 0.5),
        r,
        r,
        i % 4 === 3 ? ['R', 'R', 'S'] : i % 2 ? PAGE : VELLUM,
      );
      if (i % 4 === 1) ink.leaf([c[0], c[1] - r * 0.7], [c[0] - 2.6, c[1] - r - 3.4], 1.7, RED);
    }
    const tail = at_(1);
    fold(
      ink,
      [
        [tail[0] + 2, tail[1]],
        [tail[0] - 7, tail[1] - 7],
        [tail[0] - 4, tail[1] + 1],
      ],
      TEAM,
    );
  }

  private dragon(under: Ink, over: Ink, p: Pose, id: string): SpritePlacement[] {
    const { floor, anchor } = this.stage;
    const x = anchor.x - 16;
    let back: Pt = [x, floor - 34];
    const m = drawDragon(under, x, floor, p, PAPER_DRAGON, (s) => {
      back = s;
    });
    creased(under);
    written(under, [x - 50, x + 60], [6, floor - 8], '49', 'D', 4);
    const wave = p.wave ?? 0;
    // Spectacles. He is the index; people expect it.
    over.blob(m.eye[0], m.eye[1], 3.6, 3.4, GOLD);
    over.blob(m.eye[0], m.eye[1], 2.4, 2.2, PAGE);
    over.blob(m.eye[0] + 0.7, m.eye[1] + 0.2, 1.1, 1.3, ['F', 'F', 'F']);
    over.limb([m.eye[0] - 3, m.eye[1] - 0.6], [m.eye[0] - 9, m.eye[1] - 2], 0.5, GOLD);
    // A bookmark, round the neck.
    const n: Pt = [lerp(back[0], m.eye[0], 0.56), lerp(back[1], m.eye[1], 0.5) + 6];
    over.limb([n[0] - 6, n[1] - 2], [n[0] + 6, n[1] + 3], 2, TEAM);
    over.leaf([n[0] + 3, n[1] + 2], [n[0] + 4 + Math.sin(wave), n[1] + 17], 3, TEAM);
    over.pleats(back[1] - 1, back[1] + 11, (t) => [back[0] - 7 - t * 2, back[0] + 5 + t * 2], 'TUVX', wave);
    if (p.main[0] > 17)
      // What he breathes is errors, one to a sheet.
      pages(
        over,
        [0, 1, 2, 3, 4].map((i): Pt => [
          m.mouth[0] + 5 + i * 5,
          m.mouth[1] + Math.sin(i * 2.1 + wave) * (2 + i * 1.6),
        ]),
        wave,
        3,
      );
    return [...this.add(under, `${id}u`), this.books(back[0] - 9, back[1] - 15), ...this.add(over, `${id}o`)];
  }

  /** Paper, with opinions. Returns the top of its arch. */
  private worm(ink: Ink, x: number, p: Pose): Pt {
    const { floor } = this.stage;
    const wave = p.wave ?? 0;
    const step = p.gait === undefined ? Math.sin(wave) * 0.05 : Math.sin((p.gait / 8) * Math.PI * 2) * 0.3;
    const bite = p.main[0] >= 18 ? 7 : p.main[1] < -5 ? -3 : 0;
    const rear = p.main[1] < -5 ? 6 : 0;
    const sink = Math.min(8, p.sink ?? 0);
    const n = 8;
    const spine = (u: number): Pt => {
      const arch = Math.sin(Math.min(1, u / 0.66) * Math.PI) * (13 + step * 8 - sink * 0.6);
      const neck = Math.max(0, (u - 0.6) / 0.4);
      return [
        x - 24 + u * (42 - step * 10) + neck * bite,
        floor - 6 - arch - neck * (17 + rear - sink * 0.8),
      ];
    };
    for (let i = 0; i <= n; i++) {
      // A concertina: a lit fold, then a dark one, each with its two feet.
      const c = spine(i / n);
      const r = 5 + (i / n) * 1.6;
      if (i < 7 && c[1] + r > floor - 9) ink.limb([c[0], c[1] + r - 1], [c[0] + 0.6, floor - 0.6], 0.9, RED);
      fold(
        ink,
        [
          [c[0] - 3.4, c[1] - r + 1],
          [c[0] + 1, c[1] - r - 1.6],
          [c[0] + 4, c[1] + r - 2],
          [c[0] - 1, c[1] + r],
        ],
        i % 2 ? FAR_VELLUM : PAGE,
      );
    }
    const head = spine(1);
    const open = bite > 0 ? 1 : 0.3;
    fold(
      ink,
      [
        [head[0] - 7, head[1] + 2],
        [head[0] - 3, head[1] - 10],
        [head[0] + 6, head[1] - 9],
        [head[0] + 13, head[1] - 1 - open * 3],
        [head[0] + 2, head[1] + 1],
      ],
      PAGE,
    );
    fold(
      ink,
      [
        [head[0] - 6, head[1] + 1],
        [head[0] + 10, head[1] + 2 + open * 3],
        [head[0] + 4, head[1] + 7 + open * 2],
        [head[0] - 4, head[1] + 6],
      ],
      FAR_VELLUM,
    );
    ink.limb([head[0] + 2, head[1] + 2], [head[0] + 9, head[1] + 1.4 + open], 0.8, RED);
    for (const o of [4, 7, 10])
      ink.limb([head[0] + o, head[1] - open * 2], [head[0] + o, head[1] + 1.4 - open * 2], 0.4, [
        'W',
        'W',
        'W',
      ]);
    ink.blob(head[0] + 2, head[1] - 5, 2.2, 2.2, ['F', 'F', 'F']);
    ink.set(head[0] + 1, head[1] - 6, 'W');
    fold(
      ink,
      [
        [head[0] - 3, head[1] - 9],
        [head[0] - 9, head[1] - 16],
        [head[0] + 1, head[1] - 10],
      ],
      RED,
    );
    ink.limb([head[0] - 6, head[1] + 5], [head[0] + 3, head[1] + 8], 1.8, TEAM);
    ink.leaf([head[0] - 4, head[1] + 6], [head[0] - 9, head[1] + 15 + Math.sin(wave)], 2.4, TEAM);
    return spine(0.3);
  }

  private ink(
    ink: Ink,
    b: {
      hip: Pt;
      chest: Pt;
      wide: number;
      waist: number;
      back: number;
      x0: number;
      wave: number;
      flow: number;
    },
  ): void {
    const { star } = this.k;
    const { floor } = this.stage;
    const { hip, chest, wide, waist, x0, wave } = b;
    const more = star - 1;
    if (star === 1) {
      // It stands in what is left of itself.
      ink.blob(x0, floor - 1.6, 17 + Math.sin(wave) * 0.8, 3.4, INK);
      for (const [dx, r] of [
        [-20, 1.8],
        [21, 1.5],
      ] as const)
        ink.blob(x0 + dx, floor - 1, r + 0.6, r, INK);
      ink.form(hip[1] - 2, floor - 1, (t) => [hip[0] - waist - t * t * 5, hip[0] + waist + t * t * 5], INK);
    }
    ink.form(
      chest[1] - 1,
      hip[1] + 3,
      (t) => {
        const h = lerp(wide, waist, t ** 1.2) + Math.sin(t * 3.1) * 1.4;
        const mid = lerp(chest[0], hip[0], t);
        return [mid - h, mid + h - 1];
      },
      INK,
    );
    ink.blob(chest[0], chest[1] + 2, wide + 0.6, 4 + more, INK);
    // Gloss.
    for (const [dx, dy, l] of [
      [-0.62, 1, 3 + more],
      [-0.5, 7, 1.6],
      [0.24, 0, 2],
    ] as const)
      ink.limb([chest[0] + dx * wide, chest[1] + dy], [chest[0] + dx * wide + l, chest[1] + dy - 1], 0.7, [
        'W',
        'W',
        'n',
      ]);
    for (let i = 0; i < 4 + more * 2; i++) {
      const u = (i + 0.5) / (4 + more * 2);
      const x = lerp(hip[0] - waist, hip[0] + waist, u);
      ink.leaf(
        [x, hip[1] + 2],
        [x, Math.min(floor - 1, hip[1] + 6 + scatter(i + star) * 5 + Math.sin(wave + i))],
        1.5,
        INK,
      );
    }
    // The page it was meant for, worn as a cloth.
    ink.cloth({
      top: hip[1] - 1,
      bottom: Math.min(floor - 2, hip[1] + 7 + more * 2),
      edges: (u) => [hip[0] - 4 - more - u, hip[0] + 3 + more + u],
      tones: TEAM,
      torn: 2,
      seed: 8,
    });
    ink.limb(
      [hip[0] - waist, hip[1] - 1],
      [hip[0] + waist - 1, hip[1] - 1],
      1.4 + more * 0.3,
      star === 3 ? GOLD : TEAM,
    );
    if (star === 2) {
      // The bottle it came in, and the label.
      const [x, y] = [chest[0] - 1, chest[1] + 7];
      ink.limb([chest[0] - wide * 0.8, chest[1] + 1], [chest[0] + wide * 0.7, hip[1] - 3], 1.3, LEATHER);
      ink.form(y - 1, y + 9, (t) => [x - 5 - Math.sin(t * 3) * 1, x + 5 + Math.sin(t * 3) * 1], [
        'I',
        'J',
        'K',
      ]);
      ink.form(y + 1, y + 7, () => [x - 4, x + 4], VELLUM);
      ink.limb([x - 2.4, y + 3], [x + 2, y + 3], 0.4, ['F', 'F', 'F']);
      ink.limb([x - 2.4, y + 5], [x + 1, y + 5], 0.4, ['r', 'r', 'r']);
      ink.form(y - 4, y - 1, () => [x - 2.6, x + 2.6], WOOD);
    }
    if (star === 3) {
      // Whole chapters, half sunk.
      for (const [dx, dy, a] of [
        [-9, 8, 0],
        [8, 13, 2],
        [-4, 18, 4],
        [5, 4, 1],
      ] as const)
        pages(ink, [[chest[0] + dx, chest[1] + dy]], a, 4.4);
      written(ink, [chest[0] - 16, chest[0] + 16], [chest[1] + 3, hip[1]], 'WzPQ', 'F', 2);
      for (const s of [-1, 1]) {
        const c: Pt = [chest[0] + s * (wide - 1), chest[1] - 2];
        ink.blob(c[0], c[1], 6, 5, GOLD);
        ink.form(c[1] - 8, c[1] - 2, (t) => [c[0] - 3 - t * 2, c[0] + 3 + t * 2], ['W', 'z', 'J']);
        ink.form(c[1] - 5, c[1] - 2, (t) => [c[0] - 3.4 - t * 1.4, c[0] + 3 + t * 1.4], INK);
        ink.limb([c[0] - 3.6, c[1] - 9], [c[0] + 3, c[1] - 9], 1, GOLD);
      }
    }
  }

  private inkHead(ink: Ink, [x, y]: Pt, wave: number, open: boolean): void {
    const { star } = this.k;
    const r = 5.8 + star * 0.8;
    ink.blob(x, y, r + 0.6, r, INK);
    ink.limb([x - 1, y + 2], [x - 1, y + r], r * 0.5, INK);
    for (const [dx, h] of star === 1
      ? ([
          [-3, 6],
          [1, 9],
          [4, 4],
        ] as const)
      : ([
          [-6, 4],
          [6, 4],
        ] as const))
      ink.leaf([x + dx * 0.6, y - r + 2], [x + dx + Math.sin(wave + dx) * 0.8, y - r - h], 2.2, INK);
    for (const [dx, big] of [
      [-2.2, star === 1 ? 2.6 : 1.9],
      [3.4, star === 1 ? 2.2 : 1.9],
    ] as const) {
      if (star === 3) {
        ink.blob(x + dx, y - 0.6, 2, 1.4, ['1', '2', '3']);
        ink.set(x + dx, y - 0.6, 'Y');
      } else {
        ink.blob(x + dx, y - 0.6, big, big, ['W', 'W', 'z']);
        ink.blob(x + dx + 0.6, y - 0.4, 1, 1.2, ['F', 'F', 'F']);
      }
      if (star > 1)
        ink.limb(
          [x + dx - 2.4, y - 3 + (dx < 0 ? -0.4 : 1)],
          [x + dx + 2, y - 3 + (dx < 0 ? 1 : -0.4)],
          1.1,
          INK,
        );
    }
    ink.set(x - r * 0.6, y - r * 0.5, 'W');
    ink.set(x - r * 0.6 + 1, y - r * 0.6, 'W');
    if (star > 1 || open) {
      ink.limb([x - 2.4, y + 4], [x + 4, y + 4], open ? 1.9 : 0.9, ['F', 'F', 'F']);
      if (star > 1) for (const o of [-1.6, 0.8, 3.2]) ink.limb([x + o, y + 3], [x + o, y + 4], 0.5, PAGE);
    } else ink.limb([x - 0.6, y + 3.4], [x + 2, y + 3.4], 0.5, ['W', 'W', 'W']);
    if (star === 3)
      // Crowned with everything it was ever written with.
      for (let i = 0; i < 5; i++) {
        const a = -2.6 + i * 0.52;
        const from: Pt = [x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8];
        const tip: Pt = [x + Math.cos(a) * (r + 11), y + Math.sin(a) * (r + 10)];
        ink.limb(from, tip, 0.8, PAGE);
        ink.leaf([lerp(from[0], tip[0], 0.3), lerp(from[1], tip[1], 0.3)], tip, 2.2, i % 2 ? RED : PAGE);
      }
  }

  // ---------- the story ----------

  /** What is behind whoever tells it: nothing yet; a stage of cut paper; the last two pages. */
  private story(ink: Ink, [cx, cy]: Pt, wave: number, flow: number, raised: number): void {
    const { star } = this.k;
    const { floor } = this.stage;
    if (star === 1) return;
    if (star === 2) {
      const x = cx - 2 - flow;
      ink.blob(x + 10, cy - 13, 10, 10, GOLD);
      ink.blob(x + 10, cy - 13, 8.4, 8.4, ['Y', 'Y', 'Y']);
      const hill = (o: number, y: number, h: number, t: Tones): void =>
        fold(
          ink,
          [
            [x + o - 12, y],
            [x + o, y - h],
            [x + o + 13, y],
          ],
          t,
        );
      hill(-13, floor - 2, 40, FAR_VELLUM);
      hill(15, floor - 2, 32, FAR_VELLUM);
      // A castle, and somebody in the tower.
      for (const [o, h] of [
        [-20, 27],
        [-12, 34],
      ] as const) {
        ink.form(cy + 14 - h, floor - 2, () => [x + o - 3, x + o + 3], PAGE);
        fold(
          ink,
          [
            [x + o - 5, cy + 14 - h],
            [x + o, cy + 5 - h],
            [x + o + 5, cy + 14 - h],
          ],
          RED,
        );
        ink.limb([x + o, cy + 19 - h], [x + o, cy + 21 - h], 0.8, ['F', 'F', 'F']);
      }
      // It all folds flat again.
      ink.limb([x - 27, floor - 1], [x + 28, floor - 1], 1.4, RED);
      ink.limb([x - 26, floor - 3], [x + 27, floor - 3], 0.8, PAGE);
      ink.leaf([x - 12, cy - 28], [x - 6, cy - 27 + Math.sin(wave)], 1.3, TEAM);
      for (const [o, h, i] of [
        [22, -14, 0],
        [26, 0, 1],
        [1, -25, 2],
      ] as const) {
        const q: Pt = [x + o, cy + h + Math.sin(wave + i) * 1.4];
        ink.limb([q[0] - 2.4, q[1]], [q[0] + 2.4, q[1]], 0.7, GOLD);
        ink.limb([q[0], q[1] - 2.4], [q[0], q[1] + 2.4], 0.7, GOLD);
      }
      return;
    }
    // The two last pages, standing open.
    const lift = raised * 4 + Math.sin(wave) * 0.8;
    for (const s of [1, -1]) {
      const root: Pt = [cx - 1 - flow, cy + 24];
      const t = s < 0 ? PAGE : FAR_PAGE;
      const wide = 38 - (s > 0 ? 4 : 0);
      for (let i = 2; i >= 0; i--) {
        const w = wide - i * 3;
        const corner: Pt[] = [
          root,
          [root[0] + s * w, root[1] - 9 - i * 3 - lift],
          [root[0] + s * (w + 1), root[1] - 47 + i * 2 - lift],
          [root[0], root[1] - 38 - i],
        ];
        fold(ink, corner, i === 2 ? RED : i === 1 ? FAR_VELLUM : t);
      }
      for (let j = 0; j < 9; j++) {
        const y = root[1] - 34 + j * 3.4;
        for (let i = 7; i < wide - 8; i++) {
          if (scatter(i * 3 + j * 19 + s) < 0.3 || (j > 6 && i > wide * 0.5)) continue;
          const py = y - (i / wide) * (9 + lift);
          if ('Wzd'.includes(ink.get(Math.round(root[0] + s * i), Math.round(py)) || '!'))
            ink.set(root[0] + s * i, py, j === 0 ? 'r' : 'n');
        }
      }
      ink.limb(
        [root[0] + s * (wide + 1), root[1] - 47 - lift],
        [root[0] + s * wide, root[1] - 9 - lift],
        0.8,
        GOLD,
      );
    }
    ink.leaf([cx - 8 - flow, cy + 20], [cx - 12 - flow, floor - 1], 2.6, TEAM);
    ink.leaf([cx + 7 - flow, cy + 20], [cx + 10 - flow, floor - 2], 2.6, FAR_TEAM);
  }

  /** What comes up off the page while it is being read. */
  private rising(ink: Ink, [x, y]: Pt, wave: number): void {
    for (let i = 0; i < 3 + this.k.star; i++) {
      const u = (i / 5 + wave * 0.05) % 1;
      const q: Pt = [x + 9 + scatter(i * 9) * 8 + Math.sin(wave + i) * 1.4, y + 2 - u * 18];
      ink.set(q[0], q[1], i % 2 ? 'Y' : '1');
      if (i % 2)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const)
          ink.set(q[0] + dx, q[1] + dy, 'G');
    }
  }

  // ---------- down ----------

  fallen(): SpritePlacement[] {
    const { k } = this;
    const { star, body } = k;
    const { floor: f } = this.stage;
    const ink = this.canvas();
    const x0 = this.stage.anchor.x - 22;
    const loose = (n: number): void => {
      for (let i = 0; i < n; i++) {
        const c: Pt = [x0 - 4 + scatter(i * 7 + star) * 50, f - 1.4];
        fold(
          ink,
          [
            [c[0] - 4, c[1] + 0.6],
            [c[0] - 1, c[1] - 1.8 - scatter(i) * 2],
            [c[0] + 5, c[1] - 0.6],
            [c[0] + 2, c[1] + 1.4],
          ],
          i % 3 ? PAGE : VELLUM,
        );
      }
    };
    if (body === 'dragon') {
      fallenDragon(ink, this.stage.anchor.x - 14, f, PAPER_DRAGON);
      creased(ink);
      loose(9);
      ink.limb([x0 + 14, f - 9], [x0 + 26, f - 8], 2, TEAM);
      return this.add(ink, 'fallen');
    }
    if (body === 'paper') {
      loose(12);
      fold(
        ink,
        [
          [x0 + 6, f],
          [x0 + 12, f - 8],
          [x0 + 18, f],
          [x0 + 14, f + 1],
        ],
        VELLUM,
      );
      ink.limb([x0 + 20, f - 2], [x0 + 32, f - 1], 1.6, TEAM);
      return this.add(ink, 'fallen');
    }
    if (body === 'ink') {
      // Back where it started.
      ink.blob(x0 + 21, f - 1, 22 + star * 4, 3 + star, INK);
      ink.blob(x0 + 27, f - 4 - star, 8 + star * 2, 4 + star, INK);
      for (const o of [-3, 2])
        ink.limb([x0 + 26 + o, f - 5 - star], [x0 + 28 + o, f - 4 - star], 0.6, ['W', 'W', 'W']);
      ink.limb([x0 + 8, f - 3], [x0 + 18, f - 2], 1.8, TEAM);
      ink.limb([x0 + 12, f - 4], [x0 + 16, f - 4.4], 0.6, ['W', 'W', 'W']);
      if (star === 3)
        pages(
          ink,
          [
            [x0 + 4, f - 5],
            [x0 + 38, f - 5],
          ],
          2,
          4,
        );
      return this.add(ink, 'fallen');
    }
    if (body === 'snail') {
      // It has gone in. It will see how things are later.
      const c: Pt = [x0 + 4, f - 13];
      for (let y = -14; y <= 14; y++)
        for (let i = -14; i <= 14; i++) {
          const d = Math.hypot(i, y);
          if (d > 14) continue;
          const turn = (d / 4.6 + Math.atan2(y, i) / (Math.PI * 2) + 10) % 1;
          const lit = i + y < -5 ? 0 : i + y < 10 ? 1 : 2;
          ink.set(c[0] + i, c[1] + y, turn < 0.2 ? 'N' : turn < 0.36 ? 'YGH'.charAt(lit) : 'rqu'.charAt(lit));
        }
    }
    const y = f - 4;
    const x = body === 'snail' ? x0 + 14 : x0;
    const shelved = body === 'stacks' && star === 3;
    if (shelved) {
      ink.form(f - 17, f, () => [x + 2, x + 30], ['y', 'y', 'y']);
      shelf(ink, [x + 4, x + 28], f - 9, 6, 3);
      shelf(ink, [x + 4, x + 28], f - 1, 6, 8);
      for (const o of [2, 30]) ink.limb([x + o, f - 17], [x + o, f], 1.3, WOOD);
      ink.limb([x + 2, f - 17], [x + 30, f - 17], 1.3, WOOD);
      ink.limb([x + 6, f - 15], [x + 18, f - 1], 2, TEAM);
    } else {
      const coat: Tones =
        body === 'quill'
          ? star === 3
            ? PAGE
            : VELLUM
          : body === 'stacks'
            ? star === 1
              ? VELLUM
              : TEAM
            : body === 'note'
              ? VELLUM
              : body === 'snail'
                ? IRON
                : body === 'worm'
                  ? TEAM
                  : body === 'wyrm'
                    ? RED
                    : body === 'errata'
                      ? PAGE
                      : star === 1
                        ? VELLUM
                        : star === 2
                          ? LEATHER
                          : INK;
      const robed = body === 'tale' || body === 'errata' || (body === 'quill' && star > 1);
      if (robed) ink.form(f - 7, f, (t) => [x - 3 - t * 2, x + 17], coat);
      else if (body === 'wyrm')
        for (let i = 0; i < 12; i++)
          ink.blob(x + 16 - i * 2.4, f - 3, 4 - i * 0.2, 3.4 - i * 0.16, i % 2 ? PAGE : VELLUM);
      else {
        const legs = body === 'snail' ? IRON : body === 'note' ? RED : LEATHER;
        ink.limb([x + 13, y + 1], [x + 5, f - 2], 2.6, legs);
        ink.limb([x + 5, f - 2], [x, f - 2], 2, legs);
        ink.limb([x, f - 2], [x - 1, f - 6], 1.7, IRON);
      }
      ink.limb([x + 13, y], [x + 24, y - 0.4], body === 'stacks' ? 5 : 4, coat);
      ink.limb(
        [x + 12, y - 2.4],
        [x + 13, f - 1],
        2.3,
        body === 'worm' || (body === 'stacks' && star === 2) ? PAGE : TEAM,
      );
      ink.limb([x + 14, y - 3], [x + 20, y - 3], 1.4, TEAM);
    }
    const head = new Ink(120, 120, 118);
    if (k.gear) gearBehind(head, k.gear, 50, 60, 0);
    if (k.face) head.stamp(LIBRARY_FACES[k.face], 50, 60);
    if (k.gear) gearOver(head, k.gear, 50, 60, 0);
    const reach = x + (shelved ? 34 : 27);
    head.each((px, py, ch) => {
      if (py > 71 || py < 48 || px < 48) return;
      ink.set(reach + (70 - py), Math.min(f, f + 1 - Math.max(0, px - 51)), ch);
    });
    loose(3 + star);
    return this.add(ink, 'fallen');
  }

  dropped(): SpritePlacement[] {
    const { weapon } = this.k;
    if (weapon === 'hand') return [];
    const ink = this.canvas();
    const w = weaponAt(weapon, 270, null);
    const { w: wide, floor } = this.stage;
    ink.stamp(w.part.rows, wide - 4 - (w.part.rows[0]?.length ?? 0), floor + 1 - w.part.rows.length);
    return this.add(ink, 'dropped');
  }
}

function rigOf(k: LibraryFolk, d: Drawer): Rig {
  const wide = { near: [-2, 0], far: [2, 0] } as const;
  const lunge = { near: [-4, 0], far: [4, 0] } as const;
  const melee = k.body === 'stacks' || k.body === 'ink' || k.body === 'paper';
  const guarded = k.body === 'stacks' && k.star < 3;
  return {
    holds: holdsOf(k),
    style: melee ? 'melee' : 'spell',
    hover: false,
    armBusy:
      guarded ||
      k.body === 'worm' ||
      k.body === 'tale' ||
      k.body === 'snail' ||
      (k.body === 'ink' && k.star === 1),
    shield: guarded,
    slashX: 62,
    draw: (p) => d.draw(p),
    fall: (reel, pose) => {
      const down = d.fallen();
      return [
        frame(pose('rest', reel)),
        frame(pose('rest', { ...reel, ...wide, sink: 3, head: [-2, 2] })),
        frame(pose('rest', { ...lunge, sink: 5, lean: 2, head: [2, 2] }), 2),
        frame(pose('rest', { ...lunge, sink: 8, lean: 4, head: [2, 3] }), 2),
        frame([...d.dropped(), ...down.map((q) => ({ ...q, y: q.y - 1 }))]),
        frame([...d.dropped(), ...down], 6),
      ];
    },
  };
}

/** The unit's sprite, drawn from joints the first time it is shown. */
export function libraryfolk(k: LibraryFolk): SpriteDef {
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
      offhand: k.body === 'stacks' && k.star < 3 ? 'books' : null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'vellum', legs: 'umber', garb: 'vellum', trim: 'vellum', headwear: 'vellum' },
    },
    keys: libraryKeys(k),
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
