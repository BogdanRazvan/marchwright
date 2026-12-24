/**
 * Heads of the Dragon Cult (spec 0154): faces as grids, and what goes behind and over them drawn as shapes, so
 * a horn can curve. k l m skin, h i j hair, F eyes, 0 % & scales, P Q R S the Cult's red, T U V the side's colour,
 * Y G H gold, I J K iron, W z d bone, 1 2 3 fire.
 */
import { part } from '../build';
import { dragonHead, flame } from './dragons';
import type { Ink, Pt, Tones } from './ink';

const art = (block: string): readonly string[] => part('', block).rows;

export type CultFace =
  | 'young'
  | 'branded'
  | 'priest'
  | 'guard'
  | 'grim'
  | 'monk'
  | 'smoking'
  | 'burning'
  | 'jowls'
  | 'clerk'
  | 'miser'
  | 'flyer'
  | 'lancer'
  | 'lord';
export const CULT_FACES: Readonly<Record<CultFace, readonly string[]>> = {
  /** Has not been told what happens to the acolytes. */
  young: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kWFkkkWFlm.
    .kkkkkkkklm.
    .krkkklkrlm.
    .kkkkkkkklm.
    ..kkkFFklm..
    ...kkkklm...
    ....llm.....
  `),
  /** The brand goes on over the eye. He asked for it there. */
  branded: art(`
    ..kkrkkrkl..
    .kkrrkrrkll.
    .kkkrrrkklm.
    .jjjkrkjjjm.
    .k1Fkkk1Flm.
    .kkkkkkkklm.
    .mkkkklmkkm.
    .kkWFWFWklm.
    .kkFFFFFklm.
    ..kkkkklmm..
    ...lllmm....
  `),
  priest: art(`
    ..lllllllm..
    .lllllllmmm.
    .mmmlllmmmm.
    .jjjlllmjjm.
    .l2FlllL2mm.
    .llllllmlmm.
    .0lllllmll%.
    .hhhhhhhhhi.
    .hhhFFFhhhi.
    ..hhhhhhhi..
    ...hhhhii...
  `),
  guard: art(`
    .kkkkkkkkll.
    .kkkkkkkkll.
    .kkkkkkkklm.
    .jjjkkkjjjm.
    .kkFkkkFklm.
    kkkkkkllklmm
    .0kkkklmk0m.
    .jjjjjjjjjj.
    .jjjFFFFjjj.
    ..jjjjjjjj..
    ...jjjjjj...
  `),
  grim: art(`
    .kkkkkkkkll.
    .0kkkkkkk0%.
    .0%kkkkk0%&.
    .jjjkkkjjjm.
    .kYFkkkYFlm.
    kkkkkkllklmm
    .0%kkklmk0&.
    .%0kkkkk0%&.
    .k%FFFFF%lm.
    .kkkkkkkklm.
    ..llllllmm..
  `),
  monk: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkrkkklm.
    .jjjkkkjjjm.
    .kkFkkkFklm.
    .kkkkkkkklm.
    .kkkkklmklm.
    .kjkkkkkjlm.
    ..jjFFFjjm..
    ...jjjjjm...
    ....jjj.....
  `),
  /** It has to come out somewhere. */
  smoking: art(`
    ..kkkkkkkl..
    .0kkkkkk0%l.
    .0%kkkk0%&m.
    .jjjkkkjjjm.
    .k1Fkkk1Flm.
    .kkkkkkkklm.
    .0kkkFlFk%m.
    .kkkkkkkklm.
    ..k22112km..
    ...3222lm...
    ....lmm.....
  `),
  burning: art(`
    ..00%%%%%&..
    .000%%%%%&&.
    .0%%%%%%%%&.
    .&&&%%%&&&@.
    .%11%%%11%&.
    .%1Y%%%1Y%&.
    .0%%%F%F%&&.
    .2%%%%%%%2&.
    .221YYY122..
    ..2211122...
    ...32223....
  `),
  jowls: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kkFkkkFklm.
    kkkkkllkkllm
    krkkkklmkrlm
    kkkhhhhhkklm
    kkkkFFFkkllm
    .kkkkkkkllm.
    ..klllllmm..
  `),
  /** One lens. The other was spent. */
  clerk: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .hhhkkYYYjm.
    .kkFkYWaaYm.
    .kkkkYaFaYm.
    .kkkkkYYYlm.
    .khhhhhhhlm.
    ..kkFFFklm..
    ...hhhhi....
    ....hi......
  `),
  miser: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kmmkkkmmlm.
    .hhhhkhhhhm.
    .mYFmkmYFmm.
    .mkkkkkkkmm.
    .hhkkklmkhi.
    hhhhhhhhhhhi
    hhhYFFFYhhii
    hhhhhhhhhhii
    .hhhhhhhhii.
  `),
  flyer: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .kjjkkkjjlm.
    .kkFkkkFklm.
    .krkkkkkrlm.
    .kkkkklmklm.
    .kkkkkkkklm.
    ..kkWWWklm..
    ...kkkklm...
    ....llm.....
  `),
  lancer: art(`
    ..kkkkkkkl..
    .kkkkkkkkll.
    .kkkkkkkklm.
    .jjjkkkjjjm.
    .kkFkkkFklm.
    .kkkkkkkklm.
    .kkkkklmklm.
    .kjjjjjjjlm.
    ..kkFFFklm..
    ...jjjjj....
    ....jjj.....
  `),
  /** He and the dragon have started to look like each other. */
  lord: art(`
    ..00%%%%%&..
    .000%%%%%&&.
    .0%%%%%%%%&.
    .&&&%%%&&&@.
    .%1F%%%1F%&.
    .%%%%%%%%&&.
    .0%%%F%F%&&.
    .h%%%%%%%hi.
    .hhWFFFWhhi.
    ..hhhhhhhi..
    ...hhhhii...
  `),
};

