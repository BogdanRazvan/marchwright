# 0054. Attack damage types: magic Mystics, pure damage for a few

**Date**: 2026-12-03
**Status**: Accepted

## Summary

Basic attacks were always physical. You asked (2026-12-03) for mages to attack with magic, and a few
niche units with pure damage that neither armor nor magic resist reduces. You picked: every Mystic
attacks with magic, and pure damage for the Shade line (Shade, Banshee, Keening Queen) and the Dao
Master.

## Requirements

- **AC-1.** `UnitDef.attackDamageType` (`physical`, `magic` or `true`) sets what a unit's basic attacks
  deal, including shaped attacks. Absent means physical.
- **AC-2.** The content sets it from the class: a Mystic attacks with magic, everyone else
  physically. A character file sets `attackDamageType` only to break that rule. Today that is `true`
  on the Shade line and the Dao Master.
- **AC-3.** Magic attacks are reduced by magic resist, and pure attacks by nothing. Armor
  penetration still applies only to physical damage.
- **AC-4.** The unit card says so under the stats: "Attacks deal magic damage…" or "Attacks deal pure
  damage…". The text is built from the data.
- **AC-5.** `stars`, `factions`, `comps` and `sim` are run before and after, and units pushed out
  of band are retuned. The results are recorded in `docs/PLAN.md`.

## Decision

These are your picks from 2026-12-03: all 24 Mystics rather than damage casters only or a hand pick,
and pure damage for both the Shade line and the Dao Master.

## Consequences

- Magic resist matters against Mystic teams, and armor stacking no longer answers them.
- A Mystic's on-hit effects (the Ofuda talisman, and so on) are unchanged. Only the basic hit's type
  changes.
