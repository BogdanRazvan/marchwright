import { describe, expect, it } from 'vitest';
import { applyAction, newRun } from '../src/core/run/run';
import { availableNodes } from '../src/core/map/generate';
import { loadSave, MIGRATIONS, serializeSave } from '../src/core/run/save';
import { RUN_STATE_VERSION, type RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { createGameCtx } from '../src/content';

const ctx = createGameCtx();

describe('saves', () => {
  it('round-trips a run at every node transition and resumes identically', () => {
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

  it('runs migrations from older versions', () => {
    const run = newRun(ctx, 5);
    const old = { version: RUN_STATE_VERSION, savedAt: 1, run: { ...run, version: 0, legacyField: true } };
    const migrations = {
      ...MIGRATIONS,
      0: (r: unknown) => {
        const { legacyField: _drop, ...rest } = r as Record<string, unknown>;
        return { ...rest, version: 1 };
      },
    };
    const loaded = loadSave(ctx, JSON.stringify(old), migrations);
    expect(loaded.ok).toBe(true);
    expect(loadSave(ctx, JSON.stringify(old)).ok).toBe(false); // no migration registered
  });

  it('migrates a v1 save sitting on the old pick-1-of-3 reward screen', () => {
    const run = newRun(ctx, 11);
    const node = run.map.start[0]!;
    const v1 = {
      version: 1,
      savedAt: 1,
      run: {
        ...run,
        version: 1,
        phase: {
          kind: 'reward',
          node,
          won: true,
          gold: 4,
          units: ['ninja_initiate', 'templar_squire', 'mage_apprentice'],
          items: [],
        },
      },
    };
    const loaded = loadSave(ctx, JSON.stringify(v1));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) throw new Error('bad');
    expect(loaded.run.version).toBe(RUN_STATE_VERSION);
    // The reward screen is gone since v5 (spec 0037): it lands on the map.
    expect(loaded.run.phase).toEqual({ kind: 'map' });
    expect(loaded.run.recruitRow).toBeNull();
  });

  it('migrates a v4 save on the reward screen: the map, and the unpicked component given', () => {
    const run = newRun(ctx, 12);
    const v4 = {
      version: 4,
      savedAt: 1,
      run: {
        ...run,
        version: 4,
        recruitRow: undefined,
        phase: {
          kind: 'reward',
          node: run.map.start[0]!,
          won: true,
          gold: 8,
          recruit: null,
          items: ['whetstone', 'iron_plate', 'mana_vial'],
        },
      },
    };
    const loaded = loadSave(ctx, JSON.stringify(v4));
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.run.phase).toEqual({ kind: 'map' });
    expect(loaded.run.inventory).toContain('whetstone');
  });

  it('migrates a v5 save in the old draft screen to the map with no units; recruits come at the first fight', () => {
    const run = newRun(ctx, 14);
    const v5 = {
      version: 5,
      savedAt: 1,
      run: {
        ...run,
        version: 5,
        path: [],
        recruitRow: null,
        units: [{ uid: 1, def: 'genin', items: [], bonus: {}, slot: { kind: 'board', x: 3, y: 4 } }],
        nextUid: 2,
        phase: { kind: 'draft', round: 1, offer: ['squire', 'genin', 'foot_archer'] },
      },
    };
    const loaded = loadSave(ctx, JSON.stringify(v5));
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.run.phase).toEqual({ kind: 'map' });
    expect(loaded.run.units).toHaveLength(0);
    const r = applyAction(ctx, loaded.run, {
      type: 'chooseNode',
      node: availableNodes(loaded.run.map, loaded.run.path)[0]!,
    });
    if (!r.ok) throw new Error(r.error);
    expect(r.state.phase.kind).toBe('prepare');
    expect(r.state.recruitRow?.offers.length).toBeGreaterThan(0);
  });

  it('migrates a v6 save in the starting picks: the picks are dropped, the units picked stay', () => {
    const run = newRun(ctx, 15);
    if (run.phase.kind !== 'prepare') throw new Error('expected the first fight');
    const v6 = {
      version: 6,
      savedAt: 1,
      run: {
        ...run,
        version: 6,
        units: [{ uid: 1, def: 'genin', items: [], bonus: {}, slot: { kind: 'board', x: 3, y: 4 } }],
        nextUid: 2,
        phase: { ...run.phase, draft: { round: 1, offer: ['squire', 'genin', 'foot_archer'] } },
      },
    };
    const loaded = loadSave(ctx, JSON.stringify(v6));
    if (!loaded.ok) throw new Error(loaded.reason);
    expect(loaded.run.phase).toEqual(run.phase);
    expect(loaded.run.units.map((u) => u.def)).toEqual(['genin']);
  });

  it('moves a v3 (6x6) board onto the 8x8 board and refights a saved battle', () => {
    const run = newRun(ctx, 13);
    const node = run.map.start[0]!;
    const v3run = {
      ...run,
      version: 3,
      units: [
        { uid: 1, def: 'genin', items: [], bonus: {}, slot: { kind: 'board', x: 0, y: 3 } },
        { uid: 2, def: 'foot_archer', items: [], bonus: {}, slot: { kind: 'board', x: 5, y: 5 } },
        { uid: 3, def: 'monk', items: [], bonus: {}, slot: { kind: 'bench', index: 0 } },
      ],
      nextUid: 4,
      phase: {
        kind: 'battle',
        node,
        attempt: 0,
        won: true,
        input: {
          seed: 1,
          player: [],
          enemy: [{ def: 'templar_squire', items: [], cell: { x: 2, y: 2 } }],
        },
      },
    };
    const loaded = loadSave(ctx, JSON.stringify({ version: 3, savedAt: 1, run: v3run }));
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.run.units.map((u) => u.slot)).toEqual([
      { kind: 'board', x: 1, y: 4 },
      { kind: 'board', x: 6, y: 6 },
      { kind: 'bench', index: 0 },
    ]);
    expect(loaded.run.phase).toEqual({
      kind: 'prepare',
      node,
      attempt: 0,
      enemy: [{ def: 'templar_squire', items: [], cell: { x: 3, y: 3 } }],
    });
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
