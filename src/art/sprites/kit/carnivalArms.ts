/**
 * What the Grand Carnival performs with (spec 0151), as shapes for `curvedPart`: `t` runs along the prop from
 * the hand, `s` across it. s t polished steel, 5 6 7 8 iron, Y G H I gold, w x y wood, L M N leather, P Q R S
 * rose, W z d D white, n e f black, a b c fire.
 */
type Shape = (t: number, s: number) => string;

export type CarnivalWeapon =
  | 'throwknife'
  | 'stageknife'
  | 'blazeknife'
  | 'dumbbell'
  | 'barbell'
  | 'goldbell'
  | 'foil'
  | 'starfoil'
  | 'hoop'
  | 'torch'
  | 'cagetorch'
  | 'firestaff'
  | 'whip'
  | 'goldwhip'
  | 'lightwhip'
  | 'stool'
  | 'firehoop'
  | 'cane'
  | 'starcane'
  | 'showcane'
  | 'cards';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
/** A ball, or a plate seen from its edge when `rx` is small. */
const ball = (t: number, s: number, at: number, rx: number, ry: number, tones: string): string => {
  const [u, v] = [(t - at) / rx, s / ry];
  if (u * u + v * v > 1) return '';
  const l = v - u * 0.4;
  return l < -0.35 ? tones.charAt(0) : l < 0.4 ? tones.charAt(1) : tones.charAt(2);
};
/** Five points, one of them along the prop. */
const star = (t: number, s: number, at: number, r: number, tones: string): string => {
  const [u, v] = [t - at, s];
  const d = Math.hypot(u, v);
  const turn = (((Math.atan2(v, u) / (Math.PI * 2)) * 5 + 10) % 1) - 0.5;
  if (d > r * (0.42 + 0.58 * (Math.abs(turn) * 2) ** 1.5)) return '';
  return d < r * 0.3 ? tones.charAt(0) : v < 0 ? tones.charAt(1) : tones.charAt(2);
};
const flame = (t: number, s: number, at: number, len: number, half: number): string => {
  const u = (t - at) / len;
  if (u < 0 || u > 1) return '';
  const mid = Math.sin(u * 5) * half * 0.3 * u;
  const w = half * (u < 0.3 ? 0.6 + u * 1.33 : 1 - ((u - 0.3) / 0.7) ** 1.3);
  const d = Math.abs(s - mid);
  if (d > w) return '';
  return d < w * 0.4 && u < 0.62 ? 'a' : d < w * 0.78 ? 'b' : 'c';
};
const knife = (t: number, s: number, grip: string, hot: boolean): string => {
  if (Math.hypot(t + 5, s) < 1.7) return s < 0 ? 'Y' : 'G';
  if (t < 2) return rod(t, s, -4, 2, 1.1, grip);
  if (t < 3.6) return Math.abs(s) < 2.6 ? (s < 0 ? 'Y' : 'G') : '';
  const w = 1.9 * (t < 12 ? 1 : 1 - (t - 12) / 5);
  if (t <= 17 && Math.abs(s) <= w) return hot ? (s < 0 ? 'a' : 'b') : s < 0 ? 's' : 't';
  if (hot && t > 5) return flame(t, s, 5, 18, 3.6);
  return '';
};
const foil = (t: number, s: number, gold: boolean): string => {
  if (t < 2) return rod(t, s, -5, 2, 1.1, 'PQR');
  if (gold) {
    const hilt = star(t, s, 3.4, 4.6, 'YGH');
    if (hilt) return hilt;
  } else if (Math.abs(t - 2.6) < 1 && Math.abs(s) < 3.4) return 'G';
  const w = gold ? 1.7 * (1 - Math.max(0, t - 16) / 9) : 1.1;
  if (t > 25 || Math.abs(s) > w) return '';
  return s < 0 ? 's' : t > 22 && gold ? 'Y' : 't';
};
const hoop = (t: number, s: number, r: number, hot: boolean): string => {
  const d = Math.hypot(t - r, s);
  if (Math.abs(d - r) < 1.3) {
    const part = Math.floor(((Math.atan2(s, t - r) / Math.PI + 1) * 5) % 2);
    return hot ? (part ? 'Q' : 'G') : part ? 'Q' : 'W';
  }
  if (!hot || d < r) return '';
  const a = Math.atan2(s, t - r);
  const lick = 2.6 + 2.6 * Math.abs(Math.sin(a * 4.5));
  return d < r + lick ? (d < r + lick * 0.45 ? 'a' : d < r + lick * 0.8 ? 'b' : 'c') : '';
};
/** A lash that uncurls away from the hand. */
const lash = (t: number, s: number, tones: string, knots: string, half: number): string => {
  if (t < 6) return t > 4.4 ? rod(t, s, 4.4, 6, 1.8, 'YGH') : rod(t, s, -5, 4.4, 1.3, 'LMN');
  const u = (t - 6) / 23;
  if (u > 1) return '';
  const mid = Math.sin(u * 7.4) * (1.5 + u * 5);
  const w = half * (1.25 - u * 0.5) + Math.abs(Math.cos(u * 7.4)) * u * 0.9;
  const d = s - mid;
  if (Math.abs(d) > w) return '';
  if (knots && Math.floor(t) % 6 === 0) return knots;
  return d < 0 ? tones.charAt(0) : tones.charAt(1);
};

