/**
 * The minigame place (spec 0059 steps 5 and 6): one game rolled on arrival, never one played this run while
 * unplayed ones remain. Each game's rules live in its own file; this one rolls, dispatches and settles.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { NodeId } from '../ids';
import type { MapNode } from '../map/types';
import { addMods } from '../scalar';
import { fail, type Draft } from '../run/draft';
import { mut, stream } from '../run/stream';
import type { MinigameKind, MinigamePhase, MinigameSetup, Phase, PlayerAction } from '../run/types';
import { rollBrawl, playBrawl } from './brawl';
import { wound } from './common';
import { gauntletWave, rollGauntlet, stopGauntlet } from './gauntlet';
import { finishPanel, isPanelGame, PANEL_GAMES, playPanel, rollPanel, stepPanel } from './panel';
import { playPuzzle, rollPuzzle } from './puzzle';
import { pitCanLeave, pitJoinBlocked, pitPhase, rollPit } from './pit';
import { playWager, rollWager } from './wager';

/**
 * The games a minigame place rolls (spec 0059 steps 5 and 6): the warband games, then the panel games. The
 * wager game lives at the Fighting Pit now (spec 0105), so the place never rolls it.
 */
export const MINIGAMES: readonly MinigameKind[] = ['puzzle', 'gauntlet', 'brawl', ...PANEL_GAMES];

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
  const roll = (): MinigameSetup => {
    if (isPanelGame(game)) return rollPanel(ctx, s, game, node);
    if (game === 'puzzle') return rollPuzzle(ctx, s, act, node);
    if (game === 'gauntlet') return rollGauntlet(ctx, s, act, node);
    return rollBrawl(ctx, s, act, node);
  };
  s.phase = mut<Phase>({
    kind: 'minigame',
    node: node.id,
    game,
    setup: roll(),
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
      if (stage === 'between') fail('Stop first');
      if (stage === 'playing' && ph.game !== 'pit') fail('Finish the game first');
      s.phase = { kind: 'map' };
      return;
    case 'stop':
      stopGauntlet(s, ph);
      return;
    case 'next':
      if (stage !== 'between') fail('No next wave');
      gauntletWave(ctx, s, ph);
      return;
    case 'play':
      if (stage !== 'intro') fail('Already played');
      if (ph.game === 'pit') fail('Draft your side, then fight');
      if (isPanelGame(ph.game)) playPanel(s, ph);
      else if (ph.game === 'wager') playWager(ctx, s, ph, a.side, a.bet);
      else if (ph.game === 'puzzle') playPuzzle(s, ph);
      else if (ph.game === 'gauntlet') gauntletWave(ctx, s, ph, a.uid);
      else playBrawl(ctx, s, ph);
      return;
  }
}

/** A skill panel game's score from the UI (spec 0059 step 6). */
export function minigameFinish(ctx: GameCtx, s: Draft, ph: MinigamePhase, score: number): void {
  finishPanel(ctx, s, ph, score);
}

/** Bones or the shell game's next move (spec 0059 step 6). */
export function minigameStep(
  ctx: GameCtx,
  s: Draft,
  ph: MinigamePhase,
  choice: 'roll' | 'stop' | 0 | 1 | 2,
): void {
  stepPanel(ctx, s, ph, choice);
}

/**
 * After a minigame's fight (its reward is already credited): each winning brawler keeps its attack, beaten
 * brawlers or fallen gauntlet runner is wounded; then back to the minigame's panel. Never costs health.
 */
export function settleMinigame(ctx: GameCtx, s: Draft, after: MinigamePhase, won: boolean): void {
  const uid = after.state.unit;
  if (after.game === 'brawl')
    for (const b of after.state.units ?? []) {
      const u = s.units.find((x) => x.uid === b);
      if (won && u)
        u.bonus = mut(
          addMods(u.bonus, { pct: { attackDamage: ctx.config.places.minigame.brawl.attackPct } }),
        );
      if (!won) wound(ctx, s, b);
    }
  if (after.game === 'gauntlet' && !won && uid !== undefined) wound(ctx, s, uid);
  s.phase = mut<Phase>(after);
}
