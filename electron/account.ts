/**
 * Whose saves to open (spec 0165): each Steam account has its own folder. Without Steam it is the last
 * account's, or `offline` on a computer that has never seen one.
 */
import { mkdir, rename, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ACHIEVEMENTS, isPlayerFile, isRunFile } from '../src/platform/files';
import { codeOf, namesIn, putText, readText } from './files';

const OFFLINE = 'offline';

/** A Steam ID is 17 digits. Anything else could name another folder. */
export const isAccount = (v: unknown): v is string => typeof v === 'string' && /^\d{17}$/.test(v);

export interface Account {
  /** The folder of its saves. */
  readonly dir: string;
  /** A run played before the first start with Steam was left behind: the account had saves of its own. */
  readonly leftRun: boolean;
}

export async function openAccount(root: string, steamId: string | null): Promise<Account> {
  if (steamId !== null && !isAccount(steamId)) throw new Error('Steam gave an account that is not a number');
  const note = join(root, 'local', 'account.json');
  const kept = await readText(note);
  const last = lastAccount(kept);
  const dirOf = (account: string): string => join(root, 'saves', account);
  if (steamId === null) return { dir: dirOf(last ?? OFFLINE), leftRun: false };

  const dir = dirOf(steamId);
  // Only the first account on this computer takes over what was played before it: a second one never sees it.
  const leftRun = last === null && (await takeOver(dirOf(OFFLINE), dir));
  // Noted last, so a start cut short takes over again. Doing it twice changes nothing.
  if (last !== steamId) await putText(note, JSON.stringify({ account: steamId }), kept);
  return { dir, leftRun };
}

function lastAccount(text: string | null): string | null {
  const v: unknown = text === null ? null : JSON.parse(text);
  const account = typeof v === 'object' && v !== null ? (v as { account?: unknown }).account : null;
  return isAccount(account) ? account : null;
}

/** Brings the offline saves to an account. True when a run stays behind. */
async function takeOver(offline: string, dir: string): Promise<boolean> {
  const names = (await namesIn(offline)).filter(isPlayerFile);
  if (names.length === 0) return false;
  if (!(await namesIn(dir)).some(isPlayerFile)) {
    await moveAll(offline, dir);
    return false;
  }
  for (const [name, merge] of Object.entries(MERGE)) {
    const mine = await readText(join(offline, name));
    if (mine === null) continue;
    const theirs = await readText(join(dir, name));
    const text = theirs === null ? mine : JSON.stringify(merge(JSON.parse(theirs), JSON.parse(mine)));
    if (text !== theirs) await putText(join(dir, name), text, theirs);
  }
  return names.some(isRunFile);
}

/** The whole folder in one step, so a crash can't leave half of it behind. */
async function moveAll(from: string, to: string): Promise<void> {
  await mkdir(to, { recursive: true });
  try {
    await rmdir(to);
    await rename(from, to);
  } catch (e) {
    if (!['ENOTEMPTY', 'EEXIST'].includes(codeOf(e))) throw e;
    // Something that isn't a save lies there: leave it, and move file by file.
    for (const name of await namesIn(from)) await rename(join(from, name), join(to, name));
  }
}

type Fields = Record<string, unknown>;
const fields = (v: unknown): Fields =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Fields) : {};
const most = (a: unknown, b: unknown): unknown =>
  typeof a !== 'number' ? (b ?? a) : typeof b !== 'number' ? a : Math.max(a, b);

/** How the account's file and the offline one become one. Fields they don't share stay. */
const MERGE: Readonly<Record<string, (account: unknown, offline: unknown) => unknown>> = {
  'trial.json': (account, offline) => {
    const [a, o] = [fields(account), fields(offline)];
    return { ...o, ...a, unlocked: most(a['unlocked'], o['unlocked']) };
  },
  [ACHIEVEMENTS]: (account, offline) => [
    ...new Set([account, offline].flatMap((v): unknown[] => (Array.isArray(v) ? v : []))),
  ],
  'daily-scores.json': (account, offline) => {
    const [a, o] = [fields(account), fields(offline)];
    const day = (d: string): Fields => {
      const [mine, other] = [fields(a[d]), fields(o[d])];
      // The first try is the account's own, unless it hasn't played that day.
      const { first: _first, version: _version, sent: _sent, ...rest } = other;
      return {
        ...(mine['tries'] ? rest : other),
        ...mine,
        best: most(mine['best'], other['best']),
        tries: most(mine['tries'], other['tries']),
      };
    };
    return { ...a, ...Object.fromEntries(Object.keys(o).map((d) => [d, day(d)])) };
  },
};
