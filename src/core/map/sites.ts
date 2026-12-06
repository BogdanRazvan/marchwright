import type { ActDef, SiteKind, SitesDef } from '../defs';
import type { NodeId } from '../ids';
import type { Rng } from '../rng';
import type { MapGraph, MapNode, SiteDef } from './types';

/**
 * Excursions (spec 0071): dead end gates beside the lanes, each opening a small map of its own. Rolled
 * after the act map is built, on its own rng, so the act's layout and kinds stay as they were; a gate
 * takes only a cell the layout left free.
 */

/** Rows of a site's small map. */
export const SITE_ROWS = 3;
const SITE_TRIES = 12;

/** A site place's id: never a `floor:col` act id. */
export const siteNodeId = (gate: NodeId, depth: number, row: number): NodeId => `s${gate}.${depth}.${row}`;

/** The act's places, without the places inside its sites. */
export function actNodes(map: MapGraph): MapNode[] {
  return Object.values(map.nodes).filter((n) => !n.site);
}

/** The act's last floor a place may be rolled on (spec 0060 `free`): a site's deepest place stays on or below it. */
export function lastFreeFloor(act: ActDef): number {
  const { floors, fixedFloors } = act.map;
  for (let f = floors - 2; f >= 2; f--) if (fixedFloors[f] === undefined) return f;
  return 0;
}

type Draft = { -readonly [K in keyof MapNode]: MapNode[K] };
interface Road {
  readonly f: number;
  readonly a: number;
  readonly b: number;
}

/** The act map with 1 or 2 excursion gates and their sites added (unchanged when `act` has no sites). */
export function addSites(act: ActDef, map: MapGraph, rng: Rng, onShort?: () => void): MapGraph {
  const def = act.map.sites;
  if (!def) return map;
  const { floors, fixedFloors, columns } = act.map;
  const free = (f: number): boolean => f >= 2 && f <= floors - 2 && fixedFloors[f] === undefined;
  const lastFree = lastFreeFloor(act);

  const nodes: Record<NodeId, Draft> = {};
  for (const n of Object.values(map.nodes)) nodes[n.id] = { ...n };
  const taken = new Set<string>();
  const roads: Road[] = [];
  for (const n of Object.values(nodes)) {
    taken.add(`${n.floor}:${n.col}`);
    for (const c of n.next) {
      const to = nodes[c];
      if (!to) continue;
      roads.push({ f: n.floor, a: n.col, b: to.col });
      // A road over two or more rows keeps the rows it passes free, as the layout's claims do.
      for (let r = Math.min(n.col, to.col) + 1; r < Math.max(n.col, to.col); r++) {
        taken.add(`${n.floor}:${r}`);
        taken.add(`${n.floor + 1}:${r}`);
      }
    }
  }
  /** A road from row `a` on floor `f` to row `b` on `f + 1` crosses none already there. */
  const clear = (f: number, a: number, b: number): boolean =>
    roads.every((r) => r.f !== f || (a - r.a) * (b - r.b) >= 0);

  const wanted = rng.int(def.gates[0], def.gates[1]);
  const usedLanes = new Set<number>();
  const sites: Record<NodeId, SiteDef> = {};
  for (let g = 0; g < wanted; g++) {
    const theme = rng.pick(def.themes);
    const depth = rng.int(def.depth[0], def.depth[1]);
    // Spur sources: lane places and lane forks on free floors, their lane without a gate yet.
    const spots: { from: Draft; row: number }[] = [];
    for (const n of Object.values(nodes)) {
      if (n.lane === undefined || n.branch || n.site || n.type === 'excursion' || usedLanes.has(n.lane))
        continue;
      if (!free(n.floor) || n.floor + 1 + depth > lastFree) continue;
      for (const row of [n.col - 1, n.col + 1]) {
        if (row < 0 || row >= columns || taken.has(`${n.floor + 1}:${row}`)) continue;
        if (!clear(n.floor, n.col, row)) continue;
        spots.push({ from: n, row });
      }
    }
    spots.sort((x, y) => x.from.floor - y.from.floor || x.from.col - y.from.col || x.row - y.row);
    if (!spots.length) continue;
    const { from, row } = rng.pick(spots);
    const lane = from.lane as number;
    const gate: NodeId = `${from.floor + 1}:${row}`;
    nodes[gate] = { id: gate, floor: from.floor + 1, col: row, type: 'excursion', next: [] };
    from.next = [...from.next, gate].sort();
    taken.add(`${from.floor + 1}:${row}`);
    roads.push({ f: from.floor, a: from.col, b: row });
    usedLanes.add(lane);
    const site = buildSite(def, theme.kinds, rng, gate, from.floor + 1, depth);
    for (const n of site.places) nodes[n.id] = n;
    sites[gate] = { theme: theme.id, name: rng.pick(theme.names), first: site.first, last: site.last, depth };
  }
  if (Object.keys(sites).length < def.gates[0]) onShort?.();
  return Object.keys(sites).length ? { ...map, nodes, sites } : map;
}

