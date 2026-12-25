/** The daily table (spec 0165) through Steam's library, which answers null or an empty list when a call fails. */
import { setTimeout as wait } from 'node:timers/promises';
import type { LeaderboardEntry, SteamworksSDK } from 'steamworks-ffi-node';
import type { Board, BoardRow } from '../src/platform/board';

/** Valve's numbers for them, since importing the library's own would load it. */
const HIGHEST_FIRST = 2;
const NUMERIC = 1;
const GLOBAL = 0;
const FRIENDS = 2;
const KEEP_BEST = 1;

const TOP = 10;
/** Names of strangers come a moment after their scores. */
const NAMES_MS = 2000;

export function openBoard(sdk: SteamworksSDK, id: string): Board {
  const { leaderboards: boards, friends: people } = sdk;
  const find = (table: string) => boards.findOrCreateLeaderboard(table, HIGHEST_FIRST, NUMERIC);
  const best = (handle: bigint, n: number) => boards.downloadLeaderboardEntries(handle, GLOBAL, 1, n);
  const own = async (handle: bigint) =>
    (await boards.downloadLeaderboardEntriesForUsers(handle, [id])).find((e) => e.steamId === id);

  const nameOf = (steamId: string): string | null => {
    const name = people.getFriendPersonaName(steamId);
    return name === '' || name === '[unknown]' ? null : name;
  };
  const row = (e: LeaderboardEntry): BoardRow => ({
    rank: e.globalRank,
    name: nameOf(e.steamId),
    score: e.score,
    me: e.steamId === id,
  });

  // One at a time: a table read while a score is on its way would miss it.
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const next = last.then(work);
    last = next.catch(() => undefined);
    return next;
  };

  return {
    submit: (table, score) =>
      inTurn(async () => {
        const board = await find(table);
        if (!board) return 'offline';
        if (await own(board.handle)) return 'already';
        // No row of yours, or no answer? A table with scores in it must be able to show one.
        if (board.entryCount > 0 && (await best(board.handle, 1)).length === 0) return 'offline';
        const sent = await boards.uploadScore(board.handle, score, KEEP_BEST);
        if (!sent) return 'offline';
        return sent.scoreChanged ? 'posted' : 'already';
      }),
    read: (table) =>
      inTurn(async () => {
        const board = await find(table);
        if (!board) return 'offline';
        if (board.entryCount === 0) return { top: [], friends: [], mine: null };
        const top = await best(board.handle, TOP);
        if (top.length === 0) return 'offline';
        const friends = (await boards.downloadLeaderboardEntries(board.handle, FRIENDS, 0, 0)).filter(
          (e) => e.steamId !== id,
        );
        const mine = top.find((e) => e.steamId === id) ?? (await own(board.handle));
        for (let left = NAMES_MS; left > 0 && top.some((e) => nameOf(e.steamId) === null); left -= 100)
          await wait(100);
        return { top: top.map(row), friends: friends.map(row), mine: mine ? row(mine) : null };
      }),
  };
}
