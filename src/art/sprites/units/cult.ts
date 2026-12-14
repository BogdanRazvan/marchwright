/**
 * The Dragon Cult (spec 0122): ember red robes and tabards over ash, hoard gold beads, horns and
 * crowns. Each line grows grander as it rises: a hood or a crest at 2 stars, horns, a crown or a cape
 * and burning eyes at 3. The kobolds are small snouted lizard-folk with big ears.
 *
 * Heads: skin k l m, hair h i j, headwear e f g n (cult ember, or gold where set), glowing eyes K O, the outline o.
 *
 * At the end, drawn by hand: the egg, and the dragons it hatches into (whelp, drake, great dragon).
 */
import { anim, at, frame, part, tones } from '../build';
import { humanoid, type KitUnit } from '../kit/humanoid';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpritePart, SpriteRole } from '../types';

/** Every cultist: ember robes over ash, the line's own touches on top. */
const robes = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'cult',
  legs: 'darkSteel',
  feet: 'leather',
  garb: 'cult',
  trim: 'gold',
  skin: 'skinTan',
  hair: 'hairDark',
  heapHead: 'hairDark',
  ...c,
});

// --- The Acolyte line: a staff, a robe ----------------------------------------------------------------

/** A shaved crown ringed with hair, a soft round face. */
const ACOLYTE = `
    ....hhhhh....
    ...hkllllh...
    ..hklllllkh..
    ..hkllllllh..
    ..kllllKlll..
    ..kllllllll..
    ...kmlllmll..
    ....kmmmmk...
  `;
/** An ember cowl pulled low, a hooked nose, narrow eyes. */
const ZEALOT = `
    ....eeeee....
    ...efffffe...
    ..efffffffe..
    ..effffffffg.
    ..gkllllllg..
    ..gklllKlll..
    ..gkllllllll.
    ...kmllllll..
    ....kmmmmk...
  `;
/** Bald under a gold horned band, a long grey beard, eyes that burn. */
const DRAGON_PRIEST = `
    .e.........e.
    .ee.......ee.
    ..eennnnnee..
    ...kllllll...
    ..kllllllll..
    ..kllllOlll..
    ..kllllllll..
    ...hhhhhhhh..
    ...hhhhhhh...
    ....hhhhh....
    .....hhh.....
  `;

export const acolyte = humanoid({
  unit: 'acolyte',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: ACOLYTE,
  colours: robes({ hair: 'hairBrown', heapHead: 'hairBrown' }),
});

export const zealot = humanoid({
  unit: 'zealot',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: ZEALOT,
  colours: robes({ armour: 'darkSteel', headwear: 'cult', heapHead: 'cult' }),
});

export const dragonPriest = humanoid({
  unit: 'dragon_priest',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: DRAGON_PRIEST,
  colours: robes({ armour: 'darkSteel', hair: 'hairGrey', headwear: 'gold', heapHead: 'gold' }),
});

// --- The Scale Guard line: a sword, a round shield, scaled ember plate ----------------------------------

/** An ash mail coif, a square jaw, stubble. */
const SCALE_GUARD = `
    ...eeeeeee...
    ..efffffffe..
    ..efkllllfe..
    ..eklllllle..
    ..eklllKlll..
    ..ekllllllll.
    ..ekmmlllml..
    ...ekmWmmk...
  `;
/** A helm with an ember crest, a heavy jaw, a full beard. */
const WYRM_GUARD = `
    ......nn.....
    .....nnnn....
    ...eennnnee..
    ..eeffffffe..
    ..efkllllkf..
    ..eklllKllll.
    ..ekllllllll.
    ...hhhhhhhh..
    ....hhhhhh...
  `;
/** A great helm horned like a dragon, eyes burning through the slit. */
const DRAGON_KNIGHT = `
    n...........n
    nn.........nn
    .nneeeeeeenn.
    ..efffffffe..
    ..effffffff..
    ..eOOOOOOOOg.
    ..efffffffff.
    ..effgfgffff.
    ...efffffe...
    ....hhhhh....
  `;

export const scaleGuard = humanoid({
  unit: 'scale_guard',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: SCALE_GUARD,
  colours: robes({ headwear: 'darkSteel', heapHead: 'darkSteel' }),
});

export const wyrmGuard = humanoid({
  unit: 'wyrm_guard',
  build: 'plate',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: WYRM_GUARD,
  colours: robes({ headwear: 'darkSteel', heapHead: 'darkSteel' }),
});

