# 0052. The Barrow Host: six more lines

**Date**: 2026-12-03
**Status**: Accepted

## Summary

The Barrow Host grows from 3 lines to 9, because its top tier needs 7 distinct units. You approved
each line in two rounds (2026-12-03). The rarity spread becomes 3 common, 3 rare, 2 unique and 1
legendary. Every line feeds on death or on summons.

| Line | Rarity, class | Passive | Active |
|---|---|---|---|
| Shambler → Ghoul → Ghast | common, Vanguard | Reassemble | Devour |
| Fallen Knight → Death Knight → Dread Knight | rare, Vanguard | Unholy Aura | Death Grip |
| Bone Priest → Bone Bishop → Charnel Pontiff | rare, Mystic | Offering | Bone Ward |
| Shade → Banshee → Keening Queen | unique, Blade | Ethereal and Wail | Soul Rend |
| Plague Bearer → Pestilent → Plague Lord | unique, Marksman | Corpse Burst | Plague Flask |
| Necromancer → Lich → Archlich | legendary, Mystic | Phylactery | Raise Champion |

## Requirements

- **AC-1 Reassemble (Ghoul).** The first time he would die each fight, he falls into a bone pile
  instead. The pile takes 3 / 4 / 5 hits to break (only basic attacks and ability hits count, each
  one hit). Nothing else hurts it, and it does nothing. If it isn't broken within 4s, he stands up at
  40% health. If it is broken, he dies for real (Unrest and the other death rules apply then). A pile
  keeps its team in the fight.
- **AC-2 Devour.** A physical bite (starting 120 / 240 / 450). He heals for 50% of the damage it
  dealt, or 150% if the bite killed.
- **AC-3 Unholy Aura (Death Knight).** Your summons (risen, minions, any summoned unit) within 2 cells
  of him get +20 / 30 / 45% attack speed and don't decay. It is refreshed every half second and ends
  0.6s after a summon leaves the aura.
- **AC-4 Death Grip.** He drags the enemy farthest from him toward himself, through free cells (the
  existing `pull`), deals physical damage (starting 60 / 120 / 220) and stuns it for 1s.
- **AC-5 Offering (Bone Priest).** Every 5s: if your team has a living summon, he consumes the one with
  the least health. Otherwise, if an ally (never himself, never a boss) is under 25% health, he
  consumes the one with the least health. If neither, nothing happens. The consumed unit dies (no
  killer). A non summon's death is a real death: it feeds Unrest and Grave Robber. The most hurt other
  ally (by health %, else he himself) then gets a shield of the consumed unit's max health × 30 / 40 /
  55% for 4s.
  *Changed 2026-12-28:* no shield; 30 / 35 / 55% of it is healed among the team, whoever misses the most health first.
- **AC-6 Bone Ward.** A shield (starting 150 / 300 / 550, scales with ability power) on him and every
  ally within 1 cell, for 4s.
