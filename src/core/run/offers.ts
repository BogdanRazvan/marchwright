import type { GameCtx } from '../context';
import type { ItemId, UnitId } from '../ids';
import type { Rng } from '../rng';
import type { ShopOffer } from './types';

/** Units that can be offered: unlocked player commons (rarity 1), optionally of one cost. */
export function playerUnitPool(ctx: GameCtx, cost?: number): UnitId[] {
  return Object.values(ctx.content.db.units)
    .filter(
      (u) => u.unlocked && u.pool === 'player' && u.rarity === 1 && (cost === undefined || u.cost === cost),
    )
    .map((u) => u.id)
    .sort();
}

export function itemPool(ctx: GameCtx, tier: number): ItemId[] {
  return Object.values(ctx.content.db.items)
    .filter((i) => i.unlocked && i.tier === tier)
    .map((i) => i.id)
    .sort();
}

function costOdds(ctx: GameCtx, floor: number): readonly number[] {
  const odds = ctx.config.economy.costOdds;
  return odds[Math.max(0, Math.min(odds.length - 1, floor - 1))] ?? [1];
}

function rollCost(ctx: GameCtx, floor: number, rng: Rng): number {
  const o = costOdds(ctx, floor);
  const entries = o.map((w, i) => [i + 1, w] as const).filter(([c]) => playerUnitPool(ctx, c).length > 0);
  return rng.weighted(entries);
}

/** Distinct commons, cost rolled per slot by floor odds (or fixed). */
export function rollUnitOffer(
  ctx: GameCtx,
  floor: number,
  count: number,
  rng: Rng,
  fixedCost?: number,
): UnitId[] {
  const out: UnitId[] = [];
  for (let i = 0; i < count * 4 && out.length < count; i++) {
    const cost = fixedCost ?? rollCost(ctx, floor, rng);
    const pool = playerUnitPool(ctx, cost).filter((id) => !out.includes(id));
    if (pool.length) out.push(rng.pick(pool));
  }
  return out;
}

/** Distinct components (tier-1 items). */
export function rollItemOffer(ctx: GameCtx, count: number, rng: Rng, tier = 1): ItemId[] {
  return rng.shuffle(itemPool(ctx, tier)).slice(0, count);
}

export function rollShop(ctx: GameCtx, floor: number, rng: Rng): ShopOffer[] {
  const { shop, units } = ctx.config;
  const unitOffers: ShopOffer[] = rollUnitOffer(ctx, floor, shop.unitSlots, rng).map((id) => ({
    kind: 'unit',
    id,
    price: (ctx.content.db.units[id]?.cost ?? 1) * units.goldPerCost,
    sold: false,
  }));
  const itemOffers: ShopOffer[] = rollItemOffer(ctx, shop.itemSlots, rng).map((id) => ({
    kind: 'item',
    id,
    price: shop.componentPrice,
    sold: false,
  }));
  return [...unitOffers, ...itemOffers];
}
