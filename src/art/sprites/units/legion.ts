/**
 * The Legion (spec 0116): oxblood tunics and round shields, steel and gold helms with a horsehair crest.
 * Each line grows with its stars: a plain helm at 1 star, a crest or brush at 2, a cape and gold at 3.
 * The centurions wear the crest across the helm, side to side. The standards the bearers plant are drawn
 * by hand at the end: a pole, an oxblood banner, a gold eagle on the grander ones.
 *
 * Heads: helm steel in s t u v, gold in Y Z, the crest in the headwear (legion) e f g n.
 */
import { anim, at, frame, part, tones } from '../build';
import { humanoid } from '../kit/humanoid';
import type { SpriteDef, SpriteFrame, SpritePart } from '../types';

// --- The Hastatus line: spear and shield, the front rank -------------------------------------------

/** A plain steel helm with a knob and two short red feathers, cheek guards, a young face. */
const HASTATUS_HELM = `
    .....e.f.....
    ....efgf.....
    .....fg......
    ....tsst.....
    ...tsssstu...
    ..tsssttttu..
    .vuuuuuuuuuv.
    .uhtkllllll..
    .uhtklllolll.
    ..htkllllllll
    ..htkllmmlll.
    ...tkllllll..
    ....kmmmmm...
  `;
/** A steel helm under a red brush crest from brow to nape, stubble. */
const PRINCEPS_HELM = `
    ....efefe....
    ..fefefefeg..
    .gfefefefefg.
    ..nnggggggn..
    ...ssssssst..
    ..sstttttttu.
    .vuuuuuuuuuuv
    .uhtkllllll..
    .uhtklllolll.
    ..htkllllllll
    ..htmlmlmlml.
    ...tmlmmmml..
    ....mmmmmm...
  `;
/** A gold helm with a tall red crest over a grey veteran's beard. */
const TRIARIUS_HELM = `
    ....eef......
    ...efffg.....
    ...effffg....
    ..effffffg...
    ...nggggfgn..
    ....YYYYYYZ..
    ..YYYYYYYYYZ.
    .ZZZZZZZZZZZZ
    .ZiYkllllll..
    .ZiYklllolll.
    ..iYkllllllll
    ..iYhhhmhhh..
    ...Yhhhhhhh..
    ....hhhhhh...
  `;

