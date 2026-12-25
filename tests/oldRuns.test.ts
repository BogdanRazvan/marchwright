import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameCtx } from '../src/content';
import { newDailyRun } from '../src/core/daily';
import { BREAKS, FIRST_RELEASE, MIGRATIONS, type OldRun } from '../src/core/run/migrations';
import { newRun } from '../src/core/run/run';
import { loadSave, NEWER, OUTDATED, serializeSave } from '../src/core/run/save';
import { RUN_STATE_VERSION as NOW } from '../src/core/run/types';
import { getPlatform, setPlatform, setShared } from '../src/platform';
import { createBrowserPlatform } from '../src/platform/browser';
import { createDesktopPlatform } from '../src/platform/electron';
import { pageMayWrite } from '../src/platform/files';
import { recordAbandon, startRecord, listRuns } from '../src/ui/history';
import { findRun } from '../src/ui/savedRuns';
import { useGame } from '../src/ui/store';
import { fakeStorage } from './helpers';

/** Spec 0165 task 6 (AC-10): runs and shared files across versions of the game. */
const ctx = createGameCtx();
const steps = MIGRATIONS as Record<number, (run: OldRun) => OldRun>;
const breaks = BREAKS as Record<number, string>;
const run = newRun(ctx, 7);

/** Pretend steps: two versions ago gold was called `coins`. */
const oldText = (version: number, seed = 7, savedAt = 1000, more: object = {}): string => {
  const { gold, ...rest } = { ...newRun(ctx, seed), ...more };
  return JSON.stringify({ version, savedAt, run: { ...rest, coins: gold, version } });
};
const canConvert = (): void => {
  steps[NOW - 2] = ({ coins, ...rest }) => ({ ...rest, money: coins });
  steps[NOW - 1] = ({ money, ...rest }) => ({ ...rest, gold: money });
};

/** What is on the pretend disk. */
let disk: Record<string, string>;
const failing = new Set<string>();
const file = (version: number, slot = 'run'): string => `${slot}.v${version}.json`;
const settled = (): Promise<void> => new Promise((r) => setTimeout(r));
function start(files: Record<string, string>): void {
  disk = { ...files };
  const write = (name: string, text: string | null): Promise<void> => {
    expect(pageMayWrite(name), name).toBe(true);
    if (failing.has(name)) return Promise.reject(new Error('full'));
    if (text === null) delete disk[name];
    else disk[name] = text;
    return Promise.resolve();
  };
  setPlatform(
    createDesktopPlatform(
      { write, unlock: () => Promise.resolve(), presence: () => Promise.resolve() },
      { files, steam: false },
      () => undefined,
    ),
  );
  useGame.setState({ run: null, hasSave: false, dailySave: null, notice: null });
}

beforeEach(() => start({}));
afterEach(() => {
  failing.clear();
  for (const t of [steps, breaks]) for (const k of Object.keys(t)) if (Number(k) < NOW) delete t[Number(k)];
});

describe('every released version', () => {
  // Before any pretend step: the real tables.
  const real = { steps: { ...MIGRATIONS }, breaks: { ...BREAKS } };

  it('converts to the next, or has a branch that plays it', () => {
    expect(FIRST_RELEASE).toBeLessThanOrEqual(NOW);
    for (let v = FIRST_RELEASE; v < NOW; v++)
      expect(
        real.steps[v] ?? real.breaks[v],
        `version ${v} needs a step or a break in migrations.ts`,
      ).toBeDefined();
  });

  it('has example saves, and each loads or is a known break', () => {
    const dir = new URL('fixtures/saves/', import.meta.url);
    const names = readdirSync(dir);
    for (let v = FIRST_RELEASE; v <= NOW; v++)
      expect(
        names.some((n) => n.startsWith(`v${v}-`)),
        `run npm run save-example at version ${v}`,
      ).toBe(true);
    Object.assign(steps, real.steps);
    Object.assign(breaks, real.breaks);
    for (const name of names) {
      const r = loadSave(ctx, readFileSync(new URL(name, dir), 'utf8'));
      if (r.ok) expect(name).toContain(`v${r.from}-`);
      else expect(r, name).toMatchObject({ reason: OUTDATED, branch: expect.any(String) as string });
    }
  });
});

