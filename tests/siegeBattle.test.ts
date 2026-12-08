import { describe, expect, it } from 'vitest';
import { simulate } from '../src/core/battle/simulate';
import type { Battery, BattleInput, BattleUnitSetup, SiegeRules } from '../src/core/battle/types';
import { baseStats } from '../src/core/units';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** A siege's wall fight (spec 0104): the seam between rows 3 and 4 is a wall, open at the ladders. */
function wall(
  player: BattleUnitSetup[],
  enemy: BattleUnitSetup[],
  rules: Partial<SiegeRules> = {},
  seed = 1,
) {
  const input: BattleInput = { seed, player, enemy, siege: { stage: 'wall', ladders: [1, 4, 6], ...rules } };
  return simulate(input, ctx);
}

const tough = { bonus: { pct: { maxHp: 5000 } } };
/** Ticks a move of `mult` steps' time takes at a unit's base move speed. */
const moveTicks = (mult: number): number =>
  Math.round((ctx.config.battle.ticksPerSecond * mult) / ctx.config.battle.defaultStats.moveSpeed);

describe('siege wall (spec 0104)', () => {
  it('a melee unit never hits over the wall: it walks to a ladder and climbs, twice as slow (AC-6, AC-7, AC-9)', () => {
    const r = wall([setup('t_striker', 0, 4)], [setup('t_dummy', 0, 3)], { ladders: [1] });
    const me = uidOf(r, 't_striker');
    const moves = eventsOf(r, 'unitMoved').filter((m) => m.uid === me);
    const climb = moves.find((m) => m.from.y === 4 && m.to.y === 3);
    expect(climb?.from).toEqual({ x: 1, y: 4 });
    expect(climb?.to).toEqual({ x: 1, y: 3 });
    expect(climb!.arriveTick - climb!.tick).toBe(moveTicks(ctx.config.places.siege.climbMoveCost));
    // No blow lands before it stands on the wall walk.
    const first = eventsOf(r, 'attack').find((a) => a.uid === me);
    expect(first).toBeDefined();
    expect(first!.tick).toBeGreaterThanOrEqual(climb!.tick);
  });

  it('a ladder carries one climber at a time: the next starts once the first is up (AC-7)', () => {
    const r = wall(
      [setup('t_striker', 1, 5, tough), setup('t_striker', 1, 6, tough)],
      [setup('t_dummy', 3, 0)],
      { ladders: [1] },
    );
    const climbs = eventsOf(r, 'unitMoved')
      .filter((m) => m.from.y === 4 && m.to.y < 4)
      .sort((a, b) => a.tick - b.tick);
    expect(climbs.length).toBeGreaterThanOrEqual(2);
    expect(climbs[1]!.tick).toBeGreaterThanOrEqual(climbs[0]!.arriveTick);
  });

  it('a taken top lands the climber on the nearest free cell of the wall walk (AC-8)', () => {
    const r = wall([setup('t_striker', 1, 4)], [setup('t_dummy', 1, 3)], { ladders: [1] });
    const me = uidOf(r, 't_striker');
    const climb = eventsOf(r, 'unitMoved').find((m) => m.uid === me && m.to.y < 4);
    expect(climb?.from).toEqual({ x: 1, y: 4 });
    expect(climb?.to).toEqual({ x: 0, y: 2 });
  });

  it('nobody climbs onto a full wall walk (AC-8)', () => {
    const enemy: BattleUnitSetup[] = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) enemy.push(setup('t_dummy', x, y));
    const r = wall([setup('t_striker', 1, 4)], enemy);
    expect(eventsOf(r, 'unitMoved').some((m) => m.to.y < 4)).toBe(false);
  });

  it('a ranged unit shoots over the wall without climbing (AC-9)', () => {
    const r = wall([setup('t_archer', 0, 5)], [setup('t_dummy', 0, 3)]);
    const me = uidOf(r, 't_archer');
    expect(eventsOf(r, 'attack').some((a) => a.uid === me)).toBe(true);
    expect(eventsOf(r, 'unitMoved').some((m) => m.uid === me && m.to.y < 4)).toBe(false);
  });

  it('the defenders hold the wall: none steps down (AC-9)', () => {
    const r = wall([setup('t_dummy', 3, 6)], [setup('t_striker', 3, 3), setup('t_striker', 5, 2)]);
    const enemies = new Set(
      eventsOf(r, 'unitSpawned')
        .filter((s) => s.team === 'enemy')
        .map((s) => s.uid),
    );
    expect(eventsOf(r, 'unitMoved').some((m) => enemies.has(m.uid) && m.to.y >= 4)).toBe(false);
  });

  it('a melee pair on either side of the wall never trade blows (AC-9)', () => {
    const r = wall([setup('t_striker', 2, 4)], [setup('t_striker', 2, 3)], { ladders: [] });
    expect(eventsOf(r, 'attack')).toHaveLength(0);
  });

  it('plays the same twice (determinism)', () => {
    const p = [setup('t_striker', 0, 4), setup('t_archer', 3, 6), setup('t_striker', 6, 5)];
    const e = [setup('t_striker', 1, 3), setup('t_archer', 4, 0), setup('t_dummy', 6, 2)];
    expect(wall(p, e, {}, 7).events).toEqual(wall(p, e, {}, 7).events);
  });

  it('a courtyard or keep fight has no wall', () => {
    const input: BattleInput = {
      seed: 1,
      player: [setup('t_striker', 2, 4)],
      enemy: [setup('t_dummy', 2, 3)],
      siege: { stage: 'keep' },
    };
    const r = simulate(input, ctx);
    expect(eventsOf(r, 'attack').length).toBeGreaterThan(0);
  });
});

