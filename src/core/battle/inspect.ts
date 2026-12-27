/**
 * Reading a finished battle's stat log (`BattleResult.statLog`): a unit's effective stats at any
 * tick, and the stats it started the fight with. Pure, for the battle screen's unit inspector.
 */
import type { BattleUid, StatusId } from '../ids';
import type { StatMods, Stats } from '../stats';
import type { BattleEvent, StatSnapshot } from './types';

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

/** One effect on a unit at a moment of the fight. */
export interface EffectOn {
  readonly id: StatusId;
  /** Who put it there last. */
  readonly source: BattleUid;
  /** When it ends, or null when nothing but the fight or its own rule ends it. */
  readonly until: number | null;
  /** Copies or stacks of it (1 for most). */
  readonly count: number;
  /** The most it can reach, when it has a cap. */
  readonly cap?: number;
  /** What all its copies change together. */
  readonly stats?: StatMods;
  readonly healPerSec?: number;
  readonly damagePerSec?: number;
}

/** Marks no end event follows: they are over when their time is. */
const NO_END = new Set<StatusId>(['rewind', 'encore']);
/** Marks that only tell the view something happened. */
const PASSING = new Set<StatusId>(['offered']);

function addUp(copies: readonly { stats?: StatMods }[]): StatMods | undefined {
  const sum: Record<'flat' | 'pct', Record<string, number>> = { flat: {}, pct: {} };
  for (const c of copies)
    for (const part of ['flat', 'pct'] as const)
      for (const [k, v] of Object.entries(c.stats?.[part] ?? {})) sum[part][k] = (sum[part][k] ?? 0) + v;
  const some = (part: 'flat' | 'pct'): boolean => Object.keys(sum[part]).length > 0;
  if (!some('flat') && !some('pct')) return undefined;
  return { ...(some('flat') ? { flat: sum.flat } : {}), ...(some('pct') ? { pct: sum.pct } : {}) };
}

/** Everything on the unit at `tick` (buffs, debuffs, crowd control, ailments), oldest first. */
export function effectsAt(events: readonly BattleEvent[], uid: BattleUid, tick: number): EffectOn[] {
  type Applied = Extract<BattleEvent, { type: 'statusApplied' }>;
  const on = new Map<StatusId, Applied[]>();
  for (const e of events) {
    if (e.tick > tick) break;
    if (!('uid' in e) || e.uid !== uid) continue;
    if (e.type === 'unitDied') on.clear();
    else if (e.type === 'statusApplied') {
      if (PASSING.has(e.status)) continue;
      const copies = on.get(e.status);
      if (e.copy && copies) copies.push(e);
      else on.set(e.status, [e]);
    } else if (e.type === 'statusEnded') {
      const copies = on.get(e.status);
      if (!copies) continue;
      // Copies end one at a time, the one with the least time left first.
      const end = (c: Applied): number => c.untilTick ?? Infinity;
      const first = copies.reduce((a, b) => (end(b) < end(a) ? b : a));
      copies.splice(copies.indexOf(first), 1);
      if (copies.length === 0) on.delete(e.status);
    }
  }
  const out: EffectOn[] = [];
  for (const [id, copies] of on) {
    const last = copies[copies.length - 1];
    if (!last) continue;
    // Some marks last the whole fight and say so with -1.
    const until = last.untilTick !== null && last.untilTick >= 0 ? last.untilTick : null;
    if (NO_END.has(id) && until !== null && tick >= until) continue;
    const count = last.copy ? copies.length : (last.stacks ?? 1);
    if (count <= 0) continue;
    const stats = addUp(copies);
    out.push({
      id,
      source: last.source,
      until,
      count,
      ...(last.cap !== undefined ? { cap: last.cap } : {}),
      ...(stats ? { stats } : {}),
      ...(last.healPerSec !== undefined ? { healPerSec: last.healPerSec } : {}),
      ...(last.damagePerSec !== undefined ? { damagePerSec: last.damagePerSec } : {}),
    });
  }
  return out;
}
