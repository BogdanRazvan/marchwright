/**
 * Team mix measurement (spec 0012), shared by `npm run comps` and `tests/comps.test.ts`.
 *
 * Random 5 unit teams of one star level with a set number of tanks (real content, faction bonuses on,
 * no items) fight random teams with 2 tanks, sides swapping every other battle, and at 2★ also the
 * generated enemies of the hard floors. Stacking tanks should not beat a balanced team.
 *
 * Teams are compared at equal value (2026-12-02, the paladin line): the other side is drawn to the same
 * total cost (within `VALUE_SLACK`), so the check measures stacking tanks, not owning rarer units (the
 * five 2★ tanks hold both 2★ legendaries).
 */
import { simulate } from '../core/battle/simulate';
import type { BattleUnitSetup, Team } from '../core/battle/types';
import type { GameCtx } from '../core/context';
import type { UnitDef } from '../core/defs';
import { type Rng, createRng } from '../core/rng';
import { autoPlace, generateEnemies } from '../core/run/enemies';

export const TEAM_SIZE = 5;
/** Tanks in the balanced team everything is measured against. */
export const BALANCED_TANKS = 2;
/** Hard floors for 2★ teams (a 5 unit 3★ team outclasses every floor's budget). */
export const HARD_FLOORS = [10, 12, 14] as const;
/** Teams per hard floor measure: 80 left about ±3% noise, as big as the margin (2026-12-02). */
export const HARD_FLOOR_TEAMS = 240;
/** How far (in total cost) a drawn team may sit from the value it is matched to. */
export const VALUE_SLACK = 2;
/** Draws tried to find a team of matching value before taking the closest. */
const VALUE_TRIES = 200;

/** A tank is a unit whose main job (its first battle style) is tank. */
export const isTank = (u: UnitDef): boolean => u.styles[0] === 'tank';

function pools(ctx: GameCtx, stars: number): { tanks: string[]; others: string[] } {
  const pool = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player' && u.stars === stars);
  return {
    tanks: pool.filter(isTank).map((u) => u.id),
    others: pool.filter((u) => !isTank(u)).map((u) => u.id),
  };
}

function draw(rng: Rng, from: readonly string[], n: number): string[] {
  const left = [...from];
  const out: string[] = [];
  while (out.length < n && left.length)
    out.push(left.splice(Math.floor(rng.next() * left.length), 1)[0] ?? '');
  // A short pool would quietly measure a different team (e.g. no tanks at all if `isTank` matched none).
  if (out.length < n) throw new Error(`team mix: wanted ${n} units, the pool has ${from.length}`);
  return out;
}

const valueOf = (ctx: GameCtx, ids: readonly string[]): number =>
  ids.reduce((n, id) => n + (ctx.content.db.units[id]?.cost ?? 0), 0);

/** A team with `tanks` tanks whose total cost is within `VALUE_SLACK` of `target` (else the closest drawn). */
function drawValued(
  ctx: GameCtx,
  rng: Rng,
  t: readonly string[],
  o: readonly string[],
  tanks: number,
  target: number | null,
): string[] {
  let best: string[] = [];
  let bestGap = Infinity;
  for (let k = 0; k < (target === null ? 1 : VALUE_TRIES); k++) {
    const team = [...draw(rng, t, tanks), ...draw(rng, o, TEAM_SIZE - tanks)];
    const gap = target === null ? 0 : Math.abs(valueOf(ctx, team) - target);
    if (gap < bestGap) {
      best = team;
      bestGap = gap;
    }
    if (gap <= VALUE_SLACK) break;
  }
  return best;
}

/** The average total cost of an all tank team of this star: the value the mixed teams are matched to. */
export function tankTeamValue(ctx: GameCtx, stars: number): number {
  const { tanks } = pools(ctx, stars);
  return (valueOf(ctx, tanks) / Math.max(1, tanks.length)) * TEAM_SIZE;
}

function place(ctx: GameCtx, ids: readonly string[], side: Team): BattleUnitSetup[] {
  const cells = autoPlace(ctx, ids, side);
  return ids.map((def, k) => ({ def, items: [], cell: cells[k] ?? { x: 0, y: 0 } }));
}

/** Share of battles (0..1) a team with `tanks` tanks wins against a balanced team of the same star. */
export function headToHead(ctx: GameCtx, stars: number, tanks: number, battles = 120): number {
  const { tanks: t, others: o } = pools(ctx, stars);
  const rng = createRng(77 + tanks + 10 * stars);
  let wins = 0;
  for (let i = 0; i < battles; i++) {
    const a = [...draw(rng, t, tanks), ...draw(rng, o, TEAM_SIZE - tanks)];
    const b = drawValued(ctx, rng, t, o, BALANCED_TANKS, valueOf(ctx, a));
    const aIsPlayer = i % 2 === 0;
    const r = simulate(
      {
        seed: i + 1,
        player: place(ctx, aIsPlayer ? a : b, 'player'),
        enemy: place(ctx, aIsPlayer ? b : a, 'enemy'),
      },
      ctx,
    );
    if ((r.winner === 'player') === aIsPlayer) wins++;
  }
  return wins / battles;
}

/**
 * Win rate (0..1) of 2★ teams with `tanks` tanks against the generated enemies of the hard floors, each
 * team drawn to a total cost near `value` (null: any).
 */
export function hardFloors(
  ctx: GameCtx,
  tanks: number,
  teams = HARD_FLOOR_TEAMS,
  value: number | null = null,
): number {
  const act = ctx.content.db.acts[0];
  if (!act) throw new Error('no act');
  const { tanks: t, others: o } = pools(ctx, 2);
  const rng = createRng(500 + tanks);
  let wins = 0;
  let fights = 0;
  for (let i = 0; i < teams; i++) {
    const player = place(ctx, drawValued(ctx, rng, t, o, tanks, value), 'player');
    for (const floor of HARD_FLOORS) {
      const node = { id: `f${floor}`, floor, col: 3, type: 'battle' as const, next: [] };
      const enemy = generateEnemies(ctx, act, node, createRng(31 * i + floor));
      if (simulate({ seed: i + 1, player, enemy }, ctx).winner === 'player') wins++;
      fights++;
    }
  }
  return fights ? wins / fights : 0;
}
