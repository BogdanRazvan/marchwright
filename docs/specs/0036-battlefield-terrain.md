# 0036. Battlefield terrain: rivers, bridges, rocks, forest and mud

**Date**: 2026-12-01
**Status**: Accepted (built 2026-12-01)

## Summary

Most battles now happen on a battlefield with terrain: rivers you can only cross on bridges, rocks that
block a cell, forest that hides a unit until it strikes, and mud that slows anything in it. Each battle
picks one of at least 12 hand made layouts (some mirrored so both sides match, some one sided on
purpose). Terrain changes how units walk and where they stand, never who can shoot whom, and every
layout is checked so no unit can ever be walled off from the fight. Bosses stay on open ground for now.

## Context

Today every battle is fought on the same empty 8×8 board (`src/core/board.ts`): enemy rows 0 to 3, the
player's rows 4 to 7, front lines touching. Fights differ only by the teams, so positioning has little to
play with. You want ground that changes how a fight unfolds, with more kinds to come later.

The engine already has the hooks terrain needs: walking is a grid search over free cells
(`pathStep` in `src/core/battle/simulate.ts`), knockback stuns a unit that cannot be pushed, summons and
teleports look for free cells, and `autoPlace` (`src/core/run/enemies.ts`) places enemies. `src/core`
must stay pure and seeded, and the renderer replays a battle from its stored `BattleInput`.

The risk to design against: a layout that leaves a unit unreachable (a ranged unit behind a wall of rocks
that melee can never get to), which would stall a battle until overtime.

## Requirements

**User stories**:
- As a player, I want battles on varied ground, so placement and team choice matter more.
- As a player, I want to see the ground before I place, so I can plan around it.
- As a player, I want to trust that terrain never makes a fight unwinnable by a stall.

**Acceptance criteria**:
- **AC-1**: Terrain kinds: `river` (blocks walking and placement), `bridge` (walkable, sits in a river),
  `rock` (blocks walking and placement), `forest` (walkable, hides, cover), `mud` (walkable, slows).
  Terrain never blocks attacks, abilities or projectiles (no line of sight rule).
- **AC-2**: At least 12 layouts live as data in `src/content/terrain/layouts.ts`, each an 8×8 grid. A
  layout is either `mirrored` (the author writes the enemy half, rows 0 to 3, and the player half is its
  mirror) or one sided (the author writes all 8 rows, and the grid says who holds which ground). Each
  layout states `favours: 'none' | 'player' | 'enemy'`; mirrored layouts are always `'none'`.
- **AC-3**: Every layout passes validation (a content test): only known cells; mirrored ones are exact
  mirrors (row r equals row 7 minus r, columns not flipped); all walkable cells (open, bridge, forest,
  mud) form one connected region under the engine's 8 direction moves, where a diagonal step between
  two blocked cells does not count; every river crossing is at least 2 cells wide; each half keeps at
  least `terrain.minFreePerHalf` (16) placeable cells.
- **AC-4**: When you enter a `battle` or `elite` node, it gets a layout with chance `terrain.chance`
  (0.7, in `config.ts`), chosen from the act's layout list with seeded dice. Boss nodes never get one
  for now. The choice is fixed for that node. The boss retry phase carries `terrain` and `layout` over (no boss
  has one yet, ready for boss layouts).
- **AC-5**: During prepare the board shows the terrain. You cannot place or move a unit onto river or
  rock. A unit whose saved spot is now river or rock moves to the nearest free cell in your half when
  prepare starts. Enemies are auto placed only on free cells.
- **AC-6**: Walking avoids river and rock. Entering a mud cell takes `terrain.mudMoveCost` (3) times as
  long, and paths take that cost into account. A unit standing in mud attacks
  `terrain.mudAttackSpeed` (15%) slower: its attack speed is `attackSpeed * (1 - 0.15)` while it stands
  in mud. Abilities are not slowed. Charge steps pay the mud cost too; knockback ignores it.
- **AC-7**: Forest: a unit is hidden while it stands in forest and has not yet attacked or cast in this
  battle. Its first attack or cast reveals it for the rest of the battle. Enemies never choose a hidden
  unit as a target (basic attacks or targeted abilities) unless they stand next to it (Chebyshev distance
  1, diagonals included). Area effects still hit it. A hidden unit that taunts is revealed. If every
  enemy left is hidden, units walk toward the nearest one, so the battle still ends. Stepping out of
  forest makes it visible; a unit never yet revealed hides again on stepping back in.
- **AC-8**: A unit standing in forest gets `terrain.forestRangedDodge` (10%) extra dodge against basic
  attacks from ranged attackers (range above 1), hidden or not. It adds to the unit's dodge chance, and
  the total stays under the existing 75% cap.
