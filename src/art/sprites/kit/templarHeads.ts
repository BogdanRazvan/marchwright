/**
 * Heads of the Templars (spec 0140): faces 13 wide, hair, beards, helms and hats worn over them. k l m skin,
 * r the brows, E F the eyes, h i j hair, A B C D armour, e f g n headwear, G H I trim, T U V the side's
 * colour, L M N leather, Y Z gold, W z d white linen, a b c holy light, K O embers.
 */
import { part } from '../build';
import type { Worn } from './frostHeads';

const art = (block: string): readonly string[] => part('', block).rows;

export type TemplarFace = 'man' | 'youth' | 'gaunt' | 'round' | 'skull';
export const TEMPLAR_FACES: Readonly<Record<TemplarFace, readonly string[]>> = {
  man: art(`
    ....kkkkkk...
    ..kkkkkkkkl..
    .kkkkkkkkkll.
    .kkkkkkkkkll.
    .krrrkkrrrl..
    .lkEFlkkEFl..
    .lkkklkkklll.
    .lllllkkkll..
    ..llmlllmmm..
    ..lmmooommm..
    ...lllllmm...
    ....mmmm.....
  `),
  /** Round cheeks, wide eyes, no jaw yet. */
  youth: art(`
    ....kkkkkk...
    ..kkkkkkkkk..
    .kkkkkkkkkkl.
    .kkrrkkkrrkl.
    .kkEFkkkEFkl.
    .kkEFkkkEFkl.
    .klkkkkkkllk.
    .kkkkkllkkkl.
    ..kkkkkkkkl..
    ..lkkkmmkll..
    ...llkkkll...
    .....lll.....
  `),
  /** Fasting has hollowed the cheeks. */
  gaunt: art(`
    ....kkkkkk...
    ..kkkkkkkkl..
    .kkkkkkkkkkl.
    .kkkkkkkkkll.
    .krrrkkrrrl..
    .kmEFlkmEFl..
    .kkmllkkmll..
    ..kkklkkkl...
    ..mkkllkkm...
    ..mmkmmmkm...
    ...mkkklm....
    ....kkll.....
    ....lmm......
  `),
  /** Well fed: jowls, a broad nose, eyes shut in a smile. */
  round: art(`
    ....kkkkkk...
    ..kkkkkkkkk..
    .kkkkkkkkkkl.
    kkkkkkkkkkkll
    kkrrrkkkrrrll
    kkkkkkkkkkkkl
    kkooklkkooklm
    klkkklllkkkll
    kkkkkllmkkkll
    .kkmkkkkkmkl.
    .llkmmmmmkll.
    ..lllkkklll..
    ....lllll....
  `),
  /** Bare bone, embers in the sockets. */
  skull: art(`
    ....WWWWWW...
    ..WWWWWWWWz..
    .WWWWWWWWWzz.
    .WWWWWWWWWzz.
    .WoooWWoooz..
    .zoKOoWoKOo..
    .WoOoozoOoz..
    .zWWWooWWzd..
    ..zzWWWWzd...
    ..zWoWoWod...
    ..zzoWoWod...
    ...zzzzdd....
  `),
};

export type TemplarHair = 'mop' | 'long' | 'tonsure' | 'short' | 'white';
export const TEMPLAR_HAIR: Readonly<Record<TemplarHair, Worn>> = {
  mop: {
    at: [-2, -3],
    rows: art(`
      .....h.hhh.h....
      ....hhhhhhhhi...
      ..hhhhihhhhihi..
      ..hhhihhihhhhii.
      .hhhihhhihhihhi.
      .hhihh.hih.ihii.
      .hhhi..hi...hii.
      .hhi........iii.
      .hhi.........i..
      ..hi............
      ..ii............
    `),
  },
  /** Falls past the shoulders on both sides of a helm. */
  long: {
    at: [-3, 1],
    rows: art(`
      ..hh..........hh..
      ..hhi.........hii.
      .hhhi.........hii.
      .hhhi.........hhi.
      .hhii.........hii.
      .hhhi.........hhi.
      .hhii........hhii.
      hhhi.........hhii.
      hhhii.......hhii..
      hhhi........hhii..
      hhii........hii...
      hhii........hhi...
      .hhi........hii...
      .hii.........i....
      ..hi..............
    `),
  },
  /** Shaved on top, a ring of hair left. */
  tonsure: {
    at: [-1, 0],
    rows: art(`
      ...............
      ...............
      hh...........hi
      hhh.........hii
      hhhh.......hhii
      hhh..........ii
      hhi..........ii
      .hi..........i.
    `),
  },
  short: {
    at: [-1, -2],
    rows: art(`
      ....hhhhhhh....
      ..hhhhhhhhhii..
      .hhhhihhhhhiii.
      .hhhhhhhhihhii.
      hhhhi......hii.
      hhhi........ii.
      hhi............
      hhi............
      .hi............
    `),
  },
  white: {
    at: [-3, -2],
    rows: art(`
      .....hhhhhhhh.....
      ...hhhhhhhhhhii...
      ..hhhhihhhhihhii..
      ..hhhihhhihhhhii..
      .hhhhi......hhii..
      .hhhi........hii..
      .hhii........hii..
      hhhi.........hhi..
      hhii.........hii..
      hhhi........hhii..
      .hhii.......hii...
      .hhhi.......hi....
      ..hhi.............
      ..hi..............
    `),
  },
};

