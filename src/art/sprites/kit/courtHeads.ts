/**
 * Heads, crowns and carving of the Chess Court (spec 0158): faces as grids, the rest drawn as shapes.
 * k l m skin, h i j hair, F eyes, P Q R S the piece's own colour, 0 % & @ the other side's, T U V the side's colour,
 * W z d linen, Y G H 8 gold, I J K dark steel, r q u crimson, 1 2 3 fire.
 */
import { part } from '../build';
import { panel } from './hourHeads';
import { lerp, type Ink, type Pt, type Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type CourtFace =
  | 'recruit'
  | 'veteran'
  | 'ironball'
  | 'doorman'
  | 'watchman'
  | 'none'
  | 'dashing'
  | 'questing'
  | 'blackhelm'
  | 'mild'
  | 'severe'
  | 'cardinal'
  | 'lady'
  | 'duellist'
  | 'queen'
  | 'princeling'
  | 'regent'
  | 'king';
export const COURT_FACES: Readonly<Record<CourtFace, readonly string[]>> = {
  /** The helmet is one size too large. So is the war. */
  recruit: art(`
    ...PPPPQQ...
    ..PPPPPQQQ..
    .PWPPPPQQQR.
    .PWPPPPQQQR.
    .PPPPPQQQRR.
    .GGGGGGGGGH.
    .kWFkkkWFlm.
    .kkkkklkklm.
    ..kkkFFklm..
    ...kkkklm...
    ....llm.....
  `),
  veteran: art(`
    ...PPPPQQ...
    ..PWPPPQQQ..
    .PWPPPSQQQR.
    .PPPPSPQQRR.
    .GGGGGGGGGH.
    .kjjkkkjjlm.
    .kWFkkrWFlm.
    .kkkkrkkklm.
    .hhhhhhhhhi.
    hh.kFFFkl.hi
    ....llmm....
  `),
  ironball: art(`
    ...IIIIJJ...
    ..IWIIIJJJ..
    .IWWIIIJJJK.
    .IWIIIIJJJK.
    .YYYYYYYYGH.
    .FFFFFFFFFF.
    .FF1FFFF1FF.
    .YYYYYYYYGH.
    .IIIIIJJJKK.
    ..IIIIJJKK..
    ...IIIJKK...
  `),
  doorman: art(`
    ..PPPPPQQR..
    .PPPPPPQQRR.
    .PPPPPPQQRR.
    .kjjjkjjjlm.
    .kkFkkkFklm.
    .kkkkkkkklm.
    .kmkklmmkmm.
    .jjjjjjjjjj.
    .jjkFFFkljj.
    .jjjjjjjjjj.
    ..jjjjjjjj..
  `),
  /** There is somebody up there. */
  watchman: art(`
    ..PPPPPQQR..
    .PPPPPPQQRR.
    .FFFFFFFFFF.
    .FkkkkkkklF.
    .FkWFkkWFlF.
    .FkkkkllklF.
    .FhhhhhhhiF.
    .FhhFFFhhiF.
    .FhhhhhhiiF.
    ............
    ............
  `),
  none: ['.'],
  dashing: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkkjjm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .kkkkklmklm.
    .kjjjkjjjlm.
    ..kkFFFklm..
    ...kjjklm...
    ....jjm.....
  `),
  questing: art(`
    ..PPPPPQQR..
    .PPPPPPQQRR.
    .PPkkkkkQRR.
    .PkjjkjjlQR.
    .PkWFkWFlQR.
    .PkkkkkklQR.
    .PkkklmklQR.
    .PPkFFklQRR.
    ..PPkklQRR..
    ...PPQQRR...
    ....PQR.....
  `),
  blackhelm: art(`
    ..PPPPPQQR..
    .PPWPPPQQRR.
    .PWPPPPQQRR.
    .PPPPGPPQQR.
    .FFFFGFFFFF.
    .F12FGF12FF.
    .PPFFGFFQRR.
    .PFPFGFQFRR.
    .PPFPGQFQRR.
    ..PPPGQQRR..
    ....PGQR....
  `),
  mild: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .khhkkkhhlm.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .krkkkkkrlm.
    .kkkkklmklm.
    .kkkkkkkklm.
    ..kFkkkFlm..
    ...kFFFlm...
    ....llm.....
  `),
  severe: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .hhkkkkkhhm.
    .khhkkkhhlm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .kmkkllkmmm.
    .kmkkkkkmlm.
    ..khhhhhlm..
    ...hFFFhi...
    ....hhhi....
  `),
  cardinal: art(`
    .kkkkkkkkll.
    .kkkkkkkkll.
    .hhhkkkhhhm.
    .kkkkkkkklm.
    .kYFkkkYFlm.
    .krkkkkkrlm.
    .hhhhklhhhi.
    hhhhhhhhhhhi
    .hhhFFFhhii.
    ..hhhhhhii..
    ...hhhhii...
  `),
  lady: art(`
    ..kkkkkkkl..
    .hkkkkkkkhi.
    .hkkkkkkkhi.
    .hjjkkkjjhi.
    .kFFkkkFFlm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .kkkklkkklm.
    ..kkrrkklm..
    ...kkkklm...
    ....llm.....
  `),
  /** She has already seen how this ends. */
  duellist: art(`
    ..hhhkkkkl..
    .hhhhkkkkll.
    .hhhkkkkklm.
    .hjjkkkjjjm.
    .kFFkkkFFlm.
    .kYFkkkYFlm.
    .kkkkkkkklm.
    .kkkkklkklm.
    ..kkkrrklm..
    ...kkkklm...
    ....llm.....
  `),
  queen: art(`
    ..WWWWWWWz..
    .WWWWWWWWzz.
    .WWWWWWWWzz.
    .WGGWWWGGzd.
    .WFFWWWFFzd.
    .WYFWWWYFzd.
    .WWWWWWWWzd.
    .WrWWWzWrzd.
    ..WWWrrWzd..
    ...WWWWzd...
    ....zzd.....
  `),
  princeling: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kkkkkkkklm.
    .kWFkkkWFlm.
    .krkkkkkrlm.
    .kkkkllkklm.
    ..kkkkFklm..
    ...kkFklm...
    ....llm.....
  `),
  /** Holding it for somebody. He forgets who. */
  regent: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjjkjjjlm.
    .kWFkkkWFlm.
    .kmkkkkkmlm.
    .kmkkklmkmm.
    .kjjjjjjjlm.
    .kjkFFFkjlm.
    ..kkjjjklm..
    ...ljjjm....
  `),
  king: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .hhhkkkhhhm.
    .hkkkkkkkhm.
    .kFFkkkFFlm.
    .krkkkkkrlm.
    .hhhhklhhhi.
    hhhhhhhhhhhi
    hhhhFFFhhhii
    hhhhhhhhhhii
    .hhhhhhhhii.
  `),
};

