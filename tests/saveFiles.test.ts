import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openAccount } from '../electron/account';
import { SaveFiles } from '../electron/files';
import { RUN_STATE_VERSION } from '../src/core/run/types';
import { createDesktopPlatform, fileOf } from '../src/platform/electron';
import { pageMayWrite } from '../src/platform/files';
import { STORED } from '../src/platform/Platform';
import { fakeBridge } from './helpers';

/** Spec 0165 task 5: the save files, on a real disk. */
let root: string;
const at = (...p: string[]): string => join(root, ...p);
const put = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const read = (...p: string[]): string => readFileSync(at(...p), 'utf8');
const open = (): Promise<SaveFiles> => SaveFiles.open(at('mine'), at('local'));

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'marchwright-saves-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('save files (AC-9)', () => {
  it('keeps what was written, each in its folder, with the version before it', async () => {
    const files = await open();
    await files.write('trial.json', '1');
    await files.write('trial.json', '2');
    await files.write('graphics.json', '{}');
    expect(read('mine', 'trial.json')).toBe('2');
    expect(read('mine', 'trial.json.bak')).toBe('1');
    expect((await open()).all()).toEqual({ 'trial.json': '2', 'graphics.json': '{}' });
    expect(readdirSync(at('mine')).some((n) => n.endsWith('.tmp'))).toBe(false);
  });

  it('reads the backup of a save that was cut short, and never backs up the broken one', async () => {
    const files = await open();
    await files.write('run.v3.json', '{"a":1}');
    await files.write('run.v3.json', '{"a":2}');
    put(at('mine', 'run.v3.json'), '{"a":');
    const again = await open();
    expect(again.all()).toEqual({ 'run.v3.json': '{"a":1}' });
    await again.write('run.v3.json', '{"a":3}');
    expect(read('mine', 'run.v3.json')).toBe('{"a":3}');
    expect(read('mine', 'run.v3.json.bak')).toBe('{"a":1}');
  });

  it('deletes the backup too, and a save deleted by Steam stays gone', async () => {
    const files = await open();
    await files.write('run.v3.json', '1');
    await files.write('run.v3.json', '2');
    await files.write('run.v3.json', null);
    expect(readdirSync(at('mine'))).toEqual([]);

    put(at('mine', 'run.v3.json.bak'), '1');
    const again = await open();
    expect(again.all()).toEqual({});
    await again.write('run.v3.json', '5');
    expect(existsSync(at('mine', 'run.v3.json.bak'))).toBe(false);
  });

  it('writes the newest text of many at once, and flush waits for it', async () => {
    const files = await open();
    const sent = Array.from({ length: 200 }, (_, i) => files.write('audio.json', String(i)));
    void files.write('keys.json', '{}');
    expect(files.all()['audio.json']).toBe('199');
    await files.flush();
    expect(read('mine', 'audio.json')).toBe('199');
    expect(read('mine', 'keys.json')).toBe('{}');
    await Promise.all(sent);
  });

  it('says when a write fails, and goes on with the next', async () => {
    const files = await open();
    mkdirSync(at('mine', 'trial.json'), { recursive: true });
    await expect(files.write('trial.json', '1')).rejects.toThrow();
    await files.write('keys.json', '{}');
    expect(read('mine', 'keys.json')).toBe('{}');
  });

  it('survives being killed in the middle of writing', async () => {
    const script = at('writer.ts');
    writeFileSync(
      script,
      `import { SaveFiles } from ${JSON.stringify(join(process.cwd(), 'electron/files.ts'))};
       const run = async () => {
         const files = await SaveFiles.open(${JSON.stringify(at('mine'))}, ${JSON.stringify(at('local'))});
         for (let i = 0; ; i++) {
           await files.write('history.json', JSON.stringify({ i, pad: 'x'.repeat(300_000) }));
           if (i === 3) console.log('going');
         }
       };
       void run();`,
    );
    for (const ms of [0, 7, 16]) {
      const child = spawn(process.execPath, ['--import', 'tsx', script], {
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      await new Promise((going) => child.stdout.once('data', going));
      await new Promise((r) => setTimeout(r, ms));
      const gone = new Promise((exit) => child.once('exit', exit));
      child.kill('SIGKILL');
      await gone;
      const { i, pad } = JSON.parse(read('mine', 'history.json')) as { i: number; pad: string };
      expect(pad).toHaveLength(300_000);
      expect(i).toBeGreaterThanOrEqual(3);
    }
  }, 30_000);
});

