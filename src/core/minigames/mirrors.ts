/**
 * Spec 0111: The Beacon Mirrors. A beam leaves the beacon at the grid's edge; each mirror turns it, stone walls
 * stop it, and a tower it crosses is lit. The player has a few turns (each flips one mirror between `/` and
 * `\`) to light the towers, then lights the beacon: each lit tower pays. A layout is kept only if its best
 * answer lights every tower and needs at least `minTurns` flips, checked by trying every mirror state.
 */
import type { Rng } from '../rng';
import type { Phase, PlaceGameSetup } from '../run/types';
import { fail, type Draft } from '../run/draft';
import { mut } from '../run/stream';
import { endGame, isNum, isRec, numList, recList, type PhaseOf, type PlaceGameRules } from './placeRules';

export type MirrorsSetup = Extract<PlaceGameSetup, { readonly game: 'mirrors' }>;

/** Steps per direction (0 up, 1 right, 2 down, 3 left). */
const DX: readonly number[] = [0, 1, 0, -1];
const DY: readonly number[] = [-1, 0, 1, 0];

/** Mirror 0 is `/`, 1 is `\`: the direction the beam leaves in. */
export const reflect = (dir: number, mirror: number): number => (mirror === 0 ? dir ^ 1 : 3 - dir);

export interface Beam {
  /** The cells the beam crosses, in order (the last one is where it stops or leaves). */
  readonly cells: readonly number[];
  /** Towers lit, as indexes into `towers`. */
  readonly lit: readonly number[];
  /** The way it heads out of the last cell (into the wall or off the grid). */
  readonly dir: number;
}

/** The beam with the mirrors in `states` (one 0 or 1 per mirror). */
export function traceBeam(su: MirrorsSetup, states: readonly number[]): Beam {
  const n = su.size;
  const mirrorAt = new Map(su.mirrors.map((m, i) => [m.cell, i]));
  const walls = new Set(su.walls);
  const cells: number[] = [];
  const lit = new Set<number>();
  const seen = new Set<number>();
  let cell = su.beacon.cell;
  let dir = su.beacon.dir;
  for (let guard = 0; guard < n * n * 4 + 4; guard++) {
    if (walls.has(cell)) break;
    if (seen.has(cell * 4 + dir)) break;
    seen.add(cell * 4 + dir);
    cells.push(cell);
    const t = su.towers.indexOf(cell);
    if (t >= 0) lit.add(t);
    const m = mirrorAt.get(cell);
    if (m !== undefined) dir = reflect(dir, states[m] ?? 0);
    const x = (cell % n) + (DX[dir] ?? 0);
    const y = Math.floor(cell / n) + (DY[dir] ?? 0);
    if (x < 0 || y < 0 || x >= n || y >= n) break;
    cell = y * n + x;
  }
  return { cells, lit: [...lit].sort((a, b) => a - b), dir };
}

/** The mirror states after the flips in `moves`. */
export function mirrorStates(su: MirrorsSetup, moves: readonly number[]): number[] {
  const st = su.mirrors.map((m) => m.dir);
  for (const i of moves) if (i >= 0 && i < st.length) st[i] = 1 - st[i]!;
  return st;
}

/** Every mirror state (as a bit mask) that lights all the towers. */
export function solutions(su: MirrorsSetup): number[] {
  const out: number[] = [];
  const m = su.mirrors.length;
  for (let mask = 0; mask < 1 << m; mask++) {
    const st = su.mirrors.map((_, i) => (mask >> i) & 1);
    if (traceBeam(su, st).lit.length === su.towers.length) out.push(mask);
  }
  return out;
}

const bits = (x: number): number => {
  let c = 0;
  for (let v = x; v; v &= v - 1) c++;
  return c;
};
const maskOf = (st: readonly number[]): number => st.reduce((a, v, i) => a | (v << i), 0);

/** The fewest flips from `states` to a state that lights every tower, and the nearest such state. */
export function fewestTurns(
  sols: readonly number[],
  states: readonly number[],
): { turns: number; best: number } {
  const from = maskOf(states);
  let turns = Infinity;
  let best = -1;
  for (const s of sols) {
    const d = bits(s ^ from);
    if (d < turns) {
      turns = d;
      best = s;
    }
  }
  return { turns, best };
}

interface Tunables {
  readonly size: number;
  readonly towers: number;
  readonly mirrors: number;
  readonly walls: number;
  readonly minTurns: number;
  readonly maxTurns: number;
  readonly spare: number;
}

/** One try at a layout, or null. */
function tryLayout(r: Rng, c: Tunables): MirrorsSetup | null {
  const n = c.size;
  const side = r.int(0, 3);
  const k = r.int(0, n - 1);
  // The beacon sits beside an edge cell and shines inward.
  const [cell, dir] =
    side === 0 ? [k, 2] : side === 1 ? [k * n + n - 1, 3] : side === 2 ? [(n - 1) * n + k, 0] : [k * n, 1];
  const free = r.shuffle(Array.from({ length: n * n }, (_, i) => i).filter((i) => i !== cell));
  const mirrorCells = free.slice(0, c.mirrors);
  const answer = mirrorCells.map(() => r.int(0, 1));
  const bare: MirrorsSetup = {
    game: 'mirrors',
    size: n,
    beacon: { cell, dir },
    towers: [],
    walls: [],
    mirrors: mirrorCells.map((m, i) => ({ cell: m, dir: answer[i]! })),
    turns: 0,
  };
  const path = traceBeam(bare, answer).cells;
  const mirrorSet = new Set(mirrorCells);
  const bends = path.filter((p) => mirrorSet.has(p)).length;
  if (bends < c.minTurns) return null;
  const open = [...new Set(path.filter((p) => !mirrorSet.has(p) && p !== cell))];
  if (open.length < c.towers + 2) return null;
  // Towers spread along the path: the last stretch and two more.
  const picks = r.shuffle(open.slice(0, -1)).slice(0, c.towers - 1);
  const towers = [...picks, open[open.length - 1]!];
  const onPath = new Set(path);
  const walls = r.shuffle(free.slice(c.mirrors).filter((i) => !onPath.has(i))).slice(0, c.walls);
  const su: MirrorsSetup = { ...bare, towers, walls };
  const sols = solutions(su);
  for (let t = 0; t < 40; t++) {
    const start = mirrorCells.map(() => r.int(0, 1));
    const { turns } = fewestTurns(sols, start);
    if (turns >= c.minTurns && turns <= c.maxTurns) {
      return {
        ...su,
        mirrors: mirrorCells.map((m, i) => ({ cell: m, dir: start[i]! })),
        turns: turns + c.spare,
      };
    }
  }
  return null;
}