describe('loadSave across versions', () => {
  it('runs the steps in order and then checks the run', () => {
    canConvert();
    expect(loadSave(ctx, oldText(NOW - 2))).toEqual({ ok: true, run, savedAt: 1000, from: NOW - 2 });
    steps[NOW - 1] = (r) => r;
    expect(loadSave(ctx, oldText(NOW - 2))).toEqual({ ok: false, reason: 'invalid save: field gold' });
    steps[NOW - 1] = () => {
      throw new Error('no');
    };
    expect(loadSave(ctx, oldText(NOW - 1))).toMatchObject({ ok: false });
  });

  it('names the branch of the version where the steps stopped', () => {
    canConvert();
    delete steps[NOW - 1];
    breaks[NOW - 1] = 'early-2';
    breaks[NOW - 2] = 'early-1';
    expect(loadSave(ctx, oldText(NOW - 2))).toEqual({ ok: false, reason: OUTDATED, branch: 'early-2' });
    expect(loadSave(ctx, oldText(NOW + 1))).toEqual({ ok: false, reason: NEWER });
  });
});

describe('the run the title offers', () => {
  const g = useGame.getState;

  it('converts an older one, saves it as this version and removes the old file', async () => {
    canConvert();
    start({ [file(NOW - 2)]: oldText(NOW - 2) });
    g().init();
    await settled();
    expect(g()).toMatchObject({ hasSave: true, notice: null });
    expect(Object.keys(disk)).toEqual([file(NOW)]);
    expect(loadSave(ctx, disk[file(NOW)] ?? '')).toEqual({ ok: true, run, savedAt: 1000, from: NOW });
    g().continueRun();
    expect(g().run).toEqual(run);
  });

  it('keeps the old file while the converted one is not on disk', async () => {
    canConvert();
    failing.add(file(NOW));
    start({ [file(NOW - 2)]: oldText(NOW - 2) });
    g().init();
    await settled();
    expect(g().hasSave).toBe(true);
    expect(Object.keys(disk)).toEqual([file(NOW - 2)]);
  });

  it('removes what a conversion cut short left behind, and no other run', async () => {
    canConvert();
    start({
      [file(NOW)]: serializeSave(run, 2000),
      [file(NOW - 1)]: oldText(NOW - 2),
      [file(NOW - 2)]: oldText(NOW - 2, 8),
    });
    g().init();
    await settled();
    expect(Object.keys(disk).sort()).toEqual([file(NOW - 2), file(NOW)]);
  });

  it('keeps one it can’t convert, and says which branch plays it until a new run starts', async () => {
    breaks[NOW - 1] = 'before-gold';
    const old = { [file(NOW - 1)]: oldText(NOW - 1) };
    start(old);
    const notice =
      "Your run needs an older version. Pick the branch before-gold in Steam's Betas tab to finish it.";
    g().init();
    expect(g()).toMatchObject({ hasSave: false, notice });
    // A daily is no new run of your own.
    g().startDaily('2026-12-25');
    g().toTitle();
    expect(g().notice).toBe(notice);
    g().startNew(5, 0);
    g().pickWarlord('widow');
    g().abandonRun();
    g().init();
    expect(g()).toMatchObject({ hasSave: false, notice: null });
    await settled();
    expect(disk).toMatchObject(old);
    // Started again later, with only the files to go by.
    start(disk);
    g().init();
    expect(g().notice).toBeNull();
  });

  it('puts a broken one aside under a free name, and tells of it', async () => {
    start({ [file(NOW)]: '{"cut', [`run.v${NOW}.broken.json`]: 'an earlier one' });
    g().init();
    // The page sets itself up twice in development: the notice stays.
    g().init();
    expect(g().hasSave).toBe(false);
    expect(g().notice).toContain("couldn't be loaded");
    await settled();
    expect(disk).toEqual({
      [`run.v${NOW}.broken.json`]: 'an earlier one',
      [`run.v${NOW}.broken2.json`]: '{"cut',
    });
  });

  it('a new run started at once is not taken for the broken one', async () => {
    start({ [file(NOW)]: '{"cut' });
    g().init();
    g().startNew(5, 0);
    g().pickWarlord('widow');
    await settled();
    expect(JSON.parse(disk[file(NOW)] ?? '')).toMatchObject({ run: { seed: 5 } });
    expect(disk[`run.v${NOW}.broken.json`]).toBe('{"cut');
  });

  it('leaves a newer one alone, without a word, and opens the newest it can', async () => {
    canConvert();
    const files = { [file(NOW + 1)]: '{"new":1}', [file(NOW - 1)]: '7', [file(NOW - 2)]: oldText(NOW - 2) };
    start(files);
    const found = findRun(ctx, 'run');
    expect(found.run).toEqual(run);
    await settled();
    expect(Object.keys(disk).sort()).toEqual(
      [file(NOW), file(NOW + 1), `run.v${NOW - 1}.broken.json`].sort(),
    );
    start({ [file(NOW + 1)]: '{"new":1}' });
    expect(findRun(ctx, 'run')).toEqual({ run: null, notice: null });
  });

  it('converts a daily too, and drops one it can’t', async () => {
    const day = '2026-12-25';
    const { gold, ...rest } = newDailyRun(ctx, day);
    const old = JSON.stringify({
      version: NOW - 2,
      savedAt: 1,
      run: { ...rest, coins: gold, version: NOW - 2 },
    });
    canConvert();
    start({ [file(NOW - 2, 'daily')]: old });
    g().init();
    expect(g()).toMatchObject({ dailySave: day, hasSave: false, notice: null });
    delete steps[NOW - 1];
    start({ [file(NOW - 2, 'daily')]: old });
    g().init();
    expect(g().dailySave).toBeNull();
    expect(g().notice).toContain('daily run was from an older version');
    await settled();
    expect(disk).toEqual({});
  });

  it('works in the browser’s one place as well', () => {
    const kept = new Map([['marchwright:save:run', oldText(NOW - 1)]]);
    vi.stubGlobal('localStorage', fakeStorage(kept));
    setPlatform(createBrowserPlatform());
    expect(findRun(ctx, 'run')).toMatchObject({
      run: null,
      notice: expect.stringContaining('older') as string,
    });
    expect(kept.size).toBe(1);
    kept.set('marchwright:save:run', oldText(NOW - 2));
    canConvert();
    expect(findRun(ctx, 'run').run).toEqual(run);
    expect(loadSave(ctx, kept.get('marchwright:save:run') ?? '')).toMatchObject({ run, from: NOW });
    vi.unstubAllGlobals();
  });

  it('a converted run goes on with the record it had', () => {
    startRecord({ ...run, version: NOW - 1 }, 1000);
    recordAbandon(run, 2000);
    expect(listRuns()).toHaveLength(1);
    expect(listRuns()[0]).toMatchObject({ outcome: 'abandoned', version: NOW - 1 });
  });
});