export const dragonKnight = humanoid({
  unit: 'dragon_knight',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: DRAGON_KNIGHT,
  colours: robes({ headwear: 'darkSteel', heapHead: 'darkSteel' }),
});

// --- The Ember Monk line: bare fists, fire on the breath -------------------------------------------------

/** A black topknot, a lean face. */
const EMBER_MONK = `
    .....hh......
    .....hh......
    ....hhhh.....
    ...hhhhhhh...
    ...kllllllk..
    ..kllllKlll..
    ..kllllllll..
    ...kmlllmll..
    ....kmmmmk...
  `;
/** The topknot, a drooping mustache, eyes going ember. */
const FLAME_TONGUE = `
    .....hh......
    ....hhhh.....
    ...hhhhhhh...
    ..hkllllllh..
    ..kllllOlll..
    ..kllllllll..
    ..khhhhhhhh..
    ..kh.mmm.h...
    ....kmmmmk...
  `;
/** A red mohawk, an ember half mask over the mouth, a forked beard below. */
const DRAGON_BREATH = `
    .....ii......
    ....iiii.....
    ....iiii.....
    ...kiiiikk...
    ..kllllllll..
    ..kllllOlll..
    ..eeeeeeeeee.
    ..effgfgffff.
    ...hhh.hhh...
    ...hh...hh...
  `;

export const emberMonk = humanoid({
  unit: 'ember_monk',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: EMBER_MONK,
  colours: robes({ armour: 'skinTan', garb: 'cult', legs: 'cult', feet: 'darkSteel' }),
});

export const flameTongue = humanoid({
  unit: 'flame_tongue',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: FLAME_TONGUE,
  colours: robes({ armour: 'cult', garb: 'gold', legs: 'cult', feet: 'leather' }),
});

export const dragonBreath = humanoid({
  unit: 'dragon_breath',
  build: 'light',
  weapon: 'hand',
  back: 'cape',
  style: 'melee',
  head: DRAGON_BREATH,
  colours: robes({
    armour: 'linen',
    garb: 'gold',
    legs: 'cult',
    feet: 'darkSteel',
    hair: 'crimson',
    heapHead: 'crimson',
    headwear: 'cult',
  }),
});

// --- The Kobold Digger line: snouted lizard-folk with a digging staff -----------------------------------

/** A long snout, big ears, an ember bandana. */
const KOBOLD_DIGGER = `
    ..eeeeee.....
    .effffffe....
    kkffffffkk...
    kkllllllllk..
    .kllllKlllllk
    ..klllllllllm
    ..kmmmllllmmm
    ...kkmWWWmk..
  `;
/** The bandana gone, a feather up, a sharper jaw. */
const KOBOLD_CHIEF = `
    ......nn.....
    ......nn.....
    .....nn......
    kk.kkkkkk.kk.
    kkllllllllkk.
    .kllllKlllllk
    ..klllllllllm
    ..kmmmllllmmm
    ...kkmWWWmk..
  `;
/** A gold crown on the scaly head, eyes glowing. */
const KOBOLD_KING = `
    ...e.e.e.e...
    ...eeeeeee...
    ...efffffe...
    kk.kkkkkk.kk.
    kkllllllllkk.
    .kllllOlllllk
    ..klllllllllm
    ..kmmmllllmmm
    ...kkmWWWmk..
  `;
/** The crew: a bald little snout, big ears. */
const KOBOLD = `
    ....kkk......
    kk.kkkkk.kk..
    kkkllllllkk..
    .kllllKllllk.
    ..kllllllllm.
    ..kmmlllmmmm.
    ...kkmWWmk...
  `;

const scales = (c: Partial<KitUnit['colours']>): KitUnit['colours'] =>
  robes({ skin: 'umber', heapHead: 'umber', armour: 'leather', ...c });

export const koboldDigger = humanoid({
  unit: 'kobold_digger',
  build: 'light',
  weapon: 'shovel',
  back: 'pack',
  style: 'spell',
  head: KOBOLD_DIGGER,
  colours: scales({ armour: 'cult', headwear: 'cult' }),
});

export const koboldChief = humanoid({
  unit: 'kobold_chief',
  build: 'light',
  weapon: 'spear',
  back: 'pack',
  style: 'spell',
  head: KOBOLD_CHIEF,
  colours: scales({ armour: 'gold', headwear: 'cult' }),
});

