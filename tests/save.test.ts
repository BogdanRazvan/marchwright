import { describe, expect, it } from 'vitest';
import { applyAction, newRun } from '../src/core/run/run';
import { loadSave, OUTDATED, serializeSave } from '../src/core/run/save';
import { RUN_STATE_VERSION, type RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { createGameCtx } from '../src/content';

const ctx = createGameCtx();

describe('saves', () => {
  // A whole bot run: about 1.3 s alone, past the 5 s default when the full suite runs in parallel.
  it('round-trips a run at every node transition and resumes identically', { timeout: 30_000 }, () => {
    let s: RunState = newRun(ctx, 2024);
    const log = { picks: [] as string[] };
    let checked = 0;
    for (let i = 0; i < 400 && s.phase.kind !== 'ended'; i++) {
      s = botStep(ctx, s, log);
      if (s.phase.kind === 'map' || s.phase.kind === 'prepare' || s.phase.kind === 'battle') {
        const loaded = loadSave(ctx, serializeSave(s, 1000 + i));
        expect(loaded.ok).toBe(true);
        if (loaded.ok) {
          expect(loaded.run).toEqual(s);
          // Resumed run continues exactly like the original.
          const a = botStep(ctx, s, { picks: [] });
          const b = botStep(ctx, loaded.run, { picks: [] });
          expect(JSON.stringify(b)).toBe(JSON.stringify(a));
        }
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('fails gracefully on missing, corrupt, incompatible or tampered saves', () => {
    expect(loadSave(ctx, null).ok).toBe(false);
    expect(loadSave(ctx, '{not json').ok).toBe(false);
    expect(loadSave(ctx, '[]').ok).toBe(false);
    const good = serializeSave(newRun(ctx, 1), 1);
    const newer = JSON.parse(good) as { run: { version: number } };
    newer.run.version = RUN_STATE_VERSION + 1;
    expect(loadSave(ctx, JSON.stringify(newer))).toMatchObject({ ok: false });
    const badUnit = JSON.parse(good) as { run: { units: unknown[] } };
    badUnit.run.units = [
      { uid: 1, def: 'removed_unit', star: 1, items: [], bonus: {}, slot: { kind: 'bench', index: 0 } },
    ];
    expect(loadSave(ctx, JSON.stringify(badUnit))).toMatchObject({ ok: false });
    const badPhase = JSON.parse(good) as { run: { phase: unknown } };
    badPhase.run.phase = { kind: 'dance' };
    expect(loadSave(ctx, JSON.stringify(badPhase))).toMatchObject({ ok: false });
  });

  it('drops a save from an older version instead of migrating it (spec 0059)', () => {
    const run = newRun(ctx, 5);
    for (const version of [0, 1, RUN_STATE_VERSION - 1]) {
      const old = { version, savedAt: 1, run: { ...run, version } };
      expect(loadSave(ctx, JSON.stringify(old))).toEqual({ ok: false, reason: OUTDATED });
    }
    // A save from before health (spec 0059 step 1) holds lives: dropped, never loaded.
    const { health: _h, ...noHealth } = run;
    const lives = { version: 7, savedAt: 1, run: { ...noHealth, lives: 3, version: 7 } };
    expect(loadSave(ctx, JSON.stringify(lives))).toEqual({ ok: false, reason: OUTDATED });
  });

  it('a saved battle replays the same outcome (no save-scumming)', () => {
    let s: RunState = newRun(ctx, 9);
    const log = { picks: [] as string[] };
    while (s.phase.kind !== 'battle') s = botStep(ctx, s, log);
    const loaded = loadSave(ctx, serializeSave(s, 1));
    if (!loaded.ok || loaded.run.phase.kind !== 'battle' || s.phase.kind !== 'battle') throw new Error('bad');
    expect(loaded.run.phase.won).toBe(s.phase.won);
    const r = applyAction(ctx, loaded.run, { type: 'finishBattle' });
    expect(r.ok).toBe(true);
  });
});
