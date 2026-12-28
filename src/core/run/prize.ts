/** The prizes paid as cards: a siege's (spec 0104) and an act boss's (spec 0153). */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { ItemId, UnitId } from '../ids';
import type { MapNode } from '../map/types';
import { createRng, hashSeed, type Rng } from '../rng';
import type { BattleUnitSetup } from '../battle/types';
import { bossIn } from './boss';
import type { Draft } from './draft';
import { itemPool, openLines, playerUnitPool } from './offers';
import { boardUnits, canJoin } from './roster';
import type { PrizeCard, RunState } from './types';

/** The faction you field most; ties go to the faction of your costliest unit (spec 0104, AC-17). */
function mainFaction(ctx: GameCtx, s: RunState | Draft): string | null {
  const count = new Map<string, number>();
  let best: { faction: string; cost: number } | null = null;
  for (const u of boardUnits(s)) {
    const d = ctx.content.db.units[u.def];
    if (!d) continue;
    count.set(d.faction, (count.get(d.faction) ?? 0) + 1);
    if (!best || d.cost > best.cost) best = { faction: d.faction, cost: d.cost };
  }
  const most = Math.max(0, ...count.values());
  const tied = [...count.entries()].filter(([, n]) => n === most).map(([f]) => f);
  if (!tied.length) return null;
  return best && tied.includes(best.faction) ? best.faction : (tied.sort()[0] ?? null);
}

/**
 * The rarity the prize steps up from: the lowest one you can't recruit on this floor (its odds are 0), never
 * Legendary in act 1; with every allowed rarity open, the highest allowed.
 */
function prizeBaseRarity(
  ctx: GameCtx,
  act: number,
  runFloor: number,
  lines: readonly UnitId[] | undefined,
): number {
  const odds = ctx.config.economy.rarityOdds;
  const row = odds[Math.max(0, Math.min(odds.length - 1, runFloor - 1))] ?? [];
  const rarities = ctx.config.units.rarities.length;
  const top = act === 0 ? rarities - 1 : rarities;
  const has = (r: number): boolean => playerUnitPool(ctx, { rarity: r, lines }).length > 0;
  for (let r = 1; r <= top; r++) if ((row[r - 1] ?? 0) === 0 && has(r)) return r;
  for (let r = top; r >= 1; r--) if (has(r)) return r;
  return 1;
}

/**
 * The units a prize may offer: of your main faction, one rarity above what the floor offers (the nearest rarity
 * that has one).
 */
export function prizeUnits(ctx: GameCtx, s: Draft, runFloor: number): UnitId[] {
  const top = ctx.config.units.rarities.length;
  const want = Math.min(top, prizeBaseRarity(ctx, s.act, runFloor, openLines(ctx, s)) + 1);
  const faction = mainFaction(ctx, s);
  const poolAt = (rarity: number): UnitId[] => {
    const all = playerUnitPool(ctx, { rarity, lines: openLines(ctx, s) });
    const mine = all.filter((id) => ctx.content.db.units[id]?.faction === faction);
    return faction && mine.length ? mine : all;
  };
  // The wanted rarity, else the nearest one that has a unit (lower first on a tie).
  let pool: UnitId[] = [];
  for (let d = 0; d <= top && !pool.length; d++)
    for (const r of [want - d, want + d]) if (r >= 1 && r <= top && !pool.length) pool = poolAt(r);
  return pool;
}

/**
 * A prize's item card and its unit card. No unit, or no room for it: a second, different item instead. The
 * two dice are apart because a siege rolls them on different streams.
 */
export function itemAndUnit(
  ctx: GameCtx,
  s: Draft,
  runFloor: number,
  tier: number,
  rollItems: <T>(fn: (r: Rng) => T) => T,
  rollUnit: <T>(fn: (r: Rng) => T) => T,
): PrizeCard[] {
  const items = itemPool(ctx, tier);
  const picked: ItemId[] = items.length ? rollItems((r) => r.shuffle(items).slice(0, 2)) : [];
  const cards: PrizeCard[] = picked.slice(0, 1).map((id) => ({ kind: 'item' as const, id }));
  const pool = prizeUnits(ctx, s, runFloor);
  const unit = pool.length ? rollUnit((r) => r.pick(pool)) : null;
  if (unit && canJoin(ctx, s, unit)) cards.push({ kind: 'unit', id: unit });
  else if (picked[1]) cards.push({ kind: 'item', id: picked[1] });
  return cards;
}

/**
 * An act boss's prize (spec 0153): an item, a unit (or a second item) and the relic of the boss you beat. On its
 * own dice, so it never shifts another roll. Empty when the act pays none.
 */
export function rollBossPrize(
  ctx: GameCtx,
  s: Draft,
  act: ActDef,
  node: Pick<MapNode, 'floor'>,
  beaten: readonly BattleUnitSetup[],
): PrizeCard[] {
  const tier = ctx.config.economy.bossItemTier[s.act] ?? 0;
  if (tier <= 0) return [];
  const rng = createRng(hashSeed(s.seed, 'bossPrize', s.act));
  const cards = itemAndUnit(
    ctx,
    s,
    node.floor,
    tier,
    (fn) => fn(rng),
    (fn) => fn(rng),
  );
  const relic = bossIn(act, beaten)?.relic;
  if (relic) cards.push({ kind: 'item', id: relic });
  return cards;
}
