/**
 * The Tinkerer's turrets (spec 0112): a brass drum with a wind-up key at its back on three iron legs,
 * a band in the side's colour, and one barrel or two. They never walk. Parts are raster shapes
 * worked out here, posed into frames, larger at each star.
 */
import { anim, at, frame, tones } from '../build';
import type { SpriteDef, SpriteFrame, SpritePart, SpritePlacement } from '../types';

function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

interface Look {
  /** The drum's radius, which everything else is sized by. */
  readonly r: number;
  readonly barrels: 1 | 2;
  /** Iron plates over the drum. */
  readonly plated?: true;
}

interface Pose {
  readonly x?: number;
  readonly y?: number;
  /** The barrel, kicked back. */
  readonly kick?: number;
  readonly key?: 0 | 1 | 2;
  readonly droop?: boolean;
  readonly fx?: readonly SpritePlacement[];
  readonly hold?: number;
  readonly flash?: boolean;
}

/** Letters: brass A B C D, steel s t u v, team T U V, ember K O R, smoke z p q. */
function turret(unit: string, look: Look): SpriteDef {
  const { r, barrels } = look;
  const d = r * 2 + 1;
  const long = r + 8;
  const thick = barrels === 2 ? 9 : 5;
  const gap = barrels === 2 ? 4 : 9;

  const drum = raster('drum', d, d, (x, y) => {
    const px = x - r;
    const py = y - r;
    const dist = Math.hypot(px, py);
    if (dist > r + 0.3) return '.';
    // The band in the side's colour, then rivets on the rim.
    if (Math.abs(py) <= 1.5) return py < 0 ? 'T' : py < 1 ? 'U' : 'V';
    if (look.plated && Math.abs(px) <= r * 0.45) return py < 0 ? (px < 0 ? 's' : 't') : px < 0 ? 't' : 'u';
    const lit = (px + py) / r;
    return lit < -0.85 ? 'A' : lit < 0.2 ? 'B' : lit < 0.85 ? 'C' : 'D';
  });
  const gun = raster('gun', long, thick, (x, y) => {
    const row = barrels === 2 ? y % (gap + 1) : y;
    if (barrels === 2 && row === gap) return '.';
    const rows = barrels === 2 ? gap : 5;
    const muzzle = x >= long - 3;
    // Slimmer behind the muzzle ring.
    if (!muzzle && (row === 0 || row === rows - 1) && rows > 4) return '.';
    if (x === long - 1 && row > 0 && row < rows - 1) return 'v';
    const k = row / (rows - 1);
    if (muzzle) return k < 0.4 ? 'A' : k < 0.8 ? 'B' : 'D';
    return k < 0.4 ? 's' : k < 0.8 ? 't' : 'u';
  });
  const keys = [7, 5, 2].map((h, i) =>
    raster(`key_${i}`, 8, 9, (x, y) => {
      if (y === 4 && x >= 4) return 'u';
      const py = Math.abs(y - 4);
      if (x > 4 || py > h / 2) return '.';
      if (h > 4 && (x === 2 || x === 1) && (py === 1 || py === 2)) return '.';
      return y < 4 ? 'A' : y === 4 ? 'B' : 'C';
    }),
  );
  const legH = Math.round(r * 1.1) + 2;
  const legW = d + 4;
  const legs = raster('legs', legW, legH, (x, y) => {
    const mid = (legW - 1) / 2;
    const out = (y / (legH - 1)) * (mid - 1);
    const px = x - mid;
    if (y >= legH - 1 && Math.abs(Math.abs(px) - out) < 2) return 'v';
    if (Math.abs(px + out) < 1.1) return 's';
    if (Math.abs(px - out) < 1.1) return 'u';
    if (Math.abs(px) < 1) return y > legH - 3 ? '.' : 't';
    return '.';
  });
  const flash = raster('flash', 10, 9, (x, y) => {
    const dist = Math.hypot(x - 2, (y - 4) * 1.2) + (Math.abs(y - 4) % 2) * 0.9;
    if (dist > 7 || Math.abs(y - 4) > x + 1) return '.';
    return dist < 3 ? 'K' : dist < 5 ? 'O' : 'R';
  });
  const smoke = raster('smoke', 11, 9, (x, y) => {
    const dist = Math.min(Math.hypot(x - 3, y - 5), Math.hypot(x - 7, y - 3) * 1.1);
    return dist > 3.4 ? '.' : y < 3 ? 'z' : y < 6 ? 'p' : 'q';
  });

  const w = d + long + 26;
  const h = d + legH + 12;
  const x0 = 14;
  const y0 = 8;
  const muzzle = (dy = 0): readonly [number, number] => [x0 + r + 3 + long, y0 + r - 4 + dy];
  const pose = (p: Pose = {}): SpriteFrame => {
    const x = x0 + (p.x ?? 0);
    const y = y0 + (p.y ?? 0);
    const drop = p.droop ? 3 : 0;
    return frame(
      [
        at(`key_${p.key ?? 0}`, x - 6, y + r - 4),
        at('legs', x - 2, y0 + d - 3),
        at('gun', x + r + 3 - (p.kick ?? 0), y + r - Math.floor(thick / 2) + drop),
        at('drum', x, y),
        ...(p.fx ?? []),
      ],
      p.hold,
      p.flash,
    );
  };
  /** Broken: the drum on the ground, its legs under it, smoking. */
  const wreck = (hold?: number): SpriteFrame =>
    frame(
      [
        at('gun', x0 + r + 2, y0 + d + legH - thick - 4),
        at('drum', x0 - 1, y0 + legH - 4),
        at('key_0', x0 - 8, y0 + d + legH - 12),
        at('smoke', x0 + 4, y0 + legH - 12),
      ],
      hold,
    );
  const [mx, my] = muzzle();

  return {
    unit,
    keys: {
      ...tones('brass', 'ABCD'),
      ...tones('steel', 'stuv'),
      ...tones('ember', 'KOR'),
      ...tones('hairGrey', 'zpq'),
      ...tones('team', 'TUV'),
    },
    parts: [drum, gun, ...keys, legs, flash, smoke],
    size: { w, h },
    anchor: { x: x0 + r, y: h - 6 },
    anims: {
      idle: anim(
        [0, 1, 2, 0, 1, 2].map((k) => pose({ key: k as 0 | 1 | 2, hold: 3 })),
        true,
      ),
      run: anim(
        [0, 1, 2, 0, 1, 2].map((k) => pose({ key: k as 0 | 1 | 2 })),
        true,
      ),
      attack: anim(
        [
          pose(),
          pose({ key: 1 }),
          pose({ key: 2 }),
          pose({ kick: 2, fx: [at('flash', mx - 2, my)], hold: 2 }),
          pose({ kick: 4, x: -1, key: 1 }),
          pose({ kick: 2, key: 2, fx: [at('smoke', mx - 1, my - 2)] }),
          pose({ kick: 1 }),
          pose({ key: 1 }),
        ],
        false,
        3,
      ),
      cast: anim(
        [pose(), pose({ key: 1 }), pose({ key: 2 }), pose(), pose({ key: 1 }), pose({ key: 2 })],
        false,
        3,
      ),
      hit: anim(
        [
          pose({ x: -2, flash: true }),
          pose({ x: -3, key: 1 }),
          pose({ x: -2, key: 2 }),
          pose({ x: -1 }),
          pose({ key: 1 }),
          pose(),
        ],
        false,
      ),
      guard: anim(
        [pose(), pose({ y: 1 }), pose({ y: 1, x: -1, hold: 2 }), pose({ x: -1 }), pose(), pose({ key: 1 })],
        false,
      ),
      death: anim(
        [
          pose({ x: -2, droop: true }),
          pose({ x: -3, droop: true, key: 1, fx: [at('flash', x0 + r, y0)] }),
          pose({ y: 4, droop: true, fx: [at('smoke', x0 + 4, y0 - 4)] }),
          wreck(),
          wreck(2),
          wreck(6),
        ],
        false,
      ),
      dodge: anim(
        [pose(), pose({ x: -1 }), pose({ x: -2 }), pose({ x: -2 }), pose({ x: -1 }), pose()],
        false,
      ),
      victory: anim(
        [0, 1, 2, 0, 1, 2].map((k) => pose({ key: k as 0 | 1 | 2, y: k === 1 ? -2 : 0, hold: 2 })),
        false,
      ),
      stunned: anim(
        [0, 1, 0, 1, 0, 1].map((x) => pose({ x, droop: true, hold: 3 })),
        true,
      ),
    },
  };
}

export const clockworkTurret = turret('clockwork_turret', { r: 7, barrels: 1 });
export const repeaterTurret = turret('repeater_turret', { r: 8, barrels: 2 });
export const grandTurret = turret('grand_turret', { r: 10, barrels: 2, plated: true });
