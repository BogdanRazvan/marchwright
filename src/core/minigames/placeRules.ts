/**
 * What every spec 0111 place game shares: its rules' shape (one file per game, listed in `./index.ts`) and
 * the helpers that end a game and move gold while it plays.
 */
import type { GameCtx } from '../context';
import type { MapNode } from '../map/types';
import type { Rng } from '../rng';
import { fail, type Draft } from '../run/draft';
import { mut } from '../run/stream';
import type {
  MinigamePhase,
  MinigameState,
  Phase,
  PlaceGame,
  PlaceGameSetup,
  PlayerAction,
  RunState,
} from '../run/types';

/** A place game's phase, its setup narrowed to that game. */
export type PhaseOf<G extends PlaceGame> = MinigamePhase & {
  readonly setup: Extract<PlaceGameSetup, { readonly game: G }>;
};

export interface PlaceGameRules<G extends PlaceGame> {
  readonly id: G;
  /** The layout, rolled on arrival from the `minigames` stream (`r`), so a reload replays it. */
  roll(ctx: GameCtx, r: Rng, node: MapNode, s: Draft): Extract<PlaceGameSetup, { readonly game: G }>;
  /** Why Play is barred (a fee it cannot cover), or null. Default: never barred. */
  blocked?(ctx: GameCtx, gold: number): string | null;
  /** Extra state Play starts with (after `blocked`). */
  start?(ctx: GameCtx, s: Draft, ph: PhaseOf<G>): Partial<MinigameState>;
  /** The panel's score, for games played in the UI: clamp it and end the game with `endGame`. */
  finish?(ctx: GameCtx, s: Draft, ph: PhaseOf<G>, score: number): void;
  /** One move played in the core (`minigameMove`): what `move` and `amount` mean is the game's own. */
  move?(ctx: GameCtx, s: Draft, ph: PhaseOf<G>, move: number, amount: number | undefined): void;
  /** The most gold one visit can pay (a test holds it to `maxGold`). */
  maxGold(ctx: GameCtx): number;
  /** A saved setup's shape and references, checked on load. */
  setupOk(su: Readonly<Record<string, unknown>>, ctx: GameCtx): boolean;
  /** The bot's next action while the game is playing (Play and Leave on the intro are handled for it). */
  bot(ctx: GameCtx, ph: PhaseOf<G>, rng: Rng, s: RunState): PlayerAction;
}

/** Gold won or lost while the game plays (a trap, a stake, a bid): never below 0, tracked in `net`. */
export function payNow(s: Draft, ph: MinigamePhase, gold: number, extra: Partial<MinigameState> = {}): void {
  const delta = Math.max(-s.gold, gold);
  s.gold += delta;
  s.phase = mut<Phase>({
    ...ph,
    state: { ...ph.state, ...extra, net: (ph.state.net ?? 0) + delta },
  });
}

/** End it: add `gold` (it may be 0), and show the visit's net gold in `paid`. */
export function endGame(
  s: Draft,
  ph: MinigamePhase,
  outcome: NonNullable<MinigameState['outcome']>,
  gold: number,
  extra: Partial<MinigameState> = {},
): void {
  const add = Math.max(-s.gold, gold);
  s.gold += add;
  const net = (ph.state.net ?? 0) + add;
  s.phase = mut<Phase>({
    ...ph,
    state: { ...ph.state, ...extra, stage: 'done', outcome, net, paid: { gold: net, item: null } },
  });
}

/** A finite whole number in [min, max], or a failed action. */
export function whole(v: number | undefined, min: number, max: number, what: string): number {
  if (v === undefined || !Number.isInteger(v) || v < min || v > max) fail(`No such ${what}`);
  return v;
}

/** A score from the panel, rounded and clamped. */
export function clampScore(raw: number, min: number, max: number): number {
  if (!Number.isFinite(raw)) fail('No score');
  return Math.max(min, Math.min(max, Math.round(raw)));
}

/** Shape checks for `setupOk`. */
export const isNum = (e: unknown): e is number => typeof e === 'number' && Number.isFinite(e);
export const numList = (x: unknown): boolean => Array.isArray(x) && x.every(isNum);
export const isRec = (x: unknown): x is Readonly<Record<string, unknown>> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
export const recList = (x: unknown, ok: (e: Readonly<Record<string, unknown>>) => boolean): boolean =>
  Array.isArray(x) && x.every((e) => isRec(e) && ok(e));
