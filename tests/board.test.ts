import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openBoard } from '../electron/board';
import { createGameCtx } from '../src/content';
import { dailyScore, newDailyRun, newRun, serializeSave, type RunState } from '../src/core';
import { setPlatform } from '../src/platform';
import { isScore, isTable, tableOf, type Submitted } from '../src/platform/board';
import { createBrowserPlatform } from '../src/platform/browser';
import { createDesktopPlatform, fileOf } from '../src/platform/electron';
import { endTry, loseTries, readScores, startTry, type DailyScores } from '../src/ui/dailyScores';
import { useGame } from '../src/ui/store';
import { fakeBridge } from './helpers';

/** Spec 0165 task 10 (AC-15, AC-16). */
const ctx = createGameCtx();
const DAY = '2026-12-25';
const V = '0.3.1';
const ME = '76561190000000001';

describe('the first try', () => {
  const first = endTry(startTry({}, DAY, V), DAY, 120, true, V);

  it('is the one that gets ranked; a better second changes only the best', () => {
    expect(first[DAY]).toEqual({
      best: 120,
      tries: 1,
      finished: true,
      first: 120,
      version: V,
      sent: 'pending',
    });
    const second = endTry(startTry(first, DAY, V), DAY, 300, true, V);
    expect(second[DAY]).toEqual({ ...first[DAY], best: 300, tries: 2 });
    expect(readScores(JSON.stringify(second))).toEqual(second);
  });

  it('is unranked when the game was updated during it, and a try on the new version is no first', () => {
    const updated = endTry(startTry({}, DAY, V), DAY, 120, true, '0.4.0');
    expect(updated[DAY]).toMatchObject({ first: 120, version: V, sent: 'unranked' });
    const again = endTry(startTry(updated, DAY, '0.4.0'), DAY, 300, true, '0.4.0');
    expect(again[DAY]).toMatchObject({ first: 120, version: V, sent: 'unranked', best: 300 });
  });

  it('is unranked on a day with tries from before versions were noted', () => {
    expect(startTry({ [DAY]: { best: 90, tries: 1 } }, DAY, V)[DAY]?.sent).toBe('unranked');
    expect(endTry({ [DAY]: { best: null, tries: 1 } }, DAY, 50, true, V)[DAY]?.sent).toBe('unranked');
  });

  it('is unranked once its run is lost, but not while it is under way', () => {
    const begun = startTry(first, '2026-12-26', V);
    expect(loseTries(begun, '2026-12-26')).toEqual(begun);
    expect(loseTries(begun, undefined)).toEqual({
      ...begun,
      '2026-12-26': { ...begun['2026-12-26'], sent: 'unranked' },
    });
  });
});

describe('what may be sent', () => {
  it('is a daily table and a whole number', () => {
    expect(tableOf('2027-03-01', V)).toBe('daily_2027-03-01_0.3.1');
    for (const ok of [tableOf(DAY, V), tableOf(DAY, '1.0.0-beta.2')]) expect(isTable(ok)).toBe(true);
    for (const bad of [
      'daily_x_0.3.1',
      `daily_${DAY}_`,
      `daily_${DAY}_0.1/..`,
      `x${tableOf(DAY, V)}`,
      7,
      null,
    ])
      expect(isTable(bad)).toBe(false);
    for (const bad of [-1, 1.5, 2 ** 31, NaN, '5', null]) expect(isScore(bad)).toBe(false);
    expect([0, 1234].every(isScore)).toBe(true);
  });
});

