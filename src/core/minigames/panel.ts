/**
 * The panel minigames (spec 0059 step 6, cut to four by spec 0110): archery, bones, memory and the catapult.
 * Everything random (target paths, wind, dice, cards) is rolled from the `minigames` stream on arrival and
 * kept in the phase. Skill games report a score (`minigameFinish`), clamped here and paid by the game's
 * rule; bones goes one roll at a time (`minigameStep`). None costs health or a unit.
 */
import type { GameCtx } from '../context';
import type { MapNode } from '../map/types';
import type { Rng } from '../rng';
import { fail, type Draft } from '../run/draft';
import { rollUnitOffer } from '../run/offers';
import { canJoin, joinUnit } from '../run/roster';
import { mut, stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup, MinigameState, PanelGame, Phase, SkillGame } from '../run/types';

export const PANEL_GAMES: readonly PanelGame[] = ['archery', 'bones', 'memory', 'catapult'];
export const SKILL_GAMES: readonly SkillGame[] = ['archery', 'memory', 'catapult'];

export const isPanelGame = (g: string): g is PanelGame => (PANEL_GAMES as readonly string[]).includes(g);
export const isSkillGame = (g: string): g is SkillGame => (SKILL_GAMES as readonly string[]).includes(g);

/** Two decimals, so a saved layout reads cleanly. */
const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Archery's targets: enough for every hit the cap pays plus every life, each a little faster. */
export const archeryShots = (ctx: GameCtx): number => {
  const cfg = ctx.config.places.minigame;
  return Math.ceil(cfg.maxGold / cfg.archery.goldPerHit) + cfg.archery.lives;
};

/** A panel game's layout and rolls, from the `minigames` stream. */
export function rollPanel(ctx: GameCtx, s: Draft, game: PanelGame, node: MapNode): MinigameSetup {
  const cfg = ctx.config.places.minigame;
  return stream(s, 'minigames', (r: Rng): MinigameSetup => {
    switch (game) {
      case 'archery':
        return {
          game,
          shots: Array.from({ length: archeryShots(ctx) }, (_, i) => ({
            start: r2(r.next()),
            speed: r2(0.5 + r.next() * 0.3 + i * 0.1),
          })),
        };
      case 'bones': {
        // Every face adds a gold or a bone, so this many rolls always reaches the cap or a bust.
        const n = cfg.bones.maxGold + cfg.bones.bust;
        return { game, rolls: Array.from({ length: n }, () => r.int(0, cfg.bones.faces.length - 1)) };
      }
      case 'memory': {
        const units = rollUnitOffer(ctx, node.floor, cfg.memory.pairs, r);
        const cards = r.shuffle([...units, ...units]);
        return { game, cards, prize: units.length ? r.pick(units) : null };
      }
      case 'catapult':
        return {
          game,
          target: r2(0.45 + r.next() * 0.45),
          wind: Array.from({ length: cfg.catapult.shots }, () =>
            r.int(-cfg.catapult.wind, cfg.catapult.wind),
          ),
        };
    }
  });
}

/** A skill game's score range: archery counts hits, memory pairs, catapult whether a stone landed. */
export function scoreRange(ctx: GameCtx, game: SkillGame): { readonly min: number; readonly max: number } {
  const cfg = ctx.config.places.minigame;
  switch (game) {
    case 'archery':
      return { min: 0, max: archeryShots(ctx) };
    case 'memory':
      return { min: 0, max: cfg.memory.pairs };
    case 'catapult':
      return { min: 0, max: 1 };
  }
}

/** What a skill game's score pays, the gold within the cap. */
export function skillReward(
  ctx: GameCtx,
  game: SkillGame,
  score: number,
): { readonly gold: number; readonly unit: boolean } {
  const cfg = ctx.config.places.minigame;
  const cap = (g: number): number => Math.max(0, Math.min(cfg.maxGold, g));
  switch (game) {
    case 'archery':
      return { gold: cap(score * cfg.archery.goldPerHit), unit: false };
    case 'memory':
      return { gold: cap(score * cfg.memory.goldPerPair), unit: score >= cfg.memory.pairs };
    case 'catapult':
      return { gold: cap(score >= 1 ? cfg.catapult.gold : 0), unit: false };
  }
}

