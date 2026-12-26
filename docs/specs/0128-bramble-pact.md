# 0128. The Bramble Pact, who cut back

**Date**: 2026-12-17
**Status**: Accepted (the user picked The Bramble Pact from the 10 wild proposals; every judgment call below is
marked Assumed)

## Summary

A faction with six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary). The Bramble Pact fights with
thorns: an enemy whose basic attack hits a member is rooted and takes a bleed stack worth a share of that blow.
The trait has two `atLeast` tiers, at 2 and 6 members: 1.8s root and 15% of the blow a second at two, 1.9s root
and 20% a second at six (the bleed lasts 4s). Blurb: "Cut us and the cuts stay."

## Requirements

**Acceptance criteria**:

- **AC-1**: The `bramble` trait applies at 2 to 5 members (tier 1) and at 6 members (tier 2), distinct unit ids.
- **AC-2**: An enemy whose basic attack hits a member is rooted for the tier's `rootSec` and gets a bleed stack
  whose damage per second is `pct`% of the blow (`eventDamage`), for the bleed duration (4s).
- **AC-3**: A lone member never triggers the trait; the six-member root lasts longer than the two-member root.
- **AC-4**: Each line's active and passive works in battle (`tests/bramblePact.test.ts`).
- **AC-5**: All six lines have 3D looks and hand-made kit sprites in the Bramble ramps; no two sprites read as
  the same figure; each shows a Bramble mark and no other faction's.
- **AC-6**: Balance: trait tiers inside their bands, every unit within ±0.25 of its cost peers, every star step
  over the floor, no rarity breaks (`factions`, `power`, `stars`).

## The lines

| Line | Class, rarity | Active | Passive |
| --- | --- | --- | --- |
| Bramble Imp → Briar Imp → Thornwarden | vanguard, common, melee tank | Thorn Lash: physical blow to the target and a bleed worth a share of her attack | Thorned Hide: an enemy whose basic attack hits him takes damage back |
| Bramble Archer → Thornstalker → Thorn Marksman | marksman, common, range 3 | Barbed Shot: a barbed arrow and a bleed | Thorned Tips: her basic attacks leave a bleed |
| Briar Crone → Thorn Matriarch → Mother of Brambles | mystic, rare, support/disabler, range 3 | Briar Grasp: magic to every enemy within 1 cell of the target, and roots them | Briar Ward: each cast shields the most hurt ally |
| Bramble Stalker → Briar Stalker → Bramble Reaper | blade, rare, melee | Rending Cut: a deep cut that hurts more against a wounded target, and a bleed | Sap Drinker: heals from her lifesteal |
| Thorncaller → Briar Lord → The Briar Crown | mystic, unique, range 3 | Thorn Storm: magic and a bleed to enemies within 1 cell of the target | Briar Bloom: heals when an enemy falls within 2 cells |
| Bramble Heart → Briar Colossus → The Thicket That Walks | vanguard, legendary, melee tank | Crushing Vines: shields him, then damages and roots enemies within 1 cell | The Thicket: every interval, damages and bleeds enemies within 1 cell |

Numbers are in the character files; `docs/PLAN.md` has the final tuned values.

## Assumed (to ratify)

- **Assumed**: the trait triggers only on basic attacks (`damageFrom: 'attack'`), not on abilities.
- **Assumed**: the bleed is a single stack worth a percentage of the blow (`of: 'eventDamage'`), not a flat
  number, so it scales with the attacker's hit.
- **Assumed**: tiers at 2 and 6; six lines, as for the other faction sets.
- **Assumed**: the six lines use vanguard, marksman, mystic, blade and one more vanguard legendary, with the
  costs and rarities in the character files.
- **Assumed**: sprites use bright briar green, rose red, bellflower blue, blue-green, violet and ochre ramps;
  no fur pelt, quiver or hand axe (other factions' marks).

## Engine additions

None for the trait: it is data only (`brambleThorns` in `src/content/traits.ts`). `eventDamage` already existed
in the trigger context. Sprites use the existing kit and the new six Bramble ramps.

## Follow-up

- Watch the trait's tier 6 in `factions` after any future Bramble unit change; it sits near the top of its band.