describe('siege batteries (spec 0104)', () => {
  const towers = (pct = 100): Battery[] => [
    { team: 'enemy', unit: 'foot_archer', damagePct: pct, spot: 'leftTower' },
    { team: 'enemy', unit: 'foot_archer', damagePct: pct, spot: 'rightTower' },
  ];
  const catapult: Battery[] = [{ team: 'player', unit: 'trebuchet', damagePct: 60, spot: 'catapult' }];
  const archer = ctx.content.db.units['foot_archer']!;
  const b = ctx.config.battle;
  const interval = Math.round(b.ticksPerSecond / (archer.stats.attackSpeed * b.attackTempo));
  const dummy = ctx.content.db.units['t_dummy']!;
  const armor = baseStats(ctx.config, dummy).armor;
  const afterArmor = (raw: number): number => Math.round((raw * b.armorConstant) / (b.armorConstant + armor));

  it('towers shoot your units only, one interval in, as battery damage with no source (AC-10, AC-12)', () => {
    const r = wall([setup('t_dummy', 2, 6)], [setup('t_dummy', 2, 1)], { batteries: towers(50) });
    const shots = eventsOf(r, 'batteryShot');
    const me = uidOf(r, 't_dummy');
    expect(shots.length).toBeGreaterThan(0);
    expect(shots[0]!.tick).toBe(interval);
    const hits = eventsOf(r, 'damage').filter((d) => d.cause === 'battery');
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) {
      expect(h.source).toBeNull();
      expect(h.target).toBe(me);
      expect(h.amount + h.absorbed).toBe(afterArmor((archer.stats.attackDamage / b.attackTempo) * 0.5));
    }
  });

  it('the catapult marks a splash on the defenders and lands after its delay (AC-11)', () => {
    const r = wall([setup('t_dummy', 2, 6)], [setup('t_dummy', 2, 1), setup('t_dummy', 4, 1)], {
      batteries: catapult,
    });
    const shot = eventsOf(r, 'batteryShot')[0];
    expect(shot?.spot).toBe('catapult');
    expect(shot?.cells?.length).toBeGreaterThan(1);
    const hits = eventsOf(r, 'damage').filter((d) => d.cause === 'battery');
    const mine = uidOf(r, 't_dummy');
    expect(hits.every((h) => h.target !== mine)).toBe(true);
    const first = hits.filter((h) => h.tick === shot!.impactTick);
    // Both defenders stand within the stone's two cells of the target: both are hit.
    expect(first.length).toBe(2);
  });

  it('batteries are not units: no spawn, no stats row, no win; a fight without siege rules has none (AC-12)', () => {
    const r = wall([setup('t_dummy', 2, 6)], [setup('t_dummy', 2, 1)], {
      batteries: [...towers(), ...catapult],
    });
    expect(eventsOf(r, 'unitSpawned').length).toBe(2);
    const end = eventsOf(r, 'battleEnded')[0]!;
    expect(eventsOf(r, 'batteryShot').every((s) => s.tick <= end.tick)).toBe(true);
    const plain = simulate(
      { seed: 1, player: [setup('t_dummy', 2, 6)], enemy: [setup('t_striker', 2, 1)] },
      ctx,
    );
    expect(eventsOf(plain, 'batteryShot').length).toBe(0);
  });
});
