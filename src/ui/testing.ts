/**
 * The testing area (spec 0078): any units, on any cells, with any items, fought out on open ground.
 * The setup, its turn into a battle input, and the totals of many fights of the same setup.
 */
import {
  BOARD_W,
  HALF,
  simulate,
  type BattleInput,
  type BattleResult,
  type GameCtx,
  type ItemId,
  type Team,
  type UnitId,
} from '../core';

export interface TestUnit {
  readonly def: UnitId;
  readonly items: readonly ItemId[];
  /** Absolute board cell: rows 0..HALF-1 are the enemy's, HALF.. the player's. */
  readonly x: number;
  readonly y: number;
}

export interface TestSetup {
  readonly units: readonly TestUnit[];
}

export const EMPTY_SETUP: TestSetup = { units: [] };

/** Which side a cell's row belongs to. */
export const sideOf = (y: number): Team => (y >= HALF ? 'player' : 'enemy');

export const unitAt = (s: TestSetup, x: number, y: number): number =>
  s.units.findIndex((u) => u.x === x && u.y === y);

/** Places `def` on an empty cell (no-op on a taken one). */
export function place(s: TestSetup, def: UnitId, x: number, y: number): TestSetup {
  if (unitAt(s, x, y) >= 0) return s;
  return { units: [...s.units, { def, items: [], x, y }] };
}

/** Moves unit `i` to a cell; onto a taken cell the two swap places. */
export function move(s: TestSetup, i: number, x: number, y: number): TestSetup {
  const from = s.units[i];
  if (!from) return s;
  const j = unitAt(s, x, y);
  return {
    units: s.units.map((u, k) => (k === i ? { ...u, x, y } : k === j ? { ...u, x: from.x, y: from.y } : u)),
  };
}

export const remove = (s: TestSetup, i: number): TestSetup => ({ units: s.units.filter((_, k) => k !== i) });

export function update(s: TestSetup, i: number, f: (u: TestUnit) => TestUnit): TestSetup {
  return { units: s.units.map((u, k) => (k === i ? f(u) : u)) };
}

/** The cell seen from the other side: the board turned half a turn. */
const mirrorCell = (x: number, y: number): { x: number; y: number } => ({
  x: BOARD_W - 1 - x,
  y: HALF * 2 - 1 - y,
});

/** One side copied onto the other, mirrored, replacing what stood there: a mirror match. */
export function mirror(s: TestSetup, from: Team): TestSetup {
  const keep = s.units.filter((u) => sideOf(u.y) === from);
  return { units: [...keep, ...keep.map((u) => ({ ...u, ...mirrorCell(u.x, u.y) }))] };
}

/** Every unit on one side taken off. */
export const clearSide = (s: TestSetup, side: Team): TestSetup => ({
  units: s.units.filter((u) => sideOf(u.y) !== side),
});

/** Both sides trade places. */
export const swapSides = (s: TestSetup): TestSetup => ({
  units: s.units.map((u) => ({ ...u, ...mirrorCell(u.x, u.y) })),
});

/** The units of one side, in the order they are handed to the battle. */
export const teamOf = (s: TestSetup, team: Team): TestUnit[] => s.units.filter((u) => sideOf(u.y) === team);

export function toBattleInput(s: TestSetup, seed: number): BattleInput {
  const setup = (u: TestUnit): BattleInput['player'][number] => ({
    def: u.def,
    items: u.items,
    cell: { x: u.x, y: u.y },
  });
  return { seed, player: teamOf(s, 'player').map(setup), enemy: teamOf(s, 'enemy').map(setup) };
}

