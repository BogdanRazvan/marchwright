/**
 * What a unit shoots, as pixel art (spec 0167): one art pixel per sprite pixel, pointing right. Every
 * ranged unit has its own in `index.ts`, drawn by hand or put together from the brushes here.
 */

/** One palette for every shot, so a row of letters reads the same in every file. */
export const SHOT_PALETTE: Readonly<Record<string, string>> = {
  k: '#1d1612', K: '#3a3440', W: '#ffffff', w: '#e9e2cf', v: '#b9ab92', // ink, charcoal, white, bone
  s: '#8a5a2e', S: '#5e3a1e', t: '#b98a50', // wood
  h: '#9aa3ad', H: '#e6ecf2', d: '#5a626e', // steel
  y: '#ffd95e', Y: '#fff3b0', o: '#c98a2a', // gold
  r: '#d8432f', R: '#ff8a6a', m: '#8a1f2a', // red
  f: '#ff8a2a', F: '#ffc24a', // fire
  g: '#5fae4a', G: '#a8e06a', e: '#2f6a34', // green
  b: '#4a7fd0', B: '#9fd0ff', n: '#27406e', // blue
  p: '#8a5fc8', P: '#c9a6ff', q: '#4a2f78', // purple
  c: '#4fd0c4', C: '#b6fff0', z: '#1f7a78', // teal
  i: '#d86aa8', I: '#ffc0e0', // pink
  a: '#d8b878', A: '#f6e4b0', u: '#a07a40', // sand
}; // prettier-ignore

/** How it travels: along its flight, whirling, rocking like paper, or always upright. */
export type Fly = 'point' | 'spin' | 'sway' | 'upright';
export type Rows = readonly string[];

export interface ShotArt {
  readonly frames: readonly Rows[];
  readonly fly: Fly;
  /** Height of its arc in world units: at the least, more per unit flown, at the most. */
  readonly arc: readonly [number, number, number];
  /** Turns a second when it spins. */
  readonly spin: number;
  /** Letters of the palette: the streak behind it, the motes it sheds, and what it bursts into. */
  readonly trail: string | null;
  readonly motes: string | null;
  readonly burst: string;
  /** Made of light: no dark outline is traced round it. */
  readonly bare: boolean;
  /** Screen size of one of its pixels, against a sprite's: 2 for an ability's prop. */
  readonly size: number;
  /** Its own colours, when they are not the palette's (a spell's orb takes the spell's). */
  readonly palette?: Readonly<Record<string, string>>;
}

type Extra = Partial<Omit<ShotArt, 'frames'>>;

const FLAT = [0, 0.03, 0.25] as const;
const LOFT = [0.12, 0.07, 0.6] as const;
const LOB = [0.3, 0.14, 1.3] as const;
export const HIGH = [0.6, 0.28, 2.4] as const;

const base: Omit<ShotArt, 'frames'> = {
  fly: 'point',
  arc: FLAT,
  spin: 3,
  trail: null,
  motes: null,
  burst: 'Ww',
  bare: false,
  size: 1,
};

const lines = (block: string): string[] => {
  const rows = block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.'));
};

/** A drawing, or several shown in turn. */
export function drawn(blocks: string | readonly string[], o: Extra = {}): ShotArt {
  const frames = (typeof blocks === 'string' ? [blocks] : blocks).map(lines);
  // A small thing is shown half as big again, or it is lost between two fighters.
  const small = Math.max(frames[0]?.length ?? 0, frames[0]?.[0]?.length ?? 0) <= 10;
  return { ...base, size: small ? 1.5 : 1, ...o, frames };
}
/** A drawing that whirls in a short lob. */
export const hurled = (block: string, o: Extra = {}): ShotArt =>
  drawn(block, { fly: 'spin', arc: LOFT, trail: 'w', ...o });
/** A drawing tossed high, turning slowly. */
export const tossed = (block: string, o: Extra = {}): ShotArt =>
  drawn(block, { fly: 'spin', arc: LOB, spin: 1.4, ...o });

