import type { Platform } from './Platform';

const PREFIX = 'marchwright:';

/** Browser implementation: localStorage saves, achievements logged and remembered locally. */
export function createBrowserPlatform(storage: Storage | null = safeStorage()): Platform {
  const mem = new Map<string, string>();
  const get = (k: string): string | null => {
    try {
      return storage ? storage.getItem(PREFIX + k) : (mem.get(k) ?? null);
    } catch {
      return mem.get(k) ?? null;
    }
  };
  const set = (k: string, v: string): void => {
    try {
      if (storage) storage.setItem(PREFIX + k, v);
      else mem.set(k, v);
    } catch {
      mem.set(k, v);
    }
  };
  const del = (k: string): void => {
    try {
      storage?.removeItem(PREFIX + k);
    } catch {
      /* ignore */
    }
    mem.delete(k);
  };
  return {
    id: 'browser',
    saves: {
      load: (slot) => Promise.resolve(get(`save:${slot}`)),
      save: (slot, data) => Promise.resolve(set(`save:${slot}`, data)),
      remove: (slot) => Promise.resolve(del(`save:${slot}`)),
    },
    achievements: {
      unlock: (id) => {
        const raw = get('achievements');
        const list = raw ? (JSON.parse(raw) as string[]) : [];
        if (!list.includes(id)) set('achievements', JSON.stringify([...list, id]));
        return Promise.resolve();
      },
    },
    now: () => Date.now(),
  };
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