describe('the game', () => {
  const g = useGame.getState;
  let answer: Submitted;
  let files: Record<string, string>;
  const submit = vi.fn((_table: string, _score: number) => Promise.resolve(answer));

  /** A start of the game with what is on disk. */
  async function start(version = V): Promise<void> {
    const write = (name: string, text: string | null): Promise<void> => {
      if (text === null) delete files[name];
      else files[name] = text;
      return Promise.resolve();
    };
    setPlatform(
      createDesktopPlatform(
        fakeBridge({ write, boardSubmit: submit }),
        { files: { ...files }, steam: true, version },
        () => undefined,
      ),
    );
    useGame.setState({ run: null, dailyScores: {}, dailySave: null, notice: null });
    g().init();
    await g().sendScores();
  }
  const scores = (): DailyScores => readScores(files['daily-scores.json'] ?? null);

  beforeEach(() => {
    answer = 'posted';
    files = {};
    submit.mockClear();
  });
  afterEach(() => {
    setPlatform(createBrowserPlatform());
    useGame.setState({ run: null, dailyScores: {}, dailySave: null, notice: null });
  });

  it('sends a first try finished offline on a later start, once', async () => {
    answer = 'offline';
    await start();
    g().startDaily(DAY);
    const { total } = dailyScore(ctx, g().run!);
    g().abandonRun();
    await g().sendScores();
    expect(scores()[DAY]).toMatchObject({ first: total, sent: 'pending' });

    answer = 'posted';
    submit.mockClear();
    // An update meanwhile: it still goes to its own version's table.
    await start('0.4.0');
    expect(submit.mock.calls).toEqual([[tableOf(DAY, V), total]]);
    expect(scores()[DAY]?.sent).toBe('posted');
    await start('0.4.0');
    expect(submit).toHaveBeenCalledOnce();
  });

  it('counts as sent when Steam already has a score of yours', async () => {
    answer = 'already';
    await start();
    g().startDaily(DAY);
    g().abandonRun();
    await g().sendScores();
    expect(scores()[DAY]?.sent).toBe('posted');
  });

  it('ends an unfinished daily with its score when another begins, for its own day', async () => {
    await start();
    g().startDaily(DAY);
    const { total } = dailyScore(ctx, g().run!);
    g().toTitle();
    g().startDaily('2026-12-26');
    await g().sendScores();
    expect(submit.mock.calls).toEqual([[tableOf(DAY, V), total]]);
    expect(scores()[DAY]).toMatchObject({ best: total, first: total, sent: 'posted' });
    expect(scores()['2026-12-26']).toEqual({ best: null, tries: 1, version: V });
    // Starting over is a second try: the first one is what counts.
    g().startDaily('2026-12-26');
    g().abandonRun();
    await g().sendScores();
    expect(submit).toHaveBeenCalledTimes(2);
    expect(scores()['2026-12-26']).toMatchObject({ tries: 2, sent: 'posted' });
  });

  it('sends nothing for a daily that can’t be opened any more', async () => {
    const run = { ...newDailyRun(ctx, DAY), units: 'broken' } as unknown as RunState;
    files = {
      [fileOf('daily')]: serializeSave(run, 1),
      'daily-scores.json': JSON.stringify(startTry({}, DAY, V)),
    };
    await start();
    expect(g().dailySave).toBeNull();
    expect(scores()[DAY]?.sent).toBe('unranked');
    expect(submit).not.toHaveBeenCalled();
  });

  it('sends nothing for a run of your own', async () => {
    await start();
    useGame.setState({ run: newRun(ctx, 5) });
    g().abandonRun();
    await g().sendScores();
    expect(submit).not.toHaveBeenCalled();
  });
});

describe('Steam’s table', () => {
  interface Row {
    steamId: string;
    globalRank: number;
    score: number;
  }
  const stranger = (n: number): Row => ({ steamId: `7656119100000000${n}`, globalRank: n, score: 500 - n });
  const mine: Row = { steamId: ME, globalRank: 40, score: 60 };

  function steam(over: { rows?: Row[]; own?: Row[]; friends?: Row[]; found?: boolean; count?: number } = {}) {
    const { rows = [], own = [], friends = [], found = true, count = rows.length } = over;
    const uploadScore = vi.fn(() => Promise.resolve({ scoreChanged: true } as object | null));
    const sdk = {
      leaderboards: {
        findOrCreateLeaderboard: vi.fn(() =>
          Promise.resolve(found ? { handle: 9n, entryCount: count } : null),
        ),
        downloadLeaderboardEntries: (_h: bigint, which: number, _from: number, to: number) =>
          Promise.resolve(which === 0 ? rows.slice(0, to) : friends),
        downloadLeaderboardEntriesForUsers: () => Promise.resolve(own),
        uploadScore,
      },
      friends: {
        getFriendPersonaName: (id: string) => (id.endsWith('2') ? '[unknown]' : `name ${id.at(-1)}`),
      },
    };
    return { uploadScore, board: openBoard(sdk as unknown as Parameters<typeof openBoard>[0], ME) };
  }

  it('gets a score only while it has none of yours', async () => {
    const empty = steam();
    expect(await empty.board.submit('t', 60)).toBe('posted');
    expect(empty.uploadScore).toHaveBeenCalledWith(9n, 60, 1);
    const has = steam({ rows: [stranger(1)], own: [mine] });
    expect(await has.board.submit('t', 900)).toBe('already');
    expect(has.uploadScore).not.toHaveBeenCalled();
  });

  it('gets nothing while Steam doesn’t answer', async () => {
    const lost = steam({ found: false });
    const silent = steam({ rows: [], count: 12 });
    for (const { board, uploadScore } of [lost, silent]) {
      expect(await board.submit('t', 60)).toBe('offline');
      expect(await board.read('t')).toBe('offline');
      expect(uploadScore).not.toHaveBeenCalled();
    }
    const refused = steam();
    refused.uploadScore.mockResolvedValue(null);
    expect(await refused.board.submit('t', 60)).toBe('offline');
  });

  it('shows the top, your friends and you, and no Steam ID', async () => {
    vi.useFakeTimers();
    const { board } = steam({ rows: [stranger(1), stranger(2)], own: [mine], friends: [stranger(3), mine] });
    const read = board.read('t');
    await vi.advanceTimersByTimeAsync(5000);
    vi.useRealTimers();
    const got = await read;
    expect(got).toEqual({
      top: [
        { rank: 1, name: 'name 1', score: 499, me: false },
        { rank: 2, name: null, score: 498, me: false },
      ],
      friends: [{ rank: 3, name: 'name 3', score: 497, me: false }],
      mine: { rank: 40, name: 'name 1', score: 60, me: true },
    });
    expect(JSON.stringify(got)).not.toContain('765611');
    expect(await steam().board.read('t')).toEqual({ top: [], friends: [], mine: null });
  });
});