/** Drops what the content no longer has (a saved setup from an older build), and cells off the board. */
export function sanitize(ctx: GameCtx, raw: unknown): TestSetup {
  const db = ctx.content.db;
  const list = (raw as { units?: unknown } | null)?.units;
  if (!Array.isArray(list)) return EMPTY_SETUP;
  let s = EMPTY_SETUP;
  for (const r of list as Partial<TestUnit>[]) {
    const { def, x, y } = r;
    if (typeof def !== 'string' || !db.units[def]) continue;
    if (!Number.isInteger(x) || !Number.isInteger(y)) continue;
    if ((x as number) < 0 || (x as number) >= BOARD_W || (y as number) < 0 || (y as number) >= HALF * 2)
      continue;
    const next = place(s, def, x as number, y as number);
    if (next === s) continue;
    const items = (Array.isArray(r.items) ? r.items : [])
      .filter((it): it is ItemId => typeof it === 'string' && db.items[it] !== undefined)
      .slice(0, ctx.config.run.itemSlots);
    s = update(next, next.units.length - 1, (u) => ({ ...u, items }));
  }
  return s;
}

/** A unit's totals over many fights, by its place in its team's setup list. */
export interface UnitTotals {
  readonly team: Team;
  readonly setup: number;
  readonly def: UnitId;
  readonly dealt: number;
  readonly taken: number;
  readonly healed: number;
  /** Fraction of the fights it was standing at the end. */
  readonly survived: number;
}

export interface BatchSummary {
  readonly fights: number;
  readonly playerWins: number;
  /** Mean length of a fight, in seconds. */
  readonly seconds: number;
  /** Per unit means. */
  readonly units: readonly UnitTotals[];
}

/** Adds one fight's result into running totals (kept as sums; `finish` turns them into means). */
export interface BatchTally {
  fights: number;
  playerWins: number;
  ticks: number;
  units: Map<
    string,
    { team: Team; setup: number; def: UnitId; dealt: number; taken: number; healed: number; survived: number }
  >;
}

export const newTally = (): BatchTally => ({ fights: 0, playerWins: 0, ticks: 0, units: new Map() });

export function addResult(t: BatchTally, r: BattleResult): void {
  t.fights++;
  if (r.winner === 'player') t.playerWins++;
  t.ticks += r.ticks;
  for (const s of r.stats) {
    // Summons and the risen have no setup place: they count toward nobody's line.
    if (s.setup === undefined) continue;
    const key = `${s.team}:${s.setup}`;
    const u = t.units.get(key) ?? {
      team: s.team,
      setup: s.setup,
      def: s.def,
      dealt: 0,
      taken: 0,
      healed: 0,
      survived: 0,
    };
    u.dealt += s.damageDealt;
    u.taken += s.damageTaken;
    u.healed += s.healing;
    if (s.survived) u.survived++;
    t.units.set(key, u);
  }
}

export function finish(t: BatchTally, ticksPerSecond: number): BatchSummary {
  const n = Math.max(1, t.fights);
  const units = [...t.units.values()]
    .map((u) => ({
      team: u.team,
      setup: u.setup,
      def: u.def,
      dealt: u.dealt / n,
      taken: u.taken / n,
      healed: u.healed / n,
      survived: u.survived / n,
    }))
    .sort((a, b) => (a.team === b.team ? b.dealt - a.dealt : a.team === 'player' ? -1 : 1));
  return { fights: t.fights, playerWins: t.playerWins, seconds: t.ticks / n / ticksPerSecond, units };
}

const KEY = 'marchwright.testing';

export function loadSetup(ctx: GameCtx): TestSetup {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(ctx, JSON.parse(raw)) : EMPTY_SETUP;
  } catch {
    return EMPTY_SETUP;
  }
}

export function saveSetup(s: TestSetup): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Private windows and full storage: the setup just isn't remembered.
  }
}

/**
 * A random team for one side: `size` recruitable units of 1 or 2 stars, each with 0 to 2 combined items;
 * melee in the front rows, ranged behind, from the middle out.
 */
