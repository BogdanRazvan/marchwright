/**
 * What the Legion carries (spec 0149), as shapes for `curvedPart`: `t` runs along the weapon from the hand, `s`
 * across it. s t u v steel, G H I J gold, w x y wood, L M N leather, a b c golden light, P Q R oxblood.
 */
type Shape = (t: number, s: number) => string;

export type LegionWeapon =
  | 'gladius'
  | 'goldgladius'
  | 'spatha'
  | 'hasta'
  | 'goldhasta'
  | 'pilum'
  | 'heavypilum'
  | 'goldpilum'
  | 'vine'
  | 'knobstaff'
  | 'signum'
  | 'aquila'
  | 'sunaquila'
  | 'fasces';

const pole = (t: number, s: number, from: number, to: number): string =>
  t < from || t > to || s < -1 || s > 0.9 ? '' : s < 0 ? 'w' : 'x';

/** Broad, short and leaf shaped, a round pommel behind the hand. */
const blade =
  (len: number, half: number, gold: boolean): Shape =>
  (t, s) => {
    const [lit, body, dark] = gold ? ['a', 'b', 'c'] : ['s', 't', 'u'];
    if (t < -2) return Math.hypot(t + 3.6, s) < 2.1 ? (s < 0 ? 'G' : 'H') : '';
    if (t < 2) return Math.abs(s) < 1 ? 'M' : '';
    if (t < 3.6) return Math.abs(s) < half + 1.4 ? (s < 0 ? 'G' : 'I') : '';
    const u = (t - 3.6) / (len - 3.6);
    if (u > 1) return '';
    const w = (half - 0.55 * Math.sin(Math.min(1, u / 0.72) * Math.PI)) * (u > 0.76 ? (1 - u) / 0.24 : 1);
    if (Math.abs(s) > w + 0.2) return '';
    return Math.abs(s) < 0.5 ? dark : s < 0 ? lit : body;
  };

/** A leaf of metal at the end of a shaft. */
const leafHead = (t: number, s: number, at: number, len: number, half: number, tones: string): string => {
  const u = (t - at) / len;
  if (u < 0 || u > 1) return '';
  const w = half * Math.sin(Math.min(1, u * 1.1 + 0.18) * Math.PI) + 0.3;
  return Math.abs(s) > w ? '' : tones.charAt(Math.abs(s) < 0.5 ? 1 : s < 0 ? 0 : 2);
};

/** A pilum: a long thin shank set in a block of wood. */
const pilum =
  (shank: string, tip: string, light: boolean, block = 2): Shape =>
  (t, s) => {
    if (light && t > 22 && t < 34) {
      const lick = 3.4 * Math.sin(((t - 21) / 13) * Math.PI) * (0.7 + 0.3 * Math.sin(t * 1.7));
      if (Math.abs(s) > 1.2 && Math.abs(s) < lick) return 'c';
    }
    if (t > 28 && t < 33) return Math.abs(s) < (33 - t) * 0.55 ? tip.charAt(s < 0 ? 0 : 1) : '';
    if (t > 13 && t <= 28) return Math.abs(s) < 0.75 ? shank : '';
    if (t > 8 && t <= 13) return Math.abs(s) < block ? (s < -0.5 ? 'w' : s < 0.8 ? 'x' : 'y') : '';
    if (Math.abs(t) < 2.4) return Math.abs(s) < 1.2 ? 'Q' : '';
    return pole(t, s, -15, 8);
  };

/** An eagle seen from the front, wings lifted; `r` its size. */
const eagle = (u: number, v: number, r: number, tones: string): string => {
  const [lit, body, dark] = [...tones] as [string, string, string];
  const a = Math.abs(v);
  if (Math.hypot(u - r * 0.72, v * 1.1) < r * 0.26) return v > 0.3 ? body : lit;
  if (u > r * 0.6 && u < r * 0.78 && v > 0 && v < r * 0.48) return dark;
  if (Math.hypot(u * 0.8, v * 1.35) < r * 0.52) return v < 0 ? lit : body;
  // Wings: up and out, their feathers cut into the lower edge.
  const top = -r * 0.1 + a * 1.05;
  const low = -r * 0.45 + a * 0.62 + (Math.round(a) % 3 === 0 ? 1.4 : 0);
  if (a > r * 0.25 && a < r * 1.05 && u < top + r * 0.15 && u > low) return u > top - 1.2 ? lit : body;
  return '';
};