export type CourtGear =
  | 'bare'
  | 'crownatop'
  | 'crenels'
  | 'feather'
  | 'horsecrest'
  | 'blackplume'
  | 'roundmitre'
  | 'highmitre'
  | 'galero'
  | 'coronet'
  | 'sweptbun'
  | 'greatcrown'
  | 'bigcrown'
  | 'circlet'
  | 'crosscrown';

const OWN: Tones = ['P', 'Q', 'R'];
const OTHER: Tones = ['0', '%', '&'];
const TEAM: Tones = ['T', 'U', 'V'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const HAIR: Tones = ['h', 'i', 'j'];
const RED: Tones = ['r', 'q', 'u'];
const LINEN: Tones = ['W', 'z', 'd'];

/** Something off a lathe: round, polished, a shine down its lit side. `half` is its half width at 0 to 1. */
export function turned(
  ink: Ink,
  x: number,
  top: number,
  bottom: number,
  half: (t: number) => number,
  [a, b, c, d]: readonly [string, string, string, string],
): void {
  const rows = Math.max(1, Math.round(bottom - top));
  for (let j = 0; j <= rows; j++) {
    const w = half(j / rows);
    for (let i = Math.round(-w); i <= Math.round(w - 0.6); i++) {
      const u = i / Math.max(1, w);
      ink.set(
        x + i,
        top + j,
        w > 3 && Math.abs(u + 0.5) < 0.14 ? 'W' : u < -0.15 ? a : u < 0.35 ? b : u < 0.75 ? c : d,
      );
    }
  }
}
/** Lays the board over whatever is drawn in `on`: every other square turns to `to`, tone for tone. */
export function checkered(
  ink: Ink,
  [x0, x1]: Pt,
  [y0, y1]: Pt,
  on: string,
  to: string,
  size: number,
  slip = 0,
): void {
  for (let y = Math.round(y0); y <= y1; y++)
    for (let x = Math.round(x0); x <= x1; x++) {
      const i = on.indexOf(ink.get(x, y) || '!');
      if (i >= 0 && (Math.floor((x + slip + 400) / size) + Math.floor((y - Math.round(y0)) / size)) % 2)
        ink.set(x, y, to.charAt(i));
    }
}
/** A carved horse's head and neck, facing right, its neck's foot at `x, y` and `size` its height. */
export function horseHead(ink: Ink, [x, y]: Pt, size: number, tilt: number, eye: Tones, mane: Tones): void {
  const at = (u: number, v: number): Pt => {
    const [a, b] = [u * size, v * size];
    return [x + a * Math.cos(tilt) - b * Math.sin(tilt), y + a * Math.sin(tilt) + b * Math.cos(tilt)];
  };
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const root = at(-0.34 + Math.sin(u * 2.4) * -0.02 + u * 0.3, -0.12 - u * 0.68);
    const tip = at(-0.52 - Math.sin(u * 3) * 0.1 + u * 0.32, -0.12 - u * 0.78);
    ink.leaf(root, tip, Math.max(1.6, size * 0.085), mane);
  }
  panel(
    ink,
    [
      at(-0.36, 0),
      at(-0.42, -0.32),
      at(-0.32, -0.62),
      at(-0.1, -0.84),
      at(-0.06, -1),
      at(0.05, -0.86),
      at(0.2, -0.78),
      at(0.44, -0.54),
      at(0.5, -0.42),
      at(0.42, -0.33),
      at(0.24, -0.38),
      at(0.1, -0.44),
      at(0.12, -0.32),
      at(0.32, -0.12),
      at(0.34, 0),
    ],
    (px, py) => {
      const u = ((px - x) * Math.cos(tilt) + (py - y) * Math.sin(tilt)) / size;
      const v = (-(px - x) * Math.sin(tilt) + (py - y) * Math.cos(tilt)) / size;
      const edge = u + v * 0.34;
      return edge < -0.36
        ? 'P'
        : Math.abs(edge + 0.3) < 0.03
          ? 'W'
          : v < -0.66 && u < 0.2
            ? 'P'
            : edge < -0.14
              ? 'P'
              : edge < 0.04
                ? 'Q'
                : edge < 0.2
                  ? 'R'
                  : v < -0.45
                    ? 'Q'
                    : 'S';
    },
  );
  const e = at(0.1, -0.68);
  ink.blob(e[0], e[1], Math.max(1, size * 0.045), Math.max(1, size * 0.045), eye);
  const n = at(0.42, -0.46);
  ink.set(n[0], n[1], 'F');
  const [a, b] = [at(0.46, -0.37), at(0.3, -0.42)];
  ink.limb(a, b, 0.4, ['F', 'F', 'F']);
}
/** Battlements: teeth along a top edge. */
export function crenels(
  ink: Ink,
  x0: number,
  x1: number,
  y: number,
  high: number,
  wide: number,
  tones: Tones,
): void {
  const n = Math.max(2, Math.round((x1 - x0 + wide * 0.8) / (wide * 1.8)));
  for (let i = 0; i < n; i++) {
    const l = lerp(x0, x1 - wide, i / (n - 1));
    ink.form(y - high, y, () => [l, l + wide - 1], tones);
  }
}
const crown = (
  ink: Ink,
  m: number,
  y: number,
  half: number,
  high: number,
  points: number,
  wave = 0,
  tones: Tones = GOLD,
): void => {
  ink.form(y - 2, y + 0.6, () => [m - half, m + half], tones);
  for (let i = 0; i < points; i++) {
    const u = points === 1 ? 0 : (i / (points - 1)) * 2 - 1;
    const tip: Pt = [m + u * half * 1.3, y - high + Math.abs(u) * high * 0.24 + Math.sin(wave + i) * 0.2];
    ink.leaf([m + u * half * 0.92, y], tip, 1.6, tones);
    ink.blob(tip[0], tip[1] - 0.6, 1.1, 1.1, high > 7 ? LINEN : tones);
  }
  for (const u of [-0.55, 0, 0.55]) ink.set(m + u * half, y - 0.6, u ? 'U' : 'r');
};

