/**
 * The panel minigames (spec 0059 step 6): seven quick games of skill or luck. Everything random (target
 * paths, wind, dice, cards, cup moves, arrows, gusts) is rolled from the `minigames` stream on arrival and
 * kept in the phase. Skill games report a score (`minigameFinish`), clamped here and paid by the game's
 * table; bones and the shell game go one move at a time (`minigameStep`). None costs health or a unit.
 */
import type { GameCtx } from '../context';
import type { ItemId } from '../ids';
import type { MapNode } from '../map/types';
import type { Rng } from '../rng';
import { fail, type Draft } from '../run/draft';
import { itemPool, rollUnitOffer } from '../run/offers';
import { canJoin, joinUnit } from '../run/roster';
import { mut, stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup, MinigameState, PanelGame, Phase, SkillGame } from '../run/types';

export const PANEL_GAMES: readonly PanelGame[] = [
  'archery',
  'bones',
  'memory',
  'shell',
  'arrows',
  'catapult',
  'bridge',
];
export const SKILL_GAMES: readonly SkillGame[] = ['archery', 'memory', 'arrows', 'catapult', 'bridge'];

export const isPanelGame = (g: string): g is PanelGame => (PANEL_GAMES as readonly string[]).includes(g);
export const isSkillGame = (g: string): g is SkillGame => (SKILL_GAMES as readonly string[]).includes(g);

/** Two decimals, so a saved layout reads cleanly. */
const r2 = (v: number): number => Math.round(v * 100) / 100;

/** A panel game's layout and rolls, from the `minigames` stream. */
export function rollPanel(ctx: GameCtx, s: Draft, game: PanelGame, node: MapNode): MinigameSetup {
  const cfg = ctx.config.places.minigame;
  return stream(s, 'minigames', (r: Rng): MinigameSetup => {
    switch (game) {
      case 'archery':
        return {
          game,
          shots: Array.from({ length: cfg.archery.shots }, (_, i) => ({
            start: r2(r.next()),
            speed: r2(0.5 + r.next() * 0.4 + i * 0.2),
          })),
        };
      case 'bones': {
        // Enough faces for the pot to reach the cap even on all ones.
        const n = Math.max(1, cfg.maxGold);
        return { game, rolls: Array.from({ length: n }, () => r.int(0, cfg.bones.faces - 1)) };
      }
      case 'memory': {
        const units = rollUnitOffer(ctx, node.floor, cfg.memory.pairs, r);
        const cards = r.shuffle([...units, ...units]);
        return { game, cards, prize: units.length ? r.pick(units) : null };
      }
      case 'shell':
        return {
          game,
          rounds: cfg.shell.swaps.map((n) => ({
            start: r.int(0, cfg.shell.cups - 1),
            swaps: Array.from({ length: n }, () => {
              const a = r.int(0, cfg.shell.cups - 1);
              const b = (a + r.int(1, cfg.shell.cups - 1)) % cfg.shell.cups;
              return [a, b];
            }),
          })),
        };
      case 'arrows': {
        const { seconds, count } = cfg.arrows;
        const span = (seconds - 1.5) / count;
        return {
          game,
          arrows: Array.from({ length: count }, (_, i) => ({
            t: r2(1 + (i + r.next() * 0.8) * span),
            x: r2(0.08 + r.next() * 0.84),
          })),
        };
      }
      case 'catapult':
        return {
          game,
          target: r2(0.45 + r.next() * 0.45),
          wind: Array.from({ length: cfg.catapult.shots }, () =>
            r.int(-cfg.catapult.wind, cfg.catapult.wind),
          ),
        };
      case 'bridge': {
        const { seconds, gusts } = cfg.bridge;
        const span = (seconds - 2) / gusts;
        return {
          game,
          gusts: Array.from({ length: gusts }, (_, i) => ({
            t: r2(1.5 + (i + r.next() * 0.6) * span),
            push: r2((r.chance(0.5) ? -1 : 1) * (0.6 + r.next() * 0.6)),
          })),
        };
      }
    }
  });
}

/** Where the shell game's coin ends up after a round's swaps. */
export function shellCoin(round: {
  readonly start: number;
  readonly swaps: readonly (readonly number[])[];
}): number {
  let at = round.start;
  for (const [a, b] of round.swaps) {
    if (at === a) at = b ?? at;
    else if (at === b) at = a ?? at;
  }
  return at;
}

/** A skill game's score range: [worst, best] are its ends; arrow storm counts arrows through, so 0 is best. */
export function scoreRange(ctx: GameCtx, game: SkillGame): { readonly min: number; readonly max: number } {
  const cfg = ctx.config.places.minigame;
  switch (game) {
    case 'archery':
      return { min: 0, max: cfg.archery.shots };
    case 'memory':
      return { min: 0, max: cfg.memory.pairs };
    case 'arrows':
      return { min: 0, max: cfg.arrows.count };
    case 'catapult':
      return { min: 0, max: cfg.catapult.shots };
    case 'bridge':
      return { min: 0, max: 1 };
  }
}

