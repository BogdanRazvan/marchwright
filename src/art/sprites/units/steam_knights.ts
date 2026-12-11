/**
 * The Steam Knights (spec 0112): a dwarf in the hatch of a walking brass boiler, with a firebox grate
 * in its belly, a band in the side's colour, a chimney and two piston fists. Larger, and better armed,
 * at each star. The machine's parts are raster shapes worked out here, posed into frames; a broken one
 * has no driver, who is out on the field by then.
 */
import { anim, at, frame, part, tones } from '../build';
import type { SpriteDef, SpriteFrame, SpriteKey, SpritePart, SpritePlacement } from '../types';

function raster(id: string, w: number, h: number, ink: (x: number, y: number) => string): SpritePart {
  return {
    id,
    rows: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => ink(x, y)).join('')),
  };
}

interface Look {
  /** The boiler's width and height. */
  readonly w: number;
  readonly h: number;
  readonly chimneys: 1 | 2;
  /** Iron plates on the shoulders; spikes on top of them. */
  readonly plates?: 'plain' | 'spiked';
  readonly driver: SpritePart;
  readonly hair: string;
  readonly skin: string;
}

/** Arms swing about the shoulder: degrees from straight down, and how far the piston is out. */
const ARMS = { rest: [28, 6], back: [-40, 4], fwd: [60, 8], punch: [90, 17], up: [195, 8] } as const;
type Arm = keyof typeof ARMS;

const ARM_C = 32;
function arm(id: Arm): SpritePart {
  const [deg, out] = ARMS[id];
  const a = (deg * Math.PI) / 180;
  const d = [Math.sin(a), Math.cos(a)] as const;
  return raster(`arm_${id}`, ARM_C * 2 + 1, ARM_C * 2 + 1, (x, y) => {
    const px = x - ARM_C;
    const py = y - ARM_C;
    const t = px * d[0] + py * d[1];
    // Across the arm: the lit side is up and to the left whichever way it points.
    const s = px * d[1] - py * d[0];
    const lit = -px - py;
    if (Math.hypot(px, py) < 4.6) return lit > 2 ? 's' : lit > -3 ? 't' : 'u';
    if (t > 0 && t <= 7 && Math.abs(s) < 3.6)
      return s * Math.sign(d[1] - d[0] || 1) < -1 ? 'A' : s > 1.5 ? 'C' : 'B';
    if (t > 7 && t <= 7 + out && Math.abs(s) < 1.6) return Math.abs(s) < 0.8 ? 's' : 'u';
    const f = t - 7 - out;
    if (f > 0 && f <= 8 && Math.abs(s) < (f < 1.5 ? 3.5 : 5)) {
      if (f < 1.8) return 'C';
      const k = lit - -(d[0] + d[1]) * (11 + out);
      return k > 2.5 ? 's' : k > -2.5 ? 't' : 'u';
    }
    return '.';
  });
}

function boiler(look: Look): SpritePart {
  const { w, h } = look;
  return raster('boiler', w, h, (x, y) => {
    const px = (x - (w - 1) / 2) / (w / 2);
    const py = (y - (h - 1) / 2) / (h / 2);
    if (Math.abs(px) ** 3 + Math.abs(py) ** 3 > 1) return '.';
    const band = y === 5 || y === 6 || y === h - 7 || y === h - 6;
    // Rivets along the two iron bands.
    if (band) return x % 4 === 1 && (y === 5 || y === h - 7) ? 's' : px < -0.2 ? 't' : 'u';
    // The firebox: glowing bars behind a grate, low in the front.
    const gx = x - Math.round(w * 0.54);
    const gy = y - Math.round(h * 0.42);
    if (gx >= 0 && gx < 9 && gy >= 0 && gy < 8) {
      if (gx === 0 || gx === 8 || gy === 0 || gy === 7) return 'u';
      return gx % 2 === 0 ? 'v' : gy < 3 ? 'K' : gy < 5 ? 'O' : 'R';
    }
    // The side's colour: a broad stripe down the plating.
    const sx = x - Math.round(w * 0.2);
    if (sx >= 0 && sx < 6 && y > 6) return sx < 2 ? 'T' : sx < 4 ? 'U' : 'V';
    const k = px + py * 0.5;
    return k < -0.75 ? 'A' : k < 0.15 ? 'B' : k < 0.7 ? 'C' : 'D';
  });
}

