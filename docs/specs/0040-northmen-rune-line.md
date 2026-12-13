# 0040 · The Northmen rune line

**Status**: Built 2026-12-01, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-12-01
**Authorized by**: raz-modex, in chat ("suggest a unique northern character", then "build the rune
carver line" from three proposals)

## Character sheets

1. **Rune Carver**: shaved head, fair goatee, stone-grey robe under a fur pelt, a rune staff.
   Unique, 1 star, cost 3, range 3, default priority, normal turn, disabler then dps, Mystic.
   Active Carve Runes: 2 runes on the free cells beside his target, the side facing him first, for 5s.
   An enemy that steps on one (walking, pushed or dragged across) is rooted and takes magic damage.
   A rune nobody steps on bursts when its time runs out: magic damage and a chill to every enemy on or
   next to it. Upgrades to Runemaster.
2. **Runemaster**: grey hood, frost-lit eyes, forked beard, slate robe under a grey pelt. Unique,
   2 stars. 3 runes, harder; he gains 20 mana each time one of his runes goes off, so a crowded front
   turns his casts over faster. Upgrades to Galdr Elder.
3. **Galdr Elder**: antlers, frost-lit eyes, long white hair and braided beard, white fur over a dark
   robe. Unique, 3 stars, gilded. 4 runes, harder, the Runemaster's mana, and when an enemy steps on
   one, all his other runes burst at once. Line ends.

## Engine

- `rune` effect (`src/core/effects/types.ts`, `carveRunes`, `entered`, `burstRune` in
  `src/core/battle/simulate.ts`): `count` runes, `durationSec`, `step` effects on the enemy stepping on
  it, `burst` effects on every enemy on or next to it when it bursts, optional `chain` and
  `manaOnTrigger`. Walking steps and every cell of a push or pull path set runes off. Runes fade when
  their carver dies. Content validation needs both effect lists and forbids runes inside runes.
- Events `runePlaced` and `runeEnded` (`stepped`, `burst`, `faded`); the 3D view draws each rune as a
  frost-blue hexagon ring on its cell, with a ring flash when it goes off.

## Assumption built on

- **Proposal changed at 2 stars**: the pitch said "runes are hidden, and enemies dragged in by the
  Harpooner set them off". Every rune is set off by a drag or push anyway (the engine checks each cell
  of the path), and hidden runes change nothing while enemies do not path around them, so the 2 star
  gets the mana loop instead.
- **Numbers**: runes 2 / 3 / 4 for 5s; step root 1.5 / 2 / 2.5s and 170 / 360 / 480 magic; burst 110 /
  240 / 320 magic and 20 / 35 / 60 frost a second for 3s; mana 20 a rune at 2 and 3 stars. Health
  880 / 1800 / 3100, attack 80 / 165 / 260, mana 80, range 3.
- **Peers**: the Ofuda line is the only other unique line. The Rune Carver measures -0.04 against the
  Ofuda Scribe as nerfed in the working tree (2026-12-01, not yet committed), -0.26 against the
  Scribe at HEAD.
- **Looks**: KayKit Mage body with the staff and Mage cape (uniques dress up); the sprite robes take
  the pelt colour, so the robes are umber, stone and linen, avoiding the colours other factions own.

## Code area

`src/content/characters/northmen/{rune_carver,runemaster,galdr_elder}.ts`, `src/content/characters/index.ts`,
`src/core/effects/types.ts`, `src/core/battle/{simulate,types}.ts`, `src/core/content.ts`, `src/core/text.ts`,
`src/render3d/BattleView3D.ts`, `src/art/sprites/units/{rune_carver,runemaster,galdr_elder}.ts`,
`src/art/sprites/index.ts`, `tests/runes.test.ts`, `tests/content.test.ts`.

## Requirements

- AC-1: the rune line is unique, Northmen, Mystic, range 3, 1 to 3 stars, offered in runs.
- AC-2: runes land beside the target on its side facing the carver; stepping on one (walking or
  dragged) roots and hurts; an untouched rune bursts at its end and chills the enemies next to it;
  runes fade with their carver (`tests/runes.test.ts`).
- AC-3: the Runemaster gains mana when a rune goes off; the Galdr Elder's runes all burst when one
  is stepped on.
- AC-4: `npm run stars` no link of the line under the floor and no peer outlier; `npm run evolutions`
  all even; `npm run sim -- --runs 500` inside 25–40%.

## Ratify

Recorded with the character builder skill. Run `/architect northmen` to ratify it.

## Amendment: the Rune Gale (2026-12-01)

Runes carved beside a target that stands and fights were almost never stepped on. The Runemaster
(Rune Gale) and the Galdr Elder (Rune Storm) now open with a gust: a knockback of 2 cells on the target
(stunned 1s / 1.5s if blocked), then the runes, carved beside the target on the side facing the carver,
so the target crosses them walking back. The Rune Carver keeps the plain traps. Numbers in
`docs/PLAN.md` ("the rarity ladder and the Rune Gale").