- **AC-9**: Knockback into river or rock stops at the edge, as against a wall (the existing stun on a
  blocked push applies). Summons never appear on river or rock (a summon in forest starts hidden).
  Charges and dashes walk through `pathStep`, so they follow the same blocking. (The engine has no
  teleports, pulls or jumps today.)
- **AC-10**: The battlefield draws each terrain kind (water and bridge planks, rocks, trees and grass,
  mud) with the Quaternius nature kit plus tinted tiles, through the ink patch. Hidden units show
  faded, with a small leaf mark, and pop back to full when revealed. Hovering a terrain cell in prepare
  shows what it does, with the numbers from config tokens.
- **AC-11**: A saved battle rewatches identically (the resolved grid is stored in `BattleInput`). Old
  saves load as open ground with no migration.
- **AC-12**: `npm run terrain` (new script in `package.json`) reports, for each layout, the player side
  win rate over 200 seeded mirror matches: random 5 unit teams from the run pool, the same team on both
  sides, `autoPlace`d around the terrain, each pairing played with sides swapped. It prints the open
  ground baseline too, and mirrored layouts must land within 5 points of that baseline. `sim`, `factions`, `stars`
  are run before and after and logged in `docs/PLAN.md`. `npm run check` passes.

## Options considered

### Option 1: Hand made layouts as data, resolved grid in the battle input (chosen)

Layouts are small text grids in content. The run picks one per node; the battle gets the resolved 64
cell grid.

**Pros**: designers control every layout; validation catches bad ones; replays never drift when a
layout is edited later.
**Cons**: variety is limited to what is written; 12 layouts need authoring and tuning.

### Option 2: Generated layouts from rules

Rivers and rocks drawn by a seeded generator, then validated.

**Pros**: endless variety.
**Cons**: odd or unfair results that validation alone does not catch; one sided ground is hard to
generate on purpose.

### Option 3: Terrain as units (immobile, untargetable blockers)

Rocks and rivers as special units on the grid.

**Pros**: reuses the occupancy grid.
**Cons**: breaks unit counts, targeting and meters everywhere; forest and mud are not blockers anyway.

## Decision

**Chosen option**: Option 1. Hand made layouts in `src/content/terrain/`, chosen per node with seeded
dice, passed to the battle as a resolved grid.

## Rationale

You asked for both mirrored and deliberately one sided ground, and for a guarantee that nothing gets
walled off. Hand made layouts give that control, and a validation test makes the guarantee mechanical.
Storing the resolved grid in `BattleInput` keeps battles reproducible from their input alone, the same
rule the seed follows (spec 0034). Making the layout fields optional keeps old saves valid without a
migration.

Forest uses "hidden until it strikes, and only adjacent enemies can pick it" because that keeps
targeting rules in one place and can never stall a battle: when nothing visible is left, units walk to
the hidden ones and find them when adjacent.

## Feature design

**Data model sketch**:
- `TerrainKind = 'open' | 'river' | 'bridge' | 'rock' | 'forest' | 'mud'` (`src/core/terrain.ts`).
  Helpers: `blocksWalk(k)` (river, rock), `placeable(k)` (not river, rock).
- `TerrainGrid = readonly TerrainKind[]`, length `BOARD_W * BOARD_H`, index `y * BOARD_W + x`.
- `LayoutDef` (`src/core/defs.ts`): `id: string`, `name: string`, `rows: readonly string[]` (4 rows if
  `mirrored`, else 8; 8 characters each: `.` open, `~` river, `=` bridge, `#` rock, `f` forest, `m`
  mud), `mirrored: boolean`, `favours: 'none' | 'player' | 'enemy'`. `ContentDb.layouts:
  Record<string, LayoutDef>`.
- `resolveLayout(def): TerrainGrid` (`src/core/terrain.ts`, pure): mirrored rows 0 to 3 are copied to
  rows 7 to 4.
- `ActDef.terrain?: { layouts: readonly string[] }` (default: every layout). Optional per boss later.
- `GameConfig.terrain`: `chance` 0.7, `minFreePerHalf` 16, `mudMoveCost` 3, `mudAttackSpeed` 0.15,
  `forestRangedDodge` 0.1.
- `Phase` `prepare` and `battle`: `terrain?: TerrainGrid`, plus `layout?: string` (the id, for the
  name and tooltip). Optional, so old saves are open ground.
- `BattleInput.terrain?: TerrainGrid` (absent = all open).
- Battle `Unit`: `revealed: boolean` (false at spawn). Forest cover is derived:
  `terrainAt(cell) === 'forest' && !revealed`.
- `BattleEvent`: `{ type: 'hidden'; tick; uid; hidden: boolean }` emitted whenever forest cover changes
  (spawn in forest, step in or out while not revealed, reveal). Renderer switches that ignore unknown
  events keep working; the renderer handles this one.

