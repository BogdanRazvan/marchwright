# 0053. The Ashigaru line fights with the spear

**Date**: 2026-12-03
**Status**: Accepted

## Summary

You asked (2026-12-03) for the Ashigaru's upgrades to fight like him: a yari, striking from 2 cells
away, with stronger abilities of their own. The Gokenin and the Daimyo drop the swords and the
longbow.

| Unit | Range | Passive | Active |
|---|---|---|---|
| Ashigaru (1★) | 2 | Yari Reach (+60% at 2 cells) | Shove |
| Gokenin (2★) | 2 | Spear Wall (+70% at 2 cells) | Yari Drive |
| Daimyo (3★) | 2 | Piercing Yari (+80% at 2 cells) | Sweeping Yari |

## Requirements

- **AC-1 Spear Wall.** An enemy that walks into a cell beside the Gokenin is knocked back 1 cell and
  rooted for 1s, at most once every 4s. This is a new trigger `onEnemyAdjacent`, fired when a walking
  step ends beside an enemy that it wasn't beside before.
- **AC-2 Yari Drive.** Physical damage (260, scales with ability power), bleed 45 per cell moved for
  4s, then he steps back to 2 cells and the target lets go of the ally it fought.
- **AC-3 Piercing Yari.** Each basic attack bleeds (40 per cell, 4s) and runs through to the first
  enemy just behind the target on the line from him: 80% of his attack damage and the same bleed.
  The `line` selector gets `beyond: n`, which keeps only enemies at most n cells past the target.
- **AC-4 Sweeping Yari.** Every enemy within 2 cells: physical damage (420, scales with ability
  power), bleed 70 per cell for 5s, knocked back 1 cell. The knockback makes the bleed bite.
- **AC-5 Looks.** Both use the KayKit Spear and the 2H stab, slice and chop clips, with no
  projectile. The Gokenin wears red lacquer and the Daimyo black; both keep the cape that rare
  upgrades need.
- **AC-6 Balance.** Each step is at least +100% and sits within the rare peers' spread
  (`npm run stars`).

## Decision

These are your picks from 2026-12-03: Spear Wall for the Gokenin (over Piercing Thrust and a reach
version of Retainer's Duty), and Sweeping Yari with piercing attacks and bleed for the Daimyo (over
Impale and Hold the Line).
