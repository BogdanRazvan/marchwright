import { describe, expect, it } from 'vitest';
import { innFloors, maxBoard } from '../src/core/run/acts';
import { generateEnemies } from '../src/core/run/enemies';
import { activeFloor, teamSize, teamSizeAt } from '../src/core/run/roster';
import { applyAction, newRun } from '../src/core/run/run';
import type { PlayerAction, RunState } from '../src/core/run/types';
import type { MapNode } from '../src/core/map/types';
import { createRng } from '../src/core/rng';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';

function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

describe('board slots (spec 0059 step 2, spec 0099)', () => {
  it('reaches at most 13: 7 from floors, 2 bought, 4 from inns', () => {
    expect(innFloors(ctx.content.db.acts)).toEqual([7, 9, 22, 24]);
    expect(maxBoard(ctx)).toBe(13);
    expect(ctx.config.run.extraSlotPrices).toEqual([6, 10]);
  });

  it('lets enemies field the natural size and a few more, never as many as you can', () => {
    const act1 = ctx.content.db.acts[0]!;
    const late: MapNode = { id: '20:3', floor: 20, col: 3, type: 'battle', next: [] };
    let most = 0;
    for (let seed = 1; seed <= 40; seed++)
      most = Math.max(most, generateEnemies(ctx, act1, late, createRng(seed)).length);
    expect(most).toBeLessThanOrEqual(teamSizeAt(ctx, 20) + 2);
    for (const act of ctx.content.db.acts)
      for (const extra of act.scaling.extraUnits)
        expect(ctx.config.run.teamSize.max + extra).toBeLessThan(maxBoard(ctx));
  });
});

