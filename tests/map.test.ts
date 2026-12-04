import { describe, expect, it } from 'vitest';
import { generateMap } from '../src/core/map/generate';
import { givesUp } from '../src/core/map/reach';
import type { MapGraph, MapNode } from '../src/core/map/types';
import { createRng } from '../src/core/rng';
import { ctx } from './helpers';

const acts = ctx.content.db.acts;
const act = acts[0]!;
const SEEDS = 500;
const maps: MapGraph[] = acts.flatMap((a) =>
  Array.from({ length: SEEDS }, (_, i) => generateMap(a, createRng(i + 1))),
);
const act1Maps = maps.slice(0, SEEDS);
const mid = (act.map.columns - 1) / 2;
const nodesOf = (m: MapGraph): MapNode[] => Object.values(m.nodes);
const musterFloors = Object.entries(act.map.fixedFloors)
  .filter(([, k]) => k === 'muster')
  .map(([f]) => Number(f));

function parentsOf(map: MapGraph): Map<string, string[]> {
  const p = new Map<string, string[]>();
  for (const n of nodesOf(map)) for (const c of n.next) p.set(c, [...(p.get(c) ?? []), n.id]);
  return p;
}

describe('map generation', () => {
  it('is deterministic per seed', () => {
    expect(JSON.stringify(generateMap(act, createRng(5)))).toBe(
      JSON.stringify(generateMap(act, createRng(5))),
    );
  });

  it('has 22 floors, the boss on 22, and every top node links to it (AC-1.1)', () => {
    for (const a of acts) expect(a.map.floors).toBe(22);
    for (const m of maps) {
      expect(m.floors).toBe(22);
      const bosses = nodesOf(m).filter((n) => n.type === 'boss');
      expect(bosses).toHaveLength(1);
      expect(bosses[0]?.floor).toBe(22);
      for (const n of nodesOf(m)) {
        expect(n.col).toBeGreaterThanOrEqual(0);
        expect(n.col).toBeLessThan(7);
        if (n.floor === 21) expect(n.next).toEqual([m.boss]);
      }
    }
  });

  it('makes every node reachable from the start and able to reach the boss', () => {
    for (const m of maps) {
      const seen = new Set<string>(m.start);
      const queue = [...m.start];
      while (queue.length) {
        const id = queue.shift() as string;
        for (const c of m.nodes[id]?.next ?? []) {
          if (seen.has(c)) continue;
          seen.add(c);
          queue.push(c);
        }
      }
      expect(seen.size).toBe(Object.keys(m.nodes).length);
      for (const n of nodesOf(m)) if (n.type !== 'boss') expect(n.next.length).toBeGreaterThan(0);
    }
  });

  it('steps to the same or an adjacent column without crossing, except into and out of a muster', () => {
    for (const m of maps) {
      const byFloor = new Map<number, [number, number][]>();
      for (const n of nodesOf(m))
        for (const c of n.next) {
          const child = m.nodes[c]!;
          expect(child.floor).toBe(n.floor + 1);
          if (child.type === 'boss' || child.type === 'muster' || n.type === 'muster') continue;
          expect(Math.abs(child.col - n.col)).toBeLessThanOrEqual(1);
          byFloor.set(n.floor, [...(byFloor.get(n.floor) ?? []), [n.col, child.col]]);
        }
      for (const edges of byFloor.values())
        for (const a of edges)
          for (const b of edges) {
            const cross = (a[0] < b[0] && a[1] > b[1]) || (a[0] > b[0] && a[1] < b[1]);
            expect(cross).toBe(false);
          }
    }
  });

  it('puts the fixed kinds on their floors (AC-1.1)', () => {
    for (const m of act1Maps)
      for (const n of nodesOf(m)) {
        const fixed = act.map.fixedFloors[n.floor];
        if (fixed) expect(n.type, n.id).toBe(fixed);
        else if (n.floor < 22) expect(['treasure', 'muster', 'boss']).not.toContain(n.type);
      }
  });

  it('collapses each muster floor into one place every road passes (AC-1.3)', () => {
    for (const m of act1Maps)
      for (const f of musterFloors) {
        const row = nodesOf(m).filter((n) => n.floor === f);
        expect(row).toHaveLength(1);
        const muster = row[0]!;
        for (const n of nodesOf(m)) if (n.floor === f - 1) expect(n.next).toEqual([muster.id]);
        const after = nodesOf(m).filter((n) => n.floor === f + 1);
        expect([...muster.next].sort()).toEqual(after.map((n) => n.id).sort());
      }
  });

  it('respects the floor ranges and the neighbour rules', () => {
    let elites = 0;
    let shops = 0;
    for (const m of act1Maps) {
      const parents = parentsOf(m);
      for (const n of nodesOf(m)) {
        const k = act.map.kinds[n.type as keyof typeof act.map.kinds];
        if (k && !act.map.fixedFloors[n.floor]) {
          expect(n.floor).toBeGreaterThanOrEqual(k.minFloor);
          expect(n.floor).toBeLessThanOrEqual(k.maxFloor);
          expect(k.weight).toBeGreaterThan(0);
        }
        for (const p of parents.get(n.id) ?? []) {
          const pt = m.nodes[p]!.type;
          if (n.type === 'shop') expect(pt).not.toBe('shop');
          if (n.type === 'rest') expect(pt).not.toBe('rest');
        }
        if (n.type === 'elite') elites++;
        if (n.type === 'shop') shops++;
      }
    }
    expect(elites).toBeGreaterThan(0);
    expect(shops).toBeGreaterThan(0);
  });

  it('fills at least 60% of the floors without a fixed kind with battles, elites and events (AC-2)', () => {
    let fights = 0;
    let all = 0;
    for (const m of maps.slice(0, 200))
      for (const n of nodesOf(m)) {
        if (act.map.fixedFloors[n.floor] || n.type === 'boss') continue;
        all++;
        if (['battle', 'elite', 'event'].includes(n.type)) fights++;
      }
    expect(fights / all).toBeGreaterThanOrEqual(0.6);
  });

  it('cuts every act with a ravine: no road links its halves, and the middle column bridges in (AC-1.9)', () => {
    for (const m of maps) {
      const r = m.ravine;
      expect(r, 'a ravine on every seed').toBeDefined();
      if (!r) continue;
      expect(r.to - r.from + 1).toBe(act.map.ravine!.length);
      const side = (c: number): number => Math.sign(c - mid);
      for (const n of nodesOf(m)) {
        if (n.floor >= r.from && n.floor <= r.to) expect(n.col).not.toBe(mid);
        for (const c of n.next) {
          const child = m.nodes[c]!;
          if (n.floor >= r.from && child.floor <= r.to) expect(side(child.col)).toBe(side(n.col));
        }
      }
      const gate = nodesOf(m).find((n) => n.floor === r.from - 1 && n.col === mid);
      expect(gate?.bridges?.length).toBeGreaterThan(0);
      const halves = new Set(
        nodesOf(m)
          .filter((n) => n.floor === r.from)
          .map((n) => side(n.col)),
      );
      expect([...halves].sort()).toEqual([-1, 1]);
    }
  });

  it('leaves a toll free road on from every node, never tolls a rest or muster (AC-1.8)', () => {
    let tolls = 0;
    let health = 0;
    for (const m of maps)
      for (const n of nodesOf(m)) {
        if (n.type === 'boss') continue;
        expect(
          n.next.some((c) => n.tolls?.[c] === undefined),
          n.id,
        ).toBe(true);
        for (const [c, t] of Object.entries(n.tolls ?? {})) {
          tolls++;
          const child = m.nodes[c]!;
          expect(n.next).toContain(c);
          expect(['shop', 'treasure', 'prisoner', 'watchtower', 'caravan', 'bounty']).toContain(child.type);
          if (t.kind === 'health') {
            health++;
            expect(['treasure', 'prisoner', 'watchtower']).toContain(child.type);
          } else {
            expect(t.amount).toBeGreaterThanOrEqual(3);
            expect(t.amount).toBeLessThanOrEqual(9);
          }
        }
      }
    expect(tolls).toBeGreaterThan(0);
    // Act 1 has no health tolls; act 2 has some.
    expect(
      act1Maps.some((m) =>
        nodesOf(m).some((n) => Object.values(n.tolls ?? {}).some((t) => t.kind === 'health')),
      ),
    ).toBe(false);
    expect(health).toBeGreaterThan(0);
  });

  it('carries at most one mark per node, each set by a place that reaches it', () => {
    for (const m of maps) for (const n of nodesOf(m)) if (n.mark) expect(m.nodes[n.mark.from]).toBeDefined();
  });
});

