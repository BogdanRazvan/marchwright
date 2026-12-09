/** Spec 0111: Spot the Odd Soldier. */
import { describe, expect, it } from 'vitest';
import { SOLDIER_DETAILS, soldierLook, soldiers } from '../src/core/minigames/soldiers';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.soldiers;
const finish = (s: RunState, score: number): RunState => ok(s, { type: 'minigameFinish', score });

describe('Spot the Odd Soldier', () => {
  it('rolls each round’s odd soldier and detail, the same for the same seed', () => {
    const su = setupFor(play('soldiers'), 'soldiers');
    expect(su.rounds).toHaveLength(cfg.rounds);
    for (const r of su.rounds) {
      expect(r.odd).toBeGreaterThanOrEqual(0);
      expect(r.odd).toBeLessThan(cfg.count);
      expect(SOLDIER_DETAILS).toContain(r.detail);
    }
    expect(setupFor(play('soldiers'), 'soldiers')).toEqual(su);
  });

  it('the odd soldier differs from the rest in exactly its detail', () => {
    for (const detail of SOLDIER_DETAILS)
      for (let look = 0; look < 4; look++) {
        const base = soldierLook(look, false, detail);
        const odd = soldierLook(look, true, detail);
        const diff = (Object.keys(base) as (keyof typeof base)[]).filter((k) => base[k] !== odd[k]);
        expect(diff).toEqual([detail]);
      }
  });

  it('pays gold for each round right', () => {
    for (let score = 0; score <= cfg.rounds; score++) {
      const s = play('soldiers');
      const after = finish(s, score);
      expect(after.gold - s.gold).toBe(score * cfg.gold);
      expect(phaseOf(after).state.outcome).toBe(score > 0 ? 'won' : 'lost');
    }
  });

  it('clamps the score, caps the pay and refuses no score', () => {
    const s = play('soldiers');
    expect(phaseOf(finish(s, 99)).state.score).toBe(cfg.rounds);
    expect(finish(s, -4).gold).toBe(s.gold);
    expect(err(s, { type: 'minigameFinish', score: NaN })).toMatch(/score/);
    expect(soldiers.maxGold(ctx)).toBeLessThanOrEqual(ctx.config.places.minigame.maxGold);
  });

  it('bars Leave while playing', () => {
    expect(err(play('soldiers'), { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('a truncated or bad save is refused', () => {
    const s = play('soldiers');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { rounds: _r, ...rest } = setupFor(s, 'soldiers');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
    const far = withSetup(s, { game: 'soldiers', rounds: [{ odd: cfg.count, detail: 'plume', look: 0 }] });
    expect(loadSave(ctx, serializeSave(far, 0)).ok).toBe(false);
    const odd = withSetup(s, { game: 'soldiers', rounds: [{ odd: 0, detail: 'boots', look: 0 }] });
    expect(loadSave(ctx, serializeSave(odd, 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    let s = play('soldiers');
    for (let i = 0; i < 5 && phaseOf(s).state.stage === 'playing'; i++)
      s = botStep(ctx, s, { picks: [] });
    expect(phaseOf(s).state.stage).toBe('done');
  });
});
