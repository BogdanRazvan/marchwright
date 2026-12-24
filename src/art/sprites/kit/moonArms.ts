/**
 * What the Moonbound carry while they still have hands (spec 0152), as shapes for `curvedPart`: `t` runs along
 * the weapon from the hand, `s` across it. s t 5 6 silver, I J K iron, w x y wood, L M N leather, W z d D
 * linen, r q u blood, a b c moonlight, A B C E moonstone.
 */
type Shape = (t: number, s: number) => string;

export type MoonWeapon =
  | 'hayfork'
  | 'bloodfork'
  | 'beastfork'
  | 'shiv'
  | 'fangknife'
  | 'moonfang'
  | 'crescentstaff'
  | 'fullstaff'
  | 'halostaff'
  | 'chain'
  | 'ballchain'
  | 'moonrock'
  | 'notchblade'
  | 'greybeard'
  | 'kingsblade';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
/** Tines off a crossbar, bowed at the root; `wet` is how far down from the points they have been in someone. */
const fork = (t: number, s: number, tines: readonly number[], len: number, wet: number): string => {
  const reach = Math.max(...tines.map(Math.abs));
  if (t > 12 && t < 14.4 && Math.abs(s) < reach + 0.8) return s < 0 ? 'I' : 'J';
  for (const at of tines) {
    const u = (t - 13) / len;
    if (u < 0 || u > 1) continue;
    const mid = at * (0.86 + 0.14 * Math.sin(Math.min(1, u * 2.4) * Math.PI * 0.5));
    if (Math.abs(s - mid) < 0.95 - u * 0.35) return u > 1 - wet ? (u > 0.9 ? 'r' : 'q') : at > 0 ? 'J' : 's';
  }
  if (Math.abs(t - 11) < 1.6 && Math.abs(s) < 1.7) return 'M';
  return rod(t, s, -21, 12, 1.1, 'wxy');
};
const blade = (t: number, s: number, len: number, half: number, curve: number, edge: string): string => {
  if (t < 2) return Math.abs(t - 1.4) < 0.7 && Math.abs(s) < 2.4 ? 'J' : rod(t, s, -5, 2, 1.1, 'LMN');
  const u = (t - 2) / (len - 2);
  if (u > 1) return '';
  const d = s - Math.sin(u * 1.6) * curve;
  const w = half * (1 - u ** 3);
  if (d < -w || d > w) return '';
  return d > w - 1 ? edge : d < 0 ? 't' : '5';
};
/** A moon with its horns turned up the staff. */
const crescent = (t: number, s: number, at: number, r: number): string => {
  if (Math.hypot(t - at, s) > r || Math.hypot(t - at - r * 0.46, s) < r * 0.8) return '';
  return s < -r * 0.3 ? 's' : s < r * 0.4 ? 't' : '5';
};
const disc = (t: number, s: number, at: number, r: number): string => {
  const d = Math.hypot(t - at, s);
  return d > r ? '' : d < r * 0.5 ? 'W' : s < 0 ? 'a' : 'b';
};
/** Links, turned edge on and flat by turns, hanging in a slack curve. */
const chain = (t: number, s: number, len: number): string => {
  if (t < -2 || t > len) return '';
  const d = s - Math.sin(t * 0.17) * 3;
  const flat = Math.floor((t + 2) / 3) % 2 === 0;
  if (Math.abs(d) > (flat ? 1.7 : 0.8)) return '';
  if (flat && Math.abs(d) < 0.6 && (t + 2) % 3 > 0.8 && (t + 2) % 3 < 2.2) return 'K';
  return d < 0 ? 'I' : 'J';
};