**Engine rules** (`src/core/battle/simulate.ts`):
- Spawn validation rejects a unit on a blocked cell (like an occupied one).
- `pathStep` becomes a cheapest path search (a small bucket queue: step cost 1, entering a mud cell
  `mudMoveCost`), blocked cells skipped, no diagonal step between two blocked cells, ties broken by the
  existing `DIRS` order so it stays deterministic. In `moveToward`, the step's duration is multiplied by
  `mudMoveCost` when the destination cell is mud. `slide` (knockback) ignores mud.
- Attack timing (`readyAt`): while standing in mud, use `attackSpeed * (1 - mudAttackSpeed)`. Casts are
  not slowed.
- Hiding reuses the existing stealth system. `hidden(u)` becomes
  `this.tick < u.stealthUntil || forestCover(u)`. `canBeAttacked(u)` gains the viewer:
  `canBeAttacked(viewer, u)` returns true for a hidden `u` when `cheb(viewer.cell, u.cell) <= 1`. Every
  call site (`act`, `rangedFirst`, `enemiesInReach`, `nearestEnemy`, the `select` pool) passes the
  acting unit.
- Fallback: when `pickTarget` finds nothing and every living enemy is hidden, the unit moves toward
  the nearest hidden enemy (`pathStep` with that goal, ties by uid).
- Reveal: on the unit's first basic attack or cast set `revealed = true`, clear `stealthUntil` as the
  existing hit path does, and emit `hidden` false. A unit that taunts is revealed too.
- Dodge in `damage`: for `cause === 'attack'` from a `src` with `stats.range > 1`, add
  `forestRangedDodge` when the target stands in forest, then clamp to 0.75.
- Knockback (`slide`) and summon cells treat blocked cells as occupied; blocked cells are filtered out
  before the summon sort and slice.

**Run flow** (`src/core/run/run.ts`, `src/core/run/enemies.ts`):
- `enterNode` for a `battle` or `elite` node (event nodes never start battles): first roll terrain,
  then generate enemies. Roll with `createRng(hashSeed(s.seed, 'terrain', node)).next() < chance`; if
  it hits, pick with `createRng(hashSeed(s.seed, 'terrainPick', node)).int(0, list.length - 1)` (no new
  dice stream, so old saves stay valid). Store `layout` and `terrain` on the prepare phase. The boss
  retry phase copies both from the battle phase.
- `generateEnemies` and `autoPlace` take an optional grid and skip non placeable cells; callers without
  one (the balance tools) keep today's behaviour.
- On entering prepare, each board unit on a non placeable cell moves to the nearest placeable free cell
  in the player half (Chebyshev distance, ties: front row first, then `COLUMN_ORDER`). If none is free,
  it goes to the bench.
- `moveUnit` to a non placeable cell fails with "You can't stand there".
- The bot (`src/tools/bot.ts`) passes `phase.terrain` to `autoPlace`.
- `startBattle` copies `terrain` into `BattleInput`. Its fallback cell for a unit without a board slot
  is the first placeable free player cell instead of `{ x: 0, y: BOARD_H - 1 }`.

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| enterNode | has terrain, which layout | `hashSeed(run.seed, 'terrain', node)`, `config.terrain.chance`, the act's `terrain.layouts` or all layouts |
| enterNode | the grid | `resolveLayout(content.layouts[id])` |
| prepare | unit move off blocked cells | the grid, nearest free player cell rule above |
| startBattle | battle terrain | prepare phase `terrain` |
| battle walk | step cost | grid at the next cell, `config.terrain.mudMoveCost` |
| battle attack | attack speed in mud | grid at the unit's cell, `config.terrain.mudAttackSpeed` |
| battle targeting | hidden | grid at the unit's cell and `unit.revealed` |
| battle dodge | forest cover | grid at the target's cell, source `stats.range`, `config.terrain.forestRangedDodge` |
| renderer | terrain look | `BattleInput.terrain` (battle), prepare phase `terrain` (board editor) |
| tooltip | terrain effect text | built in the UI from `config.terrain` (a `TERRAIN_INFO` table in `src/ui/format.ts`), no hand typed numbers |
| terrain tool | side win rate | mirror matches per layout, seeded |

**Starter layouts** (at least 12; names are a guide, grids authored in the build within the AC-3 rules):
mirrored: `twin_bridges` (river across the middle, two bridges), `scattered_rocks`, `forest_edges`
(forest along both back rows' flanks), `bog` (mud in the middle), `rocky_pass` (rocks funnel to the
centre), `river_woods` (river with bridges and forest on both banks), `stone_circle`, `mud_flats`;
one sided: `the_ford` (`enemy`, one bridge on their bank), `hill_fort` (`enemy`, rocks screen their back
line), `ambush_wood` (`player`, forest on your flanks), `sunken_road` (`player`, mud in front of the
enemy). Act 1 and act 2 use all of them for now.

