import type { ActDef, MapKind, NodeType } from '../defs';
import type { NodeId } from '../ids';
import type { Rng } from '../rng';
import type { MapGraph, MapNode, MarkKind, Toll } from './types';

export const nodeId = (floor: number, col: number): NodeId => `${floor}:${col}`;

type Edge = readonly [number, number]; // [fromCol, toCol] between floor f and f+1

function crosses(a: Edge, b: Edge): boolean {
  return (a[0] < b[0] && a[1] > b[1]) || (a[0] > b[0] && a[1] < b[1]);
}

/** Kinds a promise place looks for, how far ahead (act floors), and the mark it leaves (spec 0059). */
const PROMISES: Partial<
  Record<
    NodeType,
    {
      readonly mark: MarkKind;
      readonly kinds: readonly NodeType[];
      readonly min: number;
      readonly max: number;
    }
  >
> = {
  quest: { mark: 'camp', kinds: ['battle', 'event', 'shop', 'rest', 'encounter'], min: 2, max: 4 },
  bounty: { mark: 'bounty', kinds: ['elite'], min: 2, max: 6 },
  caravan: { mark: 'caravan', kinds: ['shop'], min: 2, max: 5 },
};

/** Places a road into may carry a toll; a health toll only onto the second list. */
const TOLLABLE = new Set<NodeType>(['shop', 'treasure', 'prisoner', 'watchtower', 'caravan', 'bounty']);
const HEALTH_TOLLABLE = new Set<NodeType>(['treasure', 'prisoner', 'watchtower']);

interface Walk {
  readonly edges: Edge[][];
  readonly cells: Set<string>;
}

/**
 * Walkers climb from floor 1 to the last floor before the boss, moving to the same or an adjacent
 * column without crossing an existing edge; shared cells merge. With a ravine (act floors `from` to
 * `to`), no walker stands on the middle column inside it or changes half there, and the floor before
 * it has a walker on the middle column and roads into both halves. Null when a walk breaks that.
 */
function walkPaths(act: ActDef, rng: Rng, ravine: { from: number; to: number } | null): Walk | null {
  const { floors, columns, paths } = act.map;
  const top = floors - 1;
  const mid = (columns - 1) / 2;
  const side = (c: number): number => Math.sign(c - mid);
  const edges: Edge[][] = Array.from({ length: floors + 1 }, () => []);
  const cells = new Set<string>();
  let firstCol = -1;
  for (let p = 0; p < paths; p++) {
    let col = rng.int(0, columns - 1);
    if (p === 1) while (col === firstCol) col = rng.int(0, columns - 1);
    if (p === 0) firstCol = col;
    cells.add(nodeId(1, col));
    for (let f = 1; f < top; f++) {
      const inRavine = ravine !== null && f + 1 >= ravine.from && f + 1 <= ravine.to;
      const options = rng
        .shuffle([-1, 0, 1])
        .map((d) => col + d)
        .filter((c) => c >= 0 && c < columns)
        .filter((c) => !inRavine || (c !== mid && (f + 1 === ravine.from || side(c) === side(col))));
      const layer = edges[f] as Edge[];
      // Straight moves never cross (steps are at most one column); the ravine rules can leave none.
      const next = options.find((c) => !layer.some((e) => crosses(e, [col, c])));
      if (next === undefined) {
        if (inRavine) return null;
        throw new Error('map walk found no move');
      }
      if (!layer.some((e) => e[0] === col && e[1] === next)) layer.push([col, next]);
      col = next;
      cells.add(nodeId(f + 1, col));
    }
  }
  if (ravine) {
    const before = ravine.from - 1;
    const at = (f: number, c: number): boolean => cells.has(nodeId(f, c));
    const halves = new Set(
      Array.from({ length: columns }, (_, c) => c)
        .filter((c) => at(ravine.from, c))
        .map(side),
    );
    if (!at(before, mid) || !halves.has(-1) || !halves.has(1)) return null;
  }
  return { edges, cells };
}

