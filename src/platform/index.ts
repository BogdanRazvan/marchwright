import { createBrowserPlatform } from './browser';
import type { Platform } from './Platform';

export type { Platform, Store, StoreName } from './Platform';

let current: Platform | null = null;

/** The active platform. Electron will provide its own implementation here later. */
export function getPlatform(): Platform {
  current ??= createBrowserPlatform();
  return current;
}

export function setPlatform(p: Platform): void {
  current = p;
}
