/**
 * Knucklebones Duel (spec 0111): you and the innkeeper roll two dice a round, for `dice.rounds` rounds; the
 * higher total wins the round and the keeper wins ties. Once a round you may reroll one of your dice: every
 * roll and reroll is set on arrival. Played in the core: `minigameMove` 0 or 1 rerolls that die, 2 keeps
 * both; `moves` holds each round's choice.
 */
import type { GameCtx } from '../context';
import { mut } from '../run/stream';
import type { Phase, PlaceGameSetup } from '../run/types';
import { endGame, recList, whole, type PlaceGameRules } from './placeRules';

/** The move that keeps both dice. */
export const DICE_KEEP = 2;

type DiceSetup = Extract<PlaceGameSetup, { readonly game: 'dice' }>;

export interface DiceRound {
  /** Your dice after the choice, and the keeper's. */
  readonly you: readonly number[];
  readonly keeper: readonly number[];
  readonly yours: number;
  readonly theirs: number;
  /** Which die was rerolled, if any. */
  readonly rerolled: number | null;
  readonly won: boolean;
}

/** Two dice, each a whole 1 to 6. */
const pair = (x: unknown): boolean =>
  Array.isArray(x) && x.length === 2 && x.every((d) => Number.isInteger(d) && d >= 1 && d <= 6);

const sum = (d: readonly number[]): number => d.reduce((a, b) => a + b, 0);

/** Round `i` played with `choice` (0 or 1 rerolls that die, anything else keeps). */
export function diceRound(setup: DiceSetup, i: number, choice: number): DiceRound | null {
  const r = setup.rounds[i];
  if (!r) return null;
  const rerolled = choice === 0 || choice === 1 ? choice : null;
  const you = r.you.map((d, k) => (k === rerolled ? (r.reroll[k] ?? d) : d));
  const yours = sum(you);
  const theirs = sum(r.keeper);
  // The keeper wins ties.
  return { you, keeper: r.keeper, yours, theirs, rerolled, won: yours > theirs };
}

/** Every round played so far. */
export function diceRounds(setup: DiceSetup, moves: readonly number[]): DiceRound[] {
  return moves.flatMap((m, i) => diceRound(setup, i, m) ?? []);
}

const won = (ctx: GameCtx, setup: DiceSetup, moves: readonly number[]): number =>
  diceRounds(setup, moves).filter((r) => r.won).length * ctx.config.places.minigame.dice.gold;

export const dice: PlaceGameRules<'dice'> = {
  id: 'dice',
  roll: (ctx, r) => {
    const d = (): number => r.int(1, 6);
    return {
      game: 'dice',
      rounds: Array.from({ length: ctx.config.places.minigame.dice.rounds }, () => ({
        you: [d(), d()],
        keeper: [d(), d()],
        reroll: [d(), d()],
      })),
    };
  },
  move(ctx, s, ph, move) {
    const choice = whole(move, 0, DICE_KEEP, 'choice');
    const moves = [...(ph.state.moves ?? []), choice];
    if (moves.length >= ph.setup.rounds.length) {
      const gold = won(ctx, ph.setup, moves);
      return endGame(s, ph, gold > 0 ? 'won' : 'lost', gold, { moves });
    }
    s.phase = mut<Phase>({ ...ph, state: { ...ph.state, moves } });
  },
  maxGold: (ctx) => ctx.config.places.minigame.dice.rounds * ctx.config.places.minigame.dice.gold,
  setupOk: (su) =>
    Array.isArray(su.rounds) &&
    su.rounds.length > 0 &&
    recList(su.rounds, (r) => pair(r.you) && pair(r.keeper) && pair(r.reroll)),
  bot(_ctx, ph) {
    // Rerolls its lower die when it is not ahead; keeps a winning pair.
    const i = (ph.state.moves ?? []).length;
    const r = ph.setup.rounds[i];
    if (!r) return { type: 'minigameMove', move: DICE_KEEP };
    const yours = sum(r.you);
    const theirs = sum(r.keeper);
    if (yours > theirs) return { type: 'minigameMove', move: DICE_KEEP };
    return { type: 'minigameMove', move: (r.you[0] ?? 0) <= (r.you[1] ?? 0) ? 0 : 1 };
  },
};
