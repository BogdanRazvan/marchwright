# 0129. The Unlit, who strike from the dark

**Date**: 2026-12-17
**Status**: Accepted (the user picked The Unlit from the 10 wild proposals; every judgment call below is marked
Assumed)

## Summary

A faction with six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary). The Unlit make a pact of exactly
three: every 2.5s the lamps go out and every Unlit member slips into stealth for 2.5s. A basic attack made
from stealth deals 62% more damage. With a fourth Unlit on the board the pact breaks and the trait does
nothing. Blurb: "You cannot hit what the lamp never finds."

## Requirements

**Acceptance criteria**:

- **AC-1**: The `unlit` trait applies only at exactly 3 distinct Unlit unit ids (`match: 'exactly'`); 1, 2 or
  4+ members get no trait.
- **AC-2**: Every 2.5s (`onInterval`, `teamOnce`), every living Unlit member on the team gets stealth for 2.5s.
- **AC-3**: An Unlit member's basic attack made while it is stealthed deals `veil.strikePct`% more damage
  (62% in the tuned data, raised from 40% on 2026-12-22) and breaks its stealth, as stealth normally does.
- **AC-4**: The veil bonus applies only to Unlit members of the team with the trait active, not to allied
  non-Unlit units or enemies.
- **AC-5**: Each line's active and passive works in battle (`tests/unlit.test.ts`).
- **AC-6**: All six lines have 3D looks and kit sprites in the Unlit ramps; no two sprites read as the same
  figure; each shows an Unlit mark and no other faction's.
- **AC-7**: Balance: trait tier inside its band, every unit within ±0.25 of its cost peers, every star step
  over the floor, no rarity breaks (`factions`, `power`, `stars`).

## The lines

| Line | Class, rarity | Active | Passive |
| --- | --- | --- | --- |
| Sootling → Ashling → Ember Shade | blade, common, melee | Snuff: cuts the target, then slips into stealth | Smoke Step: dodges attacks; each dodge slips her into stealth |
| Candle Thief → Lamp Thief → Lanternbane | marksman, common, range 3 | Douse: magic damage and a silence | Brisk: a kill gives attack speed for 4s |
| Lantern Eater → Glare Eater → Umbral Warden | vanguard, rare, melee tank | Swallow Light: shields him and taunts enemies within 2 cells | Dim Shell: starts battle with a shield |
| Pale Cutthroat → Pale Stalker → Pallid Executioner | blade, rare, melee | Quiet Cut: strikes the weakest enemy, more against a wounded one | Throat Finder: crit chance |
| Vesper → Vespera → Mother of Embers | mystic, unique, range 3 | Blackout: magic and a silence to enemies within 1 cell of the target | Candle Snuffer: every third hit silences the target |
| Warden of Ashes → Ash Sovereign → The Long Dark | vanguard, legendary, melee support/tank | Last Light: shields allies within 2 cells, damages and silences enemies there | Ash and Embers: every third basic attack that hits him bursts nearby enemies |

Numbers are in the character files; `docs/PLAN.md` has the final tuned values.

## Assumed (to ratify)

- **Assumed**: "pact of exactly three" means only exactly 3 Unlit units activate the trait; 4+ turns it off.
  The trait affects Unlit members only (`appliesTo: 'members'`), not the whole board.
- **Assumed**: the pulse interval and stealth duration are both 2.5s, so the trait lands in its 4-7% per-slot
  budget band with a 40% strike bonus. An earlier 6s / 2.5s pulse measured only 1.6% a slot.
- **Assumed**: the strike bonus applies to basic attacks only (not abilities), is computed in the engine in both
  the shaped-shot and pending-hit paths, and stealth still breaks on the attack.
- **Assumed**: sprites use soot blue, pale candle gold, ash pale grey, dim ember, magenta and indigo ramps; no
  fur pelt, quiver or hand axe (other factions' marks).

## Engine additions

`TraitThreshold.veil` (`strikePct`) in `src/core/defs.ts`; on the battle in `src/core/battle/simulate.ts`:
`veil` (per team), `armVeil(team)` called beside `armChess`, `veilMult(u)`, and the hidden check in `landShot`
and `resolvePending` that multiplies the attack amount and ends stealth.

## Follow-up

- `veilMult` is basic-attack only; if an Unlit ability later needs to strike from stealth, extend that path too.
