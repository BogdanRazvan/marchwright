# 0123. The Mirror Order, who send spells back

**Date**: 2026-12-14
**Status**: Accepted (the user asked for the Mirror Order from the 20-faction ideas page on 2026-12-14, design
option L, and the build ran unattended; every judgment call below is marked Assumed)

## Summary

A fourteenth faction: the Mirror Order, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary):
glass novices, shard throwers, lens grinders, silvered sisters, echoes and kaleidoscope children. Their
trait, Reflection, gives each member mirrors before the fight (3, then 4): each sends the next enemy skill
that would hurt the unit back at its caster instead, at 250% of its damage. At the top tier members also copy the last skill an enemy
cast and use it as their next cast. Blurb: "Whatever you cast at us, you cast at yourself."

## Context

The thirteen factions before it answer basic attacks (armor, dodge, the Templars' block) but nothing answers
enemy skills as such. The closest engine pieces are `reflectBlocked` (a blocked blow goes back) and the
per-unit `u.ability` the Moonbound's wolf swap uses (spec 0120).

## Requirements

**Acceptance criteria**:

- **AC-1**: The `mirror` trait applies at 3 to 4 members (tier 1) and 5 or more (tier 2), distinct unit
  ids, summons not counted.
- **AC-2**: With the trait, each member starts the fight with `mirror.charges` mirrors (3, then 4), shown
  as a `mirror` status with its count. A `mirror` effect adds more.
- **AC-3**: A mirror is spent by the first ability damage from an enemy: the hit lands as a blocked 0,
  `mirror.pct` % of its raw damage (250 at both tiers; 100 without the trait) goes back at the caster
  (`cause: 'reflect'`, never reflected again), and the owner
  hears `onReflect` with the caster as event source. Basic attacks, damage over time and items never spend
  one.
- **AC-4**: At tier 2 (`mirror.copy`), each living member copies the last ability an enemy cast; its next
  own (non-echo) cast is that ability, then it goes back to its own.
- **AC-5**: `mimic` (Echo line): for its duration the owner takes the target's attack damage, attack speed,
  armor and magic resist where they beat its own, and the view wears the target's sprite until it ends.
- **AC-6**: `onDamaged` honours `fromRanged` (Polished Plate answers only ranged basic attacks).
- **AC-7**: Each line's active and passive works in battle (`tests/mirrorOrder.test.ts`).
- **AC-8**: 18 sprites plus the glass shard, each with the faction's mirror-silver cloth (`FACTION_LOOKS`)
  and none of another faction's marks; no two read as the same figure.
- **AC-9**: Balance: trait tiers inside their bands, every unit within ±0.25 of its cost peers, every star
  step over the floor, no rarity breaks (`factions`, `power`, `stars`, `evolutions`, `sim`).

## The lines

| Line                                                  | Class, rarity                      | Active                                                                                                             | Passive                                                                                                  |
| ----------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Glass Novice → Mirror Monk → Speculum                 | vanguard, common, melee            | Silver Ward: 1 mirror on himself and allies within 1/1/2, a 15/20/25% health shield for 4s                         | Polished Plate: a ranged basic attack on him sends 40/55/70% of it back                                  |
| Shard Thrower → Glass Archer → Prism Archer           | marksman, common, ranged           | Shatter: 180/200/240% on the target, 70/80/100% to each enemy next to it                                           | Splinters: each hit also strikes one enemy next to the target for 30/40/55%                              |
| Lens Grinder → Lantern Lens → Sun Lens                | marksman, rare, ranged             | Focus Beam: 150/165/190% magic on the target and 2/3/4 cells behind it; +10/12/15% attack damage per beam, up to 5 | Burning Glass: every 3rd hit burns                                                                       |
| Silvered Sister → Mirror Saint → Looking-Glass Abbess | mystic healer, rare, ranged        | Twin Light: heals the most hurt ally 200/220/260%, a random ally 100/120/150%; 3★ both get a mirror                | Silvering: every 2nd cast, the most hurt ally gets a mirror                                              |
| Echo → Doppel → Perfect Copy                          | blade, unique, melee               | Reflection: mimics the highest-star enemy for 4/5/6s, then strikes 150/170/200%                                    | Mirror Step: when one of his mirrors sends a skill back, he leaps to the caster and strikes 120/150/190% |
| Kaleidoscope Child → Kaleidoscope → The Shattered One | mystic summoner, legendary, ranged | Kaleidoscope: 2/2/3 glass shards, up to 3/4/5; with the cap reached each shard gets a mirror                       | Prism Heart: 1/2/2 shards at the start; each shard that breaks gives him a mirror                        |

Summon: `glass_shard` (420 health, range 2); Brittle: on breaking, 150% magic to the enemies next to it.

## Assumed (to ratify)

- **Assumed**: tiers at 3 and 5 ("at least"), the faction-builder's preferred two-step shape, instead of the
  ideas page's 2/4.
- **Assumed**: "reflected" means the caster takes the raw damage back, multiplied (its own resists apply),
  and the member takes nothing; heals and buffs from enemies are never reflected. The page's "the first
  spell" (one mirror) measured 0.9% / 1.6% a slot, far under the 3-5.5% band: mirror skills only pay against
  casters. Three and four mirrors at 250% land 3.3% / 3.3%.
- **Assumed**: the top tier copies only abilities cast by enemies, once each, and the copy replaces the
  member's next own cast (echoes keep the own skill).
- **Assumed**: "becomes a copy of the strongest enemy" is the highest-star enemy, by stats lifted to its
  values where higher plus its look, for a few seconds; not its skill (the top trait tier already copies
  skills).
- **Assumed**: Lens Grinder's "growing beam" is a stacking attack damage buff per beam, capped at 5.
- **Assumed**: the sprite kits differ from the 3D props where the faction and figure tests needed it (the
  Shard Thrower casts from the hand, the Lens Grinder carries a spear and a pack, the Doppel a great axe,
  Echo and Perfect Copy greatswords); the Mirror Order shares no other faction's mark.

## Engine additions

`TraitThreshold.mirror` (`charges`, `pct`, `copy`), effects `mirror` and `mimic`, trigger `onReflect`, `fromRanged`
on `onDamaged`; `Battle.armMirrors`, `addMirrors`, `noteCast`, `mimic`, and the mirror check in `damage()`.
`cast()` uses a held copy once. The view swaps the sprite on `mimic` (`setSprite`, `ownSprite`).

## Follow-up

- The bot's whole-run win rate fell from 19.2% to 14.2% with the faction in (acts 2 and 3 harder). If
  playtests agree, lower `mirror.pct` for enemy teams or the act 2-3 enemy share of Mirror units.

- A glint on the mirror status and a visible bounce back on a reflected skill would read better than the
  status ring alone.
- Library: show the mirror count and the copied skill on the unit card during a fight.
