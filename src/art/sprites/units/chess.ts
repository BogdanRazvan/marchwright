/**
 * The Chess Court (specs 0127 and 0158): six lines, a body to each, drawn by `courtfolk()`. Pawns, bishops and queens are
 * carved in ivory; rooks, knights and kings in ebony. The piece takes over with each star.
 */
import { courtfolk } from '../kit/courtfolk';

// ---------- the Pawn's line: one square at a time ----------

export const pawn = courtfolk({
  unit: 'pawn',
  star: 1,
  body: 'pawn',
  side: 'ivory',
  weapon: 'pawnsword',
  face: 'recruit',
  gear: 'bare',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const veteranPawn = courtfolk({
  unit: 'veteran_pawn',
  star: 2,
  body: 'pawn',
  side: 'ivory',
  weapon: 'pawnpike',
  face: 'veteran',
  gear: 'bare',
  skin: 'skinTan',
  hair: 'hairGrey',
});

export const ironPawn = courtfolk({
  unit: 'iron_pawn',
  star: 3,
  body: 'pawn',
  side: 'ivory',
  weapon: 'pawngreat',
  face: 'ironball',
  gear: 'crownatop',
  skin: 'skinLight',
  hair: 'hairBrown',
});

// ---------- the Rook's line: a wall that walks ----------

export const rook = courtfolk({
  unit: 'rook',
  star: 1,
  body: 'rook',
  side: 'ebony',
  weapon: 'rookmace',
  face: 'doorman',
  gear: 'crenels',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const tower = courtfolk({
  unit: 'tower',
  star: 2,
  body: 'rook',
  side: 'ebony',
  weapon: 'gatehammer',
  face: 'watchman',
  gear: 'bare',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const castle = courtfolk({
  unit: 'castle',
  star: 3,
  body: 'rook',
  side: 'ebony',
  weapon: 'castlemaul',
  face: 'none',
  gear: 'bare',
  skin: 'skinLight',
  hair: 'hairBrown',
});

// ---------- the Court Knight's line: two up, one across ----------

export const courtKnight = courtfolk({
  unit: 'court_knight',
  star: 1,
  body: 'knight',
  side: 'ebony',
  weapon: 'courtsabre',
  face: 'dashing',
  gear: 'feather',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const knightErrant = courtfolk({
  unit: 'knight_errant',
  star: 2,
  body: 'knight',
  side: 'ebony',
  weapon: 'errantlance',
  face: 'questing',
  gear: 'horsecrest',
  skin: 'skinDark',
  hair: 'hairDark',
});

export const blackKnight = courtfolk({
  unit: 'black_knight',
  star: 3,
  body: 'knight',
  side: 'ebony',
  weapon: 'ebonblade',
  face: 'blackhelm',
  gear: 'blackplume',
  skin: 'skinLight',
  hair: 'hairDark',
});

// ---------- the Bishop's line: never straight at you ----------

export const bishop = courtfolk({
  unit: 'bishop',
  star: 1,
  body: 'bishop',
  side: 'ivory',
  weapon: 'slantcrook',
  face: 'mild',
  gear: 'roundmitre',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const archbishop = courtfolk({
  unit: 'archbishop',
  star: 2,
  body: 'bishop',
  side: 'ivory',
  weapon: 'archcrook',
  face: 'severe',
  gear: 'highmitre',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const cardinalOfSquares = courtfolk({
  unit: 'cardinal_of_squares',
  star: 3,
  body: 'bishop',
  side: 'ivory',
  weapon: 'squarestaff',
  face: 'cardinal',
  gear: 'galero',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Queen's Guard's line: wherever she likes ----------

export const queensGuard = courtfolk({
  unit: 'queens_guard',
  star: 1,
  body: 'queen',
  side: 'ivory',
  weapon: 'guardglaive',
  face: 'lady',
  gear: 'coronet',
  skin: 'skinLight',
  hair: 'hairBlond',
});

export const queensHand = courtfolk({
  unit: 'queens_hand',
  star: 2,
  body: 'queen',
  side: 'ivory',
  weapon: 'handrapier',
  face: 'duellist',
  gear: 'sweptbun',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const theQueen = courtfolk({
  unit: 'the_queen',
  star: 3,
  body: 'queen',
  side: 'ivory',
  weapon: 'queenblade',
  face: 'queen',
  gear: 'greatcrown',
  skin: 'skinLight',
  hair: 'hairDark',
});

// ---------- the Prince's line: never strikes a blow ----------

export const prince = courtfolk({
  unit: 'prince',
  star: 1,
  body: 'royal',
  side: 'ebony',
  weapon: 'princerod',
  face: 'princeling',
  gear: 'bigcrown',
  skin: 'skinLight',
  hair: 'hairBlond',
});

export const regent = courtfolk({
  unit: 'regent',
  star: 2,
  body: 'royal',
  side: 'ebony',
  weapon: 'regentmace',
  face: 'regent',
  gear: 'circlet',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const theKing = courtfolk({
  unit: 'the_king',
  star: 3,
  body: 'royal',
  side: 'ebony',
  weapon: 'kingsceptre',
  face: 'king',
  gear: 'crosscrown',
  skin: 'skinLight',
  hair: 'hairGrey',
});