/** What a skill game's score pays, by its table, the gold within the cap. */
export function skillReward(
  ctx: GameCtx,
  game: SkillGame,
  score: number,
): { readonly gold: number; readonly itemTier: number | null; readonly unit: boolean } {
  const cfg = ctx.config.places.minigame;
  const cap = (g: number): number => Math.max(0, Math.min(cfg.maxGold, g));
  switch (game) {
    case 'archery':
      return { gold: cap(cfg.archery.gold[score] ?? 0), itemTier: null, unit: false };
    case 'memory':
      return { gold: cap(score * cfg.memory.goldPerPair), itemTier: null, unit: score >= cfg.memory.pairs };
    case 'arrows':
      return { gold: cap(cfg.arrows.base - score), itemTier: null, unit: false };
    case 'catapult':
      return {
        gold: cap(cfg.catapult.gold[score] ?? 0),
        itemTier: score >= cfg.catapult.shots ? cfg.catapult.itemTier : null,
        unit: false,
      };
    case 'bridge':
      return { gold: 0, itemTier: score >= 1 ? cfg.bridge.itemTier : null, unit: false };
  }
}

/** Start a panel game: from here Leave is gone until it ends. */
export function playPanel(s: Draft, ph: MinigamePhase): void {
  s.phase = mut<Phase>({
    ...ph,
    state: {
      stage: 'playing',
      ...(ph.game === 'bones' ? { rolled: 0, pot: 0 } : {}),
      ...(ph.game === 'shell' ? { round: 0 } : {}),
    },
  });
}

/** End it: pay the gold (and item), and show how it went. */
function settle(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  outcome: NonNullable<MinigameState['outcome']>,
  gold: number,
  itemTier: number | null,
  extra: Partial<MinigameState> = {},
): void {
  s.gold += gold;
  let item: ItemId | null = null;
  if (itemTier !== null) {
    const pool = itemPool(ctx, itemTier);
    if (pool.length) {
      item = stream(s, 'rewards', (r) => r.pick(pool));
      s.inventory.push(item);
    }
  }
  s.phase = mut<Phase>({
    ...ph,
    state: { ...ph.state, ...extra, stage: 'done', outcome, paid: { gold, item } },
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
  const won = pay.gold > 0 || pay.itemTier !== null || joined !== undefined;
  settle(ctx, s, ph, won ? 'won' : 'lost', pay.gold, pay.itemTier, {
    score,
    ...(joined !== undefined ? { joined } : {}),
  });
}

/** Bones and the shell game, one move at a time. */
export function stepPanel(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  choice: 'roll' | 'stop' | 0 | 1 | 2,
): void {
  if (ph.state.stage !== 'playing') fail('Not playing');
  const cfg = ctx.config.places.minigame;
  const st = ph.state;
  if (ph.setup.game === 'bones') {
    const pot = st.pot ?? 0;
    if (choice === 'stop') {
      if ((st.rolled ?? 0) === 0) fail('Roll first');
      return settle(ctx, s, ph, 'stopped', Math.min(cfg.maxGold, pot), null);
    }
    if (choice !== 'roll') fail('Roll or stop');
    const i = st.rolled ?? 0;
    const face = ph.setup.rolls[i];
    if (face === undefined) fail('No dice left');
    if (face === 0) return settle(ctx, s, ph, 'lost', 0, null, { rolled: i + 1, pot: 0 });
    const next = pot + face;
    if (next >= cfg.maxGold)
      return settle(ctx, s, ph, 'won', cfg.maxGold, null, { rolled: i + 1, pot: next });
    s.phase = mut<Phase>({ ...ph, state: { ...st, rolled: i + 1, pot: next } });
    return;
  }
  if (ph.setup.game === 'shell') {
    const round = st.round ?? 0;
    if (choice === 'stop') {
      if (round === 0) fail('Win a round first');
      return settle(ctx, s, ph, 'stopped', Math.min(cfg.maxGold, cfg.shell.gold[round - 1] ?? 0), null);
    }
    if (typeof choice !== 'number' || choice >= cfg.shell.cups) fail('Pick a cup');
    const r = ph.setup.rounds[round];
    if (!r) fail('No round left');
    if (shellCoin(r) !== choice) return settle(ctx, s, ph, 'lost', 0, null, { picked: choice });
    const won = round + 1;
    if (won >= ph.setup.rounds.length)
      return settle(ctx, s, ph, 'won', Math.min(cfg.maxGold, cfg.shell.gold[won - 1] ?? 0), null, {
        round: won,
        picked: choice,
      });
    s.phase = mut<Phase>({ ...ph, state: { ...st, round: won, picked: choice } });
    return;
  }
  fail('Not a game played step by step');
}
