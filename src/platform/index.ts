import { createBrowserPlatform } from './browser';
import type { Platform } from './Platform';

export { setShared } from './keepUnknown';
export type { Platform, Presence, RunSlot, SavedRun, Store, StoreName } from './Platform';

let current: Platform | null = null;

/** The active platform: the browser's, unless the desktop shell set its own (`bootDesktop`). */
export function getPlatform(): Platform {
  current ??= createBrowserPlatform();
  return current;
}

export function setPlatform(p: Platform): void {
  current = p;
}
