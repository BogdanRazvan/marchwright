import { RUN_STATE_VERSION } from '../core/run/types';
import type { DesktopBoot, DesktopBridge } from './desktop';
import { ACHIEVEMENTS, withAchievement } from './files';
import { STORED, type Platform, type RunSlot, type Store, type StoreName } from './Platform';

const runFile = (slot: RunSlot, version: number | null): string =>
  `${slot}.v${version ?? RUN_STATE_VERSION}.json`;

/** The file a name is kept in. */
export const fileOf = (name: StoreName): string =>
  name === 'run' || name === 'daily' ? runFile(name, RUN_STATE_VERSION) : `${name}.json`;

/**
 * Every file in memory (spec 0165): reads answer at once, and each write goes to the shell in order.
 * `onTrouble` hears of a write that didn't reach the disk.
 */
function fileStore(
  write: DesktopBridge['write'],
  files: Readonly<Record<string, string>>,
  onTrouble: () => void,
): Store {
  const kept = new Map(Object.entries(files));
  /** Keeps `text` in `to`, and only once it is on disk deletes `from`: a full disk must not cost the run. */
  const move = (from: string, to: string, text: string): void => {
    kept.delete(from);
    kept.set(to, text);
    write(to, text)
      // Unless a new run took the name meanwhile.
      .then(() => (kept.has(from) ? undefined : write(from, null)))
      .catch(onTrouble);
  };
  /** Where a broken run goes: its own copy if it has one, else the first free name. */
  const asideName = (file: string, text: string): string => {
    for (let n = 1; ; n++) {
      const name = file.replace(/json$/, `broken${n === 1 ? '' : n}.json`);
      if (!kept.has(name) || kept.get(name) === text) return name;
    }
  };
  const store: Store = {
    get: (name) => kept.get(fileOf(name)) ?? null,
    set(name, text) {
      kept.set(fileOf(name), text);
      write(fileOf(name), text).catch(onTrouble);
      return true;
    },
    remove(name) {
      if (kept.delete(fileOf(name))) write(fileOf(name), null).catch(onTrouble);
    },
    list: () => STORED.filter((name) => store.get(name) !== null),
    runs: (slot) =>
      [...kept]
        .flatMap(([file, text]) => {
          const version = new RegExp(`^${slot}\\.v(\\d+)\\.json$`).exec(file)?.[1];
          return version === undefined ? [] : [{ version: Number(version), text }];
        })
        .sort((a, b) => b.version - a.version),
    convertRun: (slot, old, text) => move(runFile(slot, old.version), fileOf(slot), text),
    putAside(slot, { version, text }) {
      const file = runFile(slot, version);
      move(file, asideName(file, text), text);
    },
    dropRun(slot, { version }) {
      if (kept.delete(runFile(slot, version))) write(runFile(slot, version), null).catch(onTrouble);
    },
  };
  return store;
}

/** The desktop implementation: saves are files that the shell writes. */
export function createDesktopPlatform(
  bridge: Pick<DesktopBridge, 'write' | 'unlock' | 'presence' | 'boardSubmit' | 'boardRead'>,
  { files, steam, version }: Pick<DesktopBoot, 'files' | 'steam' | 'version'>,
  onTrouble: () => void,
): Platform {
  let achievements = files[ACHIEVEMENTS] ?? null;
  return {
    id: 'electron',
    version,
    store: fileStore((file, text) => bridge.write(file, text), files, onTrouble),
    achievements: {
      unlock(id) {
        const next = withAchievement(achievements, id);
        if (next === null) return false;
        achievements = next;
        // The shell writes the file and tells Steam, which shows its own popup.
        bridge.unlock(id).catch(onTrouble);
        return !steam;
      },
    },
    presence(now) {
      // Nothing is lost when friends don't hear of it.
      if (steam) bridge.presence(now).catch(() => undefined);
    },
    board: {
      submit: (table, score) => bridge.boardSubmit(table, score).catch(() => 'offline' as const),
      read: (table) => bridge.boardRead(table).catch(() => 'offline' as const),
    },
    now: () => Date.now(),
  };
}
