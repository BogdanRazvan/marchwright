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
import { pitCanLeave, pitJoinBlocked, pitPhase, rollPit } from './pit';
import { playWager, rollWager } from './wager';

/**
 * The games a minigame place rolls (spec 0110): the four panel games. The wager game lives at the Fighting
 * Pit (spec 0105), so the place never rolls it.
 */
export const MINIGAMES: readonly MinigameKind[] = PANEL_GAMES;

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
    setup: isPanelGame(game) ? rollPanel(ctx, s, game, node) : fail('Not a place game'),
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
      else playWager(ctx, s, ph, a.side, a.bet);
      return;
  }
}

/** A skill panel game's score from the UI (spec 0059 step 6). */
export function minigameFinish(ctx: GameCtx, s: Draft, ph: MinigamePhase, score: number): void {
  finishPanel(ctx, s, ph, score);
}

/** Bones' next roll, or stop (spec 0110). */
export function minigameStep(ctx: GameCtx, s: Draft, ph: MinigamePhase, choice: 'roll' | 'stop'): void {
  stepPanel(ctx, s, ph, choice);
}

/** After a minigame's fight (the Pit or a wager; its reward is already credited): back to its panel. */
export function settleMinigame(s: Draft, after: MinigamePhase): void {
  s.phase = mut<Phase>(after);
}
