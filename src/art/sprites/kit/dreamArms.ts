/**
 * What the Dreamwalkers carry (spec 0159), as shapes for `curvedPart`: `t` runs along the weapon from the hand, `s`
 * across it. P Q R S dusk mauve, 0 % & moon-pale lilac, Y G H 8 gold, s t 5 6 steel, I J K dark steel, w x y wood,
 * L M N leather, n e f night, a b c v sand, 1 2 3 fire.
 */
type Shape = (t: number, s: number) => string;

export type DreamWeapon =
  | 'moonlamp'
  | 'moonwand'
  | 'moonmobile'
  | 'wakesword'
  | 'morningstar'
  | 'dawnblade'
  | 'duskclaw'
  | 'hagneedle'
  | 'marereaper'
  | 'lambcrook'
  | 'bellcrook'
  | 'fleececrook'
  | 'dustshovel';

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
/** A crescent, open to one side. */
const crescent = (t: number, s: number, at: number, r: number, tones: string): string => {
  if (Math.hypot(t - at, s) > r || Math.hypot(t - at - r * 0.28, s - r * 0.5) < r * 0.78) return '';
  return s < -r * 0.5 ? tones.charAt(0) : s < 0 ? tones.charAt(1) : tones.charAt(2);
};
const crook = (t: number, s: number, at: number, r: number, wide: number, tones: string): string => {
  const [u, v] = [t - at, s - r + wide * 0.5];
  const d = Math.hypot(u, v);
  if (d > r || d < r - wide || (u < 0 && v < r * 0.35)) return '';
  return v < 0 ? tones.charAt(0) : u > 0 ? tones.charAt(1) : tones.charAt(2);
};

export const DREAM_SHAPES: Readonly<Record<DreamWeapon, Shape>> = {
  /** To find the way to bed by. */
  moonlamp: (t, s) =>
    crescent(t, s, 21, 5, 'YYG') ||
    (Math.abs(t - 15) < 1 && Math.abs(s) < 2 ? 'G' : '') ||
    rod(t, s, -14, 15, 1, 'wxy'),
  moonwand: (t, s) =>
    crescent(t, s, 28, 7, 'YYG') ||
    ball(Math.hypot(t - 29, s - 3), 1.6, s - 3, '000') ||
    ball(Math.hypot(t - 20, s), 2.2, s, '0%&') ||
    rod(t, s, -18, 21, 1.1, 'PQR'),
  /** It turns. That is the last thing anybody remembers about it. */
  moonmobile: (t, s) => {
    if (Math.abs(t - 25) < 1 && Math.abs(s) < 9) return s < 0 ? 'Y' : 'G';
    for (const o of [-8, 8]) {
      if (Math.abs(s - o) < 0.6 && t > 18 && t < 25) return 'G';
      const [u, v] = [Math.abs(t - 16), Math.abs(s - o)];
      if (u + v < 3 || (u < 0.7 && v < 3.6) || (v < 0.7 && u < 3.6)) return s < o ? 'Y' : 'G';
    }
    return crescent(t, s, 31, 6, 'YYG') || rod(t, s, -14, 26, 1.1, '0%&');
  },
  wakesword: (t, s) => hilt(t, s, 4, 'YGH') || blade(t, s, 3, 25, 2, 'st5'),
  /** The hour nobody wants to meet. */
  morningstar: (t, s) => {
    const [u, v] = [t - 20, s];
    const d = Math.hypot(u, v);
    const a = Math.atan2(v, u);
    if (d < 4.6) return ball(d, 4.6, s, 'YGH');
    if (d < 9 && Math.abs(Math.sin(a * 4)) * d < 2.6 - (d - 4.6) * 0.55) return s < 0 ? 'Y' : 'G';
    return rod(t, s, -8, 16, 1.3, 'IJK');
  },
  dawnblade: (t, s) => {
    const d = Math.hypot(t - 2, s);
    if (d < 6.4 && t > 2 && Math.abs(Math.sin(Math.atan2(s, t - 2) * 5)) < 0.62 + (4.4 - d) * 0.4)
      return s < 0 ? 'Y' : 'G';
    return (
      hilt(t, s, 6.4, 'YGH', -9) ||
      (t > 5 && t < 28 && Math.abs(s) < 0.6 ? '1' : blade(t, s, 3, 37, 3, 'Yst'))
    );
  },
  duskclaw: (t, s) => {
    const off = s - ((Math.max(0, t) / 19) ** 2 * 7 - 1);
    return t > 2 && t < 20 && Math.abs(off) < 2 - (t / 20) * 1.7
      ? off < 0
        ? '0'
        : '%'
      : rod(t, s, -4, 2, 1.2, 'nef');
  },
  /** For the dolls. */
  hagneedle: (t, s) => {
    if (t > -6 && t < -1 && Math.abs(s) < 1.8) return Math.abs(s) < 0.6 && t < -2 ? '' : 's';
    return t >= -1 && t < 30 && Math.abs(s) < Math.min(1.3, (30 - t) * 0.12 + 0.3) ? (s < 0 ? 's' : 't') : '';
  },
  marereaper: (t, s) => {
    const u = (s + 3) / 23;
    const mid = 30 - u * u * 13;
    if (u > 0 && u < 1 && Math.abs(t - mid) < 3.2 * (1 - u ** 1.6) + 0.3)
      return t > mid + 0.6 ? '0' : t > mid - 1 ? '%' : '&';
    return ball(Math.hypot(t - 29, s), 2.6, s, 'YGH') || rod(t, s, -24, 30, 1.3, 'nef');
  },
  lambcrook: (t, s) => crook(t, s, 23, 5, 2.2, 'wxy') || rod(t, s, -19, 23, 1.1, 'wxy'),
  bellcrook: (t, s) =>
    (t > 14 && t < 21 && Math.abs(s - 9) < 1 + (21 - t) * 0.42 ? (s < 9 ? 'Y' : 'G') : '') ||
    crook(t, s, 28, 6, 2.6, 'wxy') ||
    rod(t, s, -22, 28, 1.4, 'wxy'),
  fleececrook: (t, s) =>
    crook(t, s, 27, 6.4, 2.6, '0%&') ||
    ball(Math.hypot(t - 17, s), 2.4, s, 'YGH') ||
    rod(t, s, -14, 27, 1.2, 'PQR'),
  /** Somebody has to come round for it. */
  dustshovel: (t, s) => {
    if (t > 17 && t < 33 && Math.abs(s) < 5 - Math.max(0, t - 28) * 0.8) {
      if (t > 20 && t < 28 && Math.abs(s) < 3) return s < 0 ? 'a' : 'b';
      return s < -1 ? 's' : s < 2.4 ? 't' : '5';
    }
    return (Math.abs(t + 18) < 1.2 && Math.abs(s) < 3 ? 'x' : '') || rod(t, s, -18, 18, 1.2, 'wxy');
  },
};
