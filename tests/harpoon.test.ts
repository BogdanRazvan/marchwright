import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen harpoon line (spec 0039): Harpooner, Whaler, Sea Wolf Jarl, and the pull effect. */
const units = ctx.content.db.units;
const LINE = ['harpooner', 'whaler', 'sea_wolf_jarl'] as const;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };

describe('harpoon line roster', () => {
  it('is one rare Marksman line of the Northmen, range 3, ending at 3 stars, offered in runs', () => {
    expect(units.harpooner?.evolvesInto).toEqual(['whaler']);
    expect(units.whaler?.evolvesInto).toEqual(['sea_wolf_jarl']);
    expect(units.sea_wolf_jarl?.evolvesInto).toEqual([]);
    for (const id of LINE) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.stats.range, u?.styles[0], u?.unlocked], id).toEqual([
        'northmen',
        'marksman',
        3,
        'dps',
        true,
      ]);
    }
    // Priced as every other rare line but six (spec 0138).
    expect(LINE.map((id) => units[id]?.cost)).toEqual([2, 6, 16]);
  });
});

describe('Harpoon', () => {
  it('drags the farthest enemy toward him, and it bleeds', () => {
    const r = battle([setup('harpooner', 3, 7, mana)], [setup('t_dummy', 3, 0, tough)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const cast = eventsOf(r, 'abilityCast')[0];
    expect(cast).toBeDefined();
    const pull = eventsOf(r, 'unitMoved').find((e) => e.uid === dummy && e.forced);
    expect(pull).toMatchObject({ tick: cast?.tick, from: { x: 3, y: 0 }, to: { x: 3, y: 2 } });
    const bleed = eventsOf(r, 'statusApplied').find((e) => e.uid === dummy && e.status === 'bleed');
    expect(bleed?.tick).toBe(cast?.tick);
    expect(eventsOf(r, 'damage').some((e) => e.target === dummy && e.cause === 'dot')).toBe(true);
  });

  it('stops next to him, never on him', () => {
    const r = battle([setup('whaler', 3, 4, mana)], [setup('t_dummy', 3, 2, tough)]);
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const pull = eventsOf(r, 'unitMoved').find((e) => e.uid === dummy && e.forced);
    expect(pull?.to).toEqual({ x: 3, y: 3 });
  });

  it('stops at the first taken cell', () => {
    const r = battle(
      [setup('whaler', 3, 7, mana), setup('t_dummy', 3, 2, tough)],
      [setup('t_dummy', 3, 0, tough)],
    );
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const pull = eventsOf(r, 'unitMoved').find((e) => e.uid === dummy && e.forced);
    expect(pull?.to).toEqual({ x: 3, y: 1 });
  });

  it('Sea Wolf Jarl: chills the enemies beside the one he drags in', () => {
    const r = battle(
      [setup('sea_wolf_jarl', 3, 7, mana)],
      [setup('t_dummy', 3, 0, tough), setup('t_dummy', 2, 3, tough), setup('t_dummy', 4, 3, tough)],
    );
    const cast = eventsOf(r, 'abilityCast')[0];
    const chilled = eventsOf(r, 'statusApplied').filter((e) => e.status === 'frost' && e.tick === cast?.tick);
    expect(chilled.length).toBe(2);
  });
});

describe('Barbed', () => {
  it('Whaler: extra damage only on a bleeding enemy', () => {
    const r = battle([setup('whaler', 3, 4, tough)], [setup('t_dummy', 3, 2, tough)]);
    const me = uidOf(r, 'whaler');
    const firstCast = eventsOf(r, 'abilityCast')[0];
    expect(firstCast).toBeDefined();
    const barbs = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'trait');
    expect(barbs.length).toBeGreaterThan(0);
    expect(barbs.every((e) => e.tick >= (firstCast?.tick ?? 0))).toBe(true);
  });

  it('Harpooner: a bleeding enemy that dies gives him mana, whoever killed it', () => {
    expect(units.harpooner?.passive?.triggers?.[0]).toMatchObject({
      trigger: 'onEnemyDeath',
      targetHas: 'bleed',
    });
  });
});
