# 0137. Soul Chains (Necromancer, Lich, Archlich)

**Date**: 2026-12-23
**Status**: Accepted (replaces Raise Champion, specs 0052 AC-13 and 0133 AC-2 to AC-4)

## Problem

Raise Champion needs a body. In 46% of normal run fights the 2★ Lich's first cast raised nobody, and in 14% he never
had a champion. He was strong in even battles and about 2 points weaker than the other legendaries in run fights.

## Decision

- **AC-1 Soul Chains.** He deals magic damage to the 3 nearest enemies and chains them for 5s. When a chained enemy loses
  health or shield, each of the others takes a share of that loss.
- **AC-2** The share is pure damage (armor already counted once), counts as his damage, and is never passed on again.
  Overtime damage is not shared. The cast's own hits don't run along the chain they start, but do along one already there.

- **AC-3** A new cast lets his old chain go. An enemy is on one chain at a time: the latest.
- **AC-4** Numbers, 1★ / 2★ / 3★: damage 80 / 180 / 420, share 35 / 45 / 50%, 75 mana (was 90). Phylactery is unchanged.
- **AC-5** Chain links are drawn between the chained units while it lasts; the unit inspector says "Chained".
- **AC-6** Raise Champion is gone from the engine. Offering's text says "no dragon" where it said "no champion".

Against a single enemy only the hit is left: that is his weakness.

## Not chosen

- "The next to die rises" when there is no body: tried, +0.7 ± 0.4 points in run fights.
- Steal Soul (another summon) and Death Sentence (wasted when nobody attacks the target).
