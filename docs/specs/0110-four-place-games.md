# 0110. Four place games

**Date**: 2026-12-09
**Status**: Done

## Summary

The Game place ("A game of skill or nerve. It costs no blood.") rolled ten games. Six are cut: the
puzzle board, the gauntlet, the tavern brawl, the shell game, the arrow storm and the rope bridge. The
four left get new rules: archery pays a gold a hit until five misses, bones has its own die and a bust,
memory of the fallen costs 2 gold to play and pays 1 a pair, and the catapult's first hit wins 5 gold.
The wager game stays at the Fighting Pit (spec 0105).

## Decisions (yours, 2026-12-09)

- "remove Game: Puzzle board, Gauntlet, tavern brawl … Remove shell game. remove arrow storm … remove
  rope bridge."
- Archery: "the reward for each successful shot is 1 gold (and have 5 lives instead of 3)".
- Bones: "max gold is 10, and the die sides are: one gold, two gold, two gold, one bone, one bone and
  three gold, 2 bones. You can stop at any time but getting 3 bones loses you all the money."
- Memory: "keep it as it is now, but you get 1 gold per pair and you pay two gold to enter."
- Catapult: "keep as it is but if you get a single shot in you win 5 gold and the game stops."
- Later (2026-12-09): "archery range to have only 3 lives instead of 5". `archery.lives` is 3.
- Assumed: archery's lives are misses. You shoot until the last miss; each target is a little faster
  than the last, and the place's cap (`maxGold`, 18) still bounds the pay.
- Assumed: the catapult keeps its 3 stones; three misses pay nothing, and the old component prize for 3
  hits is gone.
- Assumed: memory still gives a copy of a unit for all 6 pairs; with under 2 gold its Play card is barred.
- Assumed: stopping bones with an empty pot (only bones rolled) pays nothing and reads as lost.

## Rules (config: `minigameConfig` in `src/content/minigames.ts`)

- Archery `{ lives: 3, window, goldPerHit: 1 }`: `maxGold + lives` targets are rolled; the score is hits.
- Bones `{ faces, bust: 3, maxGold: 10 }`: each face adds its gold to the pot and its bones to the pile;
  3 bones lose the pot, a pot of 10 ends it and pays 10; stop pays the pot.
- Memory `{ pairs: 6, tries: 10, goldPerPair: 1, fee: 2 }`: the fee is taken when you sit down.
- Catapult `{ shots: 3, wind: 3, gold: 5 }`: the score is 1 on the first hit, which ends the game.

## Acceptance criteria

- AC-1: the place rolls only archery, bones, memory and catapult, each once before any repeats.
- AC-2: each rule above, tested in `tests/minigames.test.ts`.
- AC-3: saves are version 18; old saves holding a removed game are dropped.
- AC-4: the bot plays all four (memory when it has the fee); the testing area's game picker lists four.
