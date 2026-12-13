# 0039 · The Northmen harpoon line

**Status**: Built 2026-12-01, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-12-01
**Authorized by**: raz-modex, in chat ("add a rare northern unit line, maybe a harpoon thrower or
something thematic"; picked the drafted sheet as is)

## Character sheets

1. **Harpooner**: black braids and stubble, a grey seal-skin pelt, a harpoon. Rare, 1 star, cost 2,
   range 3, default priority, normal turn, dps then disabler, Marksman, normal defense and attack.
   Active Harpoon: hits the farthest enemy, makes it bleed (damage for each cell it moves) and drags it
   2 cells toward him. Upgrades to Whaler.
2. **Whaler**: iron cap, full black beard, walrus-tusk necklace, rope bandolier, pale seal pelt.
   Rare, 2 stars. Harpoon drags 3 cells, harder bleed. Passive Barbed: basic attacks on a bleeding
   enemy deal 40% of his attack damage extra. Upgrades to Sea Wolf Jarl.
3. **Sea Wolf Jarl**: whale-bone crown, long white hair and beard, mail under a dark bull-seal pelt.
   Rare, 3 stars, gilded. Harpoon as the Whaler's, harder, and up to 2 enemies beside the dragged one
   where it lands take damage and are chilled. Barbed 60%. Line ends.

## Engine

- `pull` effect (`src/core/effects/types.ts`, `Battle.slide` in `src/core/battle/simulate.ts`): drags
  the target up to `cells` cells toward the owner through free cells, re-aiming each cell, stopping
  next to the owner or at the first taken or blocked cell. It is a forced move, so bleed and terrain
  apply as with a knockback. Knockback's straight line is unchanged.
- Sprite kit: a `spear` with the `throw` style flies as a long shaft.

## Assumption built on

- **Numbers**: Harpoon 120 / 260 / 480 physical, bleed 30 / 55 / 90 a cell for 4s, pull 2 / 3 / 3
  cells; the Jarl's splash 200 and 50 frost a second for 3s. Health 700 / 1500 / 2900, armor 18 / 26 /
  36, magic resist 12 / 18 / 24, attack 62 / 120 / 230 at 0.75 / 0.8 / 0.8, mana 80.
- **Faction look**: every unit wears the Northmen pelt; the pelts avoid the colours the other
  factions own (indigo, night), so they are seal greys and browns.
- **3D**: KayKit Barbarian body with the Spear prop and the Barbarian cape (rares wear one); attacks
  `Throw`, `1H_Ranged_Shoot` and `2H_Melee_Attack_Stab`, projectile `bolt`.
- **Marksman 2 drops to WEAK** (4.6% → 2.9% per slot): a new member changes the sample. Left for a
  class balance pass.

## Code area

`src/content/characters/northmen/{harpooner,whaler,sea_wolf_jarl}.ts`, `src/content/characters/index.ts`,
`src/core/effects/types.ts`, `src/core/battle/simulate.ts`, `src/core/text.ts`, `src/art/spellLook.ts`,
`src/art/sprites/units/{harpooner,whaler,sea_wolf_jarl}.ts`, `src/art/sprites/index.ts`,
`src/art/sprites/kit/humanoid.ts`, `tests/harpoon.test.ts`, `tests/content.test.ts`.

## Requirements

- AC-1: the harpoon line is rare, Northmen, Marksman, range 3, 1 to 3 stars, offered in runs.
- AC-2: the harpoon drags the farthest enemy toward him, it bleeds for the cells dragged, and the drag
  stops next to him or at a taken cell (`tests/harpoon.test.ts`).
- AC-3: Barbed fires only on a bleeding enemy; the Jarl's harpoon chills the enemies beside its target.
- AC-4: `npm run stars` no link of the line under the floor and no peer outlier; `npm run evolutions`
  all even; `npm run sim -- --runs 500` inside 25–40%.

## Ratify

Recorded with the character builder skill. Run `/architect northmen` to ratify it.
