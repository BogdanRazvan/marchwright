import { describe, expect, it } from 'vitest';
import { maxBoard, musterSlotsBefore } from '../src/core/run/acts';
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

describe('board slots (spec 0059 step 2)', () => {
  it('reaches at most 13: 7 from floors, 2 bought, 4 from musters (AC-1.5)', () => {
    expect(maxBoard(ctx)).toBe(13);
    expect(ctx.config.run.extraSlotPrices).toEqual([6, 10]);
  });

  it('lets enemies field the muster slots every route has by then, never the bought ones (AC-1.6)', () => {
    expect([7, 8, 17, 18, 23, 29, 30, 39, 40].map((f) => musterSlotsBefore(ctx, f))).toEqual([
      0, 1, 1, 2, 2, 2, 3, 3, 4,
    ]);
    const act1 = ctx.content.db.acts[0]!;
    const late: MapNode = { id: '20:3', floor: 20, col: 3, type: 'battle', next: [] };
    let most = 0;
    for (let seed = 1; seed <= 40; seed++)
      most = Math.max(most, generateEnemies(ctx, act1, late, createRng(seed)).length);
    expect(most).toBeLessThanOrEqual(teamSizeAt(ctx, 20) + 2);
  });
});

describe('muster battles (AC-1.3)', () => {
  /** A run standing on the floor before act 1's first muster, with one unit. */
  const beforeMuster = (): { s: RunState; muster: string } => {
    const s0 = newRun(ctx, 7);
    const muster = Object.values(s0.map.nodes).find((n) => n.type === 'muster')!;
    const prev = Object.values(s0.map.nodes).find((n) => n.next.includes(muster.id))!;
    const s: RunState = {
      ...s0,
      phase: { kind: 'map' },
      path: [s0.map.start[0]!, prev.id],
      units: [{ uid: 1, def: 'squire', items: [], bonus: {}, slot: { kind: 'board', x: 3, y: 6 } }],
      nextUid: 2,
      recruitRow: null,
    };
    return { s, muster: muster.id };
  };

  it('a lost muster battle still adds the slot', () => {
    const start = beforeMuster();
    const muster = start.muster;
    let s = start.s;
    s = ok(s, { type: 'chooseNode', node: muster });
    if (s.phase.kind !== 'prepare') throw new Error('expected the prepare screen');
    expect(s.phase.context).toBe('muster');
    // Make the enemy overwhelming so we lose.
    s = {
      ...s,
      phase: {
        ...s.phase,
        enemy: s.phase.enemy.map((e) => ({ ...e, items: ['titan_heart', 'giantslayer'] })),
      },
    };
    s = ok(s, { type: 'startBattle' });
    expect(s.phase.kind === 'battle' && s.phase.won).toBe(false);
    s = ok(s, { type: 'finishBattle' });
    expect(s.musterSlots).toBe(1);
    expect(s.phase.kind).toBe('map');
    // The slot counts on the board: natural size + bought + muster.
    expect(teamSize(ctx, s)).toBe(teamSizeAt(ctx, activeFloor(s)) + 1);
  });

  it('a full bot run fights both musters of each act it clears and never fields more than 13', () => {
    for (const seed of [1, 2, 3]) {
      let s = newRun(ctx, seed);
      const log = { picks: [] as string[] };
      for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
        s = botStep(ctx, s, log);
        expect(s.units.filter((u) => u.slot.kind === 'board').length).toBeLessThanOrEqual(13);
        expect(teamSize(ctx, s)).toBeLessThanOrEqual(13);
      }
      const passed = musterSlotsBefore(ctx, (s.map.nodes[s.path[s.path.length - 1]!]?.floor ?? 0) + 1);
      expect(s.musterSlots).toBe(passed);
    }
  });
});

describe('toll roads (AC-1.7)', () => {
  const tolled = (
    kind: 'gold' | 'health',
    amount: number,
    patch: Partial<RunState>,
  ): { s: RunState; to: string } => {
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

  it('charges a gold toll, or refuses without the gold', () => {
    const { s, to } = tolled('gold', 5, { gold: 4 });
    const r = applyAction(ctx, s, { type: 'chooseNode', node: to });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/5 gold/);
    expect(ok({ ...s, gold: 9 }, { type: 'chooseNode', node: to }).gold).toBeLessThanOrEqual(4);
  });
});
