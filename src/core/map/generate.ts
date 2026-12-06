import type { ActDef, BranchFlavour, FlavourDef, LaneTheme, LaneThemeId, NodeType } from '../defs';
import type { NodeId } from '../ids';
import type { Rng } from '../rng';
import type { HoardPrize, MapGraph, MapNode, MarkKind, Toll } from './types';

export const nodeId = (floor: number, col: number): NodeId => `${floor}:${col}`;

/** The rows the three lanes run on (spec 0060); the rows between and outside them hold branches. */
export const LANE_ROWS = [1, 3, 5] as const;
/** Layout passes before the fallback (lanes and crossings, no branches); part of the map contract. */
export const LAYOUT_TRIES = 30;

/** Promise places that mark a target by reach, how far ahead (act floors), and the mark (spec 0059). */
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
  bounty: { mark: 'bounty', kinds: ['elite'], min: 2, max: 6 },
  caravan: { mark: 'caravan', kinds: ['shop'], min: 2, max: 5 },
};

/** Places a road into may carry a toll; a health toll only onto the second list. */
const TOLLABLE = new Set<NodeType>([
  'shop',
  'treasure',
  'prisoner',
  'watchtower',
  'caravan',
  'bounty',
  'hoard',
]);
const HEALTH_TOLLABLE = new Set<NodeType>(['treasure', 'prisoner', 'watchtower']);
/** Kinds a fork's reroll never lands on: they make promises or belong to branches. */
const NO_REROLL = new Set<NodeType>(['quest', 'hoard', 'bounty', 'caravan']);
/** Kinds tried, in order, when a fork's reroll finds nothing in the act's weights. */
/** The kinds that count as fights for the map's share of them (spec 0060 AC-2). */
const FIGHTS = new Set<NodeType>(['battle', 'elite', 'event']);
const FORK_FALLBACK: readonly NodeType[] = ['battle', 'event', 'minigame', 'shop', 'elite', 'encounter'];

/** A side branch: it leaves lane `lane` on floor `depart` and runs `length` places on `row`. */
interface Branch {
  readonly id: number;
  readonly lane: number;
  readonly row: number;
  readonly depart: number;
  readonly length: number;
  readonly flavour: BranchFlavour;
  /** Where its last place leads: its own lane, the neighbour lane, or both. */
  readonly end: 'own' | 'neighbour' | 'both';
}

/** A crossing road from lane `from` on floor `floor` to lane `to` on the next floor. */
interface Crossing {
  readonly floor: number;
  readonly from: number;
  readonly to: number;
}

/** A lane fork (spec 0068): a place on `row` at `floor`, reached from the lane's place before, rejoining it after. */
interface Twin {
  readonly lane: number;
  readonly floor: number;
  readonly row: number;
}

interface Layout {
  readonly branches: readonly Branch[];
  readonly crossings: readonly Crossing[];
  readonly twins: readonly Twin[];
}

/** Floor rules of the lane map, from the act's fixed floors. */
function floorRules(act: ActDef) {
  const { floors, fixedFloors } = act.map;
  const top = floors - 1; // the last lane floor; the boss is on `floors`
  /** A branch place may sit here. */
  const free = (f: number): boolean => f >= 2 && f <= floors - 2 && fixedFloors[f] === undefined;
  /** A crossing road may run from `f` to `f + 1`. */
  const crossable = (f: number): boolean =>
    f >= 2 && f + 1 <= floors - 2 && fixedFloors[f + 1] === undefined && fixedFloors[f] !== 'muster';
  return { top, free, crossable };
}

/** Lanes `pair` and `pair + 1` are linked through this row. */
const pairRow = (pair: number): number => ((LANE_ROWS[pair] ?? 0) + (LANE_ROWS[pair + 1] ?? 0)) / 2;
const laneOfRow = (row: number): number => LANE_ROWS.indexOf(row as (typeof LANE_ROWS)[number]);

/**
 * Crossings for each neighbour pair, at least 2 floors apart, on cells still free. With `rng` the count,
 * the floors and the direction are drawn; without it (the fallback) the fewest allowed are laid on the
 * first legal floors, alternating direction, with no draws.
 */
