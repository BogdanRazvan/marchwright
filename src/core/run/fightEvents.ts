/**
 * Fight events (spec 0095): a traveler who fights for whoever pays, or weather over the field. Rolled from
 * the run seed and the place alone (like terrain), so no dice stream moves.
 */
import type { BattleUnitSetup, Team, Weather } from '../battle/types';
import { BOARD_W, COLUMN_ORDER, standRows } from '../board';
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { Cell, NodeId, UnitId } from '../ids';
import type { MapNode } from '../map/types';
import { createRng, hashSeed } from '../rng';
import { placeable, terrainAt, type TerrainGrid } from '../terrain';
import { localFloor } from './acts';
import { enemyBonus, scalingBonus } from './enemies';

export type FightEventKind = 'traveler' | Weather;
export const FIGHT_EVENT_KINDS: readonly FightEventKind[] = ['traveler', 'storm', 'wind', 'rain'];

/** Which side a traveler fights on: not yet asked, hired, or sent off to the enemy. */
export type TravelerSide = 'ask' | 'player' | 'enemy';

export type FightEvent =
  | { readonly kind: Weather }
  | {
      readonly kind: 'traveler';
      readonly unit: UnitId;
      readonly price: number;
      readonly side: TravelerSide;
    };

/** The places a fight event may open on: plain fights, not the boss. */
const EVENTFUL = new Set<MapNode['type']>(['battle', 'elite']);

/**
 * The fight event a place opens with, or null: chance `fightEvents.chance`, one of the kinds other than
 * `last`, each as likely. None before floor `fightEvents.fromFloor`.
 * No traveler comes from the `finished` lines (owned at 3★): a hired one may stay for good.
 */
export function rollFightEvent(
  ctx: GameCtx,
  act: ActDef,
  runSeed: number,
  node: MapNode,
  id: NodeId,
  last: FightEventKind | undefined,
  finished: ReadonlySet<UnitId> = new Set(),
): FightEvent | null {
  if (!EVENTFUL.has(node.type) || node.floor < ctx.config.fightEvents.fromFloor) return null;
  const rng = createRng(hashSeed(runSeed, 'fightEvent', id));
  if (!(rng.next() < ctx.config.fightEvents.chance)) return null;
  const kind = rng.pick(FIGHT_EVENT_KINDS.filter((k) => k !== last));
  if (kind !== 'traveler') return { kind };
  return travelerEvent(ctx, rng.next(), finished);
}

/**
 * Who may come down the road (spec 0095): any 1 star unit a player could field, from every faction, also
 * the ones this run's act never draws from.
 */
export function travelerPool(ctx: GameCtx): UnitId[] {
  return Object.values(ctx.content.db.units)
    .filter((u) => u.unlocked && u.pool === 'player' && u.stars === 1)
    .map((u) => u.id)
    .sort();
}

/** A traveler from `travelerPool`, `roll` in [0, 1) picking him. */
export function travelerEvent(
  ctx: GameCtx,
  roll: number,
  finished: ReadonlySet<UnitId> = new Set(),
): FightEvent {
  const db = ctx.content.db.units;
  const pool = travelerPool(ctx).filter((id) => !finished.has(id));
  const unit = pool[Math.min(pool.length - 1, Math.floor(roll * pool.length))] as UnitId;
  const price = (db[unit]?.cost ?? 1) + ctx.config.fightEvents.travelerFee;
  return { kind: 'traveler', unit, price, side: 'ask' };
}

/** A free placeable cell on `team`'s half for a unit of this range, in the order `standRows` gives. */
export function freeCell(
  team: Team,
  range: number,
  terrain: TerrainGrid | undefined,
  used: ReadonlySet<number>,
): Cell | null {
  for (const y of standRows(team, range))
    for (const x of COLUMN_ORDER)
      if (placeable(terrainAt(terrain, x, y)) && !used.has(y * BOARD_W + x)) return { x, y };
  return null;
}

/**
 * The traveler's setup for the side he took, on a free cell of that side, with the floor's enemy scaling.
 * Null when his side has no free cell (he stays out of it).
 */
export function travelerSetup(
  ctx: GameCtx,
  act: ActDef,
  floor: number,
  unit: UnitId,
  team: Team,
  terrain: TerrainGrid | undefined,
  taken: readonly BattleUnitSetup[],
): BattleUnitSetup | null {
  const def = ctx.content.db.units[unit];
  if (!def) return null;
  const used = new Set(taken.map((t) => t.cell.y * BOARD_W + t.cell.x));
  const cell = freeCell(team, def.stats.range, terrain, used);
  if (!cell) return null;
  const at = localFloor(ctx, act.id, floor);
  const bonus = team === 'enemy' ? enemyBonus(ctx, act, at) : scalingBonus(act, at);
  return { def: unit, items: [], cell, traveler: true, ...(bonus.pct ? { bonus } : {}) };
}
