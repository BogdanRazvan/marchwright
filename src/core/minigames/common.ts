/** What the minigame fights share (spec 0059 step 5): a fight on open ground. */
import { fightAscension } from '../ascension';
import { simulate } from '../battle/simulate';
import type { BattleInput, BattleResult, BattleUnitSetup } from '../battle/types';
import type { GameCtx } from '../context';
import type { NodeId, UnitUid } from '../ids';
import { hashSeed } from '../rng';
import type { Draft } from '../run/draft';
import { mut } from '../run/stream';
import type { BattleContext, BattleReward, MinigamePhase, Phase } from '../run/types';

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
    ...fightAscension(ctx),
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