function placeCrossings(
  act: ActDef,
  rng: Rng | null,
  claims: Set<string>,
  pairFloors: number[][],
): Crossing[] | null {
  const { crossable, top } = floorRules(act);
  const [lo, hi] = act.map.lanes.crossings;
  const out: Crossing[] = [];
  for (let pair = 0; pair < LANE_ROWS.length - 1; pair++) {
    const row = pairRow(pair);
    const want = rng ? rng.int(lo, hi) : lo;
    const legal = Array.from({ length: top }, (_, i) => i + 1).filter(
      (f) => crossable(f) && !claims.has(`${f}:${row}`) && !claims.has(`${f + 1}:${row}`),
    );
    const order = rng ? rng.shuffle(legal) : legal;
    const taken = pairFloors[pair] as number[];
    for (const f of order) {
      if (taken.length >= want) break;
      if (taken.some((x) => Math.abs(x - f) < 2)) continue;
      taken.push(f);
      claims.add(`${f}:${row}`);
      claims.add(`${f + 1}:${row}`);
      const up = rng ? rng.chance(0.5) : taken.length % 2 === 0;
      out.push(up ? { floor: f, from: pair + 1, to: pair } : { floor: f, from: pair, to: pair + 1 });
    }
    if (taken.length < lo) return null;
  }
  return out;
}

/** The first place's floor fits the flavour's window and its signature's act window. */
function flavourFits(act: ActDef, fl: FlavourDef, first: number): boolean {
  if (first < fl.firstFrom || first > fl.firstTo) return false;
  return fl.signature.some((k) => {
    const w = act.map.kinds[k as keyof ActDef['map']['kinds']];
    return w !== undefined && first >= w.minFloor && first <= w.maxFloor;
  });
}

/**
 * One layout pass on the claim grid (spec 0060): crossings first, then 1 or 2 branches per lane (lane 2
 * first, it has no outer row). Null when a lane finds no room for its first branch.
 */
function tryLayout(act: ActDef, rng: Rng, themes: readonly LaneThemeId[]): Layout | null {
  const { columns } = act.map;
  const L = act.map.lanes;
  const { top, free, crossable } = floorRules(act);
  const claims = new Set<string>();
  for (const row of LANE_ROWS) for (let f = 1; f <= top; f++) claims.add(`${f}:${row}`);
  const pairFloors: number[][] = LANE_ROWS.slice(1).map(() => []);
  const crossings = placeCrossings(act, rng, claims, pairFloors);
  if (!crossings) return null;
  const branches: Branch[] = [];
  for (const lane of [1, 0, 2]) {
    const ra = LANE_ROWS[lane] as number;
    const theme = themes[lane];
    const used = new Set<BranchFlavour>();
    const count = rng.int(L.branches[0], L.branches[1]);
    for (let k = 0; k < count; k++) {
      const options: { row: number; depart: number; length: number; flavour: BranchFlavour }[] = [];
      for (const row of [ra - 1, ra + 1]) {
        if (row < 0 || row >= columns) continue;
        for (let d = 2; d < top; d++)
          for (const length of [3, 4]) {
            if (d + length + 1 > top) continue;
            let ok = true;
            for (let f = d + 1; f <= d + length && ok; f++) ok = free(f);
            for (let f = d; f <= d + length + 1 && ok; f++) ok = !claims.has(`${f}:${row}`);
            if (!ok) continue;
            for (const fl of Object.values(L.flavours))
              if (fl.notOn !== theme && !used.has(fl.id) && flavourFits(act, fl, d + 1))
                options.push({ row, depart: d, length, flavour: fl.id });
          }
      }
      if (!options.length) {
        if (k === 0) return null;
        break;
      }
      const o = rng.pick(options);
      used.add(o.flavour);
      for (let f = o.depart; f <= o.depart + o.length + 1; f++) claims.add(`${f}:${o.row}`);
      // Between two lanes, the last road may also cross to the neighbour (a crossing of that pair).
      let end: Branch['end'] = 'own';
      const last = o.depart + o.length;
      const neighbourRow = 2 * o.row - ra;
      const pair = Math.min(lane, laneOfRow(neighbourRow));
      const taken = pairFloors[pair];
      if (
        laneOfRow(neighbourRow) >= 0 &&
        taken !== undefined &&
        crossable(last) &&
        taken.length < L.crossings[1] &&
        taken.every((x) => Math.abs(x - last) >= 2)
      ) {
        const r = rng.next();
        if (r < L.rejoinNeighbour) end = 'neighbour';
        else if (r < L.rejoinNeighbour + L.branchSplit) end = 'both';
        if (end !== 'own') taken.push(last);
      }
      branches.push({ id: branches.length, lane, ...o, end });
    }
  }
  return { branches, crossings, twins: placeTwins(act, rng, claims, branches, crossings) };
}

