/**
 * Spec 0111: The Tilt Maze. A marble rests in a walled box; each tilt turns the box a quarter turn left or
 * right, and the marble falls until a wall or the box's side stops it, picking up the coins it rolls over.
 * Rolling through the exit pays and ends it; so does running out of tilts or stopping, with the coins kept.
 * A layout is kept only if the exit is reachable in `minTilts` to `maxTilts` tilts, found by a search over
 * every (cell, way down) the marble can reach.
 */
import type { Rng } from '../rng';
import { fail, type Draft } from '../run/draft';
import { mut } from '../run/stream';
import type { Phase, PlaceGameSetup } from '../run/types';
import { endGame, isNum, numList, type PhaseOf, type PlaceGameRules } from './placeRules';

export type MazeSetup = Extract<PlaceGameSetup, { readonly game: 'maze' }>;

/** Which way is down on the board, by turn (0 down, 1 right, 2 up, 3 left: the box turned clockwise). */
const GX: readonly number[] = [0, 1, 0, -1];
const GY: readonly number[] = [1, 0, -1, 0];

/** Tilt right (clockwise) and tilt left: added to the turn. */
export const TILT_RIGHT = 1;
export const TILT_LEFT = 3;
/** The move that stops and keeps the coins. */
export const STOP = -1;
/** The move the panel sends when its clock runs out: the coins so far pay. */
export const MAZE_TIME_UP = -2;

interface Board {
  readonly n: number;
  readonly wall: (cell: number) => boolean;
  readonly exit: number;
}

const boardOf = (rows: readonly string[], exit: number): Board => ({
  n: rows.length,
  wall: (c) => rows[Math.floor(c / rows.length)]?.[c % rows.length] !== '.',
  exit,
});

export interface Fall {
  /** Where it stops (the exit when it rolls out). */
  readonly at: number;
  /** Every cell it crosses after the one it left, in order. */
  readonly path: readonly number[];
  readonly out: boolean;
}

/** The marble at `from` falls with turn `turn` until something stops it or it rolls through the exit. */
export function fall(b: Board, from: number, turn: number): Fall {
  const path: number[] = [];
  let at = from;
  if (at === b.exit) return { at, path, out: true };
  for (let i = 0; i < b.n; i++) {
    const x = (at % b.n) + (GX[turn] ?? 0);
    const y = Math.floor(at / b.n) + (GY[turn] ?? 0);
    if (x < 0 || y < 0 || x >= b.n || y >= b.n) break;
    const next = y * b.n + x;
    if (b.wall(next)) break;
    at = next;
    path.push(at);
    if (at === b.exit) return { at, path, out: true };
  }
  return { at, path, out: false };
}

/** Where the marble is after `moves`, the coins it picked up (indexes into `coins`) and if it is out. */
export function replay(
  su: MazeSetup,
  moves: readonly number[],
): { at: number; turn: number; got: number[]; out: boolean; trail: number[] } {
  const b = boardOf(su.rows, su.exit);
  const got = new Set<number>();
  let at = su.start;
  let turn = 0;
  let out = false;
  const trail: number[] = [];
  for (const m of moves) {
    turn = (turn + m) % 4;
    const f = fall(b, at, turn);
    for (const c of f.path) {
      const k = su.coins.indexOf(c);
      if (k >= 0) got.add(k);
    }
    trail.push(...f.path);
    at = f.at;
    if (f.out) {
      out = true;
      break;
    }
  }
  return { at, turn, got: [...got].sort((a, c) => a - c), out, trail };
}

/**
 * The fewest tilts from (`at`, `turn`) to the exit and the first tilt of such a route, or null when out of
 * reach.
 */
export function solveMaze(
  su: Pick<MazeSetup, 'rows' | 'exit'>,
  at: number,
  turn: number,
): { tilts: number; first: number } | null {
  const b = boardOf(su.rows, su.exit);
  const key = (c: number, t: number): number => c * 4 + t;
  const seen = new Map<number, { tilts: number; first: number }>();
  seen.set(key(at, turn), { tilts: 0, first: 0 });
  let wave: [number, number][] = [[at, turn]];
  while (wave.length > 0) {
    const nextWave: [number, number][] = [];
    for (const [c, t] of wave) {
      const here = seen.get(key(c, t))!;
      for (const tilt of [TILT_RIGHT, TILT_LEFT]) {
        const nt = (t + tilt) % 4;
        const f = fall(b, c, nt);
        const step = { tilts: here.tilts + 1, first: here.tilts === 0 ? tilt : here.first };
        if (f.out) return step;
        if (seen.has(key(f.at, nt))) continue;
        seen.set(key(f.at, nt), step);
        nextWave.push([f.at, nt]);
      }
    }
    wave = nextWave;
  }
  return null;
}

/** Every cell the marble can roll over within `tilts` tilts from the start (not stopping at the exit). */
function reachable(b: Board, start: number, tilts: number): Set<number> {
  const cells = new Set<number>();
  const seen = new Set<number>([start * 4]);
  let wave: [number, number][] = [[start, 0]];
  for (let d = 0; d < tilts; d++) {
    const nextWave: [number, number][] = [];
    for (const [c, t] of wave) {
      for (const tilt of [TILT_RIGHT, TILT_LEFT]) {
        const nt = (t + tilt) % 4;
        const f = fall(b, c, nt);
        if (f.out) continue;
        for (const p of f.path) cells.add(p);
        if (seen.has(f.at * 4 + nt)) continue;
        seen.add(f.at * 4 + nt);
        nextWave.push([f.at, nt]);
      }
    }
    wave = nextWave;
  }
  return cells;
}

