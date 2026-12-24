/**
 * The testing area (spec 0078): any units, on any cells, with any items, fought out on open ground.
 * The setup, its turn into a battle input, and the totals of many fights of the same setup.
 */
import {
  BOARD_W,
  HALF,
  type BattleInput,
  type BattleResult,
  isRanged,
  type GameCtx,
  type ItemId,
  type Team,
  type UnitId,
} from '../core';
import { freeCell, travelerEvent } from '../core/run/fightEvents';

/** A fight event to add to a test fight (spec 0095). */
export type TestEvent = 'none' | 'storm' | 'wind' | 'rain' | 'travelerPlayer' | 'travelerEnemy';
export const TEST_EVENTS: readonly { readonly id: TestEvent; readonly name: string }[] = [
  { id: 'none', name: 'No event' },
  { id: 'storm', name: 'Lightning storm' },
  { id: 'wind', name: 'Gale' },
  { id: 'rain', name: 'Heavy rain' },
  { id: 'travelerPlayer', name: 'Traveler for you' },
  { id: 'travelerEnemy', name: 'Traveler for the enemy' },
];

/**
 * `input` with a fight event: the weather, or a traveler (any faction's 1 star unit, picked by the seed) on a free cell of his side.
 */
export function withTestEvent(ctx: GameCtx, input: BattleInput, ev: TestEvent): BattleInput {
  if (ev === 'none') return input;
  if (ev === 'storm' || ev === 'wind' || ev === 'rain') return { ...input, weather: ev };
  const t = travelerEvent(ctx, (input.seed % 9973) / 9973);
  if (t.kind !== 'traveler') return input;
  const team: Team = ev === 'travelerPlayer' ? 'player' : 'enemy';
  const side = input[team];
  const def = ctx.content.db.units[t.unit];
  const used = new Set(side.map((u) => u.cell.y * BOARD_W + u.cell.x));
  const cell = def ? freeCell(team, isRanged(def), undefined, used) : null;
  if (!cell) return input;
  return { ...input, [team]: [...side, { def: t.unit, items: [], cell, traveler: true }] };
}

export interface TestUnit {
  readonly def: UnitId;
  readonly items: readonly ItemId[];
  /** Absolute board cell: rows 0..HALF-1 are the enemy's, HALF.. the player's. */
  readonly x: number;
  readonly y: number;
  /** An act boss's three skills, in order (spec 0153); absent: its first three. */
  readonly skills?: readonly string[];
}

export interface TestSetup {
  readonly units: readonly TestUnit[];
  /**
   * Loose items for the item bench of a practice fight (spec 0101). Absent means none: the match model's
   * banked line-ups carry no bench, and a bench never changes an instant fight.
   */
  readonly bench?: readonly ItemId[];
}

/** The item bench's size in the game (the warband screen's item grid). */
export const TEST_BENCH_SIZE = 8;

export const benchOf = (s: TestSetup): readonly ItemId[] => s.bench ?? [];

/** The setup with this item bench (dropped when empty, so a line-up without one stays the same). */
export function withBench(s: TestSetup, bench: readonly ItemId[]): TestSetup {
  const units = s.units;
  return bench.length > 0 ? { units, bench: bench.slice(0, TEST_BENCH_SIZE) } : { units };
}

/** Only the units: what the match model and its bank key a match by. */
export const lineup = (s: TestSetup): TestSetup => ({ units: s.units });

export const EMPTY_SETUP: TestSetup = { units: [] };

/** Which side a cell's row belongs to. */
export const sideOf = (y: number): Team => (y >= HALF ? 'player' : 'enemy');

export const unitAt = (s: TestSetup, x: number, y: number): number =>
  s.units.findIndex((u) => u.x === x && u.y === y);

/** Places `def` on an empty cell (no-op on a taken one). */
export function place(s: TestSetup, def: UnitId, x: number, y: number): TestSetup {
  if (unitAt(s, x, y) >= 0) return s;
  return { ...s, units: [...s.units, { def, items: [], x, y }] };
}

/** Moves unit `i` to a cell; onto a taken cell the two swap places. */
export function move(s: TestSetup, i: number, x: number, y: number): TestSetup {
  const from = s.units[i];
  if (!from) return s;
  const j = unitAt(s, x, y);
  return {
    ...s,
    units: s.units.map((u, k) => (k === i ? { ...u, x, y } : k === j ? { ...u, x: from.x, y: from.y } : u)),
  };
}

export const remove = (s: TestSetup, i: number): TestSetup => ({
  ...s,
  units: s.units.filter((_, k) => k !== i),
});

