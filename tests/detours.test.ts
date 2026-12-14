import { describe, expect, it } from 'vitest';
import { addDetours, detourId } from '../src/core/map/detours';
import { generateMap } from '../src/core/map/generate';
import { createRng } from '../src/core/rng';
import { applyAction, newRun } from '../src/core/run/run';
import { activeFloor, floorsWalked } from '../src/core/run/roster';
import type { RunState } from '../src/core/run/types';
import { createGameCtx } from '../src/content';
import { playRun } from '../src/tools/bot';

const ctx = createGameCtx();
const rules = ctx.config.detours;

describe('detours on the act map (spec 0096)', () => {
  const act = ctx.content.db.acts[0];
  if (!act) throw new Error('no act');
  const maps = Array.from({ length: 60 }, (_, seed) =>
    addDetours(
      act,
      generateMap(act, createRng(seed + 1), ctx.config.places.hoard.prizeWeights),
      createRng(seed + 1000),
      rules,
    ),
  );

  it('adds a few per act, at least 2 floors apart, on free middle floors', () => {
    let total = 0;
    for (const m of maps) {
      const ds = Object.values(m.nodes).filter((n) => n.type === 'detour');
      total += ds.length;
      expect(ds.length).toBeLessThanOrEqual(rules.perAct[1]);
      const floors = ds.map((d) => d.floor).sort((a, b) => a - b);
      for (let i = 1; i < floors.length; i++) expect(floors[i]! - floors[i - 1]!).toBeGreaterThanOrEqual(2);
      for (const d of ds) {
        expect(d.floor).toBeGreaterThanOrEqual(2);
        expect(d.floor + 1).toBeLessThanOrEqual(act.map.floors - 2);
        expect(act.map.fixedFloors[d.floor]).toBeUndefined();
        expect(act.map.fixedFloors[d.floor + 1]).toBeUndefined();
        expect(d.id).toBe(detourId(d.floor, d.col));
      }
    }
    // Most maps find room for their share.
    expect(total / maps.length).toBeGreaterThanOrEqual(rules.perAct[0] - 0.3);
  });

  it('is reached by one rough road with a health toll and leads on where its lane place leads', () => {
    for (const m of maps)
      for (const d of Object.values(m.nodes).filter((n) => n.type === 'detour')) {
        const parents = Object.values(m.nodes).filter((n) => n.next.includes(d.id));
        expect(parents).toHaveLength(1);
        const p = parents[0]!;
        expect(p.tolls?.[d.id]).toEqual({ kind: 'health', amount: rules.roughHealth });
        expect(Math.abs(p.col - d.col)).toBe(1);
        // The lane road on is free, and the detour leads to the same place.
        const lane = p.next.filter((c) => c !== d.id);
        expect(lane).toHaveLength(1);
        expect(p.tolls?.[lane[0]!]).toBeUndefined();
        expect(d.next).toEqual(lane);
        expect(m.nodes[lane[0]!]?.floor).toBe(d.floor + 1);
      }
  });
});

/** A run stood on the place a detour leaves from, with the detour among the next picks. */
function atDetour(): { s: RunState; detour: string } {
  for (let seed = 1; seed < 200; seed++) {
    const run = newRun(ctx, seed);
    const d = Object.values(run.map.nodes).find((n) => n.type === 'detour');
    if (!d) continue;
    const parent = Object.values(run.map.nodes).find((n) => n.next.includes(d.id));
    if (!parent) continue;
    // Stand on the parent, on the map, with gold and health to spare.
    const path: string[] = [];
    for (let f = parent.floor - 1, id = parent.id; f >= 0 && id; f--) {
      path.unshift(id);
      id = Object.values(run.map.nodes).find((n) => n.next.includes(id) && n.type !== 'detour')?.id ?? '';
    }
    return {
      s: { ...run, path, phase: { kind: 'map' }, health: 80, gold: 20, recruitRow: null },
      detour: d.id,
    };
  }
  throw new Error('no run with a detour');
}

