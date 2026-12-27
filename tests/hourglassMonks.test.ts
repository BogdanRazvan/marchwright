import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Hourglass Monks (spec 0125): the rewind, the sure shot, and each line's skill and passive, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: a member that only stands there. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Never casts, never hits, gains mana every second: to watch its mana go back. */
const filling = {
  bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000, manaRegen: 20 } },
};
/** Fights, never casts: to see a passive alone. */
const noCast = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
/** Casts at once and often: to see a skill. */
const caster = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 200 } } };
/** An enemy that kills a common tank in a few blows. */
const killer = { bonus: { flat: { moveSpeed: -100, attackDamage: 400, maxHp: 100000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2, extra = still) => setup('t_dummy', x, y, extra);
const level = (ids: string[]) =>
  teamTraits(ctx.content, ids).find((t) => t.trait === 'hourglass')?.level ?? -1;
const tps = ctx.config.battle.ticksPerSecond;
const hits = (r: BattleResult, from: number, to?: number) =>
  eventsOf(r, 'damage').filter((d) => d.source === from && (to === undefined || d.target === to));
const statuses = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === status);
const SIX = [
  'clock_knight',
  'chronicler',
  'sand_novice',
  'moth_of_hours',
  'sundial_keeper',
  'child_of_yesterday',
];
const trait = ctx.content.db.traits.hourglass!.thresholds;
/** The Clock Knight in front of a killer, the other members far back and idle. */
const rewindTeam = (n: number, rest = quiet) => [
  setup('clock_knight', 3, 3, noCast),
  ...SIX.slice(1, n).map((id, i) => setup(id, i, 7, i === 0 ? filling : rest)),
];

describe('the Hourglass Monks trait', () => {
  it('works from two members, again from four and six', () => {
    expect(level(SIX.slice(0, 1))).toBe(-1);
    expect(level(SIX.slice(0, 2))).toBe(0);
    expect(level(SIX.slice(0, 4))).toBe(1);
    expect(level(SIX)).toBe(2);
    expect(trait.map((t) => t.rewind)).toEqual([{ sec: 3 }, { sec: 4 }, { sec: 8, enemyMana: true }]);
  });

  it('a member that would die goes back instead, once a fight, and every member goes back with him', () => {
    const r = fight(rewindTeam(2), [setup('t_striker', 3, 2, killer)]);
    const knight = uidOf(r, 'clock_knight');
    const chron = uidOf(r, 'chronicler');
    const back = eventsOf(r, 'unitRevived').filter((e) => e.uid === knight);
    expect(back).toHaveLength(1);
    const at = back[0]!.tick;
    expect(back[0]!.hp).toBeGreaterThan(0);
    // Both members show the rewind; the chronicler's mana went back to what it held a few seconds before.
    expect(statuses(r, knight, 'rewind').map((s) => s.tick)).toEqual([at]);
    expect(statuses(r, chron, 'rewind').map((s) => s.tick)).toEqual([at]);
    const before = eventsOf(r, 'mana')
      .filter((m) => m.uid === chron && m.tick < at)
      .at(-1)!;
    const then = eventsOf(r, 'mana').find((m) => m.uid === chron && m.tick === at)!;
    expect(then.mana).toBeLessThan(before.mana);
    // The second fall is for real.
    expect(eventsOf(r, 'unitDied').some((e) => e.uid === knight && e.tick > at)).toBe(true);
  });

  it('does nothing for a lone member', () => {
    const r = fight([setup('clock_knight', 3, 3, noCast)], [setup('t_striker', 3, 2, killer)]);
    expect(eventsOf(r, 'unitRevived')).toHaveLength(0);
    expect(eventsOf(r, 'unitDied').some((e) => e.uid === uidOf(r, 'clock_knight'))).toBe(true);
  });

  it('at six, the enemies lose the mana they gained since', () => {
    const enemies = [
      setup('t_striker', 3, 2, killer),
      setup('t_dummy', 6, 0, { bonus: { flat: { moveSpeed: -100, maxMana: 100000, manaRegen: 20 } } }),
    ];
    const drop = (r: BattleResult) => {
      const at = eventsOf(r, 'unitRevived')[0]!.tick;
      const foe = uidOf(r, 't_dummy', 'enemy');
      const mana = eventsOf(r, 'mana').filter((m) => m.uid === foe);
      const before = mana.filter((m) => m.tick < at).at(-1)!.mana;
      const then = mana.filter((m) => m.tick === at).at(-1)!.mana;
      return then < before;
    };
    expect(drop(fight(rewindTeam(6), enemies))).toBe(true);
    expect(drop(fight(rewindTeam(4), enemies))).toBe(false);
  });
});

describe('the Hourglass Monks lines', () => {
  it('Clock Knight: holds the enemies next to him, and strikes hard on the hour', () => {
    const r = fight([setup('clock_knight', 3, 3, caster)], [dummy(3, 2), dummy(4, 2)]);
    const knight = uidOf(r, 'clock_knight');
    for (const d of eventsOf(r, 'unitSpawned').filter((s) => s.team === 'enemy'))
      expect(statuses(r, d.uid, 'taunt').some((s) => s.source === knight)).toBe(true);
    const plain = fight([setup('clock_knight', 3, 3, noCast)], [dummy(3, 2)]);
    const k = uidOf(plain, 'clock_knight');
    const blows = hits(plain, k).filter((h) => h.tick === 12 * tps);
    expect(blows.some((h) => h.amount >= 3 * 52 - 1)).toBe(true);
  });

  it('Chronicler: shoots the enemy with the most mana and drains it; his shots are never dodged', () => {
    const full = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, startingMana: 500 } } };
    const r = fight([setup('chronicler', 3, 5, caster)], [dummy(2, 2), setup('t_dummy', 5, 2, full)]);
    const ch = uidOf(r, 'chronicler');
    const rich = eventsOf(r, 'unitSpawned').filter((s) => s.team === 'enemy')[1]!.uid;
    expect(hits(r, ch, rich).some((h) => h.cause === 'ability')).toBe(true);
    expect(eventsOf(r, 'mana').some((m) => m.uid === rich && m.mana < 500)).toBe(true);
    // A target that dodges everything: the Chronicler still lands, a plain archer never does.
    const slippery = { bonus: { flat: { moveSpeed: -100, dodgeChance: 1 } } };
    const sure = fight([setup('chronicler', 3, 5, noCast)], [setup('t_dummy', 3, 2, slippery)]);
    expect(
      hits(sure, uidOf(sure, 'chronicler')).filter((h) => h.cause === 'attack' && h.amount > 0).length,
    ).toBeGreaterThan(0);
    expect(eventsOf(sure, 'dodge')).toHaveLength(0);
    const plain = fight([setup('t_archer', 3, 5, still)], [setup('t_dummy', 3, 2, slippery)]);
    expect(eventsOf(plain, 'dodge').length).toBeGreaterThan(0);
    // Every third shot lands again a second later.
    expect(eventsOf(sure, 'strikeMarked').some((s) => s.uid === uidOf(sure, 'chronicler'))).toBe(true);
  });

  it('Sand Novice: quickens herself and her allies; lends the time of the hardest hitting enemy', () => {
    const r = fight([setup('sand_novice', 3, 5, caster), setup('clock_knight', 3, 4, quiet)], [dummy(3, 1)]);
    expect(statuses(r, uidOf(r, 'sand_novice'), 'quicken').length).toBeGreaterThan(0);
    expect(statuses(r, uidOf(r, 'clock_knight'), 'quicken').length).toBeGreaterThan(0);
    const strong = { bonus: { flat: { moveSpeed: -100, attackDamage: 200 } } };
    const tough = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
    const lent = fight(
      [setup('sand_novice', 3, 6, noCast), setup('t_striker', 3, 3, strong)],
      [dummy(3, 2), setup('t_striker', 4, 2, tough)],
    );
    const taken = eventsOf(lent, 'statusApplied').find((e) => e.status === 'time_taken')!;
    expect(taken.uid).toBe(uidOf(lent, 't_striker', 'enemy'));
    expect(statuses(lent, uidOf(lent, 't_striker'), 'time_lent').length).toBeGreaterThan(0);
  });

  it('Moth of Hours: slows time around its target; strikes again between seconds', () => {
    const r = fight([setup('moth_of_hours', 3, 3, caster)], [dummy(3, 2)]);
    expect(statuses(r, uidOf(r, 't_dummy', 'enemy'), 'slowed_time').length).toBeGreaterThan(0);
    const plain = fight([setup('moth_of_hours', 3, 3, noCast)], [dummy(3, 2)]);
    const moth = uidOf(plain, 'moth_of_hours');
    const ticks = hits(plain, moth)
      .filter((h) => h.cause === 'attack')
      .map((h) => h.tick);
    // The extra blow lands right after the hit, a tick later.
    expect(ticks.some((t, i) => i > 0 && t - ticks[i - 1]! <= 1)).toBe(true);
  });

  it('Sundial Keeper: a beam of sun turns around him; at noon the sun strikes a row', () => {
    const r = fight([setup('sundial_keeper', 3, 5, caster)], [dummy(3, 3), dummy(5, 5), dummy(1, 6)]);
    const sk = uidOf(r, 'sundial_keeper');
    const struck = new Set(
      hits(r, sk)
        .filter((h) => h.cause === 'ability')
        .map((h) => h.target),
    );
    expect(struck.size).toBe(3);
    const plain = fight([setup('sundial_keeper', 3, 5, noCast)], [dummy(2, 2), dummy(3, 2), dummy(4, 2)]);
    const s2 = uidOf(plain, 'sundial_keeper');
    const noon = new Set(
      hits(plain, s2)
        .filter((h) => h.tick === 12 * tps)
        .map((h) => h.target),
    );
    expect(noon.size).toBe(3);
  });

  it('Child of Yesterday: calls his past self, ages with each cast; the past self strikes twice', () => {
    const r = fight([setup('child_of_yesterday', 3, 5, caster)], [dummy(3, 1)]);
    const child = uidOf(r, 'child_of_yesterday');
    expect(eventsOf(r, 'unitSpawned').filter((s) => s.def === 'yesterdays_self')).toHaveLength(1);
    const aged = statuses(r, child, 'aged');
    expect(aged.length).toBeGreaterThan(0);
    expect(Math.max(...aged.map((s) => s.stacks ?? 1))).toBe(3);
    const past = uidOf(r, 'yesterdays_self');
    const ticks = hits(r, past)
      .filter((h) => h.cause === 'attack')
      .map((h) => h.tick);
    // The extra blow lands right after the hit, a tick later.
    expect(ticks.some((t, i) => i > 0 && t - ticks[i - 1]! <= 1)).toBe(true);
  });
});

