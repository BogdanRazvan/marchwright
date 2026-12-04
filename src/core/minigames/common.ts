/** What the minigames share (spec 0059 step 5): a fight on open ground, units fielded alone, wounds. */
import { simulate } from '../battle/simulate';
import type { BattleInput, BattleResult, BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { NodeId, UnitUid } from '../ids';
import { hashSeed } from '../rng';
import type { Draft } from '../run/draft';
import { autoPlace } from '../run/enemies';
import { withWound } from '../run/places';
import { unitPower } from '../run/power';
import { mut } from '../run/stream';
import type { BattleContext, BattleReward, MinigamePhase, OwnedUnit, Phase, RunState } from '../run/types';

/** Fight two lines on open ground, seeded by the place and `key`. */
export function fightOut(
  ctx: GameCtx,
  s: Draft,
  node: NodeId,
  key: string,
  player: readonly BattleUnitSetup[],
  enemy: readonly BattleUnitSetup[],
): { readonly input: BattleInput; readonly result: BattleResult } {
  const input: BattleInput = {
    seed: hashSeed(s.seed, 'minigame', node, key),
    player: [...player],
    enemy: [...enemy],
  };
  return { input, result: simulate(input, ctx) };
}

/** The battle phase of a minigame fight: no health lost, `after` is where the minigame stands then. */
export function toBattle(
  s: Draft,
  node: NodeId,
  context: BattleContext,
  input: BattleInput,
  won: boolean,
  reward: BattleReward,
  after: MinigamePhase,
  fielded: readonly UnitUid[],
): void {
  s.phase = mut<Phase>({
    kind: 'battle',
    node,
    input,
    won,
    attempt: 0,
    reward,
    loss: null,
    context,
    fielded: [...fielded],
    minigame: after,
  });
}

/** One unit of yours on the near half, alone: its items, its wound and the health it carries. */
export function soloSetup(ctx: GameCtx, u: OwnedUnit, hpPct = 100): BattleUnitSetup {
  const [cell] = autoPlace(ctx, [u.def], 'player');
  if (!cell) throw new Error('no cell');
  return {
    def: u.def,
    items: u.items,
    cell,
    bonus: withWound(ctx, u),
    ...(hpPct < 100 ? { hpPct } : {}),
  };
}

/** Your units, strongest first (by `unitPower`, then oldest). */
export function strongest(ctx: GameCtx, units: readonly OwnedUnit[]): OwnedUnit[] {
  return [...units].sort((a, b) => unitPower(ctx, b) - unitPower(ctx, a) || a.uid - b.uid);
}

/** The unit is wounded, as a lost duel wounds it (spec 0059 step 3). */
export function wound(ctx: GameCtx, s: Draft, uid: UnitUid): void {
  const u = s.units.find((x) => x.uid === uid);
  const node = s.map.nodes[s.path[s.path.length - 1] ?? ''];
  if (u && node) u.wounded = node.floor + ctx.config.places.encounter.woundFloors;
}

/** A player side's starting unit that stood at the end: its health in % (0 when it fell). */
export function endHealth(result: BattleResult, index: number): number {
  return result.stats.find((x) => x.team === 'player' && x.setup === index)?.hpEnd ?? 0;
}

export type { RunState };
