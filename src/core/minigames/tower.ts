/**
 * The Tower Stack (spec 0111): a stone slides back and forth above the tower; drop it and whatever hangs
 * over the stone below is cut away, so the next stone is that wide. A stone that misses (or is cut thinner
 * than `minWidth`) ends the stack. Each stone slides faster. Played in the panel; the score is stones set.
 */
import { clampScore, endGame, isNum, type PlaceGameRules } from './placeRules';

/** The bot's chance to set its first stone, less this for each next (faster, narrower) one. */
const BOT_EYE = 0.95;
const BOT_FADE = 0.03;

export const tower: PlaceGameRules<'tower'> = {
  id: 'tower',
  roll: (ctx, r) => {
    const cfg = ctx.config.places.minigame.tower;
    const periods = Array.from({ length: cfg.stones }, (_, i) =>
      Math.max(500, cfg.periodMs - i * cfg.speedUpMs + r.int(-80, 80)),
    );
    return { game: 'tower', periods };
  },
  finish: (ctx, s, ph, raw) => {
    const cfg = ctx.config.places.minigame.tower;
    const score = clampScore(raw, 0, cfg.stones);
    const gold = Math.min(ctx.config.places.minigame.maxGold, score * cfg.gold);
    endGame(s, ph, gold > 0 ? 'won' : 'lost', gold, { score });
  },
  maxGold: (ctx) => {
    const cfg = ctx.config.places.minigame.tower;
    return cfg.stones * cfg.gold;
  },
  setupOk: (su) =>
    Array.isArray(su.periods) && su.periods.length > 0 && su.periods.every((p) => isNum(p) && p > 0),
  bot: (ctx, _ph, rng) => {
    const stones = ctx.config.places.minigame.tower.stones;
    let score = 0;
    while (score < stones && rng.chance(BOT_EYE - score * BOT_FADE)) score++;
    return { type: 'minigameFinish', score };
  },
};
