import type { ActDef, NodeType } from '../defs';
import type { NodeId } from '../ids';
import type { Rng } from '../rng';
import type { MapGraph, MapNode } from './types';

export const nodeId = (floor: number, col: number): NodeId => `${floor}:${col}`;

type Edge = readonly [number, number]; // [fromCol, toCol] between floor f and f+1

function crosses(a: Edge, b: Edge): boolean {
  return (a[0] < b[0] && a[1] > b[1]) || (a[0] > b[0] && a[1] < b[1]);
}

/**
 * Branching map. Walkers climb from floor 1 to floor (floors - 1), moving to the same or an
 * adjacent column without crossing an existing edge; shared cells merge. Every top node links to
 * the single boss node on the last floor.
 */
export function generateMap(act: ActDef, rng: Rng): MapGraph {
  const { floors, columns, paths } = act.map;
  const top = floors - 1; // last non-boss floor
  // edges[f] = edges from floor f to f+1 (1-based floors)
  const edges: Edge[][] = Array.from({ length: floors + 1 }, () => []);
  const cells = new Set<string>();

  let firstCol = -1;
  for (let p = 0; p < paths; p++) {
    let col = rng.int(0, columns - 1);
    if (p === 1) while (col === firstCol) col = rng.int(0, columns - 1);
    if (p === 0) firstCol = col;
    cells.add(nodeId(1, col));
    for (let f = 1; f < top; f++) {
      const options = rng
        .shuffle([-1, 0, 1])
        .map((d) => col + d)
        .filter((c) => c >= 0 && c < columns);
      const layer = edges[f] as Edge[];
      // Straight moves never cross (steps are at most one column), so this always finds one.
      const next = options.find((c) => !layer.some((e) => crosses(e, [col, c]))) ?? col;
      if (!layer.some((e) => e[0] === col && e[1] === next)) layer.push([col, next]);
      col = next;
      cells.add(nodeId(f + 1, col));
    }
  }

  // Assign types floor by floor so parent types are known.
  const types = new Map<NodeId, NodeType>();
  const parents = new Map<NodeId, NodeId[]>();
  for (let f = 1; f < top; f++)
    for (const [a, b] of edges[f] as Edge[]) {
      const child = nodeId(f + 1, b);
      const list = parents.get(child) ?? [];
      list.push(nodeId(f, a));
      parents.set(child, list);
    }

  const weights = act.map.weights;
  for (let f = 1; f <= top; f++) {
    for (let c = 0; c < columns; c++) {
      const id = nodeId(f, c);
      if (!cells.has(id)) continue;
      types.set(id, pickType(act, f, parents.get(id) ?? [], types, weights, rng));
    }
  }

  const nodes: Record<NodeId, MapNode> = {};
  const boss = nodeId(floors, Math.floor(columns / 2));
  for (const id of cells) {
    const [fs, cs] = id.split(':');
    const floor = Number(fs);
    const col = Number(cs);
    const next =
      floor === top
        ? [boss]
        : (edges[floor] as Edge[])
            .filter((e) => e[0] === col)
            .map((e) => nodeId(floor + 1, e[1]))
            .sort();
    nodes[id] = { id, floor, col, type: types.get(id) ?? 'battle', next };
  }
  nodes[boss] = { id: boss, floor: floors, col: Math.floor(columns / 2), type: 'boss', next: [] };

  const start = Object.values(nodes)
    .filter((n) => n.floor === 1)
    .sort((a, b) => a.col - b.col)
    .map((n) => n.id);
  return { floors, columns, nodes, start, boss };
}

function pickType(
  act: ActDef,
  floor: number,
  parents: readonly NodeId[],
  types: ReadonlyMap<NodeId, NodeType>,
  weights: ActDef['map']['weights'],
  rng: Rng,
): NodeType {
  const { floors, treasureFloor, minEliteRestFloor } = act.map;
  if (floor === 1) return 'battle';
  if (floor === treasureFloor) return 'treasure';
  if (floor === floors - 1) return 'rest';
  const parentTypes = new Set(parents.map((p) => types.get(p)));
  const banned = new Set<NodeType>();
  if (floor < minEliteRestFloor) {
    banned.add('elite');
    banned.add('rest');
  }
  if (floor === floors - 2) banned.add('rest'); // the next floor is all rests
  if (floor === treasureFloor - 1 || floor === treasureFloor + 1) banned.add('treasure');
  if (parentTypes.has('shop')) banned.add('shop');
  if (parentTypes.has('rest')) banned.add('rest');
  banned.add('treasure'); // treasure only on its fixed floor
  const entries = (Object.entries(weights) as [Exclude<NodeType, 'boss'>, number][]).filter(
    ([t, w]) => w > 0 && !banned.has(t),
  );
  return entries.length ? rng.weighted(entries) : 'battle';
}

/** Nodes the player may move to next. */
/** The same map with every floor and node id moved up by `offset` (act 2's floors follow act 1's). */
export function shiftMap(map: MapGraph, offset: number): MapGraph {
  if (offset === 0) return map;
  const idOf = (id: NodeId): NodeId => {
    const n = map.nodes[id];
    return n ? nodeId(n.floor + offset, n.col) : id;
  };
  const nodes: Record<NodeId, MapNode> = {};
  for (const n of Object.values(map.nodes))
    nodes[idOf(n.id)] = { ...n, id: idOf(n.id), floor: n.floor + offset, next: n.next.map(idOf) };
  return { ...map, firstFloor: offset + 1, nodes, start: map.start.map(idOf), boss: idOf(map.boss) };
}

/**
 * The run's opening act starts on the board of its first fight, not on the map: its floor-1 nodes
 * merge into one battle, the one nearest the centre, which leads to every floor-2 node they led to.
 * The way forward is chosen after that first fight.
 */
export function singleEntry(map: MapGraph): MapGraph {
  const starts = map.start.map((id) => map.nodes[id]).filter((n): n is MapNode => n !== undefined);
  if (starts.length <= 1) return map;
  const mid = (map.columns - 1) / 2;
  const keep = [...starts].sort((a, b) => Math.abs(a.col - mid) - Math.abs(b.col - mid) || a.col - b.col)[0]!;
  const next = [...new Set(starts.flatMap((n) => n.next))].sort(
    (a, b) => (map.nodes[a]?.col ?? 0) - (map.nodes[b]?.col ?? 0),
  );
  const nodes: Record<NodeId, MapNode> = {};
  for (const n of Object.values(map.nodes)) if (!map.start.includes(n.id)) nodes[n.id] = n;
  nodes[keep.id] = { ...keep, type: 'battle', next };
  return { ...map, nodes, start: [keep.id] };
}

export function availableNodes(map: MapGraph, path: readonly NodeId[]): readonly NodeId[] {
  const cur = path[path.length - 1];
  if (cur === undefined) return map.start;
  return map.nodes[cur]?.next ?? [];
}
