# 0149: The Legion drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 soldiers were the shared `humanoid()` body with a round shield, a spear or a sword. Lines differed by their helmets only.

## Change

`src/art/sprites/kit/legion.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0148 did for other factions.
Faces, helmets and shield paint are in `kit/legionHeads.ts`, 14 weapons in `kit/legionArms.ts`. One idea runs through the
faction: **the eagle's gold**. A first star has plain iron, a second is gilded, and by a third the gold has turned to light.

| Line                                | Body    | What sets each star apart                                                                             |
| ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| Hastatus, Princeps, Triarius        | wall    | a tower shield and a spear; lightning on a larger one and a gladius; shields of light close round him |
| Velite, Pilum Hurler, Lancer Primus | thrower | two spare pila; bare chested under a fan of five; a winged cap, burning pila                          |
| Centurion, First Spear, Tribune     | officer | medals and the vine staff; a long cloak and a longer blade; a crest edged in light, a lion's face     |
| Optio, Tesserarius, Evocatus        | blade   | a knobbed staff; a grille helmet and two swords; one eye, a white beard, three blades of light        |
| Signifer, Aquilifer, Eagle Bearer   | bearer  | a pole of medals; a veil and a gold eagle; the eagle's wings open behind her                          |
| Legate, Consul, Imperator           | general | a tall plume and a red cloak; a toga and the fasces; carried on a shield by two soldiers              |

- The planted standards (Legion, Aquila, Eagle) are the bearers' own, and fly their side's colour in place of red, so whose they
  are reads at a glance.
- The Imperator's frame is taller than the rest (98 rows), for the men under him.
- Library cards show the Imperator and the sword line whole; cutting 30% off the top took their heads (`WHOLE` in
  `src/ui/spriteStage.ts`).
- The faction's silhouette piece (spec 0130), the red belt strips, is unchanged.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/legionBodies.test.ts`: each line has its body, no two units share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
