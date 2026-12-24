/**
 * Heads and books of the Living Library (spec 0156): faces as grids, and gear drawn as shapes behind and over them.
 * k l m skin, h i j hair, F eyes, W z d D page white, P Q R S vellum, n e f ink, T U V the side's colour,
 * Y G H gold, I J K iron, w x y wood, L M N leather, r q u rubric red, 1 2 3 fire.
 */
import { part } from '../build';
import { flame } from './dragons';
import { lerp, scatter, type Ink, type Pt, type Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type LibraryFace =
  | 'stained'
  | 'copying'
  | 'gilded'
  | 'stern'
  | 'walrus'
  | 'shut'
  | 'smirk'
  | 'visor'
  | 'struck'
  | 'goggle'
  | 'folded'
  | 'rapt'
  | 'teller'
  | 'ending';
export const LIBRARY_FACES: Readonly<Record<LibraryFace, readonly string[]>> = {
  /** Ink on the nose. There is always ink on the nose. */
  stained: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kWFkkkWFlm.
    .kkkkkeeklm.
    .kkkkkeemlm.
    .ekkkkkkklm.
    .eekkFFkklm.
    ...kkkklm...
    ....llm.....
  `),
  copying: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kjjkkkjjlm.
    .JJJJkJJJJm.
    .JWFJJJWFJm.
    .JWWJkJWWJm.
    .kJJkkkJJlm.
    .kkkkklmklm.
    ..kkkFFklm..
    ...kkkklm...
    ....llm.....
  `),
  /** Gone over in leaf, a letter at a time. */
  gilded: art(`
    ..kkYkkkkl..
    .kkYYYkkkll.
    .kkkYkkkklm.
    .WWWkkkWWWm.
    .kYFkkkYFlm.
    .GkkkkkkGlm.
    .GGkkklmGGm.
    .WWWWWWWWWd.
    WWWWFFFWWWdd
    WWWWWWWWWWdd
    .WWWWWWWWdd.
  `),
  stern: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kjkkkkkjlm.
    .kjjjkjjjlm.
    .IIIIkIIIIm.
    .IFFIIIFFIm.
    .kIIkkkIIlm.
    .kmkkklmkmm.
    .kkkkkkkklm.
    ..kFFFFFlm..
    ...lllmm....
  `),
  walrus: art(`
    .kkkkkkkkll.
    .kkkkkkkkll.
    .kkkkkkkklm.
    .hhhkkkhhhm.
    .kkFkkkFklm.
    kkkkkrrkklmm
    krkkkrrmkrlm
    .hhhhhhhhhi.
    hhhhhhhhhhhi
    .hhkkkkklii.
    ..llllllmm..
  `),
  /** Two candles at the far end of a long shelf. */
  shut: art(`
    ..ffffffff..
    .ffffffffff.
    .ffffffffff.
    .ffffffffff.
    .f1Yfff1Yff.
    .f21fff21ff.
    .ffffffffff.
    .ffffffffff.
    ..ffffffff..
    ...ffffff...
    ....fff.....
  `),
  smirk: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkkjjm.
    .kWFkkkWFlm.
    .krkkkkkrlm.
    .kkkkklmklm.
    .kkkkkkkFlm.
    ..kkFFFFlm..
    ...kkkklm...
    ....llm.....
  `),
  /** A saucepan, with slots. */
  visor: art(`
    ..IIIIIIJJ..
    .IIIIIIIJJK.
    .IIWIIIIJJK.
    .IIIIIIIJJK.
    .FFFFFFFFFF.
    .IIIIJIIJJK.
    .IFIFIFIFJK.
    .IIIIIIIJJK.
    .IFIFIFIFJK.
    ..IIIIIJJK..
    ...JJJJKK...
  `),
  /** Whoever this was has been taken out. */
  struck: art(`
    .WWWWWWWWzz.
    .WrWWWWWWrz.
    .WWrdddWrzz.
    .WFFrWWrFFz.
    .WFFWrrWFFz.
    .qqqqqqqqqq.
    .WWWrWWrWzz.
    .WdrdddWrzz.
    .WrWWWWWWrz.
    .WWFFFFFFzz.
    .zzzzzzzzdd.
  `),
  goggle: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .GGGGkGGGGm.
    GWWWWGWWWWG.
    GWFFWGWFFWG.
    GWFFWGWFFWG.
    GWWWWGWWWWG.
    .GGGGkGGGGm.
    .kkkkkkkklm.
    ..kWWFWWlm..
    ...lllmm....
  `),
  /** Creased down the middle, where he shuts. */
  folded: art(`
    ..WWWWzPPQ..
    .WWWWWzPPQQ.
    .WWWWWzPPQR.
    .rrWWWzPrrR.
    .W1FWWz1FQR.
    .WWWWWzPPQR.
    .WddWWzPSQR.
    .WWFWWzPFQR.
    ..WWFFFFQR..
    ...WWWzPQ...
    ....WWzQ....
  `),
  /** Do not interrupt. */
  rapt: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .krkkkkkrlm.
    .kkkkklmklm.
    ..kkkrrklm..
    ...kkkklm...
    ....llm.....
  `),
  teller: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .hhhkkkhhhm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .krkkklmkrm.
    .hhhhhhhhhi.
    hhhFFFFFhhhi
    hhhFrrrFhhii
    hhhhhhhhhhii
    .hhhhhhhhii.
  `),
  /** Left blank on purpose. */
  ending: art(`
    ..WWWWWWzz..
    .WWWWWWWWzd.
    .WWWWWWWWzd.
    .WWWWWWWWzd.
    .WFFFWFFFzd.
    .WWFWWWFWzd.
    .WWWWWWWWzd.
    .WWWWWWWWzd.
    ..WWddddzd..
    ...WWWWzd...
    ....zzd.....
  `),
};

export type LibraryGear =
  | 'inkcap'
  | 'flathat'
  | 'capital'
  | 'bun'
  | 'visorcap'
  | 'stackhood'
  | 'paperhat'
  | 'plume'
  | 'dogear'
  | 'mop'
  | 'foldhood'
  | 'longhair'
  | 'patchhood'
  | 'endhood';

const PAGE: Tones = ['W', 'z', 'd'];
const FAR_PAGE: Tones = ['z', 'd', 'D'];
const VELLUM: Tones = ['P', 'Q', 'R'];
const INK: Tones = ['n', 'e', 'f'];
const GOLD: Tones = ['Y', 'G', 'H'];
const IRON: Tones = ['I', 'J', 'K'];
const HAIR: Tones = ['h', 'i', 'j'];
const TEAM: Tones = ['T', 'U', 'V'];
const RED: Tones = ['r', 'q', 'u'];
const LEATHER: Tones = ['L', 'M', 'N'];

/** A flat shape between corners, one tone a fold: `lit` above the line from the first corner to the third. */
export function fold(ink: Ink, corners: readonly Pt[], [lit, body, dark]: Tones): void {
  const ys = corners.map((c) => c[1]);
  const xs = corners.map((c) => c[0]);
  const [a, c] = [corners[0] as Pt, corners[Math.floor(corners.length / 2)] as Pt];
  for (let y = Math.round(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.round(Math.min(...xs)); x <= Math.max(...xs); x++) {
      let inside = false;
      corners.forEach((p, i) => {
        const q = corners[(i + 1) % corners.length] as Pt;
        if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0])
          inside = !inside;
      });
      if (!inside) continue;
      const side = (c[0] - a[0]) * (y - a[1]) - (c[1] - a[1]) * (x - a[0]);
      const near = Math.abs(side) / Math.max(1, Math.hypot(c[0] - a[0], c[1] - a[1]));
      ink.set(x, y, near < 0.6 ? dark : side < 0 ? lit : body);
    }
}

/** Lines of writing over whatever is already drawn in `on`. */
export function written(ink: Ink, [x0, x1]: Pt, [y0, y1]: Pt, on: string, ch: string, every = 3): void {
  for (let y = Math.round(y0); y <= y1; y += every)
    for (let x = Math.round(x0); x <= x1; x++)
      if (on.includes(ink.get(x, y) || '!') && scatter(x * 5 + y * 41) > 0.3) ink.set(x, y, ch);
}

/** An open book, seen from the front: `x, y` the bottom of its spine, `up` how high its pages stand. */
export function openBook(ink: Ink, [x, y]: Pt, wide: number, up: number, cover: Tones, wave = 0): void {
  for (const s of [-1, 1]) {
    fold(
      ink,
      [
        [x, y + 1.6],
        [x + s * (wide + 1.4), y - 1.6],
        [x + s * (wide + 1.8), y - up - 2],
        [x, y - up + 1],
      ],
      cover,
    );
    for (let i = 0; i <= wide; i++) {
      const u = i / wide;
      const lift = Math.sin(u * Math.PI) * 1.8 + u * 2.4 + Math.sin(wave) * 0.3 * u;
      for (let j = 0; j <= up; j++) {
        const line =
          j > 1 && j < up - 1 && j % 3 === 0 && u > 0.16 && u < 0.86 && scatter(i * 3 + j * 17 + s) > 0.3;
        ink.set(x + s * i, y - lift - j, line ? 'D' : u < 0.12 ? 'd' : s < 0 ? 'W' : 'z');
      }
    }
  }
}

/** Loose sheets, somewhere about `at`, turning as they drift. */
export function pages(ink: Ink, at: readonly Pt[], wave: number, size = 3.6): void {
  at.forEach(([x, y], i) => {
    const a = wave * 0.5 + i * 2.1;
    const [cx, cy] = [x + Math.sin(wave + i) * 0.8, y + Math.cos(wave + i * 1.7) * 0.8];
    const [ux, uy] = [Math.cos(a) * size, Math.sin(a) * size * 0.6];
    fold(
      ink,
      [
        [cx - ux, cy - uy - size * 0.8],
        [cx + ux, cy + uy - size * 0.8],
        [cx + ux * 0.9 + 1, cy + uy + size],
        [cx - ux * 0.9 + 1, cy - uy + size],
      ],
      i % 2 ? PAGE : VELLUM,
    );
  });
}

export function gearBehind(ink: Ink, g: LibraryGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'inkcap' || g === 'flathat') ink.blob(m, y + 4, 7, 6.2, HAIR);
  else if (g === 'capital')
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ink.leaf(
        [m + Math.cos(a) * 6, y + 4 + Math.sin(a) * 6],
        [m + Math.cos(a) * 13, y + 4 + Math.sin(a) * 13],
        1.6,
        GOLD,
      );
    }
  else if (g === 'bun') {
    ink.blob(m, y + 4, 7, 6.8, HAIR);
    ink.blob(m - 5, y - 2, 4, 3.8, HAIR);
    ink.limb([m - 10, y - 5], [m, y + 1], 0.6, RED);
  } else if (g === 'visorcap') ink.blob(m, y + 5, 7.4, 6, HAIR);
  else if (g === 'mop') {
    ink.blob(m, y + 2.6, 8, 7.4, HAIR);
    for (const [dx, dy] of [
      [-10, -2],
      [-9.6, 5],
      [-5, -7],
      [2, -8],
      [8.6, -4],
    ] as const)
      ink.leaf([m + dx * 0.4, y + 2], [m + dx, y + dy + drift * 0.4], 3, HAIR);
  } else if (g === 'foldhood') {
    for (const [dx, dy] of [
      [-13, -8],
      [-14, 0],
      [-12, 8],
    ] as const)
      fold(
        ink,
        [
          [m - 2, y - 1],
          [m + dx, y + dy + drift * 0.6],
          [m - 3, y + 8],
        ],
        VELLUM,
      );
  } else if (g === 'longhair') {
    ink.blob(m, y + 4, 7.4, 7.2, HAIR);
    for (let i = 0; i < 8; i++)
      ink.blob(
        m - 6 - Math.sin(i * 0.4) * 2 + drift * i * 0.14,
        y + 7 + i * 3,
        2.9 - i * 0.16,
        2,
        i % 2 ? HAIR : ['i', 'j', 'j'],
      );
    ink.limb([m - 9, y + 30], [m - 5, y + 30], 1.1, TEAM);
  } else if (g === 'patchhood' || g === 'stackhood' || g === 'endhood') {
    const t = g === 'patchhood' ? VELLUM : g === 'stackhood' ? IRON : INK;
    ink.blob(m, y + 4, 8.4, 8.8, t);
    if (g !== 'stackhood')
      ink.leaf([m - 4, y - 2], [m - 13, y + (g === 'endhood' ? 6 : 1) + drift * 0.6], 3.4, t);
  } else if (g === 'dogear') {
    // Pages behind a page.
    fold(
      ink,
      [
        [m - 8, y - 2],
        [m + 5, y - 4],
        [m + 7, y + 11],
        [m - 6, y + 12],
      ],
      FAR_PAGE,
    );
  }
}

export function gearOver(ink: Ink, g: LibraryGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  const brow = (t: Tones, up = 0, r = 1.1, wide = 5.6): void =>
    ink.limb([m - wide, y + 1.4 - up], [m + wide, y + 1.4 - up], r, t);
  const dome = (high: number, wide: number, t: Tones): void =>
    ink.form(y - high, y + 2, (u) => [m - 2.8 - Math.sqrt(u) * wide, m + 2.8 + Math.sqrt(u) * wide], t);
  const lip = (t: Tones, r: number): void => {
    for (let a = -2.8; a < -0.3; a += 0.12)
      ink.limb(
        [m + Math.cos(a) * 6.8, y + 5 + Math.sin(a) * 7],
        [m + Math.cos(a) * 7.2, y + 5 + Math.sin(a) * 7.4],
        r,
        t,
      );
    ink.limb([m - 6.6, y + 3], [m - 5.6, y + 10.4], r, t);
    ink.limb([m + 6.6, y + 3], [m + 5.4, y + 10.4], r, [t[1], t[2], t[2]]);
  };
  if (g === 'inkcap') {
    ink.blob(m - 2, y - 1.6, 8, 4, TEAM);
    brow(LEATHER, -0.2, 1, 6);
    ink.leaf([m + 4, y], [m + 8, y - 9 + drift * 0.5], 1.7, PAGE);
    ink.blob(m - 5, y - 2.6, 1.6, 1.2, INK);
  } else if (g === 'flathat') {
    // The candle on top means both hands are free. All four.
    dome(1.6, 3.4, RED);
    fold(
      ink,
      [
        [m - 10, y - 2],
        [m, y - 5.4],
        [m + 10, y - 2],
        [m, y + 1.2],
      ],
      RED,
    );
    ink.limb([m + 9, y - 2], [m + 10, y + 5 + drift * 0.4], 0.7, GOLD);
    ink.limb([m, y - 4], [m, y - 9], 1.4, PAGE);
    flame(ink, [m, y - 11.4], 4.6, 1.6, wave);
  } else if (g === 'capital') {
    brow(GOLD, 0.4, 1.4);
    for (const [dx, h] of [
      [-4.6, 5],
      [0, 8],
      [4.6, 5],
    ] as const) {
      ink.leaf([m + dx, y + 1], [m + dx * 1.2, y - h], 1.9, GOLD);
      ink.blob(m + dx, y + 0.6, 1.1, 1.1, dx ? RED : TEAM);
    }
  } else if (g === 'bun') {
    dome(2.6, 3.2, HAIR);
    ink.limb([m - 5.4, y + 2], [m - 5.8, y + 5], 1, HAIR);
    ink.limb([m - 5.6, y + 6], [m - 3, y + 11], 0.4, GOLD);
    ink.limb([m + 5.4, y + 6], [m + 3, y + 11], 0.4, GOLD);
  } else if (g === 'visorcap') {
    brow(LEATHER, 0.6, 1.2);
    ink.form(y + 0.6, y + 3, (u) => [m - 5 - u * 1.4, m + 8 + u * 2.4], TEAM);
    ink.blob(m, y - 1.4, 5.4, 2.4, ['k', 'k', 'l']);
  } else if (g === 'stackhood') {
    lip(IRON, 1.7);
    // A lamp, for looking for people who are still here after closing.
    ink.limb([m, y - 4], [m + 7, y - 9], 0.9, IRON);
    ink.limb([m + 7, y - 9], [m + 9, y - 6], 0.7, IRON);
    ink.form(y - 6, y - 0.4, () => [m + 6.6, m + 11], ['1', '1', '2']);
    for (const o of [6.4, 11.4]) ink.limb([m + o, y - 6], [m + o, y], 0.6, IRON);
    ink.limb([m + 6, y - 6.4], [m + 12, y - 6.4], 0.8, IRON);
    ink.limb([m + 6, y], [m + 12, y], 0.8, IRON);
  } else if (g === 'paperhat') {
    // Yesterday's paper.
    fold(
      ink,
      [
        [m - 9, y + 2],
        [m, y - 13],
        [m + 9, y + 2],
      ],
      PAGE,
    );
    written(ink, [m - 7, m + 7], [y - 8, y], 'Wz', 'D', 2);
    ink.limb([m - 9, y + 1.6], [m + 9, y + 1.6], 1.5, TEAM);
  } else if (g === 'plume') {
    ink.limb([m, y - 1], [m, y + 10], 0.6, GOLD);
    for (const [dx, dy] of [
      [-12, -4],
      [-9, -11],
      [-2, -14],
    ] as const)
      ink.leaf([m - 1, y], [m + dx, y + dy + drift * 0.8], 2.6, dx === -9 ? RED : TEAM);
  } else if (g === 'dogear') {
    fold(
      ink,
      [
        [m + 1, y - 0.6],
        [m + 6, y - 0.6],
        [m + 6, y + 4],
      ],
      FAR_PAGE,
    );
    ink.limb([m - 7, y + 5], [m + 8, y + 5], 0.9, RED);
  } else if (g === 'mop') {
    dome(2.6, 3.4, HAIR);
    for (const [dx, dy] of [
      [-4, 3],
      [0, 2.4],
      [4.6, 2.6],
    ] as const)
      ink.leaf([m + dx * 0.5, y - 2], [m + dx, y + dy], 2, HAIR);
    // Lives in there. Pays rent in punctuation.
    for (let i = 0; i < 4; i++)
      ink.blob(m + 3 + i * 1.4, y - 5 - Math.sin(i * 0.9) * 4, 1.8, 1.8, i % 2 ? VELLUM : PAGE);
    ink.set(m + 8, y - 7, 'F');
  } else if (g === 'foldhood') {
    // A dragon's head, folded, worn as a hat; he looks out under the jaw.
    fold(
      ink,
      [
        [m - 7, y + 3],
        [m - 4, y - 7],
        [m + 5, y - 6],
        [m + 14, y + 0.6],
        [m + 6, y + 2],
      ],
      PAGE,
    );
    fold(
      ink,
      [
        [m - 3, y - 6],
        [m - 10, y - 15],
        [m + 1, y - 6],
      ],
      VELLUM,
    );
    fold(
      ink,
      [
        [m + 1, y - 6],
        [m - 3, y - 16],
        [m + 5, y - 6],
      ],
      PAGE,
    );
    ink.blob(m + 5, y - 3, 1.5, 1.3, ['1', '2', '3']);
    ink.limb([m - 6.4, y + 3], [m - 5.6, y + 9], 1.3, VELLUM);
  } else if (g === 'longhair') {
    dome(3.4, 3.4, HAIR);
    brow(TEAM, -0.2, 0.9);
    ink.limb([m + 5.6, y + 1], [m + 6, y + 8], 1.2, HAIR);
    ink.leaf([m - 5, y + 1], [m - 6.6, y - 5], 1.6, PAGE);
  } else if (g === 'patchhood') {
    lip(VELLUM, 1.7);
    ink.form(y - 4, y - 1, () => [m - 4, m], RED);
    ink.form(y - 3, y + 1, () => [m + 3, m + 6], TEAM);
    ink.set(m - 4, y - 1, 'W');
  } else {
    lip(INK, 1.9);
    ink.limb([m - 6, y - 0.6], [m + 6, y - 0.6], 0.6, GOLD);
    for (let i = 0; i < 5; i++)
      fold(
        ink,
        [
          [m - 6 + i * 2.4, y - 2],
          [m - 9 + i * 3.8, y - 12 + Math.abs(i - 2) * 2],
          [m - 3 + i * 2.4, y - 2],
        ],
        i % 2 ? VELLUM : PAGE,
      );
  }
}

/** Spines on a shelf, `y` the board they stand on. */
export function shelf(ink: Ink, [x0, x1]: Pt, y: number, high: number, seed: number): void {
  const colours: readonly Tones[] = [RED, VELLUM, TEAM, LEATHER, ['P', 'Q', 'R'], INK, GOLD];
  let x = x0;
  for (let i = 0; x < x1 - 1; i++) {
    const wide = 2 + Math.floor(scatter(i * 7 + seed) * 2.4);
    const t = colours[Math.floor(scatter(i * 13 + seed * 3) * colours.length)] as Tones;
    const top = y - lerp(high * 0.66, high, scatter(i * 5 + seed));
    const right = Math.min(x1, x + wide - 1);
    ink.form(top, y, () => [x, right], t);
    ink.set(x + 1, top + 2, 'Y');
    x += wide;
  }
  ink.limb([x0 - 1, y + 1], [x1 + 1, y + 1], 0.8, ['w', 'x', 'y']);
}
