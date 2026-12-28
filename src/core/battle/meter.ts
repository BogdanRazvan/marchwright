import type { ContentDb } from '../defs';
import type { DamageType } from '../effects/types';
import type { BattleUid, UnitId } from '../ids';
import type { BattleEvent, Team } from './types';

/** What one unit did in a battle so far (spec 0015). */
export interface MeterRow {
  readonly uid: BattleUid;
  readonly def: UnitId;
  /** Summoned mid-battle (a turret, the Jonin's Genin): shown on its own row. */
  readonly summoned: boolean;
  /** Damage its basic attacks dealt (extra hits included), to health and shields. */
  attack: number;
  /** Everything else it dealt: abilities, damage over time, passive and item procs, blows sent back. */
  ability: number;
  /** Damage it took from every source, overtime included. */
  taken: number;
  /** Health its heals restored (a healer's basic attacks included). */
  healed: number;
  /** Critical hits it landed (spec 0034). */
  crits: number;
  /** Its dealt damage (attack plus ability) split by damage type (spec 0073). */
  byType: Record<DamageType, number>;
}

/**
 * Damage and healing per unit of `team`, from the battle's events up to `untilTick` (inclusive). Rows are
 * sorted by damage dealt, most first. Pure: it only reads the events.
 */
export function battleMeter(
  events: readonly BattleEvent[],
  team: Team,
  db: ContentDb,
  untilTick = Infinity,
): MeterRow[] {
  const rows = new Map<BattleUid, MeterRow>();
  for (const e of events) {
    if (e.tick > untilTick) break;
    if (e.type === 'unitSpawned') {
      if (e.team === team)
        rows.set(e.uid, {
          uid: e.uid,
          def: e.def,
          summoned: db.units[e.def]?.pool === 'summon',
          attack: 0,
          ability: 0,
          taken: 0,
          healed: 0,
          crits: 0,
          byType: { physical: 0, magic: 0, true: 0 },
        });
    } else if (e.type === 'damage') {
      const dealt = e.amount + e.absorbed;
      const src = e.source === null ? undefined : rows.get(e.source);
      // Held damage is dealt when it is kept and taken when it lands, as in the fight's own totals.
      if (src && e.held !== 'landed') {
        if (e.cause === 'attack') src.attack += dealt;
        else if (e.cause !== 'overtime') src.ability += dealt;
        if (e.cause !== 'overtime') src.byType[e.damageType] += dealt;
        if (e.crit) src.crits += 1;
      }
      const tgt = rows.get(e.target);
      if (tgt && e.held !== 'kept') tgt.taken += dealt;
    } else if (e.type === 'heal') {
      const src = rows.get(e.source);
      if (src) src.healed += e.amount;
    }
  }
  return [...rows.values()].sort((a, b) => b.attack + b.ability - (a.attack + a.ability) || a.uid - b.uid);
}
