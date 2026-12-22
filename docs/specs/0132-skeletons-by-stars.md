# 0132. Barrow skeletons grow with stars

**Date**: 2026-12-22
**Status**: Accepted (changes AC-3 and AC-4 of spec 0050)

## Problem

In tournaments of 9 unit teams of one star level (all 20 factions, same rarity mix, no items) the Barrow Host
won 92% at 1★, 74% at 2★ and 45% at 3★. Skeletons had the same stats whoever raised them, so they swamped a
1★ fight and faded in a 3★ one. With skeletons cut to nothing the faction won 14 to 18% at every star level.
`npm run power` had the nine 1★ units within 0.25 of their cost peers: the excess was in the trait.

## Decision

- **AC-1**: `rise.skeletonBonusPct` may differ by star. Unrest goes by the stars of the unit that died, a
  Bone Archer's mark by the archer's, a dug or robbed grave by the Gravedigger's.
- **AC-2**: the bonus is +10% / +75% / +250% health and attack damage at both tiers (was +60% at 3+ and +100%
  at 7+, at every star).
- **AC-3**: at 7+ the first 2 fallen rise (was 3).
- **AC-4**: both tooltips show the three numbers from the data.

## Not chosen

- Scaling the skeletons themselves instead of the bonus: it put the Gravedigger and Bone Archer 0.36 and 0.52
  under their cost peers in mixed teams.
- Cutting the 1★ units' stats: they are at par with their peers.

## Known cost

`npm run factions` measures traits with 1★ units, and now reads both tiers as WEAK (numbers in
`docs/PLAN.md`). Holding its 7+ band (6 to 10% a slot) at 1★ is what made 1★ Barrow win over 90%.