/** Every road into a muster floor leads to its one place, in the middle column, and from it to every road out. */
function collapseFloor(walk: Walk, floor: number, col: number): void {
  const dedupe = (list: Edge[]): Edge[] =>
    list.filter((e, i) => list.findIndex((x) => x[0] === e[0] && x[1] === e[1]) === i);
  const into = walk.edges[floor - 1];
  const out = walk.edges[floor];
  if (into) walk.edges[floor - 1] = dedupe(into.map(([a]) => [a, col] as const));
  if (out) walk.edges[floor] = dedupe(out.map(([, b]) => [col, b] as const));
  for (const id of [...walk.cells]) if (id.startsWith(`${floor}:`)) walk.cells.delete(id);
  walk.cells.add(nodeId(floor, col));
}

/**
 * The act's map (spec 0059), in this order: the ravine, the walk, muster floors collapsed, kinds floor by
 * floor, promise marks, then tolls. Every draw comes from `rng` (the run's map stream).
 */
export function generateMap(act: ActDef, rng: Rng): MapGraph {
  const { floors, columns } = act.map;
  const top = floors - 1; // last non-boss floor
  const centre = Math.floor(columns / 2);

  const rv = act.map.ravine;
  let ravine: { from: number; to: number } | null = null;
  let walk: Walk | null = null;
  if (rv) {
    const from = rng.int(rv.startFrom, rv.startTo);
    for (let t = 0; t < 20 && !walk; t++) walk = walkPaths(act, rng, { from, to: from + rv.length - 1 });
    if (walk) ravine = { from, to: from + rv.length - 1 };
  }
  walk ??= walkPaths(act, rng, null) as Walk;

  for (const [f, kind] of Object.entries(act.map.fixedFloors))
    if (kind === 'muster') collapseFloor(walk, Number(f), centre);

  // Kinds floor by floor, so parent kinds are known.
  const types = new Map<NodeId, NodeType>();
  const parents = new Map<NodeId, NodeId[]>();
  for (let f = 1; f < top; f++)
    for (const [a, b] of walk.edges[f] as Edge[]) {
      const child = nodeId(f + 1, b);
      const list = parents.get(child) ?? [];
      list.push(nodeId(f, a));
      parents.set(child, list);
    }
  for (let f = 1; f <= top; f++)
    for (let c = 0; c < columns; c++) {
      const id = nodeId(f, c);
      if (walk.cells.has(id)) types.set(id, pickType(act, f, parents.get(id) ?? [], types, rng));
    }

  const boss = nodeId(floors, centre);
  const nextOf = (floor: number, col: number): NodeId[] =>
    floor === top
      ? [boss]
      : (walk.edges[floor] as Edge[])
          .filter((e) => e[0] === col)
          .map((e) => nodeId(floor + 1, e[1]))
          .sort();
  type Draft = { -readonly [K in keyof MapNode]: MapNode[K] };
  const nodes: Record<NodeId, Draft> = {};
  for (const id of walk.cells) {
    const [fs, cs] = id.split(':');
    const floor = Number(fs);
    const col = Number(cs);
    nodes[id] = { id, floor, col, type: types.get(id) ?? 'battle', next: nextOf(floor, col) };
  }
  nodes[boss] = { id: boss, floor: floors, col: centre, type: 'boss', next: [] };
  const ordered = Object.values(nodes).sort((a, b) => a.floor - b.floor || a.col - b.col);

  // Promise marks: each promise place marks a place it can reach in its window, or becomes a battle.
  for (const n of ordered) {
    const promise = PROMISES[n.type];
    if (!promise) continue;
    const targets = [...reachWithin(nodes, n.id, promise.max)]
      .map((id) => nodes[id] as Draft)
      .filter(
        (t) => t.floor - n.floor >= promise.min && promise.kinds.includes(t.type) && t.mark === undefined,
      )
      .sort((a, b) => a.floor - b.floor || a.col - b.col);
    if (targets.length) rng.pick(targets).mark = { kind: promise.mark, from: n.id };
    else n.type = 'battle';
  }

  // Bridges: the roads from the middle column into the ravine.
  if (ravine) {
    const gate = nodes[nodeId(ravine.from - 1, (columns - 1) / 2)];
    if (gate) gate.bridges = [...gate.next];
  }

  // Tolls: never a parent's last toll free road, so a free way on always exists.
  const tolls = act.map.tolls;
  if (tolls)
    for (const n of ordered) {
      let free = n.next.length;
      const priced: Record<NodeId, Toll> = {};
      for (const c of n.next) {
        const child = nodes[c];
        if (!child || !TOLLABLE.has(child.type) || free <= 1 || !rng.chance(tolls.share)) continue;
        free -= 1;
        const [lo, hi] = tolls.gold;
        priced[c] =
          HEALTH_TOLLABLE.has(child.type) && rng.chance(tolls.healthShare)
            ? { kind: 'health', amount: tolls.health }
            : {
                kind: 'gold',
                amount: Math.round(lo + ((hi - lo) * (child.floor - 1)) / Math.max(1, floors - 2)),
              };
      }
      if (Object.keys(priced).length) n.tolls = priced;
    }

  const start = ordered.filter((n) => n.floor === 1).map((n) => n.id);
  return { floors, columns, nodes, start, boss, ...(ravine ? { ravine } : {}) };
}

