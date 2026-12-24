/**
 * Heads, hats, lamps and smoke of the Unlit (spec 0160): faces as grids, the rest drawn as shapes.
 * k l m skin, h i j hair, F eyes, P Q R S soot blue, 0 % & @ ash, n e f g indigo dusk, Y G H 8 candle light, 1 2 3 v ember,
 * A C E B violet, T U V the side's colour, W z d wax, I J K dark steel, s t 5 6 steel, r q u crimson.
 */
import { part } from '../build';
import { lerp, type Ink, type Pt, type Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type SnuffFace =
  | 'smudged'
  | 'ashen'
  | 'cinder'
  | 'domino'
  | 'grinning'
  | 'gaunt'
  | 'glutton'
  | 'grille'
  | 'none'
  | 'pallid'
  | 'crawler'
  | 'blank'
  | 'veiled'
  | 'dusky'
  | 'mother'
  | 'slit'
  | 'charred'
  | 'dark';
export const SNUFF_FACES: Readonly<Record<SnuffFace, readonly string[]>> = {
  /** Washed on Sunday. It did not take. */
  smudged: art(`
    ..hhkkkkhi..
    .hhkkkkkhhi.
    .hkkkkkkkhi.
    .hjjkkkjjhi.
    .kWFkkkWFlm.
    .&&kkkkk&&m.
    .k&&kllk&lm.
    .kkkkkkkklm.
    ..kkrrr&lm..
    ...kkkk&m...
    ....llm.....
  `),
  /** There is less of her than there was. */
  ashen: art(`
    ..%%%%%%&&..
    .%%FFFFFF&&.
    .%FFFFFFFF&.
    .%F0000%%F&.
    .%F1F00F1F&.
    .%F0000%%F&.
    .%F0000%%F&.
    .%%F0FF%F&&.
    ..%%F0%F&&..
    ...%%FF&&...
    ....%%&.....
  `),
  cinder: art(`
    ..&&&&@@@@..
    .&&@@@@@@@@.
    .&@@@@@@@@@.
    .&2@@@@@2@@.
    .@YY@@@YY@@.
    .@@Y2@2Y@@@.
    .@@@@2@@@@@.
    .@2@2@@2@2@.
    ..@1Y11Y1@..
    ...@2@2@@...
    ....@@@.....
  `),
  domino: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .@@@@@@@@@@.
    .@YF@@@YF@@.
    .@@@@@@@@@@.
    .kkkkllkklm.
    .kkkkklkklm.
    .kjFFFFFjlm.
    ..jkjkjkjm..
    ...jjjjm....
  `),
  /** The hat has no light under it. The grin does. */
  grinning: art(`
    ..@@@@@@@@..
    .@@@@@@@@@@.
    .@@@@@@@@@@.
    .@@@@@@@@@@.
    .@YG@@@YG@@.
    .@@@@@@@@@@.
    .@@@@@@@@@@.
    .@Y@@@@@@Y@.
    .@YGYGYGYG@.
    ..@GYGYGG@..
    ...@@@@@@...
  `),
  gaunt: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kjjkkkjjlm.
    .IIIIkIIIIm.
    .IFFJkIFFJm.
    .IFYJkIFYJm.
    .kIJkkkIJlm.
    .mkkkllkkmm.
    .mmkkkkkmm..
    ..mkFFFkm...
    ...mkklm....
  `),
  glutton: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kkFkkkFklm.
    .kkkkllkklm.
    .FYGYGYGYFm.
    .FGYGYGYGFm.
    .kFYGYGYFlm.
    .kkFFFFFklm.
    ..kkkkkklm..
  `),
  /** Do not ask what he has got in there. It will only encourage him. */
  grille: art(`
    ..IIIIIJJJ..
    .IIIIIJJJJK.
    .IWIIIJJJJK.
    .IIIIIJJJJK.
    .FFFFFFFFFF.
    .F1Y1FF1Y1F.
    .IIIIIJJJJK.
    .IFYFGFYFJK.
    .IFGFYFGFJK.
    .IFYFGFYFJK.
    ..IIIIJJJK..
  `),
  none: ['.'],
  pallid: art(`
    ..WWWWWW0z..
    .WWWWWWW00z.
    .WWWWWWWW0z.
    .WWWWWWWW0%.
    .W&&WWW&&0%.
    .W&FWWW&F0%.
    .W0WWWWW00%.
    .W0WW00WW%%.
    .WFWWWWWF%..
    ..WFFFFF0%..
    ...WW00%....
  `),
  /** It does not need to look. */
  crawler: art(`
    ..WWWWWW0z..
    .WWWWWWW00z.
    .WWWWWWWW0z.
    .WWF0WWF00%.
    .WFFFWFFF0%.
    .WWFFWFFW0%.
    .W00WWW00%%.
    .WWWWWWWW0%.
    .FsFsFsFsF..
    ..FsFsFsF...
    ...00%%.....
  `),
  blank: art(`
    ..@@@@@@@@..
    .@@WWWWW0@@.
    .@WWWWWWW0@.
    .@WWWWWWW0@.
    .@WWWWWW00@.
    .@WWWWWW00@.
    .@WWWWWW0%@.
    .@WWWWW00%@.
    .@@WWW00%@@.
    ..@@W0%%@@..
    ...@@@@@@...
  `),
  veiled: art(`
    ..eeeeeeff..
    .eeeeeeeeff.
    .ennnnnneff.
    .neneneneff.
    .enenenenef.
    .nenenenenf.
    .kknknknklm.
    .kkkkllkklm.
    ..kkrrrklm..
    ...kkkklm...
    ....llm.....
  `),
  dusky: art(`
    ..hhkkkkkl..
    .hhkkkkkkhi.
    .hkkkkkkkhi.
    .hjjkkkjjhi.
    .kAAkkkAAlm.
    .kYFkkkYFlm.
    .kkkkkkkklm.
    .kkkkklkklm.
    ..kkCCkklm..
    ...kkkklm...
    ....llm.....
  `),
  /** She has never let one go out. */
  mother: art(`
    ..&&@@@@@@..
    .&@@@@@@@@@.
    .&@kkkkkk@@.
    .@kkkkkkkl@.
    .@k22kk22l@.
    .@kY1kkY1l@.
    .@kkkkkkkm@.
    .@2kkllkk2@.
    ..@kk22kl@..
    ...@kkkl@...
    ....llm.....
  `),
  slit: art(`
    .IIIIIJJJJK.
    .IIIIIJJJJK.
    .IWIIIJJJJK.
    .FFFFFFFFFF.
    .FYGFFFYGFF.
    .IIIIIJJJJK.
    .IIFIFJFJJK.
    .IIIIIJJJJK.
    .IIFIFJFJJK.
    ..IIIIJJJK..
    ...IIJJKK...
  `),
  charred: art(`
    ..%%%%%&&&..
    .%%%%%&&&&@.
    .%%2%%&&&&@.
    .%2FF%%FF&@.
    .%F1FF%F1F@.
    .%%FF%%FF&@.
    .%%%%FF&&&@.
    .2%2%%&&2&@.
    .%FsFsFsF@@.
    ..%&s&s&@@..
    ...&&&@@....
  `),
  dark: art(`
    ..gggggggg..
    .gggggggggg.
    .gggggggggg.
    .gggggggggg.
    .YYggggggYY.
    .gYWYggYWYg.
    .gggggggggg.
    .gggWgggggg.
    ..gggggggg..
    ..ggggggWg..
    ...ggggg....
  `),
};

export type SnuffGear =
  | 'flatcap'
  | 'ashhood'
  | 'smokehair'
  | 'kerchief'
  | 'stovepipe'
  | 'lamphat'
  | 'potlid'
  | 'spikelid'
  | 'bald'
  | 'highcollar'
  | 'blackhood'
  | 'longveil'
  | 'candlecrown'
  | 'coalhair'
  | 'snuffer'
  | 'burntcrown'
  | 'deadcandles';

const ASH: Tones = ['0', '%', '&'];
const SOOT: Tones = ['&', '@', '@'];
const DUSK: Tones = ['e', 'f', 'g'];
const TEAM: Tones = ['T', 'U', 'V'];
const LIGHT: Tones = ['Y', 'G', 'H'];
const IRON: Tones = ['I', 'J', 'K'];
const HAIR: Tones = ['h', 'i', 'j'];
const EMBER: Tones = ['1', '2', '3'];
const VIOLET: Tones = ['A', 'C', 'E'];
const WAX: Tones = ['W', 'z', 'd'];

/** Smoke going up from `x, y`: curls, each smaller than the last, leaning with the draught. */
export function smoke(
  ink: Ink,
  [x, y]: Pt,
  high: number,
  r: number,
  lean: number,
  [a, b, c]: Tones,
  wave: number,
): void {
  const n = Math.max(3, Math.round(Math.hypot(high, lean) / (r * 0.55)));
  for (let i = n; i >= 0; i--) {
    const u = i / n;
    const s = Math.max(0.9, r * (1 - u * 0.8));
    const p: Pt = [x + lean * u + Math.sin(wave + u * 6) * (0.6 + u * 1.6), y - high * u];
    ink.blob(p[0], p[1], s, s * 0.9, u > 0.6 ? [a, a, b] : [a, b, c]);
  }
}
/** A flame with a white heart, `h` high, its foot at `x, y`. */
export function lightAt(ink: Ink, [x, y]: Pt, h: number, wave: number): void {
  const sway = Math.sin(wave * 1.6 + x) * 0.6;
  ink.leaf([x, y + 0.6], [x + sway, y - h], h * 0.66, LIGHT);
  ink.blob(x + sway * 0.3, y - h * 0.3, Math.max(0.6, h * 0.14), Math.max(0.8, h * 0.2), ['W', 'W', 'Y']);
}
/** A candle: `lit`, or with a thread of smoke. */
export function candle(ink: Ink, [x, y]: Pt, high: number, lit: boolean, wave: number): void {
  ink.form(y - high, y, () => [x - 1, x + 1], WAX);
  if (lit) lightAt(ink, [x, y - high - 1], 4.4, wave);
  else {
    ink.set(x, y - high - 1, 'F');
    for (let i = 2; i < 7; i++) ink.set(x + Math.sin(wave + i) * 0.9, y - high - i, '%');
  }
}
/** A lantern, hung from `x, y`; the light in it is somebody else's. */
export function lantern(ink: Ink, [x, y]: Pt, size: number, lit: boolean, wave: number): void {
  const w = size * 0.5;
  ink.limb([x, y], [x, y + 2], 0.4, IRON);
  ink.form(y + 2, y + 4, (t) => [x - 1 - t * w * 0.8, x + 1 + t * w * 0.8], IRON);
  ink.form(y + 4, y + 4 + size, () => [x - w, x + w - 0.4], lit ? LIGHT : ['f', 'g', 'g']);
  if (lit) ink.blob(x, y + 4 + size * 0.55, w * 0.42, size * 0.3 + Math.sin(wave + x) * 0.3, ['W', 'W', 'Y']);
  for (const s of [-1, 1]) ink.limb([x + s * w, y + 4], [x + s * w, y + 4 + size], 0.4, IRON);
  ink.limb([x - w - 0.6, y + 5 + size], [x + w + 0.2, y + 5 + size], 0.8, IRON);
}
/** Stars, a long way off, wherever `on` is drawn. */
export function farStars(ink: Ink, [x0, x1]: Pt, [y0, y1]: Pt, on: string, wave: number): void {
  for (let y = Math.round(y0); y <= y1; y++)
    for (let x = Math.round(x0); x <= x1; x++) {
      if (!on.includes(ink.get(x, y) || '!')) continue;
      const n = ((x - Math.round(x0)) * 71 + (y - Math.round(y0)) * 113) % 97;
      if (n === 0) ink.set(x, y, 'W');
      else if (n === 41) ink.set(x, y, Math.sin(wave + x) > 0 ? 'P' : 'n');
      else if (n === 67) ink.set(x, y, 'Y');
    }
}

export function gearBehind(ink: Ink, g: SnuffGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'flatcap') {
    ink.blob(m, y + 5, 7, 6, HAIR);
    for (const s of [-1, 1]) ink.leaf([m + s * 4, y + 6], [m + s * 10, y + 11 + drift * 0.6], 3.6, HAIR);
  } else if (g === 'ashhood') {
    ink.blob(m - 1, y + 5, 8, 8, ASH);
    for (let i = 0; i < 4; i++)
      ink.blob(m - 9 - i * 3 + drift * i * 0.4, y + 2 - i * 2, 2.6 - i * 0.5, 2.2 - i * 0.4, ASH);
  } else if (g === 'smokehair') {
    for (const [ox, h, l] of [
      [-4, 20, -14],
      [0, 25, -9],
      [4, 17, -3],
    ] as const)
      smoke(ink, [m + ox, y + 4], h, 5, l, SOOT, wave + ox);
    for (const [ox, oy] of [
      [-8, -8],
      [-12, -14],
      [-3, -15],
    ] as const)
      ink.set(m + ox + drift, y + oy, '1');
  } else if (g === 'kerchief') {
    ink.blob(m, y + 3, 6.8, 5.4, TEAM);
    ink.leaf([m - 5, y + 3], [m - 13, y + 7 + drift], 3.6, TEAM);
    ink.leaf([m - 5, y + 3], [m - 11, y + 11 + drift], 3, TEAM);
  } else if (g === 'stovepipe' || g === 'lamphat') ink.blob(m, y + 4, 6.6, 6, HAIR);
  else if (g === 'highcollar')
    for (const s of [-1, 1]) ink.leaf([m + s * 5, y + 14], [m + s * 10, y + 1], 6, SOOT);
  else if (g === 'blackhood') {
    ink.blob(m, y + 4, 8.4, 8.4, SOOT);
    ink.leaf([m, y + 1], [m - 3, y - 10], 9, SOOT);
  } else if (g === 'longveil') {
    ink.blob(m - 0.6, y + 4, 7.4, 6.6, HAIR);
    ink.cloth({
      top: y + 1,
      bottom: y + 27,
      edges: (t) => [m - 7.4 - t * 6 + drift * t * 1.4, m + 5 - t * 3 + drift * t],
      tones: DUSK,
      torn: 3,
      seed: 3,
    });
  } else if (g === 'candlecrown') {
    ink.blob(m - 0.6, y + 4, 7.6, 7, HAIR);
    for (const s of [-1, 1]) ink.leaf([m + s * 5, y + 5], [m + s * 9 + drift, y + 19], 4.4, HAIR);
  } else if (g === 'coalhair') {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.1 + (i / 6) * 0.8);
      smoke(
        ink,
        [m + Math.cos(a) * 5, y + 4 - Math.sin(a) * 3],
        13 + (i % 2) * 5,
        4.4,
        Math.cos(a) * 13 - 5,
        i % 2 ? SOOT : ASH,
        wave + i,
      );
    }
  } else if (g === 'burntcrown') ink.leaf([m - 2, y + 4], [m - 14 + drift * 1.4, y + 15], 6, ASH);
}

export function gearOver(ink: Ink, g: SnuffGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  if (g === 'flatcap') {
    // It was her father's. Everything was.
    ink.blob(m - 1, y - 1.6, 9.4, 4.6, SOOT);
    ink.limb([m + 1, y + 1], [m + 10, y + 1.4], 1.3, SOOT);
    ink.limb([m - 7, y + 1], [m + 4, y + 1], 1, TEAM);
    ink.blob(m - 1, y - 5.6, 1.4, 1, ASH);
  } else if (g === 'smokehair')
    for (const o of [-3, 1, 4]) ink.leaf([m + o, y + 1], [m + o - 3, y - 7 + Math.sin(wave + o)], 3, EMBER);
  else if (g === 'kerchief') {
    ink.form(y - 2, y + 2.4, (t) => [m - 3.4 - t * 3, m + 3 + t * 3], TEAM);
    ink.blob(m - 6.4, y + 2.4, 1.8, 1.8, TEAM);
  } else if (g === 'stovepipe' || g === 'lamphat') {
    const high = g === 'stovepipe' ? 14 : 17;
    ink.form(y - high, y, (t) => [m - 6 + t * 0.6 + (1 - t) * -1.4, m + 5 - t * 0.4], SOOT);
    ink.limb([m - 5.6, y - high + 5], [m - 2, y - high + 7], 0.4, ['F', 'F', 'F']);
    ink.limb([m - 6, y - 2.4], [m + 4.8, y - 2.4], 1.3, g === 'stovepipe' ? TEAM : VIOLET);
    ink.blob(m, y + 0.4, 10.6, 1.8, SOOT);
    if (g === 'stovepipe') lightAt(ink, [m - 1, y - high], 4, wave);
    else
      for (const o of [-1, 0, 1])
        candle(ink, [m - 1 + o * 7.4, y - (o ? 1 : high)], o ? 4 : 3, false, wave + o);
  } else if (g === 'potlid' || g === 'spikelid') {
    ink.blob(m, y + 0.4, 8, g === 'potlid' ? 3 : 4, IRON);
    ink.limb([m - 8.4, y + 1.8], [m + 7.8, y + 1.8], 0.9, IRON);
    if (g === 'potlid') ink.blob(m, y - 3.4, 1.7, 1.5, LIGHT);
    else
      for (const o of [-6, -2, 2, 6])
        ink.leaf([m + o, y], [m + o * 1.3, y - 9 + Math.abs(o) * 0.5], 2.6, IRON);
  } else if (g === 'blackhood') {
    ink.leaf([m - 5, y], [m + 5, y - 1.4], 2.4, SOOT);
    ink.limb([m - 5, y + 11], [m + 4.6, y + 11], 1.4, TEAM);
  } else if (g === 'longveil') {
    ink.form(y - 2.4, y + 1.4, (t) => [m - 4 - t * 2.6, m + 3.6 + t * 2.4], DUSK);
    ink.limb([x - 0.4, y + 2], [x + 11, y + 2], 0.7, VIOLET);
    ink.leaf([m - 1, y - 1.6], [m - 6, y - 5], 4, DUSK);
  } else if (g === 'candlecrown') {
    ink.form(y - 1.6, y + 1.4, (t) => [m - 4 - t * 2.6, m + 3.6 + t * 2.4], HAIR);
    ink.limb([x - 1, y - 0.4], [x + 11.6, y - 0.4], 1, IRON);
    for (const [i, o] of [-6.4, -3.2, 0, 3.2, 6.4].entries())
      candle(ink, [m + o, y - 1], 5 - Math.abs(o) * 0.3, i !== 1, wave + i);
  } else if (g === 'coalhair')
    for (const o of [-4, 0, 4]) lightAt(ink, [m + o, y + 0.6], 6 - Math.abs(o) * 0.4, wave + o);
  else if (g === 'snuffer') {
    // It goes over a candle. It turns out it goes over a head.
    for (let j = 0; j <= 15; j++) {
      const w = 0.8 + (j / 15) ** 1.2 * 7;
      ink.form(y - 14 + j, y - 13 + j, () => [m - w, m + w - 0.8], IRON);
    }
    ink.limb([m - 7.6, y + 1.4], [m + 7, y + 1.4], 1.1, LIGHT);
    ink.limb([m - 4.4, y - 5.6], [m + 3.8, y - 5.6], 0.6, LIGHT);
    ink.blob(m, y - 14.6, 1.9, 1.9, LIGHT);
  } else if (g === 'burntcrown') {
    ink.form(y - 2.4, y + 1.2, () => [m - 6.4, m + 5.8], SOOT);
    for (const [o, h] of [
      [-6, 7],
      [-3, 11],
      [0, 8],
      [3, 12],
      [6, 6],
    ] as const) {
      ink.leaf([m + o, y - 1], [m + o * 1.2, y - h], 2.6, SOOT);
    }
  } else if (g === 'deadcandles') {
    ink.blob(m, y - 0.4, 8.4, 2.6, DUSK);
    for (const [i, o] of [-7, -3.6, 0, 3.6, 7].entries())
      candle(ink, [m + o, y - 1.6], 8 - Math.abs(o) * 0.5, i === 2, wave + i);
  }
}

/** The mouth, and everything that has gone into it; `gape` is how wide it is open, 0 to 1. */
export function gullet(ink: Ink, [x, y]: Pt, w: number, h: number, gape: number, wave: number): void {
  const open = h * (0.7 + gape * 0.3);
  ink.blob(x, y, w, open, ['g', 'g', 'g']);
  ink.blob(x, y + open * 0.4, w * 0.66, open * 0.5, ['v', '3', 'v']);
  ink.blob(x + Math.sin(wave) * 0.6, y + open * 0.42, w * 0.4, open * 0.34, ['2', '1', '2']);
  ink.blob(x, y + open * 0.46, w * 0.2, open * 0.2, ['Y', 'W', 'Y']);
  const n = Math.max(5, Math.round(w / 2.2));
  for (let i = 0; i <= n; i++) {
    const u = lerp(-0.9, 0.9, i / n);
    const edge = Math.sqrt(1 - u * u) * open;
    ink.leaf([x + u * w, y - edge - 0.6], [x + u * w * 0.94, y - edge + open * 0.5], 2.6, WAX);
    ink.leaf([x + u * w * 0.96 + 1, y + edge + 0.6], [x + u * w * 0.9 + 1, y + edge - open * 0.42], 2.4, WAX);
  }
}
