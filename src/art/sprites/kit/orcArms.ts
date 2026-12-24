/**
 * What the Orc Warbands carry (spec 0150), as shapes for `curvedPart`: `t` runs along the weapon from the hand,
 * `s` across it. 5 6 7 8 crude iron and s its ground edge, w x y wood, L M N leather, W z d bone, P Q R dried
 * blood, a b c burning blood, A B C D stone, F black.
 */
type Shape = (t: number, s: number) => string;

export type OrcWeapon =
  | 'choppa'
  | 'sawchoppa'
  | 'ragechoppa'
  | 'jagspear'
  | 'skullspear'
  | 'spinespear'
  | 'fangblade'
  | 'wolfglaive'
  | 'spikeclub'
  | 'gutcleaver'
  | 'boulder'
  | 'headspear'
  | 'twinaxe'
  | 'kingaxe'
  | 'bloodrod'
  | 'birdrod'
  | 'spiritrod';

/** A rough pole, never quite straight, bound where it is held. */
const haft = (t: number, s: number, from: number, to: number, half = 1.2): string => {
  if (t < from || t > to) return '';
  const d = s - Math.sin(t * 0.35) * 0.5;
  if (Math.abs(d) > half) return '';
  if (Math.abs(t) < 3) return Math.round(t) % 2 ? 'P' : 'Q';
  return d < -half * 0.3 ? 'w' : d < half * 0.45 ? 'x' : 'y';
};
/** A slab of iron with an edge: broader toward the end, notched, cut off at a slant. */
const slab =
  (len: number, back: number, wide: number, hot: boolean, teeth: boolean): Shape =>
  (t, s) => {
    if (t < 4) return haft(t, s, -5, 4, 1.4);
    const u = (t - 4) / (len - 4);
    const end = len - Math.max(0, s + back) * 0.5;
    if (t > end) return '';
    const notch = teeth
      ? Math.round(t) % 4 < 2
        ? 0
        : 1.8
      : Math.round(t) === 11 || Math.round(t) === 12
        ? 1.8
        : 0;
    const edge = 1.6 + u * wide - notch;
    if (s < -back || s > edge) return '';
    if (s > edge - 1.2) return hot ? 'a' : 's';
    if (hot && s > edge - 2.4) return 'b';
    if (Math.hypot(t - len + 5, s - 0.4) < 1.2) return 'F';
    return s < -back + 1.1 ? '5' : s < edge - 2.6 ? '6' : '7';
  };
/** A bearded axe head on one side of the pole, its middle at `at`. */
const bit = (t: number, s: number, at: number, r: number, hot: boolean): string => {
  if (s < 0.8) return '';
  const u = (t - at) / r;
  const edge = r * (1.15 - u * u * 0.55);
  if (Math.abs(u) > 0.42 + (s / r) * 0.62 || s > edge) return '';
  if (s > edge - 1.4) return hot ? 'a' : 's';
  if (hot && s > edge - 3) return 'b';
  return u > 0.15 ? '5' : u > -0.35 ? '6' : '7';
};
const skull = (u: number, v: number, r: number, eye = 'F'): string => {
  if (u < -r * 0.45) return Math.abs(v) < r * 0.62 && u > -r * 1.15 ? (Math.round(v) % 2 ? 'W' : 'd') : '';
  if (Math.hypot(u, v) > r) return '';
  if (Math.hypot(u + r * 0.05, Math.abs(v) - r * 0.45) < r * 0.3) return eye;
  return v < -r * 0.2 ? 'W' : v < r * 0.55 ? 'z' : 'd';
};
/** A chipped head with barbs. */
const jag = (t: number, s: number, at: number, len: number, half: number, tones: string): string => {
  const u = (t - at) / len;
  if (u < 0 || u > 1) return '';
  const w = half * (1 - u) + (Math.round(t) % 3 === 0 ? 1.1 : 0);
  return Math.abs(s) > w ? '' : tones.charAt(s < -w * 0.2 ? 0 : s < w * 0.4 ? 1 : 2);
};

