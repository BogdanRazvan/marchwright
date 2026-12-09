/** Spec 0111: The Tower Stack, each stone faster. */
import { describe, expect, it } from 'vitest';
import { tower } from '../src/core/minigames/tower';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { settle } from '../src/ui/minigames/Tower';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.tower;
const finish = (s: RunState, score: number): RunState => ok(s, { type: 'minigameFinish', score });

describe('The Tower Stack', () => {
  it('rolls a faster slide for each stone, the same for the same seed', () => {
    const su = setupFor(play('tower'), 'tower');
    expect(su.periods).toHaveLength(cfg.stones);
    expect(su.periods[cfg.stones - 1]!).toBeLessThan(su.periods[0]!);
    expect(setupFor(play('tower'), 'tower')).toEqual(su);
  });

  it('cuts away the overhang, and a stone that misses falls', () => {
    expect(settle(0.35, 0.4, [0.3, 0.7], cfg.minWidth)).toEqual([0.35, 0.7]);
    expect(settle(0.1, 0.4, [0.3, 0.7], cfg.minWidth)).toEqual([0.3, 0.5]);
    expect(settle(0.75, 0.4, [0.3, 0.7], cfg.minWidth)).toBeNull();
    expect(settle(0.69, 0.4, [0.3, 0.7], cfg.minWidth)).toBeNull();
  });

  it('pays gold for each stone set', () => {
    for (const score of [0, 1, 7, cfg.stones]) {
      const s = play('tower');
      const after = finish(s, score);
      expect(after.gold - s.gold).toBe(score * cfg.gold);
      expect(phaseOf(after).state.outcome).toBe(score > 0 ? 'won' : 'lost');
    }
  });

  it('clamps the score, caps the pay and refuses no score', () => {
    const s = play('tower');
    expect(phaseOf(finish(s, 99)).state.score).toBe(cfg.stones);
    expect(finish(s, -4).gold).toBe(s.gold);
    expect(err(s, { type: 'minigameFinish', score: NaN })).toMatch(/score/);
    expect(tower.maxGold(ctx)).toBeLessThanOrEqual(ctx.config.places.minigame.maxGold);
  });

  it('bars Leave while playing', () => {
    expect(err(play('tower'), { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('a truncated save is refused', () => {
    const s = play('tower');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { periods: _p, ...rest } = setupFor(s, 'tower');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
    expect(loadSave(ctx, serializeSave(withSetup(s, { game: 'tower', periods: [] }), 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    let s = play('tower');
    for (let i = 0; i < 5 && phaseOf(s).state.stage === 'playing'; i++)
      s = botStep(ctx, s, { picks: [] });
    expect(phaseOf(s).state.stage).toBe('done');
  });
});
