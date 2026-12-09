/**
 * The minigame place (spec 0059 steps 5 and 6): one game rolled on arrival, never one played this run while
 * unplayed ones remain. Each game's rules live in its own file; this one rolls, dispatches and settles.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { NodeId } from '../ids';
import type { MapNode } from '../map/types';
import { fail, type Draft } from '../run/draft';
import { mut, stream } from '../run/stream';
import type { MinigameKind, MinigamePhase, Phase, PlayerAction } from '../run/types';
import { finishPanel, isPanelGame, PANEL_GAMES, playPanel, rollPanel, stepPanel } from './panel';
import { isPlaceGame, PLACE_GAME_IDS, rulesOf } from './placeGames';
import type { PhaseOf } from './placeRules';
import { pitCanLeave, pitJoinBlocked, pitPhase, rollPit } from './pit';
import { playWager, rollWager } from './wager';

/**
 * The games a minigame place rolls (spec 0110, spec 0111): the four panel games and the twelve place games.
 * The wager game lives at the Fighting Pit (spec 0105), so the place never rolls it.
 */
export const MINIGAMES: readonly MinigameKind[] = [...PANEL_GAMES, ...PLACE_GAME_IDS];

/** A Fighting Pit's choice (spec 0105): join the draft, or the wager game on two AI teams. */
export function enterPitMode(
  ctx: GameCtx,
  s: Draft,
  act: ActDef,
  nodeId: NodeId,
  mode: 'join' | 'wager',
): void {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  if (mode === 'join') {
    const why = pitJoinBlocked(ctx, s.gold);
    if (why) fail(why);
    s.phase = mut<Phase>(pitPhase(nodeId, rollPit(ctx, s, act, node)));
    return;
  }
  s.phase = mut<Phase>({
    kind: 'minigame',
    node: nodeId,
    game: 'wager',
    setup: rollWager(ctx, s, act, node),
    state: { stage: 'intro' },
  });
}

export function enterMinigame(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): void {
  const unplayed = MINIGAMES.filter((g) => !s.seenMinigames.includes(g));
  const pool = unplayed.length ? unplayed : MINIGAMES;
  const game = stream(s, 'minigames', (r) => r.pick(pool));
  if (!s.seenMinigames.includes(game)) s.seenMinigames.push(game);
  s.phase = mut<Phase>({
    kind: 'minigame',
    node: node.id,
    game,
    setup: isPanelGame(game)
      ? rollPanel(ctx, s, game, node)
      : isPlaceGame(game)
        ? stream(s, 'minigames', (r) => rulesOf(game).roll(ctx, r, node, s))
        : fail('Not a place game'),
    state: { stage: 'intro' },
  });
}

export function minigameChoose(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  a: Extract<PlayerAction, { type: 'minigameChoose' }>,
): void {
  const stage = ph.state.stage;
  switch (a.choice) {
    case 'leave':
      if (ph.game === 'pit' && stage !== 'done' && !pitCanLeave(ph)) fail('Your bet is placed: fight it out');
      if (stage === 'playing' && ph.game !== 'pit') fail('Finish the game first');
      s.phase = { kind: 'map' };
      return;
    case 'play':
      if (stage !== 'intro') fail('Already played');
      if (ph.game === 'pit') fail('Draft your side, then fight');
      if (isPanelGame(ph.game)) playPanel(ctx, s, ph);
      else if (isPlaceGame(ph.game)) {
        const rules = rulesOf(ph.game);
        const why = rules.blocked?.(ctx, s.gold) ?? null;
        if (why) fail(why);
        const extra = rules.start?.(ctx, s, ph as PhaseOf<typeof ph.game>) ?? {};
        s.phase = mut<Phase>({ ...ph, state: { ...ph.state, ...extra, stage: 'playing' } });
      } else playWager(ctx, s, ph, a.side, a.bet);
      return;
  }
}

/** A skill panel game's score from the UI (spec 0059 step 6). */
export function minigameFinish(ctx: GameCtx, s: Draft, ph: MinigamePhase, score: number): void {
  if (!isPlaceGame(ph.game)) return finishPanel(ctx, s, ph, score);
  const rules = rulesOf(ph.game);
  if (!rules.finish) fail('Not a game played for a score');
  if (ph.state.stage !== 'playing') fail('Not playing');
  rules.finish(ctx, s, ph as PhaseOf<typeof ph.game>, score);
}

/** A spec 0111 game's move, played in the core. */
export function minigameMove(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  move: number,
  amount: number | undefined,
): void {
  if (!isPlaceGame(ph.game)) fail('Not a game played move by move');
  const rules = rulesOf(ph.game);
  if (!rules.move) fail('Not a game played move by move');
  if (ph.state.stage !== 'playing') fail('Not playing');
  if (!Number.isFinite(move) || (amount !== undefined && !Number.isFinite(amount))) fail('No such move');
  rules.move(ctx, s, ph as PhaseOf<typeof ph.game>, move, amount);
}

/** Bones' next roll, or stop (spec 0110). */
export function minigameStep(ctx: GameCtx, s: Draft, ph: MinigamePhase, choice: 'roll' | 'stop'): void {
  stepPanel(ctx, s, ph, choice);
}

/** After a minigame's fight (the Pit or a wager; its reward is already credited): back to its panel. */
export function settleMinigame(s: Draft, after: MinigamePhase): void {
  s.phase = mut<Phase>(after);
}
