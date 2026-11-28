import type { GameCtx } from '../context';

/** Floors of the acts before `act`: act 2's floors start at this + 1 (spec 0014). */
export function actFloorOffset(ctx: GameCtx, act: number): number {
  return ctx.content.db.acts.slice(0, act).reduce((n, a) => n + a.map.floors, 0);
}

/** An act's own floor (1 .. its floors) for a run floor, for its budget and stat tables. */
export function localFloor(ctx: GameCtx, actId: string, runFloor: number): number {
  const i = ctx.content.db.acts.findIndex((a) => a.id === actId);
  return runFloor - actFloorOffset(ctx, Math.max(0, i));
}
