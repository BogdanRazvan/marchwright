/**
 * What the Sun Sultanate carries (spec 0147), as shapes for `curvedPart`: `t` runs along the weapon from the
 * hand, `s` across it. s t u v steel, G H I J gold, w x y wood, L M leather, K O q sun fire, a b c light,
 * 5 6 7 sand, * ^ night, F black, W white.
 */
type Shape = (t: number, s: number) => string;

export type SultanWeapon =
  | 'scimitar'
  | 'shamshir'
  | 'sandblade'
  | 'cleaver'
  | 'khopesh'
  | 'stormglaive'
  | 'sunstaff'
  | 'raystaff'
  | 'noonstaff'
  | 'cobrastaff'
  | 'eyestaff'
  | 'moonstaff';

/** A curved blade, sharp on its outer side: `bend` back at the tip, `belly` its extra width past the middle. */
const sabre =
  (len: number, bend: number, belly: number, tones = 'stu'): Shape =>
  (t, s) => {
    if (t < -5 || t > len) return '';
    if (t < 2) {
      if (t > 0.2) return Math.abs(s) < 3.6 ? (s < 0 ? 'G' : 'H') : '';
      if (t < -3.4) return Math.abs(s + 0.6) < 1.8 ? 'G' : '';
      return Math.abs(s) < 1.3 ? (s < 0 ? 'L' : 'M') : '';
    }
    const u = (t - 2) / (len - 2);
    const mid = -bend * u * u;
    const half = (1.4 + belly * Math.sin(Math.PI * u ** 1.6)) * (u > 0.8 ? (1 - u) * 4 + 0.2 : 1);
    const d = s - mid;
    if (Math.abs(d) > half) return '';
    return tones.charAt(d > half - 1.1 ? 0 : d < -half + 1 ? 2 : 1);
  };
const pole = (t: number, s: number, to: number, from = -17): string => {
  if (t < from || t > to || s < -1.2 || s > 0.9) return '';
  if (t < from + 2 || Math.abs(t - to + 3) < 1) return s < 0 ? 'G' : 'H';
  return s < -0.4 ? 'w' : s < 0.4 ? 'x' : 'y';
};
/** A disc of sun with its rim; `rays` of them, `long`. */
const sun = (t: number, s: number, r: number, rays: number, long: number): string => {
  const d = Math.hypot(t, s);
  if (d <= r) return d > r - 1.2 ? (t - s > 0 ? 'G' : 'H') : t - s > 1 ? 'W' : 'K';
  if (d > r + long) return '';
  const beam = Math.cos(Math.atan2(s, t) * rays);
  return beam > 0.35 + ((d - r) / long) * 0.55 ? (t - s > 0 ? 'G' : 'H') : '';
};
/** A crescent, open away from the hand. */
const crescent = (t: number, s: number, r: number, bite: number): string => {
  if (Math.hypot(t, s) > r || Math.hypot(t - bite, s) < r - 0.8) return '';
  return s < 0 ? 'G' : 'H';
};

export const SULTAN_SHAPES: Readonly<Record<SultanWeapon, Shape>> = {
  scimitar: sabre(21, 6, 1),
  shamshir: sabre(25, 9, 1.2),
  /** Steel to the middle, blown sand past it. */
  sandblade: (t, s) => {
    const ch = sabre(28, 11, 2)(t, s);
    if (t < 14 || !ch) return ch;
    return ch === 's' ? '5' : ch === 't' ? (t > 20 ? '6' : '5') : '7';
  },
  /** Broad as a butcher's knife, cut off square. */
  cleaver: (t, s) => {
    if (t < 2) return sabre(24, 3, 2)(t, s);
    if (t > 23) return '';
    const u = (t - 2) / 21;
    const [back, edge] = [-1.4 - u * 1.2, 1.6 + u * 4.4];
    if (s < back || s > edge - Math.max(0, t - 21) * 2) return '';
    return s > edge - 1.3 ? 's' : s < back + 1.2 ? 'u' : Math.abs(t - 17) < 1 && s < 1.4 ? 'H' : 't';
  },
  /** Straight from the hand, then a sickle. */
  khopesh: (t, s) => {
    if (t < 9) return t < 2 ? sabre(24, 3, 1)(t, s) : Math.abs(s) < 1.5 ? (s < 0 ? 'H' : 'I') : '';
    const d = Math.hypot(t - 16.5, s + 1);
    if (d > 8.6 || d < 5 || (s < -2 && t < 20) || (s < -5 && t < 24)) return '';
    return d > 7.4 ? 's' : d < 6.1 ? 'H' : 't';
  },
  stormglaive: (t, s) => {
    if (t > 11) {
      const u = (t - 11) / 20;
      if (u < 1) {
        const mid = 2 - u * u * 8;
        const half = (1.6 + 1.8 * Math.sin(Math.PI * u ** 0.8)) * (u > 0.8 ? (1 - u) * 4 + 0.2 : 1);
        const d = s - mid;
        if (Math.abs(d) < half) return d > half - 1.3 ? 'W' : d < -half + 1.4 ? 'H' : t > 20 ? '5' : 't';
      }
    }
    return Math.abs(t - 11) < 1.4 && Math.abs(s) < 3 ? 'G' : pole(t, s, 12);
  },
  sunstaff: (t, s) => sun(t - 25, s, 4.2, 1, 0) || pole(t, s, 21),
  raystaff: (t, s) => sun(t - 25, s, 3.8, 8, 3.6) || pole(t, s, 21),
  /** The noon sun, held between a crescent's horns. */
  noonstaff: (t, s) => crescent(t - 24, s, 7.6, 3.4) || sun(t - 27, s, 3.4, 1, 0) || pole(t, s, 18),
  /** A gold cobra, hood spread. */
  cobrastaff: (t, s) => {
    const [u, v] = [t - 25, s];
    if (Math.abs(u) < 6) {
      const half = 4.6 * Math.sqrt(1 - (u / 6.2) ** 2) * (u > 2 ? 0.75 : 1);
      if (Math.abs(v) < half) {
        if (Math.abs(u - 2) < 0.8 && Math.abs(Math.abs(v) - 1.6) < 0.7) return 'q';
        if (u < 1 && Math.abs(v) < 1.2) return Math.floor(t) % 2 ? 'J' : 'I';
        return v < -1 ? 'G' : v > half - 1.2 ? 'I' : 'H';
      }
    }
    // It winds round the staff on its way up.
    const coil = Math.sin(t * 0.75) * 2.2;
    if (t > 2 && t < 20 && Math.abs(s - coil) < 1.1) return s < coil ? 'G' : 'I';
    return pole(t, s, 20);
  },
  /** An eye that does not close. */
  eyestaff: (t, s) => {
    const [u, v] = [t - 25, s];
    const lid = 4.6 * (1 - (v / 6.6) ** 2);
    if (Math.abs(v) < 6.6 && Math.abs(u) < lid) {
      if (lid - Math.abs(u) < 1.2) return u > 0 ? 'G' : 'I';
      const d = Math.hypot(u, v);
      return d < 1 ? 'F' : d < 2.5 ? 'a' : 'W';
    }
    return pole(t, s, 21);
  },
  moonstaff: (t, s) => {
    const m = crescent(t - 25, s, 8, 4);
    if (m) return m === 'G' ? 'W' : 'a';
    if (Math.hypot(t - 27.5, s) < 1.8) return s < 0 ? 'W' : 'a';
    return pole(t, s, 18);
  },
};
