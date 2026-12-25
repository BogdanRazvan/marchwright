/**
 * Everything platform-specific goes through here: `browser.ts` (localStorage) and `electron.ts` (save files).
 * The desktop window's own calls are in `desktop.ts`.
 */

import type { Board } from './board';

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

/** The two runs that can be under way. */
export type RunSlot = 'run' | 'daily';

/** A run on disk, of any version. */
export interface SavedRun {
  /** From its file name; null in the browser, which has one place for all. */
  readonly version: number | null;
  readonly text: string;
}

/** Text kept by name. It answers at once, so modules may read it as they load. */
export interface Store {
  get(name: StoreName): string | null;
  /** False when it couldn't be kept past this visit; `get` still gives it back until then. */
  set(name: StoreName, text: string): boolean;
  remove(name: StoreName): void;
  /** The names that hold something. */
  list(): StoreName[];
  /** Every version's saved run, newest first; `get` gives only this version's. */
  runs(slot: RunSlot): SavedRun[];
  /** Keeps `text` as this version's run in place of an older one. */
  convertRun(slot: RunSlot, old: SavedRun, text: string): void;
  /** Moves a run that can't be loaded out of the way, and never deletes it. The browser leaves it where it is. */
  putAside(slot: RunSlot, broken: SavedRun): void;
  dropRun(slot: RunSlot, old: SavedRun): void;
}

/** What Steam friends see the player doing (spec 0165). `act` counts from 1; a run from before warlords has none. */
export type Presence =
  | { readonly state: 'menu' }
  | { readonly state: 'daily' }
  | { readonly state: 'run'; readonly act: number; readonly warlord: string | null };

export interface Platform {
  readonly id: 'browser' | 'electron';
  /** The game's version; null in the browser, which is never released. */
  readonly version: string | null;
  readonly store: Store;
  readonly achievements: {
    /** Keeps it for good. True when it is new and Steam won't tell the player, so the game should. */
    unlock(id: string): boolean;
  };
  /** Tells Steam friends what is played. Does nothing without Steam. */
  presence(now: Presence): void;
  /** The daily run's table on Steam. Without Steam it answers `offline`. */
  readonly board: Board;
  /** Wall clock for save timestamps; the core never calls this. */
  now(): number;
}