export function update(s: TestSetup, i: number, f: (u: TestUnit) => TestUnit): TestSetup {
  return { ...s, units: s.units.map((u, k) => (k === i ? f(u) : u)) };
}

/** The cell seen from the other side: the board turned half a turn. */
const mirrorCell = (x: number, y: number): { x: number; y: number } => ({
  x: BOARD_W - 1 - x,
  y: HALF * 2 - 1 - y,
});

/** One side copied onto the other, mirrored, replacing what stood there: a mirror match. */
export function mirror(s: TestSetup, from: Team): TestSetup {
  const keep = s.units.filter((u) => sideOf(u.y) === from);
  return { ...s, units: [...keep, ...keep.map((u) => ({ ...u, ...mirrorCell(u.x, u.y) }))] };
}

/** Every unit on one side taken off. */
export const clearSide = (s: TestSetup, side: Team): TestSetup => ({
  ...s,
  units: s.units.filter((u) => sideOf(u.y) !== side),
});

/** Both sides trade places. */
export const swapSides = (s: TestSetup): TestSetup => ({
  ...s,
  units: s.units.map((u) => ({ ...u, ...mirrorCell(u.x, u.y) })),
});

/** The units of one side, in the order they are handed to the battle. */
export const teamOf = (s: TestSetup, team: Team): TestUnit[] => s.units.filter((u) => sideOf(u.y) === team);

export function toBattleInput(s: TestSetup, seed: number): BattleInput {
  const setup = (u: TestUnit): BattleInput['player'][number] => ({
    def: u.def,
    items: u.items,
    cell: { x: u.x, y: u.y },
    ...(u.skills ? { skills: u.skills } : {}),
  });
  return { seed, player: teamOf(s, 'player').map(setup), enemy: teamOf(s, 'enemy').map(setup) };
}

/**
 * Drops what the content no longer has (a saved setup from an older build), and cells off the board.
 * A save from before the item bench (spec 0101) has none.
 */
export function sanitize(ctx: GameCtx, raw: unknown): TestSetup {
  const db = ctx.content.db;
  const list = (raw as { units?: unknown } | null)?.units;
  if (!Array.isArray(list)) return EMPTY_SETUP;
  const rawBench = (raw as { bench?: unknown }).bench;
  const bench = (Array.isArray(rawBench) ? rawBench : []).filter(
    (it): it is ItemId => typeof it === 'string' && db.items[it] !== undefined,
  );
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
    const own = db.units[def]?.bossSkills?.map((k) => k.id) ?? [];
    const skills = (Array.isArray(r.skills) ? (r.skills as unknown[]) : []).filter(
      (k): k is string => typeof k === 'string' && own.includes(k),
    );
    const picked = new Set(skills).size === ctx.config.battle.bossPhasesPct.length + 1 ? { skills } : {};
    s = update(next, next.units.length - 1, (u) => ({ ...u, items, ...picked }));
  }
  return withBench(s, bench);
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
 * A random team for one side: `size` recruitable units of 1 or 2 stars, each with 0 to 2 combined items
 * (none when `withItems` is off); melee in the front rows, ranged behind, from the middle out.
 */
export function randomTeam(
  ctx: GameCtx,
  side: Team,
  size: number,
  rand: () => number,
  withItems = true,
): TestUnit[] {
  const db = ctx.content.db;
  const pool = Object.values(db.units).filter((u) => u.pool === 'player' && u.stars <= 2);
  const items = Object.values(db.items).filter((it) => it.tier > 1 && !it.relic);
  const pickOf = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T;
  return placeTeam(
    ctx,
    side,
    Array.from({ length: size }, () => {
      const n = withItems ? Math.floor(rand() * 3) : 0;
      return {
        def: pickOf(pool).id,
        items: Array.from({ length: Math.min(n, ctx.config.run.itemSlots) }, () => pickOf(items).id),
      };
    }),
  );
}

/** Puts units with their items on one side's half: melee in the front rows, ranged behind, from the middle out. */
export function placeTeam(
  ctx: GameCtx,
  side: Team,
  picks: readonly { def: UnitId; items: readonly ItemId[] }[],
): TestUnit[] {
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
  const range = (def: UnitId): number => ctx.content.db.units[def]?.stats.range ?? 1;
  // Melee first, so they take the front cells.
  const sorted = [...picks].sort((a, b) => range(a.def) - range(b.def));
  return sorted.map((p) => ({ def: p.def, items: [...p.items], ...cellFor(range(p.def) > 1) }));
}
