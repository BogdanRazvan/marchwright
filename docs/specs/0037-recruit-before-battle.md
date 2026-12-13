# 0037. Recruit before the battle, with gold

**Date**: 2026-12-01
**Status**: Accepted (built 2026-12-01)

## Summary

You now buy units before each battle, in the prepare screen, while you can see the enemy you are about to
fight. Units cost gold (their cost: 1 to 4), not recruit points, and you can lock the row to keep the same
offers for the next battle. After a fight there is no reward screen: the battle screen shows the gold and
any item you won for a few seconds, then you are back on the map.

## Context

Until now a reward screen after each battle offered units for recruit points that existed for that round
only (spec 0032 and earlier). You asked to move unit buying before battles, to buy with coins, to lock a
row for the next fight, and to see the gains right on the battle screen.

## Requirements

- **AC-1**: Entering any battle node (normal, elite, boss) rolls a recruit row of `recruit.offerSize` (5)
  one star units, shown in the prepare screen next to the board with the enemy lineup visible. Buying one
  costs its `cost` in gold and puts it on the bench (or on the spot it is dragged to).
- **AC-2**: Reroll costs `recruit.rerollCost` (1) gold and gives a fresh row.
- **AC-3**: Lock: a toggle on the row. A locked row comes back unchanged (sold slots stay empty) at the
  next battle node, then unlocks itself (it locks for one battle only). A reroll clears the lock.
- **AC-4**: Battle gold: a win pays `battleGold` (4, elite `eliteGold` 8) plus `winGold` =
  min(3, 2 + floor((floor - 1) / 10)), plus `eliteBonus` (1) on elites; a boss win pays `bossGold`. A loss
  pays `lossGold` (2). An elite win also gives one random component (no choice). (The old recruit points,
  3 to 6, paid one to one as gold made the run far too easy once gold also buys board slots: 71.6% at 500
  runs. Tuned down to hold the win rate, see `docs/PLAN.md`.)
- **AC-5**: No reward screen. When the battle ends, the battle screen shows the gold and item gained for
  about 4 seconds and then continues to the map on its own; Continue (or Enter) goes at once.
- **AC-6**: Shop nodes price units the same way: `goldPerCost` 3 → 1. Selling refunds
  `max(1, round(value * goldPerCost * sellRefund))`.
- **AC-7**: Old saves load: a save on the reward screen goes to the map (an unpicked elite component is
  given), the run gets an empty row, and a battle already fought gets a zero reward. Save version 4 → 5.
- **AC-8**: The bot recruits in prepare with gold. `sim` is run before and after and logged in
  `docs/PLAN.md`; `npm run check` passes.

## Decision

The row lives on the run (`RunState.recruitRow: { offers, locked } | null`); offers are
`{ id, cost, sold }` priced in gold. `enterNode` for any battle node keeps a locked row (and unlocks it) or
rolls a new one from the `rewards` stream. `startBattle` already knows the outcome, so it works out the
reward then (`battle.reward: { gold, item }`, the item rolled from the `rewards` stream) and
`finishBattle` credits it and goes to the map, the boss retry, the act cleared screen or the end.
Actions `recruitBuy`, `recruitReroll` and the new `recruitLock` work in the prepare phase. The `reward`
phase, `Recruit` and `pickItem` on rewards go away. Config: `economy.recruit` becomes
`{ offerSize, rerollCost, winGold: { base, everyFloors, max }, eliteBonus, lossGold }`;
`run.loss.recruitOnLoss` goes.

## Build plan

1. [x] Config and types, the row on the run, the reward on the battle phase, save migration 4 → 5. AC-6, AC-7.
2. [x] Run flow: row per battle node, lock, buy and reroll with gold, rewards at startBattle, finishBattle
   straight on. AC-1 to AC-4.
3. [x] UI: the recruit dialog in the prepare screen with lock and reroll; the reward screen removed; the
   battle end shows the gains and moves on. AC-1, AC-3, AC-5.
4. [x] Bot and tests; `sim` before and after. AC-8.

## Consequences

- Units are cheaper in gold everywhere; items (5) and board slots now compete with units for the same gold.
- One less screen per battle.
