import { describe, expect, it } from 'vitest';
import { HALF } from '../src/core/board';
import { simulate } from '../src/core/battle/simulate';
import type { BattleInput, BattleUnitSetup } from '../src/core/battle/types';
import type { GameCtx } from '../src/core/context';
import type { AbilityDef, UnitDef } from '../src/core/defs';
import { ctx, eventsOf, exactCtx, setup, testDb, uidOf } from './helpers';

/** Siege ramparts (spec 0097): a step up onto the enemy rows takes `climbMoveCost` times as long. */
const still = { bonus: { flat: { moveSpeed: -10 } } };
const climbCost = ctx.config.places.siege.climbMoveCost;

/** Casters with full mana that open with a charge, a leap or a knockback. */
const opener = (id: string, effect: 'dash' | 'leap' | 'knockback', range = 1): [UnitDef, AbilityDef] => [
  {
    id,
    name: id,
    faction: 't_neutral',
    styles: ['dps'],
    stars: 1,
    rarity: 1,
    cost: 1,
    evolvesInto: [],
    ability: id,
    unlocked: true,
    pool: 'enemy',
    stats: {
      maxHp: 1000,
      attackDamage: 0,
      attackSpeed: 1,
      range,
      armor: 0,
      maxMana: 50,
      startingMana: 50,
    },
  },
  {
    id,
    name: id,
    description: 'Test.',
    steps: [
      {
        target: { kind: 'currentTarget' },
        effects: [effect === 'knockback' ? { type: 'knockback', cells: 2 } : { type: effect }],
      },
    ],
  },
];
const openers = [opener('t_charger', 'dash'), opener('t_leaper', 'leap', 8), opener('t_pusher', 'knockback')];
const moveCtx: GameCtx = exactCtx({
  ...testDb,
  units: { ...testDb.units, ...Object.fromEntries(openers.map(([u]) => [u.id, u])) },
  abilities: { ...testDb.abilities, ...Object.fromEntries(openers.map(([, a]) => [a.id, a])) },
});

function run(player: BattleUnitSetup[], enemy: BattleUnitSetup[], siegeWave?: 1 | 2 | 3, c: GameCtx = ctx) {
  const input: BattleInput = { seed: 3, player, enemy, ...(siegeWave ? { siegeWave } : {}) };
  return simulate(input, c);
}

/** The first move of `uid` that crosses the seam upward (from a player row onto the wall walk). */
function upCrossing(r: ReturnType<typeof run>, uid: number) {
  return eventsOf(r, 'unitMoved').find((m) => m.uid === uid && m.from.y >= HALF && m.to.y < HALF);
}

/** How long each step of `uid` took, keyed by the rows it went from and to. */
function steps(r: ReturnType<typeof run>, uid: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of eventsOf(r, 'unitMoved'))
    if (m.uid === uid && !out.has(`${m.from.y}>${m.to.y}`))
      out.set(`${m.from.y}>${m.to.y}`, m.arriveTick - m.tick);
  return out;
}

