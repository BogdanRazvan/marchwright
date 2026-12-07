# 0088. Living land: clouds that cast shadows and rain, herds, wildlife and carts

**Date**: 2026-12-07
**Status**: Accepted

## Summary

The map looked too still. You asked for clouds of different sizes that cast a shadow, some darker
ones that rain, animals that move, carts on the roads and more wildlife, on the act map and on the
fight's land.

## What it does

### Act map (`src/ui/mapLife.ts`, `src/ui/mapScenery.ts`, `src/ui/scenery.css`)

- **Clouds**: 4 or more per map (more on a bigger map), each 12 to 46 px across, so their sizes
  differ widely. Each cloud drags its own soft shadow, the cloud's own outline, down and to the right
  (the sun is up-left), and the shadow drifts with it. Big clouds drift slower. About one cloud in
  three is a darker grey rain cloud, with rain falling from it to where its shadow lies; in winter
  it is a paler snow cloud with snow falling. Clouds are see-through enough that places stay readable
  under them.
- **Herds**: the cows and sheep in the pastures amble a little way along their pasture and back,
  turning at each end and lowering their heads to graze. They moved from the still land layer to the
  sky layer, so the land is never repainted.
- **Wildlife**: rabbits hop out and back on open ground (white in winter), deer amble at the edge of
  woods, one fox trots about, and three ducks paddle down the river when it is not frozen.
- **Carts**: a horse or ox cart walks along some of the longer roads and back, staying 44 px clear
  of the places at each end. Its load suits the season. Carts are in the air layer, so the roads
  never cover them.
- Everything moves by CSS, so with reduced motion on, the map holds still.

### Fight land (`src/render3d/`)

- The same life on the 3D land around a fight (spec 0072 land arenas): clouds with moving ground
  shadows, some raining, grazing animals near the fields, carts on the roads, and more wildlife.

## Assumed

- About 1 cloud in 3 rains, on every map version.
- Up to about 3 carts per 1200 × 600 of map; a road shorter than 150 px gets none.
- Herds and wildlife are drawn under the places (sky layer), carts and clouds over them (air layer).

## Files

- `src/ui/mapLife.ts`: new. The moving pieces: `wander`, `grazer`, `rabbit`, `deer`, `fox`,
  `duck`, `cart`, `cartOnRoad`, `cloudWithShadow`.
- `src/ui/mapLandmarks.ts`: `cloudPuff` takes a tone (fair, rain, snow, or shade for the shadow).
- `src/ui/mapScenery.ts`: places the life, replaces the old ellipse cloud shadows.
- `src/ui/scenery.css`: the amble, hop, graze, cart and rain motion.
- `tests/mapScenery.test.ts`: every cloud has a shadow, sizes vary, some rain; herds and wildlife
  amble; carts stay clear of the places.
- `src/render3d/arenaLife.ts` and others: the fight land's life.
