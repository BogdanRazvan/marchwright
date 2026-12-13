import type { BattleResult } from '../battle/types';
import type { GameCtx } from '../context';
import type { NodeId } from '../ids';
import { localFloor } from './acts';
import { fail } from './draft';
import type { HealthLoss, RunState } from './types';

/**
 * What losing this fight costs (spec 0059 step 1): the floor's base plus `perStar` for each enemy star
 * still standing, at most `cap`, times the elite multiplier, rounded up. A boss loss in 'endRun' mode takes it all.
 */
export function healthLoss(
  ctx: GameCtx,
  s: Pick<RunState, 'act' | 'health' | 'map'>,
  nodeId: NodeId,
  result: { readonly stats: readonly Pick<BattleResult['stats'][number], 'team' | 'survived' | 'def'>[] },
): HealthLoss {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const loss = ctx.config.run.loss;
  const actId = ctx.content.db.acts[s.act]?.id ?? '';
  const floor = Math.max(1, localFloor(ctx, actId, node.floor));
  const table = loss.floorBase;
  const base = (table[floor - 1] ?? table[table.length - 1] ?? 0) + loss.actAdd * s.act;
  const stars = result.stats.reduce(
    (n, u) => (u.team === 'enemy' && u.survived ? n + (ctx.content.db.units[u.def]?.stars ?? 1) : n),
    0,
  );
  const mult = node.type === 'elite' ? loss.eliteMult : 1;
  const total =
    node.type === 'boss' && loss.boss === 'endRun'
      ? s.health
      : Math.ceil(Math.min(loss.cap, base + loss.perStar * stars) * mult);
  return { base, stars, perStar: loss.perStar, mult, total };
}

/**
 * What a lost chosen fight at `nodeId` can cost, before it is fought (2026-12-14): one enemy left
 * standing at the least, the cap at the most, and never the last of your health (spec 0059).
 */
export function fightLossRange(
  ctx: GameCtx,
  s: Pick<RunState, 'act' | 'health' | 'map'>,
  nodeId: NodeId,
): { readonly min: number; readonly max: number } {
  const node = s.map.nodes[nodeId];
  if (!node) fail('Unknown node');
  const loss = ctx.config.run.loss;
  const mult = node.type === 'elite' ? loss.eliteMult : 1;
  const { base } = healthLoss(ctx, s, nodeId, { stats: [] });
  const most = Math.max(0, s.health - 1);
  return {
    min: Math.min(most, Math.ceil(Math.min(loss.cap, base + loss.perStar) * mult)),
    max: Math.min(most, Math.ceil(loss.cap * mult)),
  };
}
