# 0165c. Achievements and friend status

## Summary

25 achievements, all worked out from the run before and after each action. The names are working titles for you to change. The ids are
permanent once Steam has them.

## Design

- `src/content/achievements.ts`: id, name, description, and a condition with its numbers. Numbers in descriptions come from tokens.
- `src/core/achievements.ts`: `earned(ctx, before, after, daily, fight)` gives the ids an action earned. `daily` is the daily scores and `fight` the finished battle's result. Pure, so tests cover it.
- `dispatch` in `src/ui/store.ts` calls it after the run history and daily scores are updated, so practice runs are left out.
- `unlock` adds the id to `achievements.json` first, then tells Steam. Each start with Steam sends the whole list again; Steam ignores repeats.
- Steam shows its own popup. The game shows a toast only when Steam isn't connected.

| Id                               | Working name               | Earned when                                                                         |
| -------------------------------- | -------------------------- | ----------------------------------------------------------------------------------- |
| `ACT_1`, `ACT_2`                 | First March, Deeper In     | the boss of act 1, act 2 is beaten                                                  |
| `RUN_WON`                        | Warband Triumphant         | a run is won                                                                        |
| `WARLORD_<ID>` (8)               | the warlord's name         | a run is won with that warlord                                                      |
| `TRIAL_1`, `TRIAL_5`, `TRIAL_10` | Tested, Tempered, Unbroken | a run is won at that trial or higher                                                |
| `THREE_STARS`                    | Veteran                    | a unit reaches 3 stars                                                              |
| `FOUR_VETERANS`                  | Old Guard                  | four 3 star units stand on the board as a fight is won                              |
| `ITEM_BUILT`                     | Smith's Friend             | a tier 2 item is built                                                              |
| `RELIC`                          | Spoils of a King           | a relic joins the warband                                                           |
| `FULL_FACTION`                   | One Banner                 | a fight is won with a faction trait at its highest tier                             |
| `BOSS_NO_LOSS`                   | All Accounted For          | a boss is beaten and every unit you fielded is still standing (summons don't count) |
| `NO_DEFEAT`                      | Undefeated                 | a run is won without losing a battle                                                |
| `LAST_LEGS`                      | By a Thread                | a boss is beaten in a fight begun at 10 health or less                              |
| `HOARD`                          | Dragon's Share             | 100 gold is held at once                                                            |
| `DAILY`                          | Today's March              | a daily run is finished, won or lost                                                |
| `DAILY_WEEK`                     | A Week on the Road         | dailies are finished on 7 different days                                            |

That is 2 + 1 + 8 + 3 + 11 = 25.

**Value sourcing**:

| Value                                      | Source                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| Run won, act, health, gold, warlord, trial | `RunState`                                                                            |
| Boss beaten                                | the finished battle's place is a boss, and `phase.won`                                |
| Battles lost                               | `stats.battlesLost`                                                                   |
| Units standing                             | the battle replayed from its stored input with `simulate`, which always ends the same |
| Stars, tier, relic                         | the unit and item definitions in the content                                          |
| Faction tier                               | `teamTraits`, with the warlord's trait rule                                           |
| Days finished                              | days in `daily-scores.json` marked `finished`                                         |

**Decided here**:

- A daily counts for every achievement, because it is a real run. A daily given up from the menu doesn't count as finished, for `DAILY` or `DAILY_WEEK`.
- Before release, run `npm run sim` to see how often the bot meets `HOARD` and `LAST_LEGS`. Change the numbers if one is nearly automatic or never happens.
- `DAILY_WEEK` reads the last 30 days, which is what the scores keep.

**Friend status**, set when the phase, act or warlord changes: "In the menu", "Act 2, led by The Widow", "Playing the daily run". Steam needs these texts uploaded as
a list, kept in `steam/presence.vdf`.

A script, `npm run steam:achievements`, prints the list for the Steamworks form, and a test checks that ids are unique and never removed (`tests/fixtures/achievements.json`).

## Tests

- One test per condition, each with a near miss that must not unlock, verifies **AC-12**
- An achievement earned with Steam closed is sent on the next start, verifies **AC-3**
- A practice run that wins unlocks nothing, verifies **AC-12**
