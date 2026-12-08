import { describe, expect, it } from 'vitest';
import { HALF } from '../src/core/board';
import { simulate } from '../src/core/battle/simulate';
import type { BattleInput, BattleUnitSetup } from '../src/core/battle/types';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** Siege ramparts (spec 0097): a step up onto the enemy rows takes `climbMoveCost` times as long. */
const still = { bonus: { flat: { moveSpeed: -10 } } };
const climbCost = ctx.config.places.siege.climbMoveCost;

function run(player: BattleUnitSetup[], enemy: BattleUnitSetup[], siegeWave?: 1 | 2 | 3) {
  const input: BattleInput = { seed: 3, player, enemy, ...(siegeWave ? { siegeWave } : {}) };
  return simulate(input, ctx);
}

/** How long each step of `uid` took, keyed by the rows it went from and to. */
function steps(r: ReturnType<typeof run>, uid: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of eventsOf(r, 'unitMoved'))
    if (m.uid === uid && !out.has(`${m.from.y}>${m.to.y}`))
      out.set(`${m.from.y}>${m.to.y}`, m.arriveTick - m.tick);
  return out;
}

describe('siege ramparts (spec 0097)', () => {
  it('climbing from a player row onto the wall walk takes climbMoveCost times as long', () => {
    expect(climbCost).toBe(2);
    const p = [setup('t_striker', 3, 6)];
    const e = [setup('t_dummy', 3, 0, still)];
    const flat = run(p, e);
    const siege = run(p, e, 1);
    const a = steps(flat, uidOf(flat, 't_striker'));
    const b = steps(siege, uidOf(siege, 't_striker'));
    const up = `${HALF}>${HALF - 1}`;
    expect(a.get(up)).toBeGreaterThan(0);
    // Both durations round to whole ticks, so allow the rounding of the flat one.
    expect(Math.abs((b.get(up) ?? 0) - (a.get(up) ?? 0) * climbCost)).toBeLessThanOrEqual(climbCost / 2);
    // A step on the low ground, or along the wall walk, costs the same as on a flat field.
    expect(b.get(`${HALF + 1}>${HALF}`)).toBe(a.get(`${HALF + 1}>${HALF}`));
    expect(b.get(`${HALF - 1}>${HALF - 2}`)).toBe(a.get(`${HALF - 1}>${HALF - 2}`));
  });

  it('stepping down off the wall walk is not charged', () => {
    const p = [setup('t_dummy', 3, 7, still)];
    const e = [setup('t_striker', 3, 1)];
    const flat = run(p, e);
    const siege = run(p, e, 2);
    const down = `${HALF - 1}>${HALF}`;
    const a = steps(flat, uidOf(flat, 't_striker', 'enemy'));
    const b = steps(siege, uidOf(siege, 't_striker', 'enemy'));
    expect(a.get(down)).toBeGreaterThan(0);
    expect(b.get(down)).toBe(a.get(down));
  });

  it('is deterministic: the same siege input gives the same battle', () => {
    const p = [setup('t_striker', 2, 6), setup('t_striker', 5, 5)];
    const e = [setup('t_striker', 3, 1), setup('t_dummy', 4, 0)];
    expect(run(p, e, 3).events).toEqual(run(p, e, 3).events);
  });
});