**Art** (`src/render3d/arena.ts`, new `src/render3d/terrain.ts`):
- Quaternius nature pack (CC0) under `public/models/quaternius-nature/`: rocks, trees, grass tufts,
  plus a plank piece for bridges if the pack has none (else a simple plank mesh). Credit in `README.md`.
- Water and mud: tinted floor tiles (water a cool blue with a slow shimmer, mud dark brown), raised or
  sunk a little from the stone floor.
- Every material goes through the ink patch (`INK`, spec 0017).
- Hidden units: 45% opacity and a small leaf mark over the head; full opacity on reveal (driven by the
  `hidden` event; stealth keeps its existing look).

**Key invariants**:
- No walkable cell is cut off from any other (AC-3), so melee can always reach a ranged unit.
- `src/core` stays pure; terrain arrives as data in the input.
- Same `BattleInput`, same battle.
- No layout and no terrain gives exactly today's battles.

**Critical test scenarios**:
- Layout validation over every layout: chars, mirror, connectivity, free cells, verifies **AC-2**,
  **AC-3**.
- A rigged unconnected layout fails validation, verifies **AC-3**.
- enterNode: terrain at about 70% over many seeds; never on a boss; same on retry, verifies **AC-4**.
- moveUnit onto river fails; a unit on a now blocked cell slides to the nearest free one; enemies never
  on blocked cells, verifies **AC-5**.
- A melee unit walks around a river through the bridge and reaches an archer behind it, verifies
  **AC-1**, **AC-6**, **AC-3**.
- Path prefers a 2 step detour over 1 mud cell; entering mud takes 3x; attack interval in mud is longer,
  verifies **AC-6**.
- A hidden archer in forest is not targeted from range; it is targeted once adjacent; its first shot
  reveals it; an area spell hits it while hidden; with only hidden enemies left the battle still ends
  before overtime, verifies **AC-7**.
- Ranged dodge in forest applies, melee does not get it, verifies **AC-8**.
- Knockback into a rock stuns as against a wall; a summon never appears on river, verifies **AC-9**.
- Same input replays identically with terrain; no terrain matches the old event log, verifies **AC-11**.
- A layout with a 1 cell crossing or a diagonal squeeze between rocks fails validation, verifies **AC-3**.
- A taunting unit in forest is revealed and attacked from range, verifies **AC-7**.

## Build plan

The project records no build approach, so this follows end to end slices: the thinnest real thread
first (rocks only, end to end), then each kind thickens it.

1. [x] Core terrain types, `resolveLayout`, config numbers, `ContentDb.layouts`, the validator and its
   test, three starter layouts. Satisfies **AC-1**, **AC-2**, **AC-3**.
2. [x] Run flow: roll and store the layout per node, enemies and the player slide off blocked cells,
   `moveUnit` check, `startBattle` passes the grid. Satisfies **AC-4**, **AC-5**, **AC-11**.
3. [x] Engine blocking: spawn check, path search around blocked cells (no corner cutting), knockback,
   summons. Satisfies **AC-1**, **AC-9**.
4. [ ] Renderer and board editor: draw rocks, river and bridges, terrain tooltips; add the nature kit.
   Satisfies **AC-5**, **AC-10**.
5. [x] Mud: weighted path cost, slower steps, slower attacks; art. Satisfies **AC-6**, **AC-10**.
6. [x] Forest: forest cover in `hidden()`, the viewer aware `canBeAttacked`, reveal and taunt reveal,
   `hidden` events, ranged dodge, the fallback goal; art and the faded look. Satisfies **AC-7**, **AC-8**, **AC-10**.
7. [x] The rest of the 12+ layouts, the `npm run terrain` tool and script, retune any mirrored layout
   more than 5 points off the baseline. Satisfies **AC-2**, **AC-12**.
8. [x] Balance: `sim -- --runs 500`, `factions`, `stars` before step 2 and after step 7, logged in
   `docs/PLAN.md`; `npm run check`. Satisfies **AC-12**.

## Consequences

**Positive**:
- Placement matters more; ranged units gain value behind rivers; forest makes room for ambush play.
- New kinds slot in as data plus one rule each.

**Negative / tradeoffs**:
- Path search gets heavier (weighted instead of breadth first); still tiny on 64 cells.
- One sided layouts make some battles easier or harder on purpose; the win rate moves.
- `factions`, `stars` and `comps` keep measuring on open ground, so they do not see terrain effects.
  `sim` and `terrain` do.

**Neutral**:
- New asset pack and credit line.
- `BattleInput` and the prepare phase grow optional fields; no save migration.

## Follow-up

- [ ] Boss layouts: each new boss names its own layout (`ActDef` or the boss def).
- [ ] More kinds later (for example high ground, fire, ice).
- [ ] Show the layout name on the map node before you enter it, if wanted.
