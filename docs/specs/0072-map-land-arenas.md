# 0072. Map land arenas: each fight stands on the land around its place

**Date**: 2026-12-06
**Status**: Accepted

## Summary

A fight no longer picks an arena from the act's list. It is fought on the land you see around that place
on the act map: the run's season sets the ground, sky and weather, and the fields, trees, houses, the
river, the mill and the roads near the place stand around the board on the same side as on the map. So
every map, and every place on it, gives its own battlefield. Bosses and elites keep the act's special
arenas (dungeon, cathedral, ember pit and the rest) for now. The development arena picker on the title
screen goes away.

## Context

Spec 0067 put a living land under the act map: a season per run (spring, summer, autumn, winter) and one
of four versions per act, with fields, copses, farmhouses, a river and a mill generated around the
places and roads. The battle board ignored all of it: an act listed three arenas (`acts[].arenas`) and the
run's seed picked one for the whole act (`actArena`). A winter map led into a torchlit dungeon.

The map land lives in `src/ui/mapScenery.ts`, is pure (numbers in, SVG out) and seeded, and is laid out
in the map box's own pixel size, which follows the window. The arena (`src/render3d/arena.ts`) is cached
per theme id and built from code shapes plus KayKit pieces.

## Requirements

**User stories**:
- As a player, I want the fight to happen in the place I marched to, so the map and the battle feel like
  one world.

**Acceptance criteria**:
- **AC-1**: A battle at a `battle` place (and any fight that is not a boss or elite place) shows the
  open land of the run's season: winter snow ground, autumn stubble, spring grass, summer meadow, each
  with its own light, sky colour and weather.
