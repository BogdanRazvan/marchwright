# 0033 · The Northmen and their raider line

**Status**: Assumed
**Date**: 2026-12-01
**Authorized by**: raz-modex, in chat ("add the faction Northmen. A faction based more on offense and
disables and frost damage. Maybe also use winds, snow barricades etc."; picked the Raider line from
four proposals; "parity is fine for now")

## Faction

- **Northmen**, `northmen`: offense, disables and frost. Blurb: "The cold doesn't kill you. We do,
  while you're still shivering."
- **Shape: parity**, exactly 2, 4 or 6 distinct Northmen (no other faction uses it).
- **Bonus**: the whole team's basic attacks chill (an `onAttackHit` frost damage over time with an
  attack and move speed slow, id `frost`). At 6, Northmen also deal +15% attack damage.

## Character sheets

1. **Thrall Raider**: fur mantle, straw-blond braids and full beard, a hand axe and round shield.
   Common, 1 star, cost 1, melee, default priority, fast turn, dps then disabler, Blade, low defense
   and high attack. Active Rime Axe: cleaves his target and up to two enemies beside it, chilling all
   of them. Upgrades to Frost Raider.
2. **Frost Raider**: iron cap, red mane and braided beard, a frost-blue cape and two hand axes.
   Common, 2 stars, fast turn, dps and disabler. Active Rime Axe plus a gust that knocks his target
   back a cell, stunning it if it can't move. Upgrades to Winter Jarl.
3. **Winter Jarl**: silver circlet, long white hair and beard, wolf-pelt mantle, a greataxe. Common,
   3 stars, normal turn, dps and disabler. Active as the Frost Raider, harder. Passive Bite of Winter:
   basic attacks on a chilled enemy deal 35% of his attack damage extra. Line ends.

## Engine

- `targetHas` on a triggered effect (`src/core/effects/types.ts`): an onAttack, onAttackHit or
  onAbilityHit trigger fires only when the event target carries that status or harmful damage over
  time. Content validation rejects it on any other trigger.
- Sprite kit: a one-handed `axe` weapon, also usable in the off hand; a `hairBlond` ramp.
- `npm run factions`: fillers and members come from units a run can offer first, so a locked line
  doesn't move the other traits' measurements.

## Assumption built on

- **Out of the run pool** (`unlocked: false`) until the Northmen have enough lines to reach their
  bonus; one line can only reach 2 by fielding a Thrall Raider and a Frost Raider together. Follows
  spec 0032 (mechanics-heavy factions unlock later). Flip `unlocked` on the three files to play them.
- **Numbers**: Rime Axe 110 / 60 (side) physical and 20 frost a second for 3s at 1 star; 240 / 130
  and 35 at 2; 480 / 260 and 60 at 3. The gust is 1 cell, a 1s stun if blocked (1.5s at 3 stars).
  Chill: 25 / 35 / 45 frost a second for 2s, attack speed −15 / −20 / −25%, move speed −30 / −40 / −50%.
- **The 4 and 6 tiers are unmeasured**: `npm run factions` needs 4 and 6 distinct Northmen. They step
  up from the 2 tier and must be measured once the faction has more lines.
- **Winds and snow barricades**: not in this line. A barricade can be a summon that can't move (like
  the Thera statue); placing it between the lines and a lasting wind need new engine work.
- **Looks**: KayKit Barbarian bodies; `debris: 'holy'` (white motes) stands in for snow until a frost
  debris exists. The Jarl is gilded, as every 3 star is.

## Code area

`src/content/traits.ts`, `src/content/characters/northmen/`, `src/core/effects/types.ts`,
`src/core/battle/simulate.ts`, `src/core/content.ts`, `src/art/sprites/kit/{humanoid,weapons}.ts`,
`src/art/sprites/units/`, `src/art/sprites/ramps.ts`, `src/tools/{factions,genAssets}.ts`,
`src/ui/theme.ts`, `src/art/spellLook.ts`, `tests/northmen.test.ts`.

## Requirements

- AC-1: the Northmen are a faction trait active at exactly 2, 4 or 6 distinct units, whose bonus chills
  on every basic attack of the team.
- AC-2: the raider line is common, Northmen, Blade, melee, 1 to 3 stars, out of the run pool.
- AC-3: each active and passive works in battle (`tests/northmen.test.ts`).
- AC-4: `npm run factions` puts Northmen 2 inside 4–7% per slot; `npm run stars` has no link under the
  floor and no peer outlier; `npm run evolutions` all even.

## Ratify

Recorded with the faction and character builder skills. Run `/architect northmen` to ratify it.
