/**
 * The Coven's witches (spec 0115): deep violet hoods and hats, bone charms, crooked staffs. Each line ages
 * as it rises: a young hedge witch, a cunning woman under a pointed hat, a grey wise woman under twigs.
 */
import { humanoid } from '../kit/humanoid';

/** A young witch's violet hood, a fringe of brown hair. */
const HOOD_YOUNG = `
    ....eeeee....
    ...effffee...
    ..efffffffe..
    .effhhhhhffe.
    .efhklllkhfe.
    .efkloololfe.
    .eekllllllke.
    ..ekllmmlke..
    ...eklllke...
    ....eeeee....
  `;
/** A tall pointed hat over the hood, a hooked nose. */
const POINTED_HAT = `
    .......e.....
    ......ef.....
    .....eff.....
    ....efffe....
    ...effffe....
    ..efffffffe..
    eeeeeeeeeeeee
    .hhkllllkhh..
    .hkloololll..
    .hklllllmll..
    .hhkllmmlkh..
    ..hkkllkkh...
    ...hh..hh....
  `;
/** A crown of twigs over long grey hair, eyes that glow. */
const TWIG_CROWN = `
    .e..e...e..e.
    .ef.ef.fe.fe.
    ..efffffffe..
    .hhhhhhhhhhh.
    hhkllllllkhh.
    hhkKllllKlhh.
    hhklllmllkhh.
    hh.kllmmlkhh.
    hh..klllk.hh.
    .h...kkk...h.
  `;

export const hedgeWitch = humanoid({
  unit: 'hedge_witch',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: HOOD_YOUNG,
  colours: {
    armour: 'linen',
    legs: 'coven',
    feet: 'leather',
    garb: 'coven',
    trim: 'linen',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'coven',
    heapHead: 'coven',
  },
});

export const cunningWoman = humanoid({
  unit: 'cunning_woman',
  build: 'light',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: POINTED_HAT,
  colours: {
    armour: 'coven',
    legs: 'night',
    feet: 'leather',
    garb: 'plum',
    trim: 'linen',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'coven',
    heapHead: 'coven',
  },
});

export const wiseWoman = humanoid({
  unit: 'wise_woman',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  style: 'spell',
  head: TWIG_CROWN,
  colours: {
    armour: 'linen',
    legs: 'umber',
    feet: 'umber',
    garb: 'coven',
    trim: 'plum',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'wood',
    heapHead: 'hairGrey',
    eyes: 'magic',
  },
});

/** A violet hood with black crow feathers, a long beak mask. */
const CROW_HOOD = `
    ...eeeeee....
    ..effffffe...
    .effnnnnffe..
    .efnhhhhnfe..
    .efkKllKkfe..
    .eekllllllooo
    ..eklllllooo.
    ...ekllllke..
    ....eeeee....
  `;
/** A rook feather crest, a dark beak. */
const ROOK_CREST = `
    ..e.e.e.e....
    ..efefefe....
    ..eeeeeee....
    .hhhhhhhhh...
    .hkKllKlkhh..
    .hklllllloooo
    .hhklllloooo.
    ..hkllllkh...
    ...hhkkhh....
  `;
/** A bone mask under a raven crest, long black hair. */
const RAVEN_MASK = `
    ...e.e.e.....
    ..eefefee....
    .eeffffffe...
    .hhhhhhhhhh..
    hhzzzzzzzzh..
    hhzKzzzKzzhh.
    hhzzzzzzzzhh.
    hh.zzzzzzhh..
    hh..zzzz..hh.
    .h.........h.
  `;

export const crowWitch = humanoid({
  unit: 'crow_witch',
  build: 'light',
  weapon: 'hand',
  style: 'throw',
  head: CROW_HOOD,
  colours: {
    armour: 'coven',
    legs: 'night',
    feet: 'leather',
    garb: 'linen',
    trim: 'linen',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'coven',
    heapHead: 'coven',
  },
});

