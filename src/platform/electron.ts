import { RUN_STATE_VERSION } from '../core/run/types';
import type { DesktopBridge } from './desktop';
import { STORED, type Platform, type Store, type StoreName } from './Platform';

/** The file a name is kept in. */
export const fileOf = (name: StoreName): string =>
  name === 'run' || name === 'daily' ? `${name}.v${RUN_STATE_VERSION}.json` : `${name}.json`;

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
  };
  return store;
}

/** The desktop implementation: saves are files that the shell writes. */
export function createDesktopPlatform(
  bridge: Pick<DesktopBridge, 'write'>,
  files: Readonly<Record<string, string>>,
  onTrouble: () => void,
): Platform {
  return {
    id: 'electron',
    store: fileStore((file, text) => bridge.write(file, text), files, onTrouble),
    // The shell keeps the list and tells Steam; both come with the achievements (spec 0165 task 8).
    achievements: { unlock: () => Promise.resolve() },
    now: () => Date.now(),
  };
}
