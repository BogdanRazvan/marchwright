import type { GameCtx } from '../context';
import type { ItemId, TraitId, UnitId } from '../ids';
import type { Rng } from '../rng';
import type { Offer, RunState } from './types';

/**
 * Units that can be offered: unlocked 1 star player units, optionally of one rarity or one cost, and only
 * the run pool's lines when `lines` is given (spec 0032).
 */
export function playerUnitPool(
  ctx: GameCtx,
  only: { rarity?: number; cost?: number; trait?: TraitId; lines?: readonly UnitId[] | undefined } = {},
): UnitId[] {
  return Object.values(ctx.content.db.units)
    .filter(
      (u) =>
        u.unlocked &&
        u.pool === 'player' &&
        u.stars === 1 &&
        (only.rarity === undefined || u.rarity === only.rarity) &&
        (only.cost === undefined || u.cost === only.cost) &&
        (only.trait === undefined || u.faction === only.trait || u.class === only.trait) &&
        (only.lines === undefined || only.lines.includes(u.id)),
    )
    .map((u) => u.id)
    .sort();
}

/** The lines you own at 3★ (a unit away on a quest counts), by their 1 star unit. */
export function finishedLines(ctx: GameCtx, s: Pick<RunState, 'units' | 'away'>): ReadonlySet<UnitId> {
  const out = new Set<UnitId>();
  for (const { def } of s.away ? [...s.units, s.away.unit] : s.units)
    if ((ctx.content.db.units[def]?.stars ?? 0) >= 3) out.add(ctx.content.lineRoot.get(def) ?? def);
  return out;
}

/**
 * The run pool's lines still on offer: a line you own at 3★ is finished and no recruit, shop, event or reward
 * gives it any more. Selling the unit opens its line again. With every line finished, the whole pool.
 */
export function openLines(ctx: GameCtx, s: Pick<RunState, 'pool' | 'units' | 'away'>): readonly UnitId[] {
  const done = finishedLines(ctx, s);
  const open = s.pool.lines.filter((id) => !done.has(id));
  return open.length ? open : s.pool.lines;
}

/** Every item of a tier that can be rolled: never a relic (spec 0153), the one gate for all item sources. */
export function itemPool(ctx: GameCtx, tier: number): ItemId[] {
  return Object.values(ctx.content.db.items)
    .filter((i) => i.unlocked && i.tier === tier && !i.relic)
    .map((i) => i.id)
    .sort();
}

function rarityOdds(ctx: GameCtx, floor: number): readonly number[] {
  const odds = ctx.config.economy.rarityOdds;
  return odds[Math.max(0, Math.min(odds.length - 1, floor - 1))] ?? [1];
}

/** A rarity for one offer slot, by the floor's odds; rarities with no characters (in the pool) are skipped. */
function rollRarity(ctx: GameCtx, floor: number, rng: Rng, lines: readonly UnitId[] | undefined): number {
  const entries = rarityOdds(ctx, floor)
    .map((w, i) => [i + 1, w] as const)
    .filter(([r, w]) => w > 0 && playerUnitPool(ctx, { rarity: r, lines }).length > 0);
  return rng.weighted(entries);
}

/**
 * Distinct 1 star units, rarity rolled per slot by the floor's odds. `lines` is the run pool (spec 0032);
 * undefined offers the whole roster.
 */
export function rollUnitOffer(
  ctx: GameCtx,
  floor: number,
  count: number,
  rng: Rng,
  lines: readonly UnitId[] | undefined,
): UnitId[] {
  const out: UnitId[] = [];
  for (let i = 0; i < count * 4 && out.length < count; i++) {
    const rarity = rollRarity(ctx, floor, rng, lines);
    const pool = playerUnitPool(ctx, { rarity, lines }).filter((id) => !out.includes(id));
    // A small roster can run a rarity dry: the slot then takes any unit not offered yet.
    const rest = pool.length ? pool : playerUnitPool(ctx, { lines }).filter((id) => !out.includes(id));
    if (rest.length) out.push(rng.pick(rest));
  }
  return out;
}

/** Distinct components (tier-1 items). */
export function rollItemOffer(ctx: GameCtx, count: number, rng: Rng, tier = 1): ItemId[] {
  return rng.shuffle(itemPool(ctx, tier)).slice(0, count);
}

/** An inn's offer (spec 0099): its units at their cost, components, and tier 2 items. */
export function rollInn(
  ctx: GameCtx,
  floor: number,
  rng: Rng,
  lines: readonly UnitId[] | undefined,
): Offer[] {
  const { inn } = ctx.config.places;
  const units: Offer[] = rollUnitOffer(ctx, floor, inn.units, rng, lines).map((id) => ({
    kind: 'unit',
    id,
    price: (ctx.content.db.units[id]?.cost ?? 1) * ctx.config.units.goldPerCost,
    sold: false,
  }));
  const parts: Offer[] = rollItemOffer(ctx, inn.components, rng).map((id) => ({
    kind: 'item',
    id,
    price: inn.componentPrice,
    sold: false,
  }));
  const items: Offer[] = rollItemOffer(ctx, inn.items, rng, 2).map((id) => ({
    kind: 'item',
    id,
    price: inn.itemPrice,
    sold: false,
  }));
  return [...units, ...parts, ...items];
}
