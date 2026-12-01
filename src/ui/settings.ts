/**
 * Game settings (the menu, spec 0042): how battles play and look, kept per browser. Sound volumes live
 * with the audio engine (`src/audio`); the settings screen shows both.
 */
import { useEffect, useState } from 'react';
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
}

export const DEFAULT_SETTINGS: GameSettings = {
  battleSpeed: 1,
  autoContinue: true,
  autoContinueSec: 5,
  screenShake: true,
  damageNumbers: true,
  showDamageReport: true,
};

const KEY = 'marchwright:settings';

function read(): GameSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const v = JSON.parse(raw) as Partial<GameSettings>;
    const bool = (x: unknown, d: boolean): boolean => (typeof x === 'boolean' ? x : d);
    return {
      battleSpeed: v.battleSpeed === 2 || v.battleSpeed === 4 ? v.battleSpeed : 1,
      autoContinue: bool(v.autoContinue, DEFAULT_SETTINGS.autoContinue),
      autoContinueSec:
        typeof v.autoContinueSec === 'number' && v.autoContinueSec >= 2 && v.autoContinueSec <= 15
          ? Math.round(v.autoContinueSec)
          : DEFAULT_SETTINGS.autoContinueSec,
      screenShake: bool(v.screenShake, DEFAULT_SETTINGS.screenShake),
      damageNumbers: bool(v.damageNumbers, DEFAULT_SETTINGS.damageNumbers),
      showDamageReport: bool(v.showDamageReport, DEFAULT_SETTINGS.showDamageReport),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let current = read();
const listeners = new Set<(s: GameSettings) => void>();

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
