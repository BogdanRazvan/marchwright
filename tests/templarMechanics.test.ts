import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import type { AbilityDef, PassiveDef, UnitDef } from '../src/core/defs';
import type { EffectStep } from '../src/core/effects/types';
import { battle, eventsOf, setup, testDb, uidOf } from './helpers';

/** Mechanics added for the templar rework (spec 0004), each on a minimal test unit. */
const noop: AbilityDef = {
  id: 'm_noop',
  name: 'None',
  description: 'Nothing.',
  steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
};
const ab = (id: string, steps: EffectStep[]): AbilityDef => ({ id, name: id, description: 'Test.', steps });
const unit = (
  id: string,
  stats: Partial<UnitDef['stats']> = {},
  extra: Partial<UnitDef> = {},
  ability: AbilityDef = noop,
): UnitDef => ({
  ...testDb.units.t_striker!,
  id,
  name: id,
  ability: ability.id,
  stats: { maxHp: 2000, attackDamage: 50, attackSpeed: 1, range: 1, armor: 0, maxMana: 0, ...stats },
  ...extra,
});
const passive = (triggers: PassiveDef['triggers']): PassiveDef => ({
  id: 'p',
  name: 'P',
  role: 'Test.',
  description: 'Test.',
  ...(triggers ? { triggers } : {}),
});

