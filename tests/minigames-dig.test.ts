/** Spec 0111: the Treasure Dig. */
import { describe, expect, it } from 'vitest';
import { chestCould, dig, digSteps } from '../src/core/minigames/dig';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame;
const setup = (s: RunState) => setupFor(s, 'dig');
/** A set field: chest at 35, coins at 0 and 1, traps at 2 (1 gold) and 3 (2 gold). */
const field = (s: RunState) =>
  withSetup(s, {
    game: 'dig',
    chest: 35,
    coins: [0, 1],
    traps: [
      { cell: 2, gold: 1 },
      { cell: 3, gold: 2 },
    ],
  });

describe('the treasure dig', () => {
  it('buries the chest, coins and traps on distinct cells', () => {
    const su = setup(play('dig'));
    const cells = [su.chest, ...su.coins, ...su.traps.map((t) => t.cell)];
    expect(new Set(cells).size).toBe(1 + cfg.dig.coins + cfg.dig.traps);
    for (const t of su.traps) expect(cfg.dig.trapGold).toContain(t.gold);
  });

  it('coins pay and traps cost at once; the chest pays 8 and ends it', () => {
    let s = field(play('dig'));
    s = ok(s, { type: 'minigameMove', move: 0 });
    expect(s.gold).toBe(31);
    s = ok(s, { type: 'minigameMove', move: 3 });
    expect(s.gold).toBe(29);
    s = ok(s, { type: 'minigameMove', move: 2 });
    expect(s.gold).toBe(28);
    s = ok(s, { type: 'minigameMove', move: 35 });
    expect(s.gold).toBe(28 + cfg.dig.chestGold);
    expect(phaseOf(s).state).toMatchObject({ stage: 'done', outcome: 'won', paid: { gold: 6 } });
  });

  it('a trap never takes gold below 0', () => {
    let s = field(play('dig', { gold: 1 }));
    s = ok(s, { type: 'minigameMove', move: 3 });
    expect(s.gold).toBe(0);
    expect(phaseOf(s).state.net).toBe(-1);
    s = ok(s, { type: 'minigameMove', move: 2 });
    expect(s.gold).toBe(0);
  });

  it('ends after the last dig without the chest', () => {
    let s = field(play('dig'));
    for (const c of [0, 1, 10, 11, 12]) s = ok(s, { type: 'minigameMove', move: c });
    expect(phaseOf(s).state.stage).toBe('playing');
    s = ok(s, { type: 'minigameMove', move: 13 });
    expect(phaseOf(s).state).toMatchObject({ stage: 'done', outcome: 'stopped', paid: { gold: 2 } });
    expect(s.gold).toBe(32);
  });

  it('shows steps along rows and columns, and the clues narrow the chest down', () => {
    expect(digSteps(6, 0, 35)).toBe(10);
    expect(digSteps(6, 7, 9)).toBe(2);
    const su = { game: 'dig' as const, chest: 14, coins: [], traps: [] };
    const could = chestCould(6, su, [0, 5, 30]);
    expect(could).toContain(14);
    expect(could.every((c) => digSteps(6, 0, c) === digSteps(6, 0, 14))).toBe(true);
  });

  it('refuses a dug cell, a cell off the field and Leave mid dig', () => {
    let s = field(play('dig'));
    s = ok(s, { type: 'minigameMove', move: 10 });
    expect(err(s, { type: 'minigameMove', move: 10 })).toMatch(/Already/);
    expect(err(s, { type: 'minigameMove', move: 36 })).toMatch(/cell/);
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('pays no more than maxGold', () => {
    expect(dig.maxGold(ctx)).toBeLessThanOrEqual(cfg.maxGold);
    expect(dig.maxGold(ctx)).toBe(cfg.dig.chestGold + cfg.dig.coins * cfg.dig.coinGold);
  });

  it('is deterministic', () => {
    expect(setup(play('dig'))).toEqual(setup(play('dig')));
  });

  it('a truncated save is refused, a whole one loads', () => {
    const s = play('dig');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    for (const key of ['chest', 'coins', 'traps']) {
      const { [key]: _gone, ...rest } = setup(s) as unknown as Record<string, unknown>;
      const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
      expect(loadSave(ctx, serializeSave(broken, 0)).ok, key).toBe(false);
    }
  });

  it('the bot digs toward the chest and finishes', () => {
    let found = 0;
    for (let seed = 0; seed < 20; seed++) {
      let s = play('dig', { seed: 300 + seed });
      const log = { picks: [] };
      for (let i = 0; i < cfg.dig.digs && phaseOf(s).state.stage === 'playing'; i++) s = botStep(ctx, s, log);
      expect(phaseOf(s).state.stage).toBe('done');
      if (phaseOf(s).state.outcome === 'won') found++;
    }
    expect(found).toBeGreaterThan(10);
  });
});
