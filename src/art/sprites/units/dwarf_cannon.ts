/**
 * The Deepforge cannon (spec 0112): a brass barrel on a wooden carriage with one big spoked wheel and
 * the side's pennant at its tail. It never walks: its parts (barrel, carriage, wheel, pennant) are
 * raster shapes worked out here, posed into frames.
 */
import { anim, at, frame, tones } from '../build';
import type { SpriteDef, SpriteFrame, SpritePart, SpritePlacement } from '../types';

/** A part `w` by `h` whose pixel letters come from `ink` ('.' where it is clear). */
function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

/** Letters: brass A B C D, wood w x y, iron s t u v, team T U V, ember K O R, smoke z p q. */
function barrel(id: string, degrees: number): SpritePart {
  const a = (degrees * Math.PI) / 180;
  const d = [Math.cos(a), -Math.sin(a)] as const;
  return raster(id, 46, 34, (x, y) => {
    const px = x - 14;
    const py = y - 20;
    const t = px * d[0] + py * d[1];
    // Across the barrel: negative is the upper, lit side.
    const s = -px * d[1] + py * d[0];
    let half = 0;
    if (t >= -12 && t < -9) half = 1.8;
    else if (t >= -9 && t < 20) half = 6.2 - (t + 9) * 0.06;
    else if (t >= 20 && t < 24) half = 6.4;
    if (half === 0 || Math.abs(s) > half) return '.';
    // The bore, seen at the muzzle's end.
    if (t >= 23 && Math.abs(s) < 3) return 'v';
    const band = (t >= -5 && t < -3) || (t >= 7 && t < 9) || (t >= 20 && t < 21);
    const k = s / half;
    if (band) return k < -0.3 ? 'B' : 'D';
    return k < -0.55 ? 'A' : k < 0.25 ? 'B' : k < 0.75 ? 'C' : 'D';
  });
}

const WHEEL = 10;
function wheel(id: string, squash: number): SpritePart {
  const h = Math.round((WHEEL * 2 + 1) * squash);
  return raster(id, WHEEL * 2 + 1, h, (x, y) => {
    const px = x - WHEEL;
    const py = (y - (h - 1) / 2) / squash;
    const r = Math.hypot(px, py);
    if (r > WHEEL + 0.3) return '.';
    if (r > WHEEL - 1.2) return py < -2 ? 't' : 'u';
    if (r > WHEEL - 3.2) return py < 0 ? 'w' : 'x';
    if (r < 2.4) return px + py < 0 ? 'A' : 'C';
    const turn = (Math.atan2(py, px) / Math.PI) * 4;
    return Math.abs(turn - Math.round(turn)) < 1.1 / Math.max(1, r) ? 'x' : '.';
  });
}

const CARRIAGE = raster('carriage', 34, 14, (x, y) => {
  // A beam sloping down to the tail at the left.
  const top = Math.max(0, Math.round((26 - x) * 0.3));
  if (y < top || y > top + 4 || x > 31) return '.';
  if (x > 22 && x < 25) return y === top ? 't' : 'u';
  return y === top ? 'w' : y < top + 3 ? 'x' : 'y';
});

const PENNANT = ['pennant_a', 'pennant_b'].map((id, k) =>
  raster(id, 14, 30, (x, y) => {
    if (x === 12) return y < 1 ? 'A' : 'x';
    const wave = Math.round(Math.sin((x + k * 3) / 2));
    const row = y - 2 - wave;
    const reach = 11 - Math.abs(row - 4) * 0.4;
    if (x > 11 || row < 0 || row > 8 || 12 - x > reach) return '.';
    return row < 2 ? 'T' : row < 6 ? 'U' : 'V';
  }),
);

const FLASH = raster('flash', 15, 13, (x, y) => {
  const r = Math.hypot(x - 3, (y - 6) * 1.2) + (Math.abs(y - 6) % 3) * 0.9;
  if (r > 10 || Math.abs(y - 6) > x + 2) return '.';
  return r < 4 ? 'K' : r < 7 ? 'O' : 'R';
});
const SMOKE = raster('smoke', 13, 11, (x, y) => {
  const r = Math.min(Math.hypot(x - 4, y - 6), Math.hypot(x - 8, y - 4) * 1.1);
  return r > 4.4 ? '.' : y < 4 ? 'z' : y < 7 ? 'p' : 'q';
});
const FUSE = raster('fuse', 3, 4, (x, y) => (x === 1 ? (y < 2 ? 'K' : 'O') : y === 1 ? 'O' : '.'));

interface Pose {
  readonly x?: number;
  readonly barrel?: 'low' | 'mid' | 'high';
  /** The barrel alone, kicked back on the carriage. */
  readonly kick?: number;
  readonly flag?: 0 | 1;
  readonly drop?: number;
  readonly fx?: readonly SpritePlacement[];
  readonly hold?: number;
  readonly flash?: boolean;
}

