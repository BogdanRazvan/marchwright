import { describe, expect, it } from 'vitest';
import { generateMap } from '../src/core/map/generate';
import type { MapGraph } from '../src/core/map/types';
import { createRng } from '../src/core/rng';
import { ctx } from './helpers';

const act = ctx.content.db.acts[0]!;
const maps: MapGraph[] = Array.from({ length: 400 }, (_, i) => generateMap(act, createRng(i + 1)));

function parentsOf(map: MapGraph): Map<string, string[]> {
  const p = new Map<string, string[]>();
  for (const n of Object.values(map.nodes)) for (const c of n.next) p.set(c, [...(p.get(c) ?? []), n.id]);
  return p;
}

describe('map generation', () => {
  it('is deterministic per seed', () => {
    expect(JSON.stringify(generateMap(act, createRng(5)))).toBe(
      JSON.stringify(generateMap(act, createRng(5))),
    );
  });

  it('has the configured shape and a single boss every top node links to', () => {
    for (const m of maps) {
      expect(m.floors).toBe(15);
      const bosses = Object.values(m.nodes).filter((n) => n.type === 'boss');
      expect(bosses).toHaveLength(1);
      expect(bosses[0]?.floor).toBe(15);
      for (const n of Object.values(m.nodes)) {
        expect(n.col).toBeGreaterThanOrEqual(0);
        expect(n.col).toBeLessThan(7);
        if (n.floor === 14) expect(n.next).toEqual([m.boss]);
      }
      expect(m.start.length).toBeGreaterThanOrEqual(2);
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
      for (const n of Object.values(m.nodes)) if (n.type !== 'boss') expect(n.next.length).toBeGreaterThan(0);
    }
  });

  it('only steps to the same or an adjacent column, without crossing edges', () => {
    for (const m of maps) {
      const byFloor = new Map<number, [number, number][]>();
      for (const n of Object.values(m.nodes)) {
        for (const c of n.next) {
          const child = m.nodes[c]!;
          expect(child.floor).toBe(n.floor + 1);
          if (child.type !== 'boss') {
            expect(Math.abs(child.col - n.col)).toBeLessThanOrEqual(1);
            byFloor.set(n.floor, [...(byFloor.get(n.floor) ?? []), [n.col, child.col]]);
          }
        }
      }
      for (const edges of byFloor.values())
        for (const a of edges)
          for (const b of edges) {
            const cross = (a[0] < b[0] && a[1] > b[1]) || (a[0] > b[0] && a[1] < b[1]);
            expect(cross).toBe(false);
          }
    }
  });

  it('respects the placement rules', () => {
    const { treasureFloor, minEliteRestFloor } = act.map;
    let elites = 0;
    let shops = 0;
    for (const m of maps) {
      const parents = parentsOf(m);
      for (const n of Object.values(m.nodes)) {
        if (n.floor === 1) expect(n.type).toBe('battle');
        if (n.floor === treasureFloor) expect(n.type).toBe('treasure');
        if (n.floor !== treasureFloor) expect(n.type).not.toBe('treasure');
        if (n.floor === 14) expect(n.type).toBe('rest');
        if (n.floor < minEliteRestFloor) expect(['elite', 'rest']).not.toContain(n.type);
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

  it('has battles as the most common node type', () => {
    const counts = new Map<string, number>();
    for (const m of maps)
      for (const n of Object.values(m.nodes)) counts.set(n.type, (counts.get(n.type) ?? 0) + 1);
    const battle = counts.get('battle') ?? 0;
    for (const [t, c] of counts) if (t !== 'battle') expect(battle).toBeGreaterThan(c);
  });
});
