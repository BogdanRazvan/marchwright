/**
 * What the Coven carries (spec 0148), as shapes for `curvedPart`: `t` runs along the weapon from the hand, `s`
 * across it. W z d bone, w x y wood, 5 6 7 8 iron, a b c hex light, 0 % & brew, F black, * ^ night.
 */
type Shape = (t: number, s: number) => string;

export type WitchWeapon =
  'femur' | 'billhook' | 'skullflail' | 'perch' | 'ravenstaff' | 'ladle' | 'bonespoon' | 'soulspoon';

/** A crooked branch: `bend` how far it wanders. */
const branch = (t: number, s: number, from: number, to: number, bend = 0.8): string => {
  if (t < from || t > to) return '';
  const d = s - Math.sin(t * 0.42) * bend;
  return d < -1.3 || d > 1 ? '' : d < -0.5 ? 'w' : d < 0.4 ? 'x' : 'y';
};
/** A skull seen from the front, its crown away from the hand. */
const skull = (u: number, v: number, r: number): string => {
  if (u < -r * 0.5) return Math.abs(v) < r * 0.6 && u > -r * 1.2 ? (Math.round(v) % 2 ? 'W' : 'd') : '';
  if (Math.hypot(u, v) > r) return '';
  if (Math.hypot(u + r * 0.05, Math.abs(v) - r * 0.45) < r * 0.3) return 'a';
  if (Math.abs(v) < 0.6 && u < -r * 0.2) return 'F';
  return v < -r * 0.2 ? 'W' : v < r * 0.55 ? 'z' : 'd';
};
const spoon = (t: number, s: number, bowl: string, r = 4): string => {
  const d = Math.hypot((t - 20) * 0.9, s);
  if (d < r) return d < r - 1.4 ? (t - s > 20 ? '0' : '%') : bowl.charAt(s < 0 ? 0 : 1);
  return '';
};

export const WITCH_SHAPES: Readonly<Record<WitchWeapon, Shape>> = {
  /** A giant's thigh bone. */
  femur: (t, s) => {
    if (t > 14) {
      const d = Math.min(Math.hypot(t - 18.5, s + 3), Math.hypot(t - 18, s - 3.2));
      if (d < 4) return s < -1 ? 'W' : s < 3 ? 'z' : 'd';
    }
    if (t < -2 && Math.hypot(t + 4, Math.abs(s) - 1.6) < 2.2) return s < 0 ? 'W' : 'z';
    if (t < -4 || t > 18 || Math.abs(s) > 2) return '';
    return Math.abs(t - 1) < 1.6 ? 'M' : s < -0.6 ? 'W' : s < 0.8 ? 'z' : 'd';
  },
  /** A bog cutter's hook, rust and all. */
  billhook: (t, s) => {
    if (t > 11 && t < 26) {
      const d = Math.hypot(t - 18, s - 1.4);
      if (d < 7.4 && d > 3.8 && !(s > 1 && t < 17)) return d > 6.3 ? '5' : d < 4.8 ? '8' : '6';
    }
    return branch(t, s, -13, 13, 0.6);
  },
  /** Three skulls on a stake, one over the other. */
  skullflail: (t, s) => skull(t - 23, s, 4.8) || skull(t - 15, s + 1, 3.8) || branch(t, s, -13, 22, 0.8),
  /** A branch with a crosspiece to sit on. */
  perch: (t, s) => {
    if (Math.abs(t - 20 - Math.abs(s) * 0.12) < 1.1 && Math.abs(s) < 8.5)
      return s < -2 ? 'w' : s < 4 ? 'x' : 'y';
    if (Math.abs(Math.abs(s) - 7) < 0.7 && t < 19 && t > 14) return t < 16 ? 'W' : 'z';
    return branch(t, s, -17, 21);
  },
  /** A raven's skull between two wings of bone. */
  ravenstaff: (t, s) => {
    const [u, v] = [t - 25, s];
    if (Math.hypot(u, v) < 4.2) return Math.hypot(u, v + 0.6) < 1.5 ? 'a' : v < 0 ? 'W' : 'z';
    if (v > 2 && v < 11 && Math.abs(u + (v - 2) * 0.28) < 2.6 - (v - 2) * 0.27)
      return u > -(v - 2) * 0.28 ? 'z' : 'd';
    if (v < -2 && v > -10 && u > -6 && u < 6 - Math.abs(v + 4))
      return Math.round(v * 1.5 + u * 0.7) % 3 ? '*' : '$';
    return branch(t, s, -17, 22);
  },
  ladle: (t, s) => spoon(t, s, 'xy') || branch(t, s, -10, 17, 0.5),
  bonespoon: (t, s) => {
    const bowl = spoon(t, s, 'Wd', 4.4);
    if (bowl) return bowl;
    if (t < -10 || t > 17 || Math.abs(s) > 1.3 + (Math.abs(t % 6) < 1.4 ? 0.8 : 0)) return '';
    return s < -0.3 ? 'W' : s < 0.8 ? 'z' : 'd';
  },
  /** A skull for a bowl, what is in it lit. */
  soulspoon: (t, s) => {
    if (t > 22 && t < 29 && Math.abs(s) < 3.6 - (t - 22) * 0.45 + Math.sin(t * 2) * 0.5)
      return t < 25 ? 'a' : 'b';
    return skull(t - 19, s, 4.8) || branch(t, s, -13, 15, 0.7);
  },
};
