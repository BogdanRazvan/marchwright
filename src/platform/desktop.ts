/**
 * The bridge to the desktop shell (spec 0165). `electron/preload.ts` puts it on `window.desktop`; in the
 * browser it is missing, and that is how the game knows where it runs.
 */
export const WINDOW_MODES = ['fullscreen', 'windowed'] as const;
export type WindowMode = (typeof WINDOW_MODES)[number];
export type WindowCommand = WindowMode | 'quit';

export interface DesktopBoot {
  readonly version: string;
  readonly platform: string;
  readonly windowMode: WindowMode;
}

export interface DesktopBridge {
  boot(): Promise<DesktopBoot>;
  window(command: WindowCommand): Promise<void>;
  /** Called after every change of mode, also from F11. Returns how to stop listening. */
  onWindowChanged(fn: (mode: WindowMode) => void): () => void;
}

/** The names main and the preload talk over. The preload may only import types, so it repeats them. */
export interface DesktopChannels {
  readonly boot: 'desktop:boot';
  readonly window: 'desktop:window';
  readonly windowChanged: 'desktop:windowChanged';
}

declare global {
  interface Window {
    readonly desktop?: DesktopBridge;
  }
}

let mode: WindowMode = 'windowed';
const listeners = new Set<() => void>();

/** Whether the game runs in the desktop shell. */
export function onDesktop(): boolean {
  return typeof window !== 'undefined' && window.desktop !== undefined;
}

/** Ask the shell how it started. Runs before the rest of the game loads; does nothing in the browser. */
export async function bootDesktop(): Promise<void> {
  const bridge = window.desktop;
  if (!bridge) return;
  bridge.onWindowChanged((m) => {
    mode = m;
    for (const fn of listeners) fn();
  });
  mode = (await bridge.boot()).windowMode;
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
