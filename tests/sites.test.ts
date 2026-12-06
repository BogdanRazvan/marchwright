import { describe, expect, it } from 'vitest';
import { generateMap, shiftMap } from '../src/core/map/generate';
import { actNodes, addSites, lastFreeFloor } from '../src/core/map/sites';
import type { MapGraph, MapNode } from '../src/core/map/types';
import { createRng } from '../src/core/rng';
import { siteRng } from '../src/core/run/run';
import { ctx } from './helpers';

// Spec 0071: excursion gates and their sites, rolled after the act map on their own rng.
const acts = ctx.content.db.acts;
const SEEDS = 500;
const weights = ctx.config.places.hoard.prizeWeights;
let short = 0;
const runs = acts.flatMap((a, act) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const base = generateMap(a, createRng(i + 1), weights);
    return { act: a, base, map: addSites(a, base, siteRng(i + 1, act), () => short++) };
  }),
);
const gatesOf = (m: MapGraph): MapNode[] => actNodes(m).filter((n) => n.type === 'excursion');
const sitePlaces = (m: MapGraph, gate: string): MapNode[] =>
  Object.values(m.nodes).filter((n) => n.site?.gate === gate);

describe('excursion gates (spec 0071 AC-1, AC-2)', () => {
  it('leaves the act layout as it was, adding only the gates and their spurs', () => {
    for (const { base, map } of runs) {
      for (const n of Object.values(base.nodes)) {
        const now = map.nodes[n.id]!;
        expect(now.type).toBe(n.type);
        expect(now.next.filter((c) => map.nodes[c]?.type !== 'excursion')).toEqual(n.next);
      }
      expect(actNodes(map).length).toBe(Object.keys(base.nodes).length + gatesOf(map).length);
    }
  });

  it('puts 1 or 2 gates in each act, or fewer when nothing fits', () => {
    let fewer = 0;
    for (const { map } of runs) {
      const n = gatesOf(map).length;
      expect(n).toBeLessThanOrEqual(2);
      if (n < 1) fewer++;
    }
    // Recorded rate of acts with no gate (spec 0071 AC-2).
    expect(fewer).toBe(short);
    expect(fewer / runs.length).toBeLessThan(0.01);
  });

  it('hangs each gate off a lane place one floor back, beside it, with no road out and no toll', () => {
    for (const { act, map } of runs) {
      const { floors, fixedFloors } = act.map;
      const lanes = new Set<number>();
      for (const g of gatesOf(map)) {
        expect(g.next).toEqual([]);
        const parents = actNodes(map).filter((n) => n.next.includes(g.id));
        expect(parents.length).toBe(1);
        const p = parents[0]!;
        expect(p.lane).toBeDefined();
        expect(p.branch).toBeUndefined();
        expect(p.floor).toBe(g.floor - 1);
        expect(Math.abs(p.col - g.col)).toBe(1);
        expect(p.floor).toBeGreaterThanOrEqual(2);
        expect(p.floor).toBeLessThanOrEqual(floors - 2);
        expect(fixedFloors[p.floor]).toBeUndefined();
        expect(p.tolls?.[g.id]).toBeUndefined();
        expect(lanes.has(p.lane!)).toBe(false);
        lanes.add(p.lane!);
        expect(g.floor + map.sites![g.id]!.depth).toBeLessThanOrEqual(lastFreeFloor(act));
      }
    }
  });

  it('never makes two roads cross (spec 0060 AC-6 still holds)', () => {
    for (const { map } of runs) {
      const roads = actNodes(map).flatMap((n) =>
        n.next.map((c) => [n.floor, n.col, map.nodes[c]!.col] as const),
      );
      let crossed = 0;
      for (const a of roads)
        for (const b of roads) if (a[0] === b[0] && (a[1] - b[1]) * (a[2] - b[2]) < 0) crossed++;
      expect(crossed).toBe(0);
    }
  });
});

