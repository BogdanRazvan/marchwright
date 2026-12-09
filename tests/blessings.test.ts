import { describe, expect, it } from 'vitest';
import type { Draft } from '../src/core/run/draft';
import { battleBonus, bless, wearBlessings } from '../src/core/run/places';
import { applyAction, newRun } from '../src/core/run/run';
import type { OwnedUnit, RunState } from '../src/core/run/types';
import { ctx } from './helpers';

/** Spec 0108: board buffs last `run.blessingFights` fights, for whoever is on the board. */

const unit = (uid: number, slot: OwnedUnit['slot']): OwnedUnit => ({
  uid,
  def: 't_frail',
  items: [],
  bonus: {},
  slot,
});
const onBoard = unit(1, { kind: 'board', x: 0, y: 6 });
const onBench = unit(2, { kind: 'bench', index: 0 });

function run(): Draft {
  return structuredClone({ ...newRun(ctx, 3), units: [onBoard, onBench] }) as Draft;
}

describe('board blessings (spec 0108)', () => {
  it('lasts the configured number of fights, then wears off', () => {
    const s = run();
    bless(ctx, s, { pct: { maxHp: 4, attackDamage: 4 } });
    const n = ctx.config.run.blessingFights;
    expect(s.blessings).toEqual([{ stats: { pct: { maxHp: 4, attackDamage: 4 } }, fights: n }]);
    for (let k = 1; k < n; k++) wearBlessings(s);
    expect(s.blessings?.[0]?.fights).toBe(1);
    wearBlessings(s);
    expect(s.blessings).toBeUndefined();
  });

  it('adds to the stats of board units only, and never to their own bonus', () => {
    const s = run();
    bless(ctx, s, { pct: { maxHp: 4 } });
    bless(ctx, s, { pct: { maxHp: 6, attackDamage: 6 } });
    expect(battleBonus(ctx, s, s.units[0]!)).toEqual({ pct: { maxHp: 10, attackDamage: 6 } });
    expect(battleBonus(ctx, s, s.units[1]!)).toEqual({});
    expect(s.units[0]!.bonus).toEqual({});
  });

  it('is what the rest site’s Drill gives', () => {
    const s0 = newRun(ctx, 3);
    const s: RunState = {
      ...s0,
      units: [onBoard],
      phase: { kind: 'rest', node: s0.path[0] ?? 'n0' },
    };
    const r = applyAction(ctx, s, { type: 'restChoose', choice: 'boost' });
    if (!r.ok) throw new Error(r.error);
    const b = ctx.config.rest.boardBoostPct;
    expect(r.state.blessings).toEqual([
      {
        stats: { pct: { maxHp: b.maxHp, attackDamage: b.attackDamage } },
        fights: ctx.config.run.blessingFights,
      },
    ]);
    expect(r.state.units[0]!.bonus).toEqual({});
  });
});
