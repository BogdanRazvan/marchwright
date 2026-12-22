/**
 * The Chess Court (spec 0127): carved pieces come alive, in ivory and in ebony. Each face wears a helmet
 * shaped as its piece, so the piece reads at a glance: a pawn's ball, a rook's battlements, a knight's horse
 * head, a bishop's mitre, a queen's points, a king's cross. Each line grows as it rises. Pawns carry a sword
 * and a round shield, then a spear, then a great sword; rooks a sword, a great sword, then a great axe; queens
 * a great sword, then two swords; the princes a sceptre and never a blow.
 *
 * Heads: skin k l m, helm e f g n (the piece's stone), gold Y Z, glowing eyes K O, the outline o.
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

/** A pawn's ball helmet over a young face. */
const PAWN = `
    ....fffff....
    ..fffffffff..
    .fffffffffff.
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A plumed ball helmet, the chin strap on. */
const VETERAN_PAWN = `
    ......Y......
    .....fff.....
    ..fffffffff..
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A riveted iron ball helmet, the mouth a slot. */
const IRON_PAWN = `
    ....fffff....
    ..fffffffff..
    .ffnfffffnff.
    .ffkkkkkkkff.
    ..kllKllKllk.
    ..kllllllllk.
    ..klllmmlllk.
    ...kkkkkkkk..
  `;

/** A battlement helm, three merlons. */
const ROOK = `
    ..ff..ff..ff.
    .fffffffffff.
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A tall battlement helm, the merlons doubled. */
const TOWER = `
    ..ff..ff..ff.
    ..ff..ff..ff.
    .fffffffffff.
    .ffkkkkkkkff.
    ..kllKllKllk.
    ..kllllllllk.
    ..klllmmlllk.
    ...kkkkkkkk..
  `;

/** A keep helm, four merlons, the face behind a slit. */
const CASTLE = `
    .ff.ff.ff.ff.
    .ff.ff.ff.ff.
    .fffffffffff.
    .ffkkkkkkkff.
    .ffkKlllKkff.
    .ffklllllkff.
    ..ffkkkkkff..
    ...fffffff...
  `;

/** A horse-head helm worn above the face, mane down the back. */
const COURT_KNIGHT = `
    ...ff..ff....
    .hhfffffff...
    .hhfffffffYnf
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A horse-head helm with a long mane and a gold bridle. */
const KNIGHT_ERRANT = `
    ..ff..ff.....
    hhhfffffff...
    hhhfffffffYnf
    hhhkkkkkkff..
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A horse-head helm above a face lit by burning eyes. */
const BLACK_KNIGHT = `
    ...ff..ff....
    .hhfffffff...
    .hhfffffffYnf
    .ffkkkkkkkff.
    ..kllllllllk.
    ..klOllllOlk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A bishop's mitre helm, the ball at the tip and the slit cut in it. */
const BISHOP = `
    ......Y......
    .....fff.....
    ....fffff....
    ....ffnff....
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A tall mitre helm with a cut slit. */
const ARCHBISHOP = `
    ......Y......
    .....fff.....
    ....fffff....
    ...fffffff...
    ..fffffffff..
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A gold-banded mitre helm, the eyes shining through the cut. */
const CARDINAL_OF_SQUARES = `
    ......Z......
    .....fff.....
    ....YfffY....
    ....ffnff....
    ..fffffffff..
    .ffkkkkkkkff.
    ..klOllllOlk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A queen's pointed crown helm over a young face. */
const QUEENS_GUARD = `
    ..f.f.f.f.f..
    ..fffffffff..
    ..fffffffff..
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A pointed crown helm with a ball on the top point. */
const QUEENS_HAND = `
    ......Y......
    ..f.f.f.f.f..
    ..fffffffff..
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** The queen's tall crown helm, her eyes shining under it. */
const THE_QUEEN = `
    ......Y......
    ..f.f.f.f.f..
    ..fffffffff..
    ..fffffffff..
    .ffkkkkkkkff.
    ..kllOllOllk.
    ..kllllllllk.
    ..klllmmlllk.
    ...kkkkkkkk..
  `;

/** A king's crown helm, the cross above a young face. */
const PRINCE = `
    ......Y......
    .....YYY.....
    ......Y......
    ..YfffffffY..
    .ffkkkkkkkff.
    ..kllllllllk.
    ..kllKllKllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** A king's crown helm, side points and a jeweled band. */
const REGENT = `
    ......Y......
    .....YYY.....
    ......Y......
    .YfffffffffY.
    .ffkkkkkkkff.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

/** The king's tall crown helm, the cross above and the eyes shining. */
const THE_KING = `
    ......Y......
    .....YYY.....
    ......Y......
    ..Y.fffff.Y..
    .YfffffffffY.
    .ffkkkkkkkff.
    ..klOllllOlk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

export const pawn = humanoid({
  unit: 'pawn',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: PAWN,
  colours: ivory({ garb: 'chessEbony', headwear: 'chessIvory', heapHead: 'chessIvory' }),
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
  colours: ebony({
    garb: 'chessIvory',
    skin: 'skinTan',
    trim: 'gold',
    eyes: 'gold',
    headwear: 'chessIvory',
    heapHead: 'chessIvory',
  }),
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
    headwear: 'chessIvory',
    heapHead: 'chessIvory',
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
  colours: ebony({ headwear: 'chessIvory', heapHead: 'chessIvory', skin: 'skinDark', garb: 'chessIvory' }),
});

export const knightErrant = humanoid({
  unit: 'knight_errant',
  build: 'plate',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: KNIGHT_ERRANT,
  colours: ebony({ skin: 'skinDark', headwear: 'chessIvory', heapHead: 'chessIvory', eyes: 'gold' }),
});

export const blackKnight = humanoid({
  unit: 'black_knight',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: BLACK_KNIGHT,
  colours: ebony({
    headwear: 'chessEbony',
    heapHead: 'chessEbony',
    hair: 'chessIvory',
    eyes: 'chessIvory',
    trim: 'gold',
  }),
});

export const bishop = humanoid({
  unit: 'bishop',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: BISHOP,
  colours: ivory({
    armour: 'chessEbony',
    trim: 'gold',
    legs: 'chessIvory',
    headwear: 'chessIvory',
    heapHead: 'chessIvory',
  }),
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
    headwear: 'chessIvory',
    heapHead: 'chessIvory',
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
