/**
 * The player's look setting (spec 0025): ink or pixel, kept in browser storage. Read once at start
 * up; storage that is missing, blocked or holds anything else reads as ink.
 */
import { parseLook, type Look } from '../render3d/types';

export const LOOK_KEY = 'marchwright.look';

/** Storage as far as the look needs it (window.localStorage in the browser). */
export interface LookStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function browserStorage(): LookStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readLook(storage: LookStorage | null = browserStorage()): Look {
  try {
    return parseLook(storage?.getItem(LOOK_KEY));
  } catch {
    return 'ink';
  }
}

export function writeLook(look: Look, storage: LookStorage | null = browserStorage()): void {
  try {
    storage?.setItem(LOOK_KEY, look);
  } catch {
    // Storage full or blocked: the look still changes, it just isn't remembered.
  }
}

/** Whether a key event comes from somewhere the player types (so letter hotkeys stay out of it). */
export function isTyping(target: EventTarget | null): boolean {
  if (!target || typeof (target as { tagName?: unknown }).tagName !== 'string') return false;
  const el = target as unknown as { tagName: string; isContentEditable?: boolean };
  const tag = el.tagName.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}
