import { describe, expect, it } from 'vitest';
import { isCaster } from '../src/core/units';
import { units } from '../src/content/units';
import { battle, eventsOf, setup, uidOf } from './helpers';

/** Spec 0054: what a basic attack deals. Mystics attack with magic, a few units with pure damage. */
const noMana = { bonus: { flat: { maxMana: 100000 } } };

const attackTypes = (id: string): Set<string> => {
  const r = battle(
    [setup(id, 3, 6, noMana)],
    [setup('t_dummy', 3, 4, { bonus: { flat: { moveSpeed: -100 } } })],
  );
  const me = uidOf(r, id);
  return new Set(
    eventsOf(r, 'damage')
      .filter((d) => d.source === me && d.cause === 'attack')
      .map((d) => d.damageType),
  );
};

describe('attack damage types', () => {
  it('every Mystic and Herald attacks with magic unless its file says otherwise; everyone else is physical by default', () => {
    for (const u of Object.values(units)) {
      if (u.attackDamageType === 'true') continue;
      expect(u.attackDamageType, u.id).toBe(isCaster(u) ? 'magic' : 'physical');
    }
  });

  it('the Shade line and the Dao Master deal pure damage', () => {
    const pure = Object.values(units)
      .filter((u) => u.attackDamageType === 'true')
      .map((u) => u.id)
      .sort();
    expect(pure).toEqual(['banshee', 'dao_master', 'keening_queen', 'shade']);
  });

  it('the battle uses it: a Mystic hits with magic, a Blade physical, the Shade pure', () => {
    expect(attackTypes('rune_carver')).toEqual(new Set(['magic']));
    expect(attackTypes('genin')).toEqual(new Set(['physical']));
    expect(attackTypes('shade')).toEqual(new Set(['true']));
  });

  it('pure damage ignores armor and magic resist', () => {
    const hit = (bonus: Record<string, number>): number => {
      const r = battle(
        [setup('shade', 3, 6, noMana)],
        [setup('t_dummy', 3, 5, { bonus: { flat: { moveSpeed: -100, ...bonus } } })],
      );
      const me = uidOf(r, 'shade');
      return eventsOf(r, 'damage').find((d) => d.source === me && d.cause === 'attack')!.amount;
    };
    expect(hit({ armor: 200, magicResist: 200 })).toBe(hit({}));
  });
});
