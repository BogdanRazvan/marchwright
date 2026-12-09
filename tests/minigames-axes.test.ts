/** Spec 0111: Axe Throw, each throw faster. */
import { describe, expect, it } from 'vitest';
import { axes } from '../src/core/minigames/axes';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { arc } from '../src/ui/minigames/Axes';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.axes;
const finish = (s: RunState, score: number): RunState => ok(s, { type: 'minigameFinish', score });

describe('Axe Throw', () => {
  it('rolls the rival axes and a faster turn each throw, the same for the same seed', () => {
    const su = setupFor(play('axes'), 'axes');
    expect(su.stuck).toHaveLength(cfg.rivals);
    for (const a of su.stuck) expect(a).toBeGreaterThanOrEqual(0);
    // The rivals leave room to throw between them.
    expect(arc(su.stuck[0]!, su.stuck[1]!)).toBeGreaterThan(2 * cfg.gap);
    expect(su.periods).toHaveLength(cfg.throws);
    expect(su.periods[cfg.throws - 1]!).toBeLessThan(su.periods[0]!);
    expect(setupFor(play('axes'), 'axes')).toEqual(su);
  });

  it('pays gold for each axe stuck, and the bonus when all stick', () => {
    for (const score of [0, 1, 5, cfg.throws - 1]) {
      const s = play('axes');
      const after = finish(s, score);
      expect(after.gold - s.gold).toBe(score * cfg.gold);
      expect(phaseOf(after).state.outcome).toBe(score > 0 ? 'won' : 'lost');
    }
    const s = play('axes');
    expect(finish(s, cfg.throws).gold - s.gold).toBe(cfg.allGold);
  });

  it('clamps the score, caps the pay and refuses no score', () => {
    const s = play('axes');
    expect(phaseOf(finish(s, 99)).state.score).toBe(cfg.throws);
    expect(finish(s, -4).gold).toBe(s.gold);
    expect(err(s, { type: 'minigameFinish', score: NaN })).toMatch(/score/);
    expect(axes.maxGold(ctx)).toBe(cfg.allGold);
    expect(axes.maxGold(ctx)).toBeLessThanOrEqual(ctx.config.places.minigame.maxGold);
  });

  it('bars Leave while playing', () => {
    expect(err(play('axes'), { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('a truncated save is refused', () => {
    const s = play('axes');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { periods: _p, ...rest } = setupFor(s, 'axes');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
    const empty = withSetup(s, { game: 'axes', stuck: [], periods: [] });
    expect(loadSave(ctx, serializeSave(empty, 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    let s = play('axes');
    for (let i = 0; i < 5 && phaseOf(s).state.stage === 'playing'; i++)
      s = botStep(ctx, s, { picks: [] });
    expect(phaseOf(s).state.stage).toBe('done');
  });
});
