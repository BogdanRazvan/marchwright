/**
 * Spot the Odd Soldier (spec 0111): each round shows a numbered muster of soldiers for `seconds`; one
 * differs from the rest in one detail (its plume, its shield mark or the hand that holds its spear). Then
 * they hide behind their numbers and you name the odd one. Played in the panel; the score is rounds right.
 */
import { clampScore, endGame, isNum, recList, type PlaceGameRules } from './placeRules';

/** What can differ on the odd soldier. */
export const SOLDIER_DETAILS = ['plume', 'mark', 'spear'] as const;
export type SoldierDetail = (typeof SOLDIER_DETAILS)[number];

/**
 * A soldier's look: `look` packs the round's base (bit 0: a tall plume, else a short one; bit 1: a cross on
 * the shield, else a ring); the odd soldier flips its round's `detail` (the spear goes to the left hand).
 */
export interface SoldierLook {
  readonly plume: 'tall' | 'short';
  readonly mark: 'cross' | 'ring';
  readonly spear: 'right' | 'left';
}
export function soldierLook(look: number, odd: boolean, detail: string): SoldierLook {
  const base: SoldierLook = {
    plume: look & 1 ? 'tall' : 'short',
    mark: look & 2 ? 'cross' : 'ring',
    spear: 'right',
  };
  if (!odd) return base;
  if (detail === 'plume') return { ...base, plume: base.plume === 'tall' ? 'short' : 'tall' };
  if (detail === 'mark') return { ...base, mark: base.mark === 'cross' ? 'ring' : 'cross' };
  return { ...base, spear: 'left' };
}

/** The bot's chance to name the odd soldier in a round. */
const BOT_EYE = 0.7;

export const soldiers: PlaceGameRules<'soldiers'> = {
  id: 'soldiers',
  roll: (ctx, r) => {
    const cfg = ctx.config.places.minigame.soldiers;
    const rounds = Array.from({ length: cfg.rounds }, () => ({
      odd: r.int(0, cfg.count - 1),
      detail: r.pick(SOLDIER_DETAILS),
      look: r.int(0, 3),
    }));
    return { game: 'soldiers', rounds };
  },
  finish: (ctx, s, ph, raw) => {
    const cfg = ctx.config.places.minigame.soldiers;
    const score = clampScore(raw, 0, ph.setup.rounds.length);
    const gold = Math.min(ctx.config.places.minigame.maxGold, score * cfg.gold);
    endGame(s, ph, gold > 0 ? 'won' : 'lost', gold, { score });
  },
  maxGold: (ctx) => {
    const cfg = ctx.config.places.minigame.soldiers;
    return cfg.rounds * cfg.gold;
  },
  setupOk: (su, ctx) =>
    Array.isArray(su.rounds) &&
    su.rounds.length > 0 &&
    recList(
      su.rounds,
      (e) =>
        isNum(e.odd) &&
        e.odd >= 0 &&
        e.odd < ctx.config.places.minigame.soldiers.count &&
        isNum(e.look) &&
        (SOLDIER_DETAILS as readonly unknown[]).includes(e.detail),
    ),
  bot: (_ctx, ph, rng) => ({
    type: 'minigameFinish',
    score: ph.setup.rounds.filter(() => rng.chance(BOT_EYE)).length,
  }),
};
