import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cardsOf, clean, logConsole, openLog, reportText } from '../electron/log';
import { watchErrors } from '../src/platform/pageErrors';

/** Spec 0165 task 11 (AC-6). */
const ID = '76561190000000001';

describe('what the log leaves out', () => {
  it('has no home folder, however it is written', () => {
    const home = 'C:\\Users\\Ann Lee';
    for (const path of [
      'C:\\Users\\Ann Lee\\saves',
      'c:\\users\\ann lee\\saves',
      'C:\\\\Users\\\\Ann Lee\\\\saves',
      'C:/Users/Ann Lee/saves',
      'file:///C:/Users/Ann%20Lee/saves',
    ]) {
      const text = clean(`could not open '${path}'`, home);
      expect(text).toContain('~');
      expect(text).not.toMatch(/ann/i);
    }
    expect(clean('/home/ann/a and /home/ann/b', '/home/ann')).toBe('~/a and ~/b');
    expect(clean('/a/b', '/')).toBe('/a/b');
  });

  it('has no Steam ID, and keeps other numbers', () => {
    expect(clean(`saves/${ID}/run.v1.json, user${ID}`, '')).toBe('saves/<id>/run.v1.json, user<id>');
    expect(clean('1234567890123456 and 123456789012345678', '')).toBe(
      '1234567890123456 and 123456789012345678',
    );
  });
});

describe('the log file', () => {
  let dir = '';
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'marchwright-log-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });
  const read = (name = 'main.log'): string => readFileSync(join(dir, 'logs', name), 'utf8');

  it('takes what the console complains about, cleaned', () => {
    const { error, warn } = console;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      logConsole(openLog(join(dir, 'logs')));
      console.error('no save:', new Error(`${homedir()}/saves/${ID}`));
    } finally {
      Object.assign(console, { error, warn });
    }
    expect(read()).toMatch(/^\d{4}-\d\d-\d\dT\S+Z no save: Error: ~\/saves\/<id>\n/);
    expect(read()).not.toContain(homedir());
  });

  it('keeps the last three files', () => {
    const log = openLog(join(dir, 'logs'), 10);
    for (const n of [1, 2, 3, 4, 5]) log.write(`entry ${n}`);
    expect(readdirSync(join(dir, 'logs')).sort()).toEqual(['main.1.log', 'main.2.log', 'main.log']);
    expect([read(), read('main.1.log'), read('main.2.log')].map((t) => t.trim().slice(-1))).toEqual([
      '5',
      '4',
      '3',
    ]);
  });

  it('cuts a long entry without leaving part of a Steam ID', () => {
    openLog(join(dir, 'logs')).write('x'.repeat(7990) + ID);
    expect(read()).not.toContain('7656');
    expect(read().length).toBeLessThan(8100);
  });

  it('never throws when it has nowhere to write', () => {
    expect(() => openLog('/dev/null/logs').write('x')).not.toThrow();
  });
});

describe('the report', () => {
  it('names the version, the system and the card in use first', () => {
    const gpu = {
      gpuDevice: [
        { active: false, vendorId: 0x8086, deviceId: 0x46a6 },
        {
          active: true,
          vendorId: 0x10de,
          deviceId: 0x2684,
          deviceString: 'RTX 4090',
          driverVersion: '570.1',
        },
      ],
    };
    const [version, system, card] = reportText('0.1.0', gpu).split('\n');
    expect(version).toBe('Marchwright 0.1.0');
    expect(system).toMatch(/^System: \S+/);
    expect(card).toBe('Graphics card: RTX 4090 (10de:2684) driver 570.1, 8086:46a6');
  });

  it('goes on without a graphics card to name', () => {
    for (const nothing of [null, undefined, {}, { gpuDevice: 'x' }, { gpuDevice: [] }])
      expect(cardsOf(nothing)).toBe('unknown');
  });
});

describe('errors in the page', () => {
  const { error } = console;
  afterEach(() => {
    console.error = error;
  });

  it('are sent once each, and only so many', () => {
    console.error = () => undefined;
    const page = new EventTarget();
    const send = vi.fn<(text: string) => void>();
    watchErrors(page, send);
    const fail = (e: unknown): boolean =>
      page.dispatchEvent(
        Object.assign(new Event('error'), { error: e, message: 'm', filename: 'f', lineno: 1 }),
      );
    const bug = new Error('a bug');
    fail(bug);
    fail(bug);
    fail(null);
    page.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'late' }));
    console.error('could not open', 'a run');
    expect(send.mock.calls.map(([t]) => t.split('\n')[0])).toEqual([
      'page error: Error: a bug',
      'page error: m (f:1)',
      'page rejection: late',
      'page: could not open a run',
    ]);
    for (let i = 0; i < 200; i++) fail(new Error(`bug ${i}`));
    expect(send).toHaveBeenCalledTimes(100);
  });
});