export type CultGear =
  | 'cowl'
  | 'band'
  | 'skullmitre'
  | 'scalecap'
  | 'finhelm'
  | 'dragonhelm'
  | 'topknot'
  | 'nubs'
  | 'firehair'
  | 'coincap'
  | 'broadhat'
  | 'goldmitre'
  | 'goggles'
  | 'winghelm'
  | 'horncrown';

const RED: Tones = ['P', 'Q', 'R'];
const GOLD: Tones = ['Y', 'G', 'H'];
const IRON: Tones = ['I', 'J', 'K'];
const HAIR: Tones = ['h', 'i', 'j'];
const BONE: Tones = ['W', 'z', 'd'];
const TEAM: Tones = ['T', 'U', 'V'];
const LEATHER: Tones = ['L', 'M', 'N'];

/** A horn in two bends. */
function horn(ink: Ink, a: Pt, b: Pt, c: Pt, r: number, t: Tones): void {
  ink.limb(a, b, r, t);
  ink.limb(b, c, r * 0.6, t);
}

/** What shows behind the face, whose top left is at x, y. */
export function gearBehind(ink: Ink, g: CultGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  if (g === 'cowl') {
    ink.blob(m, y + 4, 8, 8.4, RED);
    ink.limb([m - 6, y + 9], [m + 6, y + 10], 3, RED);
    ink.leaf([m - 5, y], [m - 11, y - 1 + Math.sin(wave) * 0.4], 2.6, RED);
  }
  if (g === 'skullmitre') {
    ink.blob(m, y + 4, 8, 8, ['Q', 'R', 'S']);
    ink.limb([m - 6, y + 8], [m - 7, y + 14], 2.4, RED);
    ink.limb([m + 6, y + 8], [m + 6, y + 13], 2.2, ['Q', 'R', 'S']);
  }
  if (g === 'firehair') {
    for (const [dx, h] of [
      [-5, 12],
      [-1.6, 17],
      [2.4, 18],
      [6, 12],
    ] as const)
      flame(ink, [m + dx, y + 1], h, 3.4, wave + dx);
    ink.blob(m, y + 3, 6.4, 6, ['2', '2', '3']);
  }
  if (g === 'winghelm' || g === 'horncrown') ink.blob(m, y + 3.4, 7, 7, g === 'winghelm' ? GOLD : IRON);
  if (g === 'goldmitre') ink.blob(m, y + 3, 7.4, 7, ['P', 'Q', 'R']);
  if (g === 'finhelm' || g === 'scalecap') ink.blob(m, y + 3, 7, 6.6, g === 'finhelm' ? RED : IRON);
}