const LEG = raster('leg', 13, 15, (x, y) => {
  if (y >= 11) return x < 1 || (y === 11 && (x < 2 || x > 10)) ? '.' : y === 11 ? 's' : y < 14 ? 't' : 'v';
  if (y >= 5 && y <= 6) return x >= 2 && x <= 8 ? (x < 4 ? 'A' : x < 7 ? 'B' : 'D') : '.';
  return x >= 3 && x <= 7 ? (x < 5 ? 't' : x < 7 ? 'u' : 'v') : '.';
});
const LEG_UP = raster('leg_up', 13, 12, (x, y) => {
  if (y >= 8) return x < 1 || (y === 8 && (x < 2 || x > 10)) ? '.' : y === 8 ? 's' : y < 11 ? 't' : 'v';
  if (y >= 3 && y <= 4) return x >= 2 && x <= 8 ? (x < 4 ? 'A' : x < 7 ? 'B' : 'D') : '.';
  return x >= 3 && x <= 7 ? (x < 5 ? 't' : x < 7 ? 'u' : 'v') : '.';
});
const CHIMNEY = raster('chimney', 7, 13, (x, y) => {
  if (y < 3) return x < 2 ? 'A' : x < 5 ? 'B' : 'D';
  if (x === 0 || x === 6) return '.';
  return x < 2 ? 't' : x < 4 ? 'u' : 'v';
});
const HATCH = raster('hatch', 21, 5, (x, y) => {
  if ((y === 0 || y === 4) && (x < 2 || x > 18)) return '.';
  return y === 0 ? 'A' : y < 3 ? (x < 7 ? 'B' : 'C') : 'D';
});
const puff = (id: string, r: number) =>
  raster(id, r * 2 + 4, r * 2 + 1, (x, y) => {
    const dist = Math.min(Math.hypot(x - r, y - r), Math.hypot(x - r - 3, y - r + 1) * 1.15);
    return dist > r ? '.' : y < r * 0.8 ? 'z' : y < r * 1.4 ? 'p' : 'q';
  });
const FLASH = raster('flash', 11, 13, (x, y) => {
  const r = Math.hypot((x - 2) * 0.9, y - 6) + (Math.abs(y - 6) % 3) * 0.9;
  return r > 7 ? '.' : r < 3 ? 'K' : r < 5 ? 'O' : 'R';
});
const PLATE = raster('plate', 13, 9, (x, y) => {
  const r = Math.hypot((x - 6) / 6.5, (y - 8) / 8);
  return r > 1 ? '.' : y < 2 || x < 3 ? 's' : x < 9 ? 't' : 'u';
});
const SPIKE = raster('spike', 5, 7, (x, y) =>
  Math.abs(x - 2) * 3 > y ? '.' : x < 2 ? 's' : x === 2 ? 't' : 'u',
);

interface Pose {
  readonly x?: number;
  /** The body lowered over its feet. */
  readonly drop?: number;
  readonly arm?: Arm;
  readonly far?: Arm;
  /** Which leg is off the ground. */
  readonly step?: 'near' | 'far';
  readonly smoke?: 0 | 1 | 2;
  readonly head?: number;
  readonly fx?: readonly SpritePlacement[];
  readonly hold?: number;
  readonly flash?: boolean;
}

