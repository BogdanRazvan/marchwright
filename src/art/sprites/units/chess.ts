/**
 * The Chess Court (spec 0127): carved pieces come alive, in ivory and in ebony. Each line grows as it rises: a
 * coif or a plume at 2 stars, a helm, a crown or a mitre band at 3. Pawns carry a sword and a round shield, then a
 * spear, then a great sword; rooks wear battlements over a sword, a great sword, then a great axe; knights wear the
 * horse's head; bishops the mitre and a staff; the queens a great sword, then two swords; the princes a sceptre and
 * never a blow.
 *
 * Heads: skin k l m, hair h i j, headwear e f g n (the ramp set), glowing eyes K O, the outline o.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';

/** An ivory piece: ivory over ebony, walnut-brown leather. */
const ivory = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'chessIvory',
  legs: 'chessEbony',
  feet: 'leather',
  garb: 'chessIvory',
  trim: 'leather',
  skin: 'skinLight',
  hair: 'hairDark',
  heapHead: 'hairDark',
  eyes: 'chessEbony',
  ...c,
});

/** An ebony piece: ebony over ebony, ivory at the trim. */
const ebony = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'chessEbony',
  legs: 'chessEbony',
  feet: 'leather',
  garb: 'chessEbony',
  trim: 'chessIvory',
  skin: 'skinLight',
  hair: 'hairDark',
  heapHead: 'hairDark',
  eyes: 'chessIvory',
  ...c,
});

/** A round ivory cap, a plain young face. */
const PAWN = `
    ....eeeee....
    ...efffffe...
    ..efffffffe..
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A mail coif, stubble. */
const VETERAN_PAWN = `
    ...eeeeeee...
    ..eeffffffe..
    ..efkllllkfe.
    ..fkKllllKkf.
    ..fkllllllkf.
    ..fkhmmmmhkf.
    ...fkhhhhkf..
    ....fffff....
  `;

/** A great helm with a cross for a visor. */
const IRON_PAWN = `
    ....eeeee....
    ...eeeeeee...
    ..eeeeeeeee..
    ..effffnfffe.
    ..eKKKKnKKKe.
    ..effffnfffe.
    ..efffffffe..
    ...eeeeeee...
  `;

/** A helm with battlements on top, a heavy jaw. */
const ROOK = `
    ..e.e.e.e.e..
    ..eeeeeeeee..
    ..efffffffe..
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ..kkllmmllkk.
    ...kkkkkkkk..
  `;

/** A taller battlement helm, a full dark beard. */
const TOWER = `
    ..e.e.e.e.e..
    ..eeeeeeeee..
    ..eeeeeeeee..
    ..efffffffe..
    ..kllKllKllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
  `;

/** A keep for a helm, a portcullis for a visor. */
const CASTLE = `
    .e.e.e.e.e.e.
    .eeeeeeeeeee.
    .eeeeeeeeeee.
    .efffgggfffe.
    .efKfgggfKfe.
    .efffgggfffe.
    .efffgggfffe.
    ..eeeeeeeee..
  `;

/** An open helm with a horse's mane for a crest. */
const COURT_KNIGHT = `
    ...nnnn......
    ..nnnnnn.....
    ..nneeeeee...
    ..neeeeeeee..
    ..ekllllllke.
    ..ekKllllKke.
    ..ekllllllke.
    ...kkllmlkk..
    ....kkkkk....
  `;

/** A long plume, long hair under the helm. */
const KNIGHT_ERRANT = `
    .......nn....
    ......nn.....
    ....nnn......
    ...eeeeeee...
    ..eekllllkee.
    ..hkKllllKkh.
    ..hkllllllkh.
    ..hhkllmlkhh.
    ..hh.kkkk.hh.
  `;

/** A horse's head for a helm, the eyes burning in it. */
const BLACK_KNIGHT = `
    ...nnnnn.....
    ..nnnnnnn....
    ..eeeeeeeee..
    .eeeeeeeeeee.
    .eeOeeeeOeee.
    .eeeeeeeeeee.
    ..eeeeegggg..
    ...eeegggggg.
    ....eeee.....
  `;

/** A mitre with its slit, a tonsured scholar. */
const BISHOP = `
    .....eee.....
    ....ee.ee....
    ...eeefeee...
    ...eeeeeee...
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A taller mitre and a long grey beard. */
const ARCHBISHOP = `
    .....eee.....
    ....ee.ee....
    ....eefee....
    ...eeeeeee...
    ..kllllllllk.
    ..kllKllKllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
  `;

/** A banded mitre, a forked white beard, shining eyes. */
const CARDINAL_OF_SQUARES = `
    .....eee.....
    ....ee.ee....
    ...nnnnnnn...
    ...eeeeeee...
    ..kllllllllk.
    ..kllOllOllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhh..hhh..
    ...hh....hh..
  `;

/** A thin circlet, a braid down the back. */
const QUEENS_GUARD = `
    ..nnnnnnnnn..
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..hkKllllKkh.
    ..hkllllllkh.
    ...hkllmlkh..
    ...h.kkkk.h..
    ...h.........
  `;

/** A pointed circlet, long dark hair to the shoulders. */
const QUEENS_HAND = `
    ..nn.nnn.nn..
    ..hhhhhhhhh..
    .hhkllllllkhh
    .hhkKllllKkhh
    .hhkllllllkhh
    .hhhkllmlkhhh
    .hh..kkkk..hh
    .hh........hh
  `;

/** A tall open crown over a bun, shining eyes. */
const THE_QUEEN = `
    ..n.n.n.n.n..
    ..nnnnnnnnn..
    ..nnnnnnnnn..
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..hkOllllOkh.
    ..hkllllllkh.
    ...hkllmlkh..
    ....kkkkk....
  `;

