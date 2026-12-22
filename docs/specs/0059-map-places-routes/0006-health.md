# Step 1: health instead of lives

## Summary

The run gets 100 health instead of 3 lives. A lost fight costs a base for the floor plus 2 for
each star still standing on the enemy side, so a close loss costs little and a rout costs a lot.
Losing to the boss still ends the run. Rests heal, and everything that cost or gave a life now
costs or gives health. Built first, so the longer acts are tuned on the new rule.

## Rule

- `config.run.health: 100` replaces `config.run.lives`. Health never goes above 100.
- **Loss damage** = `floorBase[actFloor − 1] + perStar × survivingEnemyStars`, then × `eliteMult`
  for elites, rounded up. `survivingEnemyStars` = the sum of `UnitDef.stars` over enemy units with
  `survived: true` in `BattleResult.stats`. A simultaneous wipe counts every enemy as fallen
  (base only).
- Starting numbers (`config.run.loss`, tuned with sim): `floorBase` 2 rising to 8 over the 15
  floors of an act (act 2 adds 2 to each), `perStar: 2`, `eliteMult: 1.5`.
- **Boss**: a loss still ends the run (`loss.boss: 'endRun'` stays).
- **Chosen fights** (a fight a place offers as a choice; see the umbrella spec) can't take you
  below 1 health.
- Reaching 0 health ends the run, as 0 lives does today.

## What changes with it

| Today                                     | After                                                        |
| ----------------------------------------- | ------------------------------------------------------------ |
| rest: restore 1 life (`rest.lifeRestore`) | rest: heal 20 (`rest.heal`)                                  |
| event outcome `lives: −1` / `+1`          | `health: −15` / `+20` (each event's text and tokens updated) |
| "That would cost your last life"          | "That would cost the last of your health"                    |
| `stats.livesLostByFloor`                  | `stats.healthLostByFloor`                                    |
| top bar hearts                            | a health bar with the number (`TopBar.tsx`)                  |
| battle result: "−1 life"                  | "−N health", with the sum shown (base + stars)               |

Rest's "Full lives" check becomes "already at full health". Run history (`src/ui/history.ts`,
`src/tools/history.ts`) shows health lost.

## Value sourcing

| Action       | Value               | Source                                                     |
| ------------ | ------------------- | ---------------------------------------------------------- |
| finishBattle | health lost         | `config.run.loss` + `BattleResult.stats` + `UnitDef.stars` |
| rest         | health healed       | `config.rest.heal`                                         |
| events       | health cost or gain | the event's `health` outcome                               |
| top bar      | health, max         | `RunState.health`, `config.run.health`                     |

## Requirements

- **AC-6.1**: A new run starts at 100 health; a lost battle costs base + 2 per surviving enemy
  star (elites × 1.5, rounded up), and the result screen shows that sum.
- **AC-6.2**: A boss loss ends the run; 0 health ends the run.
- **AC-6.3**: Rests heal 20 up to 100; events cost or give health; no event choice can take the
  last health.
- **AC-6.4**: `RUN_STATE_VERSION` goes up and older saves are dropped with the notice (umbrella
  AC-8).
- **AC-6.5**: Sim before and after in `docs/PLAN.md`; the win rate stays within a few points of
  before (tune `floorBase` and `perStar`).

## Build plan

1. [x] `RunState.health`, the loss rule in `finishBattle`, `healthLostByFloor`, satisfies **AC-6.1**,
       **AC-6.2**
2. [x] Rest heal, event `health` outcomes and texts, requirement message, satisfies **AC-6.3**
3. [x] Version bump, drop old saves, title notice, satisfies **AC-6.4**
4. [x] Top bar health bar, battle result line, run history, satisfies **AC-6.1**
5. [x] Bot (rest picks heal under 60 health), sim tuning, `docs/PLAN.md`, `npm run check`, commit,
       satisfies **AC-6.5**

## Critical test scenarios

- A loss with 3 enemy units alive at 1★, 2★, 1★ on act floor 1 costs 2 + 2×4 = 10, verifies
  **AC-6.1**
- A loss on an elite rounds up after × 1.5, verifies **AC-6.1**
- An event choice costing 15 health with 15 left is refused, verifies **AC-6.3**