const abilities: AbilityDef[] = [
  noop,
  // Casts at once (full mana): a shield that bursts around its caster when broken.
  ab('m_burst', [
    {
      target: { kind: 'self' },
      effects: [
        {
          type: 'shield',
          amount: { flat: 120 },
          onBreak: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [{ type: 'damage', damageType: 'true', amount: { flat: 77 } }],
            },
          ],
        },
      ],
    },
  ]),
  ab('m_rowheal', [
    {
      target: { kind: 'row', team: 'allies', max: 3 },
      effects: [{ type: 'heal', amount: { flat: 300, split: true } }],
    },
  ]),
  ab('m_slam', [
    { target: { kind: 'currentTarget' }, effects: [{ type: 'knockback', cells: 3, stunIfBlocked: 1 }] },
  ]),
  ab('m_cleave', [
    {
      target: {
        kind: 'area',
        center: 'currentTarget',
        radius: 2,
        team: 'enemies',
        includeCenter: false,
        max: 1,
      },
      effects: [{ type: 'damage', damageType: 'true', amount: { flat: 33 } }],
    },
  ]),
  ab('m_shortrow', [
    {
      target: { kind: 'row', team: 'allies', maxDistance: 1, max: 3 },
      effects: [{ type: 'heal', amount: { flat: 300, split: true } }],
    },
  ]),
  ab('m_fizzle', [
    {
      target: { kind: 'self' },
      effects: [
        {
          type: 'shield',
          amount: { flat: 50 },
          durationSec: 0.5,
          onBreak: [
            {
              target: { kind: 'area', center: 'self', radius: 3, team: 'enemies' },
              effects: [{ type: 'damage', damageType: 'true', amount: { flat: 77 } }],
            },
          ],
        },
      ],
    },
  ]),
  ab('m_taunt', [
    {
      target: { kind: 'area', center: 'self', radius: 8, team: 'enemies' },
      effects: [{ type: 'taunt', durationSec: 5 }],
    },
  ]),
  ab('m_mend', [
    {
      target: { kind: 'self' },
      effects: [{ type: 'hot', id: 'mend', hps: { flat: 40 }, durationSec: 3 }],
    },
  ]),
];
const A = (id: string): AbilityDef => abilities.find((a) => a.id === id)!;
const units: UnitDef[] = [
  // An aura: armor to orthogonal allies every half second.
  unit(
    'm_aura',
    { attackDamage: 0, moveSpeed: 0 },
    {
      passive: passive([
        {
          trigger: 'onInterval',
          intervalSec: 0.5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
                includeCenter: false,
                shape: 'cross',
              },
              effects: [
                {
                  type: 'buff',
                  buff: { id: 'ward', durationSec: 1, stacking: 'refresh', stats: { flat: { armor: 20 } } },
                },
              ],
            },
          ],
        },
      ]),
    },
  ),
  unit('m_burst', { maxMana: 10, startingMana: 10, attackDamage: 0 }, {}, A('m_burst')),
  unit('m_rowheal', { maxMana: 10, startingMana: 10, attackDamage: 0, range: 8 }, {}, A('m_rowheal')),
  unit('m_slam', { maxMana: 10, startingMana: 10 }, {}, A('m_slam')),
  unit('m_mend', { maxMana: 10, startingMana: 10, attackDamage: 0 }, {}, A('m_mend')),
  // Blocks the first 3 basic attacks it takes.
  unit(
    'm_blocker',
    { attackDamage: 0 },
    {
      passive: passive([
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'block', attacks: 3 }] }],
        },
      ]),
    },
  ),
  // Stuns the first melee attacker that hurts it.
  unit(
    'm_skittish',
    { attackDamage: 0, range: 4 },
    {
      passive: passive([
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          fromMelee: true,
          oncePerBattle: true,
          steps: [{ target: { kind: 'eventSource' }, effects: [{ type: 'stun', durationSec: 2 }] }],
        },
      ]),
    },
  ),
  // Stacking burn on every hit, up to 3 stacks.
  unit(
    'm_burner',
    { attackDamage: 1 },
    {
      passive: passive([
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'dot',
                  id: 'burn',
                  dps: { flat: 10 },
                  durationSec: 5,
                  damageType: 'magic',
                  stacks: true,
                  maxStacks: 3,
                },
              ],
            },
          ],
        },
      ]),
    },
  ),
  unit('m_stoic', { attackDamage: 0, damageTakenFromOthers: 0.4 }),
  unit('m_far', { range: 8 }, { targeting: 'farthestInReach' }),
  unit('m_hunter', { moveSpeed: 3 }, { targeting: 'rangedFirst' }),
  unit('m_healer', { range: 6, attackDamage: 80 }, { targeting: 'allies' }),
  unit('m_archer', { range: 4, attackDamage: 0 }),
  // Stands still and never hits back: a sturdy ally to protect or heal.
  unit('m_post', { attackDamage: 0, moveSpeed: 0 }),
  unit('m_cleave', { maxMana: 10, startingMana: 10, attackDamage: 0 }, {}, A('m_cleave')),
  unit(
    'm_shortrow',
    { maxMana: 10, startingMana: 0, manaRegen: 4, attackDamage: 0, moveSpeed: 0 },
    {},
    A('m_shortrow'),
  ),
  unit('m_fizzle', { maxMana: 10, startingMana: 10, attackDamage: 0, moveSpeed: 0 }, {}, A('m_fizzle')),
  unit('m_taunt', { maxMana: 10, startingMana: 10, attackDamage: 0 }, {}, A('m_taunt')),
];
const c = createGameCtx({
  ...testDb,
  units: { ...testDb.units, ...Object.fromEntries(units.map((u) => [u.id, u])) },
  abilities: { ...testDb.abilities, ...Object.fromEntries(abilities.map((a) => [a.id, a])) },
});
const run = (p: Parameters<typeof battle>[0], e: Parameters<typeof battle>[1], seed = 1) =>
  battle(p, e, seed, c);

