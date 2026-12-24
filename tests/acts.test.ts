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
const [act1, act2, act3] = ctx.content.db.acts;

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
    expect(act2?.bosses.map((b) => b.unit)).toContain('iron_shogun');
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
      // Spent mostly (evolutions step in costs of 3 or more and the team is capped at 7; the rest
      // becomes stats), well above act 1's first floor.
      expect(value).toBeGreaterThanOrEqual((act2.scaling.battleBudget[0] ?? 0) * 0.8);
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

/** Spec 0118: a third act, the Frozen North, after the Eastern Road. */
describe('act 3', () => {
  const units = ctx.content.db.units;
  /** A run marched into act 3: act 1 cleared by the bot, act 2 marked cleared. */
  const intoAct3 = (): { before: RunState; s: RunState } => {
    const inAct2 = ok(clearedRun(), { type: 'leaveNode' });
    const before: RunState = { ...inAct2, phase: { kind: 'actCleared', act: 1 } };
    return { before, s: ok(before, { type: 'leaveNode' }) };
  };

  it('follows act 2 with its own name, boss and arenas', () => {
    if (!act3) throw new Error('no act 3');
    expect(ctx.content.db.acts).toHaveLength(3);
    expect(new Set([act1?.name, act2?.name, act3.name]).size).toBe(3);
    expect(act3.bosses[0]?.unit).toBe('frost_jarl');
    const boss = units.frost_jarl;
    expect(boss?.pool).toBe('enemy');
    expect(boss?.faction).toBe('northmen');
    // The hardest boss so far.
    expect(boss?.stats.maxHp).toBeGreaterThan(units.iron_shogun?.stats.maxHp ?? 0);
    for (const id of act3.bosses[0]!.escort) expect(units[id], id).toBeDefined();
    expect(act3.arenas).toHaveLength(3);
  });

  it('fights the northern factions: Northmen, Orc Warbands and the Legion, all recruitable units', () => {
    if (!act3) throw new Error('no act 3');
    for (const id of [...act3.enemyPool, ...act3.elitePool]) {
      const u = units[id];
      expect(u, id).toBeDefined();
      expect(['northmen', 'orcs', 'legion'], id).toContain(u?.faction);
      expect(u?.pool, id).toBe('player');
      expect(u?.unlocked, id).toBe(true);
    }
    for (const id of act3.enemyPool) expect(units[id]?.cost, id).toBeLessThanOrEqual(2);
    for (const id of act3.elitePool) expect(units[id]?.cost, id).toBeLessThanOrEqual(4);
    // Every faction shows up in the ordinary fights.
    const factions = new Set(act3.enemyPool.map((id) => units[id]?.faction));
    expect(factions.size).toBe(3);
  });

  it('has one entry per floor in every scaling table, and starts harder than act 2 did', () => {
    if (!act3 || !act2) throw new Error('no act 3');
    const n = act3.map.floors;
    expect(act3.scaling.battleBudget).toHaveLength(n);
    expect(act3.scaling.enemyStatMult).toHaveLength(n);
    expect(act3.scaling.battleBudget[n - 1]).toBe(0);
    // A new act eases in below the last one's end, but well above its start.
    expect(act3.scaling.battleBudget[0]).toBeGreaterThan(act2.scaling.battleBudget[0] ?? 0);
    // Budgets never fall from one ordinary floor to the next.
    for (let i = 1; i < n - 1; i++)
      expect(act3.scaling.battleBudget[i]).toBeGreaterThanOrEqual(act3.scaling.battleBudget[i - 1] ?? 0);
    expect(act3.scaling.enemyStatMult[0]).toBeGreaterThan(act2.scaling.enemyStatMult[0] ?? 0);
  });

  it("numbers act 3's floors after act 2's", () => {
    if (!act3) throw new Error('no act 3');
    const offset = actFloorOffset(ctx, 2);
    expect(offset).toBe((act1?.map.floors ?? 0) + (act2?.map.floors ?? 0));
    const map = shiftMap(generateMap(act3, createRng(9), ctx.config.places.hoard.prizeWeights), offset);
    const floors = Object.values(map.nodes).map((n) => n.floor);
    expect(Math.min(...floors)).toBe(offset + 1);
    expect(Math.max(...floors)).toBe(offset + act3.map.floors);
    expect(map.nodes[map.boss]?.floor).toBe(offset + act3.map.floors);
    expect(map.nodes[map.boss]?.type).toBe('boss');
  });

  it('marches on into act 3 with the same warband, gold and health', () => {
    const { before, s } = intoAct3();
    expect(s.act).toBe(2);
    expect(s.phase.kind).toBe('map');
    expect(s.path).toEqual([]);
    expect(s.map.firstFloor).toBe(actFloorOffset(ctx, 2) + 1);
    expect([s.units, s.inventory, s.gold, s.health]).toEqual([
      before.units,
      before.inventory,
      before.gold,
      before.health,
    ]);
    expect(availableNodes(s.map, s.path)).toEqual(s.map.start);
  });

  it("budgets act 3's enemies by its own floor, past act 2's first", () => {
    if (!act3 || !act2) throw new Error('no act 3');
    const floor = actFloorOffset(ctx, 2) + 1;
    const node = { id: `${floor}:3`, floor, col: 3, type: 'battle' as const, next: [] };
    for (let seed = 1; seed <= 10; seed++) {
      const team = generateEnemies(ctx, act3, node, createRng(seed));
      const value = team.reduce((n, u) => n + (units[u.def]?.cost ?? 0), 0);
      expect(value).toBeLessThanOrEqual(act3.scaling.battleBudget[0] ?? 0);
      expect(value).toBeGreaterThan(act2.scaling.battleBudget[0] ?? 0);
      // Only the act's own pool, evolved or not.
      for (const u of team) expect(['northmen', 'orcs', 'legion'], u.def).toContain(units[u.def]?.faction);
    }
  });

  it('sends the Frost Jarl and his escort to the last floor', () => {
    if (!act3) throw new Error('no act 3');
    const floor = actFloorOffset(ctx, 2) + act3.map.floors;
    const node = { id: `${floor}:3`, floor, col: 3, type: 'boss' as const, next: [] };
    const team = generateEnemies(ctx, act3, node, createRng(1));
    const ids = team.map((u) => u.def);
    expect(ids).toContain('frost_jarl');
    for (const id of act3.bosses[0]!.escort) expect(ids).toContain(id);
  });

  it('saves and loads a run in act 3, and no act follows it', () => {
    const { s } = intoAct3();
    const loaded = loadSave(ctx, serializeSave(s, 0));
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.run.act).toBe(2);
      expect(loaded.run.map).toEqual(s.map);
    }
    expect(ctx.content.db.acts[3]).toBeUndefined();
    // A save claiming act 3 was cleared (with nothing after it) is refused.
    const bad = { ...s, phase: { kind: 'actCleared' as const, act: 2 } };
    expect(loadSave(ctx, serializeSave(bad, 0)).ok).toBe(false);
  });
});
