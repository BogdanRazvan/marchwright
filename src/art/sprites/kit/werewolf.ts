/**
 * What the Moonbound turn into (specs 0120 and 0152), drawn from joints: upright on a wolf's hind legs, deep in
 * the chest, arms to the knee and a hand at the end of each that is mostly knives. Each line keeps its build and
 * the scraps of what it was wearing: a hood, dungarees, a stole, irons, a cloak. They grow with the stars.
 */
import { at, frame } from '../build';
import type { SpriteDef, SpritePart, SpritePlacement } from '../types';
import { FACTION_KIT, factionOf, SIGNATURE_PARTS } from './factions';
import { Ink, lerp, scatter, type Pt, type Tones } from './ink';
import { add, BOLT, drawnOnce, joint, jointAnims, SLASH, type Beat, type Hold, type Pose } from './joints';
import { claws, fullMoon, MOON_DEEPER, moonKeys } from './moonfolk';

export interface WolfForm {
  readonly star: 1 | 2 | 3;
  readonly body: 'hunter' | 'farm' | 'runner' | 'seer' | 'brute' | 'alpha';
  readonly coat: string;
  readonly mane: string;
}

const FUR: Tones = ['0', '%', '&'];
const FAR_FUR: Tones = ['%', '&', '@'];
const MANE: Tones = ['h', 'i', 'j'];
const FAR_MANE: Tones = ['i', 'j', 'j'];
const SLATE: Tones = ['P', 'Q', 'R'];
const TEAM: Tones = ['T', 'U', 'V'];
const FAR_TEAM: Tones = ['U', 'V', 'X'];
const LINEN: Tones = ['W', 'z', 'd'];
const IRON: Tones = ['I', 'J', 'K'];
const SILVER: Tones = ['s', 't', '5'];
const LEATHER: Tones = ['L', 'M', 'N'];
const BLACK: Tones = ['F', 'F', 'F'];
const BLOOD: Tones = ['r', 'q', 'u'];

const CLAW: Record<Beat, Hold> = {
  rest: { main: [15, 15], off: [-9, 17], angle: 0 },
  up: { main: [9, -13], off: [-10, 6], angle: 0 },
  fwd: { main: [20, -4], off: [-6, 8], angle: 0 },
  strike: { main: [21, 11], off: [13, 5], angle: 0 },
};

/** Bulk, legs, crouch and the size of the head, by line. */
const FRAME = {
  hunter: { bulk: 0.86, leg: 20, back: 15, stoop: 7, skull: 0.94 },
  farm: { bulk: 1.08, leg: 17, back: 14, stoop: 6, skull: 1 },
  runner: { bulk: 0.84, leg: 17, back: 11, stoop: 11, skull: 0.94 },
  seer: { bulk: 0.82, leg: 20, back: 16, stoop: 4, skull: 0.94 },
  brute: { bulk: 1.4, leg: 17, back: 16, stoop: 8, skull: 1.1 },
  alpha: { bulk: 1.12, leg: 19, back: 16, stoop: 6, skull: 1.06 },
} as const;
const sizeOf = (w: WolfForm): number =>
  (1 + (w.star - 1) * 0.1) * (w.body === 'brute' && w.star === 3 ? 1.3 : 1);

