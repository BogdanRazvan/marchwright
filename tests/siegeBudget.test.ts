import { describe, expect, it } from 'vitest';
import type { GameCtx } from '../src/core/context';
import type { MapNode } from '../src/core/map/types';
import { createRng } from '../src/core/rng';
import { rollSiegeFights } from '../src/core/run/siege';
import { unitValue } from '../src/core/units';
import { ctx } from './helpers';

/** The siege's courtyard budget (spec 0104 follow-up, 2026-12-13): smaller in the first half of act 1. */
const node = (floor: number): MapNode => ({ id: 'n', floor, col: 0, type: 'siege', next: [] }) as unknown as MapNode;
const courtyardWorth = (c: GameCtx, actIdx: number, floor: number): number => {
  const act = c.content.db.acts[actIdx]!;
  let sum = 0;
  for (let k = 0; k < 40; k++) {
    const fights = rollSiegeFights(c, act, node(floor), createRng(k + 1));
    for (const u of fights[1]!.enemy) sum += unitValue(c.content.db.units[u.def]!);
  }
  return sum;
};
const withoutEarly: GameCtx = {
  ...ctx,
  config: {
    ...ctx.config,
    places: {
      ...ctx.config.places,
      siege: { ...ctx.config.places.siege, earlyCourtyard: { untilFloor: 0, budget: 1 } },
    },
  },
};

describe('the early courtyard', () => {
  it('fields a smaller courtyard in an act 1 siege up to its floor', () => {
    const until = ctx.config.places.siege.earlyCourtyard.untilFloor;
    expect(courtyardWorth(ctx, 0, until)).toBeLessThan(courtyardWorth(withoutEarly, 0, until));
  });

  it('leaves later act 1 sieges as they were', () => {
    const later = ctx.config.places.siege.earlyCourtyard.untilFloor + 3;
    expect(courtyardWorth(ctx, 0, later)).toBe(courtyardWorth(withoutEarly, 0, later));
  });
});
