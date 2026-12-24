# 0156: The Living Library drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 members were the shared `humanoid()` body in pale robes. The Index Dragon and the ink creatures were people in costume, and
Marginalia, the knight on a snail, had no snail.

## Change

`src/art/sprites/kit/libraryfolk.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0155 did for other factions; faces,
headgear, books and shelves are in `kit/libraryHeads.ts`, 12 weapons in `kit/libraryArms.ts`. One idea runs through the faction:
**the book takes over**. A first star reads it, a second has its pages in him, a third is in it.

| Line                                              | Body                | What sets each star apart                                                                       |
| ------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------- |
| Scribe, Copyist, Illuminator                      | quill               | an inky apron and a giant quill; four arms and a candle on his hat; a gilded capital behind him |
| Librarian, Archivist, Keeper of the Closed Stacks | stacks              | a locked book for a shield; a cabinet of drawers and a ladder; a walking bookcase in chains     |
| Footnote, Marginalia, Errata                      | note, snail, errata | very small, with an asterisk; a knight on a snail; a man of paper strips, struck out in red     |
| Bookworm, Bookwyrm, Index Dragon                  | worm, wyrm, dragon  | a boy behind a book; paper from the waist down; a dragon of folded paper with spectacles        |
| Ink Blot, Ink Golem, Ink Colossus                 | ink                 | a puddle with two nibs; a hulk with its bottle; a giant crowned with quills                     |
| Reader, Storyteller, The Last Chapter             | tale                | a book and rising light; a pop-up castle and moon behind him; the last two pages for wings      |

- The Paper Worm (`paper`) is a caterpillar folded out of a page.
- The dragon is the Dragon Cult's `drawDragon()` in paper colours, with creases and print on its wings.
- The faction's silhouette piece (spec 0130) is still the book pack, redrawn as a strapped stack of books.
- Library cards and the board show them whole (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/libraryBodies.test.ts`: each line has its bodies, no two people share one with the weapon left out (33%, `tests/spriteBodies.ts`), a
third star is drawn larger than its first, and every unit shows its side's cloth. Plus the sprite, faction look and silhouette tests.
