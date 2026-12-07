/**
 * Graphics and motion options every 3D view reads (spec 0070), set from the menu's settings. Kept
 * here so the renderer never imports the UI.
 */
export type QualityMode = 'auto' | 'low' | 'medium' | 'high';
/** Frames per second the views draw at most; 0 = the display's own rate. */
export type FrameCap = 0 | 30 | 60;

/** Screen resolutions the menu offers (spec 0081): the height the game draws at, or 0 for the window's own. */
export const RESOLUTIONS = [
  [0, 'Window'],
  [720, '1280 × 720'],
  [900, '1600 × 900'],
  [1080, '1920 × 1080'],
  [1440, '2560 × 1440'],
  [2160, '3840 × 2160'],
] as const;
export type Resolution = (typeof RESOLUTIONS)[number][0];

/**
 * The canvas pixel ratio that draws the game at a chosen resolution (spec 0081): the window shows
 * `target` pixels top to bottom, whatever the screen has. `onScreen` is the canvas's on-screen size over
 * its own size (the stage scale); a target of 0 keeps the window's ratio.
 */
export function resolutionRatio(
  target: number,
  windowHeight: number,
  onScreen: number,
  windowRatio: number,
): number {
  if (target <= 0 || windowHeight <= 0) return windowRatio;
  return Math.min(4, Math.max(0.25, (target / windowHeight) * onScreen));
}

export interface GraphicsOptions {
  quality: QualityMode;
  /** Share of the full render resolution (0.5 to 1). */
  resolutionScale: number;
  /** The resolution the game draws at, by height; 0 = the window's own pixels. */
  resolution: Resolution;
  frameCap: FrameCap;
  /** Calmer motion: less shake, no hitstop, fewer particles, no director moves (also on under the OS setting). */
  reduceMotion: boolean;
  /** The battle director (spec 0070 H): opening sweep, nudges to big casts, slow motion on the final blow. */
  director: boolean;
}

export const GRAPHICS: GraphicsOptions = {
  quality: 'auto',
  resolutionScale: 1,
  resolution: 0,
  frameCap: 0,
  reduceMotion: false,
  director: true,
};

const listeners = new Set<() => void>();

export function setGraphics(patch: Partial<GraphicsOptions>): void {
  Object.assign(GRAPHICS, patch);
  for (const fn of listeners) fn();
}

/** Called after every change; returns the unsubscribe. */
export function onGraphics(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Reduced motion: the setting, or the system's `prefers-reduced-motion`. */
export function calmMotion(): boolean {
  if (GRAPHICS.reduceMotion) return true;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Quality level 0 (low) to 2 (high) a mode starts at; auto starts high and steps from there. */
export function startLevel(q: QualityMode): number {
  return q === 'low' ? 0 : q === 'medium' ? 1 : 2;
}

/**
 * Automatic quality (spec 0070 A): from the mean frame time of the last window, the level to use.
 * Down a level when frames stay slow (under ~36 fps), up a level when they stay fast (over ~55 fps)
 * and the level was not lowered within the last `holdMs`.
 */
export function nextLevel(level: number, avgMs: number, sinceDropMs: number, holdMs = 15000): number {
  if (avgMs > 28) return Math.max(0, level - 1);
  if (avgMs < 18 && level < 2 && sinceDropMs >= holdMs) return level + 1;
  return level;
}

/**
 * Frame cap: whether a frame at `now` should draw, given the last drawn frame's time. A small slack
 * keeps a 60 Hz display at 30 fps drawing every other frame instead of drifting.
 */
export function capAllows(now: number, last: number, cap: FrameCap): boolean {
  if (cap === 0) return true;
  return now - last >= 1000 / cap - 2;
}
