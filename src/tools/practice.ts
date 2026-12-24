/**
 * The testing area's places tab (spec 0089): a run the bot has played up to the point where a place of
 * the asked kind is one step away on the map, so it can be tried with a warband, gold and items that
 * suit its depth. The bot plays as usual, but at each fork it takes a road that still leads to a place
 * of that kind.
 */
import {
  applyAction,
  choices,
  newRun,
  teamSize,
  type BattleUnitSetup,
  type BranchFlavour,
  type GameCtx,
  type NodeId,
  type NodeType,
  type OwnedUnit,
  type RunState,
  type Weather,
} from '../core';
import { MINIGAMES } from '../core/minigames';
import type { MinigameKind } from '../core/run/types';
import { benchOf, teamOf, type TestSetup } from '../ui/testing';
import { botStep, type BotLog } from './bot';

type MapGraph = RunState['map'];
type MapPlace = MapGraph['nodes'][string];
/** Which places the run is marching to: a kind of place, or the first place of a kind of side path. */
type Goal = (n: MapPlace) => boolean;

const ofType =
  (type: NodeType): Goal =>
  (n) =>
    n.type === type;

/** The first place of a side path of `flavour` (spec 0060): standing before it, you are at its fork. */
const branchStart =
  (flavour: BranchFlavour): Goal =>
  (n) =>
    n.branch?.flavour === flavour;

/** Whether a place matching `goal` lies on some road onwards from `from` (itself included). */
function leadsTo(map: MapGraph, from: string, goal: Goal): boolean {
  const seen = new Set<string>();
  for (const stack = [from]; stack.length > 0;) {
    const id = stack.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    const n = map.nodes[id];
    if (!n) continue;
    if (goal(n)) return true;
    stack.push(...n.next);
  }
  return false;
}

/** On the act map with a place matching `goal` among the next picks. */
function goalIsNext(s: RunState, goal: Goal): boolean {
  return (
    s.phase.kind === 'map' &&
    !s.site &&
    !s.evolution &&
    choices(s).some((id) => {
      const n = s.map.nodes[id];
      return n !== undefined && goal(n);
    })
  );
}

/** On the act map with a place of `type` among the next picks. */
export const placeIsNext = (s: RunState, type: NodeType): boolean => goalIsNext(s, ofType(type));

/** On the act map at the fork where a side path of `flavour` leaves the road (its first place is a pick). */
export const branchIsNext = (s: RunState, flavour: BranchFlavour): boolean =>
  goalIsNext(s, branchStart(flavour));

/**
 * A run on the map with a place of `type` as one of its next picks, or null when no run from `seed`
 * onwards (up to `tries` seeds) reaches one.
 */
export function runBefore(ctx: GameCtx, type: NodeType, seed: number, tries = 12): RunState | null {
  const s = runToward(ctx, ofType(type), seed, tries);
  // The bot often loses a fight on the risky detour on its way (spec 0107): the testing area shows the
  // hoard full, so its prize can be tried.
  return s && type === 'hoard' ? withHoardsKept(s) : s;
}

/**
 * The rules the testing area enters a place with: a chest is always legendary, so the rarest roll can be
 * tried without luck. Everything else plays by the game's own numbers.
 */
export function practiceCtx(ctx: GameCtx, type: NodeType): GameCtx {
  if (type !== 'treasure') return ctx;
  const t = ctx.config.places.treasure;
  const weights = t.rarityWeights.map((_, i) => (i === t.rarityWeights.length - 1 ? 1 : 0));
  return {
    ...ctx,
    config: {
      ...ctx.config,
      places: { ...ctx.config.places, treasure: { ...t, rarityWeights: weights } },
    },
  };
}

/** The run with no hoard marked lost. */
function withHoardsKept(s: RunState): RunState {
  const nodes = { ...s.map.nodes };
  for (const [id, n] of Object.entries(nodes))
    if (n.lost) {
      const { lost: _lost, ...kept } = n;
      nodes[id] = kept;
    }
  return { ...s, map: { ...s.map, nodes } };
}

/**
 * A run standing at the fork of a side path of `flavour` (its first place one of the next picks), or
 * null when no run from `seed` onwards (up to `tries` seeds) reaches one.
 */
