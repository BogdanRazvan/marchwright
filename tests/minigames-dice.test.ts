/** Spec 0111: Knucklebones Duel, the keeper winning ties. */
import { describe, expect, it } from 'vitest';
import { DICE_KEEP, dice, diceRound } from '../src/core/minigames/dice';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.dice;
type Round = { you: number[]; keeper: number[]; reroll: number[] };
const rounds = (r: Round): Round[] => Array.from({ length: cfg.rounds }, () => r);
const at = (rs: Round[]): RunState => withSetup(play('dice'), { game: 'dice', rounds: rs });
const move = (s: RunState, m: number): RunState => ok(s, { type: 'minigameMove', move: m });

describe('Knucklebones Duel', () => {
  it('rolls every round on arrival, dice 1 to 6, the same for the same seed', () => {
    const su = setupFor(play('dice'), 'dice');
    expect(su.rounds).toHaveLength(cfg.rounds);
    for (const r of su.rounds)
      for (const d of [...r.you, ...r.keeper, ...r.reroll]) expect(d).toBeGreaterThanOrEqual(1);
    expect(setupFor(play('dice'), 'dice')).toEqual(su);
  });

  it('the keeper wins ties', () => {
    const su = { game: 'dice' as const, rounds: rounds({ you: [3, 4], keeper: [2, 5], reroll: [1, 1] }) };
    expect(diceRound(su, 0, DICE_KEEP)).toMatchObject({ yours: 7, theirs: 7, won: false });
    let s = at(su.rounds);
    const start = s.gold;
    for (let i = 0; i < cfg.rounds; i++) s = move(s, DICE_KEEP);
    expect(phaseOf(s).state.outcome).toBe('lost');
    expect(s.gold).toBe(start);
  });

  it('a reroll swaps that die for its set reroll, and each round won pays', () => {
    const su = { game: 'dice' as const, rounds: rounds({ you: [1, 4], keeper: [3, 3], reroll: [6, 1] }) };
    expect(diceRound(su, 0, 0)).toMatchObject({ you: [6, 4], yours: 10, won: true, rerolled: 0 });
    expect(diceRound(su, 0, 1)).toMatchObject({ you: [1, 1], yours: 2, won: false });
    let s = at(su.rounds);
    const start = s.gold;
    for (let i = 0; i < cfg.rounds - 1; i++) s = move(s, 0);
    expect(phaseOf(s).state.stage).toBe('playing');
    s = move(s, 1);
    expect(phaseOf(s).state.outcome).toBe('won');
    expect(s.gold - start).toBe((cfg.rounds - 1) * cfg.gold);
  });

  it('pays at most every round won', () => {
    let s = at(rounds({ you: [6, 6], keeper: [1, 1], reroll: [1, 1] }));
    const start = s.gold;
    for (let i = 0; i < cfg.rounds; i++) s = move(s, DICE_KEEP);
    expect(s.gold - start).toBe(dice.maxGold(ctx));
  });

  it('refuses a bad choice and bars Leave while playing', () => {
    const s = play('dice');
    expect(err(s, { type: 'minigameMove', move: 3 })).toMatch(/choice/);
    expect(err(s, { type: 'minigameMove', move: 0.5 })).toMatch(/choice/);
    expect(() => ok(s, { type: 'minigameChoose', choice: 'leave' })).toThrow();
  });

  it('a truncated or bad save is refused', () => {
    const s = move(play('dice'), DICE_KEEP);
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { rounds: _r, ...rest } = setupFor(s, 'dice');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
    const seven = withSetup(s, {
      game: 'dice',
      rounds: rounds({ you: [7, 1], keeper: [1, 1], reroll: [1, 1] }),
    });
    expect(loadSave(ctx, serializeSave(seven, 0)).ok).toBe(false);
  });

  it('the bot finishes the game', () => {
    let s = play('dice');
    for (let i = 0; i < 20 && phaseOf(s).state.stage === 'playing'; i++) s = botStep(ctx, s, { picks: [] });
    expect(phaseOf(s).state.stage).toBe('done');
    expect(phaseOf(s).state.moves).toHaveLength(cfg.rounds);
  });
});
