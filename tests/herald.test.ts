import { describe, expect, it } from 'vitest';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';
import type { BattleResult } from '../src/core/battle/types';
import { describe as describeText } from '../src/core/text';
import { battle, eventsOf, setup, uidOf } from './helpers';

/** The 17 lines that left Mystic, by their 1 star unit. */
const LINES = [
  'acolyte',
  'bishop',
  'blood_shaman',
  'bone_priest',
  'briar_crone',
  'dao_initiate',
  'djinn_binder',
  'grand_vizier',
  'gravedigger',
  'hoard_keeper',
  'moon_priestess',
  'reader',
  'ringmaster',
  'sand_novice',
  'signifer',
  'silvered_sister',
  'sun_priestess',
];

const calls = (r: BattleResult) => eventsOf(r, 'statusApplied').filter((e) => e.status === 'called');
const spent = (r: BattleResult) => eventsOf(r, 'statusEnded').filter((e) => e.status === 'called');
/** Far from the enemy, so nothing disturbs them: a caster that casts, Heralds that count, a striker. */
const team = (...heralds: string[]) =>
  battle(
    [setup('t_striker', 3, 5), setup('t_zapper', 4, 5), ...heralds.map((h, i) => setup(h, i * 2, 0))],
    [setup('t_dummy', 3, 6)],
  );

describe('Herald (spec 0169)', () => {
  it('is the class of the 17 support lines, at every star, and of no other', () => {
    const heralds = Object.values(contentDb.units).filter((u) => u.class === 'herald');
    expect(
      heralds
        .filter((u) => u.stars === 1)
        .map((u) => u.id)
        .sort(),
    ).toEqual(LINES);
    expect(heralds).toHaveLength(LINES.length * 3);
  });

  it('one Herald calls nobody', () => {
    expect(calls(team('bishop'))).toEqual([]);
  });

  it('2 Heralds: a cast calls the ally with the most attack damage, and its next hit deals the extra once', () => {
    const r = battle(
      [
        setup('t_striker', 3, 5, { bonus: { flat: { attackDamage: 500 } } }),
        setup('t_zapper', 4, 5),
        setup('bishop', 0, 0),
        setup('acolyte', 7, 0),
      ],
      [setup('t_dummy', 3, 6)],
    );
    const striker = uidOf(r, 't_striker');
    expect(calls(r).length).toBeGreaterThan(1);
    expect(new Set(calls(r).map((e) => e.uid))).toEqual(new Set([striker]));
    // One extra hit for each call that was used, never more.
    const extra = eventsOf(r, 'damage').filter((e) => e.source === striker && e.cause !== 'attack');
    expect(extra.length).toBeGreaterThan(0);
    expect(extra).toHaveLength(spent(r).filter((e) => e.uid === striker).length);
    for (const e of extra) expect(e.damageType).toBe('physical');
  });

  it('4 Heralds: a Herald also calls the allies near it; another caster does not', () => {
    const near = battle(
      [
        setup('t_striker', 3, 5),
        setup('t_archer', 4, 4),
        setup('bishop', 3, 4),
        setup('acolyte', 0, 0),
        setup('signifer', 7, 0),
        setup('sand_novice', 5, 0),
      ],
      [setup('t_dummy', 3, 6)],
    );
    const bishop = uidOf(near, 'bishop');
    const cast = eventsOf(near, 'abilityCast').find((e) => e.uid === bishop);
    expect(cast).toBeDefined();
    const at = calls(near).filter((e) => e.tick === cast?.tick && e.source === bishop);
    expect(at.map((e) => e.uid)).toEqual(
      expect.arrayContaining([uidOf(near, 't_striker'), uidOf(near, 't_archer')]),
    );

    const zapper = battle(
      [
        setup('t_zapper', 3, 5),
        setup('t_archer', 4, 4),
        ...['bishop', 'acolyte', 'signifer', 'sand_novice'].map((h, i) => setup(h, i * 2, 0)),
      ],
      [setup('t_dummy', 3, 6)],
    );
    const z = uidOf(zapper, 't_zapper');
    const byTick = new Map<number, number>();
    for (const e of calls(zapper).filter((c) => c.source === z))
      byTick.set(e.tick, (byTick.get(e.tick) ?? 0) + 1);
    expect(byTick.size).toBeGreaterThan(0);
    expect(Math.max(...byTick.values())).toBe(1);
  });

  it('never heals, shields or gives mana', () => {
    expect(JSON.stringify(contentDb.traits.herald)).not.toMatch(/"(heal|shield|gainMana)"/);
  });

  it('says what the call is worth from the data', () => {
    const [two, four] = contentDb.traits.herald!.thresholds;
    expect(
      describeText(two!.description, two!, 'triggers', { level: 1, ailments: config.ailments }),
    ).toContain('160%');
    expect(
      describeText(four!.description, four!, 'triggers', { level: 1, ailments: config.ailments }),
    ).toContain('within 2 cells');
  });
});
