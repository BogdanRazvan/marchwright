import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { statusOf } from '../electron/presence';
import { connectSteam } from '../electron/steam';
import { createGameCtx } from '../src/content';
import { newDailyRun, newRun, type RunState } from '../src/core';
import { setPlatform, type Presence } from '../src/platform';
import { createBrowserPlatform } from '../src/platform/browser';
import { createDesktopPlatform } from '../src/platform/electron';
import { presenceOf, watchPresence } from '../src/ui/presence';
import { useGame } from '../src/ui/store';
import { fakeBridge } from './helpers';

/** Spec 0165 task 9 (AC-13). */
const ctx = createGameCtx();
const { warlords } = ctx.config;
const texts = new Map(
  [...readFileSync('steam/presence.vdf', 'utf8').matchAll(/"(#\w+)"\s+"([^"]*)"/g)].map((m) => [
    m[1]!,
    m[2]!,
  ]),
);

/** The line as Steam puts it together; null when a text or a key is missing, as Steam then shows nothing. */
function shown(now: unknown): string | null {
  const status = statusOf(now);
  if (!status) return null;
  const keys: Readonly<Record<string, string>> = { ...status };
  let missing = false;
  const text = (token: string): string => {
    const found = texts.get(token);
    if (found === undefined) missing = true;
    return (found ?? '')
      .replace(/%(\w+)%/g, (_all, key: string) => {
        if (!keys[key]) missing = true;
        return keys[key] ?? '';
      })
      .replace(/\{(#\w+)\}/g, (_all, inner: string) => text(inner));
  };
  const line = text(status.steam_display);
  return missing ? null : line;
}

const led = (warlord: string | undefined, act: number): RunState => ({
  ...newRun(ctx, 7, 0, 0, warlord),
  act,
});

afterEach(() => {
  setPlatform(createBrowserPlatform());
  useGame.setState({ run: null, practice: false });
  vi.restoreAllMocks();
});

describe('what friends read', () => {
  it('is the menu, the daily run, or the act and its warlord', () => {
    expect(shown(presenceOf(null, false))).toBe('In the menu');
    expect(shown(presenceOf(newDailyRun(ctx, '2026-12-26'), false))).toBe('Playing the daily run');
    expect(shown(presenceOf(led('widow', 1), false))).toBe('Act 2, led by The Widow');
  });

  it('has every warlord under its own name', () => {
    for (const w of warlords) expect(shown(presenceOf(led(w.id, 0), false))).toBe(`Act 1, led by ${w.name}`);
    expect([...texts.keys()].filter((t) => t.startsWith('#Warlord_'))).toHaveLength(warlords.length);
  });

  it('is only the act in a run from before warlords, and the menu in a practice run', () => {
    expect(shown(presenceOf(led(undefined, 2), false))).toBe('Act 3');
    expect(shown(presenceOf(led('widow', 1), true))).toBe('In the menu');
  });
});

describe('on its way to Steam', () => {
  it('goes out at the start and then only when it changes', () => {
    const presence = vi.fn<(now: Presence) => void>();
    setPlatform({ ...createBrowserPlatform(), presence });
    const stop = watchPresence();
    const run = led('widow', 0);
    useGame.setState({ run });
    useGame.setState({ run: { ...run, gold: run.gold + 5 } });
    useGame.setState({ run: { ...run, act: 1 } });
    useGame.setState({ run: null });
    stop();
    useGame.setState({ run });
    expect(presence.mock.calls.map(([now]) => now)).toEqual([
      { state: 'menu' },
      { state: 'run', act: 1, warlord: 'widow' },
      { state: 'run', act: 2, warlord: 'widow' },
      { state: 'menu' },
    ]);
  });

  it('leaves the page only with Steam, and a failure is no trouble', async () => {
    for (const steam of [false, true]) {
      const presence = vi.fn(() => Promise.reject(new Error('refused')));
      const trouble = vi.fn();
      createDesktopPlatform(
        fakeBridge({ presence }),
        { files: {}, steam, version: '0.1.0' },
        trouble,
      ).presence({
        state: 'menu',
      });
      await Promise.resolve();
      expect(presence).toHaveBeenCalledTimes(steam ? 1 : 0);
      expect(trouble).not.toHaveBeenCalled();
    }
  });

  it('is refused when the game would never send it', () => {
    for (const bad of [
      null,
      'menu',
      {},
      { state: 'other' },
      { state: 'run', act: 0, warlord: null },
      { state: 'run', act: 1.5, warlord: null },
      { state: 'run', act: '1', warlord: null },
      { state: 'run', act: 1 },
      { state: 'run', act: 1, warlord: 'nobody' },
    ])
      expect(statusOf(bad)).toBeNull();
  });

  it('sets the text last, once the keys it names are there', () => {
    vi.useFakeTimers();
    const setRichPresence = vi.fn((_key: string, _value: string) => true);
    const sdk = {
      init: () => true,
      getStatus: () => ({ steamId: '76561190000000001' }),
      runCallbacks: () => undefined,
      shutdown: () => undefined,
      richPresence: { setRichPresence },
    } as unknown as Parameters<typeof connectSteam>[0];
    const steam = connectSteam(sdk, 1234560)!;
    steam.show(statusOf({ state: 'run', act: 2, warlord: 'widow' })!);
    expect(setRichPresence.mock.calls).toEqual([
      ['act', '2'],
      ['warlord', 'widow'],
      ['steam_display', '#Act_Led'],
    ]);
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    setRichPresence.mockReturnValue(false);
    steam.show(statusOf({ state: 'menu' })!);
    expect(log).toHaveBeenCalledOnce();
    steam.close();
    vi.useRealTimers();
  });
});
