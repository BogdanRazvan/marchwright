/**
 * Heads of the Mirror Order (spec 0155): faces as grids, and what goes behind and over them drawn as shapes.
 * k l m skin, h i j hair, F eyes, P Q R S mirror silver, a b c glass, T U V the side's colour, Y G H gold,
 * I J K iron, W z d linen, 1 2 3 fire, r q u / 0 % & / 4 9 g red, green and violet panes.
 */
import { part } from '../build';
import type { Ink, Pt, Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type MirrorFace =
  | 'boy'
  | 'calm'
  | 'grin'
  | 'sharp'
  | 'clear'
  | 'old'
  | 'spectacled'
  | 'kind'
  | 'serene'
  | 'abbess'
  | 'mask'
  | 'half'
  | 'copy'
  | 'child'
  | 'pane'
  | 'broken';
export const MIRROR_FACES: Readonly<Record<MirrorFace, readonly string[]>> = {
  boy: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .krkkklkrlm.
    .kkkkkkkklm.
    ..kkFFkklm..
    ...kkkklm...
    ....llm.....
  `),
  /** Silver down one cheek, where the glass has got in. */
  calm: art(`
    ..kkkkkkkP..
    .kkkkkkkPPQ.
    .kkkkkkkkPQ.
    .jjjkkkjjPQ.
    .kFFkkkFFQR.
    .kkkkkkkkQR.
    .kkkkklmPQR.
    .kkkkkkkPQR.
    ..kkFFFklQ..
    ...kkkklm...
    ....llm.....
  `),
  grin: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .jjjkkkjjjm.
    .kkFkkkFklm.
    .kkkkkkkklm.
    .kkkkklmklm.
    .kFkkkkkFlm.
    ..kWWWWWlm..
    ...kkkklm...
    ....llm.....
  `),
  sharp: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .jjkkkkkjjm.
    .kFFkkkFFlm.
    .kkkkkkkkPm.
    .kkkkklmPQm.
    .kkkkkkPPQm.
    ..kkkrrPQm..
    ...kkkklm...
    ....llm.....
  `),
  /** You can see the arrow through her. */
  clear: art(`
    ..WaaaaaaW..
    .WaaaaaaWab.
    .aaaaaaWabb.
    .bbbaaabbbc.
    .aSSaaaSSbc.
    .aaaaaaaabc.
    .aaaaabcabc.
    .Waaaaaaabc.
    ..aaaSSabc..
    ...aaaabc...
    ....bbc.....
  `),
  old: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kmkkmkkmlm.
    .hhhkkkkkkm.
    .kkFkkkkklm.
    .kmkkkllklm.
    hhkkkkllmhhi
    hhhhhhhhhhhi
    .hhhFFFhhhi.
    ..hhhhhhhi..
    ...hhhhii...
  `),
  spectacled: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .GGGGkGGGGm.
    .GWaGGGWaGm.
    .GabGkGabGm.
    .kGGklmGGlm.
    .khhhhhhhlm.
    ..kkFFFklm..
    ...hhhhi....
    ....hi......
  `),
  kind: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kFFkkkFFlm.
    .krkkkkkrlm.
    .kkkkklmklm.
    .kkkkkkkklm.
    ..kkrrrklm..
    ...kkkklm...
    ....llm.....
  `),
  /** Eyes shut. One tear, and it is quicksilver. */
  serene: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kkkkkkkklm.
    .FFFkkkFFFm.
    .kkkkkkkPlm.
    .kkkkklmQlm.
    .kkkkkkkPlm.
    ..kkkrrkQm..
    ...kkkklm...
    ....llm.....
  `),
  abbess: art(`
    ..WWaaaaab..
    .WWaaaaaabb.
    .Waaaaaaabc.
    .aRRaaaRRbc.
    .aWSaaaWSbc.
    .aaaaaaaabc.
    .aaaaabcabc.
    .aaaaaaaabc.
    ..aaaRRabc..
    ...aaaabc...
    ....bbc.....
  `),
  /** Nobody yet. */
  mask: art(`
    ..PPPPPPPQ..
    .PWWPPPPPQQ.
    .PWPPPPPPQR.
    .PPPPPPPPQR.
    .PSSPPPSSQR.
    .PSSPPPSSQR.
    .PPPPPPPPQR.
    .PPPPPPPPQR.
    ..PPPPPPQR..
    ...PPPPQR...
    ....QQR.....
  `),
  /** The left half is him. The right half is getting there. */
  half: art(`
    ..kkkkWPPQ..
    .kkkkkWPPPQ.
    .kkkkkWPPQR.
    .jjjkkWPPQR.
    .kkFkkWSSQR.
    .kkkkkWSSQR.
    .kkkkkWPPQR.
    .kkkkkWPPQR.
    ..kkFFWPQR..
    ...kkkWQR...
    ....llR.....
  `),
  /** Better than the original, which has a chin. */
  copy: art(`
    ..WWPPPSPQ..
    .WWPPPSPPPQ.
    .WPPPPSPPQR.
    .PSSPPGPSSR.
    .PWWPGPPWWR.
    .PPPPGPPPQR.
    .PPPGQRPPQR.
    .PPPPGPPPQR.
    ..PPSSGPQR..
    ...PPPGR....
    ....QQ......
  `),
  child: art(`
    ..WWaaaaab..
    .WWaaaaaabb.
    .Waaaaaaabc.
    .aFFaaaFFbc.
    .FWFFaFWFFc.
    .FFFFaFFFFc.
    .aFFaaaFFbc.
    .a4aaaaa4bc.
    ..aaFFFabc..
    ...aaaabc...
    ....bbc.....
  `),
  /** Cut like a gem, with a face put in because people asked. */
  pane: art(`
    ..WWWaabbb..
    .WWaaYGabbb.
    .Waaa4gaabb.
    .aaaaaaaabc.
    .aRRaaaRRbc.
    .aWSaaaWSbc.
    .aaaaaaaabc.
    .aaaaabcabc.
    ..aaaRRabc..
    ...aaabc....
    ....bc......
  `),
  /** One eye still works. The other is where the light gets out. */
  broken: art(`
    ..WWaaaaab..
    .WWaaa9aabb.
    .Waaa9aaabc.
    .aRRa9a9Sbc.
    .aSSaa9444c.
    .aWSa944W49.
    .aaaaa9449c.
    .aaaaab9abc.
    ..aaSSSabc..
    ...aaaabc...
    ....bbc.....
  `),
};

export type MirrorGear =
  | 'crop'
  | 'cowl'
  | 'speculum'
  | 'fringe'
  | 'braid'
  | 'prisms'
  | 'loupe'
  | 'lamphat'
  | 'sunlens'
  | 'wimple'
  | 'veil'
  | 'mooncrown'
  | 'hood'
  | 'halfhood'
  | 'glasscrown'
  | 'crystals'
  | 'panes'
  | 'adrift';

export const SILVER: Tones = ['P', 'Q', 'R'];
export const FAR_SILVER: Tones = ['Q', 'R', 'S'];
export const GLASS: Tones = ['a', 'b', 'c'];
const DEEP: Tones = ['R', 'S', 'S'];
const GOLD: Tones = ['Y', 'G', 'H'];
const IRON: Tones = ['I', 'J', 'K'];
const HAIR: Tones = ['h', 'i', 'j'];
const LINEN: Tones = ['W', 'z', 'd'];
const TEAM: Tones = ['T', 'U', 'V'];
/** The colours white light comes apart into. */
export const PANES: readonly Tones[] = [
  ['r', 'q', 'u'],
  ['Y', 'G', 'H'],
  ['0', '%', '&'],
  ['a', 'b', 'c'],
  ['4', '9', 'g'],
];

/** A cut crystal: lit down one side, dark down the other. */
export function crystal(ink: Ink, a: Pt, b: Pt, half: number, [lit, body, dark]: Tones): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  for (let t = 0; t <= len; t += 0.4) {
    const u = t / len;
    const w = half * (u < 0.35 ? 0.45 + (u / 0.35) * 0.55 : (1 - u) / 0.65);
    for (let s = -w; s <= w; s += 0.4) {
      const left = -uy * s < 0 || (Math.abs(uy) < 0.3 && ux * s < 0);
      const ch = Math.abs(s) < 0.35 && u > 0.2 ? 'W' : left ? lit : s * s > w * w * 0.4 ? dark : body;
      ink.set(a[0] + ux * t - uy * s, a[1] + uy * t + ux * s, ch);
    }
  }
}

/** A looking glass: an oval pane, what is in it running dark to light, and a glint that moves with `wave`. */
export function looking(ink: Ink, cx: number, cy: number, rx: number, ry: number, wave: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const [u, v] = [(x - cx) / rx, (y - cy) / ry];
      if (u * u + v * v > 1) continue;
      const g = x - cx + (y - cy) * 0.8 + Math.sin(wave) * 1.5;
      const at = g / Math.max(rx, ry);
      ink.set(
        x,
        y,
        Math.abs(at + 0.36) < 0.13 || Math.abs(at + 0.04) < 0.06
          ? 'W'
          : at < -0.1
            ? 'P'
            : at < 0.5
              ? 'Q'
              : 'R',
      );
    }
}

export function gearBehind(ink: Ink, g: MirrorGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const drift = Math.sin(wave);
  if (g === 'cowl') {
    ink.blob(m, y + 4, 8, 8.4, FAR_SILVER);
    ink.limb([m - 6, y + 9], [m + 6, y + 10], 3, SILVER);
  } else if (g === 'fringe') {
    ink.blob(m - 1, y + 3, 7.6, 6.6, HAIR);
    for (const [dx, dy] of [
      [-10, 1],
      [-9.6, 6],
      [-7, 10],
    ] as const)
      ink.leaf([m - 3, y + 4], [m + dx, y + dy + drift * 0.5], 2.4, HAIR);
  } else if (g === 'braid') {
    ink.blob(m, y + 3, 7.2, 7, HAIR);
    for (let i = 0; i < 6; i++)
      ink.blob(
        m - 6.4 - i * 0.5 + drift * i * 0.16,
        y + 7 + i * 3.2,
        2.7 - i * 0.2,
        2.1,
        i % 2 ? HAIR : ['i', 'j', 'j'],
      );
    ink.limb([m - 10, y + 25], [m - 8, y + 25], 1, TEAM);
  } else if (g === 'prisms') {
    ink.blob(m, y + 4, 7.4, 7.4, LINEN);
    for (const o of [-5.6, -3, 4.6])
      ink.limb([m + o, y + 6], [m + o * 1.3 - 1 + drift * 0.8, y + 23 - Math.abs(o)], 2.2, LINEN);
  } else if (g === 'loupe') {
    for (const [dx, dy] of [
      [-10, 0],
      [-10.6, 4.6],
      [-8, 9],
      [8.6, 1],
      [8.8, 5.6],
    ] as const)
      ink.leaf([m + Math.sign(dx) * 3.4, y + 5], [m + dx, y + dy], 2.4, HAIR);
  } else if (g === 'lamphat') ink.blob(m, y + 5, 7.2, 6.4, HAIR);
  else if (g === 'wimple' || g === 'veil' || g === 'mooncrown') {
    const long = { wimple: 13, veil: 34, mooncrown: 26 }[g];
    const cloth: Tones = g === 'wimple' ? FAR_SILVER : LINEN;
    ink.blob(m, y + 4, 7.8, 7.6, cloth);
    ink.cloth({
      top: y + 5,
      bottom: y + long,
      edges: (t) => [m - 7.6 - t * 3 + drift * t, m + 7 + t * (g === 'veil' ? 2.4 : 0.6) + drift * t],
      tones: cloth,
      torn: 1,
      seed: 3,
    });
  } else if (g === 'hood' || g === 'halfhood') {
    ink.blob(m, y + 4.4, 8, 8.4, DEEP);
    ink.leaf([m - 4, y], [m - 11, y + 1 + drift * 0.4], 3, DEEP);
  } else if (g === 'glasscrown') ink.blob(m, y + 4, 7.2, 7, SILVER);
  else if (g === 'crystals')
    for (const [dx, dy] of [
      [-8, -3],
      [-9.6, 2],
      [-9, 7],
    ] as const)
      crystal(ink, [m - 2, y + 4], [m + dx, y + dy], 2.4, ['4', '9', 'g']);
}

export function gearOver(ink: Ink, g: MirrorGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const brow = (t: Tones, up = 0, r = 1.1, wide = 5.6): void =>
    ink.limb([m - wide, y + 1.4 - up], [m + wide, y + 1.4 - up], r, t);
  const dome = (high: number, wide: number, t: Tones): void =>
    ink.form(y - high, y + 2, (u) => [m - 2.8 - Math.sqrt(u) * wide, m + 2.8 + Math.sqrt(u) * wide], t);
  const lip = (t: Tones, r = 1.2): void => {
    for (let a = -2.8; a < -0.3; a += 0.12)
      ink.limb(
        [m + Math.cos(a) * 6.6, y + 5 + Math.sin(a) * 6.8],
        [m + Math.cos(a) * 7, y + 5 + Math.sin(a) * 7.2],
        r,
        t,
      );
    ink.limb([m - 6.4, y + 3], [m - 5.6, y + 10], r, t);
    ink.limb([m + 6.4, y + 3], [m + 5.4, y + 10], r, [t[1], t[2], t[2]]);
  };
  if (g === 'crop') {
    // They cut it with the edge of a mirror, on the first day.
    dome(3, 3.2, HAIR);
    for (let i = 0; i < 5; i++)
      ink.limb([m - 5 + i * 2.4, y + 1], [m - 5.4 + i * 2.4, y + 2.6 - (i % 2)], 0.9, HAIR);
    for (const s of [-5.8, 5.6]) ink.limb([m + s, y + 2], [m + s, y + 4.6], 0.9, HAIR);
  } else if (g === 'cowl') lip(SILVER, 1.5);
  else if (g === 'speculum') {
    // No face, only yours.
    ink.form(
      y - 5,
      y + 11,
      (u) => [m - 7 * Math.sin(0.5 + u * 1.9), m + 6.8 * Math.sin(0.5 + u * 1.9)],
      SILVER,
    );
    looking(ink, m, y + 3.4, 5.6, 7.4, wave);
    ink.limb([m - 5, y + 4.6], [m + 5, y + 4.6], 1.5, ['S', 'S', 'S']);
    for (const o of [-2.6, 2.8])
      ink.limb([m + o - 0.6, y + 4.6], [m + o + 0.6, y + 4.6], 0.8, ['W', 'W', 'a']);
    ink.limb([m, y + 6.6], [m, y + 11], 0.7, FAR_SILVER);
    brow(GOLD, 3.4, 0.9, 4.6);
    for (const [dx, h] of [
      [-5, 6],
      [-2.6, 10],
      [0, 13],
      [2.6, 10],
      [5, 6],
    ] as const)
      crystal(ink, [m + dx * 0.8, y - 3], [m + dx * 1.3, y - 4 - h], 1.7, GLASS);
  } else if (g === 'fringe') {
    dome(3, 3.4, HAIR);
    for (const [dx, dy] of [
      [-7, -5],
      [-2.6, -8],
      [2.6, -7],
      [7, -3.6],
    ] as const)
      ink.leaf([m + dx * 0.4, y + 1], [m + dx, y + dy], 2.6, HAIR);
    for (const [dx, dy] of [
      [6, 3],
      [3, 4],
      [-6, 4],
    ] as const)
      ink.leaf([m - 1, y - 1], [m + dx, y + dy], 2, HAIR);
    brow(TEAM, -0.4, 1);
    ink.leaf([m - 5, y + 2], [m - 11, y + 4 + Math.sin(wave) * 0.8], 1.6, TEAM);
  } else if (g === 'braid') {
    dome(3.6, 3.2, HAIR);
    // One pane, worn across the eyes: she aims with what it shows her.
    brow(IRON, 0.4, 0.8);
    ink.form(y + 2.6, y + 5.6, () => [m - 5.4, m + 5.6], GLASS);
    ink.limb([m - 3.6, y + 5], [m - 1.4, y + 3], 0.5, ['W', 'W', 'W']);
    ink.limb([m + 2, y + 5], [m + 4, y + 3], 0.5, ['W', 'W', 'W']);
  } else if (g === 'prisms') {
    dome(3, 3, LINEN);
    ink.limb([m - 5.6, y + 1], [m - 6.4, y + 8], 1.4, LINEN);
    brow(GOLD, -0.2, 0.9);
    PANES.forEach((t, i) =>
      crystal(ink, [m - 5 + i * 2.5, y + 0.6], [m - 8 + i * 4, y - 9 + Math.abs(i - 2) * 1.8], 1.8, t),
    );
  } else if (g === 'loupe') {
    dome(3, 3, TEAM);
    brow(['V', 'V', 'X'], 0, 0.8);
    // It has not come off since he was forty.
    ink.limb([m - 6, y + 2], [m + 3, y + 3.4], 0.8, ['L', 'M', 'N']);
    ink.blob(m + 3, y + 4.4, 3.6, 3.6, GOLD);
    ink.blob(m + 3.4, y + 4.4, 2.3, 2.3, ['W', 'a', 'b']);
    ink.blob(m + 3.6, y + 4.6, 0.9, 0.9, ['F', 'F', 'F']);
    ink.limb([m + 5.4, y + 1.6], [m + 7.4, y - 1], 0.8, GOLD);
  } else if (g === 'lamphat') {
    ink.limb([m - 10.4, y + 1.6], [m + 10, y + 1.6], 1.2, IRON);
    ink.form(y - 3, y + 1, (u) => [m - 5 - u, m + 5 + u], IRON);
    brow(TEAM, 1, 0.9, 6);
    // The lamp on top, lit.
    ink.form(y - 12, y - 4, () => [m - 3.6, m + 3.6], ['1', '1', '2']);
    ink.blob(m, y - 8, 1.6, 2.6, ['W', 'W', '1']);
    for (const s of [-4, 4]) ink.limb([m + s, y - 12], [m + s, y - 4], 0.6, IRON);
    ink.form(y - 16, y - 12, (u) => [m - 1 - u * 4.4, m + 1 + u * 4.4], IRON);
    ink.limb([m - 5, y - 4], [m + 5, y - 4], 0.8, IRON);
  } else if (g === 'sunlens') {
    // What he sees is much larger than you think. So is what sees it.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const far = i % 2 ? 12.6 : 15.6;
      ink.leaf(
        [m + Math.cos(a) * 7, y + 4 + Math.sin(a) * 7],
        [m + Math.cos(a) * far, y + 4 + Math.sin(a) * far],
        1.9,
        i % 2 ? ['1', '2', '3'] : GOLD,
      );
    }
    ink.blob(m, y + 4, 9.4, 9.4, GOLD);
    ink.blob(m, y + 4, 7.6, 7.6, ['W', 'a', 'b']);
    ink.blob(m + 0.6, y + 4.4, 4.8, 4, ['W', 'W', 'z']);
    ink.blob(m + 1.4, y + 4.4, 2.8, 2.8, ['1', '2', '3']);
    ink.blob(m + 1.6, y + 4.4, 1.3, 1.3, ['F', 'F', 'F']);
    ink.limb([m - 5, y + 1.6], [m - 2, y - 1.4], 0.7, ['W', 'W', 'W']);
  } else if (g === 'wimple' || g === 'veil' || g === 'mooncrown') {
    const cloth: Tones = g === 'wimple' ? SILVER : LINEN;
    dome(3.4, 3.8, cloth);
    ink.limb([m - 6, y + 1], [m - 5.8, y + 9], 1.4, cloth);
    ink.limb([m + 6, y + 1], [m + 5.6, y + 9], 1.3, [cloth[1], cloth[2], cloth[2]]);
    ink.limb([m - 5, y + 10.6], [m + 5, y + 10.6], 1.3, g === 'wimple' ? LINEN : cloth);
    if (g === 'wimple') brow(LINEN, 0, 0.9);
    else if (g === 'veil') {
      brow(GOLD, 0, 0.9);
      crystal(ink, [m, y + 2], [m, y - 6], 2, GLASS);
    } else {
      // A crescent, silvered on the inside, for the moon to look in.
      brow(GOLD, 0.4, 1.2);
      for (let a = -0.45; a < Math.PI + 0.45; a += 0.05) {
        const w = 2.8 * Math.sin(((a + 0.45) / (Math.PI + 0.9)) * Math.PI);
        const at: Pt = [m + Math.cos(a) * 9, y - 9 + Math.sin(a) * 8];
        ink.blob(
          at[0],
          at[1],
          Math.max(0.8, w * 0.7),
          Math.max(0.8, w * 0.7),
          a > 1.5 ? ['W', 'P', 'Q'] : SILVER,
        );
      }
      ink.blob(m, y - 9.4, 3.4, 3.4, GLASS);
      ink.set(m - 1, y - 11, 'W');
    }
  } else if (g === 'hood' || g === 'halfhood') lip(g === 'hood' ? FAR_SILVER : TEAM, 1.5);
  else if (g === 'glasscrown') {
    brow(GOLD, 0.6, 1.1);
    for (const [dx, h] of [
      [-5, 7],
      [-1.8, 10],
      [1.8, 10],
      [5, 7],
    ] as const)
      crystal(ink, [m + dx, y], [m + dx * 1.5, y - h], 1.8, SILVER);
  } else if (g === 'crystals')
    for (const [dx, dy, i] of [
      [-6.4, -5, 4],
      [-2.6, -9, 3],
      [2, -8, 4],
      [6, -4, 3],
    ] as const)
      crystal(ink, [m + dx * 0.5, y + 2], [m + dx, y + dy], 2.3, PANES[i] as Tones);
  else if (g === 'panes' || g === 'adrift') {
    // A crown, and the same crown after.
    const off = g === 'adrift' ? 4 + Math.sin(wave) * 0.6 : 0;
    PANES.forEach((t, i) => {
      const o = i - 2;
      crystal(
        ink,
        [m + o * (2.6 + off * 0.3), y + 0.6 - off],
        [m + o * (4.4 + off * 0.3), y - 10 - off + Math.abs(o) * 2],
        1.7,
        t,
      );
    });
  }
}