export const koboldKing = humanoid({
  unit: 'kobold_king',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: KOBOLD_KING,
  colours: scales({ armour: 'cult', legs: 'gold', headwear: 'gold', heapHead: 'gold' }),
});

export const kobold = humanoid({
  unit: 'kobold',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: KOBOLD,
  colours: scales({ garb: 'cult' }),
});

// --- The Hoard Keeper line: a staff, ash robes, gold -------------------------------------------------

/** An ember skullcap, round spectacles glinting gold, a mustache. */
const HOARD_KEEPER = `
    ....eeeee....
    ...efffffe...
    ...hkllllh...
    ..kllllllll..
    ..knnlllnnl..
    ..kllllllll..
    ..khhhhhhhh..
    ...kmmmmmk...
  `;
/** An ember turban with a gold stone, a goatee. */
const GOLD_WARDEN = `
    ....eeeee....
    ..eeffffeee..
    .effffnfffee.
    .eeffffffffe.
    ..kllllllll..
    ..knnlllnnl..
    ..kllllllll..
    ...kmlhhmll..
    .....hhh.....
  `;
/** A tall gold mitre, long white hair, a full beard. */
const TREASURER = `
    .....ee......
    ....efe......
    ...effe......
    ...efffe.....
    ..effnffe....
    ..eeeeeeee...
    .hkllllllkh..
    .hknnlllnnlh.
    .hkllllllllh.
    .hhhhhhhhhhh.
    ..hhhhhhhhh..
    ...hhhhhhh...
  `;

export const hoardKeeper = humanoid({
  unit: 'hoard_keeper',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: HOARD_KEEPER,
  colours: robes({ armour: 'darkSteel', garb: 'gold', trim: 'cult', hair: 'hairGrey', headwear: 'cult' }),
});

export const goldWarden = humanoid({
  unit: 'gold_warden',
  build: 'light',
  weapon: 'staff',
  offhand: 'book',
  style: 'spell',
  head: GOLD_WARDEN,
  colours: robes({ armour: 'gold', garb: 'cult', legs: 'darkSteel', hair: 'hairGrey', headwear: 'cult' }),
});

export const treasurer = humanoid({
  unit: 'treasurer',
  build: 'robe',
  weapon: 'staff',
  back: 'pack',
  style: 'spell',
  head: TREASURER,
  colours: robes({
    armour: 'cult',
    garb: 'gold',
    trim: 'cult',
    hair: 'linen',
    heapHead: 'gold',
    headwear: 'gold',
  }),
});

// --- The Wyvern Rider line: a spear, a cape, red braids ---------------------------------------------------

/** A long red braid, a strong jaw. */
const WYVERN_RIDER = `
    ...iiiiii....
    ..iiiiiiii...
    .iikllllllk..
    .i.kllllKll..
    .i.kllllllll.
    .ii.kmllllll.
    ..i..kmmmmk..
    ..i..........
  `;
/** The braid under a gold feathered band, stubble. */
const SKY_LANCER = `
    ......nnn....
    .....nnn.....
    ...eeeeeee...
    ..iiiiiiiii..
    .iikllllllk..
    .i.kllllKll..
    .i.kllllllll.
    .ii.kmhhhhhl.
    ..i..khhhhk..
  `;
/** Wild red hair under two ash horns, a full beard, eyes that burn. */
const WYRM_LORD = `
    g...........g
    gg.........gg
    .gg.iiiii.gg.
    ..giiiiiiig..
    .iikllllllki.
    .iikllllOlli.
    .iikllllllll.
    .ii.hhhhhhhh.
    ..i.hhhhhhh..
    .....hhhhh...
  `;

export const wyvernRider = humanoid({
  unit: 'wyvern_rider',
  build: 'light',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: WYVERN_RIDER,
  colours: robes({ legs: 'leather', hair: 'crimson', heapHead: 'crimson' }),
});

export const skyLancer = humanoid({
  unit: 'sky_lancer',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  style: 'melee',
  head: SKY_LANCER,
  colours: robes({ armour: 'gold', legs: 'cult', hair: 'crimson', heapHead: 'crimson', headwear: 'gold' }),
});

