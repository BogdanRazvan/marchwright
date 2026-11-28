import { describe, expect, it } from 'vitest';
import { TEAM_SIZE, hardFloors, headToHead } from '../src/tools/compPower';
import { createGameCtx } from '../src/content';

/** Spec 0012: stacking tanks does not beat a balanced team. The full table: `npm run comps`. */
const ctx = createGameCtx();

describe('team mix', () => {
  it.each([2, 3])('at %i★ an all tank team wins at most half its battles against balanced teams', (stars) => {
    expect(headToHead(ctx, stars, TEAM_SIZE)).toBeLessThanOrEqual(0.5);
  });

  it('on the hard floors an all tank 2★ team does no better than the best team with 1 to 3 tanks', () => {
    const bestMix = Math.max(hardFloors(ctx, 1), hardFloors(ctx, 2), hardFloors(ctx, 3));
    // About ±3 points of sampling noise on 240 fights; allow that much.
    expect(hardFloors(ctx, TEAM_SIZE)).toBeLessThanOrEqual(bestMix + 0.03);
  });
});
