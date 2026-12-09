/** Spec 0111: Six Chests, played move by move in the core. */
import { describe, expect, it } from 'vitest';
import { CHESTS_STOP, chests } from '../src/core/minigames/chests';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.chests;
const at = (mimic: number): RunState => withSetup(play('chests'), { game: 'chests', mimic });
const open = (s: RunState, move: number): RunState => ok(s, { type: 'minigameMove', move });

describe('Six Chests', () => {
  it('rolls the mimic into one of the chests, the same for the same seed', () => {
    const m = setupFor(play('chests'), 'chests').mimic;
    expect(m).toBeGreaterThanOrEqual(0);
    expect(m).toBeLessThan(cfg.count);
    expect(setupFor(play('chests'), 'chests').mimic).toBe(m);
  });

  it('stopping pays the gold of each chest opened', () => {
    let s = at(5);
    expect(err(s, { type: 'minigameMove', move: CHESTS_STOP })).toBe('Open a chest first');
    s = open(open(s, 0), 3);
    expect(err(s, { type: 'minigameMove', move: 3 })).toBe('That chest is open');
    expect(err(s, { type: 'minigameMove', move: cfg.count })).toMatch(/chest/);
    const done = open(s, CHESTS_STOP);
    expect(phaseOf(done).state.outcome).toBe('stopped');
    expect(done.gold - s.gold).toBe(2 * cfg.gold);
  });

  it('the mimic eats the pot', () => {
    const s = open(open(at(2), 0), 1);
    const done = open(s, 2);
    expect(phaseOf(done).state.outcome).toBe('lost');
    expect(done.gold).toBe(s.gold);
    expect(phaseOf(done).state.paid?.gold).toBe(0);
  });

  it('every safe chest open ends it at the most it pays', () => {
    let s = at(0);
    const start = s.gold;
    for (let i = 1; i < cfg.count; i++) s = open(s, i);
    expect(phaseOf(s).state.outcome).toBe('won');
    expect(s.gold - start).toBe(chests.maxGold(ctx));
    expect(chests.maxGold(ctx)).toBe((cfg.count - 1) * cfg.gold);
  });

  it('Leave is barred while playing', () => {
    expect(() => ok(open(at(5), 0), { type: 'minigameChoose', choice: 'leave' })).toThrow();
  });

  it('a save holds the open chests; a truncated or bad one is refused', () => {
    const s = open(at(4), 1);
    const back = loadSave(ctx, serializeSave(s, 0));
    expect(back.ok).toBe(true);
    if (back.ok) expect(phaseOf(back.run).state.moves).toEqual([1]);
    const { mimic: _m, ...rest } = setupFor(s, 'chests');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
    expect(loadSave(ctx, serializeSave(withSetup(s, { game: 'chests', mimic: 9 }), 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    for (let seed = 0; seed < 20; seed++) {
      let s: RunState = withSetup(play('chests'), { game: 'chests', mimic: seed % cfg.count });
      for (let i = 0; i < 10 && phaseOf(s).state.stage === 'playing'; i++) s = botStep(ctx, s, { picks: [] });
      expect(phaseOf(s).state.stage).toBe('done');
    }
  });
});
