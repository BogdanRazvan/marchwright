/** Spec 0111: the Pig Race. */
import { describe, expect, it } from 'vitest';
import { pigFinish, pigs, pigWinner } from '../src/core/minigames/pigs';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { arrive, err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame;
const setup = (s: RunState) => setupFor(s, 'pigs');
const loser = (s: RunState) => (setup(s).winner + 1) % setup(s).pigs.length;

describe('the pig race', () => {
  it('rolls four pigs whose stored paces agree on the winner, within the race', () => {
    for (let seed = 0; seed < 30; seed++) {
      const su = setup(play('pigs', { seed: 500 + seed }));
      expect(su.pigs.map((p) => p.odds)).toEqual(cfg.pigs.odds);
      expect(pigWinner(su.paces)).toBe(su.winner);
      for (const p of su.paces) expect(pigFinish(p)).toBeLessThan(cfg.pigs.seconds);
    }
  });

  it('the long shots win less often', () => {
    const wins = [0, 0, 0, 0];
    for (let seed = 0; seed < 300; seed++) {
      const su = setup(arrive('pigs', undefined, { seed: 900 + seed }));
      wins[su.winner] = (wins[su.winner] ?? 0) + 1;
    }
    expect(wins[0]).toBeGreaterThan(wins[3]!);
  });

  it('takes the stake on the bet, and a winning bet pays stake × odds', () => {
    let s = play('pigs');
    const win = setup(s).winner;
    s = ok(s, { type: 'minigameMove', move: win, amount: 4 });
    expect(s.gold).toBe(26);
    expect(phaseOf(s).state).toMatchObject({ pick: win, stake: 4, net: -4 });
    s = ok(s, { type: 'minigameFinish', score: 0 });
    const pay = Math.min(cfg.maxGold, 4 * setup(s).pigs[win]!.odds);
    expect(s.gold).toBe(26 + pay);
    expect(phaseOf(s).state).toMatchObject({ stage: 'done', outcome: 'won', paid: { gold: pay - 4 } });
  });

  it('a losing bet costs the stake', () => {
    let s = play('pigs');
    s = ok(s, { type: 'minigameMove', move: loser(s), amount: 2 });
    s = ok(s, { type: 'minigameFinish', score: 99 });
    expect(s.gold).toBe(28);
    expect(phaseOf(s).state).toMatchObject({ outcome: 'lost', paid: { gold: -2 } });
  });

  it('caps a long shot at maxGold', () => {
    let s = play('pigs');
    const su = setup(s);
    const odds = su.pigs.map((p) => ({ ...p, odds: 5 }));
    s = withSetup(s, { ...su, pigs: odds });
    s = ok(s, { type: 'minigameMove', move: su.winner, amount: 6 });
    s = ok(s, { type: 'minigameFinish', score: 0 });
    expect(s.gold).toBe(24 + cfg.maxGold);
    expect(pigs.maxGold(ctx)).toBeLessThanOrEqual(cfg.maxGold);
  });

  it('refuses a bad bet, a second bet, a finish before betting and Leave mid race', () => {
    let s = play('pigs');
    expect(err(s, { type: 'minigameMove', move: 0, amount: 3 })).toMatch(/stake/);
    expect(err(s, { type: 'minigameMove', move: 7, amount: 2 })).toMatch(/pig/);
    expect(err(s, { type: 'minigameFinish', score: 0 })).toMatch(/bet/);
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
    s = ok(s, { type: 'minigameMove', move: 0, amount: 2 });
    expect(err(s, { type: 'minigameMove', move: 1, amount: 2 })).toMatch(/placed/);
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('bars a stake above your gold, and Play with less than the least stake', () => {
    const s = play('pigs', { gold: 5 });
    expect(err(s, { type: 'minigameMove', move: 0, amount: 6 })).toMatch(/stake/);
    const poor = arrive('pigs', undefined, { gold: 1 });
    expect(err(poor, { type: 'minigameChoose', choice: 'play' })).toMatch(/Needs 2 gold/);
  });

  it('is deterministic', () => {
    expect(setup(play('pigs'))).toEqual(setup(play('pigs')));
  });

  it('a truncated save is refused, a whole one loads', () => {
    const s = play('pigs');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    for (const key of ['pigs', 'paces', 'winner']) {
      const { [key]: _gone, ...rest } = setup(s) as unknown as Record<string, unknown>;
      const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
      expect(loadSave(ctx, serializeSave(broken, 0)).ok, key).toBe(false);
    }
  });

  it('the bot bets the least stake and finishes', () => {
    let s = play('pigs');
    const log = { picks: [] };
    s = botStep(ctx, s, log);
    expect(phaseOf(s).state.stake).toBe(Math.min(...cfg.pigs.stakes));
    s = botStep(ctx, s, log);
    expect(phaseOf(s).state.stage).toBe('done');
  });
});
