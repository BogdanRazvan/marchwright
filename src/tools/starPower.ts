/**
 * Star balance measurement (spec 0009), shared by `npm run stars` and `tests/stars.test.ts`.
 *
 * Units are judged on themselves: every faction trait is switched off and nobody carries items. A
 * battle pits two mirror teams, the unit under test plus the same two teammates on both sides, and
 * the sides swap every other seed. The margin is the first team's remaining health share minus the
 * second team's (-1..1).
 *
 * - Step of a link base > evolved: the boost (%) on the base's health and attack damage at which the
 *   base's team ties the evolved unit's team, averaged over two teammate sets (at the base's star and
 *   at the evolved unit's star).
 * - Peer score: a unit's average margin against every other player unit with the same stars and cost.
 */
import { simulate } from '../core/battle/simulate';
import type { BattleResult, BattleUnitSetup, Team } from '../core/battle/types';
import type { GameCtx } from '../core/context';
import type { ContentDb, UnitDef } from '../core/defs';
import { autoPlace } from '../core/run/enemies';
import { contentDb, createGameCtx } from '../content';

/** Every evolution must be worth at least this boost (%) on its base's health and attack damage. */
export const STEP_FLOOR = 100;
/** The median step at each star level must reach this (%). */
export const STEP_MEDIAN = 115;
/** Peer scores must stay within ± this. */
export const PEER_BAND = 0.3;
/** A step's margin at the floor within ± this counts as a tie: the margin curve is not smooth near zero. */
export const TIE = 0.03;
/** Battles per setup (half from each side). */
export const DEFAULT_SEEDS = 16;

/** Game context with every faction trait out of reach, so a unit is measured on its own. */
export function measureCtx(db: ContentDb = contentDb): GameCtx {
  const traits = Object.fromEntries(
    Object.entries(db.traits).map(([id, t]) => [
      id,
      { ...t, thresholds: [{ count: 11, appliesTo: 'members' as const, description: 'Off.' }] },
    ]),
  );
  return createGameCtx({ ...db, traits });
}

export interface Link {
  readonly base: UnitDef;
  readonly evolved: UnitDef;
}

const players = (ctx: GameCtx): UnitDef[] =>
  Object.values(ctx.content.db.units).filter((u) => u.pool === 'player');

/** Every upgrade link between player units, in content order. */
export function upgradeLinks(ctx: GameCtx): Link[] {
  const db = ctx.content.db;
  return players(ctx).flatMap((base) =>
    base.evolvesInto.flatMap((id) => {
      const evolved = db.units[id];
      return evolved ? [{ base, evolved }] : [];
    }),
  );
}

/**
 * A support cast summons units or buffs allies. Its strength doesn't grow with stars by numbers alone (a
 * summon keeps its own 1★ stats, an ally buff its flat values), so these lines wait on a rules decision
 * (spec 0009 follow-up) and are reported but not held to the floor.
 */
export function supportCast(ctx: GameCtx, u: UnitDef): boolean {
  const cast = ctx.content.db.abilities[u.ability];
  return (cast?.steps ?? []).some((st) =>
    st.effects.some(
      (e) =>
        e.type === 'summon' ||
        (e.type === 'buff' &&
          st.target.kind !== 'self' &&
          'team' in st.target &&
          st.target.team === 'allies'),
    ),
  );
}

const ehp = (u: UnitDef): number => u.stats.maxHp * (1 + u.stats.armor / 100);
const dps = (u: UnitDef): number => u.stats.attackDamage * u.stats.attackSpeed;

/**
 * Fixed teammates per star, so tuning one unit never changes who fights beside the others: the Titan
 * Mech line in front and the Gun Drone line behind (a straight line of ranged attackers since the
 * ninjas' shuriken line was removed, spec 0013).
 */
const FIXED_MATES: Record<number, readonly [string, string]> = {
  1: ['robot_titan', 'robot_gunner'],
  2: ['titan_mech_mk_ii', 'gun_drone_mk_ii'],
  3: ['titan_mech_mk_iii', 'gun_drone_mk_iii'],
  4: ['titan_mech_omega', 'gun_drone_omega'],
};

/** True when a link's battles fall back to rule picked teammates (a fixed mate is under test). */
export function usesFallbackMates(link: Link): boolean {
  const ids = [link.base.id, link.evolved.id];
  return [link.base.stars, link.evolved.stars].some((s) =>
    (FIXED_MATES[s] ?? []).some((m) => ids.includes(m)),
  );
}

/**
 * The two teammates for a star: the fixed pair, unless one is under test or gone. Then the rule: the
 * sturdiest melee unit and the median ranged attacker by damage per second, skipping the units under test.
 */
export function matesAt(ctx: GameCtx, stars: number, skip: readonly string[] = []): string[] {
  const fixed = FIXED_MATES[stars];
  if (fixed && fixed.every((id) => ctx.content.db.units[id] && !skip.includes(id))) return [...fixed];
  const pool = players(ctx).filter((u) => u.stars === stars && !skip.includes(u.id));
  const melee = pool
    .filter((u) => u.stats.range <= 1)
    .sort((a, b) => ehp(b) - ehp(a) || a.id.localeCompare(b.id));
  const ranged = pool
    .filter((u) => u.stats.range > 1)
    .sort((a, b) => dps(a) - dps(b) || a.id.localeCompare(b.id));
  const tank = melee[0];
  const shooter = ranged[Math.floor(ranged.length / 2)];
  return [tank, shooter].flatMap((u) => (u ? [u.id] : []));
}

