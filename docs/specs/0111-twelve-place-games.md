# 0111. Twelve more place games

**Date**: 2026-12-09
**Status**: Done

## Summary

The Game place grows from four games (spec 0110) to sixteen. The twelve new ones were picked from the
minigame suggestions page (letters C, D, K, M, Q, S, U, V, W, Y, Z, AC), with the changes asked for below.
Each game lives in its own files: rules in `src/core/minigames/<id>.ts`, its panel in
`src/ui/minigames/<Id>.tsx`, its numbers in `minigameConfig.<id>`, its tests in
`tests/minigames-<id>.test.ts`. A registry (`src/core/minigames/placeGames.ts`,
`src/ui/minigames/registry.ts`) wires them into the place, saves, the bot and the screen.

## Decisions (yours, 2026-12-09)

- "Add C, D (but keeper wins ties), K, M (but add a timer to find the odd image, try 5 seconds, mark each
  soldier with a number and after time expires hide all soldiers and you have to click the correct number to
  win), Q (make the pigs move in real time and one you bet you can't really do anything), S (the coins are
  always in a range, you decide just so it's none repetitive), U (but show the card with the item or unit),
  V but you can also lose coins while playing and the treasure should give you 8 instead of 10, W but don't
  move the button further down because with every click I need to raise my mouse and it's annoying, I like Y
  but it's way too easy, can you make it harder?, I like Z but it's too easy, can you make it much harder?,
  AC"
- Assumed: Q's Cheer button is gone; once the bet is down the race runs by itself.
- Assumed: S's pile is rolled between 13 and 21 coins.
- Assumed: V's traps cost 1 or 2 gold each, never more than you carry.
- Assumed: Y gets a 6 by 6 grid, stone walls, more mirrors than it needs, and only as many turns as the
  shortest solution; Z gets 9 stars, more decoys, and the lines show for 2 seconds.
- Assumed while building: if the dragon takes the last coin you keep your take; an axe sticks
  instantly; the odd soldier holds the spear in the left hand; tower stones under 2% wide fall; a
  pig's win chance is 1 / its odds; an auction lot's value is a unit's cost, 5 for a component, 9 for a
  tier 2 item, and rivals bid 40 to 100% of it; a unit lot with a full warband can only be passed;
  the dig pays at most 13; mirrors give the shortest solution plus 1 turn, with 8 mirrors and 5 walls
  and 4 to 6 needed flips; the maze is 7 by 7, needs 3 to 7 tilts plus 2 spare, and running out of
  tilts keeps the coins but not the exit gold.

## The games

| Id | Name | Rules | Pays |
|---|---|---|---|
| chests | Six Chests | Open chests one at a time; one is a mimic that eats the pot. Stop any time. | 2 a chest, up to 10 |
| dice | Knucklebones Duel | 2 dice each against the innkeeper, 5 rounds; once a round reroll one die. The keeper wins ties. | 2 a round won |
| axes | Axe Throw | Throw axes into a spinning log without touching another axe. Each throw is faster. | 1 an axe, 10 for all 8 |
| soldiers | Spot the Odd Soldier | 12 numbered soldiers, one differs. After 5 seconds they hide; click the odd one's number. 3 rounds. | 3 a round |
| pigs | The Pig Race | Bet 2 to 6 gold on one of four pigs; the race runs in real time. | stake × odds, up to 18; a loss costs the stake |
| nim | The Dragon's Pile | Take 1 to 3 coins in turns with the dragon; taking the last coin doubles your take. | your take, up to 18 |
| auction | The Sealed Auction | Three lots shown as their item or unit cards; bid sealed against two rivals. | the lots you win; costs your bids |
| dig | The Treasure Dig | 6 digs on a 6 by 6 field; misses show the distance to the chest; coins pay, traps cost. | 1 a coin, 8 for the chest; traps cost 1 to 2 |
| tower | The Tower Stack | Drop sliding stones; the overhang is cut off. The Drop button stays put. | 1 a stone, up to 12 |
| mirrors | The Beacon Mirrors | Turn mirrors so the beam lights three towers, around stone walls, in few turns. | 3 a tower |
| stars | The Star Map | A 9 star sign shows for 2 seconds; redraw it in order among decoys. | 1 a line, 4 more for the whole sign |
| maze | The Tilt Maze | Tilt the maze left or right; the marble falls; reach the exit in few tilts. | 1 a coin, 5 at the exit |

## Acceptance criteria

- AC-1: the place rolls from 15 games (16 until the archery range was cut), each once before any repeats.
- AC-2: every game's rules and pay above, tested in its own test file; no visit pays more than `maxGold`.
- AC-3: saves are version 19; a save with a truncated setup of any game is dropped.
- AC-4: the bot plays every game and full runs still finish; the sim is recorded before and after.
- AC-5: each game opens from the testing area's game picker and plays in the browser.