/** The head, sideways: `open` is the jaw, `z` its size. */
function wereHead(ink: Ink, [x, y]: Pt, z: number, w: WolfForm, open: number, wave: number): void {
  const p = (dx: number, dy: number): Pt => [x + dx * z, y + dy * z];
  const { star, body } = w;
  // The ruff behind the jaw, in spikes.
  const ruff = body === 'alpha' || body === 'seer' ? 1.35 : 1;
  for (let i = 0; i < 8; i++) {
    const a = 1.9 + i * 0.36;
    const r = (8 + scatter(i + star * 9) * 3.4) * ruff;
    ink.limb(
      p(-1, 1),
      p(-1 + Math.cos(a) * r, 1 + Math.sin(a) * r + Math.sin(wave + i) * 0.4),
      2.1 * z,
      i % 2 ? MANE : FAR_MANE,
    );
  }
  for (const [dx, t] of [
    [2.6, FAR_FUR],
    [-2.6, FUR],
  ] as const) {
    ink.limb(p(dx, -3.4), p(dx - 2.2, -10), 1.9 * z, t);
    ink.limb(p(dx - 2, -9), p(dx - 3.4, -13), 0.8 * z, t);
    if (dx < 0) ink.limb(p(dx + 0.2, -5), p(dx - 1.8, -9.6), 0.8 * z, ['q', 'q', 'u']);
  }
  const hinge = p(1.6, 3.4);
  const chin = p(12.6 - open * 1.6, 5 + open * 5.4);
  ink.limb(hinge, chin, 1.7 * z, FAR_FUR);
  if (open > 0.3) {
    ink.limb([hinge[0] + 2 * z, hinge[1]], [chin[0] - 2 * z, chin[1] - 2 * z], 1.5 * z, BLOOD);
    ink.limb([hinge[0] + 3 * z, hinge[1] + 0.6 * z], [chin[0] - 0.6, chin[1] - 1.6 * z], 0.8 * z, [
      'r',
      'r',
      'q',
    ]);
  }
  for (let i = 0; i < 4; i++) {
    const t = 0.42 + i * 0.18;
    const q: Pt = [lerp(hinge[0], chin[0], t), lerp(hinge[1], chin[1], t) - 1.2 * z];
    ink.limb(q, [q[0] + 0.2, q[1] - 2 * z], 0.5 * z, LINEN);
  }
  ink.blob(x, y, 6.6 * z, 5.8 * z, FUR);
  ink.limb(p(3, 0.6), p(12.6, 1.8), 2.9 * z, FUR);
  ink.limb(p(5, -2), p(12, -0.6), 0.6 * z, ['0', '0', '0']);
  // Lips drawn back off the teeth.
  ink.limb(p(5, 4), p(13.4, 4.2), 0.7 * z, ['@', '@', '@']);
  for (const i of [6.4, 8.6, 10.6, 12.8]) ink.limb(p(i, 4.4), p(i - 0.2, i > 12 ? 7.4 : 6.2), 0.6 * z, LINEN);
  ink.blob(...p(14.6, 0.3), 1.8 * z, 1.5 * z, BLACK);
  for (const i of [7, 9]) ink.limb(p(i, -2.4 + (i - 7) * 0.2), p(i + 0.6, -0.8), 0.4, ['&', '&', '&']);
  // The eye, lit from inside, and the brow over it.
  const eye: Tones = star === 3 ? ['W', 'a', 'a'] : body === 'seer' ? ['a', 'a', 'b'] : ['Y', 'Y', 'G'];
  ink.limb(p(1.8, -1.2), p(4.6, -0.2), 1 * z, eye);
  if (star < 3) ink.set(...p(3.6, -0.6), 'F');
  ink.limb(p(0, -3.2), p(5.4, -1.7), 0.9 * z, ['&', '@', '@']);
  if (star > 1)
    // Something with a mouth full of somebody.
    for (let i = 0; i < star + 1; i++)
      if (body !== 'seer')
        ink.set(chin[0] - i * 3 * z, chin[1] + 2 * z + ((wave * 1.4 + i * 2.6) % 5), i % 2 ? 'q' : 'r');

  if (body === 'farm' && star < 3) {
    // He would not take it off.
    ink.limb(p(-8, -5), p(7, -5.4), 1.3 * z, ['Y', 'G', 'H']);
    ink.form(y - 10.4 * z, y - 6 * z, (t) => [x - (4 + t) * z, x + (2 + t * 1.4) * z], ['Y', 'G', 'H']);
    ink.limb(p(-4.8, -6.8), p(3.2, -6.8), 0.9 * z, TEAM);
    if (star === 2) {
      ink.limb(p(1, -11), p(4, -9), 0.8, ['Y', 'Y', 'G']);
      ink.limb(p(-8, -4.6), p(-10, -2), 0.6, ['G', 'G', 'H']);
    }
  }
  if (body === 'seer') {
    // Silver on the brow, a crescent over it.
    ink.limb(p(-4, -4.6), p(4.6, -3.6), 0.8 * z, SILVER);
    const c = p(0.6, -7.4 - star * 0.6);
    const r = (2.4 + star * 0.8) * z;
    for (let a = 0.3; a < Math.PI - 0.3; a += 0.12)
      ink.limb(
        [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r],
        [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r],
        0.8,
        star === 3 ? ['W', 'a', 'a'] : SILVER,
      );
    if (star === 3) ink.blob(c[0], c[1] - 0.6, 1.8 * z, 1.8 * z, ['W', 'W', 'a']);
  }
  if (body === 'alpha' && star > 1) ink.limb(p(1, -5), p(5.6, 3), 0.6 * z, ['W', 'W', 'z']);
  if (body === 'alpha' && star === 3) {
    ink.limb(p(-5, -5.4), p(4.4, -4.4), 1.2 * z, SILVER);
    for (const [i, up] of [3.4, 5.4, 3.8].entries())
      ink.limb(p(-4.6 + i * 4.4, -5.4 + i * 0.4), p(-5 + i * 4.4, -5.4 - up), 0.8 * z, ['W', 's', 't']);
    ink.blob(...p(0, -5), 1.2 * z, 1.2 * z, ['W', 'a', 'b']);
  }
  if (body === 'brute') {
    // The muzzle did not hold; the strap did.
    ink.limb(p(5.6, -2.6), p(4.8, 4), 0.8 * z, star === 1 ? LEATHER : IRON);
    if (star === 3)
      for (const o of [-3, 0, 3])
        ink.limb(p(-1 + o, -5), p(-2 + o, -8 - (o ? 0 : 1.6)), 1.3 * z, ['A', 'B', 'C']);
  }
}

