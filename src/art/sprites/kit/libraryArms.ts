/**
 * What the Living Library carries (spec 0156), as shapes for `curvedPart`: `t` runs along the weapon from the hand,
 * `s` across it. W z d D page white, P Q R S vellum, n e f ink, s t 5 6 steel, I J K iron, w x y wood, Y G H gold,
 * r q u rubric red.
 */
type Shape = (t: number, s: number) => string;

export type LibraryWeapon =
  | 'bigquill'
  | 'goldquill'
  | 'rulerblade'
  | 'ladder'
  | 'stackkey'
  | 'asterisk'
  | 'penlance'
  | 'redpen'
  | 'foldstaff'
  | 'nibknife'
  | 'nibglaive'
  | 'endscythe';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
/** A feather, its vane notched where it has been chewed. */
const feather = (t: number, s: number, from: number, len: number, half: number, tones: string): string => {
  const u = (t - from) / len;
  if (u < 0 || u > 1) return '';
  const bend = s - Math.sin(u * 1.8) * 3;
  if (Math.abs(bend) < 0.6) return tones.charAt(2);
  const w = half * Math.sin(Math.min(1, u * 0.9 + 0.16) * Math.PI) ** 0.7 * (bend > 0 ? 1 : 0.72);
  if (Math.abs(bend) > w || (t + Math.abs(bend) * 1.3) % 8 < 0.8) return '';
  return bend < 0 ? tones.charAt(0) : bend < w * 0.6 ? tones.charAt(1) : tones.charAt(2);
};
/** A pen's nib, split, and wet at the point. */
const nib = (
  t: number,
  s: number,
  from: number,
  len: number,
  half: number,
  metal: string,
  wet: string,
): string => {
  const u = (t - from) / len;
  if (u < 0 || u > 1) return '';
  const w = half * (u < 0.3 ? 0.62 + u * 1.26 : ((1 - u) / 0.7) ** 0.9);
  if (Math.abs(s) > Math.max(0.5, w)) return '';
  if (u > 0.74) return wet;
  if (Math.hypot(t - from - len * 0.34, s) < half * 0.26 || (Math.abs(s) < 0.45 && u > 0.34)) return 'F';
  return s < -w * 0.2 ? metal.charAt(0) : s < w * 0.45 ? metal.charAt(1) : metal.charAt(2);
};

export const LIBRARY_SHAPES: Readonly<Record<LibraryWeapon, Shape>> = {
  /** Off something the size of a cottage. It was not using it. */
  bigquill: (t, s) =>
    feather(t, s, 4, 28, 4.6, 'WzD') || nib(-t, s, 13, 7, 1.7, 'IJK', 'e') || rod(t, s, -14, 6, 0.9, 'WzD'),
  goldquill: (t, s) =>
    feather(t, s, 4, 32, 5.6, 'YGH') || nib(-t, s, 14, 9, 2.4, 'WzD', 'q') || rod(t, s, -15, 6, 1.1, 'YGH'),
  /** Twelve inches, and she has measured what each of them does. */
  rulerblade: (t, s) => {
    if (t < 0) return rod(t, s, -5, 0, 1.2, 'rqu');
    if (t > 26 || Math.abs(s) > 2.2) return '';
    if (s > 0.6 && t % 4 < 1) return 'F';
    return s < -1.2 ? 'Y' : s < 1.2 ? 'w' : 'x';
  },
  ladder: (t, s) => {
    if (t < -20 || t > 32) return '';
    if (Math.abs(Math.abs(s) - 4) < 1.1) return s < 0 ? 'w' : 'x';
    if (Math.abs(s) < 3.4 && ((t % 7) + 7) % 7 < 1.6) return 'y';
    return Math.abs(t - 31) < 1.2 && Math.abs(s) < 6 ? 'J' : '';
  },
  /** There is one lock it fits, and it is not telling. */
  stackkey: (t, s) => {
    const d = Math.hypot(t + 10, s);
    if (d < 6 && d > 3.4) return s < 0 ? 'I' : 'J';
    if (t > 22 && t < 33 && s > 0 && s < 9 && !(t > 26 && t < 28.6 && s > 2.6) && !(t > 29 && s > 6))
      return s > 7.6 ? 'K' : s < 3 ? 'I' : 'J';
    for (const at of [2, 18]) if (Math.abs(t - at) < 1.3 && Math.abs(s) < 3) return 'G';
    return rod(t, s, -5, 34, 1.8, 'IJK');
  },
  /** See below. */
  asterisk: (t, s) => {
    const [u, v] = [t - 19, s];
    const d = Math.hypot(u, v);
    if (d < 7) {
      const a = (Math.atan2(v, u) / (Math.PI / 3) + 6) % 1;
      const off = Math.min(a, 1 - a) * (Math.PI / 3) * d;
      if (off < 1.1 + d * 0.12) return v < 0 ? 'r' : 'q';
    }
    return rod(t, s, -14, 15, 1, 'wxy');
  },
  penlance: (t, s) =>
    nib(t, s, 23, 13, 3.2, 'YGH', 'e') ||
    (t > 2 && t < 7 && Math.abs(s) < 5 - (t - 2) * 0.8 ? (s < 0 ? 'I' : 'J') : '') ||
    rod(t, s, -12, 24, 1.4, Math.floor((t + s) / 4) % 2 ? 'rqu' : 'WzD'),
  /** It does not make corrections. It makes things have never been so. */
  redpen: (t, s) =>
    nib(t, s, 24, 14, 4, 'IJK', 'r') ||
    (Math.abs(t - 22.6) < 1.8 && Math.abs(s) < 2.8 ? 'G' : '') ||
    rod(t, s, -20, 22, 1.8 + Math.sin((t + 20) / 14) * 0.6, 'rqu'),
  /** A dragon, folded from a page that was about one. */
  foldstaff: (t, s) => {
    const [u, v] = [t - 20, s];
    if (u > -3 && u < 8 && v > -4 && v < 10 - Math.abs(u - 2) * 1.6) {
      if (Math.hypot(u - 4, v - 1.6) < 1) return 'F';
      return u - v * 0.5 > 2.4 ? 'W' : u + v * 0.4 > 1.6 ? 'z' : 'd';
    }
    if (u >= 6 && u < 14 && Math.abs(v + 2.6 + (u - 6) * 0.5) < 1.9 - (u - 6) * 0.2) return 'P';
    return Math.abs(t - 16) < 1.2 && Math.abs(s) < 2.2 ? 'q' : rod(t, s, -24, 18, 1.2, 'wxy');
  },
  nibknife: (t, s) => nib(t, s, 3, 15, 2.8, 'YGH', 'n') || rod(t, s, -4, 4, 1.3, 'IJK'),
  nibglaive: (t, s) =>
    nib(t, s, 16, 25, 7, 'YGH', 'n') ||
    (Math.abs(t - 15) < 1.8 && Math.abs(s) < 4 ? 'J' : rod(t, s, -24, 17, 1.9, 'IJK')),
  /** For the end. There is always a feather in it somewhere. */
  endscythe: (t, s) => {
    const u = (s + 1) / 24;
    if (u > 0 && u < 1) {
      const d = t - 27 + u * u * 13;
      const w = 4.4 * (1 - u) ** 0.7;
      if (d < 1.2 && d > -w) return d > 0 ? 'W' : d > -w * 0.6 ? 'z' : 'D';
    }
    const f = feather(t, s + 1, 26, 12, 3, 'nef');
    return f || (Math.abs(t - 25) < 1.6 && Math.abs(s) < 2.2 ? 'G' : rod(t, s, -26, 27, 1.2, 'nef'));
  },
};
