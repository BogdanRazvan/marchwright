/**
 * The Living Library (spec 0124): vellum robes over leather, rubric red trim, gold at the top. Each line grows
 * grander as it rises: a cap or a hood at 2 stars, a crown, a halo or burning eyes at 3. The Ink Blot line is
 * made of ink (dark skin of ink), the paper worm of paper.
 *
 * Heads: skin k l m, hair h i j, headwear e f g n (vellum, or the ramp set), glowing eyes K O, the outline o.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';

/** Every member: a vellum robe over leather, the line's own touches on top. */
const robe = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'vellum',
  legs: 'umber',
  feet: 'leather',
  garb: 'vellum',
  trim: 'crimson',
  skin: 'skinLight',
  hair: 'hairBrown',
  heapHead: 'hairBrown',
  ...c,
});

// --- The Scribe line: words thrown from the hand, then from a book -----------------------------------

/** An ink-stained cap pulled low, a quill behind the ear, a young face. */
const SCRIBE = `
    ...eeeeeee...
    ..eeffffffe..
    ..efkllllkfn.
    ..kllllllll.n
    ..kllKllKll..
    ..kllllllll..
    ...klmmmlk...
    ....kmmmk....
  `;
/** A tall scholar's hat, spectacles, a narrow chin. */
const COPYIST = `
    ....eeeee....
    ....efffe....
    ...eeeeeee...
    ..kllllllllk.
    ..kgKggKgllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kmmmk....
    .....kmk.....
  `;
/** A gold illuminated crown of letters, a long grey beard, burning eyes. */
const ILLUMINATOR = `
    ..n.e.n.e.n..
    ..eeeeeeeeee.
    ..kllllllllk.
    ..kllOllOllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
    .....hhhh....
  `;

export const scribe = humanoid({
  unit: 'scribe',
  build: 'light',
  weapon: 'hand',
  back: 'pack',
  style: 'spell',
  head: SCRIBE,
  colours: robe({ armour: 'leather', headwear: 'umber', heapHead: 'umber' }),
});

export const copyist = humanoid({
  unit: 'copyist',
  build: 'robe',
  weapon: 'hand',
  back: 'pack',
  style: 'spell',
  head: COPYIST,
  colours: robe({
    armour: 'crimson',
    trim: 'gold',
    headwear: 'vellum',
    heapHead: 'vellum',
    hair: 'hairDark',
  }),
});

export const illuminator = humanoid({
  unit: 'illuminator',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  style: 'spell',
  head: ILLUMINATOR,
  colours: robe({
    armour: 'gold',
    garb: 'white',
    trim: 'vellum',
    headwear: 'gold',
    hair: 'hairGrey',
    heapHead: 'gold',
    eyes: 'saffron',
  }),
});

// --- The Librarian line: a ledger and a long staff, a stern face ---------------------------------------

/** A tight bun, a pinched mouth, narrow eyes. */
const LIBRARIAN = `
    .....hhh.....
    ....hhhhh....
    ...hhhhhhh...
    ..hkllllllh..
    ..kllKllKll..
    ..kllllllll..
    ...kllmmlk...
    ....kmmmk....
  `;
/** A deep hood, half a face in shadow, a long nose. */
const ARCHIVIST = `
    ....eeeee....
    ...efffffe...
    ..efgggggfe..
    ..efkllllfe..
    ..fgkKllKkf..
    ..fgkllllkf..
    ..fgkllmlkf..
    ...ffkmmkf...
    ....fffff....
  `;
/** An iron-bound helm shaped like a book's spine, a heavy jaw, shining eyes. */
const KEEPER = `
    ....nnnnn....
    ...ennnnne...
    ..efffffffe..
    ..efgggggfe..
    ..egOgggOge..
    ..efffffffe..
    ..kllllllllk.
    ..kllmmmmllk.
    ...kkkkkkkk..
  `;

export const librarian = humanoid({
  unit: 'librarian',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  style: 'melee',
  head: LIBRARIAN,
  colours: robe({ armour: 'stone', hair: 'hairDark', heapHead: 'hairDark' }),
});

export const archivist = humanoid({
  unit: 'archivist',
  build: 'plate',
  weapon: 'staff',
  offhand: 'shield_round',
  style: 'melee',
  head: ARCHIVIST,
  colours: robe({ armour: 'wood', garb: 'umber', headwear: 'vellum', heapHead: 'vellum' }),
});

