# 0140: The Templars drawn as soldiers of the light

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

The Templars shared the living body: one grey suit of plate, one badge, another small head. An Oathsworn, a Paladin and a
Squire were told apart by a hat, and the three riders by the colour of the horse.

## Change

`src/art/sprites/kit/templar.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 did. Three bodies:

- `knight`: plate from pauldron to sabaton under a long surcoat; `bulk` widens him.
- `yeoman`: an archer in a padded coat, belt and tall boots.
- `cleric`: a robe to the ground, wide sleeves.

One idea runs through the faction: **the light grows with each star.** The first is plain, the second gilded, the third shines.

| Line                                 | Body                  | What sets each star apart                                                                          |
| ------------------------------------ | --------------------- | -------------------------------------------------------------------------------------------------- |
| Squire, Marshal, Crusader            | knight                | a war hat too big for a boy; a bald giant, spikes, mace; crowned great helm, plume, lit greatsword |
| Foot Archer, Longbowmen, Crossbowmen | yeoman, last a knight | feathered hat; green hood and plaited red beard; a pavise as tall as he is                         |
| Scout, Knight, Knight Brother        | riders                | mail coif, bare horse; great helm, caparison; two frames of feathers, a horse in plate             |
| Monk, Priest, Cardinal               | cleric                | round, tonsured, a lantern; gaunt, a processional cross; mitre before a sunburst                   |
| Oathsworn, Paladin, Holy Champion    | knight                | a banner on his back, vows on parchment; a ring of light; gilded, winged in light                  |
| The Ashen Marshal (boss)             | knight                | twice the size: a skull under an iron crown, a burning greatsword, a smouldering cape              |

`kit/warhorse.ts` cuts each horse's tack from the horse kit's own poses, so cloth and plate fit every step of the gallop. The
faction's silhouette piece stays the white badge with the crimson cross (spec 0130), now a shield shape with a bolder cross.
The fallen lie under their own head, so it is known who died. Drawing code the Frostborn had alone (`form`, `pleats`, `wing`,
`raise`) moved to `kit/ink.ts`, and the lazy drawing and doubling to `drawnOnce` in `kit/joints.ts`.

## Not changed

The Ballista, Catapult and Trebuchet, which were forged machines until spec 0141 drew them, and the hidden 3D models behind the sprites. Every other
faction's sprites are the same pixels as before.

## Checks

`tests/templarBodies.test.ts`: every person has one of the three bodies, no two on foot share one with the weapon left out
(33%, `tests/spriteBodies.ts`), no two riders are alike, a third star shows more light than its first, a raised shield leaves
the face in sight. Plus the sprite, faction look and silhouette tests.