- **AC-2**: What stands within reach of the place on the map (fields, trees, houses, grass tufts, the
  mill, the river and the roads that touch the place) stands around the board, in the same direction
  from the board as on the map (map up is behind the board, map right is to the board's right).
- **AC-3**: Nothing stands on the board; tall things (trees, houses, the mill) never stand in the strip
  in front of the board where the camera looks over the bench.
- **AC-4**: Two different places give different surroundings; the same place gives the same
  surroundings every time (reload, retry, the prepare board and the battle).
- **AC-5**: Boss and elite places fight on the act's seeded special arena, as before.
- **AC-6**: The development arena picker is gone from the title screen, and nothing reads its storage.
- **AC-7**: `npm run check` passes.

## Options considered

### Option 1: Read the map's own land around the place (chosen)

Tag each scenery item `drawScenery` places with its kind and size, expose the river line, and from the
battle screen run the same pure generator with the same inputs, then take what lies near the place.

**Pros**: the battle shows exactly what the map shows; no save change; one source of truth.
**Cons**: the map land depends on the map box size, so the battle must know the size the map was drawn at.

### Option 2: Roll a separate seeded surroundings per place

**Pros**: simple, no dependence on the map box.
**Cons**: the battle would not match the map, which is the whole point.

## Decision

**Chosen option**: Option 1. The battle reads the map land around its place and builds a "land" arena
from it; bosses and elites keep the act arenas.

## Rationale

You asked that each fight be "taken on what we have around on the exploration map". Only reading the
real map land gives that. The box size problem is small: the map screen records the box it drew in,
and the battle reuses it (falling back to the window size).

## Feature design

**Data**

- `drawScenery` items gain a `kind` (`field` | `tree` | `house` | `tuft` | `mill`) and, for a field, its
  width, height and angle; `Scenery` gains `river` (the river's points and width) and keeps `items`.
- `src/ui/mapLand.ts` (new): the map layout pulled out of `MapScreen` (`placeAt`, the paddings and the
  `SceneryInput` it builds), `rememberMapBox` / `mapBox` (the last drawn box, kept in memory and session
  storage), and `landAround(run, nodeId)`: the season plus what lies within 170 map pixels of the place,
  turned into a `LandSpot` in board units.
- `LandSpot` (`src/render3d/landSpot.ts`, plain data): `season`, `things` (kind, x, z, and for a field its
  width, depth, angle), `river` (a line of points and a width, frozen in winter) and `roads` (lines).
- Map to board: the offset from the place keeps its direction; its length is remapped so the edge of the
  place's clearing lands just outside the board: board distance = E + 0.8 + (map distance − 30) / 14,
  measured as the largest of |x| and |z| so the square board's corners stay clear.

**Arena**

- Four new themes, `land_spring`, `land_summer`, `land_autumn`, `land_winter` (decor `land`), with new
  grounds `meadow`, `stubble` and `snow`, their own atmosphere and life (snow gusts in winter, leaves in
  autumn).
- `buildArena(theme, land?)` caches by theme plus a key of the spot. The `land` decor lays the spot:
  fields as low striped slabs (in winter edged with snowy hedges), trees in the season's look (snowy pines
  in winter), houses and the mill with roofs in the season's colour, grass tufts, the river as a flat
  water (or ice) ribbon and roads as trodden strips, all clipped off the board.
- Tall things in the front strip (z > E and |x| < E + 3) are dropped.
- Revision (2026-12-06, your review): the river is never cut; where it would cross the board or the bench
  it follows their rounded edge, the shorter way round, with grass between. Roads are real roads (verges,
  a packed bed, two wheel ruts, a grass crown, edge stones), run straight in to the board's edge (the part
  inside the place's clearing is dropped), and cross the river on plank bridges. Houses are timber framed
  cottages on stone plinths (frame and braces, gabled roofs with overhangs, chimney, door, shuttered
  windows, some with a wing); the mill is one on stone with a paddle wheel. Broadleaves are lumpy two
  tone crowns on branched trunks (one in five spring trees in pink blossom); winter pines keep snow only on
  their tier tops. Fields, cottages and trees keep off roads and the river. The library's land arenas
  show a sample place (`landSample`).
- Revision 2 (2026-12-06): a bridge goes straight across the water at the crossing and the road bends in
  to meet its ends. Roads never run under the bench: one that would pass it goes round its nearer end and
  comes in at the board's side. Each road stops exactly at the board's edge and finishes in a cobbled
  stretch with a kerb stone each side. The river keeps room for that road between its bank and the bench.

**Which arena**

- `fightArena(ctx, run, node)` in `src/ui/mapLand.ts`: boss or elite place → `actArena`; anything else →
  the season's land theme plus `landAround`.
- `BattleScreen`, `BoardEditor` (the prepare board) and the arena prewarm use it. `devArena.ts` and the
  title screen picker are removed.

**Value sourcing**

| Value | Source |
|---|---|
| Season | `pickScene(run.seed, run.act)` (spec 0067) |
| Things near the place | `drawScenery` run on `run.map` with the remembered map box |
| Place position | `placeAt(node, map, w, h)` |
| Special arena | `actArena(ctx, run.seed, run.act)` |
| Place kind | `run.map.nodes[node].type` |

**Critical test scenarios**
- Happy path: a winter run's battle place gives `land_winter` and a spot whose things match the map
  items near the place, sides kept, verifies **AC-1**, **AC-2**.
- Nothing on the board and no tall thing in the front strip, over many seeds, verifies **AC-3**.
- Same input gives the same spot; two places give different spots, verifies **AC-4**.
- A boss and an elite place give the act arena, verifies **AC-5**.

## Build plan

1. Tag scenery items with kind and size, expose the river, satisfies **AC-2**.
2. Pull the map layout into `mapLand.ts`, remember the map box, write `landAround` and `fightArena`,
   satisfies **AC-2**, **AC-4**, **AC-5**.
3. Add the land themes, grounds, atmosphere and life, satisfies **AC-1**.
4. Build the `land` decor from a spot and cache by spot, satisfies **AC-2**, **AC-3**.
5. Wire the battle, prepare board and prewarm; remove the dev picker, satisfies **AC-4**, **AC-6**.
6. Tests and `npm run check`, satisfies **AC-7**.

## Consequences

- The act `arenas` lists now only serve bosses and elites.
- If the window changes size between the map and the battle, the land is drawn at the new size and may
  differ from what was on screen; within one sitting it matches.
- Each distinct place builds its own arena (a few hundred ms, done while the battle is simulated).

## Follow-up

- A testing screen that can start any fight in any arena (you mentioned it for later; it replaces the dev
  picker).
- Decide per place kind later whether more fights go indoors.
