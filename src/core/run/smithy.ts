/** The smithy (spec 0161): items for sale, and work on the ones you own. */
import type { GameCtx } from '../context';
import type { ItemId } from '../ids';
import type { Rng } from '../rng';
import { type Draft, fail } from './draft';
import { itemAt } from './items';
import { itemPool, rollItemOffer } from './offers';
import { stream } from './stream';
import type { ItemRef, Offer, RunState } from './types';

/** What a smithy sells: some items of each tier, by the act's row of the config. */
export function rollSmithy(ctx: GameCtx, act: number, rng: Rng): Offer[] {
  const cfg = ctx.config.places.smithy;
  const counts = cfg.stock[Math.min(act, cfg.stock.length - 1)] ?? [];
  return counts.flatMap((n, i) =>
    rollItemOffer(ctx, n, rng, i + 1).map((id) => ({
      kind: 'item' as const,
      id,
      price: cfg.prices[i] ?? 0,
      sold: false,
    })),
  );
}

/** Gold to reforge an item: by its tier. */
export function reforgePrice(ctx: GameCtx, id: ItemId): number {
  const tier = ctx.content.db.items[id]?.tier ?? 1;
  const prices = ctx.config.places.smithy.reforgePrices;
  return prices[Math.min(tier, prices.length) - 1] ?? 0;
}

/** Why an item can't be reforged at this smithy now, or null when it can. */
export function reforgeBlocked(ctx: GameCtx, s: RunState | Draft, id: ItemId): string | null {
  if (s.phase.kind !== 'smithy') return 'Not at a smithy';
  const it = ctx.content.db.items[id];
  if (!it) return 'No such item';
  if (it.relic) return 'A relic cannot be reforged';
  if (s.phase.reforges <= 0) return 'The smith is done reforging today';
  if (itemPool(ctx, it.tier).every((x) => x === id)) return 'There is nothing else of its kind';
  const price = reforgePrice(ctx, id);
  return s.gold < price ? `Need ${price - s.gold} more gold` : null;
}

/** Why an item can't be taken apart, or null when it can. */
export function splitBlocked(ctx: GameCtx, id: ItemId): string | null {
  const it = ctx.content.db.items[id];
  if (!it) return 'No such item';
  if (it.relic) return 'A relic cannot be taken apart';
  return ctx.content.buildsFrom.has(id) ? null : 'A component has no parts';
}

/** Put `id` where the item at `ref` is: on the bench, or on the unit that carries it. */
function replaceAt(s: Draft, ref: ItemRef, id: ItemId): void {
  if (ref.kind === 'bench') s.inventory[ref.index] = id;
  else {
    const u = s.units.find((x) => x.uid === ref.uid);
    if (!u) fail('No such unit');
    u.items[ref.index] = id;
  }
}

/** Pay to turn an item into a random other one of its tier; it stays where it was. */
export function smithyReforge(ctx: GameCtx, s: Draft, ref: ItemRef): void {
  const id = itemAt(s, ref);
  if (id === undefined) fail('No such item');
  const why = reforgeBlocked(ctx, s, id);
  if (why) fail(why);
  if (s.phase.kind !== 'smithy') fail('Not at a smithy');
  const tier = ctx.content.db.items[id]?.tier ?? 1;
  const into = stream(s, 'rewards', (r) => r.pick(itemPool(ctx, tier).filter((x) => x !== id)));
  s.gold -= reforgePrice(ctx, id);
  s.phase.reforges -= 1;
  s.phase.worked = { from: id, into: [into] };
  replaceAt(s, ref, into);
}

/** Take a made item apart: its parts go to the bench. */
export function smithySplit(ctx: GameCtx, s: Draft, ref: ItemRef): void {
  if (s.phase.kind !== 'smithy') fail('Not at a smithy');
  const id = itemAt(s, ref);
  if (id === undefined) fail('No such item');
  const why = splitBlocked(ctx, id);
  if (why) fail(why);
  const parts = ctx.content.buildsFrom.get(id) ?? [];
  if (ref.kind === 'bench') s.inventory.splice(ref.index, 1);
  else s.units.find((x) => x.uid === ref.uid)?.items.splice(ref.index, 1);
  s.inventory.push(...parts);
  s.phase.worked = { from: id, into: [...parts] };
}