describe('marching through a detour (spec 0096)', () => {
  it('pays the rough road, applies its event at once, and goes on to the lane', () => {
    const { s, detour } = atDetour();
    const before = floorsWalked(s);
    const r = applyAction(ctx, s, { type: 'chooseNode', node: detour });
    if (!r.ok) throw new Error(r.error);
    const ph = r.state.phase;
    if (ph.kind !== 'detour') throw new Error(`expected the detour, got ${ph.kind}`);
    const def = ctx.content.db.detours[ph.detour];
    expect(def).toBeDefined();
    // The road cost its health, then the event's own change on top.
    expect(r.state.health).toBe(80 - rules.roughHealth + ph.result.health);
    expect(r.state.gold).toBe(20 + ph.result.gold);
    expect(r.state.health).toBeGreaterThanOrEqual(1);
    // A detour is no floor.
    expect(floorsWalked(r.state)).toBe(before);
    const on = applyAction(ctx, r.state, { type: 'leaveNode' });
    if (!on.ok) throw new Error(on.error);
    expect(on.state.phase.kind).toBe('map');
    const next = r.state.map.nodes[detour]?.next[0];
    expect(next).toBeDefined();
    const go = applyAction(ctx, on.state, { type: 'chooseNode', node: next! });
    if (!go.ok) throw new Error(go.error);
    expect(floorsWalked(go.state)).toBe(before + 1);
    expect(activeFloor(go.state)).toBe(r.state.map.nodes[next!]!.floor);
  });

  it('rolls the same event for the same run and place', () => {
    const { s, detour } = atDetour();
    const a = applyAction(ctx, s, { type: 'chooseNode', node: detour });
    const b = applyAction(ctx, s, { type: 'chooseNode', node: detour });
    if (!a.ok || !b.ok) throw new Error('march failed');
    expect(a.state.phase).toEqual(b.state.phase);
  });

  it('every detour event applies: items and units it gives show in the result', () => {
    for (const def of Object.values(ctx.content.db.detours)) {
      const { s, detour } = atDetour();
      const db = { ...ctx.content.db, detours: { [def.id]: def } };
      const one = createGameCtx(db);
      const r = applyAction(one, s, { type: 'chooseNode', node: detour });
      if (!r.ok) throw new Error(r.error);
      const ph = r.state.phase;
      if (ph.kind !== 'detour') throw new Error('expected the detour');
      expect(ph.detour).toBe(def.id);
      const kinds = def.outcomes.map((o) => o.kind);
      if (kinds.includes('randomItem')) expect(ph.result.items.length).toBeGreaterThan(0);
      if (kinds.includes('gold')) expect(ph.result.gold).not.toBe(0);
    }
  });

  it('a recruit that completes a merge shows as joining, not as a unit lost', () => {
    const { s, detour } = atDetour();
    const def = {
      id: 'recruit',
      title: 'A recruit',
      story: '',
      good: true,
      outcomes: [{ kind: 'randomUnit', cost: 1 }],
    } as const;
    const one = createGameCtx({ ...ctx.content.db, detours: { recruit: def } });
    const first = applyAction(one, s, { type: 'chooseNode', node: detour });
    if (!first.ok || first.state.phase.kind !== 'detour') throw new Error('expected the detour');
    const unit = first.state.phase.result.units[0];
    expect(unit).toBeDefined();
    // The same run, already holding two copies of the unit the recruit turns out to be.
    const copies = [0, 1].map((k) => ({
      uid: s.nextUid + k,
      def: unit!,
      items: [],
      bonus: {},
      slot: { kind: 'bench' as const, index: 6 + k },
    }));
    const third = { ...s, units: [...s.units, ...copies], nextUid: s.nextUid + 2 };
    const r = applyAction(one, third, { type: 'chooseNode', node: detour });
    if (!r.ok) throw new Error(r.error);
    const ph = r.state.phase;
    if (ph.kind !== 'detour') throw new Error('expected the detour');
    expect(ph.result.units).toEqual([unit]);
    expect(ph.result.lostUnits).toEqual([]);
    if (!r.state.evolution) expect(ph.result.evolved?.length).toBe(1);
  });

  it('the bot plays runs to the end, and takes detours while healthy', () => {
    // Detours are rare (only while healthy): twenty runs, so one seed's luck does not decide it (ten took
    // none once the Living Library joined the pool, spec 0124).
    let taken = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const { final } = playRun(ctx, newRun(ctx, seed));
      expect(final.phase.kind).toBe('ended');
      taken += final.path.filter((id) => final.map.nodes[id]?.type === 'detour').length;
    }
    expect(taken).toBeGreaterThan(0);
  }, 120_000);
});