/**
 * Lane forks (spec 0068): walking each lane, wherever its next choice (a crossing or a branch leaving it)
 * is more than `maxGap` floors ahead, a fork is added as late as the stretch allows, on a free cell beside
 * the lane. A lane place near the boss, where nothing can rejoin, may still run longer.
 */
function placeTwins(
  act: ActDef,
  rng: Rng,
  claims: Set<string>,
  branches: readonly Branch[],
  crossings: readonly Crossing[],
): Twin[] {
  const { columns, fixedFloors } = act.map;
  const { top, free } = floorRules(act);
  const gap = act.map.lanes.maxGap;
  const twins: Twin[] = [];
  // Two forks on one row a floor apart would cross each other's roads.
  const near = new Set<string>();
  LANE_ROWS.forEach((ra, lane) => {
    const choices = new Set<number>([
      ...crossings.filter((c) => c.from === lane).map((c) => c.floor),
      ...branches.filter((b) => b.lane === lane).map((b) => b.depart),
    ]);
    // A fork's place sits on floor p + 1 and rejoins on p + 2, so its parent p is at most top - 2.
    for (let g = 1; g <= top - 2; g++) {
      if ([...choices].some((c) => c >= g && c <= g + gap)) continue;
      for (let p = Math.min(g + gap, top - 2); p >= g; p--) {
        const f = p + 1;
        if (!free(f) || fixedFloors[f] !== undefined) continue;
        const rows = rng.shuffle(
          [ra - 1, ra + 1].filter(
            (r) => r >= 0 && r < columns && !claims.has(`${f}:${r}`) && !near.has(`${f}:${r}`),
          ),
        );
        const row = rows[0];
        if (row === undefined) continue;
        claims.add(`${f}:${row}`);
        for (const d of [-1, 0, 1]) near.add(`${f + d}:${row}`);
        twins.push({ lane, floor: f, row });
        choices.add(p);
        break;
      }
    }
  });
  return twins;
}

/** Lanes and crossings only, laid out without draws: the fallback when every pass fails. */
function fallbackLayout(act: ActDef): Layout {
  const { top } = floorRules(act);
  const claims = new Set<string>();
  for (const row of LANE_ROWS) for (let f = 1; f <= top; f++) claims.add(`${f}:${row}`);
  const pairFloors: number[][] = LANE_ROWS.slice(1).map(() => []);
  const crossings = placeCrossings(act, null, claims, pairFloors);
  return { branches: [], crossings: crossings ?? [], twins: [] };
}

/**
 * The act's lane map (spec 0060), in this order: themes, the layout (crossings, then branches), kinds floor
 * by floor, promise marks, the fork rule, then tolls. Every draw comes from `rng` (the run's map stream).
 */
