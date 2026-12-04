/**
 * The puzzle board (spec 0059 step 5): a set enemy line from the content, scaled by floor, against your 3
 * strongest board units, placed once on the prepare screen. A win gives a combined item; a loss nothing.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { localFloor } from '../run/acts';
import { fail, type Draft } from '../run/draft';
import { scalingBonus } from '../run/enemies';
import { boardUnits } from '../run/roster';
import { mut, stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup, Phase } from '../run/types';
import { strongest } from './common';

export function rollPuzzle(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): MinigameSetup {
  const ids = Object.keys(ctx.content.db.puzzles).sort();
  const id = stream(s, 'minigames', (r) => r.pick(ids));
  const p = ctx.content.db.puzzles[id];
  if (!p) fail('No puzzles');
  const bonus = scalingBonus(act, localFloor(ctx, act.id, node.floor));
  const enemy = p.line.map((u) => ({
    def: u.def,
    items: [],
    cell: { x: u.x, y: u.y },
    ...(bonus.pct ? { bonus } : {}),
  }));
  const units = strongest(ctx, boardUnits(s))
    .slice(0, ctx.config.places.minigame.puzzle.units)
    .map((u) => u.uid);
  return { game: 'puzzle', puzzle: id, enemy, units };
}

/** Play: the prepare screen, only the chosen units may fight. */
export function playPuzzle(s: Draft, ph: MinigamePhase): void {
  if (ph.setup.game !== 'puzzle') fail('Not a puzzle');
  const units = ph.setup.units;
  if (!units.some((uid) => s.units.some((u) => u.uid === uid))) fail('No units to play with');
  s.phase = mut<Phase>({
    kind: 'prepare',
    node: ph.node,
    enemy: ph.setup.enemy,
    attempt: 0,
    context: 'puzzle',
    only: units,
    minigame: ph,
  });
}