/** Nodes reachable from `from` within `floors` floors ahead (not `from` itself). */
function reachWithin(nodes: Readonly<Record<NodeId, MapNode>>, from: NodeId, floors: number): Set<NodeId> {
  const base = nodes[from]?.floor ?? 0;
  const seen = new Set<NodeId>();
  const todo = [...(nodes[from]?.next ?? [])];
  while (todo.length) {
    const id = todo.pop() as NodeId;
    const n = nodes[id];
    if (!n || seen.has(id) || n.floor - base > floors) continue;
    seen.add(id);
    todo.push(...n.next);
  }
  return seen;
}

function pickType(
  act: ActDef,
  floor: number,
  parents: readonly NodeId[],
  types: ReadonlyMap<NodeId, NodeType>,
  rng: Rng,
): NodeType {
  const { fixedFloors, kinds } = act.map;
  const fixed = fixedFloors[floor];
  if (fixed) return fixed;
  const parentTypes = new Set(parents.map((p) => types.get(p)));
  const banned = new Set<NodeType>();
  if (fixedFloors[floor + 1] === 'rest') banned.add('rest'); // the next floor is all rests
  if (parentTypes.has('shop')) banned.add('shop');
  if (parentTypes.has('rest')) banned.add('rest');
  const entries = (Object.entries(kinds) as [NodeType, MapKind][])
    .filter(([t, k]) => k.weight > 0 && floor >= k.minFloor && floor <= k.maxFloor && !banned.has(t))
    .map(([t, k]) => [t, k.weight] as const);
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
  for (const n of Object.values(map.nodes)) {
    const moved: MapNode = { ...n, id: idOf(n.id), floor: n.floor + offset, next: n.next.map(idOf) };
    nodes[moved.id] = {
      ...moved,
      ...(n.tolls
        ? { tolls: Object.fromEntries(Object.entries(n.tolls).map(([c, t]) => [idOf(c), t] as const)) }
        : {}),
      ...(n.bridges ? { bridges: n.bridges.map(idOf) } : {}),
      ...(n.mark ? { mark: { ...n.mark, from: idOf(n.mark.from) } } : {}),
    };
  }
  return {
    ...map,
    firstFloor: offset + 1,
    nodes,
    start: map.start.map(idOf),
    boss: idOf(map.boss),
    ...(map.ravine ? { ravine: { from: map.ravine.from + offset, to: map.ravine.to + offset } } : {}),
  };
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
  // A road stays tolled only when every entry tolled it, so the merged place keeps a toll free road.
  const tolls: Record<NodeId, Toll> = {};
  for (const c of next) {
    const from = starts.filter((n) => n.next.includes(c));
    const toll = from[0]?.tolls?.[c];
    if (toll && from.every((n) => n.tolls?.[c] !== undefined)) tolls[c] = toll;
  }
  const { tolls: _old, ...rest } = keep;
  nodes[keep.id] = { ...rest, type: 'battle', next, ...(Object.keys(tolls).length ? { tolls } : {}) };
  return { ...map, nodes, start: [keep.id] };
}

export function availableNodes(map: MapGraph, path: readonly NodeId[]): readonly NodeId[] {
  const cur = path[path.length - 1];
  if (cur === undefined) return map.start;
  return map.nodes[cur]?.next ?? [];
}