const signum: Shape = (t, s) => {
  const hand = leafHead(t, s, 27, 7, 2.2, 'GGH');
  if (hand) return hand;
  // A wreath, then medals down the pole.
  const ring = Math.hypot(t - 23, s);
  if (ring < 4 && ring > 1.9) return s < 0 ? 'G' : 'I';
  for (const at of [16, 10.6])
    if (Math.hypot(t - at, s) < 2.7) return Math.hypot(t - at, s) < 1 ? 'P' : s < 0 ? 'G' : 'H';
  return pole(t, s, -19, 27);
};
const aquila =
  (r: number, tones: string): Shape =>
  (t, s) => {
    const bird = eagle(t - 25, s, r, tones);
    if (bird) return bird;
    if (Math.abs(t - 19.4) < 1.3) return Math.abs(s) < 4.4 ? (s < 0 ? 'G' : 'I') : '';
    if (Math.hypot(t - 14, s) < 2.6) return Math.hypot(t - 14, s) < 1 ? 'P' : s < 0 ? 'G' : 'H';
    return pole(t, s, -19, 20);
  };

export const LEGION_SHAPES: Readonly<Record<LegionWeapon, Shape>> = {
  gladius: blade(18, 2.2, false),
  goldgladius: blade(20, 2.5, true),
  spatha: blade(25, 2.3, false),
  hasta: (t, s) => leafHead(t, s, 24, 9, 2.5, 'stu') || pole(t, s, -20, 24),
  goldhasta: (t, s) => {
    const head = leafHead(t, s, 21, 12, 3.4, 'abc');
    if (head) return head;
    if (Math.abs(t - 20) < 1.2) return Math.abs(s) < 3.6 ? 'G' : '';
    return pole(t, s, -20, 21);
  },
  pilum: pilum('t', 'st', false),
  heavypilum: (t, s) =>
    Math.hypot(t - 14.6, s) < 2.7 ? (s < 0 ? '5' : '6') : pilum('t', 'st', false, 2.4)(t, s),
  goldpilum: pilum('b', 'ab', true),
  /** The centurion's vine staff, knotted. */
  vine: (t, s) => {
    if (t < -5 || t > 19) return '';
    const d = s - Math.sin(t * 0.5) * 1.1;
    const knot = Math.abs((t % 7) - 3) < 1 ? 0.7 : 0;
    return Math.abs(d) < 1.1 + knot ? (d < -0.3 ? 'w' : d < 0.7 ? 'x' : 'y') : '';
  },
  knobstaff: (t, s) => (Math.hypot(t - 27, s) < 2.5 ? (s < 0 ? 'G' : 'H') : pole(t, s, -20, 25)),
  signum,
  aquila: aquila(7.4, 'GHI'),
  sunaquila: aquila(8.6, 'abc'),
  /** Rods bound in red round an axe. */
  fasces: (t, s) => {
    if (t > 11 && t < 22 && s > 1.8) {
      const u = (t - 16.5) / 5.5;
      const edge = 8.4 - u * u * 1.6;
      if (s < edge && Math.abs(u) < 0.35 + s * 0.09) return s > edge - 1.4 ? 's' : 't';
    }
    if (t < -11 || t > 24 || Math.abs(s) > 2.6) return '';
    if ([-8, -1, 6, 20].some((b) => Math.abs(t - b) < 1.1)) return s < 0 ? 'P' : 'Q';
    return 'wxwyx'.charAt(Math.min(4, Math.max(0, Math.round(s + 2))));
  },
};
