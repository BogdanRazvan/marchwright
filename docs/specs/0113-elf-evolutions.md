# 0113: The Elf evolutions

The 2 and 3 star units of the six Elf lines. With them every line runs to 3 stars, so all six join runs.

Status: built 2026-12-11.

## The roster (approved by the user)

Each keeps its line's skill and passive and adds the one twist listed. A 3 star keeps its 2 star's twist.

| Line (rarity)        | 2 stars                                                                           | 3 stars                                                                                           |
| -------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Swiftbow (common)    | **Galebow**: volley arrows fly on and hit the enemy behind                        | **Stormbow**: at full rhythm, every third shot also hits two more enemies                         |
| Stalker (common)     | **Manhunter**: a kill fires a free shot at the next weakest                       | **Pale Hunter**: Mercy Shot kills outright under 15% health; a kill refills mana                  |
| Thornweaver (rare)   | **Briarmage**: an entangled enemy's roots and poison jump to another when it dies | **Thornking**: Strangleroot takes the target and everyone beside it                               |
| Bladedancer (rare)   | **Swordsinger**: a dodged shot earns a leap and a strike                          | **Moonblade**: Whirling Blades leaps on to three more enemies                                     |
| Boarcaller (unique)  | **Beastcaller**: the boars charge and their first hit stuns                       | **Lord of the Hunt**: two dire boars and a great stag; when one dies the others heal and speed up |
| Oakheart (legendary) | **Elder Oak**: drains the enemies it roots                                        | **World Tree**: dies into three saplings                                                          |

## Rules

- **R1 (execution)** `damage.executeBelowPct` turns a hit on an enemy under that share of health into one sure
  blow. Wards, catches and last stands still stop it. Bosses and statues are immune.
- **R2 (leaps)** `chainLeap` carries the unit to `count` more enemies, one every `everySec`, running `steps` at
  each. A leap does not cross a siege wall.
- **R3 (jumping roots)** `onEnemyDeath` fires on a living unit when an enemy dies; `passPile` hands the dead
  one's stacks on.
- **R4 (the pack)** An area may ask for `ownSummons`: only the units its owner called.
- **R5** Summons never keep a side in the fight alone (the existing rule), so a World Tree's saplings fight on
  only while another ally lives.

## Assumptions

- Assumed: the act 1 enemy budget is cut to pay for the six new lines. A pool of 40 lines instead of 34 makes
  merges rarer for the player; numbers in `docs/PLAN.md`.

## Acceptance criteria

- **AC1** Each twist above works in a battle (`tests/elves.test.ts`, "the 2 and 3 star elves").
- **AC2** Each unit has its own sprite and silhouette (`tests/sprites.test.ts`, `tests/factionLooks.test.ts`).
- **AC3** All six lines are in the run pool and evolve to 3 stars (`tests/content.test.ts`).
- **AC4** No elf beyond ±0.25 of its cost peers at 5 a side; no star link under the floor and no rarity break.
- **AC5** Bot win rate over act 1 between 25% and 40%.