export const MOON_SHAPES: Readonly<Record<MoonWeapon, Shape>> = {
  hayfork: (t, s) => fork(t, s, [-4, 0, 4], 11, 0),
  bloodfork: (t, s) => fork(t, s, [-4.6, 0, 4.6], 13, 0.45),
  beastfork: (t, s) => fork(t, s, [-6.6, -2.2, 2.2, 6.6], 16, 0.6),
  shiv: (t, s) => blade(t, s, 13, 1.7, 0, 's'),
  fangknife: (t, s) => blade(t, s, 16, 2, 3, 's'),
  moonfang: (t, s) => blade(t, s, 21, 2.6, 6, 'a'),
  crescentstaff: (t, s) => crescent(t, s, 23, 6.6) || rod(t, s, -25, 17, 1.1, 'wxy'),
  fullstaff: (t, s) =>
    disc(t, s, 26, 3) ||
    crescent(t, s, 24, 7.6) ||
    (Math.abs(t - 15) < 1 && Math.abs(s) < 2 ? 's' : rod(t, s, -25, 17, 1.2, 'wxy')),
  halostaff: (t, s) => {
    const moon = disc(t, s, 26, 4.2) || crescent(t, s, 24, 9.4);
    if (moon) return moon;
    // Charms on threads.
    const a = Math.abs(s);
    if (a > 5 && a < 7 && t > 8 && t < 17) return t < 11 ? 'a' : a < 6 ? 't' : '';
    return Math.floor(t) % 7 === 0 && a < 1.8 && t < 14 ? 's' : rod(t, s, -26, 15, 1.2, 'ABC');
  },
  chain: (t, s) => chain(t, s, 21),
  ballchain: (t, s) => {
    const d = Math.hypot(t - 24, s + 2.4);
    if (d < 5.6) return s + 2.4 - (t - 24) * 0.4 < -1.8 ? 'I' : s + 2.4 < 2 ? 'J' : 'K';
    return chain(t, s, 20);
  },
  moonrock: (t, s) => {
    const a = Math.atan2(s, t - 21);
    const d = Math.hypot(t - 21, s);
    if (d < 10.4 + Math.sin(a * 5 + 1) * 1.1) {
      for (const [x, y, r] of [
        [24, -4, 2.4],
        [17, 3, 2],
        [26, 4, 1.6],
      ] as const)
        if (Math.hypot(t - x, s - y) < r) return Math.hypot(t - x, s - y) < r - 1 ? 'b' : 'C';
      return s - (t - 21) * 0.4 < -4 ? 'A' : s < 3.6 ? 'B' : 'C';
    }
    return rod(t, s, -9, 12, 1.7, 'LMN');
  },
  notchblade: (t, s) => {
    if (t < 4) return Math.abs(t - 3) < 1 && Math.abs(s) < 5 ? 'J' : rod(t, s, -9, 3, 1.3, 'LMN');
    const w = t > 31 ? 3.4 - (t - 31) * 0.9 : 3.4;
    if (w < 0 || Math.abs(s) > w) return '';
    if (s > w - 1.2) return Math.floor(t) % 6 < 2 && t < 30 ? '' : 's';
    return Math.abs(s) < 0.7 && t < 27 ? '6' : s < 0 ? 't' : '5';
  },
  greybeard: (t, s) => {
    const u = (t - 23) / 8;
    // One long bearded blade, and a hook of a moon behind it.
    if (s > 0.8 && Math.abs(u) < 0.35 + s * 0.075 && s < 12 - u * u * 4 + (u < 0 ? 1.4 : 0)) {
      const edge = 12 - u * u * 4 + (u < 0 ? 1.4 : 0);
      return s > edge - 1.4 ? 's' : u > 0.2 ? 't' : s < 4 ? '6' : '5';
    }
    if (s < -0.8 && s > -7 && Math.abs(t - 23 - (s + 1) * 0.5) < 1.9 + s * 0.22) return 't';
    if (t > 8 && t < 12 && Math.abs(s) < 1.8) return Math.round(t) % 2 ? 'L' : 'M';
    return rod(t, s, -14, 31, 1.3, 'wxy');
  },
  kingsblade: (t, s) => {
    if (t < 5) {
      const guard = crescent(t, s, 2, 8);
      if (guard && t > -2) return guard;
      return Math.hypot(t + 11, s) < 2.6 ? 'a' : rod(t, s, -9, 5, 1.4, 'nef');
    }
    const w = t > 28 ? 4.6 * Math.max(0, 1 - ((t - 28) / 8) ** 1.4) : 4 + Math.sin((t - 5) * 0.14) * 0.8;
    if (Math.abs(s) > w) return '';
    if (Math.abs(s) > w - 1.1) return 'W';
    return Math.abs(s) < 1 ? (Math.floor(t) % 5 < 3 ? 'a' : 'b') : s < 0 ? 's' : 't';
  },
};
