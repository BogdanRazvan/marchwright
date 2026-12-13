import { ContentError } from '../content';
import type { GameCtx } from '../context';
import type { UnitDef } from '../defs';
import type { TraitId, UnitId } from '../ids';
import { createRng, hashSeed } from '../rng';

/**
 * The run pool (spec 0032): the factions and lines one run plays with. Every way of gaining a unit draws
 * from `lines`; enemies keep their act's own pools. `lines` holds each line's 1 star unit, sorted.
 */
export interface RunPool {
  readonly factions: readonly TraitId[];
  readonly lines: readonly UnitId[];
}

const unlockedCache = new WeakMap<object, ReadonlySet<TraitId>>();

/**
 * Factions the player has unlocked: those with an unlocked 1 star player line (spec 0032). Until the unlock
 * spec adds a profile save, that is every faction.
 */
export function unlockedFactions(ctx: GameCtx): ReadonlySet<TraitId> {
  const hit = unlockedCache.get(ctx.content);
  if (hit) return hit;
  const set = new Set<TraitId>();
  for (const u of Object.values(ctx.content.db.units))
    if (u.unlocked && u.pool === 'player' && u.stars === 1) set.add(u.faction);
  unlockedCache.set(ctx.content, set);
  return set;
}

/**
 * Units you may fight (spec 0032): enemies come only from unlocked factions, not only the run's. A list the
 * filter would empty stays whole.
 */
export function unlockedFoes(ctx: GameCtx, ids: readonly UnitId[]): readonly UnitId[] {
  const open = unlockedFactions(ctx);
  const kept = ids.filter((id) => {
    const f = ctx.content.db.units[id]?.faction;
    return f !== undefined && open.has(f);
  });
  return kept.length ? kept : ids;
}

/** The lowest count at which a faction's bonus does something; 1 when it has no thresholds. */
function minimumOf(ctx: GameCtx, faction: TraitId): number {
  const ths = ctx.content.db.traits[faction]?.thresholds ?? [];
  return ths.length ? Math.min(...ths.map((t) => t.count)) : 1;
}

/**
 * Draw a run's pool from its seed (spec 0032). Pure and deterministic: its own random stream, so no
 * other stream shifts. 5 factions once `fiveFrom` factions are unlocked, else 4; exact lines per rarity;
 * every faction gets enough lines for one bonus level; every class gets 0 or at least 2 lines when the
 * tries allow. Throws a ContentError when the content cannot fill the counts.
 */
export function drawRunPool(ctx: GameCtx, seed: number): RunPool {
  const cfg = ctx.config.run.pool;
  const byFaction = new Map<TraitId, UnitDef[]>();
  const open = unlockedFactions(ctx);
  for (const u of Object.values(ctx.content.db.units)
    .filter((x) => x.unlocked && x.pool === 'player' && x.stars === 1 && open.has(x.faction))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const list = byFaction.get(u.faction) ?? [];
    list.push(u);
    byFaction.set(u.faction, list);
  }
  const all = [...byFaction.keys()].sort();
  const n = Math.min(all.length >= cfg.fiveFrom ? 5 : 4, all.length);
  const counts = cfg.counts[n];
  if (!counts) throw new ContentError([`run pool: no counts for ${n} factions`]);
  const total = counts.reduce((a, b) => a + b, 0);

  const rng = createRng(hashSeed(seed, 'pool'));
  const order = rng.shuffle(all);
  const linesOf = (f: TraitId): readonly UnitDef[] => byFaction.get(f) ?? [];
  const minimum = (f: TraitId): number => Math.min(minimumOf(ctx, f), linesOf(f).length);

  // Feasibility: the chosen factions hold every rarity's count and leave room for every minimum.
  const chosen = order.slice(0, n);
  const feasible = (): boolean =>
    counts.every(
      (c, r) => chosen.reduce((k, f) => k + linesOf(f).filter((u) => u.rarity === r + 1).length, 0) >= c,
    ) && chosen.reduce((k, f) => k + minimum(f), 0) <= total;
  for (let next = n; !feasible(); next++) {
    const f = order[next];
    if (f === undefined)
      throw new ContentError([`run pool: the unlocked factions cannot fill ${counts.join('/')}`]);
    chosen.push(f);
  }
  // Highest minimum first, so the scarce rarities go where they are needed; ties keep the shuffled order.
  const byNeed = chosen
    .map((f, i) => ({ f, i }))
    .sort((a, b) => minimum(b.f) - minimum(a.f) || a.i - b.i)
    .map((x) => x.f);

  let fallback: RunPool | null = null;
  for (let t = 0; t < Math.max(1, cfg.tries); t++) {
    const left = [...counts];
    const picked: UnitDef[] = [];
    const take = (u: UnitDef): void => {
      picked.push(u);
      left[u.rarity - 1] = (left[u.rarity - 1] ?? 0) - 1;
    };
    for (const f of byNeed) {
      let got = 0;
      for (const u of rng.shuffle(linesOf(f))) {
        if (got >= minimum(f)) break;
        if ((left[u.rarity - 1] ?? 0) > 0) {
          take(u);
          got++;
        }
      }
    }
    for (let r = 0; r < counts.length; r++) {
      const rest = chosen.flatMap((f) => linesOf(f).filter((u) => u.rarity === r + 1 && !picked.includes(u)));
      for (const u of rng.shuffle(rest).slice(0, Math.max(0, left[r] ?? 0))) take(u);
    }
    const filled = left.every((k) => k === 0);
    const minimums = chosen.every((f) => picked.filter((u) => u.faction === f).length >= minimum(f));
    if (!filled || !minimums) continue;
    const classes = new Map<TraitId, number>();
    for (const u of picked) if (u.class !== undefined) classes.set(u.class, (classes.get(u.class) ?? 0) + 1);
    const pool: RunPool = {
      factions: [...chosen].sort(),
      lines: picked.map((u) => u.id).sort(),
    };
    if (![...classes.values()].includes(1)) return pool;
    fallback ??= pool;
  }
  if (fallback) return fallback;
  throw new ContentError([`run pool: no draw met the counts and minimums for seed ${seed}`]);
}
