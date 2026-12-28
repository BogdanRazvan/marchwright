import { describe, expect, it } from 'vitest';
import {
  HARD_FLOOR_TEAMS,
  TEAM_SIZE,
  hardFloors,
  headToHead,
  isTank,
  tankTeamValue,
} from '../src/tools/compPower';
import { createGameCtx } from '../src/content';

/** Spec 0012: stacking tanks does not beat a balanced team. The full table: `npm run comps`. */
const ctx = createGameCtx();

/** An all tank team needs five tanks of a star; the cut roster (2026-11-30) has two per star. */
const tanksAt = (stars: number) =>
  Object.values(ctx.content.db.units).filter((u) => u.pool === 'player' && u.stars === stars && isTank(u))
    .length;
const measurable = [2, 3].every((s) => tanksAt(s) >= TEAM_SIZE);

/**
 * Three times the tool's teams: at 240 the gap moved by more than the 3 points allowed (2026-12-28: 0.032 there, 0.013 at
 * 720 and 0.020 at 3000).
 */
const TEAMS = HARD_FLOOR_TEAMS * 3;

// 720 teams a hard floor measure (about 20s alone): room for a loaded parallel run.
describe.skipIf(!measurable)('team mix', { timeout: 400_000 }, () => {
  it.each([2, 3])('at %i★ an all tank team wins at most half its battles against balanced teams', (stars) => {
    expect(headToHead(ctx, stars, TEAM_SIZE)).toBeLessThanOrEqual(0.5);
  });

  it('on the hard floors an all tank 2★ team does no better than the best team with 1 to 3 tanks', () => {
    // The mixed teams are drawn to the all tank team's value: stacking is measured, not rarity.
    const value = tankTeamValue(ctx, 2);
    const bestMix = Math.max(...[1, 2, 3].map((n) => hardFloors(ctx, n, TEAMS, value)));
    // Sampling noise is under 3 points at this size; allow that much.
    expect(hardFloors(ctx, TEAM_SIZE, TEAMS)).toBeLessThanOrEqual(bestMix + 0.03);
  });
});
