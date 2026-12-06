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