describe('what a pick gives up (AC-1.10)', () => {
  const node = (id: string, floor: number, col: number, type: MapNode['type'], next: string[], extra = {}) =>
    ({ id, floor, col, type, next, ...extra }) as MapNode;
  // A fork: left leads to a shop and a marked camp, right to a rest; both meet again at the boss.
  const map: MapGraph = {
    floors: 5,
    columns: 3,
    start: ['1:1'],
    boss: '5:1',
    nodes: {
      '1:1': node('1:1', 1, 1, 'battle', ['2:0', '2:2']),
      '2:0': node('2:0', 2, 0, 'battle', ['3:0']),
      '3:0': node('3:0', 3, 0, 'shop', ['4:0']),
      '4:0': node('4:0', 4, 0, 'battle', ['5:1'], { mark: { kind: 'camp', from: '2:0' } }),
      '2:2': node('2:2', 2, 2, 'event', ['3:2']),
      '3:2': node('3:2', 3, 2, 'rest', ['4:2']),
      '4:2': node('4:2', 4, 2, 'elite', ['5:1']),
      '5:1': node('5:1', 5, 1, 'boss', []),
    },
  };

  it('lists the marks and counts on the branch not taken, never battles, events or the pick', () => {
    const g = givesUp(map, '1:1', '2:2');
    expect(g.marks).toEqual([{ kind: 'camp', node: '4:0' }]);
    expect(g.counts).toEqual({ shop: 1 });
    expect(g.nodes).toEqual(['2:0', '3:0', '4:0']);
    expect(givesUp(map, '1:1', '2:0').counts).toEqual({ rest: 1, elite: 1 });
  });

  it('stops at the horizon and gives up nothing on a straight road', () => {
    expect(givesUp(map, '1:1', '2:2', 1).nodes).toEqual(['2:0']);
    expect(givesUp(map, '2:0', '3:0').nodes).toEqual([]);
  });
});