/** One site's places: depths 1 to `depth - 1` of 1 to 3 places, then the lord alone in the middle row. */
function buildSite(
  def: SitesDef,
  kinds: Readonly<Partial<Record<SiteKind, number>>>,
  rng: Rng,
  gate: NodeId,
  gateFloor: number,
  depth: number,
): { places: Draft[]; first: NodeId[]; last: NodeId } {
  const mid = (SITE_ROWS - 1) / 2;
  let layers: number[][] = [];
  let links: [number, number][][] = [];
  for (let t = 0; t < SITE_TRIES; t++) {
    layers = [];
    for (let d = 1; d < depth; d++) {
      const width = rng.int(def.width[0], Math.min(def.width[1], SITE_ROWS));
      layers.push(
        rng
          .shuffle(Array.from({ length: SITE_ROWS }, (_, r) => r))
          .slice(0, width)
          .sort((a, b) => a - b),
      );
    }
    layers.push([mid]);
    const made = linkLayers(layers, def.forkChance, rng);
    if (made) {
      links = made;
      break;
    }
    layers = [];
  }
  if (!layers.length) {
    // A straight walk down the middle row, should every try fail.
    layers = Array.from({ length: depth }, () => [mid]);
    links = layers.slice(1).map(() => [[mid, mid]]);
  }
  const weights = Object.entries(kinds) as [SiteKind, number][];
  const places: Draft[] = [];
  layers.forEach((rows, i) => {
    const d = i + 1;
    for (const row of rows) {
      const lord = d === depth;
      const next = (links[i] ?? []).filter(([a]) => a === row).map(([, b]) => siteNodeId(gate, d + 1, b));
      places.push({
        id: siteNodeId(gate, d, row),
        floor: gateFloor + d,
        col: row,
        type: lord ? 'elite' : rng.weighted(weights),
        next: next.sort(),
        site: { gate, depth: d },
      });
    }
  });
  return {
    places,
    first: (layers[0] ?? []).map((r) => siteNodeId(gate, 1, r)),
    last: siteNodeId(gate, depth, mid),
  };
}

/**
 * Roads between each depth and the next: only to the same or a neighbouring row, none crossing, every
 * place with a road out and a road in. Null when the rows can't be joined that way.
 */
function linkLayers(layers: number[][], forkChance: number, rng: Rng): [number, number][][] | null {
  const out: [number, number][][] = [];
  for (let i = 0; i + 1 < layers.length; i++) {
    const from = layers[i] as number[];
    const to = layers[i + 1] as number[];
    const edges: [number, number][] = [];
    const crosses = (a: number, b: number): boolean => edges.some(([x, y]) => (a - x) * (b - y) < 0);
    const add = (a: number, b: number): boolean => {
      if (Math.abs(a - b) > 1 || crosses(a, b) || edges.some(([x, y]) => x === a && y === b)) return false;
      if (edges.filter(([x]) => x === a).length >= 2) return false;
      edges.push([a, b]);
      return true;
    };
    // Each place to its nearest place one depth in (the same row first, then the lower one).
    for (const a of from) {
      const near = [...to].sort((x, y) => Math.abs(x - a) - Math.abs(y - a) || x - y);
      if (!near.some((b) => add(a, b))) return null;
    }
    // Each place one depth in reached from its nearest place.
    for (const b of to) {
      if (edges.some(([, y]) => y === b)) continue;
      const near = [...from].sort((x, y) => Math.abs(x - b) - Math.abs(y - b) || x - y);
      if (!near.some((a) => add(a, b))) return null;
    }
    // Forks: a second road out, now and then.
    for (const a of from) {
      if (edges.filter(([x]) => x === a).length > 1 || !rng.chance(forkChance)) continue;
      for (const b of rng.shuffle(to)) if (add(a, b)) break;
    }
    out.push(edges);
  }
  return out;
}