describe('what each star adds (spec 0166)', () => {
  const tough = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
  const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } };
  const enemies = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'enemy')
      .map((s) => s.uid);
  const ended = (r: BattleResult, uid: number, status: string) =>
    eventsOf(r, 'statusEnded').filter((s) => s.uid === uid && s.status === status);
  const hitter = { bonus: { flat: { moveSpeed: -100, attackDamage: 60, maxHp: 100000 } } };

  it('Clock Knight: what he takes waits, then half lands on him and half on the enemies next to him', () => {
    const r = fight([setup('clock_knight', 3, 3, once)], [setup('t_striker', 3, 2, hitter), dummy(4, 2)]);
    const me = uidOf(r, 'clock_knight');
    const from = statuses(r, me, 'held_time')[0]!;
    const at = from.untilTick!;
    const taken = eventsOf(r, 'damage').filter((d) => d.target === me && d.tick >= from.tick && d.tick < at);
    expect(taken.length).toBeGreaterThan(0);
    expect(taken.every((d) => d.amount === 0 && d.absorbed > 0)).toBe(true);
    const held = taken.reduce((n, d) => n + d.absorbed, 0);
    const back = eventsOf(r, 'damage').filter((d) => d.tick === at && d.damageType === 'true');
    const onHim = back.find((d) => d.target === me)!;
    expect(onHim.amount + onHim.absorbed).toBeCloseTo(held / 2, -1);
    const around = back.filter((d) => d.source === me && d.target !== me);
    expect(around.map((d) => d.target).sort()).toEqual(enemies(r).sort());
    expect(statuses(r, enemies(r)[0]!, 'stun')).toHaveLength(0);
  });

  it('Pendulum Knight: half of what was held lands on whoever dealt it, however far, and on nobody else', () => {
    const r = fight([setup('pendulum_knight', 3, 3, once)], [setup('t_archer', 3, 0, hitter), dummy(4, 2)]);
    const [archer, idle] = enemies(r);
    const me = uidOf(r, 'pendulum_knight');
    const at = statuses(r, me, 'held_time')[0]!.untilTick!;
    const back = (uid: number) =>
      eventsOf(r, 'damage').some(
        (d) => d.source === me && d.target === uid && d.tick === at && d.cause === 'ability',
      );
    expect(back(archer!)).toBe(true);
    expect(back(idle!)).toBe(false);
  });

  it('Second Hand: damage to an ally next to him waits too, and lands on him', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 3, once), setup('t_dummy', 4, 3, still)],
        [setup('t_striker', 5, 3, hitter)],
      );
      const ally = uidOf(r, 't_dummy');
      const at = statuses(r, uidOf(r, id), 'held_time')[0]!.untilTick!;
      return eventsOf(r, 'damage').filter((d) => d.target === ally && d.tick < at);
    };
    const waits = run('second_hand');
    expect(waits.length).toBeGreaterThan(0);
    expect(waits.every((d) => d.amount === 0)).toBe(true);
    expect(run('pendulum_knight').some((d) => d.amount > 0)).toBe(true);
  });

  it('Prophet: an enemy that left the marked cell in time is slowed; one still on it is hit', () => {
    const r = fight([setup('prophet', 3, 5, noCast)], [setup('t_dummy', 3, 2, still)]);
    expect(statuses(r, enemies(r)[0]!, 'out_of_step')).toHaveLength(0);
    const runner = { bonus: { flat: { maxHp: 100000, moveSpeed: 1 } } };
    const r2 = fight(
      [
        setup('prophet', 0, 7, {
          bonus: { flat: { moveSpeed: -100, maxMana: 100000, range: 8, attackSpeed: 2 } },
        }),
      ],
      [setup('t_striker', 6, 0, runner)],
    );
    expect(statuses(r2, enemies(r2)[0]!, 'out_of_step').length).toBeGreaterThan(0);
  });

  it('The Foreseer: Foretold lands again on the cell where it hit', () => {
    const r = fight([setup('the_foreseer', 3, 5, once)], [dummy(3, 2, filling)]);
    const me = uidOf(r, 'the_foreseer');
    const skill = hits(r, me, enemies(r)[0]).filter((h) => h.cause === 'ability');
    const first = skill[0]!.tick;
    expect(eventsOf(r, 'strikeMarked').some((s) => s.uid === me && s.tick === first)).toBe(true);
    expect(skill.some((h) => h.tick === first + tps)).toBe(true);
  });

  it('Time Monk: enemies near him lose mana when he casts', () => {
    const full = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, startingMana: 500 } } };
    const run = (id: string) => {
      const r = fight([setup(id, 3, 4, once)], [setup('t_dummy', 3, 2, full), setup('t_dummy', 3, 0, full)]);
      const cast = eventsOf(r, 'abilityCast')[0]!.tick;
      return enemies(r).map((uid) =>
        eventsOf(r, 'mana').some((m) => m.uid === uid && m.tick === cast && m.mana < 500),
      );
    };
    expect(run('time_monk')).toEqual([true, false]);
    expect(run('sand_novice')).toEqual([false, false]);
  });

  it('Abbot of Hours: the most hurt ally gets back the health it had a few seconds ago', () => {
    const r = fight(
      [
        setup('abbot_of_hours', 3, 7, { bonus: { flat: { moveSpeed: -100, manaRegen: 10 } } }),
        setup('t_dummy', 3, 3, still),
      ],
      [setup('t_striker', 3, 2, { bonus: { flat: { moveSpeed: -100, attackDamage: 3000, maxHp: 100000 } } })],
    );
    const ally = uidOf(r, 't_dummy');
    const me = uidOf(r, 'abbot_of_hours');
    const casts = eventsOf(r, 'abilityCast').filter((c) => c.uid === me && c.tick > 5 * tps);
    const heals = eventsOf(r, 'heal').filter((h) => h.source === me && h.target === ally);
    const back = heals.find((h) => casts.some((c) => c.tick === h.tick) && h.tick % (5 * tps) !== 0)!;
    const before = eventsOf(r, 'damage')
      .filter((d) => d.target === ally && d.tick <= back.tick - 2.5 * tps)
      .at(-1)!;
    expect(back.hp).toBeGreaterThanOrEqual(before.hp - 1);
  });

  it('Dusk Moth: every third hit also strikes the slowed enemies next to him', () => {
    const r = fight(
      [setup('dusk_moth', 3, 3, { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 15 } } })],
      [setup('t_dummy', 3, 2, tough), setup('t_dummy', 4, 2, tough)],
    );
    const me = uidOf(r, 'dusk_moth');
    const [a, b] = enemies(r);
    const swings = (uid: number) => hits(r, me, uid).filter((h) => h.cause === 'attack');
    expect(swings(a!).length).toBeGreaterThan(0);
    expect(swings(b!).length).toBeGreaterThan(0);
    // Without the slow, only his target is struck.
    const plain = fight(
      [setup('dusk_moth', 3, 3, noCast)],
      [setup('t_dummy', 3, 2, tough), setup('t_dummy', 4, 2, tough)],
    );
    const p = uidOf(plain, 'dusk_moth');
    expect(enemies(plain).filter((uid) => hits(plain, p, uid).length > 0)).toHaveLength(1);
  });

  it('Last Moment: the target can’t act or be hurt while its time stands still, then takes it all at once', () => {
    const r = fight(
      [setup('last_moment', 3, 3, once), setup('t_archer', 3, 5, still)],
      [setup('t_dummy', 3, 2, tough)],
    );
    const [foe] = enemies(r);
    const from = statuses(r, foe!, 'held_time')[0]!;
    const at = from.untilTick!;
    expect(statuses(r, foe!, 'stun')[0]!.untilTick).toBe(at);
    const taken = eventsOf(r, 'damage').filter((d) => d.target === foe && d.tick > from.tick && d.tick < at);
    expect(taken.length).toBeGreaterThan(0);
    expect(taken.every((d) => d.amount === 0)).toBe(true);
    const all = eventsOf(r, 'damage').find(
      (d) => d.target === foe && d.tick === at && d.damageType === 'true',
    )!;
    expect(all.amount).toBeCloseTo(
      taken.reduce((n, d) => n + d.absorbed, 0),
      -1,
    );
    expect(ended(r, foe!, 'held_time')[0]!.tick).toBe(at);
  });

  const ring = [dummy(3, 3), dummy(5, 5), dummy(3, 7), dummy(1, 5)];
  const passes = (id: string) => {
    const r = fight(
      [
        setup(id, 3, 5, {
          bonus: { flat: { moveSpeed: -100, startingMana: 1000, maxMana: 0, attackDamage: 50 } },
        }),
      ],
      ring,
    );
    const me = uidOf(r, id);
    const turn = eventsOf(r, 'beamsTurned')[0]!;
    const all = hits(r, me).filter((h) => h.cause === 'ability');
    return { r, me, turn, all, foes: enemies(r) };
  };

  it('Sundial Keeper: a beam turns once around him and hits each enemy as it passes', () => {
    const { turn, all, foes } = passes('sundial_keeper');
    const mine = all.filter((h) => h.tick <= turn.untilTick);
    expect(mine.map((h) => h.target).sort()).toEqual([...foes].sort());
    // Clockwise from his target, a quarter turn apart.
    const quarter = (turn.untilTick - turn.tick) / 4;
    expect(mine.map((h) => h.tick - turn.tick)).toEqual([0, 1, 2, 3].map((n) => Math.ceil(n * quarter)));
  });

  it('Noon Priest: two beams, so each enemy is hit twice', () => {
    const { turn, all, foes } = passes('noon_priest');
    const mine = all.filter((h) => h.tick <= turn.untilTick);
    for (const uid of foes) expect(mine.filter((h) => h.target === uid)).toHaveLength(2);
  });

  it('High Noon: the beams then stay on the most hurt enemy', () => {
    const { r, me, turn, all, foes } = passes('high_noon');
    const held = eventsOf(r, 'beamsHeld').find((e) => e.uid === me)!;
    expect(held.tick).toBe(turn.untilTick);
    expect(foes).toContain(held.target);
    const burnt = all.filter((h) => h.tick > held.tick && h.tick <= held.untilTick);
    expect(burnt.length).toBeGreaterThanOrEqual(3);
    expect(burnt.every((h) => h.target === held.target)).toBe(true);
  });

  it('the free strikes of the Dusk Moth don’t count toward the next: a ring of slowed enemies is no runaway', () => {
    const r = fight(
      [setup('dusk_moth', 3, 3, { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 15 } } })],
      [
        [3, 2],
        [4, 2],
        [2, 2],
        [2, 3],
      ].map(([x, y]) => setup('t_dummy', x!, y!, tough)),
    );
    const me = uidOf(r, 'dusk_moth');
    const all = eventsOf(r, 'damage').filter(
      (d) => d.source === me && d.cause === 'attack' && d.tick < 600,
    ).length;
    const own = eventsOf(r, 'attack').filter((a) => a.uid === me && a.tick < 600).length;
    expect(own).toBeGreaterThan(5);
    // At most five free strikes for every third hit of his own.
    expect(all / own).toBeLessThanOrEqual(1 + 5 / 3);
  });

  it('beams at rest hurt nobody who walks up to them', () => {
    const r = fight(
      [
        setup('high_noon', 3, 5, {
          bonus: {
            flat: { moveSpeed: -100, startingMana: 1000, manaRegen: -1000, attackDamage: -10, maxHp: 90000 },
          },
        }),
      ],
      [
        setup('t_dummy', 3, 4, tough),
        setup('t_striker', 3, 0, { bonus: { flat: { maxHp: 100000, moveSpeed: -1.15 } } }),
      ],
    );
    const me = uidOf(r, 'high_noon');
    const turn = eventsOf(r, 'beamsTurned').find((e) => e.uid === me)!;
    const rest = eventsOf(r, 'beamsHeld').find((e) => e.uid === me)!;
    const walker = uidOf(r, 't_striker', 'enemy');
    // It steps into their reach while they rest.
    expect(
      eventsOf(r, 'unitMoved').some(
        (m) => m.uid === walker && m.to.y === 2 && m.tick > rest.tick && m.tick < rest.untilTick,
      ),
    ).toBe(true);
    const reached = hits(r, me, walker).filter(
      (h) => h.cause === 'ability' && h.tick > turn.untilTick && h.tick <= rest.untilTick,
    );
    expect(reached).toEqual([]);
  });

  it('a blow held back passes nothing along a soul chain until it lands', () => {
    const r = fight(
      [
        setup('last_moment', 3, 3, once),
        setup('lich', 3, 7, {
          bonus: { flat: { startingMana: 1000, manaRegen: -1000, moveSpeed: -100, attackDamage: -100000 } },
        }),
        setup('t_archer', 3, 5, still),
      ],
      [setup('t_dummy', 3, 2, tough), setup('t_dummy', 5, 2, tough)],
    );
    const [foe, other] = enemies(r);
    const from = statuses(r, foe!, 'held_time')[0]!;
    const shared = eventsOf(r, 'damage').filter((d) => d.target === other && d.cause === 'chained');
    expect(shared.some((d) => d.tick > from.tick && d.tick < from.untilTick!)).toBe(false);
  });

  it('Old Man of Tomorrow: when a past self falls, he heals', () => {
    const r = fight(
      [setup('old_man_of_tomorrow', 3, 5, { ...caster, hpPct: 50 })],
      [setup('t_striker', 3, 2, { bonus: { flat: { attackDamage: 400, maxHp: 100000 } } })],
    );
    const me = uidOf(r, 'old_man_of_tomorrow');
    const selves = eventsOf(r, 'unitSpawned')
      .filter((s) => s.def === 'yesterdays_self')
      .map((s) => s.uid);
    const fell = eventsOf(r, 'unitDied').find((e) => selves.includes(e.uid))!;
    expect(eventsOf(r, 'heal').some((h) => h.target === me && h.tick === fell.tick)).toBe(true);
  });

  it('The Eternal: new past selves arrive with the years he has gained', () => {
    const r = fight(
      [setup('the_eternal', 3, 5, caster)],
      [setup('t_striker', 3, 2, { bonus: { flat: { attackDamage: 400, maxHp: 100000 } } })],
    );
    const me = uidOf(r, 'the_eternal');
    const aged = statuses(r, me, 'aged');
    const late = eventsOf(r, 'unitSpawned').filter(
      (s) => s.def === 'yesterdays_self' && s.tick > aged[0]!.tick,
    );
    expect(late.length).toBeGreaterThan(0);
    expect(statuses(r, late[0]!.uid, 'aged')[0]!.tick).toBe(late[0]!.tick);
  });
});