describe('the inn (spec 0099)', () => {
  const inn = ctx.config.places.inn;
  /** A run standing at act 1's first inn, with one unit. */
  const atInn = (patch: Partial<RunState> = {}): RunState => {
    const s0 = newRun(ctx, 7);
    const node = Object.values(s0.map.nodes).find((n) => n.type === 'inn')!;
    const prev = Object.values(s0.map.nodes).find((n) => n.next.includes(node.id))!;
    const s: RunState = {
      ...s0,
      phase: { kind: 'map' },
      path: [s0.map.start[0]!, prev.id],
      units: [{ uid: 1, def: 'squire', items: [], bonus: {}, slot: { kind: 'board', x: 3, y: 6 } }],
      nextUid: 2,
      recruitRow: null,
      gold: 40,
      health: 64,
      ...patch,
    };
    return ok(s, { type: 'chooseNode', node: node.id });
  };

  it('opens with no fight: 2 units, 2 components, 1 tier 2 item and a board slot (AC-1, AC-2)', () => {
    const s = atInn();
    if (s.phase.kind !== 'inn') throw new Error('expected the inn');
    const units = s.phase.offers.filter((o) => o.kind === 'unit');
    const items = s.phase.offers.filter((o) => o.kind === 'item');
    expect(units).toHaveLength(inn.units);
    for (const o of units)
      expect(o.price).toBe(ctx.content.db.units[o.id]!.cost * ctx.config.units.goldPerCost);
    expect(items.map((o) => ctx.content.db.items[o.id]!.tier)).toEqual([1, 1, 2]);
    expect(items.map((o) => o.price)).toEqual([inn.componentPrice, inn.componentPrice, inn.itemPrice]);
    expect(s.phase.slot).toEqual({ price: inn.slotPrice, sold: false });
  });

  it('sells hot meals again and again, several at once, up to full health and no further (AC-3)', () => {
    let s = atInn();
    s = ok(s, { type: 'innEat', meals: 1 });
    expect(s.health).toBe(64 + inn.meal.heal);
    expect(s.gold).toBe(40 - inn.meal.price);
    s = ok(s, { type: 'innEat', meals: 2 });
    expect(s.health).toBe(64 + 3 * inn.meal.heal);
    // 94 health: one more meal fills it, a second would be wasted.
    expect(applyAction(ctx, s, { type: 'innEat', meals: 2 }).ok).toBe(false);
    s = ok(s, { type: 'innEat', meals: 1 });
    expect(s.health).toBe(ctx.config.run.health);
    expect(applyAction(ctx, s, { type: 'innEat', meals: 1 }).ok).toBe(false);
    expect(s.gold).toBe(40 - 4 * inn.meal.price);
  });

  it('refuses meals it cannot pay for', () => {
    const s = atInn({ gold: inn.meal.price - 1 });
    const r = applyAction(ctx, s, { type: 'innEat', meals: 1 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/gold/);
  });

  it('sells one board slot that lasts the run (AC-4)', () => {
    let s = atInn();
    const before = teamSize(ctx, s);
    s = ok(s, { type: 'innSlot' });
    expect(s.innSlots).toBe(1);
    expect(s.gold).toBe(40 - inn.slotPrice);
    expect(teamSize(ctx, s)).toBe(before + 1);
    expect(teamSize(ctx, s)).toBe(teamSizeAt(ctx, activeFloor(s)) + 1);
    expect(applyAction(ctx, s, { type: 'innSlot' }).ok).toBe(false);
    s = ok(s, { type: 'leaveNode' });
    expect(s.phase.kind).toBe('map');
    expect(s.innSlots).toBe(1);
  });

  it('hires a unit onto your line and puts an item in your items (AC-6)', () => {
    let s = atInn();
    if (s.phase.kind !== 'inn') throw new Error('expected the inn');
    const unitAt = s.phase.offers.findIndex((o) => o.kind === 'unit');
    const itemAt = s.phase.offers.findIndex((o) => o.kind === 'item');
    const unit = s.phase.offers[unitAt]!;
    const item = s.phase.offers[itemAt]!;
    s = ok(s, { type: 'innBuy', index: unitAt });
    s = ok(s, { type: 'innBuy', index: itemAt });
    expect(s.units.map((u) => u.def)).toContain(unit.id);
    expect(s.inventory).toContain(item.id);
    expect(s.gold).toBe(40 - unit.price - item.price);
    expect(applyAction(ctx, s, { type: 'innBuy', index: unitAt }).ok).toBe(false);
  });

  it(
    'a full bot run passes every inn of each act it clears and never fields more than 13',
    { timeout: 30_000 },
    () => {
      for (const seed of [1, 2, 3]) {
        let s = newRun(ctx, seed);
        const log = { picks: [] as string[] };
        let inns = 0;
        for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
          const was: string = s.phase.kind;
          s = botStep(ctx, s, log);
          if (was !== 'inn' && s.phase.kind === 'inn') inns++;
          expect(s.units.filter((u) => u.slot.kind === 'board').length).toBeLessThanOrEqual(13);
          expect(teamSize(ctx, s)).toBeLessThanOrEqual(13);
        }
        const reached = s.map.nodes[s.path[s.path.length - 1]!]?.floor ?? 0;
        expect(inns).toBe(innFloors(ctx.content.db.acts).filter((f) => f <= reached).length);
        expect(s.innSlots).toBeLessThanOrEqual(inns);
      }
    },
  );
});

describe('toll roads (AC-1.7)', () => {
  const tolled = (kind: 'health', amount: number, patch: Partial<RunState>): { s: RunState; to: string } => {
    const s0 = newRun(ctx, 7);
    const from = s0.map.start[0]!;
    const to = s0.map.nodes[from]!.next[0]!;
    const map = {
      ...s0.map,
      nodes: { ...s0.map.nodes, [from]: { ...s0.map.nodes[from]!, tolls: { [to]: { kind, amount } } } },
    };
    return {
      s: { ...s0, map, phase: { kind: 'map' }, path: [from], recruitRow: null, ...patch },
      to,
    };
  };

  it('refuses a health toll that would take the last of your health, with the reason', () => {
    const { s, to } = tolled('health', 10, { health: 10 });
    const r = applyAction(ctx, s, { type: 'chooseNode', node: to });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/last of your health/);
    expect(ok({ ...s, health: 11 }, { type: 'chooseNode', node: to }).health).toBe(1);
  });
});