function pose(p: Pose = {}): SpriteFrame {
  const x = 18 + (p.x ?? 0);
  const y = 33 + (p.drop ?? 0);
  return frame(
    [
      at(p.flag ? 'pennant_b' : 'pennant_a', x - 10, y - 18),
      at('carriage', x, y + 7),
      at(`barrel_${p.barrel ?? 'mid'}`, x + 7 - (p.kick ?? 0), y - 12),
      at('wheel', x + 12, y),
      ...(p.fx ?? []),
    ],
    p.hold,
    p.flash,
  );
}

/** Broken: the wheel flat, the barrel nose down over it. */
const wreck = (hold?: number): SpriteFrame =>
  frame(
    [at('carriage', 18, 42), at('wheel_flat', 34, 47), at('barrel_low', 25, 28), at('smoke', 34, 26)],
    hold,
  );

export const dwarfCannon: SpriteDef = {
  unit: 'dwarf_cannon',
  keys: {
    ...tones('brass', 'ABCD'),
    ...tones('wood', 'wxy'),
    ...tones('steel', 'stuv'),
    ...tones('ember', 'KOR'),
    ...tones('hairGrey', 'zpq'),
    T: { ramp: 'team', tone: 0 },
    U: { ramp: 'team', tone: 1 },
    V: { ramp: 'team', tone: 2 },
  },
  parts: [
    barrel('barrel_low', -8),
    barrel('barrel_mid', 14),
    barrel('barrel_high', 22),
    wheel('wheel', 1),
    wheel('wheel_flat', 0.45),
    CARRIAGE,
    ...PENNANT,
    FLASH,
    SMOKE,
    FUSE,
  ],
  size: { w: 88, h: 60 },
  anchor: { x: 40, y: 55 },
  anims: {
    idle: anim(
      [
        pose({ hold: 4 }),
        pose({ flag: 1, hold: 4 }),
        pose({ hold: 4 }),
        pose({ flag: 1, hold: 4 }),
        pose({ hold: 4 }),
        pose({ flag: 1, hold: 4 }),
      ],
      true,
    ),
    run: anim([pose(), pose({ flag: 1 }), pose(), pose({ flag: 1 }), pose(), pose({ flag: 1 })], true),
    attack: anim(
      [
        pose({ barrel: 'high', fx: [at('fuse', 29, 30)] }),
        pose({ barrel: 'high', flag: 1, fx: [at('fuse', 30, 29)] }),
        pose({ barrel: 'high', fx: [at('fuse', 29, 30)], hold: 2 }),
        pose({ barrel: 'high', flag: 1, kick: 2, x: -1, fx: [at('flash', 58, 18)], hold: 2 }),
        pose({ kick: 5, x: -5, fx: [at('smoke', 55, 20)], hold: 2 }),
        pose({ kick: 3, x: -4, flag: 1, fx: [at('smoke', 58, 16)] }),
        pose({ x: -2 }),
        pose({ flag: 1 }),
      ],
      false,
      3,
    ),
    cast: anim(
      [
        pose(),
        pose({ barrel: 'high' }),
        pose({ barrel: 'high', flag: 1 }),
        pose({ kick: 3 }),
        pose(),
        pose(),
      ],
      false,
      3,
    ),
    hit: anim(
      [
        pose({ x: -2, flash: true }),
        pose({ x: -3, flag: 1 }),
        pose({ x: -2 }),
        pose({ x: -1, flag: 1 }),
        pose({ x: -1 }),
        pose(),
      ],
      false,
    ),
    guard: anim(
      [pose(), pose({ x: -1 }), pose({ x: -2, hold: 2 }), pose({ x: -1 }), pose(), pose({ flag: 1 })],
      false,
    ),
    death: anim(
      [
        pose({ x: -2, barrel: 'high' }),
        pose({ x: -3, barrel: 'high', flag: 1, fx: [at('flash', 40, 26)] }),
        pose({ barrel: 'low', fx: [at('smoke', 34, 22)] }),
        wreck(),
        wreck(2),
        wreck(6),
      ],
      false,
    ),
    dodge: anim([pose(), pose({ x: -1 }), pose({ x: -2 }), pose({ x: -2 }), pose({ x: -1 }), pose()], false),
    victory: anim(
      [
        pose({ barrel: 'high' }),
        pose({ barrel: 'high', flag: 1, kick: 2, fx: [at('flash', 58, 18)] }),
        pose({ kick: 4, x: -3, fx: [at('smoke', 56, 19)], hold: 2 }),
        pose({ flag: 1, x: -2, fx: [at('smoke', 58, 15)], hold: 2 }),
        pose({ hold: 2 }),
        pose({ flag: 1, hold: 3 }),
      ],
      false,
    ),
    stunned: anim(
      [
        pose({ barrel: 'low', hold: 3 }),
        pose({ barrel: 'low', flag: 1, hold: 3 }),
        pose({ barrel: 'low', hold: 3 }),
        pose({ barrel: 'low', flag: 1, hold: 3 }),
        pose({ barrel: 'low', hold: 3 }),
        pose({ barrel: 'low', flag: 1, hold: 3 }),
      ],
      true,
    ),
  },
};
