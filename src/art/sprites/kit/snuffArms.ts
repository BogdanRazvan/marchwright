/**
 * What the Unlit carry (spec 0160), as shapes for `curvedPart`: `t` runs along the weapon from the hand, `s` across it.
 * Y G H 8 candle light, 1 2 3 v ember, 0 % & @ ash, n e f g indigo dusk, I J K dark steel, s t 5 6 steel, w x y wood,
 * L M N leather, W z d wax.
 */
type Shape = (t: number, s: number) => string;

export type SnuffWeapon =
  | 'sweepbrush'
  | 'ashknife'
  | 'cinderblade'
  | 'lampfork'
  | 'glareladle'
  | 'gulletclaw'
  | 'cutrazor'
  | 'paleknife'
  | 'guillotine'
  | 'snuffpole'
  | 'duskbranch'
  | 'emberpoker'
  | 'doutersword'
  | 'cinderkeen'
  | 'lastnight';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
const ball = (d: number, r: number, s: number, tones: string): string =>
  d > r ? '' : s < -r * 0.2 ? tones.charAt(0) : s < r * 0.5 ? tones.charAt(1) : tones.charAt(2);
const blade = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to) return '';
  const w = Math.min(half, (to - t) * 0.6 + 0.3);
  if (Math.abs(s) > w) return '';
  return Math.abs(s) < 0.5 && half > 1.6 && t < to - 6
    ? tones.charAt(2)
    : s < 0
      ? tones.charAt(0)
      : tones.charAt(1);
};
const hilt = (t: number, s: number, guard: number, metal: string, back = -5): string =>
  (Math.abs(t - 2) < 1.1 && Math.abs(s) < guard ? metal.charAt(s < 0 ? 0 : 1) : '') ||
  ball(Math.hypot(t - back, s), 1.8, s, metal) ||
  rod(t, s, back, 2, 1, 'LMN');
/** A flame standing off the end of something. */
const flame = (t: number, s: number, at: number, long: number): string => {
  const u = (t - at) / long;
  if (u < 0 || u > 1 || Math.abs(s) > (1 - u) * long * 0.42 * (0.6 + u)) return '';
  return Math.abs(s) < (1 - u) * long * 0.16 ? 'W' : s < 0 ? 'Y' : 'G';
};

