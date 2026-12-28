import { describe, expect, it } from 'vitest';
import { teamTraits } from '../src/core';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen (spec 0033): the parity trait. Its units are the berserker line (spec 0038). */
const tough = { bonus: { pct: { maxHp: 2000 } } };
const level = (team: readonly string[]): number | undefined =>
  teamTraits(ctx.content, team).find((t) => t.trait === 'northmen')?.level;

describe('Northmen trait', () => {
  it('holds only at an even count of distinct Northmen', () => {
    expect(level(['bearsark'])).toBe(-1);
    expect(level(['bearsark', 'harpooner'])).toBe(0);
    expect(level(['bearsark', 'harpooner', 'rune_carver'])).toBe(-1);
    // Bonuses count lines (spec 0032): Bearsark and its 2 star Berserker are one Northman.
    expect(
      teamTraits(ctx.content, ['bearsark', 'berserker']).find((t) => t.trait === 'northmen')?.count,
    ).toBe(1);
    expect(level(['bearsark', 'berserker'])).toBe(-1);
  });

  it('chills with every basic attack, even an ally from outside the faction', () => {
    const r = battle(
      [setup('bearsark', 0, 0), setup('harpooner', 6, 0), setup('t_striker', 3, 3, tough)],
      [setup('t_dummy', 3, 4, tough)],
    );
    const striker = uidOf(r, 't_striker');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const hits = new Set(
      eventsOf(r, 'damage')
        .filter((e) => e.source === striker && e.target === dummy && e.cause === 'attack')
        .map((e) => e.tick),
    );
    const chills = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'frost' && e.uid === dummy && hits.has(e.tick),
    );
    expect(hits.size).toBeGreaterThan(0);
    expect(chills.length).toBeGreaterThan(0);
  });

  it('frost deals more from an attacker with more stars (spec 0138)', () => {
    for (const th of ctx.content.db.traits.northmen!.thresholds) {
      const e = th.triggers![0]!.steps[0]!.effects[0]!;
      if (e.type !== 'ailment') throw new Error('no frost');
      const dps = e.dps!.flat as readonly number[];
      expect(dps).toHaveLength(3);
      expect(dps[1]).toBeGreaterThan(dps[0]!);
      expect(dps[2]).toBeGreaterThan(dps[1]!);
    }
    // One 2 star Northman and one 3 star: the same single target, hit by one of them at a time.
    const first = (attacker: string, other: string): number => {
      const idle = { bonus: { flat: { moveSpeed: -100, attackDamage: -100000, maxMana: 100000 } } };
      const r = battle(
        [setup(attacker, 3, 3, idle), setup(other, 7, 7, idle)],
        [setup('t_dummy', 3, 2, { bonus: { pct: { maxHp: 2000 }, flat: { moveSpeed: -100 } } })],
      );
      return eventsOf(r, 'damage').find((e) => e.cause === 'dot')!.amount;
    };
    expect(first('frostbane', 'harpooner')).toBeGreaterThan(first('raider', 'harpooner'));
  });

  it('does not chill at an odd count', () => {
    const r = battle([setup('t_striker', 3, 3, tough)], [setup('t_dummy', 3, 4, tough)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'frost' && e.uid === dummy)).toBe(false);
  });
});