export const hastatus = humanoid({
  unit: 'hastatus',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  style: 'melee',
  head: HASTATUS_HELM,
  colours: {
    armour: 'darkSteel',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'leather',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

export const princeps = humanoid({
  unit: 'princeps',
  build: 'plate',
  weapon: 'spear',
  offhand: 'shield_round',
  style: 'melee',
  head: PRINCEPS_HELM,
  colours: {
    armour: 'legion',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

export const triarius = humanoid({
  unit: 'triarius',
  build: 'plate',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: TRIARIUS_HELM,
  colours: {
    armour: 'gold',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'legion',
    heapHead: 'gold',
  },
});

// --- The Velite line: light skirmishers who throw pila ---------------------------------------------

/** Bare curly dark hair under a red headband. */
const VELITE_HEAD = `
    ....hhhhh....
    ..hhhhhhhh...
    .hhihhhihhh..
    .ffffffffff..
    .hihkllllll..
    .hhklllolll..
    .hikllllllll.
    ..iklllmlll..
    ...kllllll...
    ....mmmm.....
  `;
/** A red leather cap with a brim, a full brown beard. */
const PILUM_HURLER_HEAD = `
    ....ffffff...
    ...ffffffff..
    ..ffeeeeffg..
    ..gggggggggn.
    ..hhkllllll..
    .hhklllolll..
    .hhkllllllll.
    ..hhhllmlll..
    ...hhhhhhh...
    ....hhhhh....
  `;
/** A steel helm, its red plume rising and streaming back. */
const LANCER_PRIMUS_HELM = `
    .......eef...
    .....efffg...
    ...effgg.....
    .effg........
    egg.sssssst..
    g..ssttttttu.
    ..vuuuuuuuuuv
    ..uhtkllllll.
    ..uhtklllolll
    ...htkllllllll
    ...htklllmlll.
    ....tkllllll..
    .....mmmmmm...
  `;

export const velite = humanoid({
  unit: 'velite',
  build: 'light',
  weapon: 'spear',
  style: 'throw',
  head: VELITE_HEAD,
  colours: {
    armour: 'legion',
    legs: 'skinTan',
    feet: 'leather',
    garb: 'legion',
    trim: 'leather',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'legion',
    heapHead: 'hairDark',
  },
});

export const pilumHurler = humanoid({
  unit: 'pilum_hurler',
  build: 'plate',
  weapon: 'spear',
  style: 'throw',
  head: PILUM_HURLER_HEAD,
  colours: {
    armour: 'leather',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'leather',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'legion',
    heapHead: 'legion',
  },
});

export const lancerPrimus = humanoid({
  unit: 'lancer_primus',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'cape',
  style: 'throw',
  head: LANCER_PRIMUS_HELM,
  colours: {
    armour: 'gold',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

// --- The Signifer line: the standard bearers (women), the pole as a staff --------------------------

/** A steel cap with a red band, a long braid down the back. */
const SIGNIFER_HEAD = `
    ....sssss....
    ...sttttttu..
    ..sttttttttu.
    ..ffffffffff.
    .hhhkllllll..
    .hihklllolll.
    .hi.kllllllll
    .hi.kllllmll.
    ..i..kllll...
    ..j..........
    ..j..........
  `;
/** A round gold helm with cheek guards and a small red plume, hair in a knot at the nape. */
const AQUILIFER_HELM = `
    ......ef.....
    .....efg.....
    ...YYYYYYZ...
    ..YYYYYYYYZ..
    ..YYYYYYYYYZ.
    .ZZZZZZZZZZZZ
    hZhYkllllll..
    hhhYklllolll.
    .hiYkllllllll
    ..i.kllllmll.
    .....kllll...
  `;
/** A gold helm with gold wings at the sides and a red crest, long hair. */
const EAGLE_BEARER_HELM = `
    .....eeff....
    ....effffg...
    .Y..YYYYYZ...
    YYZYYYYYYYZ..
    .YZYYYYYYYYZ.
    ..YZZZZZZZZZZ
    .hhhkllllll..
    hhihklllolll.
    hhi.kllllllll
    .hi.kllllmll.
    .hi..kllll...
    ..i..........
  `;

export const signifer = humanoid({
  unit: 'signifer',
  build: 'light',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: SIGNIFER_HEAD,
  colours: {
    armour: 'darkSteel',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

export const aquilifer = humanoid({
  unit: 'aquilifer',
  build: 'light',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: AQUILIFER_HELM,
  colours: {
    armour: 'gold',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'legion',
    heapHead: 'gold',
  },
});

export const eagleBearer = humanoid({
  unit: 'eagle_bearer',
  build: 'plate',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: EAGLE_BEARER_HELM,
  colours: {
    armour: 'gold',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinDark',
    hair: 'hairDark',
    headwear: 'legion',
    heapHead: 'gold',
  },
});

// --- The Optio line: the short sword that stabs ----------------------------------------------------

/** A steel helm with one red feather tipped white rising at the back, stubble. */
const OPTIO_HELM = `
    W............
    eW...........
    .eW..........
    .ef..........
    ..fsssssss...
    .sttttttttu..
    .sttttttttu..
    vuuuuuuuuuuv.
    uhtkllllll...
    uhtklllolll..
    .htkllllllll.
    .htmlmlmmll..
    ..tmlmmmml...
    ....mmmmm....
  `;
/** A steel helm with a short red crest, a moustache. */
const TESSERARIUS_HELM = `
    ....eefff....
    ...efffffgn..
    ....nggggn...
    ...sssssss...
    ..sttttttttu.
    .vuuuuuuuuuv.
    .uhtkllllll..
    .uhtklllolll.
    ..htkllllllll
    ..htkiiiiii..
    ...tklllmll..
    ....kmmmmm...
  `;
/** A gold-browed helm under a white crest edged red, a grey beard. */
const EVOCATUS_HELM = `
    ...WWWWWW....
    ..WWWWWWWW...
    ..ffffffff...
    ...YYYYYYY...
    ..sssssssst..
    .ssttttttttu.
    vuuuuuuuuuuuv
    uhYkllllll...
    uhYklllolll..
    .hYklllllllll
    .hYhhhhmhh...
    ..Yhhhhhhh...
    ....hhhhh....
  `;

export const optio = humanoid({
  unit: 'optio',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  head: OPTIO_HELM,
  colours: {
    armour: 'stone',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'leather',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

export const tesserarius = humanoid({
  unit: 'tesserarius',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: TESSERARIUS_HELM,
  colours: {
    armour: 'darkSteel',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

export const evocatus = humanoid({
  unit: 'evocatus',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: EVOCATUS_HELM,
  colours: {
    armour: 'stone',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'legion',
    heapHead: 'steel',
  },
});

// --- The Centurion line: sword and shield under the crest worn across the helm ---------------------

/** A steel helm under a tall red crest worn side to side. */
const CENTURION_HELM = `
    ..efefefefe..
    .efefefefefe.
    efefefefefefg
    efefefefefegg
    .gfgfgfgfggn.
    ...nngggnn...
    .....sss.....
    ...sttttttu..
    ..sttttttttu.
    .vuuuuuuuuuv.
    .uhtkllllll..
    .uhtklllolll.
    ..htkllllllll
    ..htklllmlll.
    ...tkllllll..
    ....kmmmmm...
  `;
/** A gold helm, the crest across it rimmed in gold, a scarred, stubbled face. */
const FIRST_SPEAR_HELM = `
    .YYYYYYYYYYY.
    YefefefefefeY
    efefefefefefg
    efefefefefegg
    .gfgfgfgfggn.
    ...nngggnn...
    ....YYYYY....
    ...YYYYYYZ...
    ..YYYYYYYYZ..
    .ZZZZZZZZZZZ.
    .ZhYkllllll..
    .ZhYkmllolll.
    ..hYklmllllll
    ..hYmlmlmmll.
    ...Ymlmmmml..
    ....mmmmmm...
  `;
/** A gold helm under a great crest across it, tipped white, a young blond face. */
const TRIBUNE_HELM = `
    ..WWWWWWWWW..
    .WeWeWeWeWeW.
    WefefefefefeW
    efefefefefefg
    efefefefefegg
    efefefefefegg
    .gfgfgfgfggn.
    ...nngggnn...
    ....YYYYYZ...
    ...YYYYYYYZ..
    ..YYYYYYYYYZ.
    .ZZZZZZZZZZZZ
    .ZhYkllllll..
    .ZhYklllolll.
    ..hYkllllllll
    ..hYklllmlll.
    ...Ykllllll..
    ....kmmmmm...
  `;

export const centurion = humanoid({
  unit: 'centurion',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: CENTURION_HELM,
  colours: {
    armour: 'stone',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'legion',
    heapHead: 'legion',
  },
});

export const firstSpear = humanoid({
  unit: 'first_spear',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: FIRST_SPEAR_HELM,
  colours: {
    armour: 'stone',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'legion',
    heapHead: 'legion',
  },
});

export const tribune = humanoid({
  unit: 'tribune',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: TRIBUNE_HELM,
  colours: {
    armour: 'gold',
    legs: 'legion',
    feet: 'gold',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'legion',
    heapHead: 'legion',
  },
});

// --- The Legate line: the general, a red cape from the start --------------------------------------

/** A gold helm, a long red crest from brow to nape falling down the back, grey at the temples. */
const LEGATE_HELM = `
    ..eeeeeeeee..
    .efffffffffg.
    effgggggggfg.
    eg..YYYYYYZgn
    fg.YYYYYYYYZ.
    g.ZZZZZZZZZZZ
    n.ZiYkllllll.
    ..ZiYklllolll
    ...iYkllllllll
    ...iYklllmlll.
    ....Ykllllll..
    .....mmmmmm...
  `;
/** No helm: short dark hair under a gold laurel wreath. */
const CONSUL_HEAD = `
    ...Z.Y.Y.Y...
    ..ZYhhhhhhY..
    .ZYhhhhhhhhY.
    .Yhhhhhhhhhh.
    .ZYYYYYYYYYY.
    ..hhkllllll..
    ..hhklllolll.
    ..hhkllllllll
    ...hkllllmll.
    ....klllmmll.
    .....kllll...
  `;
/** A gold helm ringed with a gold laurel, a grand red crest, a dark beard. */
const IMPERATOR_HELM = `
    ...eeeeeee...
    ..efffffffe..
    .efffffffffg.
    effffffffffgn
    efgnggggggfgn
    .n..YYYYYYZ..
    ...YYYYYYYYZ.
    ..ZZZZZZZZZZZ
    ..YZYZYZYZYZY
    ..ZhYkllllll.
    ..ZhYklllolll
    ...hYkllllllll
    ...hYhhhhmhh..
    ....Yhhhhhhh..
    .....hhhhhh...
  `;

export const legate = humanoid({
  unit: 'legate',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: LEGATE_HELM,
  colours: {
    armour: 'gold',
    legs: 'legion',
    feet: 'leather',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'legion',
    heapHead: 'gold',
  },
});

export const consul = humanoid({
  unit: 'consul',
  build: 'robe',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: CONSUL_HEAD,
  colours: {
    armour: 'linen',
    legs: 'linen',
    feet: 'leather',
    garb: 'legion',
    trim: 'legion',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'gold',
    heapHead: 'hairDark',
  },
});

export const imperator = humanoid({
  unit: 'imperator',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: IMPERATOR_HELM,
  colours: {
    armour: 'legion',
    legs: 'gold',
    feet: 'gold',
    garb: 'legion',
    trim: 'gold',
    skin: 'skinDark',
    hair: 'hairDark',
    headwear: 'legion',
    heapHead: 'gold',
  },
});

// --- The standards: planted poles the bearers raise (summons, drawn by hand) -----------------------
//
// Wood in w x y, gold in Y Z Q R, the oxblood banner in a b c d, team tassels in T U V, the stone
// footing in p q r s. They never move or strike: every animation is the banner swaying, the hit a
// flash and a shudder, the death the pole lying on the ground.

const SW = 48;
const SH = 64;
const GROUND = 60;
const POLE_X = 15;

/** An oxblood banner `w` by `h`, a fold at column `fold`, a gold wreath on it, gold fringe below. */
function banner(id: string, w: number, h: number, fold: number, grand: boolean): SpritePart {
  const rows: string[] = [];
  const cx = Math.floor(w / 2);
  const cy = Math.floor((h - 2) / 2);
  const r = grand ? 4 : 3;
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      if (y === 0) {
        row += 'Z';
        continue;
      }
      if (y === h - 2) {
        row += x % 2 === 0 ? 'Y' : 'Q';
        continue;
      }
      if (y === h - 1) {
        row += x % 2 === 0 ? 'Z' : '.';
        continue;
      }
      const d = Math.round(Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)));
      if (d === r && !(y > cy && x === cx)) row += y < cy ? 'Y' : 'Z';
      else if (grand && d === 0) row += 'Y';
      else if (x === fold || x === fold + 1) row += 'c';
      else if (x === fold - 1) row += 'a';
      else if (x === 0) row += 'a';
      else if (x === w - 1) row += 'd';
      else row += y > h - 5 ? 'c' : 'b';
    }
    rows.push(row);
  }
  return { id, rows };
}

/** The tip: a gold spearhead over a wreath ring. */
const SPEARHEAD = `
  ..Y..
  .YZ..
  .YZ..
  YYZQ.
  .YZ..
  .ZQ..
  YZ.QZ
  Z...Q
  QZ.ZQ
  .QZQ.
  ..Q..
`;
/** A small gold eagle, wings raised. */
const EAGLE_SMALL = `
  Y.........Y
  YZ...YY..ZY
  .YZ.YZYQZY.
  ..YZZZZZY..
  ....ZZQ....
  ...QZZZQ...
  ....QQQ....
  .....Q.....
`;
/** The great eagle on its wreath, wings spread wide. */
const EAGLE_GREAT = `
  Y.............Y
  YY...........YY
  .YZ....YYY..ZY.
  .YZZ..YZYYQ.ZY.
  ..YZZ.ZZZ..ZZY.
  ...YZZZZZZZZY..
  ....YZZZZZZY...
  .....ZZZZZQ....
  ......ZZZQ.....
  .....QZZZZQ....
  ....Q.QQQ.Q....
  ...YZ..Q..ZY...
  ...Z...Q...Z...
  ...QZ..Q..ZQ...
  ....QZZZZZQ....
`;

const BASE = `
  ....xy....
  ..qqxyrr..
  .pqqqrrrs.
  pqqqqrrrss
`;

interface StandardLook {
  readonly unit: string;
  readonly top: string;
  readonly banner: readonly [number, number];
  readonly grand: boolean;
  /** Gold discs on the pole under the banner. */
  readonly discs: number;
}

function standard(s: StandardLook): SpriteDef {
  const [bw, bh] = s.banner;
  const top = part('top', s.top);
  const topW = top.rows[0]?.length ?? 0;
  const topH = top.rows.length;
  const poleTop = 4 + topH - 1;
  const poleRows = GROUND - 2 - poleTop;
  const pole = part('pole', Array.from({ length: poleRows }, () => 'wx').join('\n'));
  const barW = bw + 4;
  const bar = part('bar', `${'Y' + 'x'.repeat(barW - 2) + 'Y'}\n${'Z' + 'y'.repeat(barW - 2) + 'Z'}`);
  const tassel = part('tassel', 'TU\nTU\nUU\nUV\nUV\nVV\n.V');
  const disc = part('disc', '.Y.\nYZQ\n.Q.');
  const base = part('base', BASE);
  const barY = poleTop + 3;
  const barX = POLE_X + 1 - Math.floor(barW / 2);
  const bx = barX + 2;
  const parts: SpritePart[] = [
    top,
    pole,
    bar,
    tassel,
    disc,
    base,
    banner('flag_a', bw, bh, Math.floor(bw / 3), s.grand),
    banner('flag_b', bw, bh, Math.floor(bw / 2), s.grand),
    banner('flag_c', bw, bh, Math.floor((2 * bw) / 3), s.grand),
  ];
  // The fallen standard: the pole along the ground, the banner crumpled over it.
  const fallen = [
    '.'.repeat(14) + 'abbbcbbbbc' + '.'.repeat(12),
    '.YZ.' + '.'.repeat(9) + 'abbbbcbbbbbc' + '.'.repeat(11),
    'YZQwxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'.slice(0, 36),
    '.QQ.' + 'y'.repeat(32),
  ].map((r) => r.padEnd(36, '.').slice(0, 36));
  parts.push({ id: 'fallen', rows: fallen });

  const upright = (flag: string, dx = 0, hold = 1, flash = false): SpriteFrame =>
    frame(
      [
        at('base', POLE_X - 4, GROUND - 5),
        at('pole', POLE_X + dx, poleTop + 1),
        at('top', POLE_X + 1 - Math.floor(topW / 2) + dx, 4),
        ...Array.from({ length: s.discs }, (_, i) => at('disc', POLE_X - 1 + dx, barY + bh + 4 + i * 4)),
        at('bar', barX + dx, barY),
        at('tassel', barX + dx, barY + 2),
        at('tassel', barX + barW - 2 + dx, barY + 2),
        at(flag, bx + dx, barY + 1),
      ],
      hold,
      flash,
    );
  const down = (hold = 1): SpriteFrame =>
    frame([at('base', POLE_X - 4, GROUND - 5), at('fallen', POLE_X - 6, GROUND - 7)], hold);

  const sway = [
    upright('flag_a', 0, 4),
    upright('flag_b', 0, 3),
    upright('flag_c', 0, 4),
    upright('flag_b', 0, 3),
    upright('flag_a', 0, 2),
    upright('flag_b', 0, 2),
  ];
  return {
    unit: s.unit,
    keys: {
      ...tones('wood', 'wxy'),
      ...tones('gold', 'YZQR'),
      ...tones('legion', 'abcd'),
      ...tones('team', 'TUV'),
      ...tones('stone', 'pqrs'),
    },
    parts,
    size: { w: SW, h: SH },
    anchor: { x: POLE_X + 1, y: GROUND },
    anims: {
      idle: anim(sway, true),
      run: anim(sway, true),
      attack: anim(
        [
          upright('flag_a'),
          upright('flag_b'),
          upright('flag_c', 0, 2),
          upright('flag_b', 0, 2),
          upright('flag_a'),
          upright('flag_b'),
        ],
        false,
        2,
      ),
      cast: anim(
        [
          upright('flag_a'),
          upright('flag_b'),
          upright('flag_c', 0, 2),
          upright('flag_b', 0, 2),
          upright('flag_a'),
          upright('flag_b'),
        ],
        false,
        2,
      ),
      hit: anim(
        [
          upright('flag_c', -1, 1, true),
          upright('flag_c', -1, 2),
          upright('flag_b', 1),
          upright('flag_b'),
          upright('flag_a'),
          upright('flag_b'),
        ],
        false,
      ),
      guard: anim(sway, false),
      death: anim(
        [upright('flag_c', -1), upright('flag_c', 1), upright('flag_b', -1, 2), down(2), down(3), down(4)],
        false,
      ),
      dodge: anim(sway, false),
      victory: anim(sway, false),
      stunned: anim(sway, true),
    },
  };
}

export const legionStandard = standard({
  unit: 'legion_standard',
  top: SPEARHEAD,
  banner: [13, 14],
  grand: false,
  discs: 3,
});

export const aquilaStandard = standard({
  unit: 'aquila_standard',
  top: EAGLE_SMALL,
  banner: [15, 16],
  grand: false,
  discs: 2,
});

export const eagleStandard = standard({
  unit: 'eagle_standard',
  top: EAGLE_GREAT,
  banner: [17, 17],
  grand: true,
  discs: 0,
});
