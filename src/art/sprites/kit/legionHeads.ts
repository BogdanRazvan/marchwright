/**
 * Heads of the Legion (spec 0149): faces, then hair or helmet over them, each placed from the face's top left.
 * k l m skin, r brows, E F eyes, h i j hair, A B C D the armour's metal, G H I gold, e f g n crest and cloth,
 * T U V the side's colour, a b c golden light, 5 6 7 8 iron. The horsehair crests are drawn by `legion.ts`.
 */
import { part } from '../build';

const art = (block: string): readonly string[] => part('', block).rows;
export interface LegionPiece {
  readonly at: readonly [number, number];
  readonly rows: readonly string[];
}

export type LegionFace =
  'boy' | 'stern' | 'greybeard' | 'runner' | 'bearded' | 'scarred' | 'patch' | 'woman' | 'matron' | 'noble';
export const LEGION_FACES: Readonly<Record<LegionFace, readonly string[]>> = {
  boy: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .krrkkkrrl.
    .kEFkkkEFl.
    .kEFkkkEFl.
    .kkkkkllkk.
    .mkkkkkkkl.
    .kkkkmmkkl.
    ..kkkkkkl..
    ...lkkkl...
  `),
  /** A Roman nose and a set jaw. */
  stern: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .krrrkkrrr.
    .kkEFkkEFl.
    .lkkkkkllkk
    .lkkkkkllkk
    .lkkkkkkml.
    .lkkmmmmkl.
    .llkkkkkkl.
    ..llkkkll..
  `),
  greybeard: art(`
    ...kkkkk...
    .kkllllkkl.
    .hhhkkkhhh.
    .kkEFkkEFl.
    .lkkkkkllkk
    .hikkkkllkk
    .hhhhhhhhi.
    .hhhmmmhhi.
    .ihhhhhhii.
    ..ihhhhii..
    ...ihhii...
  `),
  runner: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .krrkkkrrl.
    .kFFkkkFFl.
    .kkkkkkkkl.
    .kkkkkllkk.
    .mkkkkkkkl.
    .kkmWWWmkl.
    ..kkmmmkl..
    ...lkkkl...
  `),
  bearded: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .rrrrkrrrr.
    .kkEFkkEFl.
    .lkkkkkllkk
    .hikkkkllkk
    .hhhiiihhi.
    .hhimmmihi.
    .hihhhhhii.
    ..hihihii..
    ...hihi....
  `),
  scarred: art(`
    ...kkkkk...
    .kkkkkkmkl.
    .krrrkkmrr.
    .kkEFkkmFl.
    .lkkkkklmkk
    .lkkkkkllmk
    .iikkkkkkil
    .iimmmmmiil
    .liiiiiiil.
    ..liiiiil..
  `),
  /** One eye left, and a long white beard. */
  patch: art(`
    ...kkkkk...
    .FkkkllkkF.
    .hFFFkkhhh.
    .kFFFkkEFl.
    .lkFkkkllkk
    .hhkkkkllkk
    .hhhhhhhhh.
    .hhhmmmhhi.
    .hhhhhhhhi.
    .ihhihhhhi.
    ..hhihhii..
    ..ihhihii..
    ...ihhii...
    ....hii....
  `),
  woman: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .krrkkkrrl.
    .kFFkkkFFl.
    .kEFkkkEFl.
    .lkkkkklkl.
    .lkkkkkkkl.
    ..kkgffkl..
    ...lkkkl...
  `),
  matron: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .krrrkkrrr.
    .kFFkkkFFl.
    .kEFkkkEFl.
    .llkkkkllk.
    .lkkkkkkkl.
    ..kkgggkl..
    ...lkkkl...
  `),
  noble: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .krrkkkrrl.
    .kEFkkkEFl.
    .kkkkkkllk.
    .lkkkkkllkk
    .llkkkkkkl.
    .lkkkmmmkl.
    ..lkkkkkl..
    ...llkll...
  `),
};

/** A soldier's helmet: a bowl, a brow band, cheek guards, the neck guard behind. */
const HELM = `
    ....AABBB....
    ...ABBBBBC...
    ..ABBBBBBCC..
    ..ABBBBBBCC..
    .GGGGGGGGGGGH
    BABC......BC.
    BABC......BC.
    CABB......BC.
    DCBBC....BBC.
    .DCBC....BC..
    ...CC....C...
  `;

export type LegionGear =
  | 'helm'
  | 'bossed'
  | 'gildhelm'
  | 'wingcap'
  | 'curls'
  | 'headband'
  | 'visor'
  | 'whitemane'
  | 'braids'
  | 'veil'
  | 'eaglehelm'
  | 'laurel'
  | 'crownhelm';
export const LEGION_GEAR: Readonly<Record<LegionGear, LegionPiece>> = {
  helm: { at: [-1, -4], rows: art(HELM) },
  /** Gold studs and a reinforced brow. */
  bossed: {
    at: [-1, -4],
    rows: art(`
    ....AAGBB....
    ...ABBGBBC...
    ..ABGBGBGCC..
    ..ABBBGBBCC..
    GGGGGGGGGGGGH
    BHHHHHHHHHHI.
    BABC......BC.
    CABG......GC.
    DCBBC....BBC.
    IDCBC....BC..
    .I.CC....C...
  `),
  },
  gildhelm: {
    at: [-2, -4],
    rows: art(`
    ......GGHHH....
    ....GGHaHHHI...
    ...GHHaaaHHII..
    ...GHHHaHHHII..
    .GGGGGGGGGGGGGH
    GHHIIIIIIIIIIH.
    HGHI.......HI..
    HGHH.......HI..
    IHHHI.....HHI..
    JIIHHI...HHI...
    .JJIHI...HI....
  `),
  },
  /** A light cap with a wing on each side. */
  wingcap: {
    at: [-5, -7],
    rows: art(`
    a...................
    ba.................a
    bab...............ab
    .bab....GGHHH....bab
    .cbab..GHHHHHI..bab.
    ..cbabGHHHHHHIIbabc.
    ...cbbGGGGGGGGGbbc..
    ....cHIIIIIIIIIIc...
    .....HI.......HI....
    .....hi........i....
    .....hi.............
    ......i.............
  `),
  },
  curls: {
    at: [-1, -3],
    rows: art(`
    ...hhihhi....
    ..hihhihhij..
    .hhihhihhiij.
    .hiGGGGGGGHj.
    .hij......ij.
    .iij......j..
    .ij..........
    ..j..........
  `),
  },
  headband: {
    at: [-3, -3],
    rows: art(`
    .....hhihhi....
    ....hihhihij...
    ...hhihhihhij..
    ..ffeeeeeeeefg.
    .ffghj......j..
    fg.fij......j..
    ..fgij.........
    ..g..j.........
  `),
  },
  /** A gladiator's helmet: a wide brim and a grille, two eyes behind it. */
  visor: {
    at: [-3, -4],
    rows: art(`
    ......AABBB......
    .....ABBBBBC.....
    ....ABBBBBBCC....
    ....ABBBBBBCC....
    .GGGGGGGGGGGGGGH.
    GHHHIIIIIIIIIHHHI
    ...BADADADADABC..
    ...BaADADaADABC..
    ...BADADADADABC..
    ...CBDADADADBBC..
    ....CBDADADBBC...
    .....CBBBBBCC....
    ......CCCCC......
  `),
  },
  /** Bald on top, the rest of it white and wild. */
  whitemane: {
    at: [-2, 0],
    rows: art(`
    ..hh.......h...
    .hhh........hi.
    hhhi........ii.
    hhi.........i..
    hhii...........
    .hhi...........
    .hhii..........
    ..hii..........
    ...i...........
  `),
  },
  braids: {
    at: [-2, -4],
    rows: art(`
    .....AABBB.....
    ....ABBBBBC....
    ...ABBBBBBCC...
    ..GGGGGGGGGGH..
    ...hhhiihhhi...
    ..hhi......hi..
    ..hi........i..
    ..hh........hi.
    ..ih........ih.
    ..hi........hi.
    ..ih........ih.
    ..GG........GG.
    ..hi.........i.
  `),
  },
  veil: {
    at: [-3, -4],
    rows: art(`
    ......eeeef......
    ....eeeeeeffg....
    ...eeeeeeeffgg...
    ..eeeGGGGGGffgg..
    ..eeGhhhihhHfgg..
    ..eehhi...iifgg..
    ..eehi.....ifgg..
    ..eeh.......fgg..
    .eeef.......fggn.
    .eeef.......ffgn.
    .eeeff.....fffgn.
    .eeefff...ffffgn.
    eeeefff...ffffggn
  `),
  },
  /** An eagle's head over her own, its beak between her brows. */
  eaglehelm: {
    at: [-3, -7],
    rows: art(`
    .......aaabb......
    .....aaabbbbbc....
    ....aabbbbbbbcc...
    ...aabbbFWbbbFWc..
    ...abbbbbbbbbbcc..
    ..aabbbbbbGGGGc...
    ..abbbbbbGGHHHH...
    ..abhhhihh.GHI....
    ..abhi......Hi....
    .aabhi.......ic...
    .abchh.......hbc..
    .abchi.......hbc..
    .bbchhi.....hibc..
    ..bc.hi.....hi.c..
    ..c...h.....h.....
  `),
  },
  laurel: {
    at: [-2, -2],
    rows: art(`
    ....hhihhih....
    ...hihhihhij...
    .G.GhGhGhGhG...
    GHGHGHGHGHGHG..
    .Hhij......jG..
    ..hij......j...
    ...ij..........
    ...j...........
  `),
  },
  crownhelm: {
    at: [-2, -6],
    rows: art(`
    .......a.......
    ...a..aba..a...
    ...ba.aba.ab...
    ...bbabbbabbc..
    ...bbbbPbbbbc..
    .GGGGGGGGGGGGH.
    GHHHHHHHHHHHHI.
    HGHI.......HI..
    HGHI.......HI..
    IHHH.......HI..
    JIHHI.....HHI..
    .JIHHI...HHI...
  `),
  },
};

/** What is painted on the shields, half of it: the other half is its mirror. */
export const SHIELD_ART: Readonly<Record<1 | 2 | 3, readonly string[]>> = {
  1: art(`
    .......
    ......G
    ....GGG
    ..GGG.G
    .GGG...
    .GG..55
    .....56
    .....56
    .GG..66
    .GGG...
    ..GGG.G
    ....GGG
    ......G
    .......
  `),
  2: art(`
    G.....G
    .G...GG
    ..G.G.G
    .GGG..G
    GGG....
    GGGG...
    GG...GG
    G...GGG
    ....GGH
    .....HH
    GG.....
    GGGG...
    .GGG..G
    ..G.G.G
    .G...GG
    G.....G
  `),
  3: art(`
    ......G
    .....GG
    G....GG
    GG....G
    GGG..GG
    GGGGGGG
    .GGGGGG
    G.GGGGG
    .G..GGG
    G....GG
    G...G.G
    .G.G..G
    .GG...G
    ..GG.GG
    ...GGG.
    ......G
  `),
};