describe('siege ramparts (spec 0097)', () => {
  it('climbing from a player row onto the wall walk takes climbMoveCost times as long', () => {
    expect(climbCost).toBe(2);
    const p = [setup('t_striker', 3, 6)];
    const e = [setup('t_dummy', 3, 0, still)];
    const flat = run(p, e);
    const siege = run(p, e, 1);
    const a = steps(flat, uidOf(flat, 't_striker'));
    const b = steps(siege, uidOf(siege, 't_striker'));
    const up = `${HALF}>${HALF - 1}`;
    expect(a.get(up)).toBeGreaterThan(0);
    // Both durations round to whole ticks, so allow the rounding of the flat one.
    expect(Math.abs((b.get(up) ?? 0) - (a.get(up) ?? 0) * climbCost)).toBeLessThanOrEqual(climbCost / 2);
    // A step on the low ground, or along the wall walk, costs the same as on a flat field.
    expect(b.get(`${HALF + 1}>${HALF}`)).toBe(a.get(`${HALF + 1}>${HALF}`));
    expect(b.get(`${HALF - 1}>${HALF - 2}`)).toBe(a.get(`${HALF - 1}>${HALF - 2}`));
  });

  it('stepping down off the wall walk is not charged', () => {
    const p = [setup('t_dummy', 3, 7, still)];
    const e = [setup('t_striker', 3, 1)];
    const flat = run(p, e);
    const siege = run(p, e, 2);
    const down = `${HALF - 1}>${HALF}`;
    const a = steps(flat, uidOf(flat, 't_striker', 'enemy'));
    const b = steps(siege, uidOf(siege, 't_striker', 'enemy'));
    expect(a.get(down)).toBeGreaterThan(0);
    expect(b.get(down)).toBe(a.get(down));
  });

  it('is deterministic: the same siege input gives the same battle', () => {
    const p = [setup('t_striker', 2, 6), setup('t_striker', 5, 5)];
    const e = [setup('t_striker', 3, 1), setup('t_dummy', 4, 0)];
    expect(run(p, e, 3).events).toEqual(run(p, e, 3).events);
  });

  // covers: AC-4 (a charge is a walk through moveToward, so it pays the climb).
  it('a charge crossing up onto the wall walk pays the climb', () => {
    const p = [setup('t_charger', 3, 7)];
    const e = [setup('t_dummy', 3, 0, still)];
    const flat = run(p, e, undefined, moveCtx);
    const siege = run(p, e, 1, moveCtx);
    const a = upCrossing(flat, uidOf(flat, 't_charger'));
    const b = upCrossing(siege, uidOf(siege, 't_charger'));
    if (!a || !b) throw new Error('the charger never crossed the seam');
    expect(a.leap).toBeUndefined();
    const da = a.arriveTick - a.tick;
    expect(Math.abs(b.arriveTick - b.tick - da * climbCost)).toBeLessThanOrEqual(climbCost / 2);
  });

  // covers: AC-4 (leaps are not charged).
  it('a leap across the seam is not charged', () => {
    const p = [setup('t_leaper', 3, 7)];
    const e = [setup('t_dummy', 3, 1, still)];
    const flat = run(p, e, undefined, moveCtx);
    const siege = run(p, e, 1, moveCtx);
    const leapOf = (r: ReturnType<typeof run>) =>
      eventsOf(r, 'unitMoved').find((m) => m.uid === uidOf(r, 't_leaper') && m.leap);
    const a = leapOf(flat);
    const b = leapOf(siege);
    if (!a || !b) throw new Error('the leaper never leapt');
    expect(b.from.y >= HALF && b.to.y < HALF).toBe(true);
    expect(b.tick).toBe(a.tick);
    expect(b.arriveTick - b.tick).toBe(a.arriveTick - a.tick);
  });

  // covers: AC-4 (knockbacks are not charged).
  it('a knockback that throws a unit up across the seam is not charged', () => {
    // A unit that cannot move cannot be pushed, so this dummy keeps its feet.
    const p = [setup('t_pusher', 3, 5)];
    const e = [setup('t_dummy', 3, 4)];
    const flat = run(p, e, undefined, moveCtx);
    const siege = run(p, e, 1, moveCtx);
    const a = upCrossing(flat, uidOf(flat, 't_dummy', 'enemy'));
    const b = upCrossing(siege, uidOf(siege, 't_dummy', 'enemy'));
    if (!a || !b) throw new Error('the dummy was never pushed across the seam');
    expect(b.forced).toBe(true);
    expect(b.arriveTick - b.tick).toBe(a.arriveTick - a.tick);
  });

  // covers: AC-4 (the rule goes by rows, not team).
  it('a defender stepping back up onto the wall walk pays the climb too', () => {
    const p = [setup('t_dummy', 3, 0, still)];
    const e = [setup('t_striker', 3, 6)];
    const flat = run(p, e);
    const siege = run(p, e, 1);
    const a = upCrossing(flat, uidOf(flat, 't_striker', 'enemy'));
    const b = upCrossing(siege, uidOf(siege, 't_striker', 'enemy'));
    if (!a || !b) throw new Error('the defender never climbed back');
    const da = a.arriveTick - a.tick;
    expect(Math.abs(b.arriveTick - b.tick - da * climbCost)).toBeLessThanOrEqual(climbCost / 2);
  });

  // covers: AC-4 (every other fight is unchanged: no siegeWave, no charge).
  it('without a siege wave, a climb costs the same as any step', () => {
    const p = [setup('t_striker', 3, 6)];
    const e = [setup('t_dummy', 3, 0, still)];
    const r = run(p, e);
    const s = steps(r, uidOf(r, 't_striker'));
    expect(s.get(`${HALF}>${HALF - 1}`)).toBe(s.get(`${HALF + 1}>${HALF}`));
  });
});