describe('shared files of a newer version', () => {
  const kept = (name: string): unknown => JSON.parse(disk[`${name}.json`] ?? 'null');

  it('keep unknown fields, unknown values and values past this version’s limits', () => {
    start({ 'keys.json': '{"a":1,"b":"odd","c":{"x":1,"y":2},"gone":1}' });
    const read = (): object => ({ a: 1, b: 'default', c: { x: 1 }, gone: 1 });
    setShared(getPlatform().store, 'keys', read, { a: 2, b: 'default', c: { x: 5 }, d: 4 });
    expect(kept('keys')).toEqual({ a: 2, b: 'odd', c: { x: 5, y: 2 }, d: 4 });
  });

  it('trials, daily scores and history', async () => {
    const day = '2026-12-24';
    start({
      'trial.json': '{"unlocked":99,"chosen":99,"seals":[1]}',
      'daily-scores.json': JSON.stringify({ [day]: { best: 5, tries: 1, sent: true }, table: 'x' }),
      'history.json': '{"active":null,"runs":[{"id":"1-1","seed":1,"startedAt":1,"new":1}],"more":2}',
    });
    const g = useGame.getState;
    g().init();
    g().chooseTrial(1);
    expect(kept('trial')).toEqual({ unlocked: 99, chosen: 1, seals: [1] });
    g().startDaily(day);
    await settled();
    expect(kept('daily-scores')).toEqual({ [day]: { best: 5, tries: 2, sent: true }, table: 'x' });
    expect(kept('history')).toMatchObject({ more: 2, runs: [{ daily: day }, { id: '1-1', new: 1 }] });
  });

  it('settings, keys and sound', async () => {
    start({
      'settings.json': '{"battleSpeed":8,"screenShake":true,"subtitles":"big"}',
      'graphics.json': '{}',
      'keys.json': '{"library":"k","dance":"z"}',
      'audio.json': '{"master":0.4,"musicMode":"bosses","voices":0.3}',
    });
    const platform = getPlatform();
    vi.resetModules();
    const fresh = await import('../src/platform');
    fresh.setPlatform(platform);
    const { setSettings } = await import('../src/ui/settings');
    const { bindKey } = await import('../src/ui/keys');
    const { audio } = await import('../src/audio/engine');
    setSettings({ screenShake: false });
    bindKey('mute', 'n');
    audio.set({ master: 0.5 });
    expect(kept('settings')).toMatchObject({ battleSpeed: 8, screenShake: false, subtitles: 'big' });
    expect(kept('keys')).toMatchObject({ library: 'k', mute: 'n', dance: 'z' });
    expect(kept('audio')).toMatchObject({ master: 0.5, musicMode: 'bosses', voices: 0.3 });
  });
});
