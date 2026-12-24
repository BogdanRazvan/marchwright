/**
 * Heads, wool, beds and wings of the Dreamwalkers (spec 0159): faces as grids, the rest drawn as shapes.
 * k l m skin, h i j hair, F eyes, P Q R S dusk mauve, 0 % & moon-pale lilac, T U V the side's colour, W z d D linen,
 * Y G H 8 gold, n e f night, a b c v sand, r q u crimson, 1 2 3 fire.
 */
import { part } from '../build';
import { panel } from './hourHeads';
import { lerp, type Ink, type Pt, type Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type DreamFace =
  | 'asleep'
  | 'oneeye'
  | 'dreamer'
  | 'tired'
  | 'visor'
  | 'cockcrow'
  | 'grey'
  | 'hag'
  | 'mare'
  | 'yawning'
  | 'ramface'
  | 'dozing'
  | 'twinkle'
  | 'hooded'
  | 'sandface'
  | 'staring'
  | 'keen'
  | 'owl'
  | 'sheep';
export const DREAM_FACES: Readonly<Record<DreamFace, readonly string[]>> = {
  /** Do not wake her. Nobody has managed it. */
  asleep: art(`
    ..hhhkkkkl..
    .hhhkkkkkhi.
    .hkkkkkkkhi.
    .hkkkkkkkhi.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .krkkkkkrlm.
    .kkkkllkklm.
    ..kkkkFklm..
    ...kkkklm...
    ....llm.....
  `),
  /** One is enough to steer by. */
  oneeye: art(`
    ..kkkkkkkl..
    .hkkkkkkkhi.
    .hkkkkkkkhi.
    .hjjkkkjjhi.
    .kkkkkkWFlm.
    .kFFkkkWFlm.
    .krkkkkkrlm.
    .kkkkllkklm.
    ..kFkkFklm..
    ...kFFklm...
    ....llm.....
  `),
  dreamer: art(`
    ..kkkkkkkl..
    .hkkkkkkkhi.
    .hkkkkkkkhi.
    .hkkkkkkkhi.
    .kkkkkkkklm.
    .kPPkkkPPlm.
    .kFFkkkFFlm.
    .krkkllkrlm.
    ..kkkkkklm..
    ...krrklm...
    ....llm.....
  `),
  /** On duty since Tuesday. */
  tired: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kWWkkkWWlm.
    .kWFkkkWFlm.
    .kQQkkkQQlm.
    .kkkkllkklm.
    .kkjjjjjkm..
    ..kkFFklm...
    ....llm.....
  `),
  visor: art(`
    ..ssssttt5..
    .sssssttt55.
    .sWssstttt5.
    .sWssstttt5.
    .sssssttt55.
    .GGGGGGGGGH.
    .sFFFssFFF5.
    .ssssYsttt5.
    .sFsFYsFtF5.
    ..sFsYFtF5..
    ...ssYtt5...
  `),
  /** He crows. */
  cockcrow: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .hhhkkkhhhm.
    .kkkkkkkklm.
    .kWFkkkWFlm.
    .krkkkkkrlm.
    .hhhkllhhhi.
    hhhFFFFFhhhi
    hhhrFFFrhhii
    .hhhhhhhhii.
    ..rrhhhrqi..
  `),
  grey: art(`
    ..hkkhkkhl..
    .hhkkkhkkhi.
    .hkkkkkkkhi.
    .hFkkkkkFhi.
    .kFFkkkFFlm.
    .k0Fkkk0Flm.
    .kkkkkkkklm.
    .kkkkllkklm.
    ..kFFFFFlm..
    ...kWWklm...
    ....llm.....
  `),
  hag: art(`
    .hhkkkkkkhi.
    .hkkkkkkkhi.
    .hjjkkkjjhi.
    .kkFjkjFklm.
    .kF1kkkF1lm.
    .kmkkkkkllkl
    .kkkkkkklkkm
    .kkkFFFFlmm.
    ..kkWkWklm..
    ...kkkkkkl..
    .....lmmm...
  `),
  mare: art(`
    ..kkkkkkkl..
    .hkkkkkkkhi.
    .hkkkkkkkhi.
    .hFFkkkFFhi.
    .kFFkkkFFlm.
    .k1FkkkF1lm.
    .kkkkkkkklm.
    .kkkkllkklm.
    ..kkPPPklm..
    ...kkkklm...
    ....llm.....
  `),
  yawning: art(`
    ..hhkkkhhi..
    .hhkkkkkhhi.
    .hkkkkkkkhi.
    .kjjkkkjjlm.
    .kFFkkkFFlm.
    .kkkkkkkklm.
    .krklklkrlm.
    .kkkFFFkklm.
    ..kkFrFklm..
    ...kFFklm...
    ....llm.....
  `),
  ramface: art(`
    .WWWWWWWWzz.
    .WWkkkkkWzz.
    .Wkkkkkkkzd.
    .Wjjkkkjjzd.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .WWkkllkWzd.
    WWWWFFFWWzzd
    WWWWWWWWWzzd
    .WWWWWWWzzd.
    ..WWWWWzzd..
  `),
  dozing: art(`
    ..WWWWWWzz..
    .WWkkkkkWzz.
    .Wkkkkkkkzd.
    .kjjkkkjjlm.
    .kkkkkkkklm.
    .kFFkkkFFlm.
    .krkkllkrlm.
    .kkkFFFkklm.
    ..WWWWWWzd..
    ..WWWWWzzd..
    ...WWWzzd...
  `),
  /** He has a little something for you. */
  twinkle: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .hhhkkkhhhm.
    .kkFkkkFklm.
    .kFkFkFkFlm.
    .krkkkkkrlm.
    .hhhkllhhhi.
    hhhhFFFhhhhi
    hhhhhhhhhhii
    hhhhhhhhhhii
    .hhhhhhhhii.
  `),
  hooded: art(`
    ..PPPPPQQR..
    .PPFFFFFQQR.
    .PFFFFFFFQR.
    .PFFFFFFFFR.
    .PFYYFFYYFR.
    .PFFFFFFFFR.
    .PFhhhhhhFR.
    .PhhhhhhhiR.
    ..hhhhhhhi..
    ..hhh.hhii..
    ..hh...hi...
  `),
  sandface: art(`
    .aaaaaaaabb.
    .aaaaaaaabb.
    .cccaaacccb.
    .aFFaaaFFbb.
    .aY1aaaY1bc.
    .aaaaaaabbc.
    .aaaabbaabc.
    .aFFFFFFFbc.
    .aaFFFFFabc.
    aaaaaaaabbcc
    aaaaaaaabbcc
  `),
  staring: art(`
    .hhhkkkkhhi.
    .hkkkkkkkhi.
    .kkkkkkkklm.
    .QWWWkWWWQm.
    .WWWWkWWWWm.
    .WWFWkWFWWm.
    .QWWWkWWWQm.
    .kQQkkkQQlm.
    ..kkkkkklm..
    ...kFFklm...
    ....llm.....
  `),
  keen: art(`
    .PPPPPPPQQR.
    .PPkkkkkQQR.
    .PkkkkkkkQR.
    .PWWWkWWWQR.
    .PWFWkWFWQR.
    .PWWWkWWWQR.
    .PkQkkkQklR.
    .PPkkllklQR.
    ..PkhhhklR..
    ...PhhhiR...
    ....hhi.....
  `),
  /** Every eye he has. */
  owl: art(`
    ..WWWWWWzz..
    .WWWWWWWWzz.
    .WGGGWGGGWz.
    .GYYYGYYYGz.
    .GYFYGYFYGz.
    .GYYYGYYYGz.
    .WGGGYGGGWz.
    .WWWWYGWWzd.
    ..WWzGWzzd..
    ...WWWzzd...
    ....Wzd.....
  `),
  sheep: art(`
    ............
    ..QQQQQQQR..
    .QPPPPPPQQR.
    .QPPPPPPQQR.
    .QPFFPPFFQR.
    .QPPPPPPPQR.
    ..PPPPPPQR..
    ..PPFPPFQR..
    ...PPFFQR...
    ....PQQR....
    ............
  `),
};

export type DreamGear =
  | 'plain'
  | 'braids'
  | 'cloudhair'
  | 'starhair'
  | 'bedhead'
  | 'wildhair'
  | 'haghair'
  | 'marehorns'
  | 'ramhorns'
  | 'deephood'
  | 'owltufts';

const MAUVE: Tones = ['P', 'Q', 'R'];
const MOON: Tones = ['0', '%', '&'];
const LINEN: Tones = ['W', 'z', 'd'];
const GOLD: Tones = ['Y', 'G', 'H'];
const HAIR: Tones = ['h', 'i', 'j'];
const NIGHT: Tones = ['n', 'e', 'f'];

/** Wool: a heap of curls over an oval, each with its own shadow. */
export function wool(
  ink: Ink,
  [x, y]: Pt,
  rx: number,
  ry: number,
  [a, b, c]: Tones,
  n: number,
  wave: number,
): void {
  ink.blob(x, y, rx * 0.9, ry * 0.9, [b, b, c]);
  const curl = (px: number, py: number, r: number): void => {
    ink.blob(px + 0.8, py + 0.9, r, r, [c, c, c]);
    ink.blob(px, py, r, r, py < y + ry * 0.25 ? [a, a, a] : [a, b, b]);
  };
  const size = Math.max(1.3, Math.min(rx, ry) * 0.3);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + 0.3;
    curl(x + Math.cos(ang) * rx * 0.84, y + Math.sin(ang) * ry * 0.82 + Math.sin(wave + i) * 0.25, size);
  }
  for (let r = size; r < ry * 0.72; r += size * 1.9)
    for (let i = 0; i < Math.round((rx * r * 5) / (ry * size * 2.6)); i++) {
      const ang = (i / Math.round((rx * r * 5) / (ry * size * 2.6))) * Math.PI * 2 + r;
      curl(x + ((Math.cos(ang) * r) / ry) * rx, y + Math.sin(ang) * r, size * 0.86);
    }
}
/** A ram's horn, wound round itself; `s` is the side it hangs on. */
export function ramHorn(ink: Ink, [x, y]: Pt, r: number, s: 1 | -1, tones: Tones): void {
  for (let i = 0; i <= 22; i++) {
    const u = i / 22;
    const a = -Math.PI * 0.6 + u * Math.PI * 2.05;
    const d = r * (1 - u * 0.62);
    const w = Math.max(0.9, r * 0.36 * (1 - u * 0.6));
    ink.blob(
      x + s * (Math.cos(a) * d + r * 0.3),
      y + Math.sin(a) * d,
      w,
      w,
      i % 4 === 3 ? [tones[1], tones[2], tones[2]] : tones,
    );
  }
}
/** Patchwork: whatever is drawn in `on` turns to squares of these ramps, tone for tone. */
export function patches(
  ink: Ink,
  [x0, x1]: Pt,
  [y0, y1]: Pt,
  on: string,
  to: readonly string[],
  size: number,
): void {
  for (let y = Math.round(y0); y <= y1; y++)
    for (let x = Math.round(x0); x <= x1; x++) {
      const i = on.indexOf(ink.get(x, y) || '!');
      if (i < 0) continue;
      const [cx, cy] = [Math.floor((x - Math.round(x0)) / size), Math.floor((y - Math.round(y0)) / size)];
      ink.set(x, y, (to[(cx * 2 + cy * 3) % to.length] as string).charAt(i));
    }
}
/** A pillow with its corners pulled out. */
export function pillow(ink: Ink, [x, y]: Pt, w: number, h: number, tones: Tones): void {
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const)
    ink.leaf([x + u * w * 0.4, y + v * h * 0.3], [x + u * (w + 1.6), y + v * (h + 0.8)], 2.6, tones);
  ink.blob(x, y, w, h, tones);
  ink.limb([x - w * 0.3, y + h * 0.2], [x + w * 0.3, y + h * 0.36], 0.4, [tones[2], tones[2], tones[2]]);
}
/** An open eye, and what it is looking at. */
export function openEye(ink: Ink, [x, y]: Pt, r: number, iris: Tones): void {
  panel(
    ink,
    [
      [x - r * 1.7, y],
      [x - r * 0.6, y - r],
      [x + r * 0.6, y - r],
      [x + r * 1.7, y],
      [x + r * 0.6, y + r],
      [x - r * 0.6, y + r],
    ],
    () => 'W',
  );
  ink.blob(x + 0.3, y, Math.max(1, r * 0.72), Math.max(1, r * 0.8), iris);
  ink.set(x + 0.3, y, 'F');
}
/** A cloud to stand something on. */
export function cloudBank(ink: Ink, x: number, foot: number, half: number, wave: number): void {
  for (let i = -3; i <= 3; i++) {
    const r = 5.4 - Math.abs(i) * 0.9;
    const cy = foot - r + 0.6 + (i % 2 ? Math.sin(wave + i) * 0.4 : 0);
    ink.blob(x + (i / 3) * half, Math.min(foot - r + 0.4, cy), r * 1.5, r, ['0', '%', '&']);
  }
  ink.form(foot - 2, foot, () => [x - half, x + half - 1], ['%', '%', '&']);
}

export function gearBehind(ink: Ink, g: DreamGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'braids') {
    ink.blob(m - 0.6, y + 4, 6.8, 6, HAIR);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        ink.blob(m + s * (6 + i * 0.4) + drift * i * 0.2, y + 8 + i * 3, 2.2 - i * 0.2, 2, HAIR);
  } else if (g === 'cloudhair') {
    for (const [ox, oy, r] of [
      [-7, 2, 5],
      [-10, 7, 5],
      [-8, 12, 4.4],
      [6, 4, 4.4],
      [8, 9, 3.8],
      [-1, 0, 6],
    ] as const)
      ink.blob(m + ox, y + oy + Math.sin(wave + ox) * 0.6, r, r * 0.9, HAIR);
  } else if (g === 'starhair') {
    ink.blob(m - 0.6, y + 4, 7.2, 6.6, HAIR);
    for (const [ox, oy, w] of [
      [-19, 6, 6],
      [-23, 13, 6],
      [-19, 20, 5],
    ] as const)
      ink.leaf([m - 3, y + 3], [m + ox + drift * 1.4, y + oy + Math.sin(wave + oy) * 1.4], w, HAIR);
    for (const [ox, oy] of [
      [-10, 6],
      [-14, 12],
      [-9, 14],
      [-17, 9],
    ] as const)
      ink.set(m + ox + drift, y + oy, 'W');
  } else if (g === 'bedhead') {
    ink.blob(m, y + 4, 7, 5.6, HAIR);
    for (const [ox, oy] of [
      [-11, 0],
      [-11, 6],
      [11, 1],
      [10, 7],
      [-9, 11],
    ] as const)
      ink.leaf([m, y + 4], [m + ox, y + oy + drift * 0.5], 3.4, HAIR);
  } else if (g === 'wildhair') {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.86 + i * 0.12) + Math.sin(wave + i) * 0.05;
      ink.leaf([m, y + 5], [m + Math.cos(a) * 16, y + 5 + Math.sin(a) * 12 + (i < 2 ? 5 : 0)], 4.4, HAIR);
    }
    ink.leaf([m - 2, y + 4], [m - 15 + drift * 1.6, y + 18], 5, HAIR);
  } else if (g === 'haghair') {
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.72 + i * 0.075) + Math.sin(wave + i) * 0.05;
      ink.leaf([m + 1, y + 4], [m + Math.cos(a) * (24 - i), y + 8 - Math.sin(a) * 18 + 6], 5, HAIR);
    }
    ink.blob(m, y + 4, 7.4, 6.4, HAIR);
  } else if (g === 'marehorns') {
    for (let i = 0; i < 7; i++)
      ink.leaf([m - 1, y + 2 + i], [m - 14 - (i % 2) * 4 + drift, y - 1 + i * 4], 4, i % 2 ? MAUVE : HAIR);
    ink.blob(m - 0.4, y + 4, 7, 6.4, HAIR);
  } else if (g === 'ramhorns') wool(ink, [m, y + 4], 9, 8, LINEN, 9, wave);
  else if (g === 'deephood') {
    ink.blob(m - 1, y + 4, 8, 8, MAUVE);
    ink.leaf([m - 3, y], [m - 13, y + 4 + drift], 7, MAUVE);
  } else if (g === 'owltufts') {
    ink.blob(m, y + 5, 8, 8, LINEN);
    for (const s of [-1, 1]) ink.leaf([m + s * 4, y + 1], [m + s * 11, y - 5], 3.6, MOON);
  }
}

export function gearOver(ink: Ink, g: DreamGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  if (g === 'wildhair' || g === 'bedhead')
    for (const o of [-4, -1, 3])
      ink.leaf([m + o, y], [m + o * 1.3 + 1, y + 4 + Math.sin(wave + o) * 0.3], 2, HAIR);
  else if (g === 'marehorns')
    for (const s of [-1, 1]) {
      ink.limb([m + s * 5, y + 2], [m + s * 10, y - 2], 1.8, MAUVE);
      ink.leaf([m + s * 9.4, y - 1], [m + s * 11, y - 12], 3.2, MOON);
    }
  else if (g === 'ramhorns') for (const s of [-1, 1] as const) ramHorn(ink, [m + s * 7, y + 4], 5.4, s, GOLD);
  else if (g === 'cloudhair' || g === 'braids' || g === 'starhair')
    ink.form(y - 1.4, y + 1.4, (t) => [m - 4 - t * 2, m + 3.4 + t * 2], HAIR);
}

/** One feathered wing with an eye at the end of every plume; `s` is the side, `open` how far it is spread. */
export function eyedWing(ink: Ink, [x, y]: Pt, s: 1 | -1, open: number, wave: number): void {
  const plume = (a: number, long: number, r: number, tones: Tones): Pt => {
    const on = (u: number): Pt => [x + s * Math.cos(a) * long * u, y + Math.sin(a) * long * u];
    ink.limb(on(0.1), on(1), r + 0.7, NIGHT);
    ink.limb(on(0.1), on(1), r, tones);
    return on(0.94);
  };
  for (let i = 5; i >= 0; i--) {
    const a = lerp(-1.1, 0.95, i / 5) + Math.sin(wave + i * 0.6) * 0.03 - open * 0.2;
    const tip = plume(a, 33 - Math.abs(i - 1.4) * 2, 3.2, i % 2 ? MOON : MAUVE);
    openEye(ink, tip, 2, i % 2 ? GOLD : ['1', '2', '3']);
  }
  for (let i = 4; i >= 0; i--) plume(lerp(-0.9, 0.9, i / 4) - open * 0.2, 17, 2.8, i % 2 ? MAUVE : LINEN);
}
/** A hand of shadow, on however long an arm it needs. */
export function shadeArm(ink: Ink, from: Pt, elbow: Pt, to: Pt): void {
  ink.limb(from, elbow, 1.8, NIGHT);
  ink.limb(elbow, to, 1.4, NIGHT);
  const a = Math.atan2(to[1] - elbow[1], to[0] - elbow[0]);
  for (const o of [-0.7, -0.25, 0.2, 0.65])
    ink.leaf(to, [to[0] + Math.cos(a + o) * 6, to[1] + Math.sin(a + o) * 6], 1.7, NIGHT);
}
