# 0117. The Orc Warbands, a faction that feeds on every death

**Date**: 2026-12-13
**Status**: Accepted

## Summary

A tenth faction: the Orc Warbands, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary) of brutes, riders, throwers and shamans. Their trait is
Bloodlust: every death on the field, friend or foe, gives every orc a rage stack (more attack damage and
attack speed). They start slow and finish savage. The trait works at 2 or more and again at 6 or more, a
wide gap no other faction uses.

## Context

See spec 0116 for the eight current trait shapes and bonuses. No trait grows during a fight from deaths on
both sides; the Barrow uses its own deaths (rising dead) and the Coven its casts.

The engine has `onAllyDeath` and `onEnemyDeath` triggers and buffs with `stacking: 'stack'`, but stacked
buffs have no cap. The Legion (spec 0116) comes in at the same time, so the act budgets get one retune for
both factions.

## Requirements

**User stories**:
- As a player, I want a faction that snowballs once blood is spilled, so that long, bloody fights feel
  different from burst fights.
- As a player, I want to see the rage build, so that I know when my orcs are at their peak.

**Acceptance criteria**:
- **AC-1**: The Orc trait applies at 2 to 5 distinct Orc unit ids (tier 1) and at 6 or more (tier 2);
  summons don't count.
- **AC-2**: While active, each real death on the field (either side, summons included; a death a revive
  undoes does not count) gives every living Orc unit on the team rage stacks: 1 at tier 1, 2 at
  tier 2. Each stack gives a set percent attack damage and attack speed; stacks cap (8 at tier 1, 12 at
  tier 2) and last the fight.
- **AC-3**: At tier 2, an orc at full stacks also has lifesteal.
- **AC-4**: An orc shows its stacks as a red mark count, and a unit reaching the cap flashes once.
- **AC-5**: The six lines below work as written in a battle, each star keeping its earlier twists
  (`tests/orcs.test.ts`).
- **AC-6**: Each unit has its own figure and sprite with the Orc mark and none of another faction's.
- **AC-7**: All six lines are in the run pool and evolve to 3 stars.
- **AC-8**: Both tiers inside their bands in `npm run factions` (at least, 3 to 5.5% per slot; the 6+ tier
  on the deep band, 6 to 10%). Judged once all six lines exist.
- **AC-9**: No Orc unit beyond ±0.25 of its cost peers, every star step over +100%, no rarity break, bot
  win rate 25 to 40% over both acts.
- **AC-10**: Every number in a tooltip comes from a `{...}` token.
- **AC-11**: The trait panel, recruit pips and library show tiers at 2 and 6.
- **AC-12**: Both sides can be Orc; each side's orcs count every death on the field.

## Options considered

### Option 1: A capped stacking buff, given by the trait's triggers

`maxStacks` on `BuffSpec`; the Orc tier carries `memberTriggers` on `onAllyDeath` and `onEnemyDeath` that add
the `bloodlust` buff, and a tier 2 trigger that grants lifesteal while at the cap.

**Pros**: reuses triggers and buffs; `maxStacks` is useful for any later stacking buff; the buff shows in
the inspector already.
**Cons**: the "at cap" lifesteal needs a small condition on a stat block.

### Option 2: A rage counter on the battle unit

**Pros**: one number, easy to draw.
**Cons**: duplicates what stacking buffs do; a second system for the inspector and tests.

## Decision

**Chosen option**: Option 1, a capped stacking buff from trait triggers.

**Implementation skills**: `faction-builder` · `character-builder`

## Rationale

The triggers already fire on every death, and a stacking buff already sums its stats. The only real gap is
the cap, which belongs on buffs in general. A separate counter (Option 2) would mean a second way for a unit
to carry fight-long stats.

## Feature design

| Thing | Where | Fields |
|---|---|---|
| Buff cap | `BuffSpec.maxStacks`, validated in `content.ts` | adding past the cap refreshes nothing and adds nothing |
| At-cap stats | `BuffSpec.atCap?: StatMods` | applied while the buff sits at `maxStacks` |
| Orc trait | `traits.ts`, id `orcs`, `kind: 'faction'` | tiers atLeast 2 and atLeast 6 |
| Rage buff | id `bloodlust` | per stack +4% attack damage, +4% attack speed; tier 2: 2 per death, cap 12, `atCap` lifesteal 15% |
| Render | `src/render3d`, ink patch | stack count mark; one flash on reaching the cap |
| Units | `src/content/characters/orcs/*.ts` × 18 | `faction: 'orcs'` |

