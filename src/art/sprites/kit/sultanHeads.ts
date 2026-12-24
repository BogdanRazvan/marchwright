/**
 * Heads of the Sun Sultanate (spec 0147): faces 11 wide, then a beard, then what is worn over them, each placed
 * from the face's top left. k l m skin, r brows, E F eyes, h i j hair, e f g n headwear, G H I J gold,
 * T U V X the side's colour, W z d linen, K O q sun fire, a b c light, 5 6 7 8 sand, $ * ^ night.
 */
import { part } from '../build';

const art = (block: string): readonly string[] => part('', block).rows;
export interface HeadPiece {
  readonly at: readonly [number, number];
  readonly rows: readonly string[];
}

export type SultanFace = 'man' | 'woman' | 'veil' | 'chains' | 'void' | 'lion' | 'moon' | 'glow';
export const SULTAN_FACES: Readonly<Record<SultanFace, readonly string[]>> = {
  man: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .kkkkkkkll.
    krrrkkrrrll
    kkEFkkkEFll
    lkkkkkllkll
    .lkkkkmlll.
    .lkkkkkkll.
    ..lkmmmll..
    ...lllll...
  `),
  /** Eyes lined with kohl. */
  woman: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .kkkkkkkll.
    .kkkkkkkkl.
    kFFFkkkFFFl
    kkEFkkkEFkl
    .kkkkkkkll.
    .lkkkllkll.
    ..lkqqkll..
    ...lkkl....
  `),
  veil: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .kkkkkkkll.
    krrrkkrrrll
    kkEFkkkEFll
    eeeeeeeeeef
    eeefeeeffeg
    .eefeeefeg.
    ..eeeeefg..
    ...eefgg...
    ....fgg....
  `),
  /** Fine gold chains over the eyes. */
  chains: art(`
    ...kkkkk...
    .kkkkkkkkl.
    GGGGYYGGGGH
    GHGHGHGHGHI
    GHGHGHGHGHI
    .H.HkHkH.H.
    .kkkkkkkll.
    .lkkkllkll.
    ..lkqqkll..
    ...lkkl....
  `),
  /** Nothing in the hood but two lights. */
  void: art(`
    ...*****...
    .*********.
    .*^^^^^^^*.
    *^^^^^^^^^*
    ^Wa^^^^Wa^^
    ^ab^^^^ab^^
    .^^^^^^^^^.
    .5^^^^^^^7.
    ..56^^67...
    ...567.....
  `),
  /** A lion's mask in gold. */
  lion: art(`
    ..GG...GG..
    .GGHGGGHHI.
    GGGGGHHHHHI
    GJJGGHHJJHI
    GGKJGHJKHHI
    GHGGGHHHIHI
    .GHGJJJHII.
    .GGGHJHHHI.
    .HWJJJJJWI.
    ..HWJJJWI..
    ...HHHII...
  `),
  /** A silver mask, closed eyed, its mouth a line. */
  moon: art(`
    ...WWWWW...
    .WWWWWWWzz.
    .WWWWWWzzz.
    WWWWWWWzzzd
    W^^^WWz^^^d
    WWaWWWzzazd
    .WWWWWdzzd.
    .WWWWzzzzd.
    ..Wz***zd..
    ...zzzdd...
  `),
  glow: art(`
    ...kkkkk...
    .kkkkkkkkl.
    .kkkkkkkll.
    krrrkkrrrll
    kWakkkkWall
    lkkkkkllkll
    .lkkkkmlll.
    .lkkkkkkll.
    ..lkmmmll..
    ...lllll...
  `),
};

export type SultanBeard =
  'short' | 'fork' | 'long' | 'curled' | 'goatee' | 'round' | 'sage' | 'hooked' | 'sharp';
export const SULTAN_BEARDS: Readonly<Record<SultanBeard, HeadPiece>> = {
  short: {
    at: [-1, 4],
    rows: art(`
      h...........
      hh.........j
      hhh.......ij
      hhhhhhiiiiij
      .hhhhhiiiij.
      .hhhmmmiiij.
      ..hhhiiiij..
      ...hiiijj...
      ....iij.....
    `),
  },
  fork: {
    at: [-1, 5],
    rows: art(`
      h..........j
      hh........ij
      hhhhhiiiiiij
      .hhhhiiiiij.
      .hhhmmmiiij.
      ..hhhiiiij..
      ..hhi..iij..
      ..hhi..iij..
      ..hi....ij..
      ..h......j..
    `),
  },
  long: {
    at: [-1, 5],
    rows: art(`
      h..........j
      hh........ij
      hhhhhiiiiiij
      .hhhhiiiiij.
      .hhhmmmiiij.
      .hhhhiiiiij.
      .hhihhiijij.
      ..hhihiiij..
      ..hhihiijj..
      ...hhiiij...
      ...hhiij....
      ....hij.....
    `),
  },
  /** A moustache wide as a bull's horns. */
  curled: {
    at: [-5, 3],
    rows: art(`
      .hh..............ij.
      h..h............i..j
      hh................jj
      hhh............iij.
      .hhhh.hhhhiii.iiij..
      ..hhhhhhhiiiiiiij...
      ....hhhh..iiiij.....
    `),
  },
  goatee: {
    at: [2, 7],
    rows: art(`
      .hhiiij.
      h.....j.
      ..hii...
      ..hiij..
      ...ij...
      ...ij...
    `),
  },
  round: {
    at: [-1, 4],
    rows: art(`
      h..........j
      hh........ij
      hhh.hhiiiiij
      hhhhhhiiiiij
      hhhhmmmiiijj
      hhhhhiiiiijj
      .hhhhiiiijj.
      ..hhhiiijj..
      ...hhiijj...
    `),
  },
  /** White, down to the belt. */
  sage: {
    at: [-1, 5],
    rows: art(`
      h..........j
      hh.hhhiii.ij
      hhhhhhiiiiij
      .hhhmmmiiij.
      .hhihhiijij.
      .hhihhiijij.
      ..hhihiiij..
      ..hhihiijj..
      ..hhihiij...
      ...hhiiij...
      ...hhihij...
      ....hhij....
      ....hiij....
      .....hij....
      .....hj.....
      ......j.....
    `),
  },
  /** Two thin hooks and a beard that curls up like a slipper. */
  hooked: {
    at: [-1, 5],
    rows: art(`
      .h.........j.
      .h..hh.ii..j.
      ..hhhhhiiij..
      .............
      .....hhi.....
      .....hii.....
      ......hi.....
      ......hii....
      .......hi..j.
      ........iij..
    `),
  },
  sharp: {
    at: [0, 6],
    rows: art(`
      ..hhhiiij..
      h.hmmmmj..j
      hh.hhii..ij
      .hhhhiiiij.
      ..hhhiiij..
      ...hhiij...
      ...hhiij...
      ....hij....
      ....hij....
      .....j.....
    `),
  },
};

export type SultanGear =
  | 'turban'
  | 'keffiyeh'
  | 'plumedhelm'
  | 'hood'
  | 'tagelmust'
  | 'cowl'
  | 'smallwrap'
  | 'spikehelm'
  | 'bob'
  | 'braids'
  | 'suncrown'
  | 'fez'
  | 'featherturban'
  | 'circlet'
  | 'onion'
  | 'serpent'
  | 'moonhorns';
export const SULTAN_GEAR: Readonly<Record<SultanGear, HeadPiece>> = {
  /** Wound cloth, its end loose down the back. */
  turban: {
    at: [-4, -6],
    rows: art(`
      .......eeeeee....
      .....eeeeeffff...
      ....eeffffeeeff..
      ...eefeeeefffefg.
      ...efeeffffeeefg.
      ...eeefeeeeffffg.
      ...eeeeffffeeefg.
      ....gfffggggfgg..
      ..eef............
      .eefg............
      .eff.............
      eefg.............
      efg..............
      ef...............
      g................
    `),
  },
  /** A headcloth to the shoulders under a black cord. */
  keffiyeh: {
    at: [-5, -4],
    rows: art(`
      ........eeeee....
      ......eeeeeeeff..
      .....eeefeeefeff.
      ....*****^*****^.
      ....*^*****^***^.
      ....eeeeeeeeeeefg
      ...eefe........fg
      ...eeff........fg
      ..eefef........gg
      ..eeefg........fg
      .eefeefg......ffg
      .eeefefg.....fefg
      eefeefeg.....effg
      eeefefeg.....feg.
      eefeefg......fg..
      .feefeg..........
      ..ffgg...........
    `),
  },
  /** A gilt helm bound in cloth, two white plumes thrown back from it. */
  plumedhelm: {
    at: [-10, -13],
    rows: art(`
      ................G......
      ..WWW...........G......
      .WWWWWWW.......GGH.....
      WWzWWWWWWW.....GGH.....
      .d.zzWWWWWW...GGHHH....
      ..WWWzzWWWWW.GGGHHHI...
      .WzWWWWzzWWWGGGHGHHHI..
      ...d.zzWWzWWGGHGHGHHI..
      ........dzzGGGHGHGHHII.
      ..........eeeefffeeffg.
      .........eefffeeeffeeg.
      .........eeeeffKfeeffg.
      .........gfffgKWKgffgg.
      ..........ggg..q..ggg..
    `),
  },
  hood: {
    at: [-4, -4],
    rows: art(`
      ......eeeeee...
      ....eeeeeeeff..
      ...eeeeeeeeeff.
      ..eeefffffffefg
      ..eeffggggggffg
      ..eefg........g
      ..eefg........g
      ..eeffg......fg
      ..eeeffg....ffg
      .eeeeefff..fffg
      .eeefeeeffffeg.
      eeeffeeeeefeg..
      .fffffeeffgg...
    `),
  },
  /** A desert walker's great wrap: head, jaw and neck in one, only the eyes left. */
  tagelmust: {
    at: [-5, -7],
    rows: art(`
      .......eeeeeee.....
      .....eeeefffeeff...
      ....eeffffeeeffef..
      ...eefeeeefffeeefg.
      ..eefeeffffeeefffg.
      ..efeefeeeeffffeefg
      ..eeefffffffeeeeffg
      ..eefeeeeeeeffffffg
      ...ggggggggggggggg.
      ...eg...........fg.
      ..eef...........fg.
      ..eeeffffffeeeeffg.
      ..efeeeeeefffffeeg.
      ...effffffeeeefffg.
      ...eeeeeeffffeeeg..
      ..eefffffeeeeffgg..
      ..efeeeeffffeegg...
      ...ffffffffggg.....
    `),
  },
  /** A torn cowl, its peak blown back. */
  cowl: {
    at: [-10, -5],
    rows: art(`
      eee........eeeee.......
      .efeeee.eeeeeeeeeff....
      ..gffeeeeeeeeeeeeeff...
      ....ggffeeeeeeeeeeeff..
      ......gfeefffffffffeef.
      .......eefg.........efg
      .......eeg..........gfg
      .......eeg..........gfg
      .......eeg..........gfg
      .......eeg..........ffg
      ......eeefg.........fg.
      ......eefeeg.......ffg.
      .....eeefeefff...ffeg..
      ....eefeeefeeffffeeg...
      ...eeefg.effeeeeeffg...
      ...efg.....gfffggg.....
    `),
  },
  smallwrap: {
    at: [-1, -4],
    rows: art(`
      ....eeeff....
      ..eeefffeff..
      .eeffeeeffeg.
      .efeeefffeeg.
      .eeeffeeeffg.
      ..ggggggggg..
    `),
  },
  /** A pointed helm, a curtain of gilt mail to the shoulders. */
  spikehelm: {
    at: [-3, -11],
    rows: art(`
      ........G........
      ........G........
      ........H........
      .......GGH.......
      .......GHH.......
      ......GGGHH......
      .....GGHGHHI.....
      ....GGGHGHHHI....
      ...GGGGHGHHHHI...
      ...GGGHHHHHHII...
      ..eeefffKfffefg..
      ..efffeKWKeefgg..
      ..HIGgffKffgHIH..
      ..IHIH.....HIHI..
      ..HIHI.....IHIJ..
      .HIHIH.....HIHIJ.
      .IHIHI.....IHIHJ.
      .HIHIH.....HIHIJ.
      ..HIHI.....IHIJ..
      ...IH.......IJ...
    `),
  },
  /** Black hair cut straight at the jaw, a disc of gold on the brow. */
  bob: {
    at: [-3, -4],
    rows: art(`
      ......GGG........
      .....GKWKH.......
      .....GWKKH.......
      ...hhhGGHhhii....
      ..hhhhhhhhhiiij..
      .hhhihhihhhiiiij.
      .GGGGGGGGGGHHHHH.
      .hhih.......iiij.
      .hhi.........iij.
      .hhi.........iij.
      .hhih.......iiij.
      .hhihh.....iiiij.
      .hhihh.....ijiij.
      .GHGHG.....HGHIH.
      .hhhh.......iij..
    `),
  },
  /** Four long braids with gold ends. */
  braids: {
    at: [-5, -2],
    rows: art(`
      .......hhhhiii......
      .....hhhhhhhiiii....
      ....hhhihhhhiihiij..
      ...hhhihGGGGHHiiij..
      ...hhih..........j..
      ..hhih...........ij.
      ..hhii...........ij.
      ..hii............ij.
      .hhih............ij.
      .hii.h...........ij.
      .hhi.hi.........iij.
      .hii.hi.........ij..
      .hhi.hi.........ij..
      .GGH.hi.........GH..
      .hij.hi.........ij..
      ..h..hi.........j...
      .....GH.............
      .....hj.............
    `),
  },
  /** Seven points and a veil down the back. */
  suncrown: {
    at: [-5, -9],
    rows: art(`
      ..........K.........
      ......K...G...K.....
      ......G..GGH..G.....
      ...K..GG.GGH.GG..K..
      ...GG.GGGGHHGGH.GH..
      ....GGGGGGHHHHHHH...
      ....GGWGGKKHGWHHH...
      ...hGGGGKWWKHHHHIj..
      ...hhGGGGKKHHHHIij..
      ..WhhhhhhhhiiiiiijW.
      ..WWhhh........iijz.
      .WWzhh...........jz.
      .WzWh.............z.
      .WWz..............z.
      WWzW.............zz.
      WzWz.............zd.
      WWzd.............zd.
      WzWz.............d..
      .WzWd...............
      ..zzd...............
    `),
  },
  /** A red fez, its tassel swinging. */
  fez: {
    at: [-2, -7],
    rows: art(`
      ....eeeeeee...
      ...eeeeeeefg..
      ..GGHeeeefffg.
      .G.eeeeeeefgg.
      .G.eeeeeefffg.
      .H.eeeeeeefgg.
      GHIeeeeefffgg.
      GHI.ggggggg...
      GHI...........
      .I............
    `),
  },
  /** A turban as broad as his shoulders, a tall feather in its clasp. */
  featherturban: {
    at: [-5, -12],
    rows: art(`
      ............WW.......
      ..........WWWW.......
      .........WWzW........
      .........WzWW........
      .........WzW.........
      .........GzG.........
      .....eeeeGKGeefff....
      ...eeeefeGGHeeffeff..
      ..eeefeeefffeefeeffg.
      .eeefeeeffeeffeeeffg.
      .eefeeefeeeefeeefffg.
      .efeeefeeeffeeeffefg.
      ..eeefeeeffeeefffgg..
      ...gfffgggfffgggg....
    `),
  },
  circlet: {
    at: [-1, 0],
    rows: art(`
      .....aa......
      GG..aWab..HHI
      .GGGGabHHHHI.
    `),
  },
  /** The great court turban: a dome in folds, a ruby and a black feather. */
  onion: {
    at: [-4, -14],
    rows: art(`
      .............**....
      ...........****^...
      ..........*$**^....
      ......eeeG*$*^.....
      ....eeeeeGqO^ff....
      ...eeefeeGOqHeff...
      ..eeefeeeeGHfeeff..
      .eeefeeeefffefeefg.
      .eefeeeeffeeefeefg.
      .eefeeeefeeeffeffg.
      .eefeeeffeeefeeffg.
      .eeefeefeeeffeefgg.
      ..eeffeeeeffefffg..
      ..GGGGGGGGHHHHHHI..
      ...gfffgggfffggg...
    `),
  },
  /** A tall crown with a cobra rearing from it. */
  serpent: {
    at: [-3, -14],
    rows: art(`
      .........GGG.....
      ........GqGqH....
      ........GGHHI....
      ....eeeee.GHI....
      ....eeeeffGHfg...
      ...eeeeeffHIffg..
      ...eeeeeeGHfffg..
      ...eeeeefGHeffg..
      ...GGGGGGGHHHHI..
      ...eeeeeefffffg..
      ...eeeeeeefffgg..
      ..eeeeeeeeffffgg.
      ..eeeeeeeefffffg.
      ..GGGGGGGGHHHHHI.
      ..eGHG.....HGHfg.
      ..eef.......ffg..
      ..eef.......ffg..
      .eeef.......fffg.
      .eeff.......ffgg.
      .eef.........fgg.
    `),
  },
  /** A cowl of night between the horns of a moon. */
  moonhorns: {
    at: [-7, -13],
    rows: art(`
      ..W..................a..
      .Wa..................aa.
      .Wa..................aa.
      WWa..................aab
      WWa..................aab
      WWWa................aaab
      WWWa......$$$......aaaab
      .WWWa...$$$***....aaaab.
      .WWWWaa$$$*****.aaaaabb.
      ..WWWWWWaaaaaaaaaaaabb..
      ....WWWWaaaWaaaaaabb....
      ......$$*aaWaab**^......
      .....$$*********^^^.....
      .....$$*.........*^.....
      ....$$**.........*^^....
      ....$$*...........*^....
      ....$$*...........*^....
      ....$***.........**^....
      ...$$****.......***^^...
      ...$$*****.....****^^...
      ...$***************^^...
      ....*****......**^^^....
    `),
  },
};
