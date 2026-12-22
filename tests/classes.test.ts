import { describe, expect, it } from 'vitest';
import { teamTraits, traitEffectsFor } from '../src/core';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** Classes and team-wide or mixed bonuses (spec 0030). */
const db = ctx.content.db;
const level = (team: readonly string[], trait: string): number | undefined =>
  teamTraits(ctx.content, team).find((t) => t.trait === trait)?.level;

describe('classes', () => {
  it('every line keeps its class through its evolutions', () => {
    for (const u of Object.values(db.units).filter((x) => x.pool === 'player'))
      for (const to of u.evolvesInto) expect(db.units[to]?.class, `${u.id} -> ${to}`).toBe(u.class);
  });

  it('each class has lines from the templars and the Eastern Dynasty, except Marksman for now', () => {
    for (const c of ['vanguard', 'blade', 'mystic']) {
      const factions = new Set(
        Object.values(db.units)
          .filter((u) => u.pool === 'player' && u.class === c)
          .map((u) => u.faction),
      );
      // The Northmen (spec 0033), the Barrow Host (spec 0050) the Elves and the Dwarves fill in their classes line by line.
      const later = [
        'northmen',
        'barrow',
        'elves',
        'dwarves',
        'sultanate',
        'coven',
        'legion',
        'orcs',
        'circus',
        'moonbound',
        'cult',
        'mirror',
        'library',
        'hourglass',
        'dream',
        'chess',
        'bramble',
        'unlit',
      ];
      expect([...factions].filter((f) => !later.includes(f)).sort(), c).toEqual(['empire', 'templars']);
    }
  });

  it('a unit counts toward its faction and its class at once', () => {
    const team = ['squire', 'samanera_monk'];
    expect(level(team, 'vanguard')).toBe(0);
    expect(level(team, 'templars')).toBe(-1);
  });

  it('a team-wide bonus reaches units outside the trait', () => {
    const traits = teamTraits(ctx.content, ['squire', 'samanera_monk', 'genin']);
    const genin = db.units.genin!;
    const got = traitEffectsFor(ctx.content, genin, traits).find((e) => e.trait === 'vanguard');
    expect(got?.member).toBe(false);
  });
});

describe('Vanguard', () => {
  it('2 Vanguards: every ally starts with a shield, members get no extra', () => {
    const r = battle(
      [setup('squire', 2, 0), setup('samanera_monk', 4, 0), setup('genin', 3, 1)],
      [setup('t_dummy', 3, 7)],
    );
    const start = eventsOf(r, 'shield').filter((e) => e.tick === 0);
    const per = (def: string): number => start.filter((e) => e.target === uidOf(r, def)).length;
    expect([per('squire'), per('samanera_monk'), per('genin')]).toEqual([1, 1, 1]);
  });

  it('4 Vanguards: every ally starts shielded, Vanguards twice', () => {
    const team = ['squire', 'oathsworn', 'samanera_monk', 'rikishi', 'genin'];
    const r = battle(
      team.map((d, i) => setup(d, i + 1, 0)),
      [setup('t_dummy', 3, 7)],
    );
    const start = eventsOf(r, 'shield').filter((e) => e.tick === 0);
    const per = (def: string): number => start.filter((e) => e.target === uidOf(r, def)).length;
    expect(per('genin')).toBe(1);
    expect(per('squire')).toBe(2);
  });
});

describe('Blade', () => {
  it('2 Blades: allies sometimes strike again', () => {
    const swings = (mate: string): number => {
      const r = battle(
        [setup('scout', 2, 0), setup(mate, 4, 0), setup('t_striker', 3, 5)],
        [setup('t_dummy', 3, 6)],
      );
      const striker = uidOf(r, 't_striker');
      return eventsOf(r, 'damage').filter((e) => e.source === striker && e.cause === 'attack').length;
    };
    // The same fight, with a second Blade (genin) or not (a Vanguard monk): more hits with the bonus.
    expect(swings('genin')).toBeGreaterThan(swings('samanera_monk'));
  });
});

describe('Mystic', () => {
  it('2 Mystics: allies gain ability power; 4: Mystics also start with more mana', () => {
    const two = db.traits.mystic!.thresholds[0]!;
    const four = db.traits.mystic!.thresholds[1]!;
    expect(two.appliesTo).toBe('allAllies');
    expect(four.memberStats?.flat?.startingMana).toBeGreaterThan(0);
    const team = ['monk', 'priest', 'dao_initiate', 'daoist', 'squire'];
    const traits = teamTraits(ctx.content, team);
    const squire = traitEffectsFor(ctx.content, db.units.squire!, traits).find((e) => e.trait === 'mystic');
    const monk = traitEffectsFor(ctx.content, db.units.monk!, traits).find((e) => e.trait === 'mystic');
    expect([squire?.member, monk?.member]).toEqual([false, true]);
  });
});