export function gearBehind(ink: Ink, g: CourtGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'feather' || g === 'circlet') ink.blob(m - 0.6, y + 4, 6.8, 5.8, HAIR);
  else if (g === 'bigcrown') ink.blob(m, y + 4, 7, 6, HAIR);
  else if (g === 'blackplume')
    for (const [ox, oy] of [
      [-13, 9],
      [-15, 3],
      [-11, -3],
    ] as const)
      ink.leaf([m - 1, y - 1], [m + ox + drift, y + oy + drift], 3.2, RED);
  else if (g === 'coronet') {
    ink.blob(m - 0.8, y + 4, 7.2, 6.4, HAIR);
    ink.leaf([m - 4, y + 2], [m - 13 + drift * 1.4, y + 17], 4, HAIR);
    ink.blob(m - 6, y + 4, 1.8, 1.8, TEAM);
  } else if (g === 'sweptbun') {
    ink.blob(m - 1, y + 3.6, 7.2, 6.4, HAIR);
    ink.blob(m - 7, y - 0.6, 3.8, 3.6, HAIR);
    ink.limb([m - 12, y - 4], [m - 2, y + 2], 0.5, GOLD);
  } else if (g === 'greatcrown') {
    // A collar like a hand of cards.
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.06 + (i / 8) * 0.88);
      ink.leaf(
        [m, y + 13],
        [m + Math.cos(a) * 17, y + 12 - Math.sin(a) * 15 + Math.sin(wave + i) * 0.3],
        4,
        i % 2 ? OTHER : GOLD,
      );
    }
    ink.blob(m - 0.6, y + 4, 7.4, 6.8, HAIR);
    for (const s of [-1, 1]) ink.leaf([m + s * 5, y + 4], [m + s * 8.4 + drift * 0.6, y + 16], 3, HAIR);
  } else if (g === 'crosscrown') ink.blob(m, y + 5, 7.8, 7, HAIR);
}

