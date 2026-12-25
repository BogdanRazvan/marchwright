import type { GameCtx } from '../context';
import type { ActBoss, ActDef } from '../defs';
import { createRng, hashSeed } from '../rng';
import type { PrizeCard } from './types';

/** The boss a run meets in an act (spec 0153), and the three of its skills it fights with, in order. */
export interface BossPick {
  readonly boss: ActBoss;
  readonly skills: readonly string[];
}

/**
 * Which of the act's bosses this run meets, and its three skills in the order they join. From the run's seed
 * and the act alone, so no dice stream moves, nothing is saved, and a reload gives the same answer.
 */
export function bossOf(ctx: GameCtx, runSeed: number, act: number): BossPick {
  const def = ctx.content.db.acts[act];
  if (!def) throw new Error(`no act ${act}`);
  const rng = createRng(hashSeed(runSeed, 'boss', act));
  const boss = rng.pick(def.bosses);
  return { boss, skills: rollBossSkills(ctx, boss, (ids) => rng.shuffle(ids)) };
}

/** Three of a boss's five skills, by `shuffle`. */
export function rollBossSkills(
  ctx: GameCtx,
  boss: ActBoss,
  shuffle: (ids: readonly string[]) => string[],
): string[] {
  const all = ctx.content.db.units[boss.unit]?.bossSkills ?? [];
  return shuffle(all.map((k) => k.id)).slice(0, ctx.config.battle.bossPhasesPct.length + 1);
}

/** The act's boss that fights in this team, if one does. */
export function bossIn(act: ActDef, team: readonly { readonly def: string }[]): ActBoss | undefined {
  return act.bosses.find((b) => team.some((u) => u.def === b.unit));
}

/**
 * The boss a prize was paid for: the one whose relic is among its cards. Never `bossOf`: a fight saved before
 * spec 0153 can hold another boss than the one its seed rolls now.
 */
export function bossPaidFor(act: ActDef, cards: readonly PrizeCard[]): ActBoss | undefined {
  return act.bosses.find((b) => cards.some((c) => c.kind === 'item' && c.id === b.relic));
}
