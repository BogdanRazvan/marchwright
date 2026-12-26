import { describe, expect, it } from 'vitest';
import {
  atTrial,
  trialText,
  bossOf,
  generateEnemies,
  createRng,
  loadSave,
  maxTrial,
  newRun,
  serializeSave,
  simulate,
} from '../src/core';
import { createGameCtx } from '../src/content';
import { afterWin, NO_TRIAL, readProgress, tickTrial } from '../src/ui/trialProgress';
import { botStep, playRun } from '../src/tools/bot';

const ctx = createGameCtx();
const max = maxTrial(ctx);

describe('trials (spec 0162)', () => {
  it('stack: each keeps the twists below it, and the normal game is untouched', () => {
    expect(atTrial(ctx, 0)).toBe(ctx);
    expect(atTrial(ctx, 3).config.rest.heal).toBe(ctx.config.rest.heal);
    for (let n = 4; n <= max; n++) expect(atTrial(ctx, n).config.rest.heal).toBe(12);
    expect(ctx.config.rest.heal).toBe(20);
    // From one trial to another, never twice over.
    expect(atTrial(atTrial(ctx, 5), 2)).toBe(atTrial(ctx, 2));
    expect(() => atTrial(ctx, max + 1)).toThrow();
  });

  it('every twist changes the config and every text resolves', () => {
    for (let n = 1; n <= max; n++) {
      expect(atTrial(ctx, n).config).not.toEqual(atTrial(ctx, n - 1).config);
      expect(trialText(ctx, n)).not.toMatch(/[{}]|undefined|NaN/);
    }
    expect(trialText(ctx, 4)).toBe('Resting heals 12 health, not 20.');
    expect(trialText(ctx, 5)).toContain('cost 7 and then 11 gold, not 6 and 10');
    expect(trialText(ctx, 10)).toContain('75%, 50% and 25% health, not 66% and 33%');
  });

  it('a normal run is the run it always was, and carries no trial', () => {
    expect(newRun(ctx, 7)).toEqual(newRun(ctx, 7, 0, 0));
    expect(newRun(ctx, 7).trial).toBeUndefined();
  });

  it('a run opens with its trial’s health and gold, on the same map', () => {
    const top = newRun(ctx, 7, 0, max);
    expect(top).toMatchObject({ trial: max, health: 90, gold: 8 });
    expect(newRun(ctx, 7, 0, 1)).toMatchObject({ health: 90, gold: 10 });
    expect(top.map).toEqual(newRun(ctx, 7).map);
  });

  it('a twist never touches both sides alike: overtime stays put', () => {
    expect(atTrial(ctx, max).config.battle.overtimeStartSec).toBe(ctx.config.battle.overtimeStartSec);
  });

  it('elites are tougher at 3, bosses at 6, everyone at 9', () => {
    const run = newRun(ctx, 7);
    const act = ctx.content.db.acts[0]!;
    const hp = (n: number, type: 'battle' | 'elite' | 'boss'): number => {
      const node = { ...Object.values(run.map.nodes).find((x) => x.floor === 8)!, type };
      return generateEnemies(atTrial(ctx, n), act, node, createRng(3))[0]!.bonus?.pct?.maxHp ?? 0;
    };
    expect(hp(3, 'battle')).toBe(hp(0, 'battle'));
    expect(hp(3, 'elite')).toBe(Math.round((100 + hp(0, 'elite')) * 1.1 - 100));
    expect(hp(5, 'boss')).toBe(hp(0, 'boss'));
    expect(hp(6, 'boss')).toBe(Math.round((100 + hp(0, 'boss')) * 1.1 - 100));
    expect(hp(9, 'battle')).toBe(Math.round((100 + hp(0, 'battle')) * 1.05 - 100));
  });

  it('bosses bring a fourth skill at the last one', () => {
    expect(bossOf(ctx, 7, 0).skills).toHaveLength(3);
    expect(bossOf(atTrial(ctx, max), 7, 0).skills).toHaveLength(4);
  });

  it('a fight replays the same from its input alone', () => {
    // Bot steps up to the first fight.
    let s = newRun(ctx, 7, 0, 5);
    for (let i = 0; i < 50 && s.phase.kind !== 'battle'; i++) s = botStep(atTrial(ctx, 5), s, { picks: [] });
    const ph = s.phase;
    if (ph.kind !== 'battle') throw new Error('no battle');
    expect(ph.input.trial).toBe(5);
    expect(simulate(ph.input, ctx)).toEqual(simulate(ph.input, atTrial(ctx, 5)));
    expect(simulate(ph.input, ctx).winner === 'player').toBe(ph.won);
  });

  it('saves load at their trial; an unknown one is dropped', () => {
    const s = newRun(ctx, 7, 0, max);
    const r = loadSave(ctx, serializeSave(s, 1));
    expect(r.ok && r.run).toEqual(s);
    expect(loadSave(ctx, serializeSave({ ...s, trial: max + 1 }, 1)).ok).toBe(false);
  });

  it('the bot finishes runs at the top trial', () => {
    for (const seed of [1, 2, 3])
      expect(playRun(ctx, newRun(ctx, seed, 0, max)).final.phase.kind).toBe('ended');
  });
});

describe('opening trials', () => {
  it('a win at the highest open one opens and picks the next; a lower win opens nothing', () => {
    const one = afterWin(NO_TRIAL, 0, max);
    expect(one).toEqual({ unlocked: 1, chosen: 1 });
    expect(afterWin(one, 0, max)).toBe(one);
    expect(afterWin(one, 1, max)).toEqual({ unlocked: 2, chosen: 2 });
    const all = { unlocked: max, chosen: max };
    expect(afterWin(all, max, max)).toBe(all);
  });

  it('a click on a box: the highest ticked comes off, any other becomes the highest', () => {
    expect([tickTrial(4, 2), tickTrial(2, 4), tickTrial(4, 4), tickTrial(0, 0)]).toEqual([2, 4, 3, 0]);
  });

  it('reads what was stored, and counts a win from before', () => {
    expect(readProgress(null, max, false)).toEqual(NO_TRIAL);
    expect(readProgress(null, max, true)).toEqual({ unlocked: 1, chosen: 1 });
    expect(readProgress('{"unlocked":3,"chosen":0}', max, true)).toEqual({ unlocked: 3, chosen: 0 });
    expect(readProgress('junk', max, false)).toEqual(NO_TRIAL);
    expect(readProgress('{"unlocked":99,"chosen":50}', max, false)).toEqual({ unlocked: max, chosen: max });
  });
});
