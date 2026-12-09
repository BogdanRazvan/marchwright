# Step 6: panel minigames

> Superseded in part by spec 0110 (2026-12-09): the place keeps only archery, bones, memory and the
> catapult, with new rules; the puzzle board, gauntlet, brawl, shell game, arrow storm and rope bridge are gone.

## Summary

Seven quick games of skill or luck drawn as 2D parchment panels in the game's style: archery
range, bones, memory of the fallen, shell game, arrow storm, catapult and rope bridge. Each takes
under a minute and can be lost, and none costs health or a unit. With step 5, that makes 11.

## How they stay deterministic

Every random part (target paths, wind, dice, card layouts, cup moves, arrow patterns) is rolled
from the `minigames` stream on arrival and stored in the `minigame` phase. Skill games report a
result from the UI with `{ type: 'minigameFinish', score }`; the core clamps it to the game's
range and maps it to a reward. Luck and choice games send each choice as
`{ type: 'minigameStep', choice }` and the core resolves it. Animation may use frame time;
outcomes never do.

## The seven games

| Game                 | Play                                                                                                 | Score range    | Reward (tunable, cap 18 gold)                         |
| -------------------- | ---------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------- |
| Archery range        | 3 shots; click as the moving target crosses the line (±6% of the lane counts)                        | hits 0 to 3    | 0, 4, 9, 15 gold                                      |
| Bones                | roll one die (1 to 5, or a skull); each number adds to the pot; stop any time; a skull loses the pot | step by step   | the pot, at most 18                                   |
| Memory of the fallen | 12 cards (6 unit pairs), 10 tries of 2 flips                                                         | pairs 0 to 6   | 2 gold per pair; all 6: a 1★ copy of one of the units |
| Shell game           | watch the coin under 3 cups (moves seeded, faster each round), pick a cup; cash out between rounds   | step by step   | 4, 9, 16 gold after rounds 1, 2, 3                    |
| Arrow storm          | move a shield for 15 s against 20 arrows                                                             | misses 0 to 20 | `max(0, 15 − misses)` gold                            |
| Catapult             | 3 shots, set angle and power; wind −3 to +3 per shot (seeded)                                        | hits 0 to 3    | 0, 5, 11, 18 gold; 3 hits also a component            |
| Rope bridge          | hold and release to keep the sway marker in the centre band for 12 s                                 | crossed 0 or 1 | crossed: a combined item                              |

Every game has **Leave** before it starts. Keyboard play exists for each (Space or arrows). With
reduced motion, timed games run their motion at 0.7× speed over the same duration and rules.

## Bot

Skill games use a modelled score at the 70th percentile of the range plus a seeded spread, so sim
leans toward good play and the reward cap bites. Bones: stops at a pot of 10. Shell game: cashes
out after round 2 (picks the right cup with a modelled 80% chance per round).

## Value sourcing

| Action       | Value                 | Source                                                           |
| ------------ | --------------------- | ---------------------------------------------------------------- |
| each game    | layout, motion, rolls | `minigames` stream at arrival, stored in the `minigame` phase    |
| skill games  | score                 | the UI's `minigameFinish`, clamped by the core                   |
| choice games | each roll or reveal   | the core, per `minigameStep`                                     |
| rewards      | gold, items, units    | `src/content/minigames.ts`, cap `config.places.minigame.maxGold` |

## Requirements

- **AC-5.1**: All 7 games play to the end in their panel by mouse and by keyboard, and pay by
  their table within the cap.
- **AC-5.2**: The same seed and the same inputs give the same layout, rolls and reward.
- **AC-5.3**: Over many visits in one run (a test drives 11), no game repeats before all 11 have
  been played.
- **AC-5.4**: The bot plays all seven; sim before and after go in `docs/PLAN.md`; minigames make
  about 3 to 4 visits per run over 500 runs.

## Build plan

1. [x] Panel shell (parchment frame, title, rules line, play area, result and reward),
       `minigameFinish` and `minigameStep`, satisfies **AC-5.2**
2. [x] Archery range and arrow storm, satisfies **AC-5.1**
3. [x] Catapult and rope bridge, satisfies **AC-5.1**
4. [x] Bones, shell game and memory of the fallen, satisfies **AC-5.1**
5. [x] Seeded replay tests per game, satisfies **AC-5.2**
6. [x] All 11 in the roll, bot models, sim, `npm run check`, commit, satisfies **AC-5.3**, **AC-5.4**
