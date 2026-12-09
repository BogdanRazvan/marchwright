import { describe, expect, it } from 'vitest';
import type { NodeId } from '../src/core/ids';
import type { MapNode } from '../src/core/map/types';
import { applyAction, newRun } from '../src/core/run/run';
import type { PlayerAction, RunState } from '../src/core/run/types';
import { ctx } from './helpers';

/** Spec 0106: a treasure chest rolls a rarity, then offers items of it or its gold pile. */

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

/** Open a treasure chest on floor 5 of a run with `seed`. */
function openChest(seed: number): RunState {
  const s0 = newRun(ctx, seed);
  const target = Object.values(s0.map.nodes).find((n) => n.floor === 5 && !n.branch)!;
  const parent = Object.values(s0.map.nodes).find((n) => n.next.includes(target.id))!;
  const nodes: Record<NodeId, MapNode> = { ...s0.map.nodes };
  const { tolls: _t, ...free } = parent;
  nodes[parent.id] = free;
  nodes[target.id] = { ...target, type: 'treasure' };
  const s: RunState = {
    ...s0,
    gold: 10,
    map: { ...s0.map, nodes },
    path: [parent.id],
    phase: { kind: 'map' },
  };
  return ok(s, { type: 'chooseNode', node: target.id });
}

const chest = (s: RunState) => {
  if (s.phase.kind !== 'treasure') throw new Error(`not a chest: ${s.phase.kind}`);
  return s.phase;
};

describe('the treasure chest (spec 0106)', () => {
  it('offers 3 distinct items of its rarity and the gold pile of that rarity', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const ph = chest(openChest(seed));
      const cfg = ctx.config.places.treasure;
      expect(ph.rarity).toBeGreaterThanOrEqual(1);
      expect(ph.rarity).toBeLessThanOrEqual(4);
      expect(ph.items).toHaveLength(cfg.choices);
      expect(new Set(ph.items).size).toBe(cfg.choices);
      for (const id of ph.items) expect(ctx.content.db.items[id]?.tier).toBe(ph.rarity);
      expect(ph.gold).toBe(cfg.gold[ph.rarity - 1]);
    }
  });

  it('rolls rarer chests less often', () => {
    const seen = [0, 0, 0, 0];
    for (let seed = 1; seed <= 400; seed++) seen[chest(openChest(seed)).rarity - 1]!++;
    expect(seen[0]!).toBeGreaterThan(seen[1]!);
    expect(seen[1]!).toBeGreaterThan(seen[2]!);
    expect(seen[2]!).toBeGreaterThan(seen[3]!);
  });

  it('gives the item picked', () => {
    const s = openChest(3);
    const id = chest(s).items[1]!;
    const after = ok(s, { type: 'pickItem', index: 1 });
    expect(after.inventory).toContain(id);
    expect(after.gold).toBe(10);
    expect(after.phase.kind).toBe('map');
  });

  it('pays the gold pile instead', () => {
    const s = openChest(3);
    const { gold } = chest(s);
    const after = ok(s, { type: 'takeTreasureGold' });
    expect(after.gold).toBe(10 + gold);
    expect(after.inventory).toEqual(s.inventory);
    expect(after.phase.kind).toBe('map');
  });

  it('refuses the gold pile away from a chest', () => {
    const s = { ...openChest(3), phase: { kind: 'map' as const } };
    expect(applyAction(ctx, s, { type: 'takeTreasureGold' }).ok).toBe(false);
  });
});
