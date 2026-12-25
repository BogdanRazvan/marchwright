/**
 * The bridge to the desktop shell (spec 0165). `electron/preload.ts` puts it on `window.desktop`; in the
 * browser it is missing, and that is how the game knows where it runs.
 */
import type { BoardRows, Submitted } from './board';
import { createDesktopPlatform } from './electron';
import { setPlatform } from './index';
import { watchErrors } from './pageErrors';
import type { Presence } from './Platform';

export const WINDOW_MODES = ['fullscreen', 'windowed'] as const;
export type WindowMode = (typeof WINDOW_MODES)[number];
export type WindowCommand = WindowMode | 'quit';

export interface DesktopBoot {
  readonly version: string;
  readonly platform: string;
  /** Connected to Steam. Without it the game plays the same, with the saves on this computer. */
  readonly steam: boolean;
  /** Started with `--testing`, which brings the testing area back. */
  readonly testing: boolean;
  readonly windowMode: WindowMode;
  /** The saves, by file name. */
  readonly files: Readonly<Record<string, string>>;
  /** A run played before the first start with Steam stayed out of the account, which had its own saves. */
  readonly leftRun: boolean;
}

export interface DesktopBridge {
  boot(): Promise<DesktopBoot>;
  /** Keeps a save file, or deletes it with null. Fails when it didn't reach the disk. */
  write(file: string, text: string | null): Promise<void>;
  /** Done once every write is on disk. The shell calls it itself before the window closes. */
  flush(): Promise<void>;
  /** Keeps an achievement and tells Steam. Fails when it didn't reach the disk. */
  unlock(id: string): Promise<void>;
  /** Shows Steam friends what is played. */
  presence(now: Presence): Promise<void>;
  /** Sends a daily score, unless Steam already has one of yours in that table. */
  boardSubmit(table: string, score: number): Promise<Submitted>;
  boardRead(table: string): Promise<BoardRows | 'offline'>;
  /** Puts an error in the log. */
  log(text: string): Promise<void>;
  /** Opens the log's folder and copies the version, system and graphics card. Fails when the folder didn't open. */
  report(): Promise<void>;
  window(command: WindowCommand): Promise<void>;
  /** Called after every change of mode, also from F11. Returns how to stop listening. */
  onWindowChanged(fn: (mode: WindowMode) => void): () => void;
}

/** The names main and the preload talk over. The preload may only import types, so it repeats them. */
export interface DesktopChannels {
  readonly boot: 'desktop:boot';
  readonly write: 'desktop:write';
  readonly flush: 'desktop:flush';
  readonly unlock: 'desktop:unlock';
  readonly presence: 'desktop:presence';
  readonly boardSubmit: 'desktop:board.submit';
  readonly boardRead: 'desktop:board.read';
  readonly report: 'desktop:report';
  readonly window: 'desktop:window';
  readonly windowChanged: 'desktop:windowChanged';
  readonly log: 'desktop:log';
}

declare global {
  interface Window {
    readonly desktop?: DesktopBridge;
  }
}

let mode: WindowMode = 'windowed';
let leftRun = false;
let testing = false;
const listeners = new Set<() => void>();

/** Whether the game runs in the desktop shell. */
export function onDesktop(): boolean {
  return typeof window !== 'undefined' && window.desktop !== undefined;
}

/** Ask the shell how it started. Runs before the rest of the game loads; does nothing in the browser. */
export async function bootDesktop(): Promise<void> {
  const bridge = window.desktop;
  if (!bridge) return;
  // First, so that nothing that goes wrong from here on is missed.
  watchErrors(window, (text) => void bridge.log(text).catch(() => undefined));
  bridge.onWindowChanged((m) => {
    mode = m;
    for (const fn of listeners) fn();
  });
  const boot = await bridge.boot();
  mode = boot.windowMode;
  leftRun = boot.leftRun;
  testing = boot.testing;
  setPlatform(createDesktopPlatform(bridge, boot, () => trouble()));
}

let trouble = (): void => undefined;

/** Hear of saves that didn't reach the disk. */
export function onSaveTrouble(fn: () => void): void {
  trouble = fn;
}

/** Whether to tell the player about a run left out of the account; true once a start. */
export function takeLeftRun(): boolean {
  const had = leftRun;
  leftRun = false;
  return had;
}

/** Whether the title offers the testing area: in development, or when the desktop game was started with `--testing`. */
export function showsTesting(): boolean {
  return import.meta.env.DEV || testing;
}

/** False when the log's folder didn't open. */
export async function reportProblem(): Promise<boolean> {
  try {
    await window.desktop?.report();
    return true;
  } catch {
    return false;
  }
}

export function desktopWindowMode(): WindowMode {
  return mode;
}

export function watchWindowMode(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function desktopWindow(command: WindowCommand): void {
  void window.desktop?.window(command);
}