export function runToFork(ctx: GameCtx, flavour: BranchFlavour, seed: number, tries = 12): RunState | null {
  return runToward(ctx, branchStart(flavour), seed, tries);
}

function runToward(ctx: GameCtx, goal: Goal, seed: number, tries: number): RunState | null {
  for (let k = 0; k < tries; k++) {
    let s = newRun(ctx, seed + k);
    const log: BotLog = { picks: [] };
    try {
      for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
        if (goalIsNext(s, goal)) return s;
        if (s.phase.kind === 'map' && !s.site && !s.evolution) {
          const toward = choices(s).find(
            (id) => s.map.nodes[id]?.type !== 'excursion' && leadsTo(s.map, id, goal),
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

/**
 * The run with every minigame but `game` marked as played, so the next game place rolls `game`: the
 * testing area's game picker (spec 0089).
 */
export function onlyGameLeft(s: RunState, game: MinigameKind): RunState {
  return { ...s, seenMinigames: MINIGAMES.filter((g) => g !== game) };
}

/** A practice event place that can only roll `event` (spec 0109): every other one in the pool is seen. */
export function onlyEventLeft(ctx: GameCtx, s: RunState, event: string): RunState {
  const pool = ctx.content.db.acts[s.act]?.eventPool ?? [];
  return { ...s, seenEvents: pool.filter((e) => e !== event) };
}

/**
 * A practice siege started at its fight `fight` (0 the wall, 1 the courtyard, 2 the keep): the run just
 * walked into the siege is moved to the dialog before that fight, as if the ones before it were won. The
 * testing area's siege picker (spec 0104), so the courtyard and the keep can be tried without winning
 * the way there. Unchanged when the run is not at a siege's first fight.
 */
export function atSiegeFight(s: RunState, fight: 0 | 1 | 2): RunState {
  const ph = s.phase;
  if (fight === 0 || ph.kind !== 'prepare' || !ph.siege) return s;
  return { ...s, phase: { kind: 'siege', ...ph.siege, fight } };
}

/**
 * The testing area's Watch fight (spec 0101): a practice run standing on the prepare screen of a battle,
 * with the test's teams. Your warband is the test's player units on their cells with their items, the item
 * bench is the test's bench, the enemy is the test's enemy units, the ground is open (so every test cell is
 * free) and there are board slots for every unit. Health is full, so a lost fight never ends the run.
 * Null when no bot run reaches a battle.
 */
export function practiceFight(
  ctx: GameCtx,
  setup: TestSetup,
  seed: number,
  weather?: Weather,
): { run: RunState; node: NodeId } | null {
  const before = runBefore(ctx, 'battle', seed);
  if (!before) return null;
  const node = choices(before).find((id) => before.map.nodes[id]?.type === 'battle');
  if (node === undefined) return null;
  const r = applyAction(ctx, before, { type: 'chooseNode', node });
  if (!r.ok) return null;
  const s = r.state;
  const prep = s.phase;
  if (prep.kind !== 'prepare') return null;
  const player = teamOf(setup, 'player');
  const units: OwnedUnit[] = player.map((u, i) => ({
    uid: s.nextUid + i,
    def: u.def,
    items: [...u.items],
    bonus: {},
    slot: { kind: 'board', x: u.x, y: u.y },
  }));
  const enemy: BattleUnitSetup[] = teamOf(setup, 'enemy').map((u) => ({
    def: u.def,
    items: [...u.items],
    cell: { x: u.x, y: u.y },
    ...(u.skills ? { skills: u.skills } : {}),
  }));
  const base: RunState = {
    ...s,
    units,
    nextUid: s.nextUid + units.length,
    inventory: [...benchOf(setup)],
    health: ctx.config.run.health,
    away: null,
    bounty: null,
    evolution: null,
    phase: {
      kind: 'prepare',
      node,
      enemy,
      attempt: prep.attempt,
      ...(weather ? { fightEvent: { kind: weather } } : {}),
    },
  };
  // Enough board slots for every test unit (the inn's slots, spec 0099, cost nothing to grant).
  const short = Math.max(0, units.length - teamSize(ctx, base));
  return { run: { ...base, innSlots: base.innSlots + short }, node };
}