export const SNUFF_SHAPES: Readonly<Record<SnuffWeapon, Shape>> = {
  /** Up one, down the next, and nobody looks at the sweep. */
  sweepbrush: (t, s) => {
    const d = Math.hypot((t - 21) * 1.5, s);
    if (d < 2.4) return 'G';
    if (d < 9.6)
      return Math.floor((Math.atan2(s, (t - 21) * 1.5) + 4) * 4.4) % 2
        ? d > 8
          ? ''
          : '&'
        : d > 5
          ? '@'
          : '&';
    return rod(t, s, -14, 20, 1, 'wxy');
  },
  ashknife: (t, s) => hilt(t, s, 2.6, 'IJK', -4) || blade(t, s, 3, 16, 1.7, '0%&'),
  /** Still going. */
  cinderblade: (t, s) => {
    const off = s - ((Math.max(0, t) / 30) ** 2 * 5 - 1);
    if (t < 3 || t > 33 || Math.abs(off) > Math.min(2.8, (33 - t) * 0.3)) return hilt(t, s, 4, 'IJK');
    return Math.abs(off) < 0.7 ? 'Y' : off < 0 ? '1' : '2';
  },
  lampfork: (t, s) => {
    if (t > 16 && t < 27 && (Math.abs(s) < 0.8 || Math.abs(Math.abs(s) - 3.6) < 0.8))
      return s < 0 ? 's' : 't';
    return (Math.abs(t - 16) < 1.2 && Math.abs(s) < 4.4 ? 't' : '') || rod(t, s, -10, 16, 1.1, 'IJK');
  },
  /** For the last of it. */
  glareladle: (t, s) => {
    const d = Math.hypot(t - 25, s);
    if (d < 4.6) return flame(t, s, 23, 8) || (d < 3 ? 'Y' : 'G');
    if (d < 7) return s < 0 ? 's' : t > 27 ? 't' : '5';
    return rod(t, s, -12, 19, 1.4, 'IJK');
  },
  gulletclaw: (t, s) => {
    for (const o of [-4, 0, 4]) {
      const off = s - o - ((t / 16) ** 2 * 3 - 1);
      if (t > 3 && t < 17 && Math.abs(off) < 1.9 - t * 0.1) return off < 0 ? '0' : '%';
    }
    return '';
  },
  /** Closer than that and you would not have noticed. */
  cutrazor: (t, s) =>
    (t > 2 && t < 17 && s > -1.6 && s < 2.6 ? (s < -0.4 ? '5' : s < 1.4 ? 't' : 's') : '') ||
    (Math.hypot(t - 1.4, s) < 1.6 ? 'G' : '') ||
    rod(t, s + t * 0.3, -9, 1, 1.2, 'IJK'),
  paleknife: (t, s) => {
    const off = s + Math.sin(Math.max(0, t) * 0.13) * 1.6;
    return (
      (t > 2 && t < 25 && Math.abs(off) < Math.min(1.5, (25 - t) * 0.3) ? (off < 0 ? 'W' : 't') : '') ||
      rod(t, s, -6, 2, 1.2, '&@@')
    );
  },
  /** The slanted edge. It is said to be kinder. */
  guillotine: (t, s) => {
    if (t > 19 && t < 37 && s > -10 && s < 10) {
      if (t > 34) return s < 0 ? 'I' : 'J';
      const edge = 21 + (s + 10) * 0.42;
      if (t < edge) return rod(t, s, -20, 36, 1.5, 'wxy');
      return t < edge + 1.8
        ? 's'
        : t < edge + 3.4
          ? 't'
          : Math.hypot(t - 32, s) < 1.4
            ? 'F'
            : s < -3
              ? 't'
              : s < 5
                ? '5'
                : '6';
    }
    return rod(t, s, -20, 36, 1.5, 'wxy');
  },
  /** A little bell for putting over things. */
  snuffpole: (t, s) => {
    if (t > 20 && t < 29 && Math.abs(s) < 0.8 + (29 - t) * 0.52) return s < -1 ? 'Y' : s < 1.6 ? 'G' : 'H';
    return ball(Math.hypot(t - 30, s), 1.4, s, 'YGH') || rod(t, s, -20, 21, 1, 'IJK');
  },
  duskbranch: (t, s) => {
    for (const [o, top] of [
      [-7, 26],
      [0, 30],
      [7, 26],
    ] as const) {
      const f = flame(t, s - o, top, 6);
      if (f) return f;
      if (t > top - 5 && t < top && Math.abs(s - o) < 1.4) return s < o ? 'W' : 'z';
      if (Math.abs(t - top + 5.4) < 0.8 && Math.abs(s - o) < 2.4) return 'G';
    }
    const arc = 21 - Math.sqrt(Math.max(0, 1 - (s / 7.6) ** 2)) * 6;
    if (Math.abs(s) < 7.6 && Math.abs(t - arc) < 1) return s < 0 ? 'I' : 'J';
    return rod(t, s, -20, 25, 1.1, 'IJK');
  },
  emberpoker: (t, s) => {
    if (t > 24 && t < 34 && Math.abs(s) < (34 - t) * 0.34) return s < 0 ? 'Y' : '1';
    if (t > 20 && t < 25 && s > 0 && s < 7 && Math.abs(t - 25 + s * 0.5) < 1.4) return '2';
    return (
      (Math.hypot(t + 16, s) < 3 && Math.hypot(t + 16, s) > 1.4 ? 'J' : '') ||
      rod(t, s, -14, 25, 1.2, t > 17 ? '23v' : 'IJK')
    );
  },
  doutersword: (t, s) => hilt(t, s, 5, 'YGH', -7) || blade(t, s, 3, 34, 2.7, 'st5'),
  /** It was a good sword before the fire. */
  cinderkeen: (t, s) => {
    const chip = Math.sin(t * 1.9) * 0.8 + Math.sin(t * 0.7) * 0.5;
    if (t > 4 && t < 36 && Math.abs(s) < 0.5 + Math.abs(chip) * 0.5) return Math.floor(t / 3) % 3 ? '2' : '1';
    return (
      hilt(t, s, 6, '%&@', -9) ||
      (t > 3 && t < 37 && Math.abs(s) < Math.min(3.4 + chip * 0.5, (37 - t) * 0.6) ? (s < 0 ? '&' : '@') : '')
    );
  },
  /** What is on the other side of it is further away than that. */
  lastnight: (t, s) => {
    if (t > 3 && t < 38 && Math.abs(s) < Math.min(3.8, (38 - t) * 0.5 + 0.3)) {
      if ((Math.floor(t * 7) + Math.floor(s + 9) * 5) % 37 === 0) return 'W';
      return Math.abs(s) > Math.min(3.8, (38 - t) * 0.5 + 0.3) - 1 ? (s < 0 ? 'n' : 'e') : 'g';
    }
    return hilt(t, s, 7, 'nef', -9);
  },
};
