/**
 * The save files on disk (spec 0165). A save is never half written: the new text goes to a temporary file, is
 * forced to disk and then takes the old one's name, and the version before it stays as `.bak`.
 */
import { mkdir, open, readdir, readFile, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { isBrokenRun, isMachineFile, isPlayerFile, isRunFile } from '../src/platform/files';

export const codeOf = (e: unknown): string =>
  (e instanceof Error && (e as NodeJS.ErrnoException).code) || 'unknown';

async function unlessMissing<T>(found: Promise<T>, otherwise: T): Promise<T> {
  try {
    return await found;
  } catch (e) {
    if (codeOf(e) === 'ENOENT') return otherwise;
    throw e;
  }
}

/** The names in a folder; none when it isn't there. */
export const namesIn = (dir: string): Promise<string[]> => unlessMissing(readdir(dir), []);

/** Windows refuses for a moment while a virus scanner or Steam holds the file. */
async function moveOver(from: string, to: string): Promise<void> {
  for (let left = 5; ; left--) {
    try {
      return await rename(from, to);
    } catch (e) {
      if (left === 0 || !['EPERM', 'EBUSY', 'EACCES'].includes(codeOf(e))) throw e;
      await wait(40);
    }
  }
}

async function writeWhole(path: string, text: string): Promise<void> {
  const temp = `${path}.tmp`;
  const file = await open(temp, 'w');
  try {
    await file.writeFile(text);
    await file.sync();
  } finally {
    await file.close();
  }
  await moveOver(temp, path);
}

/** Makes the new names in a folder last through a power cut. Windows can't open a folder, and does without. */
async function syncFolder(dir: string): Promise<void> {
  try {
    const folder = await open(dir, 'r');
    try {
      await folder.sync();
    } finally {
      await folder.close();
    }
  } catch {
    // The file itself is on disk; at worst the old version comes back.
  }
}

/** Writes `text` in place of `before`, the last good text there, which becomes the `.bak`. */
export async function putText(path: string, text: string, before: string | null): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  // A backup with no save before it is left from a file that is gone, and must not come back later.
  if (before === null) await rm(`${path}.bak`, { force: true });
  else if (before !== text) await writeWhole(`${path}.bak`, before);
  await writeWhole(path, text);
  await syncFolder(dirname(path));
}

/** Deletes a save. The backup goes first, so a crash between the two leaves a whole save. */
async function dropText(path: string): Promise<void> {
  await rm(`${path}.bak`, { force: true });
  await rm(path, { force: true });
}

function parses(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

const readRaw = (path: string): Promise<string | null> => unlessMissing(readFile(path, 'utf8'), null);

/**
 * The text of a save, or of its backup when it is cut short. A missing save stays missing even with a backup
 * there: Steam deletes a finished run on the other computer, but knows nothing of the backup.
 */
export async function readText(path: string): Promise<string | null> {
  const text = await readRaw(path);
  if (text === null || parses(text)) return text;
  const backup = await unlessMissing(readFile(`${path}.bak`, 'utf8'), null);
  return backup !== null && parses(backup) ? backup : null;
}

interface Job {
  text: string | null;
  readonly done: Promise<void>;
  readonly settle: (failed?: Error) => void;
}

function newJob(text: string | null): Job {
  let settle: Job['settle'] = () => undefined;
  const done = new Promise<void>((resolve, reject) => {
    settle = (failed) => (failed === undefined ? resolve() : reject(failed));
  });
  return { text, done, settle };
}

/** The player's folder and the machine's, read once and then written one file at a time. */
export class SaveFiles {
  /** What the page has: with the writes still on their way. */
  private readonly latest = new Map<string, string>();
  /** The last good text on disk. */
  private readonly onDisk = new Map<string, string>();
  private readonly waiting = new Map<string, Job>();
  private working: Promise<void> | null = null;

  private constructor(
    private readonly playerDir: string,
    private readonly machineDir: string,
  ) {}

  static async open(playerDir: string, machineDir: string): Promise<SaveFiles> {
    const files = new SaveFiles(playerDir, machineDir);
    const mine = (await namesIn(playerDir)).filter(isPlayerFile);
    const machine = (await namesIn(machineDir)).filter(isMachineFile);
    for (const name of [...mine, ...machine]) {
      const text = await readText(files.pathOf(name));
      if (text !== null) {
        files.latest.set(name, text);
        files.onDisk.set(name, text);
      } else if (isRunFile(name) || isBrokenRun(name)) {
        // The page puts a broken run aside and tells the player.
        const broken = await readRaw(files.pathOf(name));
        if (broken !== null) files.latest.set(name, broken);
      }
    }
    return files;
  }

  all(): Record<string, string> {
    return Object.fromEntries(this.latest);
  }

  /** Done once the text is on disk; null deletes. A newer text for a file still waiting takes its place. */
  write(name: string, text: string | null): Promise<void> {
    if (text === null) this.latest.delete(name);
    else this.latest.set(name, text);
    const waiting = this.waiting.get(name);
    if (waiting) {
      waiting.text = text;
      return waiting.done;
    }
    const job = newJob(text);
    this.waiting.set(name, job);
    this.working ??= this.work();
    return job.done;
  }

  /** Done once nothing waits any more, whether or not every write worked. */
  async flush(): Promise<void> {
    while (this.working) await this.working;
  }

  private pathOf(name: string): string {
    return join(isMachineFile(name) ? this.machineDir : this.playerDir, name);
  }

  private async work(): Promise<void> {
    for (const [name, job] of this.waiting) {
      this.waiting.delete(name);
      try {
        await this.put(name, job.text);
        job.settle();
      } catch (e) {
        job.settle(e instanceof Error ? e : new Error(String(e)));
      }
    }
    this.working = null;
  }

  private async put(name: string, text: string | null): Promise<void> {
    if (text === null) {
      await dropText(this.pathOf(name));
      this.onDisk.delete(name);
    } else {
      await putText(this.pathOf(name), text, this.onDisk.get(name) ?? null);
      this.onDisk.set(name, text);
    }
  }
}
