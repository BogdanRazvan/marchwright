# 0160: The Unlit drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 members were the shared `humanoid()` body in soot blue. Nothing about the Lantern Eater ate lanterns, and the Long Dark was a man in
dark armour.

## Change

`src/art/sprites/kit/snufffolk.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0159 did for other factions; faces,
hats, lamps, candles, smoke and the mouth are in `kit/snuffHeads.ts`, 15 weapons in `kit/snuffArms.ts`, and the bows in the body builder.
One idea runs through the faction: **the light goes out**. A first star is somebody sooty, a second is half smoke or shadow, a third is the
dark, with what it took still burning in it.

| Line                                             | Body  | What sets each star apart                                                                                                    |
| ------------------------------------------------ | ----- | ---------------------------------------------------------------------------------------------------------------------------- |
| Sootling, Ashling, Ember Shade                   | soot  | a chimney sweep with brush and bucket; a hood of ash, coming apart, with two knives; smoke with embers in the cracks         |
| Candle Thief, Lamp Thief, Lanternbane            | thief | a sack of candles; a top hat, a grin and a belt of street lamps; long legs, and a lamppost for a bow                         |
| Lantern Eater, Glare Eater, Umbral Warden        | maw   | a lit stove for a belly, and a fork; a mouth for a belly, and a ladle; all mouth, with a lantern for a lure                  |
| Pale Cutthroat, Pale Stalker, Pallid Executioner | pale  | a white mask and a razor; four long legs and two knives; an apron, an axe and her own guillotine                             |
| Vesper, Vespera, Mother of Embers                | dusk  | a veil and a candle snuffer; a crown of candles and stars in the skirt; a stove for a skirt, and three ember children        |
| Warden of Ashes, Ash Sovereign, The Long Dark    | ashen | a candle snuffer for a helmet; a burnt crown and a cracked shield; an open cloak with the night sky in it and one lit window |

- The fallen leave their clothes on the floor and a thread of smoke.
- The faction's silhouette piece (spec 0130) is still the candle at the shoulder, redrawn on a gold dish, and everybody has it.
- Library cards and the board show them whole (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/unlitBodies.test.ts`: each line has its body, no two share one with the weapon left out (33%, `tests/spriteBodies.ts`), a third star
is drawn larger than its first, and every unit has the candle and shows its side's cloth. Plus the sprite, faction look and silhouette
tests.