/** A team placed on its side. `boost` (%) raises the first unit's health and attack damage. */
function setup(ctx: GameCtx, ids: readonly string[], team: Team, boost: number): BattleUnitSetup[] {
  const cells = autoPlace(ctx, ids, team);
  return ids.map((def, i) => ({
    def,
    items: [],
    cell: cells[i] ?? { x: 0, y: 0 },
    ...(i === 0 && boost ? { bonus: { pct: { maxHp: boost, attackDamage: boost } } } : {}),
  }));
}

/** Remaining health share of one team at the end of a battle (summons count while they stand). */
function hpShare(r: BattleResult, team: Team): number {
  const max = new Map<number, number>();
  const hp = new Map<number, number>();
  for (const e of r.events) {
    if (e.type === 'unitSpawned' && e.team === team) {
      max.set(e.uid, e.maxHp);
      hp.set(e.uid, e.maxHp);
    } else if ((e.type === 'damage' || e.type === 'heal') && max.has(e.target)) hp.set(e.target, e.hp);
  }
  let have = 0;
  let total = 0;
  for (const [uid, m] of max) {
    total += m;
    have += Math.max(0, Math.min(m, hp.get(uid) ?? 0));
  }
  return total ? have / total : 0;
}

export interface Outcome {
  /** Team A's health share minus team B's, averaged (-1..1). */
  readonly margin: number;
  /** Share of battles team A won. */
  readonly wins: number;
}

/** Team A against team B over `seeds` battles, sides swapping every other seed. `boostB` (%) on B's first unit. */
export function fight(
  ctx: GameCtx,
  a: readonly string[],
  b: readonly string[],
  seeds = DEFAULT_SEEDS,
  boostB = 0,
): Outcome {
  let margin = 0;
  let wins = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const aIsPlayer = seed % 2 === 0;
    const mine: Team = aIsPlayer ? 'player' : 'enemy';
    const theirs: Team = aIsPlayer ? 'enemy' : 'player';
    const r = simulate(
      {
        seed,
        player: aIsPlayer ? setup(ctx, a, 'player', 0) : setup(ctx, b, 'player', boostB),
        enemy: aIsPlayer ? setup(ctx, b, 'enemy', boostB) : setup(ctx, a, 'enemy', 0),
      },
      ctx,
    );
    margin += hpShare(r, mine) - hpShare(r, theirs);
    if (r.winner === mine) wins++;
  }
  return { margin: margin / seeds, wins: wins / seeds };
}

/**
 * The evolved unit's team against the base's team with the base boosted by `boost` (%), averaged over
 * teammates at the base's star and at the evolved unit's star. Positive: the evolution is worth more.
 */
export function stepMargin(ctx: GameCtx, link: Link, boost: number, seeds = DEFAULT_SEEDS): number {
  const skip = [link.base.id, link.evolved.id];
  const stars = [...new Set([link.base.stars, link.evolved.stars])];
  let sum = 0;
  for (const s of stars) {
    const mates = matesAt(ctx, s, skip);
    sum += fight(ctx, [link.evolved.id, ...mates], [link.base.id, ...mates], seeds, boost).margin;
  }
  return sum / stars.length;
}

/**
 * The boost (%) on the base's health and attack damage that ties it with the evolved unit (-60..400).
 * The margin is not smooth near zero (fights flip on single events), so the bisection can land a few
 * points either side of the true tie; read steps as ±5 points, and see `TIE` for the test's allowance.
 */
export function step(ctx: GameCtx, link: Link, seeds = DEFAULT_SEEDS): number {
  let lo = -60;
  let hi = 400;
  for (let i = 0; i < 9; i++) {
    const mid = (lo + hi) / 2;
    if (stepMargin(ctx, link, mid, seeds) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The evolved unit alone against `copies` of its base, alone. */
export function duel(ctx: GameCtx, link: Link, copies: number, seeds = DEFAULT_SEEDS): Outcome {
  return fight(
    ctx,
    [link.evolved.id],
    Array.from({ length: copies }, () => link.base.id),
    seeds,
  );
}

/** Peer group key: units with the same stars and cost are compared with each other. */
export const peerGroup = (u: UnitDef): string => `${u.stars}★ cost ${u.cost}`;

/**
 * Peer score of each unit in `only` (default: every player unit): its average margin against every other
 * player unit of its group, teammates at its star.
 */
export function peerScores(
  ctx: GameCtx,
  seeds = DEFAULT_SEEDS,
  only?: readonly string[],
): Map<string, number> {
  const all = players(ctx);
  const targets = only ? all.filter((u) => only.includes(u.id)) : all;
  const done = new Map<string, number>();
  const out = new Map<string, number>();
  for (const u of targets) {
    const peers = all.filter((p) => p.id !== u.id && peerGroup(p) === peerGroup(u));
    let sum = 0;
    for (const p of peers) {
      // Each pair is fought once; the other side's score is the negative.
      const key = [u.id, p.id].sort().join('|');
      let m = done.get(key);
      if (m === undefined) {
        const mates = matesAt(ctx, u.stars, [u.id, p.id]);
        m = fight(ctx, [u.id, ...mates], [p.id, ...mates], seeds).margin;
        done.set(key, u.id < p.id ? m : -m);
      } else if (u.id > p.id) m = -m;
      sum += m;
    }
    out.set(u.id, peers.length ? sum / peers.length : 0);
  }
  return out;
}

/** Median of a list (the lower middle for even lengths), 0 for an empty one. */
export function median(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)] ?? 0;
}

/** Lower quartile. */
export function lowerQuartile(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 4)] ?? 0;
}