export const wyrmLord = humanoid({
  unit: 'wyrm_lord',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: WYRM_LORD,
  colours: robes({ armour: 'gold', hair: 'crimson', heapHead: 'crimson', headwear: 'stone' }),
});

// --- The egg (hand drawn) ----------------------------------------------------------------------------------

/**
 * The egg the trait brings: a tall ember shell with gold flecks on a nest of ash, cracks glowing when
 * it is fed (casts) or struck. It never moves: every animation is the egg rocking and its cracks flaring.
 *
 * Shell in a b c (light to dark), flecks in d, cracks in g (dark, or glowing ember), the nest in u v w,
 * a team coloured ribbon round the nest in T U.
 */
const EGG = `
    ......aaaa......
    ....aabbbbcc....
    ...abbbdbbbcc...
    ..abbbbbbbbbbc..
    ..abbdbbbgbbbc..
    .abbbbbbggbbbbc.
    .abbbbbbgbbdbbc.
    .abdbbbggbbbbbc.
    .abbbbbgbbbbbbc.
    .abbbbbbbbbdbbc.
    .abbbdbbbbbbbbc.
    ..abbbbbbbbbbc..
    ..abbbbbbdbbbc..
    .uvabbbbbbbbcvw.
    uvvvabbbbbbcvvvw
    TTTTTTTTTTUUUUUU
    TTTTTTTTTTUUUUUU
    uvvvvvvvvvvvvvvw
    .wwwwwwwwwwwwww.
  `;

const rows = (block: string): string[] =>
  block
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

function egg(unit: string, block: string): SpriteDef {
  const r = rows(block);
  const w = r[0]?.length ?? 0;
  const h = r.length;
  const dark = part(`${unit}_dark`, block.replace(/g/g, 'q'));
  const lit = part(`${unit}_lit`, block.replace(/g/g, 'e'));
  const f = (lit_: boolean, dx = 0, hold = 1, flash = false): SpriteFrame =>
    frame([at(lit_ ? lit.id : dark.id, 3 + dx, 3)], hold, flash);
  const flare = (contact: boolean): SpriteAnim =>
    anim(
      [f(false), f(true, 0, 2), f(true, 1), f(true, 0, 3), f(true, -1), f(false, 0, 2)],
      false,
      contact ? 3 : undefined,
    );
  const anims: Record<SpriteRole, SpriteAnim> = {
    idle: anim(
      [f(false, 0, 6), f(false, 0, 4), f(true), f(false, 0, 6), f(false, 1, 2), f(false, 0, 3)],
      true,
    ),
    run: anim(
      [f(false, 0, 3), f(false, 1, 3), f(false, 0, 3), f(false, -1, 3), f(false, 0, 2), f(true, 0, 2)],
      true,
    ),
    attack: flare(true),
    cast: flare(true),
    hit: anim([f(true, -1, 1, true), f(true, 1), f(false, -1), f(false, 1), f(false), f(false)], false),
    guard: flare(false),
    death: anim(
      [f(true, 1), f(true, -1), f(true, 1), f(false, -1, 2), f(false, 0, 4), f(false, 0, 6)],
      false,
    ),
    dodge: flare(false),
    victory: anim([f(true), f(true, 0, 2), f(false), f(true, 0, 2), f(false), f(true, 0, 3)], false),
    stunned: anim(
      [f(false, 0, 4), f(false, 1, 2), f(false, 0, 4), f(false, -1, 2), f(false, 0, 4), f(false)],
      true,
    ),
  };
  return {
    unit,
    keys: {
      ...tones('cult', 'abc'),
      d: { ramp: 'gold', tone: 0 },
      q: { ramp: 'cult', tone: 3 },
      e: { ramp: 'ember', tone: 0 },
      ...tones('darkSteel', 'uvw'),
      T: { ramp: 'team', tone: 1 },
      U: { ramp: 'team', tone: 2 },
    },
    parts: [dark, lit],
    size: { w: w + 6, h: h + 6 },
    anchor: { x: Math.floor(w / 2) + 3, y: h + 4 },
    anims,
  };
}

export const dragonEgg = egg('dragon_egg', EGG);

// --- The dragons (hand drawn) -------------------------------------------------------------------------------

