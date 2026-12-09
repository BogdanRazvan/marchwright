/**
 * The Dragon's Pile (spec 0111): a pile of `nim.min` to `nim.max` coins; you and the dragon take 1 to
 * `nim.take` in turns, you first. You keep what you take; whoever takes the last coin doubles their take.
 * The dragon plays the winning move (leave a multiple of `take + 1`) but slips on the turns rolled on
 * arrival. Played in the core: `minigameMove` is the coins you take; the dragon answers at once. `moves`
 * holds your takes; the dragon's follow from the setup.
 */
import type { GameCtx } from '../context';
import { mut } from '../run/stream';
import { fail } from '../run/draft';
import type { Phase, PlaceGameSetup } from '../run/types';
import { endGame, isNum, whole, type PlaceGameRules } from './placeRules';

type NimSetup = Extract<PlaceGameSetup, { readonly game: 'nim' }>;

export interface NimTurn {
  readonly who: 'you' | 'dragon';
  readonly took: number;
  readonly slip: boolean;
}

export interface NimState {
  readonly pile: number;
  readonly you: number;
  readonly dragon: number;
  readonly turns: readonly NimTurn[];
  /** Who took the last coin, once the pile is empty. */
  readonly last: 'you' | 'dragon' | null;
}

/** The dragon's take from `pile` on its `turn`-th move. */
export function dragonTake(take: number, pile: number, turn: number, slip: boolean): number {
  const most = Math.min(take, pile);
  const win = pile % (take + 1);
  // A winning move when one exists and it does not slip; else a take set by the turn (never the winning one).
  if (win > 0 && !slip) return win;
  const others = Array.from({ length: most }, (_, i) => i + 1).filter((n) => n !== win || most === 1);
  return others[turn % others.length] ?? 1;
}

/** Replay your takes against the dragon. */
export function nimReplay(ctx: GameCtx, setup: NimSetup, moves: readonly number[]): NimState {
  const take = ctx.config.places.minigame.nim.take;
  let pile = setup.pile;
  let you = 0;
  let dragon = 0;
  let last: NimState['last'] = null;
  const turns: NimTurn[] = [];
  moves.forEach((n, i) => {
    if (pile <= 0) return;
    const t = Math.min(n, pile);
    pile -= t;
    you += t;
    turns.push({ who: 'you', took: t, slip: false });
    if (pile === 0) {
      last = 'you';
      return;
    }
    const slip = setup.slips[i] ?? false;
    const d = dragonTake(take, pile, i, slip);
    pile -= d;
    dragon += d;
    turns.push({ who: 'dragon', took: d, slip: slip && pile % (take + 1) !== 0 });
    if (pile === 0) last = 'dragon';
  });
  return { pile, you, dragon, turns, last };
}

/** What a finished pile pays you: your take, doubled if you took the last coin, within the cap. */
export function nimPay(ctx: GameCtx, st: NimState): number {
  const gold = st.last === 'you' ? st.you * 2 : st.you;
  return Math.min(ctx.config.places.minigame.maxGold, gold);
}

export const nim: PlaceGameRules<'nim'> = {
  id: 'nim',
  roll: (ctx, r) => {
    const cfg = ctx.config.places.minigame.nim;
    const pile = r.int(cfg.min, cfg.max);
    // One slip roll for every dragon turn there could be.
    return { game: 'nim', pile, slips: Array.from({ length: pile }, () => r.chance(cfg.slip)) };
  },
  move(ctx, s, ph, move) {
    const before = nimReplay(ctx, ph.setup, ph.state.moves ?? []);
    if (before.pile <= 0) fail('The pile is empty');
    const n = whole(move, 1, Math.min(ctx.config.places.minigame.nim.take, before.pile), 'take');
    const moves = [...(ph.state.moves ?? []), n];
    const after = nimReplay(ctx, ph.setup, moves);
    if (after.pile > 0) {
      s.phase = mut<Phase>({ ...ph, state: { ...ph.state, moves } });
      return;
    }
    const gold = nimPay(ctx, after);
    return endGame(s, ph, after.last === 'you' ? 'won' : gold > 0 ? 'stopped' : 'lost', gold, { moves });
  },
  maxGold: (ctx) => Math.min(ctx.config.places.minigame.maxGold, ctx.config.places.minigame.nim.max * 2),
  setupOk: (su) =>
    isNum(su.pile) && su.pile > 0 && Array.isArray(su.slips) && su.slips.every((x) => typeof x === 'boolean'),
  bot(ctx, ph, rng) {
    const take = ctx.config.places.minigame.nim.take;
    const st = nimReplay(ctx, ph.setup, ph.state.moves ?? []);
    const most = Math.min(take, st.pile);
    const win = st.pile % (take + 1);
    // Knows the trick of leaving a multiple of four, but misses it now and then.
    const n = win > 0 && rng.chance(0.7) ? win : rng.int(1, most);
    return { type: 'minigameMove', move: Math.max(1, Math.min(most, n)) };
  },
};
