import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { applyAction, choices, type NodeType } from '../src/core';
import { LEGEND_ORDER } from '../src/ui/format';
import { onlyGameLeft, placeIsNext, runBefore } from '../src/tools/practice';

// Spec 0089: the testing area's places tab can reach every kind of place on the map.
describe('practice runs', () => {
  const ctx = createGameCtx();

  it('reaches a run with each kind of place one step away', { timeout: 60_000 }, () => {
    for (const type of LEGEND_ORDER as NodeType[]) {
      const s = runBefore(ctx, type, 7);
      expect(s, type).not.toBeNull();
      if (!s) continue;
      expect(placeIsNext(s, type)).toBe(true);
      expect(choices(s).some((id) => s.map.nodes[id]?.type === type)).toBe(true);
      expect(s.units.length).toBeGreaterThan(0);
    }
  });

  it('gives the same run for the same seed', () => {
    const a = runBefore(ctx, 'shop', 11);
    const b = runBefore(ctx, 'shop', 11);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('the game picker walks into the game it names', () => {
    const run = runBefore(ctx, 'minigame', 7);
    if (!run) throw new Error('no game place reached');
    const node = choices(run).find((id) => run.map.nodes[id]?.type === 'minigame')!;
    for (const game of ['gauntlet', 'brawl'] as const) {
      const r = applyAction(ctx, onlyGameLeft(run, game), { type: 'chooseNode', node });
      expect(r.ok && r.state.phase.kind === 'minigame' && r.state.phase.game).toBe(game);
    }
  });
});
