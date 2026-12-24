/**
 * The Living Library (specs 0124 and 0156): six lines, a body to each step that needs one, drawn by `libraryfolk()`, and
 * the paper worms the Bookworm's line folds. The book takes over with each star.
 */
import { libraryfolk } from '../kit/libraryfolk';

// ---------- the Scribe's line: words that do things ----------

export const scribe = libraryfolk({
  unit: 'scribe',
  star: 1,
  body: 'quill',
  weapon: 'bigquill',
  face: 'stained',
  gear: 'inkcap',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const copyist = libraryfolk({
  unit: 'copyist',
  star: 2,
  body: 'quill',
  weapon: 'bigquill',
  face: 'copying',
  gear: 'flathat',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const illuminator = libraryfolk({
  unit: 'illuminator',
  star: 3,
  body: 'quill',
  weapon: 'goldquill',
  face: 'gilded',
  gear: 'capital',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Librarian's line: quiet, please ----------

export const librarian = libraryfolk({
  unit: 'librarian',
  star: 1,
  body: 'stacks',
  weapon: 'rulerblade',
  face: 'stern',
  gear: 'bun',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const archivist = libraryfolk({
  unit: 'archivist',
  star: 2,
  body: 'stacks',
  weapon: 'ladder',
  face: 'walrus',
  gear: 'visorcap',
  skin: 'skinTan',
  hair: 'hairBrown',
});

export const keeperOfTheClosedStacks = libraryfolk({
  unit: 'keeper_of_the_closed_stacks',
  star: 3,
  body: 'stacks',
  weapon: 'stackkey',
  face: 'shut',
  gear: 'stackhood',
});

// ---------- the Footnote's line: small print ----------

export const footnote = libraryfolk({
  unit: 'footnote',
  star: 1,
  body: 'note',
  weapon: 'asterisk',
  face: 'smirk',
  gear: 'paperhat',
  skin: 'skinLight',
  hair: 'hairBlond',
});

export const marginalia = libraryfolk({
  unit: 'marginalia',
  star: 2,
  body: 'snail',
  weapon: 'penlance',
  face: 'visor',
  gear: 'plume',
});

export const errata = libraryfolk({
  unit: 'errata',
  star: 3,
  body: 'errata',
  weapon: 'redpen',
  face: 'struck',
  gear: 'dogear',
});

// ---------- the Bookworm's line: what reading does to you ----------

export const bookworm = libraryfolk({
  unit: 'bookworm',
  star: 1,
  body: 'worm',
  weapon: 'hand',
  face: 'goggle',
  gear: 'mop',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const bookwyrm = libraryfolk({
  unit: 'bookwyrm',
  star: 2,
  body: 'wyrm',
  weapon: 'foldstaff',
  face: 'folded',
  gear: 'foldhood',
});

export const indexDragon = libraryfolk({
  unit: 'index_dragon',
  star: 3,
  body: 'dragon',
  weapon: 'hand',
});

// ---------- the Ink Blot's line: spilled ----------

export const inkBlot = libraryfolk({
  unit: 'ink_blot',
  star: 1,
  body: 'ink',
  weapon: 'nibknife',
});

export const inkGolem = libraryfolk({
  unit: 'ink_golem',
  star: 2,
  body: 'ink',
  weapon: 'hand',
});

export const inkColossus = libraryfolk({
  unit: 'ink_colossus',
  star: 3,
  body: 'ink',
  weapon: 'nibglaive',
});

// ---------- the Reader's line: once upon a time ----------

export const reader = libraryfolk({
  unit: 'reader',
  star: 1,
  body: 'tale',
  weapon: 'hand',
  face: 'rapt',
  gear: 'longhair',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const storyteller = libraryfolk({
  unit: 'storyteller',
  star: 2,
  body: 'tale',
  weapon: 'hand',
  face: 'teller',
  gear: 'patchhood',
  skin: 'skinTan',
  hair: 'hairGrey',
});

export const theLastChapter = libraryfolk({
  unit: 'the_last_chapter',
  star: 3,
  body: 'tale',
  weapon: 'endscythe',
  face: 'ending',
  gear: 'endhood',
});

// ---------- a page ----------

export const paperWorm = libraryfolk({ unit: 'paper_worm', star: 1, body: 'paper', weapon: 'hand' });
