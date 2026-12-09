/** Spec 0111: The Dragon's Pile. */
import { describe, expect, it } from 'vitest';
import { dragonTake, nim, nimReplay } from '../src/core/minigames/nim';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.nim;
const cap = ctx.config.places.minigame.maxGold;
const at = (pile: number, slip = false): RunState =>
  withSetup(play('nim'), { game: 'nim', pile, slips: Array.from({ length: pile }, () => slip) });
const take = (s: RunState, n: number): RunState => ok(s, { type: 'minigameMove', move: n });

describe("The Dragon's Pile", () => {
  it('rolls the pile between min and max, the same for the same seed', () => {
    const su = setupFor(play('nim'), 'nim');
    expect(su.pile).toBeGreaterThanOrEqual(cfg.min);
    expect(su.pile).toBeLessThanOrEqual(cfg.max);
    expect(setupFor(play('nim'), 'nim')).toEqual(su);
  });

  it('the dragon leaves a multiple of take + 1 unless it slips', () => {
    expect(dragonTake(cfg.take, 14, 0, false)).toBe(14 % (cfg.take + 1));
    const slipped = dragonTake(cfg.take, 14, 0, true);
    expect(slipped).not.toBe(14 % (cfg.take + 1));
    expect(slipped).toBeGreaterThanOrEqual(1);
    expect(dragonTake(cfg.take, 1, 3, true)).toBe(1);
  });

  it('a player who knows the trick takes the last coin and doubles the take', () => {
    // 17 coins: take 1 to leave 16, then answer each dragon take to keep a multiple of 4.
    let s = at(17, true);
    const start = s.gold;
    s = take(s, 1);
    while (phaseOf(s).state.stage === 'playing') {
      const st = nimReplay(ctx, setupFor(s, 'nim'), phaseOf(s).state.moves ?? []);
      s = take(s, st.pile % (cfg.take + 1) || 1);
    }
    const st = nimReplay(ctx, setupFor(s, 'nim'), phaseOf(s).state.moves ?? []);
    expect(st.last).toBe('you');
    expect(phaseOf(s).state.outcome).toBe('won');
    expect(s.gold - start).toBe(Math.min(cap, st.you * 2));
  });

  it('against a dragon that never slips, a multiple of four loses the last coin', () => {
    let s = at(16);
    const start = s.gold;
    while (phaseOf(s).state.stage === 'playing') s = take(s, 1);
    const st = nimReplay(ctx, setupFor(s, 'nim'), phaseOf(s).state.moves ?? []);
    expect(st.last).toBe('dragon');
    expect(st.you + st.dragon).toBe(16);
    expect(s.gold - start).toBe(st.you);
  });

  it('pays within the cap', () => {
    expect(nim.maxGold(ctx)).toBeLessThanOrEqual(cap);
    let s = at(cfg.max, true);
    const start = s.gold;
    while (phaseOf(s).state.stage === 'playing') {
      const st = nimReplay(ctx, setupFor(s, 'nim'), phaseOf(s).state.moves ?? []);
      s = take(s, Math.min(cfg.take, st.pile));
    }
    expect(s.gold - start).toBeLessThanOrEqual(cap);
  });

  it('refuses a bad take and bars Leave while playing', () => {
    const s = at(17);
    expect(err(s, { type: 'minigameMove', move: 0 })).toMatch(/take/);
    expect(err(s, { type: 'minigameMove', move: cfg.take + 1 })).toMatch(/take/);
    expect(() => ok(s, { type: 'minigameChoose', choice: 'leave' })).toThrow();
  });

  it('a truncated save is refused', () => {
    const s = take(play('nim'), 1);
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { slips: _x, ...rest } = setupFor(s, 'nim');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    let s = play('nim');
    for (let i = 0; i < 40 && phaseOf(s).state.stage === 'playing'; i++) s = botStep(ctx, s, { picks: [] });
    expect(phaseOf(s).state.stage).toBe('done');
  });
});