/** Arrow heads, drawn to be set on the end of a shaft: `H` lit, `h` body, `x` the unit's own accent. */
const HEADS = {
  leaf: ['hh..', 'hHh.', 'hHHH', 'hHh.', 'hh..'],
  bodkin: ['.....', 'hh...', 'hHHHH', 'hh...', '.....'],
  broad: ['h....', 'Hh...', 'HHhh.', 'xHHHH', 'HHhh.', 'Hh...', 'h....'],
  barbed: ['h.....', '.hh...', '..Hhh.', 'hhHHHH', '..Hhh.', '.hh...', 'h.....'],
  fork: ['..hhH', '.hh..', 'hx...', '.hh..', '..hhH'],
  crescent: ['.hhH.', 'hh.hH', 'x....', 'hh.hH', '.hhH.'],
  star: ['..H..', '..x..', 'HxHxH', '..x..', '..H..'],
  thorn: ['.x....', 'hh....', 'hHhhH.', 'hhhHHH', '.hh...', '..x...'],
  skull: ['.wwww.', 'wwwwww', 'wkwkww', 'wwwwww', '.wkwk.'],
  flame: ['.xf...', 'xfFf..', 'fFYYFf', 'xfFYf.', '.xff..'],
  eye: ['.hhh..', 'hWWWh.', 'WWxkWh', 'hWWWh.', '.hhh..'],
  drill: ['.h.h...', 'hHhHh..', 'xhHhHhH', 'hHhHh..', '.h.h...'],
  shard: ['.HH...', 'xHHHh.', 'xxHHHH', '.xHHh.', '..xx..'],
  moon: ['..HHH.', '.HHx..', 'HHx...', '.HHx..', '..HHH.'],
  hand: ['..h....', '.xhh...', 'xxhhhhH', '.xhh...', '..h....'],
  leafed: ['.gG....', 'gGhh...', '.xhHHHH', 'gGhh...', '.gG....'],
  wolf: ['h.h...', 'HhHhh.', 'HxHHHH', 'HHHhkh', '.hh...'],
  sun: ['..x..x.', '.xHHx..', 'x.HHHHx', '.xHHx..', '..x..x.'],
} as const;
/** Fletchings, set on the other end: `f` lit, `g` shaded. */
const TAILS = {
  plain: ['ff...', '.ff..', '..sss', '.gg..', 'gg...'],
  short: ['fff.', '.sss', 'ggg.'],
  long: ['fff....', '.fff...', '..fssss', '.ggg...', 'ggg....'],
  ragged: ['f.f..', '.f.f.', '..sss', '.g.g.', 'g....'],
  split: ['ff.ff..', '.ff.ff.', '..sssss', '.gg.gg.', 'gg.gg..'],
  band: ['ffff', 'fsss', 'gggg'],
  butt: ['.f.', 'fss', '.g.'],
  streamer: ['f..f...', '.ff.ff.', 'f..ssss', '.gg.gg.', 'g..g...'],
  bare: ['..', 'ss', '..'],
} as const;

export interface ArrowKit {
  readonly head: keyof typeof HEADS;
  readonly tail: keyof typeof TAILS;
  /** Length of shaft between them. */
  readonly len: number;
  /** Letters: shaft; head body, lit and accent; feathers lit and shaded. */
  readonly shaft: string;
  readonly tip: string;
  readonly feather: string;
  /** Letter of a binding round the shaft, every fourth pixel. */
  readonly wrap?: string;
}

/** An arrow, bolt, spear or dart put together from a tail, a shaft and a head. */
export function arrow(k: ArrowKit, o: Extra = {}): ShotArt {
  const [h, H, x] = [k.tip[0], k.tip[1], k.tip[2] ?? k.tip[0]] as string[];
  const [f, g] = [k.feather[0], k.feather[1] ?? k.feather[0]] as string[];
  const swap = (rows: Rows, map: Readonly<Record<string, string | undefined>>): string[] =>
    rows.map((r) => [...r].map((c) => map[c] ?? c).join(''));
  const own = k.head === 'flame' || k.head === 'skull';
  const head = swap(HEADS[k.head], own ? { x } : { h, H, x });
  const tail = swap(TAILS[k.tail], { f, g, s: k.shaft[0] });
  const tall = Math.max(head.length, tail.length);
  const pad = (rows: Rows): string[] => {
    const w = rows[0]?.length ?? 0;
    const over = Math.floor((tall - rows.length) / 2);
    return Array.from({ length: tall }, (_, y) => rows[y - over] ?? '.'.repeat(w));
  };
  const mid = Math.floor(tall / 2);
  const shaft = Array.from({ length: tall }, (_, y) =>
    y === mid
      ? Array.from({ length: k.len }, (_, x) =>
          k.wrap && x % 4 === 1 ? k.wrap : k.shaft[x % k.shaft.length],
        ).join('')
      : '.'.repeat(k.len),
  );
  const [a, c] = [pad(tail), pad(head)];
  return {
    ...base,
    arc: LOFT,
    trail: 'w',
    burst: `${H}${h}${k.shaft[0]}`,
    ...o,
    frames: [shaft.map((r, y) => `${a[y]}${r}${c[y]}`)],
  };
}

