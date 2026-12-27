# 0168. Faction icons: simple marks on solid coins

**Date**: 2026-12-27
**Status**: Built 2026-12-27 (the user picked option C, "Simple marks", out of 18)

## Why

The user could not tell some faction icons apart. At 24 px the art had about 14 px, drawn with ink outlines on a
dark hexagon, and several factions shared nearly the same red, orange or brown.

## What changes

- Every faction and class icon is one simple shape in one colour on a solid coin. No outlines, no inner detail.
- Factions are round coins; classes are square tiles.
- Each coin has its own colour, and the faction colours used elsewhere (chips, library, damage board) follow it. The
  Oathbound, Dragon Cult, Mirror Order, Living Library and Chess Court keep their old tint there, because their coins
  are too pale or too dark for it. Faction names in the library are inked darker, so every one can be read.
- An inactive bonus is less faded than before, so its icon can still be read.

| Faction or class  | Mark           | Faction or class | Mark                      |
| ----------------- | -------------- | ---------------- | ------------------------- |
| Oathbound         | cross          | Dragon Cult      | flame with a dragon's eye |
| Eastern Dynasty   | torii gate     | Mirror Order     | hand mirror               |
| Frostborn         | snowflake      | Living Library   | open book                 |
| Barrow Host       | skull          | Hourglass Monks  | hourglass                 |
| Amberwood         | leaf           | Chess Court      | pawn                      |
| Deepforge Dwarves | hammer         | Dreamwalkers     | Zz                        |
| Sun Sultanate     | rising sun     | Bramble Pact     | ring of thorns            |
| Coven             | witch's hat    | Unlit            | candle                    |
| Legion            | crested helmet | Vanguard         | shield                    |
| Orc Warbands      | tusks          | Blade            | sword                     |
| Grand Carnival    | big top        | Mystic           | four-pointed star         |
| Moonbound         | crescent moon  | Marksman         | target                    |

## How

`TRAIT_MARKS` in `src/art/traitMarks.ts` holds the shapes and colours; `npm run trait-art` writes the files. All marks
were drawn for this game, so no credit is owed. `tests/traitMarks.test.ts` checks that every trait has a mark, that the
file is current, that the mark has at least 3:1 contrast with its coin, and that no two share a shape or a colour.
