/**
 * What the Deepforge Dwarves carry (spec 0146), as shapes for `curvedPart`: `t` runs along the weapon from the
 * hand, `s` across it. Guns are held by the fore stock, so their butt is at -14; at 90 degrees `s` points down.
 * s t u v steel, 5 6 7 8 iron, w x y wood, M bindings, G H I J brass, K O q fire, a b c light, % & @ stone, W white.
 */
type Shape = (t: number, s: number) => string;

export type DwarfWeapon =
  | 'forgehammer'
  | 'sledge'
  | 'thanehammer'
  | 'minerpick'
  | 'mattock'
  | 'drill'
  | 'blunderbuss'
  | 'doublegun'
  | 'stormgun'
  | 'spanner'
  | 'gripper'
  | 'cogstaff'
  | 'stonehammer'
  | 'crownhammer'
  | 'magmahammer'
  | 'handmortar'
  | 'siegegun'
  | 'dragongun';

const haft = (t: number, s: number, from: number, to: number): string => {
  if (t < from || t > to || s < -1.4 || s > 1) return '';
  if (t < from + 1.6) return s < 0 ? 'G' : 'H';
  if (Math.abs(t - 1) < 1.4) return 'M';
  return s < -0.5 ? 'w' : s < 0.5 ? 'x' : 'y';
};
/** A tone of four across a width, lit on its low side. */
const tone = (letters: string, s: number, half: number): string => {
  const u = (s + half) / (half * 2);
  return letters.charAt(u < 0.22 ? 0 : u < 0.58 ? 1 : u < 0.86 ? 2 : 3);
};
/** A block of a head from t0 to t1, `w` either way, a band at each end. */
const block = (
  t: number,
  s: number,
  t0: number,
  t1: number,
  w: number,
  metal: string,
  band: string,
): string => {
  if (t < t0 || t > t1 || Math.abs(s) > w) return '';
  // The corners are knocked off.
  if (Math.abs(s) > w - 1 && (t < t0 + 1 || t > t1 - 1)) return '';
  const edge = w - Math.abs(s);
  if (edge > 1.6 && edge < 3.2) return t > t1 - 2 ? band.charAt(0) : band.charAt(t > t0 + 2 ? 1 : 2);
  return t > t1 - 1.4 ? metal.charAt(0) : t < t0 + 1.6 ? metal.charAt(3) : metal.charAt(s < 0 ? 1 : 2);
};
/** A gun's butt, drooping behind the hand. */
const stock = (t: number, s: number, thick = 2.2): string => {
  if (t < -14 || t > 0) return '';
  const mid = Math.max(0, -t - 5) * 0.32;
  const half = thick + Math.max(0, -t - 8) * 0.18;
  if (Math.abs(s - mid) > half) return '';
  return t < -13 ? 'H' : tone('wxxy', s - mid, half);
};