export interface CometKit {
  /** Radius of its body. */
  readonly r: number;
  /** Four letters, rim to heart. */
  readonly ramp: string;
  readonly tail: 'flame' | 'puffs' | 'sparks' | 'ribbon' | 'wake' | 'none';
  readonly len: number;
  /** A small drawing at its heart. */
  readonly sign?: string;
  /** Letter of a ring round it. */
  readonly ring?: string;
}

/** A ball of something with a tail that flickers behind it, in three frames. */
export function comet(k: CometKit, o: Extra = {}): ShotArt {
  const { r } = k;
  const [rim, mid, lit, heart] = [...k.ramp] as [string, string, string, string];
  const sign = k.sign ? lines(k.sign) : [];
  const edge = k.ring ? r + 2 : r;
  const h = edge * 2 + 1;
  const w = k.len + edge * 2 + 1;
  const cx = w - edge - 1;
  const frames = [0, 1, 2].map((n) => {
    const g = Array.from({ length: h }, () => new Array<string>(w).fill('.'));
    const put = (x: number, y: number, ch: string): void => {
      const [px, py] = [Math.round(x), Math.round(y)];
      if (px >= 0 && py >= 0 && px < w && py < h) (g[py] as string[])[px] = ch;
    };
    for (let i = 1; i <= k.len; i++) {
      const t = i / k.len;
      const x = cx - r * 0.6 - i;
      const sway = Math.sin(i * 0.9 + n * 2.1);
      if (k.tail === 'flame') {
        const half = (r - 0.4) * (1 - t) + sway * 0.6 * (1 - t);
        for (let y = -half; y <= half; y += 0.5)
          put(
            x,
            edge + y + sway * 0.4 * t,
            t < 0.35 ? (Math.abs(y) < half * 0.5 ? lit : mid) : t < 0.7 ? mid : rim,
          );
      } else if (k.tail === 'wake') {
        put(x, edge - r * (1 - t * 0.8), t < 0.6 ? mid : rim);
        put(x, edge + r * (1 - t * 0.8), t < 0.6 ? mid : rim);
        if ((i + n) % 3) put(x, edge, t < 0.5 ? lit : mid);
      } else if (k.tail === 'puffs') {
        const beat = (i + n * 2) % 6;
        const puff = Math.round((r * 0.7 * (1 - t) + 0.6) * (beat < 3 ? 1 : 0.4));
        if (beat < 4)
          for (let y = -puff; y <= puff; y++) put(x, edge + y + sway * 0.6, Math.abs(y) === puff ? rim : mid);
      } else if (k.tail === 'sparks') {
        if ((i + n) % 3 === 0) put(x, edge + sway * r * 0.8, t < 0.5 ? lit : mid);
        if ((i + n) % 4 === 1) put(x, edge - sway * r * 0.6, mid);
      } else if (k.tail === 'ribbon') {
        put(x, edge + Math.sin(i * 0.8 + n * 2.1) * r * 0.75, t < 0.5 ? lit : mid);
        put(x, edge - Math.sin(i * 0.8 + n * 2.1) * r * 0.75, t < 0.6 ? mid : rim);
      }
    }
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 0.35) continue;
        const l = Math.hypot(x + r * 0.25, y + r * 0.3);
        put(cx + x, edge + y, d > r - 0.6 ? rim : l < r * 0.35 ? heart : l < r * 0.72 ? lit : mid);
      }
    if (k.ring)
      for (let a = 0; a < 48; a++) {
        const t = (a / 48) * Math.PI * 2;
        const [x, y] = [Math.cos(t) * (r + 2), Math.sin(t) * (r + 2) * 0.42];
        const tilt = -0.5 + n * 0.25;
        // The far half passes behind the ball.
        const [rx, ry] = [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)];
        if (y > 0 || Math.hypot(rx, ry) > r + 0.4) put(cx + rx, edge + ry, k.ring);
      }
    sign.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch !== '.') put(cx - Math.floor(row.length / 2) + x, edge - Math.floor(sign.length / 2) + y, ch);
      }),
    );
    return g.map((row) => row.join(''));
  });
  return { ...base, bare: true, trail: lit, motes: mid, burst: `${heart}${lit}${mid}`, ...o, frames };
}