describe('a folder for each account (AC-11)', () => {
  const [A, B] = ['76561190000000001', '76561190000000002'];
  const names = (account: string): string[] => readdirSync(at('saves', account)).sort();

  it('without Steam opens the last account, or offline before there is one', async () => {
    expect((await openAccount(root, null)).dir).toBe(at('saves', 'offline'));
    await openAccount(root, A);
    expect((await openAccount(root, null)).dir).toBe(at('saves', A));
    put(at('local', 'account.json'), '{"account":"../../elsewhere"}');
    expect((await openAccount(root, null)).dir).toBe(at('saves', 'offline'));
    await expect(openAccount(root, '../x')).rejects.toThrow();
  });

  it('moves the offline saves into the first account only', async () => {
    put(at('saves', 'offline', 'run.v3.json'), '1');
    put(at('saves', 'offline', 'keys.json'), '{}');
    expect(await openAccount(root, A)).toEqual({ dir: at('saves', A), leftRun: false });
    expect(names(A)).toEqual(['keys.json', 'run.v3.json']);
    expect(existsSync(at('saves', 'offline'))).toBe(false);

    put(at('saves', 'offline', 'run.v3.json'), '2');
    expect((await openAccount(root, B)).leftRun).toBe(false);
    expect(existsSync(at('saves', B))).toBe(false);
    expect((await openAccount(root, null)).dir).toBe(at('saves', B));
  });

  it('moves them past other things in the account folder', async () => {
    put(at('saves', 'offline', 'trial.json'), '{}');
    put(at('saves', A, 'run.v3.json.bak'), '1');
    await openAccount(root, A);
    expect(names(A)).toEqual(['run.v3.json.bak', 'trial.json']);
  });

  it('merges into an account that has saves, and leaves the run', async () => {
    const save = (who: string, name: string, v: unknown): void =>
      put(at('saves', who, name), JSON.stringify(v));
    save('offline', 'run.v3.json', 'offline run');
    save('offline', 'trial.json', { unlocked: 4, chosen: 4, later: 1 });
    save('offline', 'achievements.json', ['a', 'b']);
    save('offline', 'daily-scores.json', {
      '2026-12-24': { best: 90, tries: 1 },
      '2026-12-25': { best: null, tries: 1, first: 70, version: '1', sent: 'pending' },
    });
    save(A, 'run.v3.json', 'account run');
    save(A, 'trial.json', { unlocked: 2, chosen: 1 });
    save(A, 'achievements.json', ['b', 'c']);
    save(A, 'daily-scores.json', { '2026-12-25': { best: 50, tries: 3, sent: true } });

    expect((await openAccount(root, A)).leftRun).toBe(true);
    const got = (name: string): unknown => JSON.parse(read('saves', A, name));
    expect(got('run.v3.json')).toBe('account run');
    expect(got('trial.json')).toEqual({ unlocked: 4, chosen: 1, later: 1 });
    expect(got('achievements.json')).toEqual(['b', 'c', 'a']);
    expect(got('daily-scores.json')).toEqual({
      '2026-12-24': { best: 90, tries: 1 },
      '2026-12-25': { best: 50, tries: 3, sent: true },
    });
    expect(read('saves', 'offline', 'run.v3.json')).toBe('"offline run"');
    // Told once.
    expect((await openAccount(root, A)).leftRun).toBe(false);
  });
});

describe('the page side', () => {
  it('may write every name the game keeps, and nothing else', () => {
    for (const name of STORED) expect(pageMayWrite(fileOf(name)), name).toBe(name !== 'achievements');
    for (const bad of [
      '../run.v3.json',
      'run.v3.json.bak',
      'run.json',
      'window.json',
      'account.json',
      '',
      7,
      null,
    ])
      expect(pageMayWrite(bad), String(bad)).toBe(false);
  });

  it('answers at once and sends each change in order', async () => {
    const write = vi.fn((_file: string, _text: string | null) => Promise.resolve());
    const trouble = vi.fn();
    const run = `run.v${RUN_STATE_VERSION}.json`;
    const { store } = createDesktopPlatform(
      fakeBridge({ write }),
      { files: { [run]: '1', 'run.v1.json': 'old' }, steam: false, version: '0.1.0' },
      trouble,
    );
    expect(store.get('run')).toBe('1');
    expect(store.set('trial', '2')).toBe(true);
    store.remove('run');
    store.remove('daily');
    expect([store.get('run'), store.get('trial'), store.list()]).toEqual([null, '2', ['trial']]);
    expect(write.mock.calls).toEqual([
      ['trial.json', '2'],
      [run, null],
    ]);
    write.mockRejectedValueOnce(new Error('full'));
    store.set('keys', '{}');
    await vi.waitFor(() => expect(trouble).toHaveBeenCalledOnce());
  });
});
