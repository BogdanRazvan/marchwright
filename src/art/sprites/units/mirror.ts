/**
 * The Mirror Order (spec 0123): silvered glass blue habits over steel grey, gold trim at the top. Each
 * line grows grander as it rises: a hood or a circlet at 2 stars, a halo of glass or a crown and
 * shining eyes at 3. The Kaleidoscope line and its shards are made of glass: frost blue skin.
 *
 * Heads: skin k l m, hair h i j, headwear e f g n (mirror silver, or gold where set), glowing eyes K O, the outline o.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';

/** Every member: a silvered habit over grey, the line's own touches on top. */
const habit = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'mirror',
  legs: 'darkSteel',
  feet: 'leather',
  garb: 'mirror',
  trim: 'darkSteel',
  skin: 'skinLight',
  hair: 'hairDark',
  heapHead: 'hairDark',
  ...c,
});

// --- The Glass Novice line: a mirror shield, a short sword, a light habit -------------------------------

/** Cropped hair, a young round face. */
const GLASS_NOVICE = `
    ...hhhhhhh...
    ..hhhhhhhhh..
    ..hkllllllh..
    ..kllllllll..
    ..kllKllKll..
    ..kllllllll..
    ...kllmmll...
    ....kmmmk....
  `;
/** A silver hood framing a shaven face, a calm mouth. */
const MIRROR_MONK = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    ..efkllllkfe.
    ..fkllllllkf.
    ..fkllKllKlf.
    ..fkllllllkf.
    ...fkmmmmkf..
    ....fffff....
  `;
/** A tall mirrored helm with a slit, two shining eyes, a gorget. */
const SPECULUM = `
    .....nnn.....
    ....ennne....
    ...efffffe...
    ..efffffffe..
    ..effffffffe.
    ..ggOgggOggg.
    ..efffffffe..
    ..effffffffe.
    ...eeeeeee...
  `;

export const glassNovice = humanoid({
  unit: 'glass_novice',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: GLASS_NOVICE,
  colours: habit({ garb: 'linen', hair: 'hairBrown', heapHead: 'hairBrown' }),
});

export const mirrorMonk = humanoid({
  unit: 'mirror_monk',
  build: 'light',
  weapon: 'staff',
  style: 'melee',
  head: MIRROR_MONK,
  colours: habit({ armour: 'darkSteel', legs: 'mirror', headwear: 'mirror', heapHead: 'mirror' }),
});

export const speculum = humanoid({
  unit: 'speculum',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: SPECULUM,
  colours: habit({ garb: 'plum', headwear: 'mirror', trim: 'gold', heapHead: 'mirror', eyes: 'frost' }),
});

// --- The Shard Thrower line: glass shards flung, then a bow of glass -----------------------------------

/** A messy fringe over one eye, a grin. */
const SHARD_THROWER = `
    ..hhhhhhhh...
    .hhhhhhhhhh..
    .hhhhhllllh..
    ..hhkllllll..
    ..hkllllKll..
    ..kllllllll..
    ...klmmmmll..
    ....kmmmk....
  `;
/** A silver headband, a long braid behind, sharp eyes. */
const GLASS_ARCHER = `
    ...hhhhhhh...
    ..hhhhhhhhh..
    ..eeeeeeeee..
    ..hkllllllkh.
    ..kllKlllKll.
    ..kllllllllh.
    ...kllmmll.h.
    ....kmmmk..h.
  `;
/** A prism circlet of gold points, long pale hair, shining eyes. */
const PRISM_ARCHER = `
    ..n..n..n....
    ..nnnnnnnn...
    ..hhhhhhhhh..
    .hhkllllllkh.
    .hkllOlllOlh.
    .hkllllllllh.
    .hhkllmmllkh.
    .hh.kmmmk.hh.
    .hh.......hh.
  `;

export const shardThrower = humanoid({
  unit: 'shard_thrower',
  build: 'light',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: SHARD_THROWER,
  colours: habit({ garb: 'frost', hair: 'hairBlond', heapHead: 'hairBlond' }),
});

export const glassArcher = humanoid({
  unit: 'glass_archer',
  build: 'robe',
  weapon: 'bow',
  bowLength: 30,
  back: 'cape',
  style: 'shoot',
  head: GLASS_ARCHER,
  colours: habit({ garb: 'stone', headwear: 'mirror', hair: 'hairDark', heapHead: 'hairDark' }),
});

export const prismArcher = humanoid({
  unit: 'prism_archer',
  build: 'light',
  weapon: 'bow',
  bowLength: 38,
  back: 'cape',
  style: 'shoot',
  head: PRISM_ARCHER,
  colours: habit({
    garb: 'white',
    headwear: 'gold',
    trim: 'gold',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
    eyes: 'frost',
  }),
});

// --- The Lens Grinder line: a lens on a staff, a beam -------------------------------------------------

/** A bald head, a jeweller's loupe over one eye, a short beard. */
const LENS_GRINDER = `
    ....kllll....
    ...kllllll...
    ..kllllllll..
    ..kllllllll..
    ..kllnnnllll.
    ..kllnKnllll.
    ..kllnnnllll.
    ..hhhllllhhh.
    ...hhhhhhh...
  `;
/** A brimmed lantern hood, round spectacles. */
const LANTERN_LENS = `
    .....eee.....
    ....efffe....
    ..eeeeeeeee..
    .ggggggggggg.
    ..kllllllll..
    ..knnnllnnnl.
    ..knKnllnKnl.
    ..knnnllnnnl.
    ...kllmmll...
    ....kmmmk....
  `;
/** A great sun disc behind the head, gold rays, burning eyes. */
const SUN_LENS = `
    .n...nnn...n.
    ..n.nnnnn.n..
    ...nnnnnnn...
    .nnnkllllknn.
    ..nkllllllkn.
    ..nkOllllOkn.
    ..nkllllllkn.
    ...kllmmllk..
    .n..kmmmmk..n
  `;

export const lensGrinder = humanoid({
  unit: 'lens_grinder',
  build: 'light',
  weapon: 'spear',
  back: 'pack',
  style: 'spell',
  head: LENS_GRINDER,
  colours: habit({ armour: 'leather', headwear: 'gold', hair: 'hairGrey', heapHead: 'hairGrey' }),
});

export const lanternLens = humanoid({
  unit: 'lantern_lens',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: LANTERN_LENS,
  colours: habit({ garb: 'frost', headwear: 'mirror', heapHead: 'mirror' }),
});

export const sunLens = humanoid({
  unit: 'sun_lens',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  offhand: 'book',
  style: 'spell',
  head: SUN_LENS,
  colours: habit({ armour: 'gold', headwear: 'gold', trim: 'gold', heapHead: 'gold', eyes: 'saffron' }),
});

// --- The Silvered Sister line: a book, healing hands --------------------------------------------------

/** A short wimple, a kind face. */
const SILVERED_SISTER = `
    ...eeeeeee...
    ..efffffffe..
    ..efkllllkfe.
    ..fkllllllkf.
    ..fkllKlKllf.
    ..fkllllllkf.
    ..ffkllmlkff.
    ..fff.kk.fff.
  `;
/** A long silver veil, a gold circlet across the brow. */
const MIRROR_SAINT = `
    ....eeeee....
    ...efffffe...
    ..ennnnnnnne.
    ..efkllllkfe.
    .efkllKlKllfe
    .efkllllllkfe
    .effkllmlkffe
    .eff..kk..ffe
    .ee.......ee.
  `;
/** A tall mirror headdress, a gold halo ring, shining eyes. */
const LOOKING_GLASS_ABBESS = `
    ...nnnnnnn...
    ..n.eeeee.n..
    ..n.efffe.n..
    ...efffffe...
    ..efkllllkfe.
    ..fkllOlOllf.
    ..fkllllllkf.
    ..ffkllmlkff.
    .ffff.kk.ffff
  `;

export const silveredSister = humanoid({
  unit: 'silvered_sister',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: SILVERED_SISTER,
  colours: habit({ armour: 'white', headwear: 'mirror', heapHead: 'mirror' }),
});

export const mirrorSaint = humanoid({
  unit: 'mirror_saint',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  style: 'spell',
  head: MIRROR_SAINT,
  colours: habit({ garb: 'linen', headwear: 'mirror', heapHead: 'mirror' }),
});

export const lookingGlassAbbess = humanoid({
  unit: 'looking_glass_abbess',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: LOOKING_GLASS_ABBESS,
  colours: habit({ garb: 'white', headwear: 'mirror', trim: 'gold', heapHead: 'mirror', eyes: 'frost' }),
});

// --- The Echo line: two blades, a face that copies -----------------------------------------------------

/** A smooth blank mask, two eye holes, a hood. */
const ECHO = `
    ...eeeeeee...
    ..efffffffe..
    ..efnnnnnfe..
    ..fnnnnnnnf..
    ..fnoonoonf..
    ..fnnnnnnnf..
    ..fnnnonnnf..
    ...fnnnnnf...
    ....fffff....
  `;
/** Half a mask, half a face: the copy half done. */
const DOPPEL = `
    ...hhheeee...
    ..hhhhffffe..
    ..hklllnnnf..
    ..kllllnnnnf.
    ..kllKlnoonf.
    ..kllllnnnnf.
    ...kllmnnnf..
    ....kmmnnf...
  `;
/** A cracked mirror mask, gold seams, shining eyes. */
const PERFECT_COPY = `
    ....eeeee....
    ...efffffe...
    ..ennnnnnne..
    ..nnngnnnnn..
    ..nOnngnnOn..
    ..nnnnngnnn..
    ..nnngnnnnn..
    ...nnnngnn...
    ....nnnnn....
  `;

export const echo = humanoid({
  unit: 'echo',
  build: 'light',
  weapon: 'gsword',
  style: 'melee',
  head: ECHO,
  colours: habit({ garb: 'stone', headwear: 'mirror', heapHead: 'mirror' }),
});

export const doppel = humanoid({
  unit: 'doppel',
  build: 'light',
  weapon: 'axe2h',
  style: 'melee',
  head: DOPPEL,
  colours: habit({ garb: 'ember', headwear: 'mirror', hair: 'hairBrown', heapHead: 'hairBrown' }),
});

export const perfectCopy = humanoid({
  unit: 'perfect_copy',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: PERFECT_COPY,
  colours: habit({
    armour: 'gold',
    garb: 'white',
    headwear: 'mirror',
    trim: 'gold',
    heapHead: 'mirror',
    eyes: 'frost',
  }),
});

// --- The Kaleidoscope line: glass folk, frost blue skin ------------------------------------------------

/** A small faceted glass head, big eyes. */
const KALEIDOSCOPE_CHILD = `
    .....kk......
    ....kllk.....
    ...kllllk....
    ..kllllllk...
    ..kKllllKk...
    ..kllllllk...
    ...kllllk....
    ....kmmk.....
  `;
/** A turning wheel of coloured panes around a glass face. */
const KALEIDOSCOPE = `
    ..e.n.e.n.e..
    ...enenene...
    ..nkllllllkn.
    ..ekllllllke.
    ..nkKllllKkn.
    ..ekllllllke.
    ...kllmmllk..
    ...e.kmmk.e..
  `;
/** A head of broken glass, shards floating apart, one burning eye. */
const THE_SHATTERED_ONE = `
    .k...kk...k..
    ...kllk.kl...
    .k.kll.kllk..
    ..kll..llllk.
    ..kOl.llllk..
    ...kll.lllk.k
    ..k.kll.lk...
    ....km.mk..k.
  `;
/** A floating shard of glass: no face, a glint. */
const GLASS_SHARD = `
    ......k......
    .....klk.....
    ....kllk.....
    ....kllKk....
    ...kllllk....
    ...klllk.....
    ....kmk......
  `;

export const kaleidoscopeChild = humanoid({
  unit: 'kaleidoscope_child',
  build: 'light',
  weapon: 'hand',
  back: 'pack',
  style: 'spell',
  head: KALEIDOSCOPE_CHILD,
  colours: habit({ garb: 'magic', skin: 'frost', heapHead: 'frost' }),
});

export const kaleidoscope = humanoid({
  unit: 'kaleidoscope',
  build: 'robe',
  weapon: 'sword',
  style: 'spell',
  head: KALEIDOSCOPE,
  colours: habit({ garb: 'plum', skin: 'frost', headwear: 'gold', heapHead: 'frost' }),
});

export const theShatteredOne = humanoid({
  unit: 'the_shattered_one',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: THE_SHATTERED_ONE,
  colours: habit({ armour: 'plum', skin: 'frost', trim: 'gold', heapHead: 'frost', eyes: 'magic' }),
});

export const glassShard = humanoid({
  unit: 'glass_shard',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: GLASS_SHARD,
  colours: habit({ skin: 'frost', armour: 'mirror', legs: 'mirror', feet: 'mirror', heapHead: 'frost' }),
});