export function werewolf(unit: string, w: WolfForm, skin = 'skinLight'): SpriteDef {
  const { star, body } = w;
  const z = sizeOf(w);
  const f = FRAME[body];
  const giant = z > 1.3;
  const stage = giant ? { w: 164, h: 126, floor: 120, ax: 62 } : { w: 118, h: 98, floor: 94, ax: 46 };
  const { floor } = stage;
  const lazy = drawnOnce(1, { w: stage.w, h: stage.h }, { x: stage.ax, y: floor + 2 }, () => {
    const parts = new Map<string, SpritePart>(
      [
        { id: 'bolt', rows: BOLT },
        { id: 'slash', rows: SLASH },
        SIGNATURE_PARTS['sig_moon_crescent'] as SpritePart,
      ].map((p) => [p.id, p]),
    );
    const seen = new Map<string, SpritePlacement[]>();
    const canvas = (): Ink => new Ink(stage.w, stage.h, floor);
    const cut = (ink: Ink, id: string): SpritePlacement[] => {
      const c = ink.toPart(id);
      if (!c) return [];
      parts.set(id, c.part);
      return [at(id, c.x, c.y)];
    };

    const bodyOf = (p: Pose, id: string): SpritePlacement[] => {
      const wave = p.wave ?? 0;
      const flow = p.flow ?? 0;
      const sink = (p.sink ?? 0) * z;
      const sway = (t: number): number => Math.sin(t * 3.4 + wave) * t;
      const under = canvas();
      const over = canvas();
      const x0 = stage.ax - 3 + (p.dx ?? 0) * z;
      const bulk = f.bulk * z;
      const hip: Pt = [x0, floor - f.leg * z + sink];
      const chest: Pt = [
        hip[0] + (f.stoop + (p.lean ?? 0)) * z,
        hip[1] - f.back * z + Math.max(0, sink - 6) * 0.4 + Math.sin(wave) * 0.5,
      ];
      const sides: readonly (readonly [1 | -1, Pt | undefined, Tones])[] = [
        [1, p.far, FAR_FUR],
        [-1, p.near, FUR],
      ];
      const rags = (
        ink: Ink,
        top: number,
        bottom: number,
        l: number,
        r: number,
        tones: Tones,
        torn: number,
        seed: number,
      ): void =>
        ink.cloth({
          top,
          bottom: Math.min(floor - 2, bottom),
          edges: (t) => [l - t * 2 - flow * t * 3 + sway(t), r + t - flow * t * 2.4 + sway(t)],
          tones,
          torn,
          seed,
        });

      // ---- what hangs behind ----
      const [cx, cy] = chest;
      if (body === 'alpha' || (body === 'hunter' && star === 3) || (body === 'runner' && star === 3))
        rags(
          under,
          cy - 4 * z,
          body === 'alpha' ? floor - 5 : hip[1] + 8 * z,
          cx - 13 * bulk,
          cx + 3 * bulk,
          body === 'hunter' ? SLATE : TEAM,
          10 * z,
          star,
        );
      // The tail.
      let from: Pt = [hip[0] - 5 * bulk, hip[1] - 1];
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const to: Pt = [
          hip[0] - 5 * bulk - (t * 17 + flow * t * 3) * z,
          hip[1] - 1 + (Math.sin(t * 2.7) * 9 - t * 8 - flow * t * 3) * z + Math.sin(wave + t * 3) * 2.2 * t,
        ];
        under.limb(from, to, (1.4 + Math.sin(t * Math.PI * 0.92) * 2.8) * z, t > 0.78 ? MANE : FUR);
        from = to;
      }

      // ---- hind legs: thigh, hock, and a long foot on its toes ----
      const leg = ([side, d, t]: (typeof sides)[number]): void => {
        const root: Pt = [hip[0] + side * 3.6 * bulk, hip[1] + 1 * z];
        const foot: Pt = [x0 + side * 6 * bulk + (d?.[0] ?? 0) * z - 1, floor - 1.9 * z + (d?.[1] ?? 0) * z];
        const hock: Pt = [foot[0] - 5 * z, foot[1] - 7.6 * z + sink * 0.25];
        const bent = joint(root, hock, 9 * z, 7.4 * z, -1);
        // Folded under him, the knee goes forward, never up past the hip.
        const knee: Pt = [Math.max(bent[0], root[0] - 1 * z), Math.max(bent[1], root[1] + 2 * z)];
        under.limb(root, knee, 4.6 * bulk, t);
        under.blob(lerp(root[0], knee[0], 0.4), lerp(root[1], knee[1], 0.4), 5 * bulk, 5 * bulk, t);
        under.limb(knee, hock, 2.7 * bulk, t);
        under.limb(hock, foot, 1.9 * bulk, t);
        under.limb([foot[0] - 0.6, foot[1]], [foot[0] + 4.6 * z, foot[1] + 0.2], 1.9 * z, t);
        for (const c of [3.4, 5.4, 7]) under.set(foot[0] + c * z, foot[1] + 1.6 * z, 'W');
        under.limb(hock, [hock[0] - 2.6 * z, hock[1] - 1.6 * z], 1 * z, t);
        if (body === 'farm' && star < 3) {
          // One leg of the dungarees each, more or less.
          const hem: Pt = [lerp(root[0], knee[0], 0.86), lerp(root[1], knee[1], 0.86)];
          under.limb(root, hem, 4.8 * bulk, side > 0 ? FAR_TEAM : TEAM);
          for (const o of [-3, 0, 3])
            under.limb(
              [hem[0] + o * z, hem[1]],
              [hem[0] + o * z, hem[1] + 5 * z],
              0.8,
              side > 0 ? FAR_TEAM : TEAM,
            );
        }
        if (body === 'brute' && side < 0) {
          const q: Pt = [lerp(hock[0], foot[0], 0.5), lerp(hock[1], foot[1], 0.5)];
          under.limb([q[0] - 2.6 * z, q[1]], [q[0] + 2.6 * z, q[1]], 1.3 * z, IRON);
        }
      };
      leg(sides[0] as (typeof sides)[number]);

      // ---- trunk ----
      under.blob(hip[0], hip[1] - 1 * z, 6.2 * bulk, 5.6 * bulk, FUR);
      under.limb(hip, chest, 6 * bulk, FUR);
      under.blob(cx, cy + 2 * z, 9.4 * bulk, 9 * bulk, FUR);
      // Pale down the front, in tufts.
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const q: Pt = [lerp(cx + 4 * bulk, hip[0] + 2.6 * bulk, t), lerp(cy + 1 * z, hip[1] - 1 * z, t)];
        under.limb(q, [q[0] - 1.4 * z, q[1] + 2.6 * z], 1.5 * z, i % 2 ? ['0', '0', '%'] : ['0', '%', '%']);
      }
      // Muscle under it.
      under.limb([cx - 4 * bulk, cy + 7 * bulk], [cx + 4 * bulk, cy + 8 * bulk], 0.6, ['&', '&', '&']);
      // Hackles, from the skull to the tail.
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const root: Pt = [
          lerp(cx - 3 * bulk, hip[0] - 5 * bulk, t) - Math.sin(t * Math.PI) * 3 * bulk,
          lerp(cy - 7 * bulk, hip[1] - 2 * z, t),
        ];
        const reach = (7 - t * 3.4) * (body === 'alpha' ? 1.3 : 1) * z;
        under.limb(
          root,
          [root[0] - reach * 0.9 - flow, root[1] - reach * (0.75 - t * 0.7)],
          1.5 * z,
          i % 2 ? MANE : FAR_MANE,
        );
      }
      leg(sides[1] as (typeof sides)[number]);

      // ---- the scraps ----
      if (body === 'farm') {
        if (star < 3) {
          under.form(
            lerp(cy, hip[1], 0.55),
            hip[1] + 3 * z,
            (t) => [
              lerp(cx, hip[0], 0.55 + t * 0.45) - 5.4 * bulk,
              lerp(cx, hip[0], 0.55 + t * 0.45) + 5.6 * bulk,
            ],
            TEAM,
          );
          under.limb(
            [cx + 5 * bulk, cy - 4 * z],
            [lerp(cx, hip[0], 0.6) + 2 * z, lerp(cy, hip[1], 0.6)],
            1.4 * z,
            TEAM,
          );
        } else {
          rags(under, hip[1] - 3 * z, hip[1] + 9 * z, hip[0] - 6 * bulk, hip[0] + 6 * bulk, TEAM, 6, 4);
          under.limb([cx + 5 * bulk, cy - 3 * z], [hip[0] - 4 * z, hip[1] - 2 * z], 1.3 * z, TEAM);
        }
      } else if (body === 'seer') {
        rags(under, hip[1] - 2 * z, floor - 5, hip[0] - 7 * bulk, hip[0] + 6 * bulk, SLATE, 8, star);
        rags(under, cy + 3 * z, hip[1] + 12 * z, cx - 1 * z, cx + 4.4 * z, TEAM, 3, 2);
        under.limb([hip[0] - 6 * bulk, hip[1] - 2 * z], [hip[0] + 6 * bulk, hip[1] - 2 * z], 1 * z, SILVER);
      } else {
        const long = body === 'brute' ? 11 : body === 'alpha' ? 13 : 9;
        if (body !== 'brute')
          rags(
            under,
            hip[1] - 1 * z,
            hip[1] + (long - 2) * z,
            hip[0] - 6.6 * bulk,
            hip[0] + 6 * bulk,
            SLATE,
            7,
            star + 1,
          );
        rags(
          under,
          hip[1] - 1 * z,
          hip[1] + long * z,
          hip[0] - (body === 'brute' ? 5 : 3) * z,
          hip[0] + (body === 'brute' ? 6 : 4) * z,
          TEAM,
          4,
          star,
        );
        under.limb(
          [hip[0] - 6.4 * bulk, hip[1] - 1 * z],
          [hip[0] + 6 * bulk, hip[1] - 1 * z],
          1.5 * z,
          body === 'runner' ? TEAM : LEATHER,
        );
        if (body === 'alpha' || body === 'brute')
          under.blob(hip[0] + 1, hip[1] - 1 * z, 2.3 * z, 2.1 * z, star === 3 ? ['W', 'a', 'b'] : SILVER);
      }
      if (giant)
        // The moon has got into him.
        for (const [x, y, dx, dy] of [
          [-5, -2, 4, 5],
          [3, -3, -3, 5],
          [-2, 7, 4, 4],
          [-9, 5, 3, 5],
        ] as const) {
          const q: Pt = [cx + x * z, cy + y * z];
          under.limb(q, [q[0] + dx * z, q[1] + dy * z], 0.9, ['W', 'a', 'b']);
          under.limb([q[0] + dx * z, q[1] + dy * z], [q[0] + dx * 0.5 * z, q[1] + (dy + 3) * z], 0.6, [
            'a',
            'b',
            'b',
          ]);
        }

      // ---- arms and head ----
      const beneath = (x: number, y: number): string => over.get(x, y) || under.get(x, y);
      const raise = (deep: number, draw: (ink: Ink) => void): void =>
        over.raise(deep, draw, beneath, MOON_DEEPER);
      const arm = (ink: Ink, side: 1 | -1, reach: Pt, t: Tones): void => {
        const sh: Pt = [cx + side * 6.4 * bulk, cy + 1 * z];
        const to = add(chest, [reach[0] * z + side * (bulk - z) * 5, reach[1] * z]);
        const r = Math.min(13.4 * z, Math.max(8 * z, Math.hypot(to[0] - sh[0], to[1] - sh[1]) * 0.5 + 1));
        const elbow = joint(sh, to, r, r, 1);
        const thick = 3 * bulk;
        ink.blob(sh[0], sh[1], thick + 1.4 * z, thick + 1.4 * z, t);
        ink.limb(sh, elbow, thick, t);
        ink.limb(elbow, to, thick - 0.2, t);
        for (const [q, l] of [
          [0, 5],
          [0.25, 4.4],
          [0.5, 3.4],
        ] as const) {
          const m: Pt = [lerp(elbow[0], to[0], q), lerp(elbow[1], to[1], q)];
          ink.limb(m, [m[0] - l * 0.85 * z, m[1] + l * 0.55 * z], 1.2 * z, side < 0 ? MANE : FAR_MANE);
        }
        const mid = (q: number): Pt => [lerp(elbow[0], to[0], q), lerp(elbow[1], to[1], q)];
        if (body === 'brute') {
          ink.limb(mid(0.6), mid(0.78), thick + 0.8 * z, IRON);
          for (let i = 0; i < 3; i++)
            ink.limb(
              [mid(0.7)[0] - 1, mid(0.7)[1] + (4 + i * 2.6) * z],
              [mid(0.7)[0] - 1.6 + Math.sin(wave + i), mid(0.7)[1] + (5.6 + i * 2.6) * z],
              (i % 2 ? 0.7 : 1.3) * z,
              IRON,
            );
        } else if (body === 'hunter' || body === 'alpha')
          ink.limb(mid(0.5), mid(0.72), thick + 0.2, body === 'alpha' ? SILVER : LEATHER);
        else if (body === 'runner') ink.limb(mid(0.55), mid(0.7), thick + 0.2, TEAM);
        ink.blob(to[0], to[1], 3 * z * (0.6 + f.bulk * 0.4), 2.8 * z * (0.6 + f.bulk * 0.4), t);
        claws(
          ink,
          to,
          2.8 * z,
          to[1] > sh[1] + 9 * z ? 150 : reach[1] < -6 ? 40 : 92,
          star > 1 && body !== 'seer',
        );
      };
      raise(1, (ink) => arm(ink, 1, p.main, FAR_FUR));
      const [hx, hy] = p.head ?? [0, 0];
      const skull = f.skull * z;
      const low = body === 'runner' ? 1 : body === 'brute' ? 2 : 4;
      const eye: Pt = [
        cx + (6 + hx) * z + flow * z,
        cy - (4 + low) * z - 3 * skull + hy * z + flow * z + (p.main[0] > 20 ? 2 * z : 0),
      ];
      const open = p.main[0] > 20 ? 1 : p.main[1] < -6 ? 0.9 : p.gait !== undefined ? 0.5 : 0.36;
      raise(2, (ink) => {
        ink.limb([cx, cy - 2 * z], [eye[0] - 2 * z, eye[1] + 2 * z], 5.4 * (bulk * 0.5 + z * 0.5), FUR);
        wereHead(ink, eye, skull, w, open, wave);
        if (body === 'hunter') {
          // The hood, down round his neck and past saving.
          ink.limb([cx - 6 * z, cy - 5 * z], [cx + 6 * z, cy - 1 * z], 2.6 * z, SLATE);
          ink.limb([cx - 6 * z, cy - 5 * z], [cx - 11 * z - flow, cy + 1 * z], 2.4 * z, SLATE);
          ink.limb([cx - 4 * z, cy - 2.4 * z], [cx + 6 * z, cy + 1.4 * z], 1.2 * z, TEAM);
        } else if (body === 'runner') {
          ink.limb([cx - 5 * z, cy - 4 * z], [cx + 6 * z, cy - 0.4 * z], 1.7 * z, TEAM);
          ink.limb(
            [cx - 5 * z, cy - 4 * z],
            [cx - (14 + flow * 2) * z, cy + (1 - flow) * z + Math.sin(wave)],
            1.5 * z,
            TEAM,
          );
        } else if (body === 'brute')
          ink.limb([cx - 5 * z, cy - 6 * z], [cx + 8 * z, cy - 2 * z], 2 * z, IRON);
        else if (body === 'alpha')
          for (let i = 0; i < 5; i++) {
            const q: Pt = [cx - 2 * z + i * 2.4 * z, cy - 1 * z + Math.sin((i / 4) * Math.PI) * 2 * z];
            ink.limb(q, [q[0], q[1] + 2.4 * z], 0.8 * z, LINEN);
          }
      });
      raise(1, (ink) => arm(ink, -1, p.off ?? CLAW.rest.off ?? [0, 0], FUR));

      const moon: Pt = [cx - 12 * bulk - 3, cy - 8 * z];
      const sky = canvas();
      if (star === 3) fullMoon(sky, moon, giant ? 18 : 12, wave);
      return [
        ...cut(sky, `${id}m`),
        at('sig_moon_crescent', Math.max(2, Math.round(moon[0]) - 9), Math.max(2, Math.round(moon[1]) - 9)),
        ...cut(under, `${id}u`),
        ...cut(over, `${id}o`),
      ];
    };

    const draw = (p: Pose): SpritePlacement[] => {
      const { fx = [], ...shape } = p;
      const key = JSON.stringify(shape);
      let b = seen.get(key);
      if (!b) seen.set(key, (b = bodyOf(p, `p${seen.size}`)));
      return [
        ...b,
        ...fx.map((e) => ({
          ...e,
          x: Math.min(e.x + stage.ax - 26 + (giant ? 14 : 2), stage.w - 9),
          y: Math.max(2, e.y + floor - 70 - (giant ? 14 : 4)),
        })),
      ];
    };
    const down = (): SpritePlacement[] => {
      const ink = canvas();
      const x = stage.ax - 26 * z;
      const b = f.bulk * z;
      const y = floor - 6 * b;
      ink.limb([x + 2 * z, floor - 3], [x - 10 * z, floor - 1.6], 2.4 * z, FUR);
      for (const o of [2, 9]) {
        ink.limb([x + (o + 6) * z, y + 1], [x + o * z, floor - 3 * z], 3 * b, FAR_FUR);
        ink.limb([x + o * z, floor - 3 * z], [x + (o - 6) * z, floor - 1.8], 1.8 * z, FAR_FUR);
      }
      ink.blob(x + 12 * z, y, 7 * b, 5.8 * b, FUR);
      ink.limb([x + 12 * z, y], [x + 28 * z, y], 5.8 * b, FUR);
      ink.blob(x + 28 * z, y, 7.6 * b, 6 * b, FUR);
      ink.limb([x + 12 * z, y - 5 * b], [x + 14 * z, floor - 1], 3 * z, TEAM);
      if (body !== 'brute')
        ink.limb([x + 9 * z, y - 4 * b], [x + 10 * z, floor - 1], 1.6 * z, body === 'farm' ? TEAM : SLATE);
      ink.limb([x + 28 * z, y + 1], [x + 20 * z, floor - 2], 2.6 * b, FUR);
      claws(ink, [x + 19 * z, floor - 2], 2.2 * z, 270, false);
      wereHead(ink, [x + 40 * z, floor - 6 * z], f.skull * z, w, 0, 0);
      ink.limb([x + 41 * z, floor - 7.4 * z], [x + 44.6 * z, floor - 6.4 * z], 1 * z, ['&', '@', '@']);
      return cut(ink, 'fallen');
    };
    const anims = jointAnims({
      holds: CLAW,
      style: 'melee',
      hover: false,
      armBusy: false,
      shield: false,
      slashX: giant ? 78 : 66,
      draw,
      fall: (reel, pose) => {
        const lying = down();
        const wide = { near: [-2, 0], far: [2, 0] } as const;
        return [
          frame(pose('rest', reel)),
          frame(pose('rest', { ...reel, ...wide, sink: 3 })),
          frame(pose('rest', { ...wide, sink: 6, lean: 3, head: [1, 3] }), 2),
          frame(pose('rest', { ...wide, sink: 9, lean: 5, head: [2, 5] }), 2),
          frame(lying),
          frame(lying, 6),
        ];
      },
    });
    return { anims, parts: [...parts.values()] };
  });
  const faction = factionOf(unit);
  return {
    unit,
    kit: {
      build: `were_${body}`,
      weapon: 'claws',
      offhand: null,
      back: null,
      mounted: false,
      camel: false,
      wolf: false,
      faction,
      silhouette: (faction ? FACTION_KIT[faction]?.signature : undefined) ?? null,
      ramps: { armour: 'leather', legs: 'leather', garb: 'moonbound', trim: 'moonbound', headwear: null },
    },
    keys: moonKeys(unit, skin, w.mane, w.coat),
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
