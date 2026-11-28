import { describe, expect, it } from 'vitest';
import { angleDiff, facingTo } from '../src/core/battle/simulate';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** Tick of a unit's first basic attack. */
const firstAttack = (enemyX: number, enemyY: number, def = 't_striker'): { tick: number; turned: number } => {
  const r = battle([setup(def, 3, 4)], [setup('t_dummy', enemyX, enemyY)]);
  const uid = uidOf(r, def);
  const attack = eventsOf(r, 'attack').find((a) => a.uid === uid);
  const turn = eventsOf(r, 'unitTurned').find((t) => t.uid === uid);
  if (!attack) throw new Error('no attack');
  return { tick: attack.tick, turned: turn ? Math.abs(angleDiff(turn.facing, turn.from)) : 0 };
};

const ticksFor = (deg: number): number => {
  const b = ctx.config.battle;
  return Math.ceil(deg / (b.defaultStats.turnSpeed / b.ticksPerSecond));
};

describe('turning takes time', () => {
  it('measures facing in degrees: 0 is +y, 90 is +x', () => {
    expect(facingTo({ x: 0, y: 0 }, { x: 0, y: 1 })).toBe(0);
    expect(facingTo({ x: 0, y: 0 }, { x: 1, y: 0 })).toBe(90);
    expect(facingTo({ x: 0, y: 1 }, { x: 0, y: 0 })).toBe(180);
    expect(angleDiff(350, 10)).toBe(-20);
    expect(angleDiff(10, 350)).toBe(20);
  });

  it('a unit already facing its target strikes at once', () => {
    // The player side starts facing -y; the dummy stands straight ahead.
    expect(firstAttack(3, 3)).toEqual({ tick: 0, turned: 0 });
  });

  it('turning 180° to an enemy behind delays the strike by the turn time', () => {
    const behind = firstAttack(3, 5);
    expect(behind.turned).toBe(180);
    expect(behind.tick).toBe(ticksFor(180));
    // Noticeable: a good share of a second.
    expect(behind.tick / ctx.config.battle.ticksPerSecond).toBeGreaterThan(0.3);
  });

  it('a small turn costs little', () => {
    const diagonal = firstAttack(4, 3);
    expect(diagonal.turned).toBe(45);
    expect(diagonal.tick).toBe(ticksFor(45));
    expect(diagonal.tick).toBeLessThan(firstAttack(3, 5).tick / 2);
  });

  it('is deterministic with turning: a repeated battle gives the same result', () => {
    const a = battle(
      [setup('t_striker', 3, 4), setup('t_archer', 5, 6)],
      [setup('t_striker', 3, 5), setup('t_dummy', 2, 2)],
      7,
    );
    const b = battle(
      [setup('t_striker', 3, 4), setup('t_archer', 5, 6)],
      [setup('t_striker', 3, 5), setup('t_dummy', 2, 2)],
      7,
    );
    expect(b).toEqual(a);
    expect(eventsOf(a, 'unitTurned').length).toBeGreaterThan(0);
  });

  it('light units turn faster and heavy ones slower', () => {
    const db = ctx.content.db.units;
    const melee = (pred: (u: (typeof db)[string]) => boolean): string => {
      const u = Object.values(db).find((x) => pred(x) && x.stats.range === 1 && x.pool === 'player');
      if (!u) throw new Error('no unit');
      return u.id;
    };
    // Turn speed is each character's own (a "very slow" Knight, a normal Squire, a quick ninja).
    const tank = melee((u) => u.id === 'knight');
    const ninja = melee((u) => u.role === 'fighter' && u.faction === 'ninjas');
    const fighter = melee((u) => u.id === 'squire');
    const behind = (def: string): number => firstAttack(3, 5, def).tick;
    expect(db[tank]!.stats.turnSpeed ?? 0).toBeLessThan(db[fighter]!.stats.turnSpeed ?? 0);
    expect(behind(tank)).toBeGreaterThan(behind(fighter));
    expect(behind(ninja)).toBeLessThan(behind(fighter));
    // Each character turns at its own file's speed.
    const units = ctx.content.db.units;
    const speed = units[tank]?.stats.turnSpeed ?? 0;
    expect(behind(tank)).toBe(Math.ceil(180 / (speed / ctx.config.battle.ticksPerSecond)));
    expect(units.ashen_marshal?.stats.turnSpeed ?? Infinity).toBeLessThan(speed);
  });
});
