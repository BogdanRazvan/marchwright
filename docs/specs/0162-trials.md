# 0162. Trials

**Date**: 2026-12-25
**Status**: Built 2026-12-25; the choices marked _Assumed_ are open to change

## Summary

A reason to start the next run after a win. You asked for it "the same way Slay the Spire does", under the
name Trials: the first run is Trial 0, the normal game, and each win opens the next, which adds one twist on top of all the ones below it.

## Requirements

- **AC-1**: The normal game is unchanged, and is all there is until you win a run.
- **AC-2**: A win at your highest open trial opens the next one. A win below it opens nothing.
- **AC-3**: Trial n plays with the first n twists.
- **AC-4** (changed by the user on 2026-12-26): New run always shows a panel with a check box for every trial from 0 to the
  last, its twist in words; those not open yet are greyed out. Trials stack, so ticking one ticks those below it. It opens on
  the last one picked, or on the one a win just opened. The seed is in the same panel.
- **AC-5**: The trial shows in the run (its twists on hover), on the summary and in the run history. The summary
  says when a win opened the next.
- **AC-6**: Old saves load as normal runs. A win already in the run history opens Trial 1.
- **AC-7**: A fight replays the same from its input, whatever trial it was fought at.
- **AC-8**: Practice runs from the testing area open nothing.
- **AC-9**: For the bot, no trial reaches a higher average floor than the one before it, over 1000 runs.

## The ten

You chose the first two, less health and less gold. _Assumed_: how much less, the other eight, and ten rather than Slay the
Spire's twenty.

| Trial | Name           | Twist                                                         | Before             |
| ----- | -------------- | ------------------------------------------------------------- | ------------------ |
| 1     | Weary Start    | start with 90 of 100 health                                   | 100                |
| 2     | Light Purse    | start with 8 gold                                             | 10                 |
| 3     | Veteran Elites | elites have 10% more health and attack damage                 |                    |
| 4     | Short Rests    | resting heals 12                                              | 20                 |
| 5     | Costly Ranks   | extra board slots cost 7, then 11 gold                        | 6, 10              |
| 6     | Mighty Bosses  | act bosses and escorts have 10% more health and attack damage |                    |
| 7     | Thin Spoils    | elites show 2 items; an item every third battle won           | 3; every second    |
| 8     | Bitter Defeats | 4 health per enemy star standing, at most 32                  | 3, 25              |
| 9     | Hardened Foes  | every enemy has 5% more health and attack damage              |                    |
| 10    | Full Fury      | a fourth boss skill, joining at 75%, 50% and 25% health       | three, at 66%, 33% |

Dropped after you read the list (2026-12-25): overtime from 22 seconds, as it hurts both sides alike, and boss skills joining at 80%
and 50%, which cost the player only about 2 points of boss wins. A twist must only ever hurt the player.

## Decision

Each trial is a patch on the config (`src/content/trials.ts`). `atTrial(ctx, n)` (`src/core/trial.ts`) lays
the first n over it, and `newRun`, `applyAction`, `loadSave` and `simulate` use the result. The rules, the bot, the
screens and the twist's own text all read the same numbers, so they can't disagree.

Rejected: raising enemy stats only (every trial would play the same), and picking your own handicaps (too many
combinations to balance).

What is open is stored apart from the run, in the `trial` save slot (`src/ui/trialProgress.ts`).
