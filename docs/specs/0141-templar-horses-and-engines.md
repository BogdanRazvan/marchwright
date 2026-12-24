# 0141: The Templars' horses dressed, their siege engines drawn

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched. Extends spec 0140.

## Problem

The three riders had good bodies on plain horses: a bare head under the Knight's cloth, muddled grey plate under the Knight
Brother, a stray gold line under the Scout. The Ballista, Catapult and Trebuchet had no sprite at all: they were small 3D
models among drawn people.

## The horses

`kit/warhorse.ts` cuts the tack from the shared horse's own poses, so `kit/horse.ts` and the other factions' riders stay as they were.
The horse's eye finds its head in every pose (`horseEye`); reins, horn and plume hang from there.

| Unit           | Horse                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------ |
| Scout          | white blaze and socks, a saddle cloth with a cross, bedroll and bag, a pennon on the spear |
| Knight         | a cloth hood with gilt eyeholes, cloth to the knees; the sword is carried upright          |
| Knight Brother | white, in gilded plate with a horn and a plume, cloth beneath; the lance head shines       |

## The engines

`kit/siege.ts` draws an engine from beams, wheels, ropes and cloth. A unit file draws one `Stroke` (how far the shot has gone,
how it leans, how its wheels turn) and its wreck; the kit turns that into every animation. The shot leaves on the contact frame,
where the hidden forged machine lets its own go, so the flying bolt and stone are still the forge's.

| Unit      | What it is                                                                                         |
| --------- | -------------------------------------------------------------------------------------------------- |
| Ballista  | plain: a great bow on two spoked wheels, a painted shield, a pennon                                |
| Catapult  | gilded: four gilt wheels, a lion's head at the prow, cloth down its flank                          |
| Trebuchet | shining: a sun at its axle, a chapel with lit windows for a counterweight, two banners and a cross |

## Checks

`tests/templarBodies.test.ts`: the engines wear the badge in every fighting pose, every frame of the six units draws, the
Trebuchet shines more than the Ballista, no two riders are alike. Plus the sprite, faction look and silhouette tests.
