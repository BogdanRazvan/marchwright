import { describe, expect, it } from 'vitest';
import { startingStats, statsAt } from '../src/core/battle/inspect';
import { battle, eventsOf, setup, uidOf } from './helpers';

/** The stat log behind the battle screen's unit inspector. */
describe('stat log', () => {
  const r = battle(
    [setup('squire', 3, 5), setup('t_dummy', 3, 6), setup('foot_archer', 5, 7)],
    [setup('t_striker', 3, 3), setup('t_dummy', 5, 0)],
  );

  it("logs every unit's stats from its spawn, in tick order", () => {
    for (const s of eventsOf(r, 'unitSpawned')) {
      const first = r.statLog.find((x) => x.uid === s.uid);
      expect(first?.tick, `uid ${s.uid}`).toBe(s.tick);
      expect(Math.round(first?.stats.maxHp ?? 0)).toBe(s.maxHp);
    }
    for (let i = 1; i < r.statLog.length; i++)
      expect(r.statLog[i]!.tick).toBeGreaterThanOrEqual(r.statLog[i - 1]!.tick);
  });

  it('logs a change only when a value changes', () => {
    const last = new Map<number, string>();
    for (const s of r.statLog) {
      const json = JSON.stringify(s.stats);
      expect(last.get(s.uid), `uid ${s.uid} tick ${s.tick}`).not.toBe(json);
      last.set(s.uid, json);
    }
  });

  it("shows a buff as it lands: the Squire's ward raises the armor of the ally beside him", () => {
    const ally = eventsOf(r, 'unitSpawned').find((s) => s.cell.x === 3 && s.cell.y === 6)!.uid;
    const warded = eventsOf(r, 'statusApplied').find((s) => s.uid === ally && s.status === 'squire_ward')!;
    const before = startingStats(r.statLog, ally)!;
    const after = statsAt(r.statLog, ally, warded.tick)!;
    expect(after.armor).toBeGreaterThan(before.armor);
  });

  it('has nothing for a unit before it exists, or for a unit that never did', () => {
    const archer = uidOf(r, 'foot_archer');
    expect(statsAt(r.statLog, archer, -1)).toBeNull();
    expect(statsAt(r.statLog, 999, r.ticks)).toBeNull();
    expect(startingStats(r.statLog, 999)).toBeNull();
  });
});
