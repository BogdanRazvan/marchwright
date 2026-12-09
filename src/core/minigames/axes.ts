/**
 * Axe Throw (spec 0111): a log spins on the wall with the rival's axes already in it. Throw from below:
 * an axe sticks where the log faces you, unless it lands within `gap` degrees of another axe, which ends the
 * game. Each throw spins the log faster. Played in the panel; the score is the axes that stuck.
 */
import { clampScore, endGame, isNum, numList, type PlaceGameRules } from './placeRules';

/** The bot's chance to stick its first axe, less this for each next (faster, more crowded) throw. */
const BOT_EYE = 0.9;
const BOT_FADE = 0.05;

export const axes: PlaceGameRules<'axes'> = {
  id: 'axes',
  roll: (ctx, r) => {
    const cfg = ctx.config.places.minigame.axes;
    // Rival axes spread evenly round the log, then turned by a seeded offset and jitter.
    const at = r.int(0, 359);
    const stuck = Array.from(
      { length: cfg.rivals },
      (_, i) => (at + Math.round((360 / cfg.rivals) * i) + r.int(-20, 20) + 360) % 360,
    );
    const periods = Array.from({ length: cfg.throws }, (_, i) =>
      Math.max(600, cfg.periodMs - i * cfg.speedUpMs + r.int(-100, 100)),
    );
    return { game: 'axes', stuck, periods };
  },
  finish: (ctx, s, ph, raw) => {
    const cfg = ctx.config.places.minigame.axes;
    const score = clampScore(raw, 0, cfg.throws);
    const gold = Math.min(
      ctx.config.places.minigame.maxGold,
      score >= cfg.throws ? cfg.allGold : score * cfg.gold,
    );
    endGame(s, ph, gold > 0 ? 'won' : 'lost', gold, { score });
  },
  maxGold: (ctx) => {
    const cfg = ctx.config.places.minigame.axes;
    return Math.max(cfg.allGold, cfg.throws * cfg.gold);
  },
  setupOk: (su) =>
    numList(su.stuck) &&
    Array.isArray(su.periods) &&
    su.periods.length > 0 &&
    su.periods.every((p) => isNum(p) && p > 0),
  bot: (ctx, _ph, rng) => {
    const throws = ctx.config.places.minigame.axes.throws;
    let score = 0;
    while (score < throws && rng.chance(BOT_EYE - score * BOT_FADE)) score++;
    return { type: 'minigameFinish', score };
  },
};