export function generateMap(
  act: ActDef,
  rng: Rng,
  prizeWeights: Readonly<Record<HoardPrize, number>>,
  /** Called when every layout pass failed and the fallback (no branches) was used; tests count it. */
  onFallback?: () => void,
): MapGraph {
  const { floors, fixedFloors } = act.map;
  const { top } = floorRules(act);
  const centre = LANE_ROWS[1];
  const themeDefs = rng.shuffle(act.map.lanes.themes);
  const themes = themeDefs.map((t) => t.id);

  let layout: Layout | null = null;
  for (let t = 0; t < LAYOUT_TRIES && !layout; t++) layout = tryLayout(act, rng, themes);
  if (!layout) {
    onFallback?.();
    layout = fallbackLayout(act);
  }

  // Places and roads.
  type Draft = { -readonly [K in keyof MapNode]: MapNode[K] };
  const nodes: Record<NodeId, Draft> = {};
  const next = new Map<NodeId, NodeId[]>();
  const road = (a: NodeId, b: NodeId): void => {
    const list = next.get(a) ?? [];
    if (!list.includes(b)) list.push(b);
    next.set(a, list);
  };
  const add = (floor: number, col: number, lane: number, branch?: MapNode['branch']): NodeId => {
    const id = nodeId(floor, col);
    nodes[id] = { id, floor, col, type: 'battle', next: [], lane, ...(branch ? { branch } : {}) };
    return id;
  };
  LANE_ROWS.forEach((row, lane) => {
    for (let f = 1; f <= top; f++) {
      add(f, row, lane);
      if (f > 1) road(nodeId(f - 1, row), nodeId(f, row));
    }
  });
  const boss = nodeId(floors, centre);
  for (const row of LANE_ROWS) road(nodeId(top, row), boss);
  const branchPlaces = new Map<number, NodeId[]>();
  for (const b of layout.branches) {
    const ra = LANE_ROWS[b.lane] as number;
    const ids: NodeId[] = [];
    for (let i = 0; i < b.length; i++)
      ids.push(add(b.depart + 1 + i, b.row, b.lane, { flavour: b.flavour, id: b.id }));
    branchPlaces.set(b.id, ids);
    road(nodeId(b.depart, ra), ids[0] as NodeId);
    for (let i = 1; i < ids.length; i++) road(ids[i - 1] as NodeId, ids[i] as NodeId);
    const last = ids[ids.length - 1] as NodeId;
    const rejoin = b.depart + b.length + 1;
    if (b.end !== 'neighbour') road(last, nodeId(rejoin, ra));
    if (b.end !== 'own') road(last, nodeId(rejoin, 2 * b.row - ra));
  }
  for (const c of layout.crossings)
    road(nodeId(c.floor, LANE_ROWS[c.from] as number), nodeId(c.floor + 1, LANE_ROWS[c.to] as number));
  // Lane forks: typed like lane places, and the fork rule below keeps them unlike the lane's own place.
  for (const t of layout.twins) {
    const ra = LANE_ROWS[t.lane] as number;
    const id = add(t.floor, t.row, t.lane);
    (nodes[id] as Draft).twin = true;
    road(nodeId(t.floor - 1, ra), id);
    road(id, nodeId(t.floor + 1, ra));
  }
  nodes[boss] = { id: boss, floor: floors, col: centre, type: 'boss', next: [] };
  for (const [id, list] of next) {
    const n = nodes[id];
    if (n) n.next = [...list].sort();
  }
  const ordered = Object.values(nodes).sort((a, b) => a.floor - b.floor || a.col - b.col);
  const parents = new Map<NodeId, NodeId[]>();
  for (const n of ordered) for (const c of n.next) parents.set(c, [...(parents.get(c) ?? []), n.id]);

  // Kinds, floor by floor, so parents are known.
  const flavours = act.map.lanes.flavours;
  const inWindow = (k: NodeType, f: number): boolean => {
    const w = act.map.kinds[k as keyof ActDef['map']['kinds']];
    return w !== undefined && f >= w.minFloor && f <= w.maxFloor;
  };
  const bansFor = (n: Draft): Set<NodeType> => {
    const banned = new Set<NodeType>();
    if (fixedFloors[n.floor + 1] === 'rest') banned.add('rest'); // the next floor is all rests
    for (const p of parents.get(n.id) ?? []) {
      const t = nodes[p]?.type;
      if (t === 'shop' || t === 'rest') banned.add(t);
    }
    // Children count once typed (all start as battles, so untyped ones never ban anything).
    for (const c of n.next) {
      const t = nodes[c]?.type;
      if (t === 'shop' || t === 'rest') banned.add(t);
    }
    return banned;
  };
  const laneEntries = (n: Draft, banned: ReadonlySet<NodeType>): (readonly [NodeType, number])[] => {
    const theme: LaneTheme | undefined = n.lane !== undefined ? themeDefs[n.lane] : undefined;
    return (Object.entries(act.map.kinds) as [NodeType, { weight: number }][])
      .filter(([t, k]) => k.weight > 0 && inWindow(t, n.floor) && !banned.has(t))
      .map(([t, k]) => {
        const w = theme?.kinds.includes(t) ? k.weight * theme.boost : k.weight;
        return [t, n.twin && FIGHTS.has(t) ? w * act.map.lanes.forkFightBoost : w] as const;
      });
  };
  const restsIn = new Map<number, number>();
  const typed = new Set<NodeId>();
  /** Kinds already given to the other places a parent of `n` leads to (the fork rule, kept while typing). */
  const siblingKinds = (n: Draft): Set<NodeType> => {
    const out = new Set<NodeType>();
    for (const p of parents.get(n.id) ?? [])
      for (const c of nodes[p]?.next ?? []) if (c !== n.id && typed.has(c)) out.add((nodes[c] as Draft).type);
    return out;
  };
  for (const n of ordered) {
    if (n.type === 'boss') continue;
    const banned = bansFor(n);
    const siblings = siblingKinds(n);
    const fixed = n.lane !== undefined && !n.branch ? fixedFloors[n.floor] : undefined;
    if (fixed) n.type = fixed;
    else if (n.branch) {
      const fl = flavours[n.branch.flavour];
      const ids = branchPlaces.get(n.branch.id) ?? [];
      const i = ids.indexOf(n.id);
      const rested = restsIn.get(n.branch.id) ?? 0;
      if (fl.id === 'calm' && rested > 0) banned.add('rest');
      if (i === 0) {
        const ok = fl.signature.filter((k) => inWindow(k, n.floor) && !banned.has(k));
        n.type = ok.find((k) => !siblings.has(k)) ?? ok[0] ?? 'event';
      } else if (i === ids.length - 1 && fl.id === 'risky') n.type = 'hoard';
      else {
        const table = i === ids.length - 1 && fl.last ? fl.last : fl.interior;
        const allowed = (Object.entries(table) as [NodeType, number][]).filter(
          ([t, w]) => w > 0 && inWindow(t, n.floor) && !banned.has(t),
        );
        const apart = allowed.filter(([t]) => !siblings.has(t));
        const entries = apart.length ? apart : allowed;
        n.type = entries.length ? rng.weighted(entries) : 'battle';
      }
      if (n.type === 'rest') restsIn.set(n.branch.id, rested + 1);
      if (n.type === 'hoard') {
        const w = (['gold', 'item', 'unit'] as const).map((k) => [k, prizeWeights[k]] as const);
        n.prize = rng.weighted(w.filter(([, x]) => x > 0));
      }
      // A quest's camp is the branch's last place.
      if (fl.id === 'quest' && i === ids.length - 1 && ids[0]) n.mark = { kind: 'camp', from: ids[0] };
    } else {
      // A calm branch leaving here opens with a shop or a rest, so the lane place takes neither.
      for (const c of n.next) {
        const kid = nodes[c];
        if (kid?.branch && branchPlaces.get(kid.branch.id)?.[0] === c)
          for (const k of flavours[kid.branch.flavour].signature)
            if (k === 'shop' || k === 'rest') banned.add(k);
      }
      const allowed = laneEntries(n, banned);
      const apart = allowed.filter(([t]) => !siblings.has(t));
      const entries = apart.length ? apart : allowed;
      n.type = entries.length ? rng.weighted(entries) : 'battle';
    }
    typed.add(n.id);
  }

  // Promise marks: each bounty or caravan marks a place it can reach in its window, or becomes a battle.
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

  // The fork rule (spec 0060 AC-9), last: the places a fork leads to are all of different kinds.
  const sources = new Set(ordered.flatMap((n) => (n.mark ? [n.mark.from] : [])));
  const rerollable = (n: Draft): boolean =>
    !n.branch &&
    n.lane !== undefined &&
    fixedFloors[n.floor] === undefined &&
    n.mark === undefined &&
    !sources.has(n.id) &&
    !NO_REROLL.has(n.type);
  for (let round = 0; round < 10; round++) {
    let changed = false;
    for (const n of ordered) {
      if (n.next.length < 2) continue;
      const kids = n.next.map((id) => nodes[id] as Draft);
      for (let i = 0; i < kids.length; i++) {
        const kid = kids[i] as Draft;
        const others = kids.filter((_, j) => j !== i).map((k) => k.type);
        if (!others.includes(kid.type)) continue;
        // Reroll this one if allowed, else the first same-kind sibling that is.
        const target = rerollable(kid)
          ? kid
          : kids.find((k) => k !== kid && k.type === kid.type && rerollable(k));
        if (!target) continue;
        const siblings = new Set<NodeType>();
        for (const p of parents.get(target.id) ?? [])
          for (const c of nodes[p]?.next ?? []) if (c !== target.id) siblings.add((nodes[c] as Draft).type);
        const banned = new Set<NodeType>([...bansFor(target), ...siblings, ...NO_REROLL]);
        const entries = laneEntries(target, banned);
        let pick: NodeType | undefined;
        for (let t = 0; t < 10 && entries.length && !pick; t++) {
          const k = rng.weighted(entries);
          if (!siblings.has(k)) pick = k;
        }
        // Only kinds the place's own rules allow: a clash left in place beats breaking a ban.
        pick ??= FORK_FALLBACK.find((k) => !banned.has(k) && inWindow(k, target.floor));
        if (pick && pick !== target.type) {
          target.type = pick;
          changed = true;
        }
      }
    }
    if (!changed) break;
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
  return { floors, columns: act.map.columns, nodes, start, boss, lanes: themes };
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

/** The same map with every floor and node id moved up by `offset` (act 2's floors follow act 1's). */
export function shiftMap(map: MapGraph, offset: number): MapGraph {
  if (offset === 0) return map;
  const idOf = (id: NodeId): NodeId => {
    const n = map.nodes[id];
    if (!n) return id;
    // A site place (spec 0071) keeps its depth and row and follows its gate.
    if (n.site) return `s${idOf(n.site.gate)}.${n.site.depth}.${n.col}`;
    return nodeId(n.floor + offset, n.col);
  };
  const nodes: Record<NodeId, MapNode> = {};
  for (const n of Object.values(map.nodes)) {
    const moved: MapNode = { ...n, id: idOf(n.id), floor: n.floor + offset, next: n.next.map(idOf) };
    nodes[moved.id] = {
      ...moved,
      ...(n.tolls
        ? { tolls: Object.fromEntries(Object.entries(n.tolls).map(([c, t]) => [idOf(c), t] as const)) }
        : {}),
      ...(n.mark ? { mark: { ...n.mark, from: idOf(n.mark.from) } } : {}),
      ...(n.site ? { site: { ...n.site, gate: idOf(n.site.gate) } } : {}),
    };
  }
  const sites = map.sites
    ? Object.fromEntries(
        Object.entries(map.sites).map(
          ([gate, d]) => [idOf(gate), { ...d, first: d.first.map(idOf), last: idOf(d.last) }] as const,
        ),
      )
    : undefined;
  return {
    ...map,
    firstFloor: offset + 1,
    nodes,
    start: map.start.map(idOf),
    boss: idOf(map.boss),
    ...(sites ? { sites } : {}),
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
  // The shared first battle belongs to no lane.
  const { tolls: _old, lane: _lane, ...rest } = keep;
  nodes[keep.id] = { ...rest, type: 'battle', next, ...(Object.keys(tolls).length ? { tolls } : {}) };
  return { ...map, nodes, start: [keep.id] };
}

/**
 * Nodes the player may move to next. Inside an excursion site (spec 0071) these are the site's depth 1
 * places from its way in, else the roads out of the last site place; on the act map, gates already taken
 * are left out.
 */
export function availableNodes(
  map: MapGraph,
  path: readonly NodeId[],
  site?: { readonly gate: NodeId; readonly path: readonly NodeId[] } | null,
  takenGates: readonly NodeId[] = [],
): readonly NodeId[] {
  if (site) {
    const last = site.path[site.path.length - 1];
    return last === undefined ? (map.sites?.[site.gate]?.first ?? []) : (map.nodes[last]?.next ?? []);
  }
  const cur = path[path.length - 1];
  if (cur === undefined) return map.start;
  const next = map.nodes[cur]?.next ?? [];
  return takenGates.length ? next.filter((id) => !takenGates.includes(id)) : next;
}
