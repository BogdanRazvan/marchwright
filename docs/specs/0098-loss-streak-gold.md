# 0098. Loss streak gold

**Date**: 2026-12-08
**Status**: Accepted

## Summary

A loss paid `lossGold` (2) and a win 6 or more, so a player who was behind fell further behind. You picked
loss streak gold, flat at +1: a second loss in a row pays 1 more, and so does every loss after it. Not +2
from the third, which you judged too much.

## Requirements

- **AC-1**: A loss on the march's own fights (battle, elite and boss nodes, no place context) pays
  `economy.recruit.lossStreakGold` (1) on top of `lossGold` when the fight before it on the march was also
  lost. The first loss pays plain `lossGold`.
- **AC-2**: A win on those fights clears the streak. Place fights (encounters, duels, prisoners, sieges,
  minigames, muster) neither count toward the streak nor clear it.
- **AC-3**: The pay is part of `BattleReward.gold`, and `BattleReward.lossStreak` holds it so the UI can say
  why: a toast "Loss streak: +1 gold" when the battle closes.
- **AC-4**: `sim` is run before and after and logged in `docs/PLAN.md`.

## Decision

`RunState.lossStreak?: number` (absent means none) counts the losses in a row, updated in `finishBattle`.
It is optional, so old saves load without a version bump. `battleReward` reads it before the fight is
settled, so a value of 1 or more means this loss is at least the second in a row.
