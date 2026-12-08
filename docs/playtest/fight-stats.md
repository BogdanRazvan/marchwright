# Testing area fight stats

Batches saved with the testing area's Save fight stats button (spec 0078), newest last. Raw data for
rebalancing: read it with the `sim`, `stars`, `comps` and `factions` tools, not instead of them.
Each entry lists both line-ups (cells are x,y; rows 0-3 enemy, 4-7 yours), the win rate and per unit
means over the batch.

## 2026-12-07 00:30 · you win 90% over 1000 fights

Seeds 2661731075 to 2661732074, mean fight 12.7s, balance 3e21df1f.
Predicted 50% (model guess). Predicted you win 50%, measured 90%. The model underrated your side. Underrated: Ballista ★ (2.4× its expected share), Fallen Knight ★ (1.9× its expected share). Overrated: Bone Archer ★ (0.6×).

- **Yours:** Reaver ★★ @3,4; Fallen Knight ★ @4,4; Rune Carver ★ @3,7; Catapult ★★ @4,7; Ballista ★ @2,7
- **Enemy:** Knight ★★ @4,3; Raider ★ @3,3; Ice Priest ★ @4,0; Bone Archer ★ @3,0; Priest ★★ @5,0

| Side | Unit | Dealt | Taken | Healed | Alive |
| --- | --- | ---: | ---: | ---: | ---: |
| P | Catapult ★★ | 3264 | 452 | 0 | 89% |
| P | Ballista ★ | 1536 | 310 | 0 | 86% |
| P | Reaver ★★ | 816 | 1390 | 0 | 6% |
| P | Rune Carver ★ | 627 | 638 | 0 | 65% |
| P | Fallen Knight ★ | 213 | 953 | 0 | 3% |
| E | Knight ★★ | 1083 | 2034 | 0 | 8% |
| E | Ice Priest ★ | 1058 | 1099 | 0 | 0% |
| E | Priest ★★ | 610 | 1453 | 658 | 1% |
| E | Raider ★ | 475 | 795 | 0 | 2% |
| E | Bone Archer ★ | 390 | 745 | 0 | 0% |

## 2026-12-07 01:07 · you win 60% over 200 fights

Seeds 2901322283 to 2901322482, mean fight 17.8s, balance 3e21df1f.
Predicted 54% (proven close earlier). Predicted you win 54%, measured 60%. Close enough.

- **Yours:** Shade ★ @3,4; Bone Priest ★ @3,7; Bone Bishop ★★ @4,7; Bone Archer ★ @2,7; Ballista ★ @5,7
- **Enemy:** Berserker ★★ @4,3; Reaver ★★ @3,3; Chūnin ★★ @5,3; Shambler ★ @2,3; Ballista ★ @4,0

| Side | Unit | Dealt | Taken | Healed | Alive |
| --- | --- | ---: | ---: | ---: | ---: |
| P | Ballista ★ | 2114 | 569 | 0 | 46% |
| P | Bone Bishop ★★ | 1403 | 2692 | 0 | 49% |
| P | Bone Archer ★ | 960 | 566 | 0 | 48% |
| P | Shade ★ | 498 | 717 | 0 | 0% |
| P | Bone Priest ★ | 329 | 1439 | 0 | 6% |
| E | Berserker ★★ | 2059 | 1111 | 0 | 31% |
| E | Reaver ★★ | 1869 | 1350 | 0 | 19% |
| E | Chūnin ★★ | 1046 | 1536 | 0 | 12% |
| E | Ballista ★ | 988 | 636 | 0 | 14% |
| E | Shambler ★ | 386 | 946 | 61 | 18% |
