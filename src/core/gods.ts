/**
 * The god factions (spec 0173): which two a run has, how a team's chosen units count toward them, and what
 * Pip's dice show. What they do in a fight is `battle/gods.ts`.
 */
import type { GameCtx } from './context';
import type { ContentIndex, GodRule } from './defs';
import type { TraitId } from './ids';
import { createRng, hashSeed } from './rng';
import { type ActiveTrait, traitLevel } from './units';

/** Every god of the content, in a fixed order. */
export const godIds = (ix: ContentIndex): TraitId[] =>
  Object.values(ix.db.traits)
    .filter((t) => t.kind === 'god')
    .map((t) => t.id)
    .sort();

/** The gods one run can meet, from its seed alone, so no other stream shifts. */
export const drawGods = (ctx: GameCtx, seed: number): TraitId[] =>
  createRng(hashSeed(seed >>> 0, 'gods'))
    .shuffle(godIds(ctx.content))
    .slice(0, ctx.config.gods.perRun);

/**
 * `traits` with the team's gods counted in: one for each chosen unit, whatever its line. `gods` holds each unit's
 * god, or nothing for a unit without one.
 */
export function withGods(
  ix: ContentIndex,
  traits: readonly ActiveTrait[],
  gods: readonly (TraitId | undefined)[],
): ActiveTrait[] {
  const counts = new Map<TraitId, number>();
  for (const g of gods) if (g !== undefined) counts.set(g, (counts.get(g) ?? 0) + 1);
  const out = [...traits];
  for (const [trait, count] of counts) {
    const def = ix.db.traits[trait];
    if (def?.kind === 'god') out.push({ trait, count, level: traitLevel(def, count) });
  }
  return out.sort((a, b) => b.level - a.level || b.count - a.count || (a.trait < b.trait ? -1 : 1));
}

/** The rule a god follows with this many chosen, or null with none. */
export function godRule(ix: ContentIndex, id: TraitId, count: number): GodRule | null {
  const def = ix.db.traits[id];
  return def?.kind === 'god' ? (def.thresholds[traitLevel(def, count)]?.god ?? null) : null;
}

/** The faces Pip rolls: two different ones, of which one chosen unit uses only the first. */
export function rollDice(ctx: GameCtx, ...seed: readonly (string | number)[]): number[] {
  const faces = ctx.config.gods.dice.map((_, i) => i);
  return createRng(hashSeed('dice', ...seed))
    .shuffle(faces)
    .slice(0, 2);
}
