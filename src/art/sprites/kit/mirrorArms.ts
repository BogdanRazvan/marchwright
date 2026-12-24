/**
 * What the Mirror Order carries (spec 0155), as shapes for `curvedPart`: `t` runs along the weapon from the hand,
 * `s` across it. a b c glass, P Q R S mirror silver, I J K iron, w x y wood, L M N leather, Y G H gold,
 * 1 2 3 fire, W white. The line's bows are drawn by the body, which knows where the string is.
 */
type Shape = (t: number, s: number) => string;

export type MirrorWeapon =
  | 'glassblade'
  | 'silverstaff'
  | 'glasspike'
  | 'splinter'
  | 'lensstaff'
  | 'lanternpole'
  | 'burningstaff'
  | 'handglass'
  | 'twinstaff'
  | 'glasscrozier'
  | 'echoblade'
  | 'doppelblade'
  | 'truecopy';

const rod = (t: number, s: number, from: number, to: number, half: number, tones: string): string => {
  if (t < from || t > to || Math.abs(s) > half) return '';
  return s < -half * 0.3 ? tones.charAt(0) : s < half * 0.45 ? tones.charAt(1) : tones.charAt(2);
};
/** A round pane in a frame, with a glint across it. */
const pane = (t: number, s: number, at: number, side: number, r: number, frame: string): string => {
  const [u, v] = [t - at, s - side];
  const d = Math.hypot(u, v);
  if (d > r) return '';
  if (d > r - 1.7)
    return u - v > r * 0.4 ? frame.charAt(0) : u - v > -r * 0.6 ? frame.charAt(1) : frame.charAt(2);
  const g = u + v * 0.8;
  return Math.abs(g - 1) < 0.9 ? 'W' : g > 1 ? 'a' : g > -r * 0.45 ? 'b' : 'c';
};
/** A blade of glass: a facet either side of a bright ridge. */
const glass = (t: number, s: number, from: number, len: number, half: number, tones = 'abc'): string => {
  const u = (t - from) / len;
  if (u < 0 || u > 1) return '';
  const w = half * (u < 0.16 ? 0.6 + u * 2.5 : u < 0.7 ? 1 : (1 - u) / 0.3);
  if (Math.abs(s) > w) return '';
  if (Math.abs((t % 9) + s - 4) < 0.7) return 'W';
  return s < -w * 0.25 ? tones.charAt(0) : s < w * 0.35 ? tones.charAt(1) : tones.charAt(2);
};
const hilt = (t: number, s: number, grip: number, guard: number, metal: string): string => {
  if (Math.abs(t - 1) < 1.1 && Math.abs(s) < guard) return s < 0 ? metal.charAt(0) : metal.charAt(1);
  if (Math.abs(t + grip) < 1.3 && Math.abs(s) < 1.7) return metal.charAt(1);
  return rod(t, s, -grip, 1, 1, 'LMN');
};

