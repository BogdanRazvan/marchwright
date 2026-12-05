# Playtest battle reports

Numbers copied from the in-game Battle report (damage meter) as the user plays. Raw data for
later rebalancing; read alongside the `sim`, `stars` and `comps` tools, not instead of them.

Side: **P** = player (yellow dot), **E** = enemy (red dot). Star level and stage not shown in the
report; noted when the user gives them.

## 1 · 2026-11-29 · enemy: Eastern Empire

| Side | Unit | Attack | Ability | Taken | Healed |
| --- | --- | ---: | ---: | ---: | ---: |
| E | Chūnin | 2962 | 665 | 1974 | 0 |
| E | Samanera Monk | 735 | 0 | 684 | 0 |
| P | Priest | 507 | 138 | 336 | 826 |
| E | Ashigaru | 495 | 0 | 392 | 0 |
| P | Foot Archer | 411 | 54 | 0 | 0 |
| P | Marshal | 246 | 180 | 1473 | 0 |
| P | Scout | 204 | 121 | 690 | 0 |

Totals: P dealt 1861 (attack + ability), E dealt 4857. Result: not stated.
Notes: the Chūnin alone outdamaged the whole player team ~2x. Samanera Monk and Ashigaru show 0
ability damage.

## Run 591434971 · 2026-12-01 · defeat on floor 9 (exported run, `npm run history`)

Six fights, 3 won and 3 lost; the three losses took the three lives.

| # | Floor | Node | Result | You dealt | They dealt | Your board | Enemy |
| --- | --- | --- | --- | ---: | ---: | --- | --- |
| 1 | 1 | battle | won | 1565 | 859 | Dao Initiate, Genin, Foot Archer | Chūnin |
| 2 | 2 | battle | lost | 1598 | 2514 | Dao Initiate, Genin, Foot Archer | Gokenin, Foot Archer, Scout |
| 3 | 3 | battle | won | 2347 | 1289 | Dao Initiate, Chūnin, Longbowmen, Bearsark | Genin, Longbowmen, Ashigaru |
| 4 | 5 | elite | lost | 6638 | 5770 | Dao Initiate, Chūnin, Longbowmen, Berserker, Rikishi | Chūnin [Thorn Gauntlet], Gokenin, Knight, Priest |
| 5 | 7 | battle | won | 7297 | 3771 | + Ofuda Scribe, Bearsark | Longbowmen ×2, Marshal, Bhikkhu Monk, Genin |
| 6 | 9 | elite | lost | 5037 | 7490 | Dao Initiate, Chūnin, Longbowmen, Berserker ×2 (one with Iron Plate), Ofuda Scribe | Crossbowmen [Stormfeather], Chūnin, Knight, Marshal, Priest |

Notes: both elites lost (each a life), the second at 1 life. One item equipped all run, against item
carrying elites. Two copies of Berserker on the board count once for Northmen, so no Northmen bonus;
Rikishi ×2 and a Harpooner sat on the bench. Enemy's top dealer in the last loss: the 3★ Crossbowmen
with Stormfeather, 3165. Your Chūnin fell first in both elite losses.

## 2 · 2026-12-02 · enemy: Northmen

| Side | Unit | Attack | Ability | Taken | Healed | Crits |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| P | Crossbowmen | 6946 | 659 | 194 | 0 | 0 |
| E | Runemaster | 1389 | 1598 | 261 | 0 | 1 |
| E | Berserker | 1174 | 687 | 248 | 0 | 0 |
| E | Whaler | 827 | 885 | 1194 | 0 | 0 |
| P | Oathsworn | 545 | 769 | 1464 | 0 | 2 |
| P | Knight | 1064 | 214 | 602 | 0 | 1 |
| P | Priest | 461 | 397 | 1423 | 1041 | 0 |
| P | Marshal | 828 | 0 | 952 | 0 | 1 |
| P | Marshal | 418 | 0 | 297 | 0 | 0 |

Totals: P dealt 12101, E dealt 6560. Result: not stated (enemy dots are blue in this report).
Notes: Crossbowmen dealt 7605, 63% of the team's damage and 5x the next player unit, while taking
194. Its base DPS (340 x 0.85 = 289, plus 40% armor pen) is about 2x the other 3★ templars
(Knight Brother 160, Crusader 133, Cardinal 101); `npm run stars` puts it top of 3★ commons (+166%)
but inside the band, because its low health offsets the damage in the power number.