**New pieces the roster needs**: `chargeThrough` (the Wolf Rider's charge); a `totem` object placed by a skill (deaths within its radius count
twice); `perBloodlustStack` as an amount source; `consumeStacks` (a skill spends rage stacks for effect).

**Key invariants**: a death fires once however many orcs see it; stacks never pass the cap, whatever
grants them; a death a revive undoes is not a death. Deterministic, ties by unit id.

### The roster (drafted, for your approval)

| Line (rarity, class) | 1★ | 2★ | 3★ |
|---|---|---|---|
| Grunt (common, vanguard) | **Cleaving Frenzy**: spins, hitting every enemy next to him, and heals for each hit. **Thick Skull**: below half health he gains 2 rage stacks once. | **Ravager**: spins twice. | **Bloodaxe**: a kill during the frenzy resets his mana to half. |
| Spear Chucker (common, marksman) | **Jagged Spear**: throws a spear that makes the target bleed. **Scent of Blood**: attacks faster against bleeding or hurt enemies. | **Skull Hurler**: the spear bounces to a second enemy. | **Bonebreaker**: a spear kill throws one more spear at once. |
| Blood Shaman (rare, mystic) | **Blood Totem**: plants a totem; deaths within 2 cells of it count twice for Bloodlust. **Dark Tithe**: gains mana whenever any unit dies. | **Skull Seer**: the totem heals orcs around it each second. | **Spirit Caller**: when the totem breaks, every orc gains 2 stacks. |
| Wolf Rider (rare, blade) | **Run Them Down**: charges in a straight line to the farthest enemy he can reach, hitting each enemy he passes. **Pack Hunt**: deals more to an enemy that already has an orc next to it. | **Pack Rider**: the enemies he passes bleed. | **Wolf Lord**: at the end of the charge the wolf howls and every orc gains a rage stack. |
| Pit Brute (unique, vanguard) | **Bellow**: taunts enemies within 2 cells for 2s and gains a shield for each one. **Blood Feast**: every death on the field heals him a share of his max health. | **Gorebelly**: Bellow also slows the taunted. | **Mountainhide**: while taunting he takes less damage per rage stack. |
| Chieftain (legendary, blade) | **Horde Charge**: leaps at the enemy with the most health; every orc gains move speed and its next attack knocks back. **Trophies**: each kill he makes gives every orc a rage stack past the cap (up to 3 more). | **Warlord**: the leap stuns its target 1s. | **Bloodking**: Horde Charge spends his rage stacks for damage per stack, then refills them. |

**Look**: green and grey-green skin, tusks, heavy jaws, mismatched iron plates, bone and tooth trophies,
crude cleavers and spears. Faction mark (`FACTION_LOOKS`): **tusks** on a built head plus a **trophy
skull** worn on the body. Skin tone is the new piece: the character engine's skin tone needs green
ramps (spec 0022). Growth across stars: more trophies, a horned helm at 3★, a war banner on the Chieftain.
Colour: blood red on moss green.

**Critical test scenarios**: 1 orc gives nothing, 2 to 5 tier 1, 6 tier 2 (AC-1); an ally death and an
enemy death each add stacks to every orc, a summon's death counts, the cap holds (AC-2); lifesteal only at
the cap at tier 2 (AC-3); the totem doubles nearby deaths only (AC-5); Trophies passes the cap by at most 3
(AC-5); both sides Orc (AC-12); every skill and twist (AC-5).

## Build plan

1. Core: `maxStacks` and `atCap` on buffs, with tests. **AC-2**, **AC-3**.
2. Content: the `orcs` trait (2+, 6+), the `bloodlust` buff, colour, emblem, `FACTION_HUE`, `FACTION_LOOKS`,
   green skin ramps, tusk mapping. **AC-1**, **AC-10**.