/**
 * What the egg hatches into: a four legged dragon facing right, a horned head on a long neck, a folded
 * wing over the back, a barbed tail. Built like the lions (a body, a head and four legs posed into
 * frames); the drake and the great dragon grow taller and longer, with bigger wings and horns.
 *
 * Scales in a b c (light to dark, r for the far legs), the belly in d e, the wing in f s (membrane and
 * bones), horns and claws in h, the eye in g (burning), the nostril in n, the team coloured collar in x y.
 */
const LEGS: Record<string, string> = {
  stand: `
    .abbb.
    .abbb.
    .abbb.
    .abbb.
    .abbbh
    hhabhh
  `,
  fwd: `
    .abbb.
    ..abbb
    ..abbb
    ...abbb
    ...abbbh
    ..hhabh
  `,
  back: `
    ..abbb
    .abbb.
    .abbb.
    abbb..
    abbbh.
    hhbh..
  `,
  tuck: `
    .abbb.
    ..abbb
    .abbbh
    hhbh..
  `,
  up: `
    .abbb.
    ..abbbh
    ...abh
  `,
};

const BODY = `
  ......................s.............
  .....................sfs............
  ...............s....sffs............
  ..............sfs..sfffs............
  .............sffs.sffffs............
  ............sfffssfffffs............
  ...........sffffffffffffs...........
  ..........sfffffffffffffs...........
  .........saaaaaaaaaaaaaaaaaa........
  ........aabbbbbbbbbbbbbbbbbbba......
  .......abbbbbbbbbbbbbbbbbbbbxyya....
  hc...cbbbbbbbbbbbbbbbbbbbbbxyyyb....
  hhccccbbbbbbbbbbbbbbbbbbbbbxyyyb....
  .h.cccbbbbdedededededededbxyyyb.....
  ......cbbbbddddddddddddddbbbbbc.....
  .......cccbbbbbbbbbbbbbbbbbccc......
  ..........cccccccccccccccc..........
`;

const HEAD = `
  ...h...h......
  ...hh..hh.....
  ....hhhhh.....
  ...aabbbbaa...
  ..abbbbgbbbaa.
  ..abbbbbbbbbbb
  ..abbbbbbbbbbn
  ..abcccccccccc
  ..abbhbhbhbhb.
  ..abbbbbbbbb..
  ..xxbbbcc.....
  ..yyxbb.......
  ...yyab.......
  ....abb.......
`;

const HEAD_GREAT = `
  .hh......hh.....
  ..hh....hh......
  ...hhhhhhh......
  ....hhhhh.......
  ...aaabbbbaaa...
  ..abbbbbgbbbbaa.
  ..abbbbbbbbbbbbb
  ..abbbbbbbbbbbbn
  ..abcccccccccccc
  ..abbhbhbhbhbhb.
  ..abbbbbbbbbbb..
  ..xxbbbbccc.....
  ..yyxbbbb.......
  ...yyxbb........
  ....yabb........
  .....abb........
`;

/** Repeats row `at` of a part `n` more times: taller legs and a deeper body for the bigger dragons. */
function grow(p: SpritePart, at_: number, n: number): SpritePart {
  const row = p.rows[at_] ?? '';
  return {
    id: p.id,
    rows: [...p.rows.slice(0, at_), ...new Array<string>(n).fill(row), ...p.rows.slice(at_)],
  };
}

/** Widens a part by repeating column `at` of every row `n` more times: a longer dragon. */
function stretch(p: SpritePart, at_: number, n: number): SpritePart {
  return {
    id: p.id,
    rows: p.rows.map((r) => r.slice(0, at_) + (r[at_] ?? '.').repeat(n) + r.slice(at_)),
  };
}

type Leg = 'stand' | 'fwd' | 'back' | 'tuck' | 'up';
type Head = '' | '_low' | '_up' | '_dead';

interface Pose {
  readonly x?: number;
  readonly drop?: number;
  readonly lift?: number;
  readonly head?: Head;
  readonly hx?: number;
  readonly hy?: number;
  /** Far fore, near fore, far hind, near hind. */
  readonly legs?: readonly [Leg, Leg, Leg, Leg];
  readonly hold?: number;
  readonly flash?: boolean;
}

