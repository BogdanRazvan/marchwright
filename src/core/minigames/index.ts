/**
 * The minigame place (spec 0059 step 5): one game rolled on arrival, never one played this run while
 * unplayed ones remain. Each game's rules live in its own file; this one rolls, dispatches and settles.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { addMods } from '../scalar';
import { fail, type Draft } from '../run/draft';
import { mut, stream } from '../run/stream';
import type { MinigameKind, MinigamePhase, MinigameSetup, Phase, PlayerAction } from '../run/types';
import { rollBrawl, playBrawl } from './brawl';
import { wound } from './common';
import { gauntletWave, rollGauntlet, stopGauntlet } from './gauntlet';
import { playPuzzle, rollPuzzle } from './puzzle';
import { playWager, rollWager } from './wager';

export const MINIGAMES: readonly MinigameKind[] = ['wager', 'puzzle', 'gauntlet', 'brawl'];

export function enterMinigame(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): void {
  const unplayed = MINIGAMES.filter((g) => !s.seenMinigames.includes(g));
  const pool = unplayed.length ? unplayed : MINIGAMES;
  const game = stream(s, 'minigames', (r) => r.pick(pool));
  if (!s.seenMinigames.includes(game)) s.seenMinigames.push(game);
  const roll: Record<MinigameKind, () => MinigameSetup> = {
    wager: () => rollWager(ctx, s, act, node),
    puzzle: () => rollPuzzle(ctx, s, act, node),
    gauntlet: () => rollGauntlet(ctx, s, act, node),
    brawl: () => rollBrawl(ctx, s, act, node),
  };
  s.phase = mut<Phase>({
    kind: 'minigame',
    node: node.id,
    game,
    setup: roll[game](),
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
      if (stage === 'between') fail('Stop first');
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
      if (ph.game === 'wager') playWager(ctx, s, ph, a.side, a.bet);
      else if (ph.game === 'puzzle') playPuzzle(s, ph);
      else if (ph.game === 'gauntlet') gauntletWave(ctx, s, ph, a.uid);
      else playBrawl(ctx, s, ph);
      return;
  }
}

/**
 * After a minigame's fight (its reward is already credited): a brawl's winner keeps its attack, a beaten
 * brawler or fallen gauntlet runner is wounded; then back to the minigame's panel. Never costs health.
 */
export function settleMinigame(ctx: GameCtx, s: Draft, after: MinigamePhase, won: boolean): void {
  const uid = after.state.unit;
  if (after.game === 'brawl' && uid !== undefined) {
    const u = s.units.find((x) => x.uid === uid);
    if (won && u)
      u.bonus = mut(addMods(u.bonus, { pct: { attackDamage: ctx.config.places.minigame.brawl.attackPct } }));
    if (!won) wound(ctx, s, uid);
  }
  if (after.game === 'gauntlet' && !won && uid !== undefined) wound(ctx, s, uid);
  s.phase = mut<Phase>(after);
}
