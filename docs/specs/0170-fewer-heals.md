# 0170. Fewer heals

**Date**: 2026-12-27
**Status**: Built, asked for by the user ("game needs less heals not more", "then cut some heals next")

## Why

33 of the 123 unit lines healed in some way. (Spec 0169 first said 20: it missed heals that sit in skills.) Healing gave back
8.8% of all damage dealt, and most lines that healed allies did it on the side, next to their real skill.

## Decision

Healing allies is the main job of five lines: **Monk, Acolyte, Moon Priestess, Silvered Sister and Sun Priestess**. Six lines and three
planted totems and standards that healed on the side do something of their own instead. The Monk, by far the biggest healer, heals less.

| Line         | Healed                                     | Does now                                                                                                              |
| ------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| Reader       | every ally, each cast                      | The End hits harder and finishes enemies under 15 to 16% health, was 10 to 11%                                        |
| Bishop       | allies on the diagonals                    | those allies gain 20 to 35% attack damage for a few seconds; his shield stays                                         |
| Sand Novice  | the most hurt ally, every 5 s              | takes time from the enemy that hits hardest and lends it to your hardest hitter: one attacks slower, the other faster |
| Briar Crone  | allies who hit a rooted enemy              | Driven Thorns: that enemy takes extra magic damage instead                                                            |
| Thorncaller  | himself, when an enemy falls near him      | gains mana, so the next storm comes sooner                                                                            |
| Dream Knight | himself and allies near him                | a shield twice as big; Rouse still ends sleep, stuns and roots                                                        |
| Skull Totem  | allies near it (Skull Seer, Spirit Caller) | gives them a rage stack every 5 s                                                                                     |
| Standards    | allies near them (Aquilifer, Eagle Bearer) | armor and magic resist, and more attack speed than before                                                             |
| Monk         | 110, 99, 177% of a unit's health a fight   | 77, 64, 139%; more health, and a stronger blessing at 2 and 3 stars                                                   |

The Abbot of Hours (Sand Novice at 3 stars) still gives an ally back the health it had 2 seconds ago: that is his skill, not a side heal.

## Result

|                                   | Before | After  |
| --------------------------------- | ------ | ------ |
| Healing as a share of damage      | 8.8%   | 6.1%   |
| Average fight, 7 a side, no items | 23.8 s | 23.4 s |

- **Power kept**: random teams with each changed unit win within 3 points of before, except the Skull Seer (66 to 62%).
- **Difficulty kept**: see `docs/PLAN.md` for the gauntlet.
- `tests/fewerHeals.test.ts` fails if one of these lines or totems heals again.

## Not included

- Lines that heal only themselves (Farmhand, Alpha, Pit Brute, Lantern Eater, Hulking Brute, the Grunt) and those that repair what they
  summoned (Tinkerer, Djinn Binder). Farmhand is the biggest of them: 54, 54, 92% of its health a fight.
- Small heals for allies on lines with another job: Paladin, Ravager, Errata, the Lord of the Hunt, Bloodmoon Beast.
- The Orc and Moonbound bonuses, and the 12 items that heal.
