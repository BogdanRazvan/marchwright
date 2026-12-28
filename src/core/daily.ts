import type { WarlordId } from './config/types';
import type { GameCtx } from './context';
import { createRng, hashSeed } from './rng';
import { newRun } from './run/run';
import type { RunState } from './run/types';

/**
 * The daily run (spec 0164): one run a day, the same for everyone who plays it. The day (`2026-12-25`) alone
 * makes its seed and warlord, and its fights keep the seed the run gives them, so the same choices always end the same.
 */

/** A day as it is stored: year, month, day. */
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function dailyOf(ctx: GameCtx, day: string): { readonly seed: number; readonly warlord: WarlordId } {
  const ids = ctx.config.warlords.map((w) => w.id);
  return {
    seed: hashSeed('daily', day) >>> 1,
    warlord: createRng(hashSeed('daily', day, 'warlord')).pick(ids),
  };
}

export function newDailyRun(ctx: GameCtx, day: string): RunState {
  const { seed, warlord } = dailyOf(ctx, day);
  return { ...newRun(ctx, seed, 0, 0, warlord), daily: day };
}

export interface ScoreLine {
  readonly label: string;
  readonly count: number;
  readonly points: number;
}

/** What a run is worth as a daily, line by line; health counts only once the run is won. */
export function dailyScore(
  ctx: GameCtx,
  run: RunState,
): { readonly total: number; readonly floor: number; readonly lines: readonly ScoreLine[] } {
  const per = ctx.config.daily.score;
  // Before the first step of an act the path is empty: the floors of the acts before it still count.
  const floor = run.map.nodes[run.path[run.path.length - 1] ?? '']?.floor ?? (run.map.firstFloor ?? 1) - 1;
  const won = run.phase.kind === 'ended' && run.phase.outcome === 'victory';
  const line = (label: string, count: number, each: number): ScoreLine => ({
    label,
    count,
    points: count * each,
  });
  const lines = [
    line('Floors', floor, per.floor),
    line('Battles won', run.stats.battlesWon, per.battle),
    ...(won ? [line('Run won', 1, per.victory), line('Health left', run.health, per.health)] : []),
  ];
  return { total: lines.reduce((n, l) => n + l.points, 0), floor, lines };
}
