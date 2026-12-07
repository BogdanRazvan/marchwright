import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { applyAction, choices, type NodeType } from '../src/core';
import { LEGEND_ORDER } from '../src/ui/format';
import { branchIsNext, onlyGameLeft, placeIsNext, runBefore, runToFork } from '../src/tools/practice';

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

  it('stops at the fork of each kind of side path, with the road on as well', { timeout: 60_000 }, () => {
    for (const flavour of ['risky', 'mystery', 'quest', 'calm'] as const) {
      const s = runToFork(ctx, flavour, 7);
      expect(s, flavour).not.toBeNull();
      if (!s) continue;
      expect(branchIsNext(s, flavour)).toBe(true);
      const picks = choices(s).map((id) => s.map.nodes[id]);
      // A fork: the side path's first place and at least one other road.
      expect(picks.some((n) => n?.branch?.flavour === flavour)).toBe(true);
      expect(picks.length).toBeGreaterThan(1);
    }
  });
});