export const rookWitch = humanoid({
  unit: 'rook_witch',
  build: 'light',
  weapon: 'hand',
  back: 'cape',
  style: 'throw',
  head: ROOK_CREST,
  colours: {
    armour: 'plum',
    legs: 'night',
    feet: 'leather',
    garb: 'coven',
    trim: 'linen',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'coven',
    heapHead: 'hairDark',
  },
});

export const ravenMother = humanoid({
  unit: 'raven_mother',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'throw',
  head: RAVEN_MASK,
  colours: {
    armour: 'linen',
    legs: 'umber',
    feet: 'umber',
    garb: 'coven',
    trim: 'linen',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'umber',
    heapHead: 'hairDark',
    eyes: 'magic',
  },
});

/** A crone's violet hood over a broad, warty green face. */
const BOG_HOOD = `
    ....eeeee....
    ..eefffffee..
    .effffffffe..
    .efhhhhhhhfe.
    .ehkllllllkh.
    .ehklolloll..
    .eekllmmlllk.
    ..eklmmmmlk..
    ...ekllllk...
    ....eeeee....
  `;
/** A cowl and a bone mask, reeds sticking out. */
const MIRE_COWL = `
    ..h..h..h....
    ..heeeeeh....
    .eefffffee...
    .effffffffe..
    .efzzzzzzfe..
    .efzKzzKzzfe.
    .eezzzzzzzze.
    ..ezzzmmzze..
    ...ekllllk...
    ....eeeee....
  `;
/** Curling horns over a bone skull. */
const FEN_HORNS = `
    ee.......ee..
    .ee.....ee...
    ..eehhhhee...
    .hhkkkkkkhh..
    .hkkkkkkkkh..
    .hkoookoook..
    .hkkkkkkkkh..
    .hhkkkmmkkh..
    ..hkmkmkmkh..
    ...hkkkkkh...
  `;

export const bogCrone = humanoid({
  unit: 'bog_crone',
  build: 'light',
  weapon: 'spear',
  style: 'melee',
  head: BOG_HOOD,
  colours: {
    armour: 'moss',
    legs: 'moss',
    feet: 'leather',
    garb: 'coven',
    trim: 'linen',
    skin: 'moss',
    hair: 'hairDark',
    headwear: 'coven',
    heapHead: 'coven',
  },
});

export const mireHag = humanoid({
  unit: 'mire_hag',
  build: 'light',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: MIRE_COWL,
  colours: {
    armour: 'moss',
    legs: 'moss',
    feet: 'umber',
    garb: 'coven',
    trim: 'linen',
    skin: 'moss',
    hair: 'moss',
    headwear: 'coven',
    heapHead: 'coven',
  },
});

export const fenMother = humanoid({
  unit: 'fen_mother',
  build: 'robe',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: FEN_HORNS,
  colours: {
    armour: 'coven',
    legs: 'moss',
    feet: 'umber',
    garb: 'moss',
    trim: 'linen',
    skin: 'linen',
    hair: 'moss',
    headwear: 'linen',
    heapHead: 'linen',
    eyes: 'magic',
  },
});

/** Bare red hair parted in the middle, a long braid down one side. */
const HEARTH_BRAID = `
    ...hhhhhh....
    ..hhiiiihh...
    .hhikkkkihh..
    .hiklllllkh..
    .hkloololkh..
    .hklllllllh..
    .hhkllmmlkh..
    ..hhklllkhh..
    ...hhkkkh.h..
    .........hh..
    .........ih..
    ..........h..
  `;
/** A deep cowl, the face in its shadow, slit eyes. */
const HOLLOW_COWL = `
    ....eeeee....
    ...efffffe...
    ..efffffffe..
    .effgggggffe.
    .efgkkkkkgfe.
    .efgKkkkKgfe.
    .efgkllllgfe.
    .effgkmmkgfe.
    ..effgkkgffe.
    ...eeffffe...
    ....eeeee....
  `;
