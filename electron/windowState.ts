/** What `local/window.json` keeps (spec 0165): the mode, and the size and place of the window when it isn't fullscreen. */
import type { WindowMode } from '../src/platform/desktop';

export const MIN_WIDTH = 1280;
export const MIN_HEIGHT = 720;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WindowState {
  readonly mode: WindowMode;
  /** Missing until the player has had a window. */
  readonly box: Box | null;
}

export const FIRST_START: WindowState = { mode: 'fullscreen', box: null };

/** The saved state, or the first start's for anything missing or broken. */
export function parseWindowState(text: string | null): WindowState {
  let raw: unknown;
  try {
    raw = JSON.parse(text ?? 'null');
  } catch {
    return FIRST_START;
  }
  if (typeof raw !== 'object' || raw === null) return FIRST_START;
  const { mode, box } = raw as { mode?: unknown; box?: unknown };
  return { mode: mode === 'windowed' ? 'windowed' : 'fullscreen', box: parseBox(box) };
}

function parseBox(raw: unknown): Box | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { x, y, width, height } = raw as Record<string, unknown>;
  const whole = (v: unknown): v is number => Number.isSafeInteger(v);
  return whole(x) && whole(y) && whole(width) && whole(height) ? { x, y, width, height } : null;
}

/** How much of the window must be on a screen, across and down, for the player to find and drag it. */
const REACH = 100;

/** Where the window opens: its saved place if a screen still shows its top edge, else the middle of the main screen. */
export function placeWindow(saved: Box | null, screens: readonly Box[], main: Box): Box {
  const width = Math.max(MIN_WIDTH, saved?.width ?? Math.round(main.width * 0.8));
  const height = Math.max(MIN_HEIGHT, saved?.height ?? Math.round(main.height * 0.8));
  if (saved) {
    const seen = screens.some(
      (s) =>
        Math.min(saved.x + width, s.x + s.width) - Math.max(saved.x, s.x) >= REACH &&
        saved.y >= s.y &&
        saved.y <= s.y + s.height - REACH,
    );
    if (seen) return { x: saved.x, y: saved.y, width, height };
  }
  const w = Math.max(MIN_WIDTH, Math.min(width, main.width));
  const h = Math.max(MIN_HEIGHT, Math.min(height, main.height));
  return {
    x: main.x + Math.max(0, Math.round((main.width - w) / 2)),
    y: main.y + Math.max(0, Math.round((main.height - h) / 2)),
    width: w,
    height: h,
  };
}

/** F11 and Alt+Enter switch between fullscreen and a window. */
export function isSwitchKey(e: { type: string; key: string; alt: boolean; isAutoRepeat: boolean }): boolean {
  return e.type === 'keyDown' && !e.isAutoRepeat && (e.key === 'F11' || (e.key === 'Enter' && e.alt));
}