export const ORC_SHAPES: Readonly<Record<OrcWeapon, Shape>> = {
  choppa: slab(20, 2, 3.4, false, false),
  sawchoppa: slab(24, 2.2, 4.4, false, true),
  ragechoppa: slab(25, 2.4, 6, true, false),
  jagspear: (t, s) =>
    jag(t, s, 22, 11, 2.8, 'ABC') ||
    (Math.abs(t - 20.5) < 1.6 ? (Math.abs(s) < 2 ? 'P' : '') : haft(t, s, -15, 22, 1)),
  /** A skull tied under the point. */
  skullspear: (t, s) => jag(t, s, 23, 11, 3, '567') || skull(t - 18, s - 1.4, 4) || haft(t, s, -15, 23, 1),
  /** Somebody's spine, sharpened. */
  spinespear: (t, s) => {
    const point = jag(t, s, 20, 14, 3.4, 'abc');
    if (point) return point;
    if (t < -15 || t > 21) return '';
    const k = ((t % 3) + 3) % 3;
    const wide = k < 1.6 ? 2.6 : 1;
    if (Math.abs(t) < 2.4) return Math.abs(s) < 1.4 ? 'Q' : '';
    return Math.abs(s) > wide ? '' : s < -0.6 ? 'W' : s < 0.9 ? 'z' : 'd';
  },
  /** A curved blade set with fangs. */
  fangblade: (t, s) => {
    if (t < 4) return haft(t, s, -5, 4, 1.4);
    const u = (t - 4) / 22;
    if (u > 1) return '';
    const mid = -u * u * 6 + 1;
    const w = 2.8 * (1 - u * 0.75);
    const d = s - mid;
    if (d > w && d < w + 2.2 && Math.round(t) % 4 === 0) return 'W';
    return Math.abs(d) > w ? '' : d > w - 1.1 ? 's' : d < -w + 1 ? '5' : '6';
  },
  wolfglaive: (t, s) => {
    if (t > 12) {
      const u = (t - 12) / 20;
      if (u < 1) {
        const d = s - 1 + u * u * 7;
        const w = 3.8 * Math.sin(Math.min(1, u + 0.25) * Math.PI) + 0.6;
        if (Math.abs(d) < w) return d > w - 1.3 ? 'a' : d > w - 2.6 ? 'b' : d < -w + 1.2 ? '5' : '7';
      }
    }
    return Math.abs(t - 11.5) < 1.6 && Math.abs(s) < 2.6 ? 'W' : haft(t, s, -14, 13);
  },
  /** A tree root full of nails. */
  spikeclub: (t, s) => {
    if (t > 8 && t < 25) {
      const w = 2 + (t - 8) * 0.2 - (t > 22 ? (t - 22) * 1.2 : 0);
      if (Math.abs(s) < w) return Math.abs(t - 13) < 1 ? '6' : s < -w * 0.3 ? 'w' : s < w * 0.4 ? 'x' : 'y';
      if (Math.abs(s) < w + 2.6 && (Math.round(t) + (s > 0 ? 2 : 0)) % 5 === 0) return s < 0 ? 's' : '5';
    }
    return haft(t, s, -7, 9, 1.5);
  },
  /** A butcher's blade as big as the butcher's apron. */
  gutcleaver: (t, s) => {
    if (t < 7) return haft(t, s, -7, 7, 1.5);
    if (t > 26 || s < -3.4 || s > 7) return '';
    if (Math.hypot(t - 23, s + 0.6) < 1.5) return 'F';
    if (s > 5.6 - (Math.round(t) === 16 ? 1.8 : 0)) return s > 6.4 && Math.round(t) === 16 ? '' : 's';
    return s > 2.6 && Math.sin(t * 1.3) + (s - 3) * 0.4 > 0.4 ? 'Q' : s < -2.2 ? '5' : s < 2 ? '6' : '7';
  },
  /** A rock, roped to a trunk, fire in its cracks. */
  boulder: (t, s) => {
    const d = Math.hypot((t - 20) * 0.92, s) + Math.sin(Math.atan2(s, t - 20) * 5) * 0.8;
    if (d < 8.6) {
      const crack = Math.abs(s - Math.sin(t * 0.8) * 2.2) < 0.7 || Math.abs(t - 20 + s * 0.6) < 0.7;
      if (crack && d < 7.4) return d < 4.4 ? 'a' : 'b';
      return s < -2.6 ? 'A' : s < 2.4 ? 'B' : 'C';
    }
    return haft(t, s, -9, 13, 1.8);
  },
  /** Two heads on it already. */
  headspear: (t, s) =>
    jag(t, s, 24, 10, 3, '567') ||
    skull(t - 18.6, s, 3.6) ||
    skull(t - 11.4, s + 0.6, 3.2) ||
    haft(t, s, -19, 24, 1.1),
  twinaxe: (t, s) => bit(t, s, 19, 8.6, false) || bit(t, -s, 19, 6.4, false) || haft(t, s, -14, 25, 1.4),
  kingaxe: (t, s) =>
    bit(t, s, 21, 11.4, true) ||
    bit(t, -s, 21, 9.4, true) ||
    skull(t - 21, s, 3.6, 'a') ||
    haft(t, s, -17, 30, 1.6),
  bloodrod: (t, s) =>
    skull(t - 24, s, 4.6, 'a') || (Math.abs(t - 17) < 1.6 && Math.abs(s) < 2.2 ? 'P' : haft(t, s, -18, 21)),
  /** A bird's skull, feathers under it. */
  birdrod: (t, s) => {
    if (Math.hypot(t - 25, s + 1) < 3.6) return Math.hypot(t - 25.4, s) < 1.2 ? 'a' : s < 0 ? 'W' : 'z';
    if (s > 1 && s < 9.5 && Math.abs(t - 25 + (s - 1) * 0.34) < 2.2 - s * 0.2) return s > 6 ? 'd' : 'z';
    if (t > 11 && t < 21 && Math.abs(Math.abs(s) - (21 - t) * 0.42) < 1) return t < 14 ? 'P' : 'F';
    return haft(t, s, -18, 23);
  },
  /** Antlers, and between them the blood of everyone who fell. */
  spiritrod: (t, s) => {
    const orb = Math.hypot(t - 28, s);
    if (orb < 3.6) return orb < 1.6 ? 'a' : s < 0.6 ? 'b' : 'c';
    const a = Math.abs(s);
    if (t > 19 && t < 33) {
      const beam = 2 + (t - 19) * 0.62 - Math.max(0, t - 28) * 0.5;
      if (Math.abs(a - beam) < 1) return s < 0 ? 'W' : 'z';
      if (a > beam && a < beam + 3 && Math.abs(t - 24 - (a - beam)) < 0.9) return 'z';
    }
    return haft(t, s, -18, 21);
  },
};
