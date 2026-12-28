/** The smithy (specs 0161, 0172): the smith asks for one of your items and gives a better one for it. */
import type { GameCtx } from '../context';
import type { ItemId } from '../ids';
import { type Draft, fail } from './draft';
import { itemAt } from './items';
import { itemPool, rollItemOffer } from './offers';
import { stream } from './stream';
import type { ItemRef, RunState } from './types';

/** What a smith asks for: the item, and where it was when he asked. */
export interface SmithyAsk {
  readonly id: ItemId;
  readonly at: ItemRef;
}

/** Every item you own, loose and carried. */
function ownedItems(s: RunState | Draft): SmithyAsk[] {
  return [
    ...s.inventory.map((id, index) => ({ id, at: { kind: 'bench' as const, index } })),
    ...s.units.flatMap((u) =>
      u.items.map((id, index) => ({ id, at: { kind: 'unit' as const, uid: u.uid, index } })),
    ),
  ];
}

/** Whether a smith can better this item: never a relic, nor one of the highest tier. */
function tradable(ctx: GameCtx, id: ItemId): boolean {
  const it = ctx.content.db.items[id];
  return !!it && !it.relic && itemPool(ctx, it.tier + 1).length > 0;
}

/** Whether a smith would have anything to ask you for. */
export const hasTrade = (ctx: GameCtx, s: RunState): boolean =>
  ownedItems(s).some(({ id }) => tradable(ctx, id));

/** One of your items at random, and items one tier higher to pick from; null when you own nothing he can better. */
export function rollSmithy(ctx: GameCtx, s: Draft): { ask: SmithyAsk | null; offers: ItemId[] } {
  return stream(s, 'offers', (r) => {
    const open = ownedItems(s).filter(({ id }) => tradable(ctx, id));
    if (!open.length) return { ask: null, offers: [] };
    const ask = r.pick(open);
    const tier = ctx.content.db.items[ask.id]?.tier ?? 1;
    return { ask, offers: rollItemOffer(ctx, ctx.config.places.smithy.choices, r, tier + 1) };
  });
}

/** Where the asked item is now (it may have changed hands since), or null when you no longer have it. */
export function askedAt(s: RunState | Draft, ask: SmithyAsk): ItemRef | null {
  if (itemAt(s, ask.at) === ask.id) return ask.at;
  return ownedItems(s).find(({ id }) => id === ask.id)?.at ?? null;
}

/** Give the asked item for one of the three. The new one takes its place, on the bench or on its carrier. */
export function smithyTrade(ctx: GameCtx, s: Draft, index: number): void {
  if (s.phase.kind !== 'smithy') fail('Not at a smithy');
  const { ask, offers } = s.phase;
  if (!ask) fail('The smith asks for nothing');
  const into = offers[index];
  if (into === undefined) fail('No such item');
  const at = askedAt(s, ask);
  if (!at) fail('You no longer have that item');
  if (at.kind === 'bench') s.inventory[at.index] = into;
  else {
    const u = s.units.find((x) => x.uid === at.uid);
    if (!u) fail('No such unit');
    u.items[at.index] = into;
  }
  s.phase = { kind: 'map' };
}
