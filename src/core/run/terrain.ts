/** Battlefield terrain in the run (spec 0036): which ground a node gets, and keeping the board on it. */
import { BOARD_W, COLUMN_ORDER, PLAYER_ROWS } from '../board';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { Cell, NodeId } from '../ids';
import type { MapNode } from '../map/types';
import { createRng, hashSeed } from '../rng';
import { placeable, resolveLayout, terrainAt, type TerrainGrid } from '../terrain';
import type { Draft } from './draft';

export interface RolledTerrain {
  readonly layout: string;
  readonly terrain: TerrainGrid;
}

/**
 * The ground for a battle or elite node: a layout with chance `config.terrain.chance`, picked from the
 * act's list. Bosses fight on open ground for now. Seeded by the run and the node alone, so the same node
 * always gets the same ground and no dice stream moves (old saves stay valid).
 */
export function rollTerrain(
  ctx: GameCtx,
  act: ActDef,
  runSeed: number,
  node: MapNode,
  id: NodeId,
): RolledTerrain | null {
  if (node.type !== 'battle' && node.type !== 'elite') return null;
  const all = Object.keys(ctx.content.db.layouts).sort();
  const list = act.terrain?.layouts ?? all;
  if (list.length === 0) return null;
  if (!(createRng(hashSeed(runSeed, 'terrain', id)).next() < ctx.config.terrain.chance)) return null;
  const pick = list[createRng(hashSeed(runSeed, 'terrainPick', id)).int(0, list.length - 1)];
  const def = pick === undefined ? undefined : ctx.content.db.layouts[pick];
  return def ? { layout: def.id, terrain: resolveLayout(def) } : null;
}

/** Player cells in slide order: front row first, then centre out. */
function playerCells(): Cell[] {
  return PLAYER_ROWS.flatMap((y) => COLUMN_ORDER.map((x) => ({ x, y })));
}

/**
 * A board unit standing on river or rock slides to the nearest free placeable cell in the player half
 * (ties: front row first, then centre out). With none free it goes to the bench.
 */
export function settleBoard(ctx: GameCtx, s: Draft, terrain: TerrainGrid | undefined): void {
  if (!terrain) return;
  const taken = (c: Cell): boolean =>
    s.units.some((u) => u.slot.kind === 'board' && u.slot.x === c.x && u.slot.y === c.y);
  const order = playerCells();
  for (const u of [...s.units].sort((a, b) => a.uid - b.uid)) {
    const slot = u.slot;
    if (slot.kind !== 'board' || placeable(terrainAt(terrain, slot.x, slot.y))) continue;
    let best: Cell | null = null;
    let bestD = Infinity;
    for (const c of order) {
      if (!placeable(terrainAt(terrain, c.x, c.y)) || taken(c)) continue;
      const d = Math.max(Math.abs(c.x - slot.x), Math.abs(c.y - slot.y));
      if (d < bestD) {
        best = c;
        bestD = d;
      }
    }
    if (best) {
      u.slot = { kind: 'board', x: best.x, y: best.y };
      continue;
    }
    const used = new Set(s.units.flatMap((x) => (x.slot.kind === 'bench' ? [x.slot.index] : [])));
    for (let i = 0; i < ctx.config.run.benchSize; i++)
      if (!used.has(i)) {
        u.slot = { kind: 'bench', index: i };
        break;
      }
  }
}

/** The first free placeable player cell (front row first, centre out), for a unit with no board spot. */
export function firstFreePlayerCell(terrain: TerrainGrid | undefined, used: ReadonlySet<number>): Cell {
  for (const c of playerCells())
    if (placeable(terrainAt(terrain, c.x, c.y)) && !used.has(c.y * BOARD_W + c.x)) return c;
  return { x: 0, y: PLAYER_ROWS[PLAYER_ROWS.length - 1] ?? 0 };
}