export type TemplarBeard = 'black' | 'red' | 'moustache' | 'white' | 'goatee' | 'stubble';
export const TEMPLAR_BEARDS: Readonly<Record<TemplarBeard, Worn>> = {
  /** Broad and square, a hand deep. */
  black: {
    at: [-1, 6],
    rows: art(`
      .hh.........i..
      .hhh......hii..
      .hhhhhhhhhhii..
      .hhhhiiiihhii..
      .hhhiooooihii..
      .hhhhhhhhhhii..
      .hhihhihhihii..
      ..hhihhihhii...
      ..hhhihhihii...
      ...hhhihhii....
      ....hiihii.....
    `),
  },
  /** A bush with two plaits. */
  red: {
    at: [-2, 6],
    rows: art(`
      ..hh.........hi..
      ..hhhh.....hhii..
      .hhhhhhhhhhhhii..
      .hhihhiiiihhhhii.
      .hhhhioooohhihii.
      .hhihhhhhhhhihii.
      .hhhhihhihhhhii..
      ..hhihhhhihhii...
      ..hhhh.hh.hhii...
      ...hhi....hhi....
      ...YYZ....YYZ....
      ...hhi....hhi....
      ....h......h.....
    `),
  },
  moustache: {
    at: [1, 7],
    rows: art(`
      ...hhhhhh..
      .hhhhiihhii
      hhh.....hii
      hi.......i.
    `),
  },
  /** To the belt, combed to a point. */
  white: {
    at: [-1, 6],
    rows: art(`
      .hh........hi..
      .hhhh....hhii..
      .hhhhhhhhhhii..
      .hhhhiiiihhii..
      ..hhhooohhii...
      ..hhhhhhhhii...
      ..hhihhhihii...
      ..hhihhhihii...
      ...hhihhhii....
      ...hhihihii....
      ....hihhii.....
      ....hhhii......
      .....hhi.......
      .....hi........
    `),
  },
  goatee: {
    at: [2, 7],
    rows: art(`
      .hhhhhhh.
      .h.....i.
      .h.....i.
      ..hhhii..
      ...hhi...
      ....h....
    `),
  },
  stubble: {
    at: [1, 7],
    rows: art(`
      i........i.
      .ihi.ihii..
      .i.....ii..
      ..ihihii...
      ...iii.....
    `),
  },
};

export type TemplarGear =
  | 'featherhat'
  | 'greenhood'
  | 'kettle'
  | 'coif'
  | 'greathelm'
  | 'crossedhelm'
  | 'nasal'
  | 'circlet'
  | 'crown'
  | 'skullcap'
  | 'mitre'
  | 'ironcrown'
  | 'bigkettle';
