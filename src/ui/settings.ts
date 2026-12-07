/**
 * Game settings (the menu, spec 0042): how battles play and look, kept per browser. Sound volumes live
 * with the audio engine (`src/audio`); the settings screen shows both.
 */
import { useEffect, useState } from 'react';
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
  /** Leave the battle screen on its own a few seconds after the fight ends. */
  readonly autoContinue: boolean;
  /** Seconds the gains stay on screen before it moves on. */
  readonly autoContinueSec: number;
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
  autoContinue: true,
  autoContinueSec: 5,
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

const KEY = 'marchwright:settings';

/** A stored resolution; spec 0081 stored a 16:9 height (720), read as its 16:9 size. */
function readResolution(v: unknown): string {
  if (typeof v === 'number') {
    const id = `${Math.round((v * 16) / 9)}x${v}`;
    return RESOLUTION_IDS.includes(id) ? id : 'window';
  }
  return typeof v === 'string' && RESOLUTION_IDS.includes(v) ? v : 'window';
}

function read(): GameSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const v = JSON.parse(raw) as Partial<GameSettings>;
    const bool = (x: unknown, d: boolean): boolean => (typeof x === 'boolean' ? x : d);
    return {
      // Spec 0076: battles offer 1× and 4×; an old 2× save starts at 1×.
      battleSpeed: v.battleSpeed === 4 ? 4 : 1,
      autoContinue: bool(v.autoContinue, DEFAULT_SETTINGS.autoContinue),
      autoContinueSec:
        typeof v.autoContinueSec === 'number' && v.autoContinueSec >= 2 && v.autoContinueSec <= 15
          ? Math.round(v.autoContinueSec)
          : DEFAULT_SETTINGS.autoContinueSec,
      screenShake: bool(v.screenShake, DEFAULT_SETTINGS.screenShake),
      damageNumbers: bool(v.damageNumbers, DEFAULT_SETTINGS.damageNumbers),
      showDamageReport: bool(v.showDamageReport, DEFAULT_SETTINGS.showDamageReport),
      quality: v.quality === 'low' || v.quality === 'medium' || v.quality === 'high' ? v.quality : 'auto',
      resolutionScale: v.resolutionScale === 0.5 || v.resolutionScale === 0.75 ? v.resolutionScale : 1,
      resolution: readResolution(v.resolution),
      frameCap: v.frameCap === 30 || v.frameCap === 60 ? v.frameCap : 0,
      reduceMotion: bool(v.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
      directorCamera: bool(v.directorCamera, DEFAULT_SETTINGS.directorCamera),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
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
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Blocked storage: the change holds for this visit only.
  }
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
