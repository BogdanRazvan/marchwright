import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newRun } from '../src/core/run/run';
import { createGameCtx } from '../src/content';
import { setPlatform, type Store } from '../src/platform';
import { createBrowserPlatform } from '../src/platform/browser';
import { listRuns, recordAbandon, startRecord } from '../src/ui/history';
import { DEFAULT_SETTINGS, readSettings, splitSettings } from '../src/ui/settings';
import { fakeStorage } from './helpers';

/** Spec 0165: everything the game keeps goes through the platform's store. */
const kept = new Map<string, string>();
let store: Store;
const use = (storage: Storage): void => {
  vi.stubGlobal('localStorage', storage);
  const platform = createBrowserPlatform();
  setPlatform(platform);
  store = platform.store;
};
beforeEach(() => {
  kept.clear();
  use(fakeStorage(kept));
});

describe('the browser store', () => {
  it('reads what the game kept before the store, under the same keys', () => {
    kept.set('marchwright:save:run', 'a');
    kept.set('marchwright:save:daily-scores', 'b');
    kept.set('marchwright:keys', 'c');
    kept.set('marchwright.testing', 'd');
    expect([store.get('run'), store.get('daily-scores'), store.get('keys'), store.get('testing')]).toEqual([
      'a',
      'b',
      'c',
      'd',
    ]);
    expect(store.list()).toEqual(['run', 'daily-scores', 'keys', 'testing']);
  });

  it('sets and removes', () => {
    expect(store.set('trial', 'x')).toBe(true);
    expect(store.get('trial')).toBe('x');
    store.remove('trial');
    expect(store.get('trial')).toBeNull();
    expect(store.list()).toEqual([]);
  });

  it('holds what storage refuses for this visit, over an older text', () => {
    store.set('run', 'old');
    use(fakeStorage(kept, 5));
    expect(store.set('run', 'much longer')).toBe(false);
    expect(store.get('run')).toBe('much longer');
    expect(store.set('run', 'new')).toBe(true);
    expect(store.get('run')).toBe('new');
  });

  it('works with no storage at all', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(store.set('audio', '{}')).toBe(false);
    expect(store.get('audio')).toBe('{}');
    store.remove('audio');
    expect(store.get('audio')).toBeNull();
  });
});

describe('settings in two parts', () => {
  const mine = {
    ...DEFAULT_SETTINGS,
    battleSpeed: 4,
    reduceMotion: true,
    quality: 'low',
    frameCap: 60,
  } as const;

  it('reads one entry from before the split', () => {
    expect(readSettings(JSON.stringify(mine), null)).toEqual(mine);
  });

  it('keeps the graphics apart, and reads both back', () => {
    const { settings, graphics } = splitSettings(mine);
    expect(Object.keys(graphics).sort()).toEqual(['frameCap', 'quality', 'resolution', 'resolutionScale']);
    expect(JSON.stringify(settings)).not.toMatch(/quality|resolution|frameCap/);
    expect(readSettings(JSON.stringify(settings), JSON.stringify(graphics))).toEqual(mine);
    // Another machine: the player's settings, its own graphics.
    expect(readSettings(JSON.stringify(settings), null)).toEqual({ ...mine, quality: 'auto', frameCap: 0 });
  });

  it('falls back to the defaults for broken text', () => {
    expect(readSettings('{', '7')).toEqual(DEFAULT_SETTINGS);
  });

  it('parts an old entry as the game loads', async () => {
    kept.set('marchwright:settings', JSON.stringify(mine));
    vi.resetModules();
    const { getSettings } = await import('../src/ui/settings');
    expect(getSettings()).toEqual(mine);
    expect(kept.get('marchwright:graphics')).toContain('"quality":"low"');
    expect(kept.get('marchwright:settings')).not.toContain('quality');
  });
});

describe('the run history in one text', () => {
  const run = newRun(createGameCtx(), 7);

  it('keeps the runs and the active one together', () => {
    startRecord(run, 1000);
    expect(JSON.parse(store.get('history') ?? '')).toMatchObject({ active: '7-1000', runs: [{ seed: 7 }] });
    recordAbandon(run, 2000);
    expect(JSON.parse(store.get('history') ?? '')).toMatchObject({ active: null });
    expect(listRuns()[0]?.outcome).toBe('abandoned');
  });

  it('reads a history kept before, and goes on with its run', () => {
    startRecord(run, 1000);
    const { runs } = JSON.parse(store.get('history') ?? '') as { runs: unknown[] };
    store.set('history', JSON.stringify(runs));
    recordAbandon(run, 2000);
    expect(listRuns()).toHaveLength(1);
    expect(listRuns()[0]?.id).toBe('7-1000');
  });

  it('drops the oldest half when storage is full', () => {
    for (let i = 0; i < 12; i++) startRecord(run, i);
    use(fakeStorage(kept, (kept.get('marchwright:history')?.length ?? 0) - 1));
    startRecord(run, 100);
    expect(listRuns()).toHaveLength(6);
    expect(listRuns()[0]?.id).toBe('7-100');
  });
});
