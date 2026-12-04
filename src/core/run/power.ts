import type { GameCtx } from '../context';
import type { ItemId, UnitId } from '../ids';
import { unitValue } from '../units';

/**
 * A rough worth of a unit with its items (spec 0059 step 3): its value plus 2 per item. The bot weighs
 * a place's fight with it; the minigames (step 5) will too.
 */
export function unitPower(
  ctx: GameCtx,
  u: { readonly def: UnitId; readonly items: readonly ItemId[] },
): number {
  const def = ctx.content.db.units[u.def];
  return def ? unitValue(def) + u.items.length * 2 : 0;
}

/** The summed power of a team. */
export function teamPower(
  ctx: GameCtx,
  team: readonly { readonly def: UnitId; readonly items: readonly ItemId[] }[],
): number {
  return team.reduce((n, u) => n + unitPower(ctx, u), 0);
}
