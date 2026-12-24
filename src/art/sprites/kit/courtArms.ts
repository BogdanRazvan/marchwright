/**
 * What the Chess Court carries (spec 0158), as shapes for `curvedPart`: `t` runs along the weapon from the hand,
 * `s` across it. P Q R S the piece's own colour, 0 % & @ the other side's, Y G H 8 gold, I J K dark steel, s t 5 6
 * steel, w x y wood, L M N leather, r q u crimson, 1 2 3 fire.
 */
type Shape = (t: number, s: number) => string;

export type CourtWeapon =
  | 'pawnsword'
  | 'pawnpike'
  | 'pawngreat'
  | 'rookmace'
  | 'gatehammer'
  | 'castlemaul'
  | 'courtsabre'
  | 'errantlance'
  | 'ebonblade'
  | 'slantcrook'
  | 'archcrook'
  | 'squarestaff'
  | 'guardglaive'
  | 'handrapier'
  | 'queenblade'
  | 'princerod'
  | 'regentmace'
  | 'kingsceptre';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
const ball = (d: number, r: number, s: number, tones: string): string =>
  d > r ? '' : s < -r * 0.2 ? tones.charAt(0) : s < r * 0.5 ? tones.charAt(1) : tones.charAt(2);
/** A straight blade with a fuller and a point. */
const blade = (t: number, s: number, from: number, to: number, half: number, tones = 'st5'): string => {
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
/** A hammer's head across the shaft, banded in gold. */
const maul = (t: number, s: number, at: number, deep: number, wide: number, tones: string): string => {
  if (Math.abs(t - at) > deep || Math.abs(s) > wide) return '';
  if (Math.abs(Math.abs(s) - wide + 1.8) < 0.8) return s < 0 ? 'Y' : 'G';
  return t > at + deep * 0.4 ? tones.charAt(0) : t > at - deep * 0.4 ? tones.charAt(1) : tones.charAt(2);
};
/** A crook, closed on itself, with the bishop's cut through it. */
const crook = (t: number, s: number, at: number, r: number): string => {
  const [u, v] = [t - at, s - r * 0.5];
  const d = Math.hypot(u, v);
  if (d > r || d < r - 2.4 || (u < 0 && v > 0)) return '';
  return Math.abs(u - v) < 1 && u > 0 ? '' : v < 0 ? 'Y' : 'G';
};

export const COURT_SHAPES: Readonly<Record<CourtWeapon, Shape>> = {
  pawnsword: (t, s) => hilt(t, s, 3.2, 'YGH') || blade(t, s, 3, 19, 1.7),
  /** One square, straight ahead. */
  pawnpike: (t, s) =>
    (t > 22 && t < 34 && Math.abs(s) < Math.min((34 - t) * 0.4, (t - 21) * 1.4, 2.8)
      ? s < 0
        ? 's'
        : 't'
      : '') ||
    ball(Math.hypot(t - 20, s), 2.4, s, 'PQR') ||
    rod(t, s, -20, 20, 1.1, 'wxy'),
  pawngreat: (t, s) =>
    hilt(t, s, 6, 'YGH', -9) || (Math.hypot(t - 2, s) < 2.6 ? 'Q' : '') || blade(t, s, 3, 38, 3, 'IJK'),
  rookmace: (t, s) => {
    if (t > 21 && t < 25 && Math.abs(s) < 5 && Math.floor((s + 5) / 2) % 2 === 0) return s < 0 ? 'P' : 'Q';
    return t > 13 && t < 22 && Math.abs(s) < 5 - (t < 15 ? 1.4 : 0)
      ? Math.abs(t - 15.4) < 0.8
        ? 'G'
        : s < -2
          ? 'P'
          : s < 2
            ? 'Q'
            : 'R'
      : rod(t, s, -8, 14, 1.2, 'wxy');
  },
  gatehammer: (t, s) =>
    maul(t, s, 24, 5, 9, 'PQR') ||
    (Math.abs(t - 18) < 1 && Math.abs(s) < 2.4 ? 'G' : '') ||
    rod(t, s, -16, 20, 1.5, 'wxy'),
  /** It used to be a gatepost. It is still attached to some of the gate. */
  castlemaul: (t, s) => {
    if (t > 32 && t < 37 && Math.abs(s) < 12 && Math.floor((s + 12) / 4) % 2 === 0) return s < 0 ? 'P' : 'Q';
    return maul(t, s, 26, 7, 12, 'PQR') || rod(t, s, -20, 20, 2, 'IJK');
  },
  courtsabre: (t, s) => {
    const off = s - (t > 3 ? ((t - 3) / 22) ** 2 * 5 : 0);
    return hilt(t, s, 3.4, 'YGH') || blade(t, off, 3, 25, 2);
  },
  errantlance: (t, s) =>
    (t > 3 && t < 8 && Math.abs(s) < 5.4 - (t - 3) * 0.7 ? (s < 0 ? 'Y' : 'G') : '') ||
    (t > 29 && t < 37 && Math.abs(s) < (37 - t) * 0.4 ? 's' : '') ||
    (t >= 8 && t <= 29 && Math.abs(s) < 2.4 - (t - 8) * 0.05
      ? Math.floor((t + s) / 4) % 2
        ? s < 0
          ? '0'
          : '%'
        : s < 0
          ? 'T'
          : 'U'
      : rod(t, s, -12, 8, 1.3, 'wxy')),
  /** Nobody has seen the other edge. */
  ebonblade: (t, s) =>
    hilt(t, s, 6.4, 'YGH', -9) ||
    (t > 37 ? '' : t > 5 && t < 31 && Math.abs(s) < 0.6 ? '2' : blade(t, s, 3, 37, 3.2, 'IJK')),
  slantcrook: (t, s) =>
    crook(t, s, 25, 5.4) ||
    (Math.abs(t - 19) < 1.1 && Math.abs(s) < 2.2 ? 'G' : '') ||
    rod(t, s, -21, 21, 1.1, 'wxy'),
  archcrook: (t, s) =>
    crook(t, s, 29, 7) ||
    ball(Math.hypot(t - 29, s - 3.5), 1.8, s - 3.5, '123') ||
    ball(Math.hypot(t - 21, s), 2.6, s, 'YGH') ||
    rod(t, s, -24, 24, 1.2, 'PQR'),
  /** Sixty-four of them, seen from the right side. */
  squarestaff: (t, s) => {
    // One square of it, on its corner, quartered.
    const [u, v] = [t - 30, s];
    const d = Math.abs(u) + Math.abs(v);
    if (d < 10)
      return d > 7.4
        ? v < 0
          ? 'Y'
          : 'G'
        : u + v > 0 === u - v > 0
          ? v < 0
            ? '0'
            : '%'
          : u > 0
            ? 'P'
            : 'Q';
    return Math.abs(t - 19) < 1.2 && Math.abs(s) < 2.6 ? 'Y' : rod(t, s, -26, 21, 1.3, 'YGH');
  },
  guardglaive: (t, s) => {
    const u = (t - 18) / 18;
    if (u > 0 && u < 1 && s > -1.4 - u * 1.2 && s < 4.6 * Math.sin(u * 2.6 + 0.4) - 0.4)
      return s < 0.4 ? 's' : s < 2.4 ? 't' : '5';
    return Math.abs(t - 17) < 1.4 && Math.abs(s) < 2.8 ? 'G' : rod(t, s, -20, 18, 1.1, 'PQR');
  },
  handrapier: (t, s) =>
    (Math.abs(Math.hypot((t - 1) * 0.9, s) - 3.6) < 0.8 && t > 0 ? (s < 0 ? 'Y' : 'G') : '') ||
    rod(t, s, -5, 2, 1, 'LMN') ||
    blade(t, s, 4, 30, 1.2),
  queenblade: (t, s) => {
    if (t > 3 && t < 6 && Math.abs(s) < 5 && Math.abs(s) % 2.4 < 1.5) return 'Y';
    return hilt(t, s, 5.4, 'YGH', -6) || blade(t, s, 4, 35, 1.9);
  },
  princerod: (t, s) =>
    ball(Math.hypot(t - 14, s), 3.2, s, 'rqu') ||
    (Math.abs(t - 10) < 1 && Math.abs(s) < 2.6 ? 'Y' : '') ||
    rod(t, s, -6, 12, 0.9, 'YGH'),
  regentmace: (t, s) =>
    ball(Math.hypot(t - 24, s), 4, s, 'YGH') ||
    (t > 27 && t < 32 && Math.abs(s) < 0.9 ? 'Y' : '') ||
    (Math.abs(t - 18) < 1.2 && Math.abs(s) < 3 ? 'G' : '') ||
    rod(t, s, -24, 21, 1.3, 'PQR'),
  /** The cross goes on top. It is how you tell him from her. */
  kingsceptre: (t, s) => {
    if ((t > 28 && t < 39 && Math.abs(s) < 1.4) || (Math.abs(t - 34) < 1.4 && Math.abs(s) < 4.6))
      return s < 0 ? 'Y' : 'G';
    return (
      ball(Math.hypot(t - 24, s), 5, s, '0%&') ||
      (Math.abs(t - 18) < 1.4 && Math.abs(s) < 3.6 ? 'Y' : '') ||
      rod(t, s, -24, 20, 1.5, 'YGH')
    );
  },
};
