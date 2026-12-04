import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { generateEnemies } from '../src/core/run/enemies';
import { createGameCtx } from '../src/content';

/**
 * Enemy star caps (2026-12-01): early fights field no more 2★ or 3★ units than the act's caps allow,
 * elites one more 2★, and budget the caps leave unspent toughens the team instead.
 */
const ctx = createGameCtx();
const act1 = ctx.content.db.acts[0]!;
const units = ctx.content.db.units;
const stars = (id: string): number => units[id]?.stars ?? 1;
const node = (floor: number, type: 'battle' | 'elite') => ({
  id: `${floor}:3`,
  floor,
  col: 3,
  type,
  next: [],
});

describe('enemy star caps', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14])('floor %i stays inside the caps', (floor) => {
    const evolved = act1.scaling.evolvedCap?.[floor - 1] ?? Infinity;
    const three = act1.scaling.threeStarCap?.[floor - 1] ?? Infinity;
    const bonus = act1.scaling.eliteEvolvedBonus ?? 0;
    for (const type of ['battle', 'elite'] as const)
      for (let seed = 1; seed <= 40; seed++) {
        const team = generateEnemies(ctx, act1, node(floor, type), createRng(seed));
        expect(team.filter((u) => stars(u.def) >= 2).length).toBeLessThanOrEqual(
          evolved + (type === 'elite' ? bonus : 0),
        );
        expect(team.filter((u) => stars(u.def) >= 3).length).toBeLessThanOrEqual(three);
      }
  });

  it('the first two floors field only 1★ units, toughened by the unspent budget', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const team = generateEnemies(ctx, act1, node(2, 'battle'), createRng(seed));
      expect(team.every((u) => stars(u.def) === 1)).toBe(true);
      const spent = team.reduce((n, u) => n + (units[u.def]?.cost ?? 0), 0);
      const left = (act1.scaling.battleBudget[1] ?? 0) - spent;
      if (left > 0) expect(team[0]?.bonus?.pct?.maxHp ?? 0).toBeGreaterThan(0);
    }
  });
});
