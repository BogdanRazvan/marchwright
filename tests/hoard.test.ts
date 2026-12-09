import { describe, expect, it } from 'vitest';
import type { NodeId } from '../src/core/ids';
import type { HoardPrize, MapNode } from '../src/core/map/types';
import { eventChoices, hoardAtStake, hoardGold } from '../src/core/run/places';
import { teamSize } from '../src/core/run/roster';
import { applyAction, newRun } from '../src/core/run/run';
import type { OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { ctx } from './helpers';

/** Spec 0060 AC-10: the hoard at the end of a risky branch pays the prize rolled with the map. */

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

const unit = (uid: number, slot: OwnedUnit['slot']): OwnedUnit => ({
  uid,
  def: 't_frail',
  items: [],
  bonus: {},
  slot,
});

/** A run standing just before a lane place on floor 13, retyped as a hoard holding `prize`. */
function atHoard(
  prize: HoardPrize,
  units: OwnedUnit[] = [unit(1, { kind: 'board', x: 0, y: 6 })],
  s0: RunState = newRun(ctx, 11),
) {
  const target = Object.values(s0.map.nodes).find((n) => n.floor === 13 && !n.branch)!;
  const parent = Object.values(s0.map.nodes).find((n) => n.next.includes(target.id))!;
  const nodes: Record<NodeId, MapNode> = { ...s0.map.nodes };
  const { tolls: _t, ...free } = parent;
  nodes[parent.id] = free;
  nodes[target.id] = { ...target, type: 'hoard', prize };
  const s: RunState = {
    ...s0,
    units,
    nextUid: units.length + 1,
    recruitRow: null,
    gold: 10,
    map: { ...s0.map, nodes },
    path: [parent.id],
    phase: { kind: 'map' },
  };
  return { s: ok(s, { type: 'chooseNode', node: target.id }), node: target };
}

describe('the hoard (spec 0060)', () => {
  it('pays its gold, growing with the act floor', () => {
    const { s, node } = atHoard('gold');
    const gold = hoardGold(ctx, s, node.floor);
    expect(gold).toBe(Math.round(ctx.config.places.hoard.gold + ctx.config.places.hoard.goldPerFloor * 13));
    expect(s.phase.kind).toBe('event');
    const after = ok(s, { type: 'eventChoose', index: 0 });
    expect(after.gold).toBe(10 + gold);
    // The card showed the prize, so no result dialog: straight back to the map.
    expect(after.phase).toEqual({ kind: 'map' });
  });

  it('offers a pick of items of its tier, and gives the one picked', () => {
    const { s } = atHoard('item');
    const ph = s.phase.kind === 'event' ? s.phase : null;
    const items = ph?.rolled?.kind === 'hoard' ? ph.rolled.items : undefined;
    expect(items).toHaveLength(ctx.config.places.hoard.itemChoices);
    for (const id of items!) expect(ctx.content.db.items[id]?.tier).toBe(ctx.config.places.hoard.itemTier);
    expect(eventChoices(ctx, s, ph!)).toHaveLength(items!.length);
    const after = ok(s, { type: 'eventChoose', index: 1 });
    expect(after.inventory).toContain(items![1]);
    expect(after.phase).toEqual({ kind: 'map' });
  });

  it('frees a unit into the warband', () => {
    const { s } = atHoard('unit');
    const ph = s.phase.kind === 'event' ? s.phase : null;
    const freed = ph?.rolled?.kind === 'hoard' ? ph.rolled.unit : undefined;
    expect(freed).toBeDefined();
    expect(ctx.content.db.units[freed!]?.rarity).toBe(ctx.config.places.hoard.unitRarity);
    const after = ok(s, { type: 'eventChoose', index: 0 });
    expect(after.units.map((u) => u.def)).toContain(freed);
    expect(after.phase).toEqual({ kind: 'map' });
  });

  it('pays the unit’s worth when the warband is full', () => {
    const probe = atHoard('gold').s;
    const board = teamSize(ctx, probe);
    const full = [
      ...Array.from({ length: board }, (_, i) =>
        unit(i + 1, { kind: 'board', x: i % 8, y: 6 + Math.floor(i / 8) }),
      ),
      ...Array.from({ length: ctx.config.run.benchSize }, (_, i) =>
        unit(board + i + 1, { kind: 'bench', index: i }),
      ),
    ];
    const { s } = atHoard('unit', full);
    const ph = s.phase.kind === 'event' ? s.phase : null;
    const freed = ph?.rolled?.kind === 'hoard' ? ph.rolled.unit! : '';
    const worth = (ctx.content.db.units[freed]?.cost ?? 1) * ctx.config.units.goldPerCost;
    const choices = eventChoices(ctx, s, ph!);
    expect(choices).toHaveLength(1);
    expect(choices[0]!.outcomes).toEqual([{ kind: 'gold', amount: worth }]);
    const after = ok(s, { type: 'eventChoose', index: 0 });
    expect(after.gold).toBe(10 + worth);
    expect(after.phase).toEqual({ kind: 'map' });
  });

  it('holds nothing once a fight on its detour was lost (spec 0107)', () => {
    const s0 = newRun(ctx, 11);
    const target = Object.values(s0.map.nodes).find((n) => n.floor === 13 && !n.branch)!;
    const lost = {
      ...s0,
      map: { ...s0.map, nodes: { ...s0.map.nodes, [target.id]: { ...target, lost: true as const } } },
    };
    const { s } = atHoard('gold', undefined, lost);
    const ph = s.phase.kind === 'event' ? s.phase : null;
    expect(ph?.rolled).toEqual({ kind: 'hoard', lost: true });
    const choices = eventChoices(ctx, s, ph!);
    expect(choices).toHaveLength(1);
    expect(choices[0]!.outcomes).toEqual([]);
    const after = ok(s, { type: 'eventChoose', index: 0 });
    expect(after.gold).toBe(10);
    // Nothing to report, so no result dialog: straight back to the map.
    expect(after.phase).toEqual({ kind: 'map' });
  });

  it('is lost when a fight on its risky detour is lost (spec 0107)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s0 = newRun(ctx, seed);
      const nodes = Object.values(s0.map.nodes);
      const hoard = nodes.find((n) => n.type === 'hoard' && n.branch);
      if (!hoard) continue;
      const first = nodes
        .filter((n) => n.branch?.id === hoard.branch!.id && n.id !== hoard.id)
        .sort((a, b) => a.floor - b.floor)[0];
      if (!first || (first.type !== 'elite' && first.type !== 'battle')) continue;
      const parent = nodes.find((n) => n.next.includes(first.id))!;
      const { tolls: _t, ...free } = parent;
      const s: RunState = {
        ...s0,
        units: [unit(1, { kind: 'board', x: 0, y: 6 })],
        nextUid: 2,
        recruitRow: null,
        map: { ...s0.map, nodes: { ...s0.map.nodes, [parent.id]: free } },
        path: [parent.id],
        phase: { kind: 'map' },
      };
      let st = ok(s, { type: 'chooseNode', node: first.id });
      st = ok(st, { type: 'startBattle', seed: 1 });
      if (st.phase.kind !== 'battle' || st.phase.won) continue;
      st = ok(st, { type: 'finishBattle' });
      expect(st.map.nodes[hoard.id]?.lost).toBe(true);
      return;
    }
    throw new Error('no seed had a lost fight at the start of a risky detour');
  });

  it('says when a fight puts the hoard at stake (spec 0107)', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = newRun(ctx, seed);
      const nodes = Object.values(s.map.nodes);
      const hoard = nodes.find((n) => n.type === 'hoard' && n.branch);
      const on = hoard && nodes.find((n) => n.branch?.id === hoard.branch!.id && n.id !== hoard.id);
      if (!hoard || !on) continue;
      expect(hoardAtStake(s, on.id)).toBe(true);
      const lane = nodes.find((n) => !n.branch && n.type === 'battle')!;
      expect(hoardAtStake(s, lane.id)).toBe(false);
      const lost = {
        ...s,
        map: { ...s.map, nodes: { ...s.map.nodes, [hoard.id]: { ...hoard, lost: true as const } } },
      };
      expect(hoardAtStake(lost, on.id)).toBe(false);
      return;
    }
    throw new Error('no seed had a risky detour');
  });
});