/** A dragon sprite; `size` 0 the whelp, 1 the drake, 2 the great dragon. */
function dragon(unit: string, size: 0 | 1 | 2): SpriteDef {
  const tall = size * 2 + 1;
  const long = size * 4;
  const head = size === 2 ? HEAD_GREAT : HEAD;
  const body = stretch(grow(part(`${unit}_body`, BODY), 12, tall), 18, long);
  const bodyH = body.rows.length;
  const bodyW = body.rows[0]?.length ?? 0;
  const legH = 6 + tall;
  const headRise = size === 2 ? 11 : 9;
  const legTop = 6 + headRise + bodyH - 3;

  const leg = (id: string, rows: string, far: boolean): SpritePart => {
    const p = part(id, far ? rows.replace(/a/g, 'r').replace(/b/g, 'c') : rows);
    return p.rows.length >= 6 ? grow(p, 2, tall) : p;
  };
  const parts: SpritePart[] = [
    body,
    part(`${unit}_head`, head),
    part(`${unit}_head_low`, head),
    part(`${unit}_head_up`, head),
    part(`${unit}_head_dead`, head.replace('g', 'c')),
    ...Object.entries(LEGS).flatMap(([k, rows]) => [
      leg(`${unit}_n_${k}`, rows, false),
      leg(`${unit}_f_${k}`, rows, true),
    ]),
  ];
  const hind = 9;
  const fore = bodyW - 13;
  const neck = bodyW - 9;

  const pose = (p: Pose): SpriteFrame => {
    const x = 9 + (p.x ?? 0);
    const ly = legTop - (p.lift ?? 0);
    const y = ly - (bodyH - 3) + (p.drop ?? 0);
    const [ff, nf, fh, nh] = p.legs ?? ['stand', 'stand', 'stand', 'stand'];
    const headY = p.head === '_low' ? 2 : p.head === '_up' ? -2 : 0;
    return frame(
      [
        at(`${unit}_f_${fh}`, x + hind - 2, ly),
        at(`${unit}_f_${ff}`, x + fore - 2, ly),
        at(`${unit}_n_${nh}`, x + hind, ly),
        at(`${unit}_body`, x, y),
        at(`${unit}_n_${nf}`, x + fore, ly),
        at(
          `${unit}${'_head'}${p.head ?? ''}`,
          x + neck + (p.hx ?? 0),
          y - headRise + 6 + headY + (p.hy ?? 0),
        ),
      ],
      p.hold,
      p.flash,
    );
  };

  const anchorY = legTop + legH + 1;
  const w = bodyW + 27;
  return {
    unit,
    keys: {
      ...tones('cult', 'abc'),
      r: { ramp: 'cult', tone: 3 },
      d: { ramp: 'gold', tone: 0 },
      e: { ramp: 'gold', tone: 1 },
      f: { ramp: 'ember', tone: 2 },
      s: { ramp: 'cult', tone: 3 },
      h: { ramp: 'linen', tone: 1 },
      g: { ramp: 'ember', tone: 0 },
      n: { ramp: 'outline', tone: 0 },
      x: { ramp: 'team', tone: 1 },
      y: { ramp: 'team', tone: 2 },
    },
    parts,
    size: { w, h: anchorY + 2 },
    anchor: { x: Math.floor(w / 2) + 1, y: anchorY },
    anims: {
      idle: anim(
        [
          pose({ hold: 4 }),
          pose({ hy: 1, hold: 3 }),
          pose({ drop: 1, hold: 4 }),
          pose({ drop: 1, hy: 1, hold: 3 }),
          pose({ drop: 1, hold: 2 }),
          pose({ hold: 2 }),
        ],
        true,
      ),
      run: anim(
        [
          pose({ legs: ['fwd', 'fwd', 'back', 'back'], lift: 2, head: '_low', hy: -1 }),
          pose({ legs: ['stand', 'fwd', 'back', 'back'], lift: 1, head: '_low' }),
          pose({ legs: ['back', 'stand', 'tuck', 'back'], drop: 1, head: '_low' }),
          pose({ legs: ['back', 'back', 'fwd', 'tuck'], lift: 1, head: '_low' }),
          pose({ legs: ['tuck', 'back', 'fwd', 'fwd'], lift: 2, head: '_low', hy: -1 }),
          pose({ legs: ['tuck', 'tuck', 'fwd', 'fwd'], lift: 1, head: '_low' }),
          pose({ legs: ['fwd', 'tuck', 'stand', 'fwd'], drop: 1, head: '_low' }),
          pose({ legs: ['fwd', 'fwd', 'back', 'stand'], lift: 1, head: '_low' }),
        ],
        true,
      ),
      attack: anim(
        [
          pose({ x: -2, head: '_up', drop: 1 }),
          pose({ x: -3, head: '_up', drop: 2, hold: 2 }),
          pose({ x: 2, head: '_low', legs: ['fwd', 'up', 'back', 'back'], lift: 2 }),
          pose({ x: 4, hx: 2, head: '_low', legs: ['fwd', 'up', 'back', 'back'], lift: 1 }),
          pose({ x: 4, legs: ['fwd', 'fwd', 'back', 'back'], hold: 2 }),
          pose({ x: 3 }),
          pose({ x: 1 }),
          pose({}),
        ],
        false,
        3,
      ),
      cast: anim(
        [
          pose({ head: '_up' }),
          pose({ head: '_up', hy: -1, drop: 1, hold: 2 }),
          pose({ head: '_up', hy: -2, lift: 1, legs: ['stand', 'tuck', 'stand', 'stand'] }),
          pose({ x: 2, hx: 3, legs: ['fwd', 'fwd', 'back', 'back'] }),
          pose({ x: 3, hx: 4, legs: ['fwd', 'fwd', 'stand', 'stand'], hold: 4 }),
          pose({ x: 1, hx: 2 }),
          pose({}),
        ],
        false,
        3,
      ),
      hit: anim(
        [
          pose({ x: -2, head: '_up', flash: true }),
          pose({ x: -3, head: '_up', hold: 2 }),
          pose({ x: -2, head: '_up' }),
          pose({ x: -1 }),
          pose({ x: -1 }),
          pose({}),
        ],
        false,
      ),
      guard: anim(
        [
          pose({ head: '_low' }),
          pose({ head: '_low', drop: 1, x: -1 }),
          pose({ head: '_low', drop: 2, x: -2, hold: 3 }),
          pose({ head: '_low', drop: 1, x: -1 }),
          pose({ head: '_low' }),
          pose({}),
        ],
        false,
      ),
      death: anim(
        [
          pose({ x: -1, head: '_up' }),
          pose({ x: -1, head: '_up', hold: 2 }),
          pose({ drop: 2, legs: ['fwd', 'tuck', 'stand', 'stand'], head: '_low' }),
          pose({ drop: 4, legs: ['fwd', 'fwd', 'back', 'fwd'], head: '_dead', hy: 2 }),
          pose({ drop: 5, legs: ['fwd', 'fwd', 'back', 'fwd'], head: '_dead', hy: 3, hold: 2 }),
          pose({ drop: 5, legs: ['fwd', 'fwd', 'back', 'fwd'], head: '_dead', hy: 3, hold: 4 }),
        ],
        false,
      ),
      dodge: anim(
        [
          pose({ drop: 1, head: '_low' }),
          pose({ x: -3, lift: 2, legs: ['tuck', 'tuck', 'tuck', 'tuck'] }),
          pose({ x: -6, lift: 3, legs: ['fwd', 'fwd', 'fwd', 'fwd'] }),
          pose({ x: -6, drop: 1 }),
          pose({ x: -3, legs: ['fwd', 'stand', 'back', 'stand'] }),
          pose({}),
        ],
        false,
      ),
      victory: anim(
        [
          pose({}),
          pose({ drop: 1, head: '_low' }),
          pose({ head: '_up', hy: -2, legs: ['stand', 'up', 'stand', 'stand'], hold: 3 }),
          pose({ head: '_up', hold: 2 }),
          pose({ head: '_up', hy: -2, legs: ['up', 'stand', 'stand', 'stand'], hold: 3 }),
          pose({ head: '_up', hold: 2 }),
          pose({ head: '_up', hy: -1, hold: 2 }),
        ],
        false,
      ),
      stunned: anim(
        [
          pose({ drop: 1, head: '_low', hold: 3 }),
          pose({ drop: 1, head: '_low', hx: -1, hold: 3 }),
          pose({ drop: 2, head: '_low', hx: -1, hold: 3 }),
          pose({ drop: 2, head: '_low', hold: 3 }),
          pose({ drop: 2, head: '_low', hx: 1, hold: 3 }),
          pose({ drop: 1, head: '_low', hx: 1, hold: 3 }),
        ],
        true,
      ),
    },
  };
}

export const dragonWhelp = dragon('dragon_whelp', 0);
export const drake = dragon('drake', 1);
export const greatDragon = dragon('great_dragon', 2);
