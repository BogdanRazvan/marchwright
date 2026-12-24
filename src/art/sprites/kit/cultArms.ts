/**
 * What the Dragon Cult carries (spec 0154), as shapes for `curvedPart`: `t` runs along the weapon from the hand,
 * `s` across it. s t 5 6 steel, I J K iron, w x y wood, L M N leather, W z d bone, Y G H gold, 1 2 3 fire,
 * P Q R the Cult's red.
 */
type Shape = (t: number, s: number) => string;

export type CultWeapon =
  | 'lampstaff'
  | 'brazierstaff'
  | 'wyrmstaff'
  | 'sawblade'
  | 'fangspear'
  | 'wyrmsword'
  | 'digspade'
  | 'bonespear'
  | 'stolensword'
  | 'pickaxe'
  | 'coinstaff'
  | 'balance'
  | 'greatkey'
  | 'skylance'
  | 'goldlance'
  | 'wyrmlance';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
const disc = (t: number, s: number, at: number, side: number, r: number, tones: string): string => {
  const d = Math.hypot(t - at, s - side);
  if (d > r) return '';
  return d > r - 0.9 ? tones.charAt(2) : t - at + (side - s) > r * 0.3 ? tones.charAt(0) : tones.charAt(1);
};
/** Fire standing off the end of something. */
const fire = (t: number, s: number, at: number, len: number, half: number): string => {
  const u = (t - at) / len;
  if (u < 0 || u > 1) return '';
  const lick = Math.sin(t * 0.9) * u * 1.4;
  const w = half * Math.sin(Math.min(1, u * 1.6 + 0.35) * Math.PI * 0.62) * (1 - u ** 2.4);
  const d = Math.abs(s - lick) / Math.max(0.3, w);
  return d > 1 ? '' : d > 0.68 ? '3' : d > 0.34 || u > 0.66 ? '2' : '1';
};
const point = (t: number, s: number, from: number, len: number, half: number, tones: string): string => {
  const u = (t - from) / len;
  if (u < 0 || u > 1) return '';
  const w = half * (u < 0.28 ? 0.5 + u * 1.8 : (1 - u) / 0.72);
  return Math.abs(s) > w
    ? ''
    : Math.abs(s) < 0.5
      ? tones.charAt(2)
      : s < 0
        ? tones.charAt(0)
        : tones.charAt(1);
};
/** A grip, a guard and a blade whose near edge is `saw` deep in teeth. */
const sword = (
  t: number,
  s: number,
  k: { len: number; half: number; curve: number; saw: number; grip: number; edge: string; body: string },
): string => {
  if (t < 2) {
    if (Math.abs(t - 1) < 1 && Math.abs(s) < k.half + 2.2) return s < 0 ? 'Y' : 'G';
    if (Math.abs(t + k.grip) < 1.3 && Math.abs(s) < 1.7) return 'G';
    return rod(t, s, -k.grip, 1, 1, 'LMN');
  }
  const u = (t - 2) / (k.len - 2);
  if (u > 1) return '';
  const d = s - Math.sin(u * 1.7) * k.curve;
  const w = k.half * (u < 0.7 ? 1 : 1 - ((u - 0.7) / 0.3) ** 1.6);
  if (d > w || d < -w - (k.saw * (4 - (t % 4))) / 4) return '';
  return d > w - 1
    ? k.edge
    : d < -w * 0.2
      ? k.body.charAt(0)
      : d < w * 0.3
        ? k.body.charAt(1)
        : k.body.charAt(2);
};

