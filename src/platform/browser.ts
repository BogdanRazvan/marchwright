import { STORED, type Platform, type Store, type StoreName } from './Platform';

/** Where each name lives in localStorage. These are the keys from before the store, so nothing kept is lost. */
const KEYS: Readonly<Record<StoreName, string>> = {
  run: 'marchwright:save:run',
  daily: 'marchwright:save:daily',
  trial: 'marchwright:save:trial',
  'daily-scores': 'marchwright:save:daily-scores',
  history: 'marchwright:history',
  achievements: 'marchwright:achievements',
  settings: 'marchwright:settings',
  keys: 'marchwright:keys',
  audio: 'marchwright:audio',
  graphics: 'marchwright:graphics',
  testing: 'marchwright.testing',
};

/** localStorage, with memory for what it refuses (blocked or full). */
function browserStore(): Store {
  const mem = new Map<StoreName, string>();
  const store: Store = {
    get(name) {
      const held = mem.get(name);
      if (held !== undefined) return held;
      try {
        return localStorage.getItem(KEYS[name]);
      } catch {
        return null;
      }
    },
    set(name, text) {
      try {
        localStorage.setItem(KEYS[name], text);
        mem.delete(name);
        return true;
      } catch {
        mem.set(name, text);
        return false;
      }
    },
    remove(name) {
      mem.delete(name);
      try {
        localStorage.removeItem(KEYS[name]);
      } catch {
        // Blocked storage holds nothing to remove.
      }
    },
    list: () => STORED.filter((name) => store.get(name) !== null),
    runs(slot) {
      const text = store.get(slot);
      return text === null ? [] : [{ version: null, text }];
    },
    convertRun: (slot, _old, text) => void store.set(slot, text),
    // One place for all versions: it stays until the next run takes it.
    putAside: () => undefined,
    dropRun: (slot) => store.remove(slot),
  };
  return store;
}

/** Browser implementation: localStorage saves, achievements remembered locally. */
export function createBrowserPlatform(): Platform {
  const store = browserStore();
  return {
    id: 'browser',
    store,
    achievements: {
      unlock: (id) => {
        const raw = store.get('achievements');
        const list = raw ? (JSON.parse(raw) as string[]) : [];
        if (!list.includes(id)) store.set('achievements', JSON.stringify([...list, id]));
        return Promise.resolve();
      },
    },
    now: () => Date.now(),
  };
}
