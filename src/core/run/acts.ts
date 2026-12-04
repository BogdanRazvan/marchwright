import type { GameConfig } from '../config/types';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import { createRng, hashSeed } from '../rng';

/** Run floors (every act, in order) whose fixed kind is a muster battle (spec 0059). */
export function musterFloors(acts: readonly ActDef[]): number[] {
  const out: number[] = [];
  let offset = 0;
  for (const a of acts) {
    for (const [f, kind] of Object.entries(a.map.fixedFloors))
      if (kind === 'muster') out.push(offset + Number(f));
    offset += a.map.floors;
  }
  return out.sort((x, y) => x - y);
}

/** Muster battles every route has fought before reaching this run floor. */
export function musterSlotsBefore(ctx: GameCtx, runFloor: number): number {
  return musterFloors(ctx.content.db.acts).filter((f) => f < runFloor).length;
}

/**
 * The most units a board can hold (spec 0059): the floor growth's top, every slot that can be bought,
 * and one per muster battle in the run.
 */
export function maxBoardOf(config: GameConfig, acts: readonly ActDef[]): number {
  return config.run.teamSize.max + config.run.extraSlotPrices.length + musterFloors(acts).length;
}

export function maxBoard(ctx: GameCtx): number {
  return maxBoardOf(ctx.config, ctx.content.db.acts);
}

/** Floors of the acts before `act`: act 2's floors start at this + 1 (spec 0014). */
export function actFloorOffset(ctx: GameCtx, act: number): number {
  return ctx.content.db.acts.slice(0, act).reduce((n, a) => n + a.map.floors, 0);
}

/** An act's own floor (1 .. its floors) for a run floor, for its budget and stat tables. */
export function localFloor(ctx: GameCtx, actId: string, runFloor: number): number {
  const i = ctx.content.db.acts.findIndex((a) => a.id === actId);
  return runFloor - actFloorOffset(ctx, Math.max(0, i));
}

/**
 * The board theme a run shows for an act (2026-12-03): one of the act's `arenas`, picked from the run's
 * seed and the act alone, so it never moves a dice stream and stays the same on reload. Null: none listed.
 */
export function actArena(ctx: GameCtx, runSeed: number, act: number): string | null {
  const list = ctx.content.db.acts[act]?.arenas ?? [];
  if (list.length === 0) return null;
  return list[createRng(hashSeed(runSeed, 'arena', act)).int(0, list.length - 1)] ?? null;
}