export const keeperOfTheClosedStacks = humanoid({
  unit: 'keeper_of_the_closed_stacks',
  build: 'light',
  weapon: 'gsword',
  back: 'pack',
  style: 'melee',
  head: KEEPER,
  colours: robe({ armour: 'darkSteel', headwear: 'stone', trim: 'gold', heapHead: 'stone', eyes: 'frost' }),
});

// --- The Footnote line: a small figure with a pen, then a long scroll ----------------------------------

/** Round spectacles, short curly hair, a smirk. */
const FOOTNOTE = `
    ...hhhhhhh...
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..kgggllgggk.
    ..kgKglgKgk..
    ..kllllllll..
    ...kllmmmk...
    ....kkkk.....
  `;
/** Margins of ink across the face, a wide-brimmed scholar's cap. */
const MARGINALIA = `
    .....eee.....
    ..eeeeeeeee..
    .efffffffffe.
    ..kllllllllk.
    ..kllKllKllk.
    ..klmlmlmllk.
    ...kllmmllk..
    ....kmmmk....
  `;
/** A red rubric mitre, an ink-black stripe across the eyes, burning eyes. */
const ERRATA = `
    ....nefen....
    ...nefffen...
    ..neffffffn..
    ..kmmmmmmmmk.
    ..kmOmmmOmmk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

export const footnote = humanoid({
  unit: 'footnote',
  build: 'light',
  weapon: 'sword',
  offhand: 'book',
  back: 'pack',
  style: 'spell',
  head: FOOTNOTE,
  colours: robe({ armour: 'plum', headwear: 'gold', hair: 'hairBlond', heapHead: 'hairBlond' }),
});

export const marginalia = humanoid({
  unit: 'marginalia',
  build: 'robe',
  weapon: 'staff',
  back: 'pack',
  offhand: 'book',
  style: 'spell',
  head: MARGINALIA,
  colours: robe({ armour: 'moss', garb: 'linen', trim: 'vellum', headwear: 'vellum', heapHead: 'vellum' }),
});

export const errata = humanoid({
  unit: 'errata',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: ERRATA,
  colours: robe({
    armour: 'white',
    garb: 'crimson',
    trim: 'vellum',
    headwear: 'crimson',
    heapHead: 'crimson',
    eyes: 'ember',
  }),
});

// --- The Bookworm line: a reader with a satchel, then a paper dragon's keeper --------------------------

/** A mop of hair over the eyes, a big grin. */
const BOOKWORM = `
    ..hhhhhhhhh..
    .hhhhhhhhhhh.
    .hhhhhhhhhhh.
    ..hlllllllh..
    ..kKllllKll..
    ..kllllllll..
    ...kmmmmmk...
    ....kkkkk....
  `;
/** Horns of rolled paper, a pointed hood. */
const BOOKWYRM = `
    .e.........e.
    ..e..eee..e..
    ...eefffee...
    ..efffffffe..
    ..efkllllkfe.
    ..fkllKllKlf.
    ..fkllllllkf.
    ...fkmmmmkf..
    ....fffff....
  `;
/** A dragon's crest of pages, gold index tabs, burning eyes. */
const INDEX_DRAGON = `
    .n.n.n.n.n.n.
    ..neeeeeeen..
    ..eeffffffe..
    ..kllllllllk.
    ..kllOllOllk.
    ..kllllllllk.
    ..kmmmmmmmmk.
    ...kkmmmmkk..
    .....kkk.....
  `;
/** A curl of paper: a worm with a mouth. */
const PAPER_WORM = `
    .....kkk.....
    ....kllllk...
    ...kllKllk...
    ...kllllllk..
    ...kmmmllk...
    ....kkllk....
    .....kk......
  `;

export const bookworm = humanoid({
  unit: 'bookworm',
  build: 'light',
  weapon: 'spear',
  offhand: 'book',
  back: 'pack',
  style: 'spell',
  head: BOOKWORM,
  colours: robe({ armour: 'cloth', garb: 'leather', trim: 'vellum', hair: 'hairBrown' }),
});

export const bookwyrm = humanoid({
  unit: 'bookwyrm',
  build: 'plate',
  weapon: 'staff',
  back: 'pack',
  style: 'spell',
  head: BOOKWYRM,
  colours: robe({ armour: 'umber', headwear: 'vellum', heapHead: 'vellum' }),
});

export const indexDragon = humanoid({
  unit: 'index_dragon',
  build: 'plate',
  weapon: 'spear',
  back: 'cape',
  style: 'spell',
  head: INDEX_DRAGON,
  colours: robe({ armour: 'gold', headwear: 'vellum', trim: 'crimson', heapHead: 'vellum', eyes: 'ember' }),
});

export const paperWorm = humanoid({
  unit: 'paper_worm',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: PAPER_WORM,
  colours: robe({
    skin: 'vellum',
    armour: 'vellum',
    garb: 'vellum',
    legs: 'crimson',
    feet: 'crimson',
    heapHead: 'vellum',
  }),
});

// --- The Ink Blot line: folk of living ink, a dripping blade -------------------------------------------

/** A blot for a head, two white eyes. */
const INK_BLOT = `
    ....k..k.....
    ...kllkllk...
    ..klllllllk..
    .kllKllKlllk.
    ..kllllllllk.
    ..kllllllk...
    ...kllkllk...
    ....k..k.....
  `;
/** A broad slab of ink, a heavy brow, a wide mouth. */
const INK_GOLEM = `
    ...kkkkkkk...
    ..kllllllllk.
    .kllllllllllk
    .kmmmmmmmmmlk
    .klKllllKlllk
    .kllllllllllk
    .klmmmmmmmllk
    ..kllllllllk.
    ...kkkkkkk...
  `;
/** A towering ink head crowned with dripping quills, burning eyes. */
const INK_COLOSSUS = `
    .n..n..n..n..
    .n..n..n..n..
    .kkkkkkkkkkk.
    .klllllllllk.
    .klOllllOlllk
    .kllllllllllk
    .kmmmmmmmmmk.
    ..kllllllllk.
    ...k.k.k.k...
  `;

export const inkBlot = humanoid({
  unit: 'ink_blot',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: INK_BLOT,
  colours: robe({ skin: 'night', heapHead: 'night', garb: 'vellum', armour: 'umber' }),
});

export const inkGolem = humanoid({
  unit: 'ink_golem',
  build: 'light',
  weapon: 'axe2h',
  back: 'pack',
  style: 'melee',
  head: INK_GOLEM,
  colours: robe({ skin: 'night', heapHead: 'night', armour: 'umber', garb: 'crimson', trim: 'vellum' }),
});

export const inkColossus = humanoid({
  unit: 'ink_colossus',
  build: 'light',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: INK_COLOSSUS,
  colours: robe({
    skin: 'night',
    heapHead: 'night',
    armour: 'gold',
    garb: 'vellum',
    headwear: 'gold',
    trim: 'crimson',
    eyes: 'ember',
  }),
});

// --- The Reader line: a storyteller with a book, then the last chapter --------------------------------

/** A soft cap, a long braid, a kind face. */
const READER = `
    ...eeeeeee...
    ..efffffffe..
    ..ekllllllke.
    ..kllKllKllh.
    ..kllllllllh.
    ...kllmmlk.h.
    ....kmmmk..h.
    ...........h.
  `;
/** A storyteller's hood of patched vellum, a grey beard. */
const STORYTELLER = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    ..efkllllkfe.
    ..fkllKllKlf.
    ..fhhllllhhf.
    ..fhhhmmhhhf.
    ...hhhhhhhh..
    ....hhhhhh...
  `;
/** A halo of turning pages, a closed face, shining eyes. */
const THE_LAST_CHAPTER = `
    ..nnnnnnnnn..
    .n.........n.
    .n.kkkkkkk.n.
    ..kllllllllk.
    ..kllOllOllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kmmmk....
  `;

export const reader = humanoid({
  unit: 'reader',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: READER,
  colours: robe({ armour: 'plum', headwear: 'crimson', heapHead: 'crimson', hair: 'hairBlond' }),
});

export const storyteller = humanoid({
  unit: 'storyteller',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: STORYTELLER,
  colours: robe({ armour: 'darkSteel', headwear: 'vellum', hair: 'hairGrey', heapHead: 'vellum' }),
});

export const theLastChapter = humanoid({
  unit: 'the_last_chapter',
  build: 'light',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: THE_LAST_CHAPTER,
  colours: robe({
    armour: 'white',
    garb: 'gold',
    trim: 'vellum',
    headwear: 'gold',
    heapHead: 'gold',
    eyes: 'frost',
  }),
});
