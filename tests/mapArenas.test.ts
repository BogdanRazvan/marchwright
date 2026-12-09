import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { actArena } from '../src/core';
import { newRun } from '../src/core/run/run';
import { arenaMark, MAP_ARENAS } from '../src/ui/mapArenas';
import { fightArena, sceneryInput } from '../src/ui/mapLand';
import { drawScenery } from '../src/ui/mapScenery';

// Spec 0093: the act's arena (where its elites and boss fight) stands on the map beside the boss.
describe('the act arena on the map', () => {
  const ctx = createGameCtx();

  it('has a drawing for every arena an act can fight in', () => {
    for (const act of ctx.content.db.acts)
      for (const a of act.arenas ?? []) {
        expect(MAP_ARENAS, a).toContain(a);
        expect(arenaMark(a, 100, 100, 'summer')?.svg, a).toContain('ml-arena');
      }
  });

  it('draws it once, beside the boss, on most maps', { timeout: 30_000 }, () => {
    let drawn = 0;
    for (let i = 0; i < 12; i++) {
      const [W, H] = i % 2 ? [1600, 900] : [1700, 760];
      const run = newRun(ctx, i + 1);
      const arena = actArena(ctx, run.seed, run.act);
      const scene = drawScenery(sceneryInput(run.map, run.seed, run.act, W, H, arena));
      const n = scene.land.split('ml-arena').length - 1;
      expect(n).toBeLessThanOrEqual(1);
      drawn += n;
      // Without an arena the map has none.
      expect(drawScenery(sceneryInput(run.map, run.seed, run.act, W, H)).land).not.toContain('ml-arena');
    }
    expect(drawn).toBeGreaterThanOrEqual(10);
  });

  it('elites and the boss fight in the arena the map shows', () => {
    const run = newRun(ctx, 5);
    const boss = Object.values(run.map.nodes).find((n) => n.type === 'boss');
    expect(fightArena(ctx, run, boss?.id).theme).toBe(actArena(ctx, run.seed, run.act));
  });
});