export const CULT_SHAPES: Readonly<Record<CultWeapon, Shape>> = {
  /** A crook with a lamp hung in it, one coal to a lamp. */
  lampstaff: (t, s) => {
    const lamp = disc(t, s, 15, 5.4, 3.2, 'I2K');
    if (lamp) return Math.hypot(t - 15, s - 5.4) < 1.5 ? '1' : lamp;
    if (Math.abs(s - 5.4) < 0.5 && t > 18 && t < 21) return 'J';
    const hook = Math.abs(Math.hypot(t - 20, s - 2.8) - 3.4);
    if (hook < 1.05 && t > 19) return s < 2 ? 'w' : 'x';
    return rod(t, s, -25, 20, 1.1, 'wxy');
  },
  brazierstaff: (t, s) =>
    fire(t, s, 18, 13, 5.4) ||
    (t > 15 && t < 20 && Math.abs(s) < 2 + (t - 15) * 0.9 ? (s < 0 ? 'I' : t > 18.6 ? 'I' : 'J') : '') ||
    rod(t, s, -25, 16, 1.2, 'IJK'),
  /** The skull of one that did not hatch well. */
  wyrmstaff: (t, s) => {
    const f = fire(t, s - 5, 21, 11, 4.2);
    const jaw = t > 17 && t < 26 && s > -3 && s < 9 - Math.abs(t - 21.6) * 0.9;
    if (jaw) {
      if (Math.hypot(t - 23, s - 1.4) < 1.3) return '1';
      if (Math.abs(t - 19.8) < 0.7 && s > 2) return Math.floor(s) % 2 ? 'F' : 'W';
      return t > 22.6 ? 'W' : t > 20 ? 'z' : 'd';
    }
    if (f) return f;
    const horn = s + 2 + (t - 23) * 0.55;
    if (t > 22 && t < 34 && Math.abs(horn) < 1.7 - (t - 22) * 0.1) return 'G';
    if (Math.abs(t - 15.6) < 1.1 && Math.abs(s) < 2.2) return 'G';
    return rod(t, s, -26, 17, 1.3, 'nef');
  },
  sawblade: (t, s) =>
    sword(t, s, { len: 24, half: 2.3, curve: 3, saw: 1.8, grip: 5, edge: 's', body: 'st5' }),
  /** Two barbs and a fang. */
  fangspear: (t, s) => {
    for (const at of [14, 18]) {
      const u = (at + 4 - t) / 5;
      if (u > 0 && u < 1 && Math.abs(Math.abs(s) - u * 4) < 0.9) return s < 0 ? 'z' : 'd';
    }
    return (
      point(t, s, 20, 15, 3.4, 'WzD') ||
      (Math.abs(t - 19) < 1.4 && Math.abs(s) < 1.8 ? 'Q' : rod(t, s, -24, 20, 1.1, 'nef'))
    );
  },
  /** Folded round a coal, and it has not gone out. */
  wyrmsword: (t, s) => {
    if (t > 4 && t < 30 && Math.abs(s - Math.sin(((t - 2) / 32) * 1.7) * 2 + Math.sin(t * 0.8) * 0.7) < 0.75)
      return Math.floor(t) % 5 < 3 ? '1' : '2';
    return sword(t, s, { len: 34, half: 3.7, curve: 2, saw: 2.2, grip: 9, edge: '2', body: 'IJK' });
  },
  digspade: (t, s) => {
    if (t > 13 && t < 25) {
      const w = t < 21 ? 4.2 : 4.2 * Math.sqrt(Math.max(0, 1 - ((t - 21) / 4) ** 2));
      if (Math.abs(s) < w) return Math.abs(s) < 0.6 && t < 20 ? '5' : s < -1 ? 's' : s < 2 ? 't' : '5';
    }
    if (Math.abs(t + 15) < 1.1 && Math.abs(s) < 3) return 'x';
    return rod(t, s, -15, 14, 1.1, 'wxy');
  },
  /** With somebody's jaw for a crosspiece. */
  bonespear: (t, s) => {
    if (Math.abs(t - 15) < 1.4 && Math.abs(s) < 5.4) return Math.abs(s) > 4 ? 'd' : s < 0 ? 'W' : 'z';
    if (t > 16 && t < 19 && [-4.4, 4.4].some((o) => Math.abs(s - o) < 0.8)) return 'W';
    return point(t, s, 17, 13, 2.9, 'WzD') || rod(t, s, -20, 17, 1.1, 'wxy');
  },
  /** Forged for a person. */
  stolensword: (t, s) =>
    sword(t, s, { len: 32, half: 2.9, curve: 0, saw: 0, grip: 7, edge: 's', body: 'st5' }),
  pickaxe: (t, s) => {
    const arc = t - 14 + s * s * 0.07;
    if (Math.abs(s) < 8 && Math.abs(arc) < 1.6 - Math.abs(s) * 0.12)
      return arc > 0.3 ? 's' : s < 0 ? 't' : '5';
    return rod(t, s, -9, 15, 1.1, 'wxy');
  },
  coinstaff: (t, s) => {
    const coin = disc(t, s, 22, 0, 5.6, 'YGH');
    if (coin) return Math.abs(t - 22) < 1.6 && Math.abs(s) < 1.6 ? 'P' : coin;
    return Math.abs(t - 15.6) < 1 && Math.abs(s) < 2.1 ? 'Y' : rod(t, s, -25, 17, 1.1, 'LMN');
  },
  /** Honest scales. He has been very clear about that. */
  balance: (t, s) => {
    const beam = t - 22 - s * 0.12;
    if (Math.abs(beam) < 0.9 && Math.abs(s) < 10) return s < 0 ? 'Y' : 'G';
    for (const o of [-9, 9]) {
      const top = 22 + o * 0.12;
      const pan = top - 9;
      if (t > pan && t < top && Math.abs(Math.abs(s - o) - (top - t) * 0.36) < 0.5) return 'H';
      if (t <= pan && t > pan - 2.4 && Math.abs(s - o) < 3.8 - (pan - t) * 0.8) return 'G';
      if (t > pan && t < pan + (o < 0 ? 2.6 : 1.6) && Math.abs(s - o) < 2.4) return o < 0 ? 'P' : 'Y';
    }
    return disc(t, s, 25, 0, 2.2, 'YGH') || rod(t, s, -25, 23, 1.2, 'YGH');
  },
  /** To everything. */
  greatkey: (t, s) => {
    const d = Math.hypot(t - 24, s);
    if (d < 7 && d > 4) return d < 4.9 ? 'H' : s < 0 ? 'Y' : 'G';
    if (d < 2.4) return d < 1.3 ? '1' : '2';
    if (Math.abs(d - 3.2) < 0.9 && Math.abs(s) < 0.7) return 'G';
    if (t > -26 && t < -14 && s > 0 && s < 7 && (t < -21 || (t > -19 && t < -15))) return s > 5.6 ? 'H' : 'G';
    return Math.abs(t - 15.6) < 1.2 && Math.abs(s) < 2.6 ? 'Y' : rod(t, s, -26, 18, 1.7, 'YGH');
  },
  skylance: (t, s) =>
    point(t, s, 24, 11, 2.4, 'st6') ||
    (Math.abs(t - 3) < 1.2 && Math.abs(s) < 3 ? 'J' : rod(t, s, -14, 24, 1.3, 'wxy')),
  goldlance: (t, s) => {
    const cup = t > 2 && t < 7 && Math.abs(s) < 4.6 - (t - 2) * 0.7;
    if (cup) return s < -1 ? 'Y' : s < 2 ? 'G' : 'H';
    const spiral = Math.floor((t + s * 1.4) / 3) % 2 ? 'PQR' : 'YGH';
    return point(t, s, 25, 10, 2.8, 'YG8') || rod(t, s, -13, 26, 1.7 - Math.max(0, t) * 0.02, spiral);
  },
  /** Shod with a claw as long as an arm. */
  wyrmlance: (t, s) => {
    const u = (t - 17) / 18;
    if (u > 0 && u < 1) {
      const d = s - Math.sin(u * 2.4) * 4.4 + 1.4;
      if (Math.abs(d) < 3 * (1 - u) ** 0.8) return d > 0.8 ? '2' : d > -0.4 ? 'I' : 'J';
    }
    if (Math.abs(t - 16) < 1.6 && Math.abs(s) < 2.4) return 'G';
    return rod(t, s, -15, 17, 1.4, 'nef');
  },
};