export const DWARF_SHAPES: Readonly<Record<DwarfWeapon, Shape>> = {
  forgehammer: (t, s) => block(t, s, 9, 16, 5.6, 'stuv', '567') || haft(t, s, -5, 17),
  /** Its striking face still red from the fire. */
  sledge: (t, s) => {
    if (t >= 10.5 && t <= 17.5 && s > 5.4 && s < 8) return s < 6.4 ? 'O' : 'K';
    return block(t, s, 10, 18, 7, '5678', 'GHI') || haft(t, s, -5, 19);
  },
  /** An anvil on a haft: a horn behind, a face in front. */
  thanehammer: (t, s) => {
    if (t > 12 && t < 20) {
      if (s < -5 && s > -12 && Math.abs(t - 17.5) < (12 + s) * 0.36) return t > 17.6 ? 'G' : 'H';
      if (s > 6 && s < 9 && t > 13) return s < 7 ? 'O' : 'K';
    }
    if (t >= 14 && t <= 17 && Math.abs(s) < 1.6) return t > 15.5 ? 'K' : 'O';
    return block(t, s, 11.5, 20, 7, 'GHIJ', 'stu') || haft(t, s, -6, 21);
  },
  minerpick: (t, s) => {
    const back = 15 - (s * s) / 16;
    const thick = 2.8 * (1 - Math.abs(s) / 11.5) + 0.7;
    if (Math.abs(s) < 11 && t <= back && t >= back - thick)
      return t > back - 1.1 ? 's' : Math.abs(s) < 2 ? 'v' : s < 0 ? 't' : 'u';
    return haft(t, s, -5, 14);
  },
  /** A pick on one side, a broad adze on the other. */
  mattock: (t, s) => {
    if (s < 0 && s > -12) {
      const back = 17 - (s * s) / 18;
      const thick = 3.4 * (1 + s / 12.5) + 0.7;
      if (t <= back && t >= back - thick) return t > back - 1.1 ? 's' : 't';
    }
    if (s >= 0 && s < 9 && Math.abs(t - 14.8 + s * 0.15) < 1.7 + s * 0.32)
      return s > 7.6 ? 's' : t > 15 ? 't' : 'u';
    if (Math.abs(s) < 2.4 && t > 12 && t < 18) return s < 0 ? 'G' : 'H';
    return haft(t, s, -6, 17);
  },
  /** A steam drill: a brass engine in his arms, a turning cone before it. */
  drill: (t, s) => {
    if (t >= 9 && t <= 25) {
      const half = (25 - t) * 0.42 + 0.4;
      if (Math.abs(s) <= half) {
        const turn = (((t * 1.05 + s * 0.8) % 4) + 4) % 4;
        return turn < 1 ? '8' : turn < 2 ? 's' : turn < 3 ? 't' : 'u';
      }
    }
    if (t >= 7 && t < 9 && Math.abs(s) <= 7.4) return tone('5678', s, 7.4);
    if (t >= -7 && t < 7 && Math.abs(s) <= 5.4) {
      if (Math.abs(t - 1) < 2.6 && Math.abs(s) < 1.7) return s < 0 ? 'K' : 'O';
      if (Math.abs(t + 4) < 0.7 || Math.abs(t - 5) < 0.7) return tone('5678', s, 5.4);
      return tone('GHIJ', s, 5.4);
    }
    if (t >= -13 && t < -7 && Math.abs(s) <= 1.6) return tone('5678', s, 1.6);
    return '';
  },
  blunderbuss: (t, s) => {
    if (t > -6 && t < 12) {
      const half = 1.9 + Math.max(0, t - 5) * 0.52;
      if (Math.abs(s + 1) <= half)
        return t > 10.8 ? 'J' : Math.abs(t) < 0.9 ? tone('5678', s + 1, half) : tone('GHIJ', s + 1, half);
    }
    if (t > -7 && t < -4 && s < -2 && s > -5) return 't';
    return stock(t, s);
  },
  /** Two barrels, one over the other, each with its own bell. */
  doublegun: (t, s) => {
    for (const at of [-4.3, 1]) {
      const half = 2.1 + Math.max(0, t - 9) * 0.35;
      if (t > -6 && t < 14 && Math.abs(s - at) <= half)
        return t > 12.8
          ? 'v'
          : Math.abs(t + 1) < 1 || Math.abs(t - 7) < 1
            ? tone('GHIJ', s - at, half)
            : tone('stuv', s - at, half);
    }
    if (t > -8 && t < -5 && Math.abs(s + 1.6) < 4.6) return tone('GHIJ', s + 1.6, 4.6);
    return stock(t, s, 3);
  },
  /** Three barrels wound in copper, the storm caught between the coils. */
  stormgun: (t, s) => {
    if (t > 11.5 && t < 18 && Math.abs(s + 1.5) < 5.6)
      return t > 16.8 ? 'a' : t < 13 ? 'J' : tone('GHIJ', s + 1.5, 5.6);
    if (t > -5 && t <= 11.5 && Math.abs(s + 1.5) < 4.4) {
      const coil = Math.floor(t + 5) % 4;
      return coil < 2 ? tone('GHIJ', s + 1.5, 4.4) : Math.abs(s + 1.5) < 2.4 ? 'a' : 'b';
    }
    if (t > -9 && t <= -5 && Math.abs(s + 1) < 5.4) return tone('5678', s + 1, 5.4);
    return stock(t, s, 3);
  },
  spanner: (t, s) => {
    const d = Math.hypot(t - 14, s);
    if (d < 6 && !(t > 13 && Math.abs(s) < 2.3)) return d > 4.6 && t + s * -1 > 14 ? 's' : s < 0 ? 't' : 'u';
    if (t >= -4 && t <= 10 && Math.abs(s) < 1.5) return s < -0.4 ? 's' : s < 0.6 ? 't' : 'u';
    if (Math.hypot(t + 6, s) < 3 && Math.hypot(t + 6, s) > 1.2) return s < 0 ? 'G' : 'H';
    return '';
  },
  /** A geared arm with three fingers. */
  gripper: (t, s) => {
    for (const side of [-1, 1]) {
      const bow = 5.4 - ((t - 17) * (t - 17)) / 9;
      if (t > 12 && t < 23 && Math.abs(s * side - bow) < 1.3) return side < 0 ? 's' : 'u';
    }
    const d = Math.hypot(t - 11, s);
    if (d < 4.4) return d < 1.4 ? 'K' : s + (11 - t) < 0 ? 'G' : 'H';
    if (t >= -6 && t <= 8 && Math.abs(s) < 1.8)
      return Math.floor(t + 6) % 5 === 0 ? 'H' : tone('stuv', s, 1.8);
    return '';
  },
  /** A staff with a great cog turning at its head, the forge's light in its hub. */
  cogstaff: (t, s) => {
    const d = Math.hypot(t - 23, s);
    const teeth = Math.cos(Math.atan2(s, t - 23) * 8) > 0.1 ? 9.4 : 7.6;
    if (d <= teeth) {
      if (d < 2.6) return d < 1.4 ? 'W' : 'K';
      if (d < 5 && Math.abs(Math.sin(Math.atan2(s, t - 23) * 2)) > 0.5) return '';
      return s + (23 - t) < -3 ? 'G' : s + (23 - t) > 5 ? 'I' : 'H';
    }
    if (t < -13 || t > 15 || Math.abs(s) > 1.3) return '';
    return Math.abs(t - 13) < 1 || t < -12 ? 'G' : tone('5678', s, 1.3);
  },
  /** Cut from the mountain, a rune burning in it. */
  stonehammer: (t, s) => {
    const rune =
      Math.abs(s) < 0.8 ? t > 13 && t < 21 : Math.abs(t - 17 - Math.abs(s)) < 0.8 && Math.abs(s) < 3;
    if (rune) return 'K';
    if (t >= 11 && t <= 23 && Math.abs(s) <= 8 && Math.abs(s) + Math.abs(t - 17) < 12)
      return t > 21.4 ? '%' : t < 13 ? '@' : Math.abs(s) > 6.4 ? 'H' : s < 0 ? '%' : '&';
    return haft(t, s, -12, 11);
  },
  /** Gold and brass, a crown round its head. */
  crownhammer: (t, s) => {
    if (t > 23 && t < 27 && Math.abs(s) < 7.5 && Math.abs(((s + 7.5) % 5) - 2.5) < 26.5 - t) return 'Y';
    if (Math.hypot(t - 17, s) < 2.8) return Math.hypot(t - 17, s) < 1.5 ? 'W' : 'K';
    return block(t, s, 11.5, 23, 7.5, 'YZHI', 'stu') || haft(t, s, -13, 11);
  },
  /** A lump of the mountain's heart, molten in its cracks. */
  magmahammer: (t, s) => {
    const r = 10.5 + Math.sin(Math.atan2(s, t - 18) * 5 + 1) * 1.3;
    const d = Math.hypot((t - 18) * 1.12, s * 0.9);
    if (d < r) {
      // Three molten seams across the rock, brightest at its heart.
      for (const [t0, s0, t1, s1] of [
        [10, -7, 17, -1],
        [17, -1, 27, -5],
        [17, -1, 20, 9],
      ] as const) {
        const [dt, ds] = [t1 - t0, s1 - s0];
        const k = Math.max(0, Math.min(1, ((t - t0) * dt + (s - s0) * ds) / (dt * dt + ds * ds)));
        const off = Math.hypot(t - t0 - dt * k, s - s0 - ds * k);
        if (off < 1.5) return off < 0.8 ? 'K' : 'O';
      }
      const l = s + (18 - t);
      return l < -6 ? '5' : l > 6 ? '8' : l > 0 ? '7' : '6';
    }
    return haft(t, s, -13, 11);
  },
  /** A mortar with a stock: short, and wide enough to put a head in. */
  handmortar: (t, s) => {
    const half = t > 7 ? 6.4 : 5.2;
    if (t > -7 && t < 11 && Math.abs(s + 3) <= half) {
      if (t > 9.8) return 'v';
      if (Math.abs(t + 2) < 1.1 || Math.abs(t - 6) < 1.1) return tone('5678', s + 3, half);
      return tone('GHIJ', s + 3, half);
    }
    if (Math.hypot(t + 7, (s + 3) * 0.9) < 3.6) return tone('GHIJ', s + 3, 4);
    if (Math.abs(t + 5) < 0.8 && s < -8 && s > -11) return s < -9.6 ? 'K' : 'x';
    return stock(t, s, 2.4);
  },
  /** A field gun off its carriage. */
  siegegun: (t, s) => {
    const half = 6.2 - (t + 14) * 0.05;
    if (t > -15 && t < 16) {
      if (t > 12 && Math.abs(s + 5) < 6.6) return t > 14.8 ? 'v' : tone('GHIJ', s + 5, 6.6);
      if (Math.abs(s + 5) <= half)
        return Math.abs(t + 9) < 1.2 || Math.abs(t - 1) < 1.2 || Math.abs(t - 9) < 0.8
          ? tone('GHIJ', s + 5, half)
          : tone('5678', s + 5, half);
    }
    if (Math.hypot(t + 16, s + 5) < 3) return 'H';
    if (Math.abs(t + 11) < 0.8 && s < -10.6 && s > -14) return s < -12.4 ? 'K' : 'w';
    return Math.abs(t) < 1.5 && s < 2.4 && s > -1 ? 'x' : '';
  },
  /** A gun cast as a dragon: horns, an eye, and fire behind its teeth. */
  dragongun: (t, s) => {
    const v = s + 5.5;
    if (t > 5 && t < 21) {
      // The jaws open toward the end.
      const gape = (t - 8) * 0.36;
      if (t > 8 && Math.abs(v - 1) < gape) {
        if (Math.floor(t) % 3 === 0 && Math.abs(v - 1) > gape - 1.5) return 'W';
        return Math.abs(v - 1) < gape * 0.4 ? 'K' : t < 13 ? 'O' : t < 17 ? 'q' : '';
      }
      if (Math.hypot(t - 9.5, v + 4.4) < 1.3) return 'K';
      if (v <= 1 && v > -7 + (t - 8) * 0.18 - (t > 18 ? 1 : 0)) return v < -5 ? 'G' : v < -2.6 ? 'H' : 'I';
      if (v > 1 && v < 7 + (t - 8) * 0.1) return v > 5.4 ? 'J' : 'I';
    }
    // Horns swept back.
    if (t > -4 && t < 6 && Math.abs(v + 8 + (6 - t) * 0.35) < 1 + (t + 4) * 0.08) return 'Y';
    if (t > -15 && t <= 5 && Math.abs(v) <= 6.4)
      return Math.floor(t + 15) % 5 === 0 ? tone('5678', v, 6.4) : tone('GHIJ', v, 6.4);
    if (Math.hypot(t + 16, v) < 3.4) return '6';
    return Math.abs(t) < 1.5 && s < 2.6 && s > -1 ? 'x' : '';
  },
};
