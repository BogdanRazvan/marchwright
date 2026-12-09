/**
 * The Treasure Dig (spec 0111): `dig.digs` digs on a `dig.size` square field. A chest, coins and traps were
 * buried on arrival. A coin pays `dig.coinGold` at once, a trap costs its 1 or 2 gold at once (never below 0),
 * and the chest pays `dig.chestGold` and ends the dig. Every other dig shows its steps to the chest, along rows
 * and columns. Played in the core: each `minigameMove` is the cell dug; `moves` holds the cells.
 */
import type { GameCtx } from '../context';
import { fail } from '../run/draft';
import type { PlaceGameSetup } from '../run/types';
import { endGame, isNum, numList, payNow, recList, whole, type PlaceGameRules } from './placeRules';

type DigSetup = Extract<PlaceGameSetup, { readonly game: 'dig' }>;

/** Steps from `a` to `b` along rows and columns. */
export function digSteps(size: number, a: number, b: number): number {
  return Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size));
}

/** The gold one dug cell moves: a coin's pay, a trap's cost (below 0), the chest's pay, or 0. */
export function digGold(ctx: GameCtx, setup: DigSetup, cell: number): number {
  const cfg = ctx.config.places.minigame.dig;
  if (cell === setup.chest) return cfg.chestGold;
  if (setup.coins.includes(cell)) return cfg.coinGold;
  return -(setup.traps.find((t) => t.cell === cell)?.gold ?? 0);
}

/** Cells that could still hold the chest: undug, and at the steps every dig so far showed. */
export function chestCould(size: number, setup: DigSetup, dug: readonly number[]): number[] {
  return Array.from({ length: size * size }, (_, i) => i).filter(
    (i) => !dug.includes(i) && dug.every((d) => digSteps(size, d, i) === digSteps(size, d, setup.chest)),
  );
}

export const dig: PlaceGameRules<'dig'> = {
  id: 'dig',
  roll: (ctx, r) => {
    const cfg = ctx.config.places.minigame.dig;
    const cells = r.shuffle(Array.from({ length: cfg.size * cfg.size }, (_, i) => i));
    const [lo = 1, hi = lo] = cfg.trapGold;
    return {
      game: 'dig',
      chest: cells[0] ?? 0,
      coins: cells.slice(1, 1 + cfg.coins),
      traps: cells
        .slice(1 + cfg.coins, 1 + cfg.coins + cfg.traps)
        .map((cell) => ({ cell, gold: r.int(lo, hi) })),
    };
  },
  move(ctx, s, ph, move) {
    const cfg = ctx.config.places.minigame.dig;
    const dug = ph.state.moves ?? [];
    const cell = whole(move, 0, cfg.size * cfg.size - 1, 'cell');
    if (dug.includes(cell)) fail('Already dug');
    const moves = [...dug, cell];
    const gold = digGold(ctx, ph.setup, cell);
    if (cell === ph.setup.chest) return endGame(s, ph, 'won', gold, { moves });
    if (moves.length < cfg.digs) return payNow(s, ph, gold, { moves });
    const net = (ph.state.net ?? 0) + Math.max(-s.gold, gold);
    endGame(s, ph, net > 0 ? 'stopped' : 'lost', gold, { moves });
  },
  maxGold: (ctx) => {
    const cfg = ctx.config.places.minigame;
    const coins = Math.min(cfg.dig.coins, cfg.dig.digs - 1);
    return Math.min(cfg.maxGold, cfg.dig.chestGold + coins * cfg.dig.coinGold);
  },
  setupOk: (su, ctx) => {
    const size = ctx.config.places.minigame.dig.size;
    const n = size * size;
    const cell = (x: unknown): boolean => isNum(x) && Number.isInteger(x) && x >= 0 && x < n;
    return (
      cell(su.chest) &&
      numList(su.coins) &&
      (su.coins as unknown[]).every(cell) &&
      recList(su.traps, (t) => cell(t.cell) && isNum(t.gold) && t.gold >= 0)
    );
  },
  bot(ctx, ph, rng) {
    // Digs where the chest could still be, by the steps shown so far.
    const size = ctx.config.places.minigame.dig.size;
    const could = chestCould(size, ph.setup, ph.state.moves ?? []);
    return { type: 'minigameMove', move: rng.pick(could.length ? could : [ph.setup.chest]) };
  },
};
