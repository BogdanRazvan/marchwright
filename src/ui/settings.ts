/**
 * Game settings (the menu, spec 0042): how battles play and look. Sound volumes live
 * with the audio engine (`src/audio`); the settings screen shows both. They are kept in two parts (spec 0165):
 * how it plays follows the player, the graphics stay on the machine.
 */
import { useEffect, useState } from 'react';
import { getPlatform, setShared } from '../platform';
import {
  RESOLUTION_IDS,
  setGraphics,
  type FrameCap,
  type QualityMode,
  type Resolution,
} from '../render3d/graphics';
import type { BattleSpeed } from '../render3d/types';

export interface GameSettings {
  /** The speed a battle starts at (1, 2 or 4). */
  readonly battleSpeed: BattleSpeed;
  /** The camera shakes on heavy blows. */
  readonly screenShake: boolean;
  /** Damage and heal numbers float over the units. */
  readonly damageNumbers: boolean;
  /** The damage report starts open in battle. */
  readonly showDamageReport: boolean;
  /** Graphics quality (spec 0070 N): auto steps down and back up with the frame rate. */
  readonly quality: QualityMode;
  /** Share of the full render resolution: 0.5, 0.75 or 1. */
  readonly resolutionScale: number;
  /** The resolution the game draws at, "WxH" (specs 0081, 0082), or "window" for the window's own pixels. */
  readonly resolution: Resolution;
  /** Most frames per second: 30, 60, or 0 for no cap. */
  readonly frameCap: FrameCap;
  /** Calmer motion: less shake, no hitstop, fewer particles, no screen wipes or director moves. */
  readonly reduceMotion: boolean;
  /** The battle director camera (spec 0070 H). */
  readonly directorCamera: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  battleSpeed: 1,
  screenShake: true,
  damageNumbers: true,
  showDamageReport: true,
  quality: 'auto',
  resolutionScale: 1,
  resolution: 'window',
  frameCap: 0,
  reduceMotion: false,
  directorCamera: true,
};

/** The settings of this machine; the others follow the player. */
const GRAPHICS = ['quality', 'resolutionScale', 'resolution', 'frameCap'] as const;

/** A stored resolution; spec 0081 stored a 16:9 height (720), read as its 16:9 size. */
function readResolution(v: unknown): string {
  if (typeof v === 'number') {
    const id = `${Math.round((v * 16) / 9)}x${v}`;
    return RESOLUTION_IDS.includes(id) ? id : 'window';
  }
  return typeof v === 'string' && RESOLUTION_IDS.includes(v) ? v : 'window';
}

function parse(raw: string | null): Partial<GameSettings> | null {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    return typeof v === 'object' && v !== null ? v : null;
  } catch {
    return null;
  }
}

/** The settings from their two parts. Before the split (spec 0165) `settings` held the graphics as well. */
export function readSettings(settings: string | null, graphics: string | null): GameSettings {
  const v = parse(settings) ?? {};
  const g = parse(graphics) ?? v;
  const bool = (x: unknown, d: boolean): boolean => (typeof x === 'boolean' ? x : d);
  return {
    // Spec 0076: battles offer 1× and 4×; an old 2× save starts at 1×.
    battleSpeed: v.battleSpeed === 4 ? 4 : 1,
    screenShake: bool(v.screenShake, DEFAULT_SETTINGS.screenShake),
    damageNumbers: bool(v.damageNumbers, DEFAULT_SETTINGS.damageNumbers),
    showDamageReport: bool(v.showDamageReport, DEFAULT_SETTINGS.showDamageReport),
    quality: g.quality === 'low' || g.quality === 'medium' || g.quality === 'high' ? g.quality : 'auto',
    resolutionScale: g.resolutionScale === 0.5 || g.resolutionScale === 0.75 ? g.resolutionScale : 1,
    resolution: readResolution(g.resolution),
    frameCap: g.frameCap === 30 || g.frameCap === 60 ? g.frameCap : 0,
    reduceMotion: bool(v.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
    directorCamera: bool(v.directorCamera, DEFAULT_SETTINGS.directorCamera),
  };
}

/** The two parts to keep. */
export function splitSettings(s: GameSettings): { settings: object; graphics: object } {
  const machine = (key: string): boolean => GRAPHICS.some((g) => g === key);
  const part = (own: boolean): object =>
    Object.fromEntries(Object.entries(s).filter(([k]) => machine(k) === own));
  return { settings: part(false), graphics: part(true) };
}

function keep(s: GameSettings): void {
  const { store } = getPlatform();
  const parts = splitSettings(s);
  // Read whole, so that graphics from before the split count as known and are taken out.
  setShared<object>(store, 'settings', (raw) => readSettings(raw, null), parts.settings);
  store.set('graphics', JSON.stringify(parts.graphics));
}

function read(): GameSettings {
  const { store } = getPlatform();
  const [settings, graphics] = [store.get('settings'), store.get('graphics')];
  const s = readSettings(settings, graphics);
  // One entry from before the split: part it now, so it is read this way only once.
  if (settings !== null && graphics === null) keep(s);
  return s;
}

let current = read();
const listeners = new Set<(s: GameSettings) => void>();

/** The 3D views read graphics options from their own module (no UI import there). */
function pushGraphics(s: GameSettings): void {
  setGraphics({
    quality: s.quality,
    resolutionScale: s.resolutionScale,
    resolution: s.resolution,
    frameCap: s.frameCap,
    reduceMotion: s.reduceMotion,
    director: s.directorCamera,
  });
  if (typeof document !== 'undefined')
    document.documentElement.classList.toggle('calm-motion', s.reduceMotion);
}
pushGraphics(current);

export function getSettings(): GameSettings {
  return current;
}

export function setSettings(patch: Partial<GameSettings>): void {
  current = { ...current, ...patch };
  keep(current);
  pushGraphics(current);
  for (const fn of listeners) fn(current);
}

/** The settings, re-rendering when they change. */
export function useSettings(): GameSettings {
  const [s, setS] = useState(current);
  useEffect(() => {
    listeners.add(setS);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}
