/**
 * What the Hourglass Monks carry (spec 0157), as shapes for `curvedPart`: `t` runs along the weapon from the hand,
 * `s` across it. Y G H 8 gold, I J K dark steel, s t 5 steel, w x y wood, P Q R ochre, W z d linen, 0 % & glass,
 * 1 2 3 fire. The Chronicler's line has bows, drawn by the body, which knows where the string is.
 */
type Shape = (t: number, s: number) => string;

export type HourWeapon =
  | 'minutehand'
  | 'greatpendulum'
  | 'secondsword'
  | 'glassstaff'
  | 'hourcrozier'
  | 'dustblade'
  | 'duskblade'
  | 'momentblade'
  | 'gnomon'
  | 'middaystaff'
  | 'zenith'
  | 'watchchain'
  | 'oldcane'
  | 'eternalstaff'
  | 'shadehand';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
/** A clock's hand: a stem, a pierced heart, a point. */
const clockHand = (t: number, s: number, len: number, half: number, tones: string): string => {
  const heart = len * 0.6;
  const d = Math.hypot((t - heart) * 0.72, s);
  if (d < half * 1.9) return d < half * 0.8 ? '' : s < -half * 0.4 ? tones.charAt(0) : tones.charAt(1);
  if (t > heart) {
    const w = half * 1.3 * (1 - (t - heart) / (len - heart)) + 0.5;
    if (t < len && Math.abs(s) < w)
      return s < -w * 0.2 ? tones.charAt(0) : s < w * 0.5 ? tones.charAt(1) : tones.charAt(2);
    return '';
  }
  return rod(t, s, 2, heart, half * 0.72, tones);
};
/** A blade bent like a moth's feeler. */
const crescent = (t: number, s: number, len: number, half: number, bend: number, tones: string): string => {
  const u = (t - 3) / (len - 3);
  if (u < 0 || u > 1) return '';
  const off = s - Math.sin(u * Math.PI * 0.62) * bend;
  const w = half * Math.sin(Math.min(1, u * 0.82 + 0.2) * Math.PI) ** 0.6;
  return Math.abs(off) > w
    ? ''
    : off < -w * 0.15
      ? tones.charAt(0)
      : off < w * 0.5
        ? tones.charAt(1)
        : tones.charAt(2);
};
const hilt = (t: number, s: number, grip: string, guard: string): string =>
  Math.abs(t - 2) < 1 && Math.abs(s) < 3.2 ? guard : t > -5 && t < 2 && Math.abs(s) < 1.1 ? grip : '';
const disc = (d: number, r: number, s: number, tones: string): string =>
  d > r ? '' : d > r - 1.3 ? tones.charAt(2) : s < -r * 0.15 ? tones.charAt(0) : tones.charAt(1);
/** Two bulbs between two caps, with the sand somewhere on its way. */
const glass = (t: number, s: number, at: number, high: number, half: number): string => {
  const u = (t - at) / high;
  if (Math.abs(u) > 1.18) return '';
  if (Math.abs(u) > 0.98) return Math.abs(s) < half + 1.2 ? (s < 0 ? 'Y' : 'G') : '';
  if (Math.abs(Math.abs(s) - half - 0.4) < 0.7) return 'H';
  const w = half * Math.min(1, Math.abs(u) ** 0.8 * 1.3 + 0.12);
  if (Math.abs(s) > w) return '';
  return (u < 0 ? u < -0.45 : u < 0.5) ? (s < 0 ? 'a' : 'b') : s < -w * 0.3 ? 'W' : '0';
};

