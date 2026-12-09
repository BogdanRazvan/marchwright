/**
 * Six Chests (spec 0111): open chests one at a time, each adds `chests.gold` to the pot; one of them is a
 * mimic that eats the pot. Stop any time. Played in the core: `minigameMove` with a chest's index opens it,
 * with -1 stops. `moves` holds the chests opened, in order.
 */
import { fail } from '../run/draft';
import type { GameCtx } from '../context';
import { mut } from '../run/stream';
import type { Phase } from '../run/types';
import { endGame, isNum, whole, type PlaceGameRules } from './placeRules';

/** The move that stops and takes the pot. */
export const CHESTS_STOP = -1;

/** The pot after these chests (0 once the mimic bit). */
export function chestsPot(ctx: GameCtx, mimic: number, opened: readonly number[]): number {
  if (opened.includes(mimic)) return 0;
  return opened.length * ctx.config.places.minigame.chests.gold;
}

export const chests: PlaceGameRules<'chests'> = {
  id: 'chests',
  roll: (ctx, r) => ({ game: 'chests', mimic: r.int(0, ctx.config.places.minigame.chests.count - 1) }),
  move(ctx, s, ph, move) {
    const cfg = ctx.config.places.minigame.chests;
    const opened = ph.state.moves ?? [];
    if (move === CHESTS_STOP) {
      if (opened.length === 0) fail('Open a chest first');
      return endGame(s, ph, 'stopped', chestsPot(ctx, ph.setup.mimic, opened));
    }
    const i = whole(move, 0, cfg.count - 1, 'chest');
    if (opened.includes(i)) fail('That chest is open');
    const moves = [...opened, i];
    if (i === ph.setup.mimic) return endGame(s, ph, 'lost', 0, { moves });
    // Every chest but the mimic open: nothing is left to win.
    if (moves.length >= cfg.count - 1)
      return endGame(s, ph, 'won', chestsPot(ctx, ph.setup.mimic, moves), { moves });
    s.phase = mut<Phase>({ ...ph, state: { ...ph.state, moves } });
  },
  maxGold: (ctx) => {
    const cfg = ctx.config.places.minigame.chests;
    return (cfg.count - 1) * cfg.gold;
  },
  setupOk: (su, ctx) =>
    isNum(su.mimic) &&
    Number.isInteger(su.mimic) &&
    su.mimic >= 0 &&
    su.mimic < ctx.config.places.minigame.chests.count,
  bot(ctx, ph, rng) {
    const cfg = ctx.config.places.minigame.chests;
    const opened = ph.state.moves ?? [];
    // Pushes its luck a little less with every chest: stops after two or three as a rule.
    if (opened.length > 0 && rng.chance(opened.length / (cfg.count - 1) + 0.15))
      return { type: 'minigameMove', move: CHESTS_STOP };
    const next = Array.from({ length: cfg.count }, (_, i) => i).filter((i) => !opened.includes(i));
    return { type: 'minigameMove', move: rng.pick(next) };
  },
};