/** A bone crown over long white hair, eyes that glow like her cats'. */
const BONE_CROWN = `
    ..e.e.e.e.e..
    ..efefefefe..
    ..eeeeeeeee..
    .hhhhhhhhhhh.
    hhhkllllkhhh.
    hhkKllllKkhh.
    hhkllllllkhh.
    hhhkllmmlkhh.
    hh.hkllllkhh.
    hh..hkkkh.hh.
    .h.........h.
  `;

export const hearthWitch = humanoid({
  unit: 'hearth_witch',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: HEARTH_BRAID,
  colours: {
    armour: 'linen',
    legs: 'coven',
    feet: 'leather',
    garb: 'plum',
    trim: 'coven',
    skin: 'skinLight',
    hair: 'rust',
    headwear: 'coven',
    heapHead: 'coven',
  },
});

export const hollowWitch = humanoid({
  unit: 'hollow_witch',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: HOLLOW_COWL,
  colours: {
    armour: 'coven',
    legs: 'umber',
    feet: 'umber',
    garb: 'coven',
    trim: 'linen',
    skin: 'skinTan',
    hair: 'rust',
    headwear: 'coven',
    heapHead: 'coven',
    eyes: 'magic',
  },
});

export const motherOfCats = humanoid({
  unit: 'mother_of_cats',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: BONE_CROWN,
  colours: {
    armour: 'coven',
    legs: 'coven',
    feet: 'umber',
    garb: 'coven',
    trim: 'linen',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'linen',
    heapHead: 'hairGrey',
    eyes: 'magic',
  },
});

/** A moss hood pulled low, grey wisps, a long hooked nose. */
const CRONE_HOOD = `
    ....eeeee....
    ...effffee...
    ..effffffee..
    .effhhhhhffe.
    .efhkllllhfe.
    .efkOllOlkfe.
    .eekllllllle.
    .eehklllmlke.
    ..ehkkmmkhe..
    ...hhkkkhh...
    ....h...h....
  `;
/** A violet crown of thorns over grey hair, eyes that glow. */
const THORN_CROWN = `
    .e.e..e..e.e.
    .efe.efe.efe.
    ..efffffffe..
    .hhhhhhhhhhh.
    hhkllllllkhh.
    hhkKllllKlhh.
    hhklllllllhh.
    hh.kllmmlkhh.
    hh..klllk.hh.
    .h...kkk...h.
  `;
/** A black crown over a bare skull face, long white hair. */
const SKULL_CROWN = `
    ..e..e..e..e.
    ..ee.ee.ee.e.
    ..eeeeeeeeee.
    .hhkkkkkkkkh.
    hhkllllllllhh
    hhkOOllllOOhh
    hhkOKllllKOhh
    hhklllmllllhh
    hh.klmlmlmkhh
    hh..kllllk.hh
    .h...kkkk...h
  `;

export const cauldronCrone = humanoid({
  unit: 'cauldron_crone',
  build: 'light',
  weapon: 'staff',
  back: 'pack',
  style: 'spell',
  head: CRONE_HOOD,
  colours: {
    armour: 'moss',
    legs: 'umber',
    feet: 'umber',
    garb: 'moss',
    trim: 'coven',
    skin: 'moss',
    hair: 'hairGrey',
    headwear: 'moss',
    heapHead: 'moss',
  },
});

export const witchQueen = humanoid({
  unit: 'witch_queen',
  build: 'robe',
  weapon: 'shovel',
  back: 'cape',
  style: 'spell',
  head: THORN_CROWN,
  colours: {
    armour: 'moss',
    legs: 'coven',
    feet: 'umber',
    garb: 'coven',
    trim: 'moss',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'coven',
    heapHead: 'hairDark',
    eyes: 'grave',
  },
});

export const queenOfHollows = humanoid({
  unit: 'queen_of_hollows',
  build: 'robe',
  weapon: 'shovel',
  back: 'pack',
  style: 'spell',
  head: SKULL_CROWN,
  colours: {
    armour: 'coven',
    legs: 'coven',
    feet: 'umber',
    garb: 'coven',
    trim: 'moss',
    skin: 'linen',
    hair: 'hairGrey',
    headwear: 'coven',
    heapHead: 'hairGrey',
    eyes: 'grave',
  },
});