export function gearOver(ink: Ink, g: CourtGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'crownatop') {
    // It was in the pack all along.
    crown(ink, m + 0.4, y + 0.6, 4.6, 6, 5, wave);
  } else if (g === 'crenels') {
    ink.form(y - 3, y + 1.4, () => [x - 0.6, x + 11.4], OWN);
    crenels(ink, x - 1.4, x + 12, y - 3, 3.4, 3, OWN);
    ink.limb([x - 0.8, y + 1.2], [x + 11.6, y + 1.2], 0.6, GOLD);
  } else if (g === 'feather') {
    ink.form(y - 4, y, (t) => [m - 4.4 - t * 2.4, m + 3 + t * 3.4], OWN);
    ink.limb([x - 3, y + 0.4], [x + 13.6, y - 0.4], 1.1, OTHER);
    ink.leaf([m + 3, y - 2], [m - 11 + drift, y - 9 + drift * 0.6], 3.4, TEAM);
    ink.blob(m + 3, y - 1.8, 1.4, 1.4, GOLD);
  } else if (g === 'horsecrest') {
    for (let i = 0; i < 5; i++)
      ink.leaf([m - 4 + i * 1.4, y + 1 - i * 0.4], [m - 11 + i * 2.6 + drift, y - 1 - i * 2], 2, OTHER);
    for (const s of [-1, 1]) ink.leaf([m + s * 3 + 1, y + 1], [m + s * 4 + 1, y - 5], 1.7, OWN);
  } else if (g === 'blackplume') {
    for (const s of [-1, 1]) ink.leaf([m + s * 3.6, y + 1.6], [m + s * 6.6, y - 8], 2, OWN);
    ink.limb([m, y - 0.6], [m, y + 1.6], 1.3, GOLD);
  } else if (g === 'roundmitre' || g === 'highmitre') {
    const high = g === 'roundmitre' ? 11 : 17;
    turned(ink, Math.round(m), y - high, y + 1, (t) => 1 + Math.sin(Math.min(1, t * 1.15) * 1.75) * 5.6, [
      'P',
      'P',
      'Q',
      'R',
    ]);
    // The cut. Everybody asks, and nobody is told.
    ink.limb([m + 0.6, y - high * 0.42], [m + 5.8, y - high * 0.42 - 4.6], 0.8, ['F', 'F', 'F']);
    ink.blob(m, y - high - 0.8, 1.7, 1.7, GOLD);
    ink.limb([x, y + 0.8], [x + 11.4, y + 0.8], 1, g === 'roundmitre' ? TEAM : GOLD);
    if (g === 'highmitre') {
      ink.limb([m - 4.6, y - 4], [m + 4.6, y - 4], 0.7, GOLD);
      for (const s of [-1, 1]) ink.leaf([m + s * 5.6, y + 1], [m + s * 7.4 + drift * 0.6, y + 13], 1.8, TEAM);
    }
  } else if (g === 'galero') {
    turned(ink, Math.round(m), y - 7, y, (t) => 3.6 + t * 2, ['r', 'r', 'q', 'u']);
    ink.blob(m, y - 0.4, 14, 2.4, RED);
    ink.limb([m - 5.4, y - 2.6], [m + 5, y - 2.6], 0.7, GOLD);
    ink.blob(m, y - 7.8, 1.6, 1.5, GOLD);
    for (const s of [-1, 1]) {
      ink.limb([m + s * 11, y + 1], [m + s * 11.6 + drift * 0.6, y + 9], 0.5, RED);
      for (const [o, r] of [
        [9, 1.4],
        [12, 1.7],
      ] as const)
        ink.blob(m + s * 11.6 + drift * 0.6, y + o, r, r, RED);
    }
  } else if (g === 'coronet') {
    ink.form(y - 1.4, y + 2, (t) => [m - 4 - t * 2.4, m + 3.4 + t * 2.4], HAIR);
    crown(ink, m, y + 0.4, 5, 5, 5, wave);
  } else if (g === 'sweptbun') {
    ink.form(y - 2, y + 1.6, (t) => [m - 4 - t * 2.4, m + 3 + t * 2.4], HAIR);
    crown(ink, m + 0.6, y - 0.4, 3.8, 4.4, 3, wave, FAR_GOLD);
  } else if (g === 'greatcrown') {
    ink.form(y - 1.6, y + 1.6, (t) => [m - 4 - t * 2.4, m + 3.4 + t * 2.4], HAIR);
    crown(ink, m, y, 5.6, 11, 7, wave);
    ink.blob(m, y - 13.4, 1.8, 1.8, GOLD);
  } else if (g === 'bigcrown') {
    // To be grown into.
    for (const [o, ex] of [
      [-4, -5.6],
      [-1, -2],
      [2, 2.6],
      [5, 5.4],
    ] as const)
      ink.leaf([m + o, y], [m + ex, y + 4], 2, HAIR);
    crown(ink, m + 1, y + 1.4 + Math.round(drift) * 0.4, 7.4, 8, 5, wave);
  } else if (g === 'circlet') {
    ink.form(y - 2.6, y + 1.4, (t) => [m - 3.6 - t * 2.8, m + 3 + t * 2.8], HAIR);
    ink.limb([x + 0.2, y + 1.2], [x + 11, y + 1.2], 0.7, GOLD);
    ink.blob(m, y + 0.8, 1.3, 1.4, RED);
  } else if (g === 'crosscrown') {
    crown(ink, m, y + 1, 6.6, 6, 5, wave);
    turned(ink, Math.round(m), y - 7, y - 1, (t) => 2 + t * 4, ['r', 'r', 'q', 'u']);
    ink.limb([m, y - 7], [m, y - 1], 0.9, GOLD);
    ink.limb([m, y - 15], [m, y - 8], 1.1, GOLD);
    ink.limb([m - 3.4, y - 12], [m + 3.4, y - 12], 1.1, GOLD);
    ink.limb([m - 6.4, y], [m + 6.4, y], 1.2, GOLD);
  }
}