export const HOUR_SHAPES: Readonly<Record<HourWeapon, Shape>> = {
  minutehand: (t, s) => hilt(t, s, 'M', 'G') || clockHand(t, s, 24, 1.9, 'st5'),
  /** It has not stopped since it was hung. He has to walk with it. */
  greatpendulum: (t, s) => {
    const d = Math.hypot(t - 26, s);
    if (d < 2) return 'W';
    return (
      disc(d, 7.4, s, 'YGH') ||
      (d < 8.6 ? '8' : '') ||
      rod(t, s, -18, 20, 1.1, 'IJK') ||
      (t < -17 && t > -21 && Math.abs(s) < 2 ? 'G' : '')
    );
  },
  secondsword: (t, s) =>
    (Math.abs(t - 3) < 1.3 && Math.abs(s) < 5 ? 'G' : '') ||
    (t > -10 && t < 3 ? rod(t, s, -9, 3, 1.3, 'LMN') : '') ||
    disc(Math.hypot(t + 10, s), 2.6, s, 'YGH') ||
    clockHand(t, s, 40, 2.8, 'st5'),
  glassstaff: (t, s) => glass(t, s, 24, 7, 4) || rod(t, s, -22, 16, 1.2, 'wxy'),
  /** Wound like the spring of a watch, and as patient. */
  hourcrozier: (t, s) => {
    const [u, v] = [t - 28, s - 3];
    const d = Math.hypot(u, v);
    if (d < 8.4) {
      const turn = (d / 3.6 - Math.atan2(v, u) / (Math.PI * 2) + 9) % 1;
      if (turn < 0.5 && d > 0.8) return turn < 0.2 ? 'Y' : turn < 0.38 ? 'G' : 'H';
      return d < 1.4 ? '2' : '';
    }
    return Math.abs(t - 18) < 1.3 && Math.abs(s) < 2.6 ? 'Y' : rod(t, s, -26, 21, 1.3, 'YGH');
  },
  dustblade: (t, s) => hilt(t, s, 'M', 'C') || crescent(t, s, 17, 2, 3, 'st5'),
  duskblade: (t, s) => hilt(t, s, 'M', 'G') || crescent(t, s, 22, 2.4, 5, 'st5'),
  momentblade: (t, s) => hilt(t, s, 'e', 'Y') || crescent(t, s, 28, 2.8, 7, 'WY1'),
  /** The part of a sundial that does the work. */
  gnomon: (t, s) => {
    if (t > 12 && t < 27 && s > -1 && s < (27 - t) * 0.7)
      return s < 1 ? '4' : s > (27 - t) * 0.7 - 1.4 ? 'g' : '9';
    return Math.abs(t - 11) < 1.2 && Math.abs(s) < 3 ? 'G' : rod(t, s, -20, 27, 1.2, 'wxy');
  },
  middaystaff: (t, s) => {
    const [u, v] = [t - 25, s];
    const d = Math.hypot(u, v);
    const ray = Math.abs(((((Math.atan2(v, u) / (Math.PI / 4)) % 1) + 1.5) % 1) - 0.5);
    if (d > 5.6 && d < 10 && ray * d < (10 - d) * 0.42) return 'G';
    if (d < 4.8) return d < 1.6 ? 'W' : v < 0 ? 'Y' : '1';
    return disc(d, 5.6, v, 'YGH') || rod(t, s, -24, 19, 1.2, 'wxy');
  },
  zenith: (t, s) => {
    if (t > 14 && t < 38) {
      const w = 3.4 * Math.sin(Math.min(1, ((t - 14) / 24) * 0.8 + 0.2) * Math.PI) ** 0.7;
      if (Math.abs(s) < w) return Math.abs(s) < w * 0.35 ? 'W' : s < 0 ? 'Y' : '1';
    }
    if (Math.abs(t - 13) < 1.5 && Math.abs(s) < 6 - Math.abs(t - 13)) return s < 0 ? 'Y' : 'G';
    return rod(t, s, -26, 14, 1.3, 'YGH');
  },
  /** Grandfather's. He is getting it back. */
  watchchain: (t, s) => {
    const d = Math.hypot(t - 17, s);
    if (d < 5.6 && d > 0) {
      if ((Math.abs(s) < 0.6 && t > 16.5 && t < 21) || (Math.abs(t - 17) < 0.6 && s > 0 && s < 3)) return 'F';
      return d < 4.4 ? (s < 0 ? 'W' : 'z') : 'x';
    }
    return (
      disc(d, 7, s, 'YGH') || (t > 0 && t < 10 && Math.abs(s) < (Math.floor(t) % 3 ? 1.3 : 0.6) ? 'G' : '')
    );
  },
  oldcane: (t, s) => {
    const bend = s + Math.sin(t * 0.3) * 0.9;
    const d = Math.hypot(t - 10, bend - 2.6);
    if (t > 9 && d < 4.2 && d > 1.8) return bend < 2.6 ? 'w' : 'x';
    return rod(t, bend, -20, 10, 1.3, 'wxy');
  },
  /** A small sun and what goes round it. */
  eternalstaff: (t, s) => {
    const [u, v] = [t - 28, s];
    const d = Math.hypot(u, v);
    if (d < 2.6) return d < 1.2 ? 'W' : 'Y';
    if (Math.hypot(u - 3.4, v - 5.4) < 1.9) return '%';
    if (Math.hypot(u + 5.8, v + 3) < 1.6) return '2';
    if (Math.abs(d - 6.6) < 0.8) return v < 0 ? 'Y' : 'G';
    if (Math.abs(Math.hypot(u * 2.2, v * 0.75) - 7) < 1) return 'H';
    return rod(t, s, -28, 22, 1.2, 'YGH');
  },
  shadehand: (t, s) => clockHand(t, s, 24, 1.9, '0%&') || rod(t, s, -4, 3, 1, '0%&'),
};
