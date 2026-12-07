import type { ActDef } from '../defs';
import type { NodeId } from '../ids';
import type { Rng } from '../rng';
import type { MapGraph, MapNode } from './types';

/**
 * Detours (spec 0096): a rough road off a lane place to one extra stop, which leads on to the same place
 * the lane does. Rolled after the act map and its sites, on its own rng, so neither moves; a detour takes
 * only a row no road of its floor runs through.
 */

/** A detour's id: `d` and its floor and row, never a `floor:col` lane id. */
export const detourId = (floor: number, row: number): NodeId => `d${floor}:${row}`;

type Draft = { -readonly [K in keyof MapNode]: MapNode[K] };

export interface DetourRules {
  /** How many detours an act gets, at least and at most. */
  readonly perAct: readonly [number, number];
  /** Health the rough road into a detour costs. */
  readonly roughHealth: number;
}

/** The act map with its detours added (on the act's own floors, before `shiftMap`). */
export function addDetours(act: ActDef, map: MapGraph, rng: Rng, rules: DetourRules): MapGraph {
  const { floors, fixedFloors, columns } = act.map;
  /** A floor a detour may leave from: free, and so is the next (no muster, rest row or boss). */
  const free = (f: number): boolean =>
    f >= 2 && f + 1 <= floors - 2 && fixedFloors[f] === undefined && fixedFloors[f + 1] === undefined;
  const nodes: Record<NodeId, Draft> = {};
  for (const n of Object.values(map.nodes)) nodes[n.id] = { ...n };
  /** The rows each floor's roads run over (both ends and every row between). */
  const busy = new Map<number, Set<number>>();
  for (const n of Object.values(nodes)) {
    if (n.site) continue;
    for (const c of n.next) {
      const to = nodes[c];
      if (!to || to.site) continue;
      const rows = busy.get(n.floor) ?? new Set<number>();
      for (let r = Math.min(n.col, to.col); r <= Math.max(n.col, to.col); r++) rows.add(r);
      busy.set(n.floor, rows);
    }
  }
  const spots: { from: Draft; row: number }[] = [];
  for (const n of Object.values(nodes)) {
    if (n.lane === undefined || n.branch || n.twin || n.site || n.type === 'excursion') continue;
    if (!free(n.floor) || n.next.length !== 1) continue;
    const on = nodes[n.next[0] as NodeId];
    if (!on || on.col !== n.col || on.floor !== n.floor + 1) continue;
    for (const row of [n.col - 1, n.col + 1])
      if (row >= 0 && row < columns && !busy.get(n.floor)?.has(row) && !nodes[`${n.floor}:${row}`])
        spots.push({ from: n, row });
  }
  spots.sort((a, b) => a.from.floor - b.from.floor || a.from.col - b.from.col || a.row - b.row);
  const want = rng.int(rules.perAct[0], rules.perAct[1]);
  const floorsUsed: number[] = [];
  let placed = 0;
  for (const { from, row } of rng.shuffle(spots)) {
    if (placed >= want) break;
    if (floorsUsed.some((f) => Math.abs(f - from.floor) < 2)) continue;
    const id = detourId(from.floor, row);
    nodes[id] = { id, floor: from.floor, col: row, type: 'detour', next: [...from.next] };
    from.next = [...from.next, id].sort();
    from.tolls = { ...from.tolls, [id]: { kind: 'health', amount: rules.roughHealth } };
    busy.get(from.floor)?.add(row);
    floorsUsed.push(from.floor);
    placed++;
  }
  return placed ? { ...map, nodes } : map;
}
