# 0148: The Coven drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 15 witches were the shared `humanoid()` body in violet with different heads. The crows, the cats and the cauldron their
abilities are named after were nowhere to be seen.

## Change

`src/art/sprites/kit/witches.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0147 did for other factions.
Faces and headgear are in `kit/witchHeads.ts`, eight new weapons in `kit/witchArms.ts`, the cats, crows and toad in
`kit/familiars.ts`. Each line is known by the company it keeps, and **the hex grows with each star**: a charm, then violet fire in
what she carries, then rings of light around her.

| Line                                          | Body     | What sets each star apart                                                                               |
| --------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| Hedge Witch, Cunning Woman, Wise Woman        | broom    | a crooked hat and a skull charm; a spell book and a lantern; a moon on her hat, the broom alight        |
| Crow Witch, Rook Witch, Raven Mother          | crow     | a crow on her fist; a skull mask, a perch with two; great wings and a raven for a crown                 |
| Bog Crone, Mire Hag, Fen Mother               | hag      | a toad on her hump and a thigh bone; reeds and a billhook; a cattle skull and a drowned tree with lamps |
| Hearth Witch, Hollow Witch, Mother of Cats    | cats     | a kitten on her shoulder; an empty cowl and two cats; she rides a giant one                             |
| Cauldron Crone, Witch Queen, Queen of Hollows | cauldron | an iron pot and a ladle; a pot with a face and bird's legs; she stands in it, souls boiling over        |

- The Black Cat is the same cat as theirs, on its own feet, with a collar in its side's colour.
- The Crow Witch line's shot is now a crow in flight.
- The faction's silhouette piece (spec 0130) is a ragged violet shawl hung with bones, in place of the pointed hood, so each line
  can have its own head.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/covenBodies.test.ts`: each line has its body, no two units share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every witch shows her side's cloth. Plus the sprite, faction
look and silhouette tests.