/** A checked layout for when every try fails (a test holds it to the rules). */
export const MIRRORS_FALLBACK: MirrorsSetup = {
  game: 'mirrors',
  size: 6,
  beacon: { cell: 30, dir: 0 },
  towers: [18, 29, 35],
  walls: [3, 9, 4, 20, 22],
  mirrors: [
    { cell: 11, dir: 0 },
    { cell: 6, dir: 1 },
    { cell: 17, dir: 0 },
    { cell: 13, dir: 0 },
    { cell: 7, dir: 0 },
    { cell: 28, dir: 1 },
    { cell: 19, dir: 0 },
    { cell: 31, dir: 0 },
  ],
  turns: 5,
};

export function rollMirrors(r: Rng, c: Tunables): MirrorsSetup {
  for (let i = 0; i < 400; i++) {
    const su = tryLayout(r, c);
    if (su) return su;
  }
  return MIRRORS_FALLBACK;
}

/** How many towers the beam lights now. */
export const litNow = (su: MirrorsSetup, moves: readonly number[]): number =>
  traceBeam(su, mirrorStates(su, moves)).lit.length;

function settle(s: Draft, ph: PhaseOf<'mirrors'>, gold: number, moves: readonly number[]): void {
  const lit = litNow(ph.setup, moves);
  endGame(s, ph, lit > 0 ? 'won' : 'lost', lit * gold, { moves: [...moves], score: lit });
}

/** The move the panel sends when its clock runs out. */
export const MIRRORS_TIME_UP = -2;

export const mirrors: PlaceGameRules<'mirrors'> = {
  id: 'mirrors',
  roll: (ctx, r) => rollMirrors(r, ctx.config.places.minigame.mirrors),
  start: () => ({ moves: [] }),
  move: (ctx, s, ph, move) => {
    const gold = ctx.config.places.minigame.mirrors.gold;
    const moves = ph.state.moves ?? [];
    // -2: the time ran out (the panel keeps the clock); the towers lit now pay.
    if (move === MIRRORS_TIME_UP) return settle(s, ph, gold, moves);
    // -1 lights the beacon: the towers lit now pay. It waits until every tower is lit or the turns run out.
    if (move === -1) {
      if (moves.length < ph.setup.turns && litNow(ph.setup, moves) < ph.setup.towers.length)
        fail('Light every tower first');
      return settle(s, ph, gold, moves);
    }
    if (!Number.isInteger(move) || move < 0 || move >= ph.setup.mirrors.length) fail('No such mirror');
    if (moves.length >= ph.setup.turns) fail('No turns left');
    // The last turn leaves the beam to look at; lighting the beacon ends it.
    const next = [...moves, move];
    s.phase = mut<Phase>({ ...ph, state: { ...ph.state, moves: next } });
  },
  maxGold: (ctx) => {
    const c = ctx.config.places.minigame.mirrors;
    return c.towers * c.gold;
  },
  setupOk: (su) => {
    const n = su['size'];
    if (!isNum(n) || !Number.isInteger(n) || n < 2 || n > 12) return false;
    const inGrid = (v: unknown): boolean => isNum(v) && Number.isInteger(v) && v >= 0 && v < n * n;
    const dirOk = (v: unknown, hi: number): boolean => isNum(v) && Number.isInteger(v) && v >= 0 && v <= hi;
    const b = su['beacon'];
    return (
      isRec(b) &&
      inGrid(b['cell']) &&
      dirOk(b['dir'], 3) &&
      numList(su['towers']) &&
      (su['towers'] as unknown[]).every(inGrid) &&
      numList(su['walls']) &&
      (su['walls'] as unknown[]).every(inGrid) &&
      recList(su['mirrors'], (m) => inGrid(m['cell']) && dirOk(m['dir'], 1)) &&
      (su['mirrors'] as unknown[]).length <= 16 &&
      isNum(su['turns']) &&
      Number.isInteger(su['turns']) &&
      su['turns'] >= 0
    );
  },
  bot: (_ctx, ph, rng) => {
    const su = ph.setup;
    const moves = ph.state.moves ?? [];
    const st = mirrorStates(su, moves);
    if (moves.length >= su.turns || traceBeam(su, st).lit.length === su.towers.length)
      return { type: 'minigameMove', move: -1 };
    const { best } = fewestTurns(solutions(su), st);
    const wrong = st.map((v, i) => i).filter((i) => best >= 0 && ((best >> i) & 1) !== st[i]);
    // Mostly it turns a mirror toward the nearest answer; now and then a wrong one.
    const move = wrong.length > 0 && rng.chance(0.85) ? rng.pick(wrong) : rng.int(0, su.mirrors.length - 1);
    return { type: 'minigameMove', move };
  },
};
