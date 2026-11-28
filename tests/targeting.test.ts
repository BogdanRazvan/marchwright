import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import type { AbilityDef, UnitDef } from '../src/core/defs';
import { battle, eventsOf, setup, testDb, uidOf } from './helpers';

/**
 * Re-picking a target (spec 0003): a unit keeps its target until it dies, leaves reach or can't be
 * attacked. These enemies act late (they fill their mana from the blows they take), so the striker
 * has picked them before they hide or shove it away.
 */
const ability = (id: string, effect: AbilityDef['steps'][number]['effects'][number]): AbilityDef => ({
  id,
  name: id,
  description: 'Test.',
  steps: [{ target: id === 't_late_hide' ? { kind: 'self' } : { kind: 'currentTarget' }, effects: [effect] }],
});
const late = (id: string): UnitDef => ({
  ...testDb.units.t_dummy!,
  id,
  name: id,
  ability: id,
  stats: { maxHp: 3000, attackDamage: 0, attackSpeed: 1, range: 1, armor: 0, maxMana: 4, startingMana: 0 },
});
const abilities = [
  ability('t_late_hide', { type: 'stealth', durationSec: 4 }),
  ability('t_late_push', { type: 'knockback', cells: 2 }),
];
const c = createGameCtx({
  ...testDb,
  units: { ...testDb.units, t_late_hide: late('t_late_hide'), t_late_push: late('t_late_push') },
  abilities: { ...testDb.abilities, ...Object.fromEntries(abilities.map((a) => [a.id, a])) },
});

const attacks = (r: ReturnType<typeof battle>, uid: number) =>
  eventsOf(r, 'attack').filter((a) => a.uid === uid);

/** First seed in 1..30 where the striker's first attack goes to the unit with this def. */
function seedWhereFirstTargetIs(def: string, lineup: (seed: number) => ReturnType<typeof battle>): number {
  for (let seed = 1; seed <= 30; seed++) {
    const r = lineup(seed);
    if (attacks(r, uidOf(r, 't_striker'))[0]?.target === uidOf(r, def, 'enemy')) return seed;
  }
  throw new Error(`the striker never picked ${def} first`);
}

describe('re-picking a target', () => {
  it('switches when its target turns invisible (stealth), and only then', () => {
    const fight = (seed: number) =>
      battle([setup('t_striker', 3, 5)], [setup('t_late_hide', 3, 4), setup('t_dummy', 4, 4)], seed, c);
    const r = fight(seedWhereFirstTargetIs('t_late_hide', fight));
    const me = uidOf(r, 't_striker');
    const hider = uidOf(r, 't_late_hide', 'enemy');
    const hid = eventsOf(r, 'statusApplied').find((s) => s.uid === hider && s.status === 'stealth');
    expect(hid).toBeDefined();
    const mine = attacks(r, me);
    // Every attack before the hider vanished went to it; the first one after went elsewhere.
    expect(mine.filter((a) => a.tick < hid!.tick).every((a) => a.target === hider)).toBe(true);
    const after = mine.find((a) => a.tick > hid!.tick);
    expect(after?.target).not.toBe(hider);
  });

  it('switches when its target leaves reach (shoved away), and only then', () => {
    // The pusher shoves the striker two cells back, next to the dummy.
    const fight = (seed: number) =>
      battle([setup('t_striker', 3, 5)], [setup('t_late_push', 3, 4), setup('t_dummy', 4, 7)], seed, c);
    const r = fight(seedWhereFirstTargetIs('t_late_push', fight));
    const me = uidOf(r, 't_striker');
    const pusher = uidOf(r, 't_late_push', 'enemy');
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const shoved = eventsOf(r, 'unitMoved').find((m) => m.uid === me && m.forced === true);
    expect(shoved).toBeDefined();
    const mine = attacks(r, me);
    expect(mine.filter((a) => a.tick < shoved!.tick).every((a) => a.target === pusher)).toBe(true);
    expect(mine.find((a) => a.tick > shoved!.tick)?.target).toBe(dummy);
  });
});
