import type { GameCtx } from '../context';
import type { ItemId, UnitId } from '../ids';
import type { Rng } from '../rng';
import type { ShopOffer } from './types';

/** Units that can be offered: unlocked 1 star player units, optionally of one rarity or one cost. */
export function playerUnitPool(ctx: GameCtx, only: { rarity?: number; cost?: number } = {}): UnitId[] {
  return Object.values(ctx.content.db.units)
    .filter(
      (u) =>
        u.unlocked &&
        u.pool === 'player' &&
        u.stars === 1 &&
        (only.rarity === undefined || u.rarity === only.rarity) &&
        (only.cost === undefined || u.cost === only.cost),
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

function rarityOdds(ctx: GameCtx, floor: number): readonly number[] {
  const odds = ctx.config.economy.rarityOdds;
  return odds[Math.max(0, Math.min(odds.length - 1, floor - 1))] ?? [1];
}

/** A rarity for one offer slot, by the floor's odds; rarities with no characters are skipped. */
function rollRarity(ctx: GameCtx, floor: number, rng: Rng): number {
  const entries = rarityOdds(ctx, floor)
    .map((w, i) => [i + 1, w] as const)
    .filter(([r, w]) => w > 0 && playerUnitPool(ctx, { rarity: r }).length > 0);
  return rng.weighted(entries);
}

/** Distinct 1 star units, rarity rolled per slot by the floor's odds. */
export function rollUnitOffer(ctx: GameCtx, floor: number, count: number, rng: Rng): UnitId[] {
  const out: UnitId[] = [];
  for (let i = 0; i < count * 4 && out.length < count; i++) {
    const rarity = rollRarity(ctx, floor, rng);
    const pool = playerUnitPool(ctx, { rarity }).filter((id) => !out.includes(id));
    // A small roster can run a rarity dry: the slot then takes any unit not offered yet.
    const rest = pool.length ? pool : playerUnitPool(ctx).filter((id) => !out.includes(id));
    if (rest.length) out.push(rng.pick(rest));
  }
  return out;
}

/** Distinct components (tier-1 items). */
export function rollItemOffer(ctx: GameCtx, count: number, rng: Rng, tier = 1): ItemId[] {
  return rng.shuffle(itemPool(ctx, tier)).slice(0, count);
}

/** An inn's offer (spec 0099): its units at their cost, components, and tier 2 items. */
export function rollInn(ctx: GameCtx, floor: number, rng: Rng): ShopOffer[] {
  const { inn } = ctx.config.places;
  const units: ShopOffer[] = rollUnitOffer(ctx, floor, inn.units, rng).map((id) => ({
    kind: 'unit',
    id,
    price: (ctx.content.db.units[id]?.cost ?? 1) * ctx.config.units.goldPerCost,
    sold: false,
  }));
  const parts: ShopOffer[] = rollItemOffer(ctx, inn.components, rng).map((id) => ({
    kind: 'item',
    id,
    price: ctx.config.shop.componentPrice,
    sold: false,
  }));
  const items: ShopOffer[] = rollItemOffer(ctx, inn.items, rng, 2).map((id) => ({
    kind: 'item',
    id,
    price: inn.itemPrice,
    sold: false,
  }));
  return [...units, ...parts, ...items];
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
