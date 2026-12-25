import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectSteam, loadSteam, relaunches, steamInstalled, TEST_APP } from '../electron/steam';

const OURS = 1234560;
const ID = '76561190000000001';

/** Steam as the game sees it. */
function steam(steamId = ID) {
  const calls = {
    init: vi.fn(() => true),
    getStatus: vi.fn(() => ({ initialized: true, appId: OURS, steamId })),
    runCallbacks: vi.fn(),
    shutdown: vi.fn(),
    restartAppIfNecessary: vi.fn(() => true),
  };
  return { calls, sdk: calls as unknown as Parameters<typeof connectSteam>[0] };
}

let logged: string[];
beforeEach(() => {
  vi.useFakeTimers();
  logged = [];
  vi.spyOn(console, 'error').mockImplementation((...text) => void logged.push(text.join(' ')));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('starting through Steam', () => {
  it('goes when Steam starts the game itself', () => {
    const { sdk, calls } = steam();
    expect(relaunches(sdk, OURS, () => true)).toBe(true);
    expect(calls.restartAppIfNecessary).toHaveBeenCalledWith(OURS);
    calls.restartAppIfNecessary.mockReturnValue(false);
    expect(relaunches(sdk, OURS, () => true)).toBe(false);
  });

  it("never relaunches Valve's test app", () => {
    const { sdk, calls } = steam();
    expect(relaunches(sdk, TEST_APP, () => true)).toBe(false);
    expect(calls.restartAppIfNecessary).not.toHaveBeenCalled();
  });

  it('goes on when the question fails', () => {
    const { sdk, calls } = steam();
    calls.restartAppIfNecessary.mockImplementation(() => {
      throw new Error('no library');
    });
    expect(relaunches(sdk, OURS, () => true)).toBe(false);
    expect(logged).toHaveLength(1);
  });

  it("stays on a computer without Steam, where Valve's library would still say go", () => {
    const { sdk, calls } = steam();
    expect(relaunches(sdk, OURS, () => false)).toBe(false);
    expect(calls.restartAppIfNecessary).not.toHaveBeenCalled();
  });

  it.skipIf(process.platform === 'win32')('finds Steam in the home folder', () => {
    const home = mkdtempSync(join(tmpdir(), 'marchwright-home-'));
    try {
      expect(steamInstalled(home)).toBe(false);
      mkdirSync(join(home, '.steam', 'root'), { recursive: true });
      writeFileSync(join(home, '.steam', 'root', 'steam.sh'), '');
      expect(steamInstalled(home)).toBe(true);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });
});

describe('connecting to Steam', () => {
  it('gives the account, and lets Steam deliver until it closes', () => {
    const { sdk, calls } = steam();
    const connected = connectSteam(sdk, OURS);
    expect(connected?.id).toBe(ID);
    expect(calls.init).toHaveBeenCalledWith({ appId: OURS });
    vi.advanceTimersByTime(1000);
    expect(calls.runCallbacks).toHaveBeenCalledTimes(10);
    connected?.close();
    vi.advanceTimersByTime(1000);
    expect(calls.runCallbacks).toHaveBeenCalledTimes(10);
    expect(calls.shutdown).toHaveBeenCalledOnce();
  });

  it('plays without Steam when it is closed, breaks or has nobody signed in', () => {
    const closed = steam();
    closed.calls.init.mockReturnValue(false);
    expect(connectSteam(closed.sdk, OURS)).toBeNull();

    const broken = steam();
    broken.calls.init.mockImplementation(() => {
      throw new Error('broken');
    });
    expect(connectSteam(broken.sdk, OURS)).toBeNull();

    const nobody = steam('0');
    expect(connectSteam(nobody.sdk, OURS)).toBeNull();
    expect(nobody.calls.shutdown).toHaveBeenCalledOnce();

    expect(vi.getTimerCount()).toBe(0);
    expect(logged).toHaveLength(3);
  });

  it("plays without Steam when Valve's file is missing, and logs no folder", async () => {
    const dir = mkdtempSync(join(tmpdir(), 'marchwright-steam-'));
    try {
      expect(await loadSteam(dir)).toBeNull();
      expect(logged).toHaveLength(1);
      expect(logged[0]).not.toContain(dir);
      for (const file of ['linux64/libsteam_api.so', 'win64/steam_api64.dll']) {
        mkdirSync(join(dir, 'redistributable_bin', file, '..'), { recursive: true });
        writeFileSync(join(dir, 'redistributable_bin', file), '');
      }
      expect(await loadSteam(dir)).not.toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