export const MIRROR_SHAPES: Readonly<Record<MirrorWeapon, Shape>> = {
  glassblade: (t, s) => glass(t, s, 2, 18, 2) || hilt(t, s, 4, 3.6, 'QR'),
  silverstaff: (t, s) =>
    pane(t, s, 22, 0, 5.2, 'PQR') ||
    (Math.abs(t + 22) < 1.6 && Math.abs(s) < 2 ? 'Q' : rod(t, s, -23, 18, 1.2, 'IJK')),
  glasspike: (t, s) => {
    for (const side of [-1, 1]) {
      const u = (t - 17) / 9;
      if (u > 0 && u < 1 && Math.abs(s - side * (2 + u * 3)) < 1.3 * (1 - u)) return side < 0 ? 'a' : 'b';
    }
    return (
      glass(t, s, 18, 19, 3.4) ||
      (Math.abs(t - 17) < 1.5 && Math.abs(s) < 2.6 ? 'G' : rod(t, s, -25, 18, 1.2, 'PRS'))
    );
  },
  /** Picked out of a window. It was nobody's favourite window. */
  splinter: (t, s) => {
    const d = s + t * 0.12;
    if (t < -2 || t > 12 || Math.abs(d) > 2.8 * (1 - Math.abs(t - 3) / 9.4)) return '';
    return d < -0.5 ? 'W' : d < 0.8 ? 'a' : 'b';
  },
  lensstaff: (t, s) =>
    pane(t, s, 20, 0, 7.6, 'YGH') ||
    (Math.abs(t - 11.6) < 1.2 && Math.abs(s) < 2.2 ? 'G' : rod(t, s, -21, 12, 1.2, 'wxy')),
  /** A lamp with a lens in front of it, and the lens does most of the work. */
  lanternpole: (t, s) => {
    const [u, v] = [t - 17, s - 5];
    if (Math.abs(u) < 6 && Math.abs(v) < 4.4) {
      if (Math.abs(u) > 4.4) return u > 0 ? 'I' : 'K';
      if (Math.abs(v) > 3.4) return 'J';
      const d = Math.hypot(u, v);
      return d < 1.6 ? 'W' : d < 2.8 ? '1' : '2';
    }
    if (u >= 6 && u < 8.4 && Math.abs(v) < 4.4 - (u - 5) * 1.2) return 'J';
    if (Math.abs(t - 26) < 1 && s > -1 && s < 6) return 'I';
    if (Math.abs(v) < 0.6 && t >= 25 && t < 26) return 'J';
    return rod(t, s, -24, 27, 1.2, 'IJK');
  },
  burningstaff: (t, s) => {
    const [u, v] = [t - 23, s];
    const d = Math.hypot(u, v);
    if (d >= 6.4 && d < 11.4) {
      const a = Math.atan2(v, u);
      const ray = Math.abs(((((a / (Math.PI / 5)) % 1) + 1.5) % 1) - 0.5);
      if (ray < 0.3 * (1 - (d - 6.4) / 5)) return v < 0 ? 'Y' : 'G';
    }
    if (d < 7) return d > 5.2 ? (u - v > 0 ? 'Y' : 'H') : d < 2 ? 'W' : d < 3.8 ? '1' : '2';
    return rod(t, s, -25, 16, 1.4, 'YGH');
  },
  handglass: (t, s) =>
    pane(t, s, 10, 0, 5.8, 'PQR') ||
    (Math.abs(t + 3.6) < 1.2 && Math.abs(s) < 1.8 ? 'Q' : rod(t, s, -4, 5, 1.1, 'PQR')),
  /** Two flames, or one and its reflection. */
  twinstaff: (t, s) => {
    for (const o of [-5, 5]) {
      const u = (t - 22) / 8;
      if (u > 0 && u < 1 && Math.abs(s - o) < 2 * Math.sin(Math.min(1, u * 1.5 + 0.3) * 2.2))
        return u < 0.4 ? 'W' : o < 0 ? '1' : 'a';
      if (t > 18 && t <= 22 && Math.abs(s - o) < 1.3) return s < o ? 'W' : 'z';
      if (Math.abs(t - 17.6) < 1 && Math.abs(s - o) < 2.2) return 'Q';
    }
    const arm = Math.abs(t - 13 - (s * s) / 6.6);
    if (arm < 1 && Math.abs(s) < 5.6) return s < 0 ? 'P' : 'R';
    return rod(t, s, -25, 14, 1.2, 'PQR');
  },
  glasscrozier: (t, s) => {
    const d = Math.hypot(t - 21, s - 4);
    if (d < 7 && d > 4.6 && !(t < 19 && s > 5)) return s < 2 ? 'Y' : t > 24 ? 'G' : 'H';
    if (d < 3.6) return Math.abs(t - 21 + s - 4) < 0.8 ? 'W' : t > 21 ? 'a' : 'b';
    return Math.abs(t - 13) < 1.2 && Math.abs(s) < 2.4 ? 'Y' : rod(t, s, -26, 20, 1.3, 'YGH');
  },
  echoblade: (t, s) => glass(t, s - Math.max(0, t - 6) * 0.06, 2, 22, 1.9, 'PQR') || hilt(t, s, 4, 2.6, 'IJ'),
  /** Steel up to the middle. After that it is only what steel looks like. */
  doppelblade: (t, s) => {
    if (t > 14 && t < 16 && Math.abs(s) < 2.4) return 'W';
    return glass(t, s, 2, 28, 2.6, t < 15 ? 'IJK' : 'abc') || hilt(t, s, 6, 4.4, 'GH');
  },
  truecopy: (t, s) => glass(t, s, 2, 34, 3, 'WPQ') || hilt(t, s, 8, 5.6, 'YG'),
};
