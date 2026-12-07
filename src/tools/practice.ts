/**
 * The testing area's places tab (spec 0089): a run the bot has played up to the point where a place of
 * the asked kind is one step away on the map, so it can be tried with a warband, gold and items that
 * suit its depth. The bot plays as usual, but at each fork it takes a road that still leads to a place
 * of that kind.
 */
import { applyAction, choices, newRun, type GameCtx, type NodeType, type RunState } from '../core';
import { botStep, type BotLog } from './bot';

type MapGraph = RunState['map'];

/** Whether a place of `type` lies on some road onwards from `from` (itself included). */
function leadsTo(map: MapGraph, from: string, type: NodeType): boolean {
  const seen = new Set<string>();
  for (const stack = [from]; stack.length > 0;) {
    const id = stack.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    const n = map.nodes[id];
    if (!n) continue;
    if (n.type === type) return true;
    stack.push(...n.next);
  }
  return false;
}

/** On the act map with a place of `type` among the next picks. */
export function placeIsNext(s: RunState, type: NodeType): boolean {
  return (
    s.phase.kind === 'map' &&
    !s.site &&
    !s.evolution &&
    choices(s).some((id) => s.map.nodes[id]?.type === type)
  );
}

/**
 * A run on the map with a place of `type` as one of its next picks, or null when no run from `seed`
 * onwards (up to `tries` seeds) reaches one.
 */
export function runBefore(ctx: GameCtx, type: NodeType, seed: number, tries = 12): RunState | null {
  for (let k = 0; k < tries; k++) {
    let s = newRun(ctx, seed + k);
    const log: BotLog = { picks: [] };
    try {
      for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
        if (placeIsNext(s, type)) return s;
        if (s.phase.kind === 'map' && !s.site && !s.evolution) {
          const toward = choices(s).find(
            (id) => s.map.nodes[id]?.type !== 'excursion' && leadsTo(s.map, id, type),
          );
          if (toward !== undefined) {
            const r = applyAction(ctx, s, { type: 'chooseNode', node: toward });
            if (r.ok) {
              s = r.state;
              continue;
            }
          }
        }
        s = botStep(ctx, s, log);
      }
    } catch {
      // A bot step the rules refused: try the next seed.
    }
  }
  return null;
}
