/**
 * Everything platform-specific goes through here: `browser.ts` (localStorage) and `electron.ts` (save files).
 * The desktop window's own calls are in `desktop.ts`.
 */

/** What the game keeps, by name (spec 0165). `graphics` and `testing` belong to the machine; the rest follows the player. */
export const STORED = [
  'run',
  'daily',
  'trial',
  'daily-scores',
  'history',
  'achievements',
  'settings',
  'keys',
  'audio',
  'graphics',
  'testing',
] as const;
export type StoreName = (typeof STORED)[number];

/** Text kept by name. It answers at once, so modules may read it as they load. */
export interface Store {
  get(name: StoreName): string | null;
  /** False when it couldn't be kept past this visit; `get` still gives it back until then. */
  set(name: StoreName, text: string): boolean;
  remove(name: StoreName): void;
  /** The names that hold something. */
  list(): StoreName[];
}

export interface Platform {
  readonly id: 'browser' | 'electron';
  readonly store: Store;
  readonly achievements: {
    unlock(id: string): Promise<void>;
  };
  /** Wall clock for save timestamps; the core never calls this. */
  now(): number;
}
