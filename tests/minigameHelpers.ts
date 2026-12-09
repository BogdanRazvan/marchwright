/** Shared setup for the minigame tests (spec 0059, 0110, 0111): stand at a Game place and walk in. */
import { MINIGAMES } from '../src/core/minigames';
import { applyAction, newRun } from '../src/core/run/run';
import type { MinigameKind, MinigameSetup, OwnedUnit, PlayerAction, RunState } from '../src/core/run/types';
import { ctx } from './helpers';

export function ok(s: RunState, a: PlayerAction): RunState {
  const r = applyAction(ctx, s, a);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

export function err(s: RunState, a: PlayerAction): string {
  const r = applyAction(ctx, s, a);
  if (r.ok) throw new Error(`${a.type} should have failed`);
  return r.error;
}

/** One strong unit of yours on the board, for games that read your warband. */
export const strongUnit = (uid = 1): OwnedUnit => ({
  uid,
  def: 't_striker',
  items: [],
  bonus: { pct: { maxHp: 20000, attackDamage: 20000 } },
  slot: { kind: 'board', x: 3, y: 6 },
});

/**
 * Stand before a floor 8 node made a minigame place and march in to play `game` (every other game counts as
 * seen, so the place rolls this one). The wager lives at the Fighting Pit (spec 0105).
 */
export function arrive(
  game: MinigameKind,
  units: OwnedUnit[] = [strongUnit()],
  extra: Partial<RunState> = {},
): RunState {
  const wager = game === 'wager';
  const s0 = newRun(ctx, 11);
  const nodes = Object.values(s0.map.nodes);
  const target = nodes.find((n) => n.floor === 8 && nodes.some((p) => p.next.includes(n.id)))!;
  const parent = nodes.find((p) => p.next.includes(target.id))!;
  const { tolls: _t, ...free } = parent;
  const s: RunState = {
    ...s0,
    map: {
      ...s0.map,
      nodes: {
        ...s0.map.nodes,
        [target.id]: { ...target, type: wager ? 'pit' : 'minigame' },
        [parent.id]: free,
      },
    },
    path: [s0.map.start[0]!, parent.id],
    phase: { kind: 'map' },
    units,
    nextUid: Math.max(0, ...units.map((u) => u.uid)) + 1,
    recruitRow: null,
    gold: 30,
    seenMinigames: MINIGAMES.filter((g) => g !== game),
    ...extra,
  };
  const at = ok(s, { type: 'chooseNode', node: target.id });
  return wager ? ok(at, { type: 'pitMode', mode: 'wager' }) : at;
}

/** Arrive and press Play. */
export const play = (game: MinigameKind, extra: Partial<RunState> = {}): RunState =>
  ok(arrive(game, [strongUnit()], extra), { type: 'minigameChoose', choice: 'play' });

/** The minigame phase, or a throw. */
export function phaseOf(s: RunState) {
  if (s.phase.kind !== 'minigame') throw new Error(`expected minigame, got ${s.phase.kind}`);
  return s.phase;
}

/** The setup of `game`, typed. */
export function setupFor<G extends MinigameSetup['game']>(
  s: RunState,
  game: G,
): Extract<MinigameSetup, { game: G }> {
  const setup = phaseOf(s).setup;
  if (setup.game !== game) throw new Error(`expected ${game}`);
  return setup as Extract<MinigameSetup, { game: G }>;
}

/** Replace the rolled setup (to test set layouts). */
export function withSetup(s: RunState, setup: MinigameSetup): RunState {
  return { ...s, phase: { ...phaseOf(s), setup } };
}
