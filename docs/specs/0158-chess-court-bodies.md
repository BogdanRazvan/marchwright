# 0158: The Chess Court drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 members were the shared `humanoid()` body on a pedestal. The Castle was a man with a large axe, the Black Knight had no horse, and
The King was The Regent with a different hat.

## Change

`src/art/sprites/kit/courtfolk.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0157 did for other factions; faces,
crowns, horse heads, battlements and chequers are in `kit/courtHeads.ts`, 18 weapons in `kit/courtArms.ts`. One idea runs through the
faction: **the piece takes over**. A first star is a person dressed as one, a second is half carved, a third is the piece. Pawns, bishops
and queens are ivory; rooks, knights and kings are ebony.

| Line                                      | Body   | What sets each star apart                                                                      |
| ----------------------------------------- | ------ | ---------------------------------------------------------------------------------------------- |
| Pawn, Veteran Pawn, Iron Pawn             | pawn   | a small board for a shield; a tall board and a pike; iron, with the crown out of his pack      |
| Rook, Tower, Castle                       | rook   | a piece of wall on his arm; a tower with a watchman in it; a castle with a gate and a scowl    |
| Court Knight, Knight Errant, Black Knight | knight | a hobby horse worn at the waist; a carved horse in mid leap; a horse's head as tall as a door  |
| Bishop, Archbishop, Cardinal of Squares   | bishop | a mitre with the cut in it; a taller one and a book; a red hat, with both diagonals behind him |
| Queen's Guard, Queen's Hand, The Queen    | queen  | a glaive; two swords and a chequered gown; a fan of swords behind her                          |
| Prince, Regent, The King                  | royal  | a crown too big for him; another's crown on a cushion; a throne he does not leave              |

- They get about as pieces do: picked up and put down. A captured piece lies on its side.
- The faction's silhouette piece (spec 0130) is still the turned foot, redrawn with a wider base and a gold ring.
- Library cards and the board show them whole (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/chessBodies.test.ts`: each line has its body, no two people share one with the weapon left out (33%, `tests/spriteBodies.ts`), a
third star is drawn larger than its first, and every unit stands on the turned foot and shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
