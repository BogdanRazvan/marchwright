/**
 * Heads, clocks and wings of the Hourglass Monks (spec 0157): faces as grids, the rest drawn as shapes.
 * k l m skin, h i j hair, F eyes, P Q R S ochre, T U V the side's colour, W z d D linen, Y G H 8 gold, I J K dark
 * steel, w x y wood, A B C umber, 4 9 g p stone, 0 % & glass, 1 2 3 fire, a b sand.
 */
import { part } from '../build';
import { lerp, type Ink, type Pt, type Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type HourFace =
  | 'guard'
  | 'casement'
  | 'greybeard'
  | 'scribbling'
  | 'blind'
  | 'foreseeing'
  | 'novice'
  | 'patient'
  | 'abbot'
  | 'masked'
  | 'dusty'
  | 'burning'
  | 'squinting'
  | 'sunburnt'
  | 'noonface'
  | 'small'
  | 'ancient'
  | 'both'
  | 'shade';
export const HOUR_FACES: Readonly<Record<HourFace, readonly string[]>> = {
  guard: art(`
    ..YYYYYYGG..
    .YYYYYYYGGH.
    .YYYGGYYGGH.
    .GGGGGGGGGH.
    .GFFFGGFFFH.
    .GFWFGGFWFH.
    .GkkkGGkklH.
    .GGkkGGklGH.
    ..GFFFFFFH..
    ..GGhhhhHH..
    ...hhhhii...
  `),
  /** He looks out of the little window. */
  casement: art(`
    .yyyyyyyyyy.
    .yCCCCCCCCy.
    .yCkkkkklCy.
    .yCjjkjjlCy.
    .yCWFkWFlCy.
    .yCkkklklCy.
    .yChhhhhiCy.
    .yChhFFhiCy.
    .yCChhiiCCy.
    .yyyyyyyyyy.
    ...ChhiC....
  `),
  greybeard: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .hhhhkhhhhm.
    .k0%kkk0%lm.
    .kkkkkkkklm.
    .kmkkklmkmm.
    .hhhhhhhhhi.
    hhhhFFFhhhhi
    hhhhhhhhhhii
    hhhhhhhhhiij
    .hhhhhhhiij.
  `),
  /** Writes it down before it happens. It saves time. */
  scribbling: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kjjkkkjjlm.
    .kkkkkkkklm.
    .kWFkkkWFlm.
    .kmkkkkkmlm.
    .kkkkklmklm.
    ..kkkkmklm..
    ..kkkFFklm..
    ...kkkklm...
    ....llm.....
  `),
  blind: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .WWWWWWWWWz.
    .WWWWWWWWzz.
    .zWWWWWWzzd.
    .kkkkkkkklm.
    .kmkkklmkmm.
    .khhhhhhhim.
    ..hhFFFhhi..
    ..hhhhhhii..
    ...hhhhii...
  `),
  /** The third one does the work. The other two are for being polite. */
  foreseeing: art(`
    ..kkkGkkkl..
    .kkkG0Gkkll.
    .kkG0F%Gklm.
    .kkkG%Gkklm.
    .kkkkGkkklm.
    .kmmkkkmmlm.
    .kFFkkkFFlm.
    .kkkkklmklm.
    .hhhhhhhhhi.
    hhhhmmhhhhii
    hhhhhhhhhiij
  `),
  novice: art(`
    ..kkkkkkkl..
    .kkWkkkkkll.
    .kkkkkkkklm.
    .kkjkkkjklm.
    .kFFkkkFFlm.
    .kWFkkkWFlm.
    .krkkkkkrlm.
    .kkkkklkklm.
    ..kkkFklkm..
    ...kkkklm...
    ....llm.....
  `),
  patient: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .kkkkklmklm.
    .hhhhhhhhhm.
    .hkkFFFkkhm.
    .h.kkkklm.h.
    .h..llm...h.
  `),
  abbot: art(`
    ..kkkkkkkl..
    .khhkkkhhll.
    .hhkkkkkhhm.
    .kGFkkkGFlm.
    .kkkkkkkklm.
    .krkkklmkrm.
    .hhhhhhhhhi.
    hhhkFFFkhhhi
    hhhhhhhhhhii
    hhhhhhhhhiij
    .hhhhhhhiij.
  `),
  /** Dust in the air, a cloth over the mouth. */
  masked: art(`
    ..hhhhhhhi..
    .hhkhhkhhii.
    .hkkkkkkkhi.
    .kjjkkkjjlm.
    .kYFkkkYFlm.
    .kkkkkkkklm.
    .TTTTTTTTUV.
    .TTTTTTTUUV.
    ..TTTTTUUV..
    ...TTTUUV...
    ....TUV.....
  `),
  dusty: art(`
    ..hhhhhhhi..
    .hhWhhhWhii.
    .WWWWWWWWzd.
    .FFFWWWFFFd.
    .FYFFWFFYFd.
    .FFFFWFFFFd.
    .WFFWWWFFzd.
    .WWWWdWWWzd.
    ..WWWFWWzd..
    ...WWWWzd...
    ....zzd.....
  `),
  burning: art(`
    ..hhhhhhhi..
    .hhhhhhhhii.
    .WWWhhhWWWd.
    .F2FFWFF2Fd.
    .F1YFFFY1Fd.
    .F2FFWFF2Fd.
    .FFWWWWWFFd.
    .WWWddWWWzd.
    ..WWFFFWzd..
    ...WWWWzd...
    ....zzd.....
  `),
  squinting: art(`
    .kkkkkkkkll.
    .kkkkkkkkll.
    .jjjjkjjjjm.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .kmkkkkkmlm.
    .kkkkkllklm.
    .jjjjjjjjjj.
    .jkkFFFkkjj.
    ..jjjjjjjj..
    ...jjjjjj...
  `),
  sunburnt: art(`
    ..kkkkkkkl..
    .kkkYYkkkll.
    .kkYYYYkklm.
    .jjjYYjjjlm.
    .kWFkkkWFlm.
    .YYkkkkkYYm.
    .kkkkklmklm.
    .jjkkkkkjjm.
    .jjjFFFjjjj.
    ..jjjjjjjj..
    ....jYYj....
  `),
  /** Do not look at him directly. */
  noonface: art(`
    ..YYYYYYYG..
    .YYWWWYYYGG.
    .YWWWYYYYGG.
    .YGGGYGGGYH.
    .YWWWYWWWGH.
    .YWWWYWWWGH.
    .YYYYYYGYGH.
    .Y1YYYGGY1H.
    ..YHHHHHGH..
    ...YYYYGG...
    ....GGH.....
  `),
  small: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kjjkkkjjlm.
    .kFFkkkFFlm.
    .kWFkkkWFlm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .kmkkklkmlm.
    ..kkFFkklm..
    ...kkkklm...
    ....llm.....
  `),
  ancient: art(`
    ..kkkkkkkl..
    .kkmmmmkkll.
    .kkkkkkkklm.
    .hhhkkkhhhm.
    hhkFkkkFkhhm
    .kmmkkkmmlm.
    .kkkkkllklm.
    .krkkkllmrm.
    .hhhhhhhhhi.
    hhhhFFhhhhii
    hhhhhhhhhhii
  `),
  /** Eight on the one side. On the other, whatever comes after. */
  both: art(`
    ..kkkkGllm..
    .kkkkkGllmm.
    .kjjkkGhhhm.
    .kFFkkGlllm.
    .kWFkkGY1lm.
    .kWFkkGllmm.
    .kkkkkGmmlm.
    .krkkkGhhhh.
    ..kkkFGFhhhi
    ...kkkGhhhii
    ....llGhhi..
  `),
  shade: art(`
    ..0000000%..
    .00000000%%.
    .00000000%&.
    .0&&000&&%&.
    .0WW000WW%&.
    .0WW000WW%&.
    .00000000%&.
    .000000%0%&.
    ..000&&0%&..
    ...0000%&...
    ....%%&.....
  `),
};

export type HourGear =
  | 'twinbells'
  | 'longcase'
  | 'secondcrown'
  | 'tonsure'
  | 'eyehood'
  | 'whitemane'
  | 'topknot'
  | 'skullcap'
  | 'mitre'
  | 'feelers'
  | 'feathers'
  | 'dawnfeathers'
  | 'strawhat'
  | 'dialhat'
  | 'raycrown'
  | 'cowlick'
  | 'baldpate'
  | 'halfhair'
  | 'shadelock';

const OCHRE: Tones = ['P', 'Q', 'R'];
const FAR_OCHRE: Tones = ['Q', 'R', 'S'];
const LINEN: Tones = ['W', 'z', 'd'];
const GOLD: Tones = ['Y', 'G', 'H'];
const FAR_GOLD: Tones = ['G', 'H', '8'];
const HAIR: Tones = ['h', 'i', 'j'];
const TEAM: Tones = ['T', 'U', 'V'];
const WOOD: Tones = ['w', 'x', 'y'];
const STONE: Tones = ['4', '9', 'g'];
const STRAW: Tones = ['P', 'a', 'Q'];
const GLASS: Tones = ['0', '%', '&'];
const NIGHT: Tones = ['n', 'e', 'f'];

/** Fills a shape between corners with whatever `tone` answers. */
export function panel(ink: Ink, corners: readonly Pt[], tone: (x: number, y: number) => string): void {
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  for (let y = Math.round(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.round(Math.min(...xs)); x <= Math.max(...xs); x++) {
      let inside = false;
      corners.forEach((p, i) => {
        const q = corners[(i + 1) % corners.length] as Pt;
        if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0])
          inside = !inside;
      });
      const ch = inside ? tone(x, y) : '';
      if (ch) ink.set(x, y, ch);
    }
}

/** A clock's face: `hour` and `minute` in twelfths of a turn. */
export function dial(ink: Ink, [x, y]: Pt, r: number, hour: number, minute: number, rim: Tones = GOLD): void {
  ink.blob(x, y, r, r, rim);
  const face = r - (r > 9 ? 2.2 : 1.4);
  ink.blob(x, y, face, face, LINEN);
  const n = r < 7 ? 4 : 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const long = r > 9 && i % 3 === 0 ? 2.6 : r > 9 ? 1 : 0;
    ink.limb(
      [x + Math.sin(a) * (face - 1), y - Math.cos(a) * (face - 1)],
      [x + Math.sin(a) * (face - 1 - long), y - Math.cos(a) * (face - 1 - long)],
      0.4,
      ['F', 'F', 'F'],
    );
  }
  for (const [at, len, w] of [
    [hour, 0.5, r > 9 ? 1 : 0.5],
    [minute, 0.78, r > 9 ? 0.8 : 0.4],
  ] as const) {
    const a = (at / 12) * Math.PI * 2;
    ink.limb([x, y], [x + Math.sin(a) * face * len, y - Math.cos(a) * face * len], w, ['F', 'F', 'F']);
  }
  ink.set(x, y, 'G');
}

/** An hourglass standing on its end; `left` is how much sand is still up, 0 to 1. */
export function hourglass(ink: Ink, [x, y]: Pt, high: number, half: number, left: number, wave = 0): void {
  const width = (u: number): number => half * Math.min(1, Math.abs(u) ** 0.75 * 1.25 + 0.08);
  for (let j = -high; j <= high; j++) {
    const u = j / high;
    const w = width(u);
    for (let i = -Math.round(w); i <= w; i++) {
      const sand = j < 0 ? -u < 0.12 + left * 0.72 : 1 - u < (1 - left) * 0.76 - (Math.abs(i) / half) * 0.18;
      ink.set(
        x + i,
        y + j,
        sand
          ? i < -w * 0.3
            ? 'P'
            : i < w * 0.4
              ? 'a'
              : 'b'
          : half > 9
            ? Math.abs(i + w * 0.62) < 1.6
              ? 'W'
              : i > w * 0.72
                ? '%'
                : '0'
            : i < -w * 0.45
              ? 'W'
              : i < w * 0.5
                ? '0'
                : '%',
      );
    }
    if (j > 0 && (j + Math.round(wave * 2)) % 3) ink.set(x, y + j, 'a');
  }
  for (const s of [-1, 1]) {
    ink.limb(
      [x + s * (half + 1), y - high],
      [x + s * (half + 1), y + high],
      half > 9 ? 1.2 : 0.6,
      s < 0 ? GOLD : FAR_GOLD,
    );
    const cap = half > 9 ? 2.4 : 1.2;
    ink.limb([x - half - 2, y + s * (high + cap)], [x + half + 2, y + s * (high + cap)], cap, GOLD);
  }
}

/** A moth's two wings on one side (`s` -1 behind, 1 ahead), lifted by `open` 0 to 1, with a clock for an eye. */
export function mothWing(
  ink: Ink,
  [x, y]: Pt,
  s: 1 | -1,
  size: number,
  open: number,
  star: number,
  hour: number,
): void {
  const at = (a: number, d: number): Pt => [x + s * Math.cos(a) * d * size, y - Math.sin(a) * d * size];
  const a0 = lerp(0.3, 0.86, open);
  const tones = star === 1 ? 'zdBC' : star === 2 ? 'zPQB' : 'WYaR';
  const paint =
    (reach: number) =>
    (px: number, py: number): string => {
      const d = Math.hypot(px - x, py - y) / (reach * size);
      const a = Math.atan2(y - py, s * (px - x));
      const vein = Math.abs(((a * 6 + 20) % 1) - 0.5) > 0.44;
      const scallop = Math.sin(a * 19) * 0.03;
      if (d + scallop > 0.9) return tones.charAt(3);
      if (d + scallop > 0.78) return tones.charAt(0);
      if (Math.abs(d - 0.5 + scallop) < 0.05) return tones.charAt(3);
      if (vein) return tones.charAt(2);
      return d < 0.5 ? tones.charAt(1) : s > 0 ? tones.charAt(2) : tones.charAt(1);
    };
  panel(
    ink,
    [
      [x, y + 1],
      at(a0 - 0.85, 0.5),
      at(a0 - 1.15, 0.8),
      at(a0 - 1.0, 0.95),
      at(a0 - 0.62, 0.86),
      at(a0 - 0.4, 0.6),
    ],
    paint(0.92),
  );
  panel(
    ink,
    [
      [x, y + 2],
      at(a0 - 0.46, 0.62),
      at(a0 - 0.3, 0.98),
      at(a0 + 0.1, 1.12),
      at(a0 + 0.34, 1.12),
      at(a0 + 0.36, 0.7),
    ],
    paint(1.12),
  );
  if (star > 1) {
    const eye = at(a0 - 0.02, 0.76);
    dial(ink, eye, star === 2 ? 4.6 : 6.4, hour, hour * 4, star === 2 ? (['C', 'C', 'C'] as Tones) : GOLD);
  }
}

export function gearBehind(ink: Ink, g: HourGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'tonsure') ink.blob(m, y + 4, 6.8, 5.4, HAIR);
  else if (g === 'longcase') {
    ink.form(y - 4, y + 12, () => [x - 2.4, x + 13], WOOD);
    ink.limb([x - 3, y + 12], [x + 13.6, y + 12], 1.2, WOOD);
  } else if (g === 'secondcrown' || g === 'whitemane') {
    ink.blob(m, y + 5, 7.4, 7, HAIR);
    for (const o of [-6, -3, 6])
      ink.leaf([m + o * 0.8, y + 5], [m + o * 1.3 - 3 + drift, y + 21 + Math.abs(o)], 2.6, HAIR);
  } else if (g === 'eyehood') {
    ink.form(
      y - 4,
      y + 13,
      (t) => [
        m - 5 - Math.sin(Math.min(1, t * 1.6) * 1.57) * 3.4,
        m + 4 + Math.sin(Math.min(1, t * 1.6) * 1.57) * 3.4,
      ],
      FAR_OCHRE,
    );
  } else if (g === 'feelers' || g === 'feathers' || g === 'dawnfeathers') {
    ink.blob(m - 0.6, y + 4, 7.4, 6.6, HAIR);
    for (const [ox, oy] of [
      [-8, 1],
      [-9, 6],
      [-6, -3],
    ] as const)
      ink.leaf([m - 2, y + 4], [m + ox + drift * 0.6, y + 3 + oy], 3, HAIR);
  } else if (g === 'cowlick' || g === 'shadelock')
    ink.blob(m, y + 4, 7.2, 6.2, g === 'cowlick' ? HAIR : GLASS);
  else if (g === 'halfhair') {
    ink.blob(m - 1.6, y + 4, 6.4, 6.4, ['A', 'B', 'C']);
    ink.leaf([m + 5, y + 2], [m + 9 + drift, y + 20], 3.2, HAIR);
    ink.leaf([m + 3, y + 2], [m + 13 + drift, y + 13], 2.6, HAIR);
  } else if (g === 'raycrown') {
    // What is left of his shadow, all of it behind his head.
    ink.blob(m, y + 5, 8.4, 8, HAIR);
    for (const [ox, oy] of [
      [-7, -6],
      [-3, -9],
      [2, -9.4],
      [7, -6],
    ] as const)
      ink.leaf([m + ox * 0.6, y + 1], [m + ox * 1.3 + drift * 0.4, y + oy + 2], 2, GOLD);
  }
}

export function gearOver(ink: Ink, g: HourGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'twinbells') {
    // Wakes the whole line at five.
    for (const s of [-1, 1]) {
      ink.limb([m + s * 3, y], [m + s * 5, y - 3], 0.7, FAR_GOLD);
      ink.blob(m + s * 5.4, y - 4.4, 3.4, 3, GOLD);
      ink.limb([m + s * 2.6, y - 2.4], [m + s * 8, y - 3], 0.6, FAR_GOLD);
    }
    const tap = Math.sin(wave * 3) * 2;
    ink.limb([m, y], [m + tap, y - 6], 0.6, ['I', 'J', 'K']);
    ink.blob(m + tap, y - 7, 1.5, 1.4, ['I', 'J', 'K']);
  } else if (g === 'longcase') {
    panel(
      ink,
      [
        [x - 5, y - 2],
        [m, y - 13],
        [x + 16, y - 2],
      ],
      (px, py) => (py > y - 4 ? 'y' : px < m ? 'w' : 'x'),
    );
    dial(ink, [m, y - 5.4], 3.9, 10 + drift * 0.2, 2 + drift);
    ink.blob(m, y - 13.6, 1.6, 1.6, GOLD);
    for (const s of [-1, 1]) ink.blob(m + s * 9.6, y - 3.4, 1.4, 1.8, GOLD);
  } else if (g === 'secondcrown') {
    ink.limb([x, y + 0.6], [x + 11, y + 0.6], 1.3, GOLD);
    for (const [o, h] of [
      [-5, 4],
      [-2.6, 6],
      [2.6, 6],
      [5, 4],
    ] as const)
      ink.leaf([m + o, y], [m + o * 1.2, y - h], 1.3, GOLD);
    // Twelve, exactly.
    ink.limb([m, y], [m, y - 12], 0.8, GOLD);
    ink.blob(m, y - 6, 2, 2, GOLD);
    ink.set(m, y - 6, 'F');
  } else if (g === 'tonsure') {
    ink.blob(m, y + 1.2, 4.8, 2.4, ['k', 'k', 'l']);
    for (let i = 0; i < 6; i++) ink.leaf([x + 0.6 + i * 2, y + 1.6], [x + 0.4 + i * 2.1, y + 4], 1.2, HAIR);
  } else if (g === 'eyehood') {
    ink.form(
      y - 5,
      y + 2,
      (t) => [m - 1.6 - Math.sin(t * 1.57) * 6, m + 0.6 + Math.sin(t * 1.57) * 5.8],
      OCHRE,
    );
    for (const s of [-1, 1])
      ink.limb([m + s * 6, y + 1], [m + s * 5.6, y + 9], 1.2, s < 0 ? OCHRE : FAR_OCHRE);
    ink.leaf([m - 3, y - 4], [m - 8 + drift, y - 6], 2.4, OCHRE);
    // Somebody has embroidered him a better one.
    ink.limb([m - 3, y - 0.6], [m + 3, y - 0.6], 1.3, LINEN);
    ink.blob(m, y - 0.6, 1.1, 1.2, ['F', 'F', 'F']);
  } else if (g === 'whitemane') {
    ink.form(y - 3, y, (t) => [m - 3 - t * 3, m + 2.4 + t * 3], HAIR);
    ink.limb([x, y + 0.2], [x + 11, y + 0.2], 0.7, GOLD);
  } else if (g === 'topknot') {
    ink.limb([m - 1, y], [m - 1.6, y - 2.4], 0.9, TEAM);
    ink.leaf([m - 1.6, y - 2], [m - 5 + drift, y - 6], 2, HAIR);
  } else if (g === 'skullcap') {
    ink.form(y - 3, y + 1.4, (t) => [m - 2.6 - Math.sin(t * 1.57) * 3.4, m + 2 + Math.sin(t * 1.57) * 3.4], [
      'A',
      'B',
      'C',
    ]);
    ink.limb([x, y + 1.4], [x + 11, y + 1.4], 0.9, TEAM);
    ink.blob(m, y - 3.6, 1.3, 1.3, GOLD);
  } else if (g === 'mitre') {
    panel(
      ink,
      [
        [x - 0.6, y + 2],
        [x - 2.4, y - 6],
        [m, y - 15],
        [x + 13.4, y - 6],
        [x + 11.6, y + 2],
      ],
      (px, py) =>
        Math.abs(px - m) < 1.2 ? 'G' : py > y - 1 ? 'G' : px < m - 3 ? 'W' : px < m + 3 ? 'z' : 'd',
    );
    for (const s of [-1, 1]) ink.limb([m - 2.6, y - 6 - s * 2.6], [m + 2.6, y - 6 - s * 2.6], 0.5, GOLD);
    ink.limb([x - 0.6, y + 1.6], [x + 11.4, y + 1.6], 0.9, GOLD);
    for (const s of [-1, 1]) ink.leaf([m + s * 6, y + 2], [m + s * 7.6 + drift * 0.6, y + 13], 1.8, TEAM);
  } else if (g === 'feelers' || g === 'feathers' || g === 'dawnfeathers') {
    const long = g === 'feelers' ? 8 : g === 'feathers' ? 12 : 16;
    const t: Tones = g === 'dawnfeathers' ? GOLD : ['A', 'B', 'C'];
    for (const s of [-1, 1]) {
      let last: Pt = [m + s * 2, y + 1];
      for (let i = 1; i <= long; i++) {
        const u = i / long;
        const q: Pt = [
          m + s * (2 + u * long * 0.62 + u * u * 2) + drift * u,
          y + 1 - Math.sin(u * 1.9) * long * 0.82,
        ];
        ink.limb(last, q, 0.6, t);
        if (g !== 'feelers' && i > 2 && i % 2 === 0) {
          const comb = Math.sin(u * Math.PI) * 3 + 0.8;
          ink.limb(q, [q[0] - s * comb * 0.5, q[1] - comb], 0.4, t);
          ink.limb(q, [q[0] + s * comb, q[1] + comb * 0.3], 0.4, t);
        }
        last = q;
      }
    }
  } else if (g === 'strawhat') {
    panel(
      ink,
      [
        [x - 7, y + 2.6],
        [m - 2, y - 7],
        [m + 2, y - 7],
        [x + 18, y + 2.6],
      ],
      (px, py) => ((px + py * 3) % 5 === 0 ? 'Q' : px < m ? 'P' : 'a'),
    );
    ink.limb([x - 7, y + 2], [x + 18, y + 2], 0.9, STRAW);
    ink.limb([m - 4.6, y - 3], [m + 4.6, y - 3], 1, TEAM);
  } else if (g === 'dialhat') {
    // Tells the time on any head held level.
    ink.blob(m, y - 0.6, 11, 3.6, STONE);
    ink.blob(m, y - 1.6, 9.4, 2.4, LINEN);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      ink.set(m + Math.cos(a) * 8, y - 1.6 + Math.sin(a) * 1.8, 'F');
    }
    panel(
      ink,
      [
        [m - 5, y - 1.4],
        [m + 3, y - 11],
        [m + 3.8, y - 1.4],
      ],
      (px) => (px < m ? 'Y' : 'G'),
    );
    ink.limb([m + 4, y - 1.4], [m + 8 + drift, y - 0.6], 0.6, ['g', 'g', 'p']);
  } else if (g === 'raycrown') ink.limb([x + 0.6, y + 0.4], [x + 10.6, y + 0.4], 0.9, GOLD);
  else if (g === 'cowlick' || g === 'shadelock') {
    const t = g === 'cowlick' ? HAIR : GLASS;
    for (const [o, ex, ey] of [
      [-4, -6, 3],
      [-1.6, -3, 3.6],
      [1.4, 1, 3],
      [4, 5.6, 3.4],
    ] as const)
      ink.leaf([m + o, y - 1.6], [m + ex, y + ey], 2.4, t);
    ink.form(y - 2.4, y + 1, (u) => [m - 3 - u * 3.4, m + 2.6 + u * 3.2], t);
    ink.leaf([m - 0.4, y - 1], [m + 3 + drift, y - 6], 1.8, t);
  } else if (g === 'baldpate') {
    ink.set(m - 2, y + 0.6, 'W');
    for (const s of [-1, 1])
      for (const o of [3, 5.4])
        ink.leaf([m + s * 5, y + o], [m + s * 9.4 + drift * 0.4, y + o - 1.6], 1.9, HAIR);
    ink.leaf([m, y], [m + 1.6 + drift, y - 4], 0.9, HAIR);
  } else if (g === 'halfhair') {
    ink.form(y - 2.4, y + 1, (u) => [m - 3 - u * 3, m], ['A', 'B', 'C']);
    ink.form(y - 2.4, y + 1, (u) => [m + 1, m + 3 + u * 3], HAIR);
    ink.limb([x, y + 1], [x + 11, y + 1], 0.6, GOLD);
    ink.blob(m, y - 3.4, 1.8, 2, NIGHT);
    ink.set(m, y - 4, 'W');
  }
}