describe('sites (spec 0071 AC-3, AC-4, AC-5)', () => {
  it('builds a small map of 2 to 4 depths, 1 to 3 places each, a single elite lord at the end', () => {
    const themes = new Set<string>();
    for (const { act, map } of runs) {
      const def = act.map.sites!;
      for (const g of gatesOf(map)) {
        const site = map.sites![g.id]!;
        themes.add(site.theme);
        const theme = def.themes.find((t) => t.id === site.theme)!;
        expect(theme.names).toContain(site.name);
        expect(site.depth).toBeGreaterThanOrEqual(2);
        expect(site.depth).toBeLessThanOrEqual(4);
        const places = sitePlaces(map, g.id);
        for (let d = 1; d <= site.depth; d++) {
          const at = places.filter((n) => n.site!.depth === d);
          expect(at.length).toBeGreaterThanOrEqual(1);
          expect(at.length).toBeLessThanOrEqual(d === site.depth ? 1 : 3);
        }
        const lord = map.nodes[site.last]!;
        expect(lord.type).toBe('elite');
        expect(lord.site!.depth).toBe(site.depth);
        expect(site.first.map((id) => map.nodes[id]!.site!.depth)).toEqual(site.first.map(() => 1));
        for (const n of places) {
          expect(n.floor).toBe(g.floor + n.site!.depth);
          expect(n.id.startsWith('s')).toBe(true);
          expect(n.mark).toBeUndefined();
          if (n.id !== site.last) {
            expect(['battle', 'elite', 'event', 'rest', 'treasure']).toContain(n.type);
            expect(Object.keys(theme.kinds)).toContain(n.type);
            expect(n.next.length).toBeGreaterThanOrEqual(1);
            expect(n.next.length).toBeLessThanOrEqual(2);
          } else expect(n.next).toEqual([]);
          for (const c of n.next) {
            const to = map.nodes[c]!;
            expect(to.site!.depth).toBe(n.site!.depth + 1);
            expect(Math.abs(to.col - n.col)).toBeLessThanOrEqual(1);
          }
        }
        // Everything reachable from depth 1, and everything reaches the lord.
        const seen = new Set<string>();
        const todo = [...site.first];
        while (todo.length) {
          const id = todo.pop()!;
          if (seen.has(id)) continue;
          seen.add(id);
          todo.push(...map.nodes[id]!.next);
        }
        expect(seen.size).toBe(places.length);
        for (const n of places) {
          let cur = n;
          while (cur.next.length) cur = map.nodes[cur.next[0]!]!;
          expect(cur.id).toBe(site.last);
        }
        // No two roads inside cross.
        const roads = places.flatMap((n) =>
          n.next.map((c) => [n.site!.depth, n.col, map.nodes[c]!.col] as const),
        );
        for (const a of roads)
          for (const b of roads)
            if (a[0] === b[0]) expect((a[1] - b[1]) * (a[2] - b[2])).toBeGreaterThanOrEqual(0);
      }
    }
    expect([...themes].sort()).toEqual(['barrow', 'castle', 'expedition']);
  });

  it('keeps no act road into a site and no act mark on a site place', () => {
    for (const { map } of runs) {
      for (const n of actNodes(map)) {
        for (const c of n.next) expect(map.nodes[c]!.site).toBeUndefined();
        if (n.mark) expect(map.nodes[n.mark.from]!.site).toBeUndefined();
      }
    }
  });

  it('moves sites with their gates when act 2 is shifted', () => {
    const { map } = runs[SEEDS]!;
    const moved = shiftMap(map, 22);
    for (const [gate, site] of Object.entries(moved.sites ?? {})) {
      expect(moved.nodes[gate]!.type).toBe('excursion');
      expect(moved.nodes[site.last]!.site!.gate).toBe(gate);
      for (const id of site.first) expect(moved.nodes[id]!.site!.gate).toBe(gate);
      for (const n of Object.values(moved.nodes).filter((x) => x.site?.gate === gate))
        for (const c of n.next) expect(moved.nodes[c]).toBeDefined();
    }
    expect(Object.keys(moved.nodes).length).toBe(Object.keys(map.nodes).length);
  });
});