- **AC-7 Ethereal (Banshee).** At battle start she leaps beside the enemy farthest from her and is
  untouchable for 3s (enemies can't damage, control or target her).
- **AC-8 Wail.** When an ally of hers dies (any ally, summons too), she stuns her current target for
  1 / 1.25 / 1.5s, at most once every 8s. This is a new trigger `onAllyDeath`.
- **AC-9 Soul Rend.** Magic damage (starting 160 / 320 / 600) to her target, doubled (+100%) on a
  target under half health. This adds a new `lowHpBonusPct` field on the damage effect.
- **AC-10 Corpse Burst (Plague).** His basic attacks poison (a `plague` poison over time, starting
  15 / 25 / 45 magic damage a second for 4s, with the poison slow). An enemy that dies carrying his
  `plague` bursts: every enemy of his within 1 cell of it gets the same `plague` at full length. A
  new dot field `burst: radius`.
- **AC-11 Plague Flask.** The existing `area` on the `densest` centre, radius 1: magic damage
  (starting 80 / 160 / 300) and `plague` for 5s.
- **AC-12 Phylactery (Lich).** The same mechanism as Reassemble, shown as a phylactery instead of a
  bone pile: 4 / 5 / 6 hits, 6s, back at 50% health.
- **AC-13 Raise Champion** (replaced by Soul Chains, spec 0137)**.** He raises the strongest dead unit (most stars, then highest cost, then
  first to die) on his side as a summon at 50 / 70 / 100% of its health and attack damage, at its own
  level. Either side's dead count. A boss, a statue, a summon, a risen unit or one he already raised
  never counts. Only one champion at a time: a living champion of his crumbles first. The cast also
  deals magic damage to his target (starting 100 / 200 / 380), so it is never empty.
- **AC-14 Costs.** Common 1 / 4 / 12, rare 2 / 6 / 16, unique 3 / 6 / 16, legendary 4 / 8 / 20. The
  3★ units have `lineEnds`. Every unit gets a headline and keyword text (spec 0051), with tokens for
  every number.
- **AC-15 Looks.** KayKit skeleton bodies, each with its own `looks.figure` (`head: 'own'`) and a
  unique build, garb and props. Capes from 2★, gilded at 3★. A pixel sprite per unit with the Barrow
  mark. A bone pile or phylactery while a unit is down, and a puff on a corpse burst.
- **AC-16 Pools and balance.** The run pool at the existing rarity odds. Commons and rares also go in
  the enemy pools of acts 1 and 2. `stars`, `factions`, `evolutions` and `sim` are run before and
  after, with the results recorded in `docs/PLAN.md`. Each step is at least +100%, and peers are
  within ±0.3. Barrow 7+ is measured now that 9 lines exist.

## Decision

These are your answers from 2026-12-03. Ghoul: Reassemble rather than Corpse Feast. Death Knight: an
aura that gives bonuses to summoned units. Bone Priest: summons first, then the weakest ally. Banshee:
the rare stun (8s cooldown) rather than a stun on every death. Plague and Lich: approved as offered.

## Feature design

- `PassiveDef.reassemble?: { hits: Scalar; sec: number; hpPct: number; look: 'pile' | 'phylactery' }`.
  Unit field `downUntil` and `downHits`. The new event is
  `collapsed { tick, uid, untilTick, hits, look }`. Standing up reuses `unitRevived`.
- The area selector gets `summonsOnly?: boolean`. The aura is an `onInterval` 0.5s trigger with a
  0.6s refresh buff (`unholy_aura`: attack speed %, `decayPct` −100%).
- Effect `offering: { belowPct; shieldShare: Scalar; durationSec }`. The trigger is `onInterval` 5s.
- Trigger `onAllyDeath`, fired for each living ally in `die()` after the death.
- Effect `untouchable: { durationSec }`.
- Damage effect `lowHpBonusPct?: Scalar`. Heal effect `killMult?: number` (the previous step killed).
- Dot `burst?: number` (radius). Event `plagueBurst { tick, uid }`.
- Effect `raiseChampion: { statPct: Scalar }`. Unit field `raisedBy` keeps each corpse to one raise.

**Key invariants**: `src/core` stays pure and deterministic. A unit is down at most once a fight. A
pile or phylactery is never a statue for the shatter or other rules. Summons never decide a fight.

## Build plan

1. Engine: down state, aura filter, offering, `onAllyDeath`, untouchable, low health bonus, kill heal,
   burst, raise champion. Tests in `tests/barrowLines.test.ts`.
2. Content: 18 unit files, registration, roster tests.
3. Looks: figures, sprites, the down and burst view effects.
4. Pools and balance, record in `docs/PLAN.md`.

## Assumptions to ratify

- All the numbers above are starting points, tuned by the balance tools.
- Offering's shield is a share of the consumed unit's max health (not its remaining health), so
  decaying summons still pay.
- Raise Champion replaces a living champion rather than failing.