function machine(unit: string, look: Look): SpriteDef {
  const { w, h } = look;
  const X = 30;
  const ground = h + 44;
  const size = { w: X + w + 46, h: ground + 4 };
  const pose = (p: Pose = {}): SpriteFrame => {
    const x = X + (p.x ?? 0);
    const top = ground - 12 - h + (p.drop ?? 0);
    const sy = top + Math.round(h * 0.34);
    const dh = look.driver.rows.length;
    const smoke = p.smoke ?? 0;
    const leg = (k: 'near' | 'far', lx: number, ly: number): SpritePlacement =>
      p.step === k ? at('leg_up', lx + 2, ly - 3 + 1) : at('leg', lx, ly);
    const parts: SpritePlacement[] = [
      at(`arm_${p.far ?? 'rest'}`, x + w - 8 - ARM_C, sy - ARM_C - 1),
      at('chimney', x + 1, top - 8),
      ...(look.chimneys === 2 ? [at('chimney', x - 5, top - 4)] : []),
      ...(smoke === 1 ? [at('puff_s', x - 3, top - 15)] : []),
      ...(smoke === 2 ? [at('puff_l', x - 9, top - 19)] : []),
      leg('far', x + w - 14, ground - 16),
      leg('near', x + 2, ground - 15),
      at(look.driver.id, x + Math.round(w / 2) - 6 + (p.head ?? 0), top - dh),
      at('hatch', x + Math.round(w / 2) - 10, top - 1),
      at('boiler', x, top),
      at(`arm_${p.arm ?? 'rest'}`, x + 4 - ARM_C, sy - ARM_C),
      ...(look.plates ? [at('plate', x - 3, sy - 11)] : []),
      ...(look.plates === 'spiked' ? [at('spike', x - 1, sy - 16), at('spike', x + 5, sy - 16)] : []),
      ...(p.fx ?? []),
    ];
    return frame(parts, p.hold, p.flash);
  };
  /** Broken open: the boiler on the ground, its arm across it, no driver. */
  const wreck = (smoke: boolean, hold?: number): SpriteFrame =>
    frame(
      [
        at('chimney', X + 2, ground - h - 6),
        at('leg', X + w - 6, ground - 15),
        at('hatch', X + Math.round(w / 2) - 10, ground - h - 1),
        at('boiler', X, ground - h),
        at('arm_rest', X + 4 - ARM_C, ground - 14 - ARM_C - 10),
        ...(smoke ? [at('puff_l', X + 8, ground - h - 12)] : []),
      ],
      hold,
    );
  const hitY = ground - 12 - h + Math.round(h * 0.34);
  const fist = X + 4 + 33;
  const keys: Record<string, SpriteKey> = {
    ...tones('brass', 'ABCD'),
    ...tones('steel', 'stuv'),
    ...tones('ember', 'KOR'),
    ...tones('hairGrey', 'zpq'),
    ...tones('team', 'TUV'),
    ...tones(look.skin, 'klm'),
    ...tones(look.hair, 'hij'),
    a: { ramp: 'magic', tone: 0 },
    o: { ramp: 'outline', tone: 0 },
  };
  return {
    unit,
    keys,
    parts: [
      ...(Object.keys(ARMS) as Arm[]).map(arm),
      boiler(look),
      LEG,
      LEG_UP,
      CHIMNEY,
      HATCH,
      puff('puff_s', 3),
      puff('puff_l', 4),
      FLASH,
      PLATE,
      SPIKE,
      look.driver,
    ],
    size,
    anchor: { x: X + Math.round(w / 2), y: ground + 1 },
    anims: {
      idle: anim(
        [
          pose({ hold: 4 }),
          pose({ smoke: 1, hold: 3 }),
          pose({ drop: 1, smoke: 2, hold: 4 }),
          pose({ drop: 1, hold: 3 }),
          pose({ drop: 1, smoke: 1, hold: 3 }),
          pose({ smoke: 2, hold: 3 }),
        ],
        true,
      ),
      run: anim(
        [
          pose({ step: 'near', arm: 'back', far: 'fwd', smoke: 1 }),
          pose({ step: 'near', drop: -1, smoke: 2 }),
          pose({ drop: 1 }),
          pose({ step: 'far', arm: 'fwd', far: 'back', smoke: 1 }),
          pose({ step: 'far', drop: -1, smoke: 2 }),
          pose({ drop: 1 }),
        ],
        true,
      ),
      attack: anim(
        [
          pose(),
          pose({ arm: 'back', x: -1 }),
          pose({ arm: 'back', x: -2, drop: 1, smoke: 1, hold: 2 }),
          pose({ arm: 'fwd', x: 1 }),
          pose({ arm: 'punch', x: 3, smoke: 2, hold: 2 }),
          pose({ arm: 'punch', x: 2 }),
          pose({ arm: 'fwd' }),
          pose(),
        ],
        false,
        4,
      ),
      cast: anim(
        [
          pose({ arm: 'back', drop: 1 }),
          pose({ arm: 'back', x: -3, drop: 2, smoke: 1, hold: 2 }),
          pose({ arm: 'back', far: 'back', x: -3, drop: 2, smoke: 2, hold: 2 }),
          pose({ arm: 'punch', far: 'punch', x: 4, fx: [at('flash', fist + 6, hitY - 6)], hold: 3 }),
          pose({ arm: 'punch', far: 'punch', x: 3, smoke: 1 }),
          pose({ arm: 'fwd', smoke: 2 }),
          pose(),
        ],
        false,
        3,
      ),
      hit: anim(
        [
          pose({ x: -2, flash: true }),
          pose({ x: -3, head: -1 }),
          pose({ x: -2, smoke: 1 }),
          pose({ x: -1 }),
          pose({ x: -1 }),
          pose(),
        ],
        false,
      ),
      guard: anim(
        [
          pose({ arm: 'fwd' }),
          pose({ arm: 'up', far: 'up', drop: 1 }),
          pose({ arm: 'up', far: 'up', drop: 2, x: -1, hold: 3 }),
          pose({ arm: 'up', drop: 1 }),
          pose({ arm: 'fwd' }),
          pose(),
        ],
        false,
      ),
      death: anim(
        [
          pose({ x: -2, drop: 1, smoke: 1 }),
          pose({ x: -3, drop: 3, smoke: 2, fx: [at('flash', X + 8, hitY)] }),
          wreck(true),
          wreck(false),
          wreck(true, 2),
          wreck(false, 6),
        ],
        false,
      ),
      dodge: anim(
        [
          pose(),
          pose({ x: -2, step: 'near' }),
          pose({ x: -4 }),
          pose({ x: -4 }),
          pose({ x: -2, step: 'far' }),
          pose(),
        ],
        false,
      ),
      victory: anim(
        [
          pose(),
          pose({ arm: 'up', smoke: 1 }),
          pose({ arm: 'up', far: 'up', drop: -1, smoke: 2, hold: 3 }),
          pose({ arm: 'up', drop: 1, smoke: 1 }),
          pose({ arm: 'up', far: 'up', drop: -1, smoke: 2, hold: 3 }),
          pose({ hold: 2 }),
        ],
        false,
      ),
      stunned: anim(
        [0, 1, 1, 0, -1, -1].map((dx) => pose({ drop: 2, head: dx, smoke: dx === 0 ? 1 : 0, hold: 3 })),
        true,
      ),
    },
  };
}

