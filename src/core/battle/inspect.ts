/**
 * Reading a finished battle's stat log (`BattleResult.statLog`): a unit's effective stats at any
 * tick, and the stats it started the fight with. Pure, for the battle screen's unit inspector.
 */
import type { BattleUid } from '../ids';
import type { Stats } from '../stats';
import type { StatSnapshot } from './types';

/** The unit's stats in force at `tick` (the last snapshot at or before it), or null before it spawned. */
export function statsAt(log: readonly StatSnapshot[], uid: BattleUid, tick: number): Stats | null {
  let found: Stats | null = null;
  // Snapshots are in tick order: stop at the first one after `tick`.
  for (const s of log) {
    if (s.tick > tick) break;
    if (s.uid === uid) found = s.stats;
  }
  return found;
}

/** The stats the unit entered the fight with (items, traits and passive on; no buffs or debuffs), or null. */
export function startingStats(log: readonly StatSnapshot[], uid: BattleUid): Stats | null {
  return log.find((s) => s.uid === uid)?.stats ?? null;
}
