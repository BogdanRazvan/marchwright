# Step 5: warband minigames

> Superseded in part by spec 0110 (2026-12-09): the place keeps only archery, bones, memory and the
> catapult, with new rules; the puzzle board, gauntlet, brawl, shell game, arrow storm and rope bridge are gone.

## Summary

The minigame place gets its first four games, all using your warband, the real battle engine and
the 3D board: wager pit, puzzle board, gauntlet and tavern brawl. Each is quick and can be lost,
and none costs health. The map shows one minigame icon; which game it is shows on arrival.

## The minigame place

**Phase** `minigame: { node, game, setup, state }`, validated in `checkRun`. On arrival one game
is rolled (`minigames` stream) from the games built so far, never one already played this run
while unplayed ones remain (`RunState.seenMinigames`). An intro panel shows its name, one line of
rules, the stake and reward, **Play** and **Leave**.

**Rules home**: `src/core/minigames/<game>.ts` (pure, seeded): setup, how a result maps to a
reward. Numbers in `src/content/minigames.ts`. **Reward cap**: no single visit pays more than
`config.places.minigame.maxGold` (18) gold; a test checks every reward table against it. An item
counts separately (top results only).

## The four games

- **Wager pit** (superseded 2026-12-23: even bands, a win pays double, see `docs/PLAN.md`; `context: 'wager'`, no player units): two AI teams of the floor's budget
  (`enemies` stream). You see both lines and their team power, pick a side and a bet (5, 10 or
  15, at most your gold). Payout if your side wins: bet × `1 + other / picked` (team powers),
  clamped to 1.2 to 3, so backing the stronger side pays less. A simultaneous wipe refunds the bet.
- **Puzzle board** (`context: 'puzzle'`): a set enemy line from `src/content/minigames.ts`
  (scaled by floor) and the 3 strongest units on your board (by `teamPower`). Place them in the
  prepare screen, limited to those 3; no moving after Ready. Win: a combined item. Lose: nothing.
- **Gauntlet** (`context: 'gauntlet'`): pick one unit. It fights 3 waves of 1, 2 and 3 enemies
  (`enemies` stream, floor budget share), carrying its health (`hpPct`, from step 4). Each won wave
  banks 4, 6, then 8 gold (18 in all); after each: **go on** or **stop** with what's banked. If it
  falls, you keep what's banked and it is wounded.
- **Tavern brawl** (`context: 'brawl'`): your strongest unit (by `teamPower`) against the house
  champion (a unit from the act's elite pool, one star above the floor's evolved cap, floor
  scaled), 1 against 1. Win: 10 gold and +5% attack on that unit. Lose: it is wounded.

## Value sourcing

| Action   | Value                 | Source                                                           |
| -------- | --------------------- | ---------------------------------------------------------------- |
| arrival  | which game            | `minigames` stream − `seenMinigames`                             |
| wager    | the two teams, payout | `generateEnemies` twice; `teamPower`; `src/content/minigames.ts` |
| puzzle   | enemy line, your 3    | content puzzle lines scaled by floor; top 3 by `teamPower`       |
| gauntlet | waves, banked gold    | `enemies` stream; content table                                  |
| brawl    | champion              | act `elitePool` + `minigames` stream, floor scaling              |
| any      | reward cap            | `config.places.minigame.maxGold`                                 |

## Bot

Wager: bets 5 on the side with the higher team power. Puzzle: places like a normal fight.
Gauntlet: stops when its unit is under 50% health. Brawl: plays if its strongest unit outpowers
the champion, else leaves.

## Requirements

- **AC-4.1**: A minigame place rolls a game not yet played this run while unplayed ones remain.
- **AC-4.2**: Each of the four plays to the end on the 3D board, pays by its table within the cap,
  and never costs health.
- **AC-4.3**: The bot plays all four; sim before and after go in `docs/PLAN.md`.

## Build plan

1. [x] Minigame phase, intro panel, `seenMinigames`, reward cap test, icon (a die and a cup), dock
       text, satisfies **AC-4.1**
2. [x] Wager pit (`startPlaceBattle` with two AI sides; bet panel; refund on a wipe), satisfies
       **AC-4.2**
3. [x] Puzzle board (prepare limited to 3, placed once), satisfies **AC-4.2**
4. [x] Gauntlet (waves on `hpPct`, go on or stop panel), satisfies **AC-4.2**
5. [x] Tavern brawl, satisfies **AC-4.2**
6. [x] Weight on, bot, sim, `npm run check`, commit, satisfies **AC-4.3**