export const CARNIVAL_SHAPES: Readonly<Record<CarnivalWeapon, Shape>> = {
  throwknife: (t, s) => knife(t, s, 'PQR', false),
  stageknife: (t, s) => knife(t, s, 'YGH', false),
  blazeknife: (t, s) => knife(t, s, 'YGH', true),
  dumbbell: (t, s) => {
    for (const side of [-1, 1]) {
      const end = ball(t, s, side * 9, 4.4, 5.4, '567');
      if (end) return end;
    }
    return rod(t, s, -8, 8, 1.2, 'st6');
  },
  barbell: (t, s) => {
    for (const side of [-1, 1])
      for (const [at, r, tones] of [
        [15, 9, '567'],
        [18.4, 7, 'PQR'],
        [21.4, 4.6, '567'],
      ] as const)
        if (Math.abs(t - side * at) < 1.7 && Math.abs(s) < r)
          return s < -r * 0.45 ? tones.charAt(0) : s < r * 0.4 ? tones.charAt(1) : tones.charAt(2);
    return rod(t, s, -24, 24, 1.2, 'st6');
  },
  goldbell: (t, s) => {
    for (const side of [-1, 1]) {
      const mark = star(s * -1, t - side * 24, 0, 5, 'WPQ');
      if (mark) return mark;
      const globe = ball(t, s, side * 24, 9.6, 9.6, 'YGH');
      if (globe) return globe;
    }
    return rod(t, s, -16, 16, 1.6, 'st6');
  },
  foil: (t, s) => foil(t, s, false),
  starfoil: (t, s) => foil(t, s, true),
  hoop: (t, s) => hoop(t, s, 9, false),
  torch: (t, s) =>
    flame(t, s, 10, 15, 4.6) ||
    (t > 7 && t < 12 ? rod(t, s, 7, 12, 2.2, 'dD7') : rod(t, s, -7, 8, 1.2, 'wxy')),
  cagetorch: (t, s) => {
    if (t > 9 && t < 15 && Math.abs(Math.abs(s) - 3) < 0.8) return s < 0 ? 'Y' : 'H';
    return (
      flame(t, s, 9, 19, 5.8) ||
      (t > 7 && t < 10 ? rod(t, s, 7, 10, 3.4, 'YGH') : rod(t, s, -8, 8, 1.2, 'nef'))
    );
  },
  firestaff: (t, s) => {
    const a = Math.abs(t);
    return (
      flame(a, s, 14, 16, 5) || (a > 12 ? rod(a, s, 12, 16, 2.4, 'YGH') : rod(t, s, -13, 13, 1.3, 'PQR'))
    );
  },
  whip: (t, s) => lash(t, s, 'MN', '', 0.7),
  goldwhip: (t, s) => lash(t, s, 'LM', 'Y', 0.9),
  lightwhip: (t, s) => star(t, s - 5, 29, 4.6, 'WYG') || lash(t, s, 'ab', 'Y', 1),
  stool: (t, s) => {
    if (t > 2 && t < 6) return Math.abs(s) < 7 ? (t < 4 ? (s < 0 ? 'P' : 'Q') : 'G') : '';
    if (t < 6 || t > 17) return '';
    for (const leg of [-5.6, 0, 5.6])
      if (Math.abs(s - leg * (1 + (t - 6) * 0.03)) < 0.95) return leg < 0 ? 'w' : leg ? 'y' : 'x';
    return '';
  },
  firehoop: (t, s) => hoop(t, s, 9, true),
  cane: (t, s) => ball(t, s, 14, 2.6, 2.6, 'YGH') || rod(t, s, -22, 12, 1.1, 'nef'),
  starcane: (t, s) =>
    star(t, s, 19, 6, 'WYG') ||
    (Math.abs(t - 12) < 1 && Math.abs(s) < 2 ? 'G' : rod(t, s, -24, 15, 1.2, 'PQR')),
  showcane: (t, s) => {
    const big = star(t, s, 24, 9, 'WYG');
    if (big) return big;
    if (Math.floor(t) % 6 === 0 && Math.abs(s) < 2 && t < 16) return 'G';
    return rod(t, s, -26, 18, 1.4, 'Wzd');
  },
  cards: (t, s) => {
    const r = Math.hypot(t + 3, s);
    const a = Math.atan2(s, t + 3);
    if (r < 7 || r > 18 || Math.abs(a) > 1) return '';
    const n = ((a + 1) / 2) * 5;
    const u = n - Math.floor(n);
    if (u < 0.14) return 'D';
    if (Math.abs(r - 13) < 1.6 && Math.abs(u - 0.55) < 0.26) return Math.floor(n) % 2 ? 'F' : 'Q';
    return u > 0.8 ? 'z' : 'W';
  },
};