export function randomTeam(ctx: GameCtx, side: Team, size: number, rand: () => number): TestUnit[] {
  const db = ctx.content.db;
  const pool = Object.values(db.units).filter((u) => u.pool === 'player' && u.stars <= 2);
  const items = Object.values(db.items).filter((it) => it.tier > 1);
  const pickOf = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
  const defs = Array.from({ length: size }, () => pickOf(pool));
  // Rows from the front line back, for the player's half; the enemy's is the board turned.
  const rows = Array.from({ length: HALF }, (_, i) => HALF + i);
  const cols = [3, 4, 2, 5, 1, 6, 0, 7];
  const taken = new Set<string>();
  const cellFor = (ranged: boolean): { x: number; y: number } => {
    const order = ranged ? [...rows].reverse() : rows;
    for (const y of order)
      for (const x of cols) {
        if (taken.has(`${x},${y}`)) continue;
        taken.add(`${x},${y}`);
        return side === 'player' ? { x, y } : mirrorCell(x, y);
      }
    return { x: 0, y: 0 };
  };
  // Melee first, so they take the front cells.
  const sorted = [...defs].sort((a, b) => a.stats.range - b.stats.range);
  return sorted.map((d) => {
    const n = Math.floor(rand() * 3);
    return {
      def: d.id,
      items: Array.from({ length: Math.min(n, ctx.config.run.itemSlots) }, () => pickOf(items).id),
      ...cellFor(d.stats.range > 1),
    };
  });
}

/** How far a match is from even, and the win rate it was measured at. */
export interface EvenMatch {
  readonly setup: TestSetup;
  /** Your side's win rate over `fights`. */
  readonly rate: number;
  readonly fights: number;
}

/**
 * Looks for a close match (spec 0078): a random team of yours, then enemy teams, each measured over a
 * few fights, keeping the one nearest an even split and changing one of its units at a time. A team
 * that lands inside `tolerance` is measured again over more fights before it counts. `step` runs for
 * about `ms` and says whether the search is over.
 */
export function evenMatchSearch(
  ctx: GameCtx,
  size: number,
  rand: () => number,
  opts: { quick?: number; confirm?: number; tolerance?: number; maxTries?: number } = {},
): { step: (ms: number) => boolean; best: () => EvenMatch | null; tries: () => number } {
  const quick = opts.quick ?? 24;
  const confirm = opts.confirm ?? 100;
  const tolerance = opts.tolerance ?? 0.06;
  const maxTries = opts.maxTries ?? 80;
  const player = randomTeam(ctx, 'player', size, rand);
  let best: EvenMatch | null = null;
  let tries = 0;
  let done = false;
  const seedBase = Math.floor(rand() * 1e9);
  const measure = (s: TestSetup, n: number): number => {
    let wins = 0;
    for (let i = 0; i < n; i++)
      if (simulate(toBattleInput(s, seedBase + tries * 1000 + i), ctx).winner === 'player') wins++;
    return wins / n;
  };
  /** A new enemy: at first a fresh one, later the best so far with one unit rerolled. */
  const nextEnemy = (): TestUnit[] => {
    const fresh = randomTeam(ctx, 'enemy', size, rand);
    if (!best || rand() < 0.3) return fresh;
    const enemy = teamOf(best.setup, 'enemy');
    const k = Math.floor(rand() * enemy.length);
    const swap = fresh[k] ?? fresh[0];
    return enemy.map((u, i) => (i === k && swap ? { ...swap, x: u.x, y: u.y } : u));
  };
  const step = (ms: number): boolean => {
    const until = performance.now() + ms;
    while (!done && performance.now() < until) {
      tries++;
      const setup: TestSetup = { units: [...player, ...nextEnemy()] };
      const rate = measure(setup, quick);
      if (!best || Math.abs(rate - 0.5) < Math.abs(best.rate - 0.5)) {
        if (Math.abs(rate - 0.5) <= tolerance) {
          const sure = measure(setup, confirm);
          best = { setup, rate: sure, fights: confirm };
          if (Math.abs(sure - 0.5) <= tolerance) done = true;
        } else best = { setup, rate, fights: quick };
      }
      if (tries >= maxTries) done = true;
    }
    return done;
  };
  return { step, best: () => best, tries: () => tries };
}
