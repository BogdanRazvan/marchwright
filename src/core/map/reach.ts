import type { NodeType } from '../defs';
import type { NodeId } from '../ids';
import type { MapGraph, MarkKind } from './types';

/** Kinds a pick never "gives up" in the dock: there are always more of them (spec 0059). */
const NOT_LISTED = new Set<NodeType>(['battle', 'event', 'boss', 'muster']);

/**
 * Nodes reachable from `from` (the nodes themselves included) up to `horizon` floors past `base`.
 * `from` empty means nothing.
 */
export function reachable(
  map: MapGraph,
  from: readonly NodeId[],
  base: number,
  horizon: number,
): Set<NodeId> {
  const seen = new Set<NodeId>();
  const todo = [...from];
  while (todo.length) {
    const id = todo.pop() as NodeId;
    const n = map.nodes[id];
    if (!n || seen.has(id) || n.floor > base + horizon) continue;
    seen.add(id);
    todo.push(...n.next);
  }
  return seen;
}

export interface GivesUp {
  /** The places you could reach before the pick but not after, nearest first. */
  readonly nodes: readonly NodeId[];
  /** Promise marks on those places. */
  readonly marks: readonly { readonly kind: MarkKind; readonly node: NodeId }[];
  /** How many of each listed kind (battles and events are never listed). */
  readonly counts: Readonly<Partial<Record<NodeType, number>>>;
}

/**
 * What picking `pick` gives up within the next `horizon` floors (spec 0060): the places on the roads not
 * taken at this fork that the pick can't reach. A road not taken stops where the pick's roads meet it
 * again, so skipping a branch lists the branch, and leaving a lane lists it only while no crossing leads
 * back. `from` null means the act's start (every start node is a road not taken).
 */
export function givesUp(map: MapGraph, from: NodeId | null, pick: NodeId, horizon = 6): GivesUp {
  const here = from === null ? null : map.nodes[from];
  const roots = here ? here.next : map.start;
  const base = here ? here.floor : (map.firstFloor ?? 1) - 1;
  const after = reachable(map, [pick], base, horizon);
  const seen = new Set<NodeId>();
  const todo = roots.filter((id) => id !== pick && !after.has(id));
  while (todo.length) {
    const id = todo.pop() as NodeId;
    const n = map.nodes[id];
    if (!n || seen.has(id) || after.has(id) || n.floor > base + horizon) continue;
    seen.add(id);
    todo.push(...n.next);
  }
  const lost = [...seen]
    .map((id) => map.nodes[id])
    .filter((n) => n !== undefined)
    .sort((a, b) => a.floor - b.floor || a.col - b.col);
  const counts: Partial<Record<NodeType, number>> = {};
  for (const n of lost) if (!NOT_LISTED.has(n.type)) counts[n.type] = (counts[n.type] ?? 0) + 1;
  return {
    nodes: lost.map((n) => n.id),
    marks: lost.flatMap((n) => (n.mark ? [{ kind: n.mark.kind, node: n.id }] : [])),
    counts,
  };
}
