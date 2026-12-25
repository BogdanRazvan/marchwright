import { describe, expect, it } from 'vitest';
import {
  ascended,
  ascensionText,
  bossOf,
  generateEnemies,
  createRng,
  loadSave,
  maxAscension,
  newRun,
  serializeSave,
  simulate,
} from '../src/core';
import { createGameCtx } from '../src/content';
import { afterWin, NO_ASCENSION, readProgress } from '../src/ui/ascensionProgress';
import { botStep, playRun } from '../src/tools/bot';

const ctx = createGameCtx();
const max = maxAscension(ctx);

describe('ascensions (spec 0162)', () => {
  it('stack: each keeps the twists below it, and the normal game is untouched', () => {
    expect(ascended(ctx, 0)).toBe(ctx);
    expect(ascended(ctx, 1).config.rest.heal).toBe(ctx.config.rest.heal);
    for (let n = 2; n <= max; n++) expect(ascended(ctx, n).config.rest.heal).toBe(12);
    expect(ctx.config.rest.heal).toBe(20);
    // From one ascension to another, never twice over.
    expect(ascended(ascended(ctx, 5), 2)).toBe(ascended(ctx, 2));
    expect(() => ascended(ctx, max + 1)).toThrow();
  });

  it('every twist changes the config and every text resolves', () => {
    for (let n = 1; n <= max; n++) {
      expect(ascended(ctx, n).config).not.toEqual(ascended(ctx, n - 1).config);
      expect(ascensionText(ctx, n)).not.toMatch(/[{}]|undefined|NaN/);
    }
    expect(ascensionText(ctx, 2)).toBe('Resting heals 12 health, not 20.');
    expect(ascensionText(ctx, 5)).toContain('80% and 50% health, not 66% and 33%');
  });

  it('a normal run is the run it always was, and carries no ascension', () => {
    expect(newRun(ctx, 7)).toEqual(newRun(ctx, 7, 0, 0));
    expect(newRun(ctx, 7).ascension).toBeUndefined();
  });

  it('a run opens with its ascension’s health and gold, on the same map', () => {
    const top = newRun(ctx, 7, 0, max);
    expect(top).toMatchObject({ ascension: max, health: 80, gold: 8 });
    expect(top.map).toEqual(newRun(ctx, 7).map);
  });

  it('elites are tougher at 1, everyone at 9', () => {
    const run = newRun(ctx, 7);
    const act = ctx.content.db.acts[0]!;
    const hp = (n: number, type: 'battle' | 'elite'): number => {
      const node = { ...Object.values(run.map.nodes).find((x) => x.floor === 8)!, type };
      return generateEnemies(ascended(ctx, n), act, node, createRng(3))[0]!.bonus?.pct?.maxHp ?? 0;
    };
    expect(hp(1, 'battle')).toBe(hp(0, 'battle'));
    expect(hp(1, 'elite')).toBe(Math.round((100 + hp(0, 'elite')) * 1.1 - 100));
    expect(hp(9, 'battle')).toBe(Math.round((100 + hp(0, 'battle')) * 1.05 - 100));
  });

  it('bosses bring a fourth skill at the last one', () => {
    expect(bossOf(ctx, 7, 0).skills).toHaveLength(3);
    expect(bossOf(ascended(ctx, max), 7, 0).skills).toHaveLength(4);
  });

  it('a fight replays the same from its input alone', () => {
    // Bot steps up to the first fight.
    let s = newRun(ctx, 7, 0, 4);
    for (let i = 0; i < 50 && s.phase.kind !== 'battle'; i++) s = botStep(ascended(ctx, 4), s, { picks: [] });
    const ph = s.phase;
    if (ph.kind !== 'battle') throw new Error('no battle');
    expect(ph.input.ascension).toBe(4);
    expect(simulate(ph.input, ctx)).toEqual(simulate(ph.input, ascended(ctx, 4)));
    expect(simulate(ph.input, ctx).winner === 'player').toBe(ph.won);
  });

  it('saves load at their ascension; an unknown one is dropped', () => {
    const s = newRun(ctx, 7, 0, max);
    const r = loadSave(ctx, serializeSave(s, 1));
    expect(r.ok && r.run).toEqual(s);
    expect(loadSave(ctx, serializeSave({ ...s, ascension: max + 1 }, 1)).ok).toBe(false);
  });

  it('the bot finishes runs at the top ascension', () => {
    for (const seed of [1, 2, 3])
      expect(playRun(ctx, newRun(ctx, seed, 0, max)).final.phase.kind).toBe('ended');
  });
});

describe('opening ascensions', () => {
  it('a win at the highest open one opens and picks the next; a lower win opens nothing', () => {
    const one = afterWin(NO_ASCENSION, 0, max);
    expect(one).toEqual({ unlocked: 1, chosen: 1 });
    expect(afterWin(one, 0, max)).toBe(one);
    expect(afterWin(one, 1, max)).toEqual({ unlocked: 2, chosen: 2 });
    const all = { unlocked: max, chosen: max };
    expect(afterWin(all, max, max)).toBe(all);
  });

  it('reads what was stored, and counts a win from before', () => {
    expect(readProgress(null, max, false)).toEqual(NO_ASCENSION);
    expect(readProgress(null, max, true)).toEqual({ unlocked: 1, chosen: 1 });
    expect(readProgress('{"unlocked":3,"chosen":0}', max, true)).toEqual({ unlocked: 3, chosen: 0 });
    expect(readProgress('junk', max, false)).toEqual(NO_ASCENSION);
    expect(readProgress('{"unlocked":99,"chosen":50}', max, false)).toEqual({ unlocked: max, chosen: max });
  });
});