export function gearOver(ink: Ink, g: CultGear, x: number, y: number, wave: number): void {
  const m = x + 5.6;
  const brow = (t: Tones, up = 0, r = 1.1, wide = 5.6): void =>
    ink.limb([m - wide, y + 1.4 - up], [m + wide, y + 1.4 - up], r, t);
  if (g === 'cowl') {
    // The hood's lip, and two stitched horns nobody made him add.
    for (let a = -2.7; a < -0.4; a += 0.12)
      ink.limb(
        [m + Math.cos(a) * 6.6, y + 5 + Math.sin(a) * 6.8],
        [m + Math.cos(a) * 7, y + 5 + Math.sin(a) * 7.2],
        1.2,
        RED,
      );
    ink.limb([m - 6.4, y + 3], [m - 5.6, y + 10], 1.3, RED);
    ink.limb([m + 6.4, y + 3], [m + 5.4, y + 10], 1.3, ['Q', 'R', 'S']);
    for (const s of [-1, 1])
      horn(ink, [m + s * 4, y - 2], [m + s * 5.6, y - 4.6], [m + s * 5, y - 6.6], 1.2, BONE);
    ink.blob(m, y - 1.4, 1.2, 1.2, ['Y', '1', '2']);
  } else if (g === 'band') {
    brow(IRON, -0.2, 1.2);
    for (const s of [-1, 1])
      horn(ink, [m + s * 5, y + 1], [m + s * 8.6, y - 2.4], [m + s * 7.6, y - 7], 1.7, BONE);
    for (const o of [-3, 0, 3]) ink.limb([m + o, y + 0.6], [m + o, y - 1.4], 0.6, IRON);
  } else if (g === 'skullmitre') {
    // It looks where he looks.
    dragonHead(
      ink,
      [m - 1, y - 3.6],
      { z: 0.82, horns: 1, tones: BONE, far: ['z', 'd', 'D'], eye: ['1', '2', '2'] },
      0,
    );
    brow(GOLD, -0.4, 0.9);
  } else if (g === 'scalecap') {
    ink.form(y - 4, y + 2, (t) => [m - 3 - Math.sqrt(t) * 3.4, m + 3 + Math.sqrt(t) * 3], IRON);
    brow(IRON, -0.4, 1.2, 7);
    ink.limb([m, y - 4], [m + 0.2, y + 5], 0.7, IRON);
    for (let i = 0; i < 4; i++)
      ink.leaf([m - 3 + i * 0.4, y - 4 + i], [m - 5 - i * 1.4, y - 6.4 + i * 1.8], 1.4, RED);
    for (const s of [-6, 6]) ink.limb([m + s, y + 2], [m + s * 0.94, y + 8], 1.2, IRON);
  } else if (g === 'finhelm') {
    ink.form(y - 4, y + 2, (t) => [m - 3 - Math.sqrt(t) * 3.6, m + 3 + Math.sqrt(t) * 3.4], RED);
    brow(GOLD, -0.6, 1);
    // A fin, ear to nape.
    for (let i = 0; i < 6; i++) {
      const a = -0.2 - i * 0.42;
      ink.leaf(
        [m + Math.sin(a) * 5, y + 1 - Math.cos(a) * 5],
        [m + Math.sin(a) * 13 - 1, y + 2 - Math.cos(a) * 12],
        2,
        i % 2 ? TEAM : ['U', 'V', 'X'],
      );
    }
    for (const s of [-6, 6])
      ink.leaf([m + s, y + 2], [m + s * 0.8, y + 10], 2, s < 0 ? RED : ['Q', 'R', 'S']);
    horn(ink, [m + 2, y - 2], [m + 4, y - 6], [m + 2.6, y - 9], 1.4, BONE);
  } else if (g === 'topknot') {
    ink.limb([m - 1, y], [m - 1, y - 3], 2, HAIR);
    ink.blob(m - 1.6, y - 4.6, 2.6, 2.4, HAIR);
    ink.limb([m - 3, y - 2.6], [m + 1, y - 2.6], 0.8, TEAM);
    ink.leaf([m - 3, y - 5], [m - 8, y - 3 + Math.sin(wave) * 0.6], 1.6, HAIR);
    ink.limb([m - 4.6, y + 1], [m - 5, y + 4], 0.9, HAIR);
  } else if (g === 'nubs') {
    for (const [dx, dy] of [
      [-3.4, -4],
      [0, -5.6],
      [3.4, -4],
    ] as const)
      ink.leaf([m + dx * 0.8, y + 1.6], [m + dx - 1.4, y + dy + Math.sin(wave + dx) * 0.5], 2.2, [
        'q',
        'r',
        'u',
      ]);
    for (const s of [-1, 1])
      horn(ink, [m + s * 4.4, y + 0.6], [m + s * 7.4, y - 3], [m + s * 6.6, y - 7], 1.6, BONE);
  } else if (g === 'firehair') {
    for (const s of [-1, 1])
      horn(ink, [m + s * 4.6, y + 1], [m + s * 9, y - 1.6], [m + s * 10, y - 8], 2, ['I', 'J', 'K']);
    for (const s of [-1, 1]) ink.set(m + s * 10, y - 8, '1');
  } else if (g === 'coincap') {
    ink.form(y - 3, y + 2, (t) => [m - 2.6 - Math.sqrt(t) * 3.6, m + 2.6 + Math.sqrt(t) * 3], RED);
    brow(GOLD, -0.4, 0.8);
    for (let i = 0; i < 5; i++) ink.blob(m - 5 + i * 2.5, y + 3 + (i % 2) * 0.4, 1, 1, GOLD);
    ink.blob(m, y - 3.6, 1.6, 1.6, GOLD);
  } else if (g === 'broadhat') {
    ink.limb([m - 10, y + 1.4], [m + 9.6, y + 1], 1.2, RED);
    ink.form(y - 6, y + 1, (t) => [m - 4 - t * 1.4, m + 3.6 + t * 1.4], RED);
    ink.limb([m - 5.4, y - 0.6], [m + 5, y - 0.8], 0.9, GOLD);
    ink.leaf([m - 4, y - 1], [m - 9, y - 9 + Math.sin(wave) * 0.6], 2, TEAM);
    ink.blob(m + 2, y - 0.8, 1.4, 1.4, ['Y', 'Y', 'G']);
  } else if (g === 'goldmitre') {
    // Three crowns. Two of them were other people's.
    for (let i = 0; i < 3; i++) {
      const [yy, r] = [y + 0.6 - i * 4.6, 6.4 - i * 1.4];
      ink.limb([m - r, yy], [m + r, yy], 1.3, GOLD);
      for (let j = -2; j <= 2; j++)
        ink.leaf([m + j * r * 0.48, yy], [m + j * r * 0.54, yy - 4.4], 1.1, j % 2 ? GOLD : ['Y', 'Y', 'G']);
      ink.blob(m, yy, 1, 1, [i % 2 ? 'a' : 'r', i % 2 ? '2' : 'q', 'u']);
    }
  } else if (g === 'goggles') {
    ink.form(y - 3.4, y + 2.4, (t) => [m - 2.8 - Math.sqrt(t) * 3.6, m + 2.8 + Math.sqrt(t) * 3], LEATHER);
    for (const s of [-6, 6]) ink.limb([m + s, y + 1], [m + s * 0.9, y + 8], 1.4, LEATHER);
    ink.limb([m - 6, y + 0.4], [m + 6, y + 0.4], 0.7, IRON);
    for (const o of [-1.4, 3.4]) ink.blob(m + o, y + 0.2, 2, 1.8, ['W', 'a', 'J']);
    ink.leaf([m - 5, y + 8], [m - 13, y + 7 + Math.sin(wave) * 1.4], 1.8, TEAM);
  } else if (g === 'winghelm') {
    ink.form(y - 4, y + 2, (t) => [m - 3 - Math.sqrt(t) * 3.4, m + 3 + Math.sqrt(t) * 3.4], GOLD);
    brow(RED, -0.6, 0.9);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        ink.leaf(
          [m + s * 5, y + 1 + i],
          [m + s * (9 + i), y - 8 + i * 4.4],
          1.7,
          s < 0 ? ['P', 'Q', 'R'] : ['Q', 'R', 'S'],
        );
    for (const s of [-6, 6]) ink.limb([m + s, y + 2], [m + s * 0.9, y + 8], 1.3, GOLD);
    ink.leaf([m, y - 3], [m - 4, y - 10], 1.8, TEAM);
  } else if (g === 'horncrown') {
    brow(IRON, -0.2, 1.4);
    for (const s of [-1, 1]) {
      horn(ink, [m + s * 5, y + 1], [m + s * 10, y - 3], [m + s * 9, y - 11], 2.2, IRON);
      horn(ink, [m + s * 3, y], [m + s * 5, y - 5], [m + s * 4, y - 9.6], 1.5, IRON);
      ink.set(m + s * 9, y - 11, '1');
      ink.set(m + s * 4, y - 9.6, '1');
    }
    ink.blob(m, y + 1, 1.5, 1.5, ['Y', '1', '2']);
  }
}