/** The drivers, facing right, from the chest up. */
const YOUNG = part(
  'driver',
  `
  ...hhhhhh....
  ..hhhihhhhh..
  .hhihhhhhhhh.
  .uuuuuuuuuuu.
  .hiutaautaau.
  .hiuttuuttuk.
  .hhkkllllkmm.
  .hhhhhhhhhh..
  .ihhhhmmhhhh.
  ..ihhhhhhhh..
  ..iihhhhhi...
  ...jiihii....
  `,
);
const LORD = part(
  'driver',
  `
  .....A.......
  ....sss......
  ..ssttttu....
  .ssttttttuu..
  .stttttttuuu.
  .BBBBBBBBBBC.
  .hhklllolol..
  .hhkklllllmm.
  .hhhhhhhhhh..
  .ihhhhmmhhhh.
  .iihhhhhhhh..
  ..iihhhhhi...
  `,
);
const ANCIENT = part(
  'driver',
  `
  .A...A...A...
  .AB.ABB.ABC..
  .ABBBBBBBCC..
  .BOBBOBBOCC..
  .CCCCCCCCCD..
  .hhklllolol..
  .hhkklllllmm.
  hhhhhhhhhhh..
  hhhhhhmmhhhh.
  ihhhihhhihhh.
  .ihhihhhihhi.
  .iihhihhhii..
  `,
);

export const steamKnight = machine('steam_knight', {
  w: 27,
  h: 24,
  chimneys: 1,
  driver: YOUNG,
  hair: 'hairBrown',
  skin: 'skinLight',
});
export const steamLord = machine('steam_lord', {
  w: 29,
  h: 25,
  chimneys: 2,
  plates: 'plain',
  driver: LORD,
  hair: 'rust',
  skin: 'skinTan',
});
export const ironJuggernaut = machine('iron_juggernaut', {
  w: 32,
  h: 27,
  chimneys: 2,
  plates: 'spiked',
  driver: ANCIENT,
  hair: 'hairGrey',
  skin: 'skinTan',
});
