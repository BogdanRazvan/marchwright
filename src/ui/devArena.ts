import { actArena, type GameCtx } from '../core';
import type { RunState } from '../core/run/types';
import { isArenaTheme, type ArenaThemeId } from '../render3d/arenaThemes';

/**
 * Development only (2026-12-04): the title screen can pin the arena every battle of the next runs
 * uses, in place of the act's seeded pick. Kept in this browser's storage; production builds ignore it.
 */
const KEY = 'mw.devArena';

export function getDevArena(): ArenaThemeId | null {
  if (!import.meta.env.DEV) return null;
  try {
    const v = localStorage.getItem(KEY);
    return v && isArenaTheme(v) ? v : null;
  } catch {
    return null;
  }
}

export function setDevArena(id: ArenaThemeId | null): void {
  try {
    if (id) localStorage.setItem(KEY, id);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the pick lasts until reload at most.
  }
}

/** The arena a run's battles show: the dev pick if one is set, else the act's seeded arena. */
export function runArena(ctx: GameCtx, run: Pick<RunState, 'seed' | 'act'>): string | null {
  return getDevArena() ?? actArena(ctx, run.seed, run.act);
}