interface Tunables {
  readonly size: number;
  readonly walls: number;
  readonly coins: number;
  readonly minTilts: number;
  readonly maxTilts: number;
  readonly spare: number;
}

function tryLayout(r: Rng, c: Tunables): MazeSetup | null {
  const n = c.size;
  const cells = Array.from({ length: n * n }, (_, i) => i);
  const walls = new Set(r.shuffle(cells).slice(0, c.walls));
  const rows = Array.from({ length: n }, (_, y) =>
    Array.from({ length: n }, (_, x) => (walls.has(y * n + x) ? '#' : '.')).join(''),
  );
  const open = cells.filter((i) => !walls.has(i));
  const exit = r.pick(open);
  const drop = r.pick(open.filter((i) => i !== exit));
  // The marble starts where it settles when the box is upright.
  const settled = fall(boardOf(rows, -1), drop, 0).at;
  if (settled === exit) return null;
  const best = solveMaze({ rows, exit }, settled, 0);
  if (!best || best.tilts < c.minTilts || best.tilts > c.maxTilts) return null;
  const tilts = best.tilts + c.spare;
  const spots = [...reachable(boardOf(rows, exit), settled, tilts)].filter(
    (i) => i !== settled && i !== exit,
  );
  if (spots.length < c.coins) return null;
  return { game: 'maze', rows, start: settled, exit, coins: r.shuffle(spots).slice(0, c.coins), tilts };
}

/** A checked layout for when every try fails (a test holds it to the rules). */
export const MAZE_FALLBACK: MazeSetup = {
  game: 'maze',
  rows: ['.......', '......#', '......#', '##.#..#', '......#', '.#..##.', '.....##'],
  start: 42,
  exit: 1,
  coins: [46, 28, 44],
  tilts: 7,
};

export function rollMaze(r: Rng, c: Tunables): MazeSetup {
  for (let i = 0; i < 200; i++) {
    const su = tryLayout(r, c);
    if (su) return su;
  }
  return MAZE_FALLBACK;
}

function settle(
  s: Draft,
  ph: PhaseOf<'maze'>,
  c: { coinGold: number; exitGold: number },
  moves: readonly number[],
  stopped: boolean,
): void {
  const { got, out } = replay(ph.setup, moves);
  const gold = got.length * c.coinGold + (out ? c.exitGold : 0);
  endGame(s, ph, out ? 'won' : stopped ? 'stopped' : 'lost', gold, { moves: [...moves], score: got.length });
}

export const maze: PlaceGameRules<'maze'> = {
  id: 'maze',
  roll: (ctx, r) => rollMaze(r, ctx.config.places.minigame.maze),
  start: () => ({ moves: [] }),
  move: (ctx, s, ph, move) => {
    const c = ctx.config.places.minigame.maze;
    const moves = ph.state.moves ?? [];
    if (move === STOP) return settle(s, ph, c, moves, true);
    if (move === MAZE_TIME_UP) return settle(s, ph, c, moves, false);
    if (move !== TILT_RIGHT && move !== TILT_LEFT) fail('No such tilt');
    if (moves.length >= ph.setup.tilts) fail('No tilts left');
    const next = [...moves, move];
    if (replay(ph.setup, next).out || next.length >= ph.setup.tilts) return settle(s, ph, c, next, false);
    s.phase = mut<Phase>({ ...ph, state: { ...ph.state, moves: next } });
  },
  maxGold: (ctx) => {
    const c = ctx.config.places.minigame.maze;
    return c.coins * c.coinGold + c.exitGold;
  },
  setupOk: (su, ctx) => {
    const rows = su['rows'];
    if (!Array.isArray(rows) || rows.length < 2 || rows.length > 12) return false;
    const n = rows.length;
    if (!rows.every((row) => typeof row === 'string' && row.length === n && /^[#.]+$/.test(row)))
      return false;
    const floor = (v: unknown): boolean =>
      isNum(v) &&
      Number.isInteger(v) &&
      v >= 0 &&
      v < n * n &&
      (rows[Math.floor(v / n)] as string)[v % n] === '.';
    return (
      floor(su['start']) &&
      floor(su['exit']) &&
      numList(su['coins']) &&
      (su['coins'] as unknown[]).length <= ctx.config.places.minigame.maze.coins &&
      (su['coins'] as unknown[]).every(floor) &&
      isNum(su['tilts']) &&
      Number.isInteger(su['tilts']) &&
      su['tilts'] >= 1
    );
  },
  bot: (_ctx, ph, rng) => {
    const { at, turn } = replay(ph.setup, ph.state.moves ?? []);
    const left = ph.setup.tilts - (ph.state.moves ?? []).length;
    const way = solveMaze(ph.setup, at, turn);
    if (!way || way.tilts > left) return { type: 'minigameMove', move: STOP };
    // Mostly the shortest way; now and then the other tilt.
    const move = rng.chance(0.85) ? way.first : way.first === TILT_RIGHT ? TILT_LEFT : TILT_RIGHT;
    return { type: 'minigameMove', move };
  },
};
