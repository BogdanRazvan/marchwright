import { describe, expect, it } from 'vitest';
import {
  activeFloor,
  actFloorOffset,
  applyAction,
  availableNodes,
  generateMap,
  loadSave,
  newRun,
  serializeSave,
  shiftMap,
  teamSize,
  type RunState,
} from '../src/core';
import { createRng } from '../src/core/rng';
import { generateEnemies } from '../src/core/run/enemies';
import { createGameCtx } from '../src/content';
import { botStep } from '../src/tools/bot';

/** Spec 0014: the run goes on into act 2 after act 1's boss. */
const ctx = createGameCtx();
const [act1, act2] = ctx.content.db.acts;

/** Play the bot until the first act is cleared (searching seeds until one gets there). */
function clearedRun(): RunState {
  for (let seed = 1; seed <= 60; seed++) {
    let s = newRun(ctx, seed);
    for (let i = 0; i < 3000 && s.phase.kind !== 'ended' && s.phase.kind !== 'actCleared'; i++)
      s = botStep(ctx, s, { picks: [] });
    if (s.phase.kind === 'actCleared') return s;
  }
  throw new Error('no seed clears act 1');
}

const ok = (s: RunState, a: Parameters<typeof applyAction>[2]): RunState => {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe('acts', () => {
  it('has a second act with its own name and boss', () => {
    expect(act1?.name).toBeDefined();
    expect(act2?.name).not.toBe(act1?.name);
    expect(act2?.boss.unit).toBe('iron_shogun');
    expect(ctx.content.db.units.iron_shogun?.pool).toBe('enemy');
  });

  it("numbers act 2's floors after act 1's", () => {
    if (!act2) throw new Error('no act 2');
    const offset = actFloorOffset(ctx, 1);
    expect(offset).toBe(act1?.map.floors);
    const map = shiftMap(generateMap(act2, createRng(5), ctx.config.places.hoard.prizeWeights), offset);
    const floors = Object.values(map.nodes).map((n) => n.floor);
    expect(Math.min(...floors)).toBe(offset + 1);
    expect(Math.max(...floors)).toBe(offset + act2.map.floors);
    expect(map.firstFloor).toBe(offset + 1);
    expect(map.nodes[map.boss]?.floor).toBe(offset + act2.map.floors);
    for (const n of Object.values(map.nodes)) {
      expect(n.id).toBe(`${n.floor}:${n.col}`);
      for (const next of n.next) expect(map.nodes[next], `${n.id} -> ${next}`).toBeDefined();
    }
    for (const id of map.start) expect(map.nodes[id]?.floor).toBe(offset + 1);
  });

  it('marches on into act 2 with the same warband, gold and health', () => {
    const cleared = clearedRun();
    expect(cleared.phase).toEqual({ kind: 'actCleared', act: 0 });
    const s = ok(cleared, { type: 'leaveNode' });
    expect(s.act).toBe(1);
    expect(s.phase.kind).toBe('map');
    expect(s.path).toEqual([]);
    expect(s.map.firstFloor).toBe(actFloorOffset(ctx, 1) + 1);
    expect([s.units, s.inventory, s.gold, s.health]).toEqual([
      cleared.units,
      cleared.inventory,
      cleared.gold,
      cleared.health,
    ]);
    // Floors carry on: the board keeps the size it had at the end of act 1.
    expect(activeFloor(s)).toBe(actFloorOffset(ctx, 1) + 1);
    expect(teamSize(ctx, s)).toBeGreaterThanOrEqual(teamSize(ctx, cleared));
    expect(availableNodes(s.map, s.path)).toEqual(s.map.start);
  });

  it("budgets act 2's enemies by its own floor", () => {
    if (!act2) throw new Error('no act 2');
    const floor = actFloorOffset(ctx, 1) + 1;
    const node = { id: `${floor}:3`, floor, col: 3, type: 'battle' as const, next: [] };
    const units = ctx.content.db.units;
    for (let seed = 1; seed <= 10; seed++) {
      const team = generateEnemies(ctx, act2, node, createRng(seed));
      const value = team.reduce((n, u) => n + (units[u.def]?.cost ?? 0), 0);
      // Spent almost to the budget (the cheapest unit costs 1), well above act 1's first floor.
      expect(value).toBeGreaterThanOrEqual((act2.scaling.battleBudget[0] ?? 0) - 4);
      expect(value).toBeGreaterThan(act1?.scaling.battleBudget[0] ?? 0);
      expect(value).toBeLessThanOrEqual(act2.scaling.battleBudget[0] ?? 0);
    }
  });

  it('saves and loads a run in act 2', () => {
    const s = ok(clearedRun(), { type: 'leaveNode' });
    const loaded = loadSave(ctx, serializeSave(s, 0));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.run.act).toBe(1);
      expect(loaded.run.map).toEqual(s.map);
    }
    // And a save on the act cleared screen too.
    expect(loadSave(ctx, serializeSave(clearedRun(), 0)).ok).toBe(true);
  });
});
