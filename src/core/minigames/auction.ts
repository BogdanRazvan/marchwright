/**
 * The Sealed Auction (spec 0111): three lots (a component, a 1 star unit, a combined item), each sold to the
 * highest sealed bid. Two rivals bid too; their bids were rolled on arrival, a share of each lot's worth
 * (`auction.bidLow` to `auction.bidHigh`). You win a lot with a bid above 0 that matches or beats both (ties
 * go to you), pay your bid at once and take the lot. Played in the core: each `minigameMove` is your bid on
 * the next lot (0 passes); `moves` holds the bids, `prizes` the lots won. It pays no gold.
 */
import type { GameCtx } from '../context';
import { fail } from '../run/draft';
import { itemPool, openLines, rollUnitOffer } from '../run/offers';
import { canJoin, joinUnit } from '../run/roster';
import type { PlaceGameSetup } from '../run/types';
import { endGame, isNum, payNow, recList, whole, type PlaceGameRules } from './placeRules';

type AuctionSetup = Extract<PlaceGameSetup, { readonly game: 'auction' }>;
export type AuctionLot = AuctionSetup['lots'][number];

/** The rivals' names. */
const RIVALS = ['Old Marta', 'Sir Edric'] as const;

/** What a lot is worth to the rivals: a unit's price, an item's worth by tier. */
export function lotValue(ctx: GameCtx, lot: AuctionLot): number {
  const db = ctx.content.db;
  if (lot.kind === 'unit') return (db.units[lot.id]?.cost ?? 1) * ctx.config.units.goldPerCost;
  const tier = db.items[lot.id]?.tier ?? 1;
  const values = ctx.config.places.minigame.auction.itemValue;
  return values[tier] ?? values[values.length - 1] ?? 1;
}

/** The best rival bid on lot `i`. */
export function topRival(setup: AuctionSetup, i: number): number {
  return Math.max(0, ...setup.rivals.map((r) => r.bids[i] ?? 0));
}

/** Whether a bid takes lot `i` (ties go to you). */
export function bidWins(setup: AuctionSetup, i: number, bid: number): boolean {
  return bid > 0 && bid >= topRival(setup, i);
}

export const auction: PlaceGameRules<'auction'> = {
  id: 'auction',
  roll: (ctx, r, node, s) => {
    const cfg = ctx.config.places.minigame.auction;
    const parts = itemPool(ctx, cfg.itemTier);
    const made = itemPool(ctx, cfg.itemTier + 1);
    const unit = rollUnitOffer(ctx, node.floor, 1, r, openLines(ctx, s))[0];
    const lots: AuctionLot[] = [];
    if (parts.length) lots.push({ kind: 'item', id: r.pick(parts) });
    if (unit) lots.push({ kind: 'unit', id: unit });
    if (made.length) lots.push({ kind: 'item', id: r.pick(made) });
    const sold = lots.slice(0, cfg.lots);
    const rivals = RIVALS.map((name) => ({
      name,
      bids: sold.map((lot) =>
        Math.max(1, Math.round(lotValue(ctx, lot) * (cfg.bidLow + r.next() * (cfg.bidHigh - cfg.bidLow)))),
      ),
    }));
    return { game: 'auction', lots: sold, rivals };
  },
  move(ctx, s, ph, move) {
    const moves = ph.state.moves ?? [];
    const i = moves.length;
    const lot = ph.setup.lots[i];
    if (!lot) fail('The auction is over');
    const bid = whole(move, 0, s.gold, 'bid');
    const won = bidWins(ph.setup, i, bid);
    if (won && lot.kind === 'unit' && !canJoin(ctx, s, lot.id)) fail('No room in your warband');
    const after = [...moves, bid];
    const prizes = won ? [...(ph.state.prizes ?? []), lot.id] : (ph.state.prizes ?? []);
    if (won) {
      if (lot.kind === 'unit') joinUnit(ctx, s, lot.id);
      else s.inventory.push(lot.id);
    }
    payNow(s, ph, won ? -bid : 0, { moves: after, prizes });
    if (after.length < ph.setup.lots.length) return;
    // `payNow` replaced the phase: end from the fresh one.
    const now = s.phase.kind === 'minigame' ? s.phase : ph;
    endGame(s, now, prizes.length ? 'won' : 'lost', 0);
  },
  maxGold: () => 0,
  setupOk: (su, ctx) =>
    recList(
      su.lots,
      (l) =>
        (l.kind === 'item' && typeof l.id === 'string' && !!ctx.content.db.items[l.id]) ||
        (l.kind === 'unit' && typeof l.id === 'string' && !!ctx.content.db.units[l.id]),
    ) &&
    Array.isArray(su.lots) &&
    recList(
      su.rivals,
      (r) =>
        typeof r.name === 'string' &&
        Array.isArray(r.bids) &&
        r.bids.length === (su.lots as unknown[]).length &&
        r.bids.every((b) => isNum(b) && b >= 0),
    ),
  bot(ctx, ph, rng, s) {
    const i = (ph.state.moves ?? []).length;
    const lot = ph.setup.lots[i];
    if (!lot || (lot.kind === 'unit' && !canJoin(ctx, s, lot.id))) return { type: 'minigameMove', move: 0 };
    // It cannot see the sealed bids: it offers about three quarters of the lot's worth, keeping half its gold.
    const bid = Math.min(Math.round(lotValue(ctx, lot) * (0.6 + rng.next() * 0.3)), Math.floor(s.gold / 2));
    return { type: 'minigameMove', move: Math.max(0, bid) };
  },
};