/** Why a panel game cannot start: memory of the fallen costs its fee. */
export function playBlocked(ctx: GameCtx, game: PanelGame, gold: number): string | null {
  const fee = game === 'memory' ? ctx.config.places.minigame.memory.fee : 0;
  return gold < fee ? `It costs ${fee} gold to play` : null;
}

/** Start a panel game (memory takes its fee): from here Leave is gone until it ends. */
export function playPanel(ctx: GameCtx, s: Draft, ph: MinigamePhase): void {
  if (!isPanelGame(ph.game)) fail('Not a panel game');
  const why = playBlocked(ctx, ph.game, s.gold);
  if (why) fail(why);
  if (ph.game === 'memory') s.gold -= ctx.config.places.minigame.memory.fee;
  s.phase = mut<Phase>({
    ...ph,
    state: { stage: 'playing', ...(ph.game === 'bones' ? { rolled: 0, pot: 0, bones: 0 } : {}) },
  });
}

/** End it: pay the gold, and show how it went. */
function settle(
  s: Draft,
  ph: MinigamePhase,
  outcome: NonNullable<MinigameState['outcome']>,
  gold: number,
  extra: Partial<MinigameState> = {},
): void {
  s.gold += gold;
  s.phase = mut<Phase>({
    ...ph,
    state: { ...ph.state, ...extra, stage: 'done', outcome, paid: { gold, item: null } },
  });
}

/** A skill game's result from the UI: clamped to its range, paid by its table. */
export function finishPanel(ctx: GameCtx, s: Draft, ph: MinigamePhase, raw: number): void {
  if (!isSkillGame(ph.game)) fail('Not a game played for a score');
  if (ph.state.stage !== 'playing') fail('Not playing');
  if (!Number.isFinite(raw)) fail('No score');
  const { min, max } = scoreRange(ctx, ph.game);
  const score = Math.max(min, Math.min(max, Math.round(raw)));
  const pay = skillReward(ctx, ph.game, score);
  let joined: MinigameState['joined'];
  // Memory pays its unit for every pair on the board, even when a small pool laid out fewer than the config.
  const allPairs =
    ph.setup.game === 'memory' && ph.setup.cards.length > 0 && score >= ph.setup.cards.length / 2;
  if (
    (pay.unit || allPairs) &&
    ph.setup.game === 'memory' &&
    ph.setup.prize &&
    canJoin(ctx, s, ph.setup.prize)
  ) {
    joinUnit(ctx, s, ph.setup.prize);
    joined = ph.setup.prize;
  }
  const won = pay.gold > 0 || joined !== undefined;
  settle(s, ph, won ? 'won' : 'lost', pay.gold, {
    score,
    ...(joined !== undefined ? { joined } : {}),
  });
}

/** Bones, one roll at a time: stop for the pot, or roll until the cap or a bust. */
export function stepPanel(ctx: GameCtx, s: Draft, ph: MinigamePhase, choice: 'roll' | 'stop'): void {
  if (ph.state.stage !== 'playing') fail('Not playing');
  if (ph.setup.game !== 'bones') fail('Not a game played step by step');
  const cfg = ctx.config.places.minigame.bones;
  const st = ph.state;
  const pot = st.pot ?? 0;
  if (choice === 'stop') {
    if ((st.rolled ?? 0) === 0) fail('Roll first');
    return settle(s, ph, pot > 0 ? 'stopped' : 'lost', Math.min(cfg.maxGold, pot));
  }
  const i = st.rolled ?? 0;
  const at = ph.setup.rolls[i];
  const face = at === undefined ? undefined : cfg.faces[at];
  if (!face) fail('No dice left');
  const next = { rolled: i + 1, pot: pot + (face.gold ?? 0), bones: (st.bones ?? 0) + (face.bones ?? 0) };
  if (next.bones >= cfg.bust) return settle(s, ph, 'lost', 0, next);
  if (next.pot >= cfg.maxGold) return settle(s, ph, 'won', cfg.maxGold, next);
  s.phase = mut<Phase>({ ...ph, state: { ...st, ...next } });
}