describe('templar mechanics', () => {
  it('cross areas reach the four side cells only', () => {
    const r = run(
      [setup('m_aura', 3, 5), setup('m_post', 3, 6), setup('m_post', 4, 6)],
      [setup('t_dummy', 3, 1)],
    );
    const side = eventsOf(r, 'unitSpawned').find(
      (s) => s.team === 'player' && s.cell.x === 3 && s.cell.y === 6,
    )!.uid;
    const corner = eventsOf(r, 'unitSpawned').find((s) => s.team === 'player' && s.cell.x === 4)!.uid;
    const warded = new Set(
      eventsOf(r, 'statusApplied')
        .filter((s) => s.status === 'ward')
        .map((s) => s.uid),
    );
    expect(warded.has(side)).toBe(true);
    expect(warded.has(corner)).toBe(false);
  });

  it('a shield that breaks bursts around its caster', () => {
    const r = run([setup('m_burst', 3, 5)], [setup('t_striker', 3, 4), setup('t_striker', 2, 4)]);
    const me = uidOf(r, 'm_burst');
    const burst = eventsOf(r, 'damage').filter((d) => d.source === me && d.absorbed + d.amount > 0);
    expect(burst.length).toBeGreaterThanOrEqual(2);
    expect(burst.every((d) => d.cause === 'ability')).toBe(true);
  });

  it('blocks the first three basic attacks, then takes damage', () => {
    const r = run([setup('m_blocker', 3, 5)], [setup('t_striker', 3, 4)]);
    const hits = eventsOf(r, 'damage').filter(
      (d) => d.target === uidOf(r, 'm_blocker') && d.cause === 'attack',
    );
    expect(hits.slice(0, 3).every((d) => d.amount === 0 && d.absorbed === 0 && d.blocked)).toBe(true);
    expect(hits[3]?.amount).toBeGreaterThan(0);
    // Shown as a status while blocks remain.
    const me = uidOf(r, 'm_blocker');
    expect(eventsOf(r, 'statusApplied').some((x) => x.uid === me && x.status === 'block')).toBe(true);
    const ended = eventsOf(r, 'statusEnded').find((x) => x.uid === me && x.status === 'block');
    expect(ended?.tick).toBe(hits[2]?.tick);
  });

  it('reacts only to melee attackers', () => {
    const melee = run([setup('m_skittish', 3, 5)], [setup('t_striker', 3, 4)]);
    expect(eventsOf(melee, 'statusApplied').some((s) => s.status === 'stun')).toBe(true);
    const ranged = run([setup('m_skittish', 3, 6)], [setup('t_archer', 3, 3)]);
    expect(eventsOf(ranged, 'statusApplied').some((s) => s.status === 'stun')).toBe(false);
  });

  it('stuns instead when a knockback has nowhere to go', () => {
    // The target stands at the board edge, straight behind it is off the board.
    const r = run([setup('m_slam', 3, 1)], [setup('t_dummy', 3, 0)]);
    expect(eventsOf(r, 'unitMoved').some((m) => m.forced)).toBe(false);
    expect(eventsOf(r, 'statusApplied').some((s) => s.status === 'stun')).toBe(true);
  });

  it('heals over time', () => {
    const r = run([setup('m_mend', 3, 5)], [setup('t_striker', 3, 4)]);
    const heals = eventsOf(r, 'heal').filter((h) => h.target === uidOf(r, 'm_mend'));
    expect(heals.length).toBeGreaterThan(2);
  });

  it('stacks a dot per hit, up to its cap', () => {
    const r = run([setup('m_burner', 3, 5)], [setup('t_dummy', 3, 4)]);
    const ticks = eventsOf(r, 'damage').filter((d) => d.cause === 'dot');
    const amounts = ticks.map((d) => d.amount);
    expect(Math.max(...amounts)).toBeGreaterThan(Math.min(...amounts));
    // Capped at three stacks of 10 per second, in half-second pulses (before magic resist).
    expect(Math.max(...amounts)).toBeLessThanOrEqual(15);
  });

  it('splits a row heal between the allies in the most hurt unit’s row', () => {
    // The healer fills its mana slowly, so it casts once a post in row 5 is hurt.
    const r = battle(
      [setup('m_rowheal', 0, 7), setup('m_post', 2, 5), setup('m_post', 4, 5)],
      [setup('t_striker', 3, 4)],
      1,
      createGameCtx({
        ...c.content.db,
        units: {
          ...c.content.db.units,
          m_rowheal: {
            ...c.content.db.units.m_rowheal!,
            stats: { ...c.content.db.units.m_rowheal!.stats, startingMana: 0, manaRegen: 4 },
          },
        },
      }),
    );
    // Before overtime, which hurts everyone (the healer too, alone in its row).
    const heals = eventsOf(r, 'heal').filter((h) => h.source === uidOf(r, 'm_rowheal') && h.tick < 20 * 20);
    expect(heals.length).toBeGreaterThan(0);
    // Two allies share 300: neither gets more than 150.
    for (const h of heals) expect(h.amount).toBeLessThanOrEqual(150);
  });

  it('takes less damage from anyone but its own target', () => {
    const r = run([setup('m_stoic', 3, 5)], [setup('t_striker', 3, 4), setup('t_striker', 2, 4)]);
    const me = uidOf(r, 'm_stoic');
    const hits = eventsOf(r, 'damage').filter((d) => d.target === me && d.cause === 'attack' && d.amount > 0);
    const target = eventsOf(r, 'attack').find((a) => a.uid === me)?.target;
    const fromTarget = hits.filter((d) => d.source === target).map((d) => d.amount);
    const fromOther = hits.filter((d) => d.source !== target).map((d) => d.amount);
    expect(fromTarget.length && fromOther.length).toBeTruthy();
    expect(Math.max(...fromOther)).toBeLessThan(Math.min(...fromTarget));
  });

  it('attacks the farthest enemy in reach', () => {
    const r = run([setup('m_far', 3, 7)], [setup('t_dummy', 3, 5), setup('t_dummy', 3, 0)]);
    const far = eventsOf(r, 'unitSpawned').find((s) => s.team === 'enemy' && s.cell.y === 0)!.uid;
    expect(eventsOf(r, 'attack').find((a) => a.uid === uidOf(r, 'm_far'))?.target).toBe(far);
  });

  it('hunts the nearest ranged enemy first', () => {
    const r = run([setup('m_hunter', 3, 5)], [setup('t_dummy', 3, 4), setup('m_archer', 6, 1)]);
    const archer = uidOf(r, 'm_archer', 'enemy');
    expect(eventsOf(r, 'attack').find((a) => a.uid === uidOf(r, 'm_hunter'))?.target).toBe(archer);
  });

  it('a healer heals allies with its attacks and never strikes enemies', () => {
    const r = run([setup('m_healer', 3, 7), setup('m_post', 3, 5)], [setup('t_striker', 3, 4)]);
    const me = uidOf(r, 'm_healer');
    const mine = eventsOf(r, 'attack').filter((a) => a.uid === me);
    const enemy = uidOf(r, 't_striker', 'enemy');
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((a) => a.target !== enemy)).toBe(true);
    expect(eventsOf(r, 'heal').some((h) => h.source === me)).toBe(true);
    expect(eventsOf(r, 'damage').some((d) => d.source === me)).toBe(false);
  });

  it('a capped area takes the nearest first', () => {
    const r = run(
      [setup('m_cleave', 3, 5)],
      [setup('m_post', 3, 4), setup('m_post', 3, 3), setup('m_post', 3, 2)],
    );
    const near = eventsOf(r, 'unitSpawned').find((x) => x.team === 'enemy' && x.cell.y === 3)!.uid;
    // Before overtime starts thinning the posts out.
    const hit = eventsOf(r, 'damage').filter(
      (d) => d.source === uidOf(r, 'm_cleave') && d.cause === 'ability' && d.tick < 400,
    );
    // Its target is the adjacent post; of the others within 2 cells, only the nearest is hit.
    expect(hit.length).toBeGreaterThan(0);
    expect(hit.every((d) => d.target === near)).toBe(true);
  });

  it('a row heal with nobody hurt in reach heals no one', () => {
    const r = run([setup('m_shortrow', 0, 7), setup('m_post', 4, 5)], [setup('t_striker', 4, 4)]);
    expect(eventsOf(r, 'heal').some((h) => h.source === uidOf(r, 'm_shortrow') && h.tick < 400)).toBe(false);
  });

  it('a split amount with one target is whole', () => {
    const r = battle(
      [setup('m_rowheal', 0, 7), setup('m_post', 3, 5)],
      [setup('t_striker', 3, 4)],
      1,
      createGameCtx({
        ...c.content.db,
        units: {
          ...c.content.db.units,
          m_rowheal: {
            ...c.content.db.units.m_rowheal!,
            // No attacks (no mana from swinging): it casts once, after the post has lost plenty.
            stats: {
              ...c.content.db.units.m_rowheal!.stats,
              startingMana: 0,
              manaRegen: 0.5,
              range: 1,
              moveSpeed: 0,
            },
          },
        },
      }),
    );
    const heals = eventsOf(r, 'heal').filter((h) => h.source === uidOf(r, 'm_rowheal') && h.tick < 400);
    // The post took far more than 150 by then: a split would cap the heal at 150.
    expect(Math.max(...heals.map((h) => h.amount))).toBeGreaterThan(150);
  });

  it('a shield that simply expires does not burst', () => {
    const r = run([setup('m_fizzle', 3, 7)], [setup('m_post', 3, 5)]);
    expect(
      eventsOf(r, 'damage').some((d) => d.source === uidOf(r, 'm_fizzle') && d.cause === 'ability'),
    ).toBe(false);
  });

  it('a ranged hit does not use up a melee-only once-per-battle reaction', () => {
    // The archer's shot lands first; the striker has to walk in before it hits.
    const r = run([setup('m_skittish', 3, 6)], [setup('t_archer', 3, 2), setup('t_striker', 0, 3)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    const archerHit = eventsOf(r, 'damage').find((d) => d.source === uidOf(r, 't_archer', 'enemy'));
    const stun = eventsOf(r, 'statusApplied').find((x) => x.status === 'stun');
    expect(stun?.uid).toBe(striker);
    expect(archerHit).toBeDefined();
    expect(archerHit!.tick).toBeLessThan(stun!.tick);
  });

  it('a knockback that lands does not stun', () => {
    const r = run([setup('m_slam', 3, 5)], [setup('t_dummy', 3, 4)]);
    expect(eventsOf(r, 'unitMoved').some((m) => m.forced)).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((x) => x.status === 'stun')).toBe(false);
  });

  it('a healer ignores taunts and heals the hurt ally first', () => {
    const r = run(
      [setup('m_healer', 3, 7), setup('m_post', 2, 5), setup('m_post', 5, 5)],
      [setup('m_taunt', 2, 3), setup('t_striker', 2, 4)],
    );
    const me = uidOf(r, 'm_healer');
    expect(eventsOf(r, 'statusApplied').some((x) => x.uid === me && x.status === 'taunt')).toBe(true);
    expect(eventsOf(r, 'damage').some((d) => d.source === me)).toBe(false);
    // The striker works on the post next to it; once that one is hurt, the healer turns to it.
    const hurt = eventsOf(r, 'damage').find((d) => d.source === uidOf(r, 't_striker', 'enemy'))!;
    const later = eventsOf(r, 'attack').filter(
      (a) => a.uid === me && a.tick > hurt.tick + 20 && a.tick < 400,
    );
    expect(later.length).toBeGreaterThan(0);
    expect(later.every((a) => a.target === hurt.target)).toBe(true);
  });

  it('a ranged hunter fights whoever blocks the way when its prey cannot be reached', () => {
    const wall = [0, 1, 2, 3, 4, 5, 6, 7].map((x) => setup('m_post', x, 2));
    const r = run([setup('m_hunter', 3, 5)], [setup('m_archer', 3, 0), ...wall]);
    const me = uidOf(r, 'm_hunter');
    const archer = uidOf(r, 'm_archer', 'enemy');
    // While the wall stands (no post has fallen yet).
    const breach = eventsOf(r, 'unitDied')[0]?.tick ?? Infinity;
    const mine = eventsOf(r, 'attack').filter((a) => a.uid === me && a.tick < breach);
    expect(mine.length).toBeGreaterThan(3);
    expect(mine.every((a) => a.target !== archer)).toBe(true);
  });

  it('breaks ties for the farthest enemy at random, by seed', () => {
    const firsts = new Set<number>();
    for (let seed = 1; seed <= 12; seed++) {
      const r = run([setup('m_far', 3, 7)], [setup('m_post', 1, 0), setup('m_post', 5, 0)], seed);
      firsts.add(eventsOf(r, 'attack').find((a) => a.uid === uidOf(r, 'm_far'))!.target);
    }
    expect(firsts.size).toBe(2);
  });
});
