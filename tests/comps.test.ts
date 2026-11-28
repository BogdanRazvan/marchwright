import { describe, expect, it } from 'vitest';
import { TEAM_SIZE, headToHead } from '../src/tools/compPower';
import { createGameCtx } from '../src/content';

/** Spec 0012: stacking tanks does not beat a balanced team. The full table: `npm run comps`. */
const ctx = createGameCtx();

describe('team mix', () => {
  it.each([2, 3])('at %i★ an all tank team wins at most half its battles against balanced teams', (stars) => {
    expect(headToHead(ctx, stars, TEAM_SIZE)).toBeLessThanOrEqual(0.5);
  });
});
