import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The sumo line (spec 0031): Rikishi, Sekiwake, Yokozuna. */
const units = ctx.content.db.units;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };

describe('sumo line roster', () => {
  it('is one rare Vanguard tank line in the Eastern Dynasty, ending at 3 stars', () => {
    expect(units.rikishi?.evolvesInto).toEqual(['sekiwake']);
    expect(units.sekiwake?.evolvesInto).toEqual(['yokozuna']);
    expect(units.yokozuna?.evolvesInto).toEqual([]);
    for (const id of ['rikishi', 'sekiwake', 'yokozuna']) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.rarity, u?.stats.range, u?.styles[0]], id).toEqual([
        'empire',
        'vanguard',
        2,
        1,
        'tank',
      ]);
    }
    expect(units.rikishi?.stats.turnSpeed).toBe(336);
    expect(units.sekiwake?.stats.turnSpeed).toBe(336);
    expect(units.yokozuna?.stats.turnSpeed).toBe(480);
  });
});

describe('Rikishi', () => {
  it('Tachiai: charges its target and grips it: it cannot walk off and must attack him', () => {
    const r = battle([setup('rikishi', 3, 0, mana)], [setup('t_dummy', 3, 6)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const cast = eventsOf(r, 'abilityCast')[0];
    expect(cast).toBeDefined();
    for (const grip of ['root', 'taunt'])
      expect(eventsOf(r, 'statusApplied').some((e) => e.status === grip && e.uid === dummy)).toBe(true);
  });

  it('Tsuppari: shoves back melee attackers now and then', () => {
    const r = battle([setup('rikishi', 3, 3, tough)], [setup('t_striker', 3, 4, tough)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'unitMoved').some((e) => e.uid === striker && e.forced)).toBe(true);
  });
});

describe('Sekiwake', () => {
  it('Oshidashi: taunts the enemies next to it', () => {
    const r = battle(
      [setup('sekiwake', 3, 3, { ...mana, ...tough })],
      [setup('t_striker', 3, 4, tough), setup('t_striker', 4, 4, tough)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    const taunts = eventsOf(r, 'statusApplied').filter((e) => e.status === 'taunt' && e.tick === cast?.tick);
    expect(taunts.length).toBeGreaterThanOrEqual(1);
  });

  it('Braced: shields itself once when it drops below half health', () => {
    const r = battle(
      [setup('sekiwake', 3, 3)],
      [setup('t_striker', 3, 4, tough), setup('t_striker', 4, 4, tough)],
    );
    const me = uidOf(r, 'sekiwake');
    // One shield given (its later 0 event is the shield running out).
    expect(eventsOf(r, 'shield').filter((e) => e.target === me && e.amount > 0)).toHaveLength(1);
  });
});

describe('Yokozuna', () => {
  it('Shiko: stomps the enemies next to it on an interval', () => {
    const r = battle([setup('yokozuna', 3, 3, tough)], [setup('t_dummy', 3, 4)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const slows = eventsOf(r, 'statusApplied').filter((e) => e.status === 'shiko_slow' && e.uid === dummy);
    expect(slows.length).toBeGreaterThanOrEqual(2);
  });

  it('Rope of Heaven: taunts the enemies around it and hardens itself', () => {
    const r = battle(
      [setup('yokozuna', 3, 3, { ...mana, ...tough })],
      [setup('t_striker', 3, 4, tough), setup('t_archer', 3, 5, tough), setup('t_dummy', 0, 7)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    const at = eventsOf(r, 'statusApplied').filter((e) => e.tick === cast?.tick);
    const taunted = at.filter((e) => e.status === 'taunt').map((e) => e.uid);
    // The two next to it are taunted (the dummy walks in, so it may be too).
    expect(taunted).toEqual(
      expect.arrayContaining([uidOf(r, 't_striker', 'enemy'), uidOf(r, 't_archer', 'enemy')]),
    );
    expect(at.some((e) => e.status === 'rope_of_heaven' && e.uid === uidOf(r, 'yokozuna'))).toBe(true);
  });
});
