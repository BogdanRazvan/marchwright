import type { GameCtx } from '../context';
import type { EventId, ItemId, NodeId } from '../ids';
import { availableNodes } from '../map/generate';
import type { RunState } from './types';
import type { Draft } from './draft';
import { fail } from './draft';
import { itemPool } from './offers';
import { stream } from './stream';

/**
 * Excursion sites in the run (spec 0071): entering a gate, the fog, scouts and turning back. The places
 * inside are ordinary map places; only the clocks that track the march read the gate's floor.
 */

/** The places you may choose now: inside a site its next places, else the act's minus taken gates. */
export function choices(s: Pick<RunState, 'map' | 'path' | 'site' | 'takenGates'>): readonly NodeId[] {
  return availableNodes(s.map, s.path, s.site, s.takenGates);
}

/** Your depth inside the site: 0 at its way in. */
export function siteDepth(s: Pick<RunState, 'map' | 'site'>): number {
  const last = s.site?.path[s.site.path.length - 1];
  return (last !== undefined ? s.map.nodes[last]?.site?.depth : undefined) ?? 0;
}

/** The deepest depth whose kinds show (AC-8): one past where you stand, plus one per scout sent. */
export function siteFog(s: Pick<RunState, 'map' | 'site'>): number {
  if (!s.site) return 0;
  const depth = s.map.sites?.[s.site.gate]?.depth ?? 0;
  return Math.min(depth, siteDepth(s) + 1 + s.site.scouts);
}

/** Scouts left to send in the current site. */
export function scoutsLeft(ctx: GameCtx, s: Pick<RunState, 'act' | 'site'>): number {
  const def = ctx.content.db.acts[s.act]?.map.sites;
  return s.site && def ? Math.max(0, def.scouts - s.site.scouts) : 0;
}

/** Why a scout can't go, or null when it can. */
export function scoutBlocked(ctx: GameCtx, s: RunState): string | null {
  if (!s.site) return 'Not in a site';
  if (s.phase.kind !== 'map') return 'Not on the map';
  if (scoutsLeft(ctx, s) <= 0) return 'No scouts left';
  if (siteFog(s) >= (s.map.sites?.[s.site.gate]?.depth ?? 0)) return 'Nothing left to scout';
  return null;
}

/** Into a gate (AC-6): you stand at its way in; no place logic runs and the march doesn't move. */
export function enterGate(s: Draft, gate: NodeId): void {
  const from = s.path[s.path.length - 1];
  if (from === undefined || !s.map.sites?.[gate]) fail('No site behind that gate');
  s.site = { gate, from, path: [], scouts: 0 };
  s.takenGates.push(gate);
}

export function scoutSite(ctx: GameCtx, s: Draft): void {
  const why = scoutBlocked(ctx, s);
  if (why) fail(why);
  if (s.site) s.site.scouts += 1;
}

/** Back to the act map (AC-9): you stand on the place you left from, keeping what you gained. */
export function leaveSite(s: Draft): void {
  if (!s.site) fail('Not in a site');
  if (s.phase.kind !== 'map') fail('Finish here first');
  s.site = null;
}

/** The floor the march's clocks read (AC-5): inside a site, its gate's floor. */
export function marchFloor(s: Pick<RunState, 'map' | 'site'>, floor: number): number {
  return s.site ? (s.map.nodes[s.site.gate]?.floor ?? floor) : floor;
}

/** Events a site may hold (AC-4): the act's, minus any that make a promise. */
export function siteEvents(ctx: GameCtx, pool: readonly EventId[]): EventId[] {
  const promise = new Set(['markTarget', 'takeCart', 'sendAway']);
  return pool.filter((id) => {
    const e = ctx.content.db.events[id];
    return e !== undefined && !e.place && !e.choices.some((c) => c.outcomes.some((o) => promise.has(o.kind)));
  });
}

/**
 * A lord's win (AC-4): one item of the elite's tier plus `lordTierBonus`, capped at the top tier. It takes
 * the place of the elite's component; the elite's gold is still paid.
 */
export function lordItem(ctx: GameCtx, s: Draft, bonus: number): ItemId | null {
  let tier = ctx.config.economy.eliteItemTier + bonus;
  while (tier > 1 && !itemPool(ctx, tier).length) tier--;
  const pool = itemPool(ctx, tier);
  return pool.length ? stream(s, 'rewards', (r) => r.pick(pool)) : null;
}

/** The place is its site's lord. */
export function isLord(s: Pick<RunState, 'map'>, id: NodeId): boolean {
  const gate = s.map.nodes[id]?.site?.gate;
  return gate !== undefined && s.map.sites?.[gate]?.last === id;
}