3. UI: trait panel, pips and library for 2 and 6. **AC-11**.
4. Slice one: the Grunt line, playable in a run. **AC-5** to **AC-7**.
5. Render: stack marks and cap flash. **AC-4**.
6. Spear Chucker, Wolf Rider (a `chargeThrough` effect: move in a line, hitting each enemy passed) and Pit Brute lines. **AC-5** to **AC-7**.
7. The totem object, then the Blood Shaman line. **AC-5** to **AC-7**.
8. `perBloodlustStack`, `consumeStacks`, then the Chieftain line. **AC-5** to **AC-7**.
9. Balance together with spec 0116 (one act budget retune). **AC-8**, **AC-9**.
10. `npm run check` green. **AC-10**, **AC-11**.

## Consequences

**Positive**: a faction that rewards long fights and punishes trading; summon-heavy enemies (the Barrow,
the Coven's cat, the Dwarves' turrets) feed it; `maxStacks` is reusable.

**Negative / tradeoffs**: a slow start loses to burst teams; a faction that gains from its own deaths can
snowball, so the cap matters; a tenth faction thins the shop further.

**Neutral**: traits count distinct ids, so a 1★ and a 2★ of one line count as two orcs.

## Follow-up

- [ ] Approve or change the roster table before slice one.
- [ ] Your call: six lines, 2 common, 2 rare, 1 unique, 1 legendary (the Wolf Rider line added as the second rare; the Grunt moved to vanguard so the classes stay mixed).
- [ ] Assumed: tiers at 2+ and 6+; only orcs gain stacks (the rest of the team gets nothing).
- [ ] Assumed: summon deaths count; a death a revive undoes does not (review 2026-12-13: firing death triggers on a revive would change other factions' passives, so the spec follows the engine).
- [ ] Assumed: faction id `orcs`, display name "Orc Warbands", colour blood red on moss green.
- [ ] Assumed: unit stats and skill numbers come from cost peers at build time.
- [ ] Assumed (balance): each stack is 10% attack damage and 6% attack speed (8% before the review cap fix); tier 1 adds 2 stacks a death
  up to 10, tier 2 adds 2 up to 12 with 15% lifesteal at the cap. The first draft (4%/4%, 1 stack up to 8)
  measured 0.6% a slot; now 3.3% (tier 1) and 4.6% (tier 2), both inside 3 to 5.5%.
- [ ] Assumed (build): `BuffSpec.stacks` adds several copies at once; `atCap` stats sit on a hidden
  `bloodlust_full` status pushed with the last stack.
- [ ] Assumed (build): Trophies gives every orc a stack but does not pass the cap; Horde Charge targets the
  enemy with the most stars, not the most health; the Bloodking's twist pushes enemies next to where he
  lands instead of spending his rage.
- [ ] Assumed (build): the Wolf Rider's charge hits every enemy on the line through his target, then leaps
  beside the farthest enemy (no new `chargeThrough` effect); the Wolf Lord's howl gives every orc a stack.
- [ ] Assumed (build): the totem is a summoned unit (`blood_totem`, `skull_totem`); a death within 2 cells of
  it gives every orc one more stack. The Grunt line is a vanguard; the Bloodaxe's twist is mana on a kill.
- [ ] Assumed (art): the wolf riders ride a wolf drawn from the horse's poses (`src/art/sprites/kit/wolf.ts`);
  they carry a cleaver, since a hand axe is the Northmen's mark.
- [ ] Build: rage marks are the `stacks` count on each `bloodlust` status event, drawn as a red ring sized from the team's cap (`cap` on the event); reaching the cap flashes once (`bloodlust_full` event).
- [x] Done: a battle test that the totem adds a stack only for deaths within 2 cells.
- [ ] Assumed (review 2026-12-13): the cap and the lifesteal at the cap come from the orc's own team tier,
  so rage a unit grants (Thick Skull, the howl, Trophies) obeys the same cap and still brings lifesteal.
- [ ] Assumed (review 2026-12-13): Pack Hunt and Skirmisher count only allies that can attack, so a totem
  or a standard beside the target does not engage it.