/** A gold circlet on short fair hair, a young face. */
const PRINCE = `
    ..nnnnnnnnn..
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A low crown, a pointed goatee. */
const REGENT = `
    ..n..n..n..n.
    ..nnnnnnnnnn.
    ..hhhhhhhhhh.
    ..hkllllllkh.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllhhllk..
    .....hhhh....
  `;

/** A tall crown with a cross, a long white beard, shining eyes. */
const THE_KING = `
    ......n......
    .....nnn.....
    ..n.n.n.n.n..
    ..nnnnnnnnn..
    ..kllllllllk.
    ..kllOllOllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
  `;

export const pawn = humanoid({
  unit: 'pawn',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: PAWN,
  colours: ivory({ garb: 'chessEbony' }),
});

export const veteranPawn = humanoid({
  unit: 'veteran_pawn',
  build: 'plate',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: VETERAN_PAWN,
  colours: ivory({ headwear: 'chessIvory', heapHead: 'chessIvory', hair: 'hairBrown', garb: 'chessEbony' }),
});

export const ironPawn = humanoid({
  unit: 'iron_pawn',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: IRON_PAWN,
  colours: ivory({ headwear: 'chessIvory', heapHead: 'chessIvory', garb: 'gold', trim: 'gold' }),
});

export const rook = humanoid({
  unit: 'rook',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: ROOK,
  colours: ebony({ garb: 'chessIvory', skin: 'skinTan', trim: 'gold', eyes: 'gold', headwear: 'gold' }),
});

export const tower = humanoid({
  unit: 'tower',
  build: 'plate',
  weapon: 'gsword',
  style: 'melee',
  head: TOWER,
  colours: ebony({
    armour: 'gold',
    garb: 'chessEbony',
    skin: 'skinTan',
    hair: 'hairDark',
    trim: 'gold',
    eyes: 'gold',
    headwear: 'gold',
  }),
});

export const castle = humanoid({
  unit: 'castle',
  build: 'plate',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: CASTLE,
  colours: ebony({
    headwear: 'chessEbony',
    heapHead: 'chessEbony',
    eyes: 'gold',
    garb: 'gold',
    trim: 'gold',
  }),
});

export const courtKnight = humanoid({
  unit: 'court_knight',
  build: 'light',
  weapon: 'gsword',
  style: 'melee',
  head: COURT_KNIGHT,
  colours: ebony({ headwear: 'chessEbony', heapHead: 'chessEbony', skin: 'skinDark', garb: 'chessIvory' }),
});

export const knightErrant = humanoid({
  unit: 'knight_errant',
  build: 'plate',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: KNIGHT_ERRANT,
  colours: ebony({ skin: 'skinDark', hair: 'hairDark', headwear: 'gold', eyes: 'gold' }),
});

export const blackKnight = humanoid({
  unit: 'black_knight',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: BLACK_KNIGHT,
  colours: ebony({ headwear: 'chessEbony', heapHead: 'chessEbony', eyes: 'chessIvory', trim: 'gold' }),
});

export const bishop = humanoid({
  unit: 'bishop',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: BISHOP,
  colours: ivory({ armour: 'chessEbony', trim: 'gold', legs: 'chessIvory' }),
});

export const archbishop = humanoid({
  unit: 'archbishop',
  build: 'light',
  weapon: 'staff',
  offhand: 'book',
  back: 'cape',
  style: 'spell',
  head: ARCHBISHOP,
  colours: ivory({
    garb: 'chessEbony',
    trim: 'gold',
    legs: 'chessIvory',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
  }),
});

export const cardinalOfSquares = humanoid({
  unit: 'cardinal_of_squares',
  build: 'robe',
  weapon: 'staff',
  offhand: 'shield_round',
  style: 'spell',
  head: CARDINAL_OF_SQUARES,
  colours: ivory({
    garb: 'chessEbony',
    trim: 'gold',
    headwear: 'gold',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
    eyes: 'gold',
  }),
});

export const queensGuard = humanoid({
  unit: 'queens_guard',
  build: 'light',
  weapon: 'gsword',
  style: 'melee',
  head: QUEENS_GUARD,
  colours: ivory({ headwear: 'gold', garb: 'chessEbony' }),
});

export const queensHand = humanoid({
  unit: 'queens_hand',
  build: 'plate',
  weapon: 'sword',
  offhand: 'sword',
  back: 'cape',
  style: 'melee',
  head: QUEENS_HAND,
  colours: ivory({ headwear: 'chessIvory', trim: 'gold' }),
});

export const theQueen = humanoid({
  unit: 'the_queen',
  build: 'robe',
  weapon: 'sword',
  offhand: 'sword',
  back: 'cape',
  style: 'melee',
  head: THE_QUEEN,
  colours: ivory({ headwear: 'gold', trim: 'gold', eyes: 'gold' }),
});

export const prince = humanoid({
  unit: 'prince',
  build: 'light',
  weapon: 'staff',
  offhand: 'shield_round',
  style: 'spell',
  head: PRINCE,
  colours: ebony({ headwear: 'gold', hair: 'hairBlond', heapHead: 'hairBlond', armour: 'gold' }),
});

export const regent = humanoid({
  unit: 'regent',
  build: 'plate',
  weapon: 'staff',
  style: 'spell',
  head: REGENT,
  colours: ebony({
    armour: 'gold',
    garb: 'chessEbony',
    headwear: 'gold',
    hair: 'hairBrown',
    heapHead: 'hairBrown',
    trim: 'gold',
    eyes: 'gold',
  }),
});

export const theKing = humanoid({
  unit: 'the_king',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: THE_KING,
  colours: ebony({
    armour: 'gold',
    garb: 'chessEbony',
    headwear: 'gold',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
    trim: 'gold',
    eyes: 'gold',
  }),
});