export const TEMPLAR_GEAR: Readonly<Record<TemplarGear, Worn>> = {
  /** A wide felt hat, a long white feather in its band. */
  featherhat: {
    at: [-5, -7],
    rows: art(`
      .WWWz.................
      WWWWWWz...............
      ..zWWWWWz.eeeee.......
      ....zzWWWeeeeeff......
      .......zWWeeeffffg....
      .......eeeWWeffffg....
      .......TTTTTWUUUUV....
      ..eeeeeeeeeefffffffg..
      eeeeeefffffffffffffgg.
      ..ggggggggnnnnnngggggg
    `),
  },
  /** A deep hood with a tail down the back. */
  greenhood: {
    at: [-4, -4],
    rows: art(`
      ........eeeee......
      .....eeeeeefffg....
      ....eeeeeffffffg...
      ...eeeefffffffffg..
      ..eeeefgggggggffg..
      ..eeefgn......gfgg.
      ..eeefg........fgg.
      ..eeefg........fgg.
      .eeeefg........fg..
      .eeeefg.......ffg..
      eeeeeffg.....ffg...
      eeeeefffg...ffgg...
      eeeefffffffffffgg..
      eeegfffffffffffgg..
      ee..gggffffgggg....
      e..................
    `),
  },
  /** A war hat: a tall skull and a brim that shades the eyes. */
  kettle: {
    at: [-4, -6],
    rows: art(`
      ........eeee.........
      ......eeeefffg.......
      .....eeeeeffffg......
      .....eeeeffffffg.....
      ....eeeeefffffffg....
      ....GGGGGGGGHHHHH....
      ..eeeeeeeeefffffffg..
      eeeeeeeeefffffffffggg
      .ggggnnnnnnnnnnnngggg
    `),
  },
  /** His master's, too big for him: it slips over one eye. */
  bigkettle: {
    at: [-4, -7],
    rows: art(`
      .......eeeee........
      .....eeeeeffff......
      ....eeeeeffffffg....
      ....eeeeffffffffg...
      ...eeeeeffffffffg...
      ...GGGGGGGGGHHHHHg..
      .eeeeeeeeefffffffgg.
      eeeeeeeefffffffffffg
      nnnneeeeeffffffffggg
      ...nnnnnngggggggnn..
      ...N.....nnnnnn..N..
      ...N..............N.
      ....N.............N.
      ....N............N..
    `),
  },
  coif: {
    at: [-2, -3],
    rows: art(`
      .....AAAAAA.....
      ...AABABABBB....
      ..AABABABABBC...
      .AABABABABABCC..
      .ABABCCCCCCBABC.
      .BABC......CBCC.
      .ABAC.......BAC.
      .BABC.......CBC.
      .ABAC.......BAC.
      .BABBC.....CBC..
      .ABABAC...CBAC..
      .BABABABABABCC..
      ..BABABABABCC...
      ...CCBABACC.....
    `),
  },
  /** Flat topped, a cross of brass over the slit. */
  greathelm: {
    at: [-1, -4],
    rows: art(`
      ...eeeeeeff....
      .eeeeeefffffg..
      .eeeeeefffffg..
      eeeeefffffffgg.
      eeeeffGGffffgg.
      eeeeffGGffffgg.
      eeGGGGGGGGGHHg.
      eoooooGGoooong.
      eeGGGGGGGGGHHg.
      eeeeffGGffffgg.
      eeefofGGofofgg.
      eeeeffGGfffogg.
      eeefofGGofofgg.
      .eeeffHHffffg..
      ..effffffffgg..
      ....ggggggg....
    `),
  },
  /** Gilded, crowned, a white cross over the whole face, light behind the slit. */
  crossedhelm: {
    at: [-2, -6],
    rows: art(`
      ..Y....YY....Y...
      ..YY..YYYY..YZ...
      ..YYYYYYYZZZZZ...
      ..YTYYYTYYZTZZ...
      ..eeeeeeffffffg..
      ..eeeeeWWfffffg..
      .eeeeeeWWffffffg.
      .eeeeeeWWffffffg.
      .eWWWWWWWWWWWzfg.
      .eoaaaoWWoaaaong.
      .eWWWWWWWWWWWzfg.
      .eeeeefWWffffffg.
      .eeefofWWfofoffg.
      .eeeeefWWffffogg.
      ..eeefoWWfofofg..
      ..eeeefWzfffffg..
      ...efffffffffg...
      .....gggggggg....
    `),
  },
  /** A pointed helm with a bar over the nose. */
  nasal: {
    at: [-2, -7],
    rows: art(`
      .......GH.......
      ......eefg......
      .....eeeffg.....
      ....eeeefffg....
      ...eeeeefffgg...
      ...eeeeffffgg...
      ..eeeeefffffgg..
      ..GGGGGGGGHHHH..
      ..gnnn.ef.nnng..
      .......ef.......
      .......ef.......
      .......eg.......
      .......fg.......
    `),
  },
  circlet: {
    at: [0, -1],
    rows: art(`
      ......Y......
      ..Y..YaY..Y..
      .YYYYYYYZZZZ.
      .Z...ZZZ...Z.
    `),
  },
  /** A high crown of gold, light caught in its points. */
  crown: {
    at: [-2, -8],
    rows: art(`
      .......a........
      .......Y........
      ..a...YYY...a...
      ..Y...YYY...Y...
      ..YY.YYaYY.YZ...
      ..YYYYYYYYYZZ...
      ..YaYYYYYZaZZ...
      ..YYYY~~YYZZZ...
      ..ZZZZZZZZZZZ...
    `),
  },
  skullcap: {
    at: [0, -2],
    rows: art(`
      .....eeee....
      ...eeeefff...
      ..eeeefffffg.
      .eeeeffffffg.
      .gggggnnnnnn.
    `),
  },
  /** A bishop's mitre, tall and cleft, gold down its middle, its lappets hanging behind. */
  mitre: {
    at: [-2, -13],
    rows: art(`
      .......G........
      ......eGGf......
      .....eeGGff.....
      ....eeeGGfff....
      ....eeeGGfffg...
      ...eeeeGGffffg..
      ...eGGGGGGGGHg..
      ...eGGGGGGGGHg..
      ...eeeeGGffffg..
      ...eeeeGGffffg..
      ...eeeeGGffffg..
      ...eeeeGGffffg..
      ...GGaGGGGaGHH..
      ...GGGGGGGGHHH..
      ..GG........HH..
      ..GH........HI..
      ..GH............
      .GGH............
      .GH.............
      .~~.............
    `),
  },
  /** Black iron grown into the bone. */
  ironcrown: {
    at: [-3, -7],
    rows: art(`
      .........e.........
      ..e.....eff.....f..
      ..eef...eff...eff..
      ...eef.eeffg.effg..
      ...eeefeeffgeffgg..
      ...eeeeeefffffffg..
      ...eOeeeOfffOffOg..
      ...gggggggggggggn..
      ...ee..........fg..
      ...ee..........fg..
      ...eee........ffg..
      ....ee........fg...
      ....eef......ffg...
      .....ef......fg....
    `),
  },
};
