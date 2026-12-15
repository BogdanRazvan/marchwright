import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Dreamwalkers (spec 0126): sleep, the Dream, the trait, and each line's skill and passive, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: a member that only stands there. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Fights, never casts: to see a passive alone. */
const noCast = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
/** Casts at once and often: to see a skill. */
const caster = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 200 } } };
/** An enemy with the most attack damage, that can't be killed. */
const brute = { bonus: { flat: { moveSpeed: -100, attackDamage: 100, maxHp: 100000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'dream')?.level ?? -1;
const tps = ctx.config.battle.ticksPerSecond;
const hits = (r: BattleResult, from: number, to?: number) =>
  eventsOf(r, 'damage').filter(
    (d) => d.source === from && (to === undefined || d.target === to) && d.amount > 0,
  );
const statuses = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === status);
const ended = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusEnded').filter((s) => s.uid === uid && s.status === status);
const SIX = ['sleeper', 'dream_knight', 'nightmare', 'counting_sheep', 'sandman', 'insomniac'];
const trait = ctx.content.db.traits.dream!.thresholds;
/** Members far back and idle, to set the trait. */
const idle = (ids: string[]) => ids.map((id, i) => setup(id, i, 7, quiet));

describe('the Dreamwalkers trait', () => {
  it('works from three members, again from six', () => {
    expect(level(SIX.slice(0, 2))).toBe(-1);
    expect(level(SIX.slice(0, 3))).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(0);
    expect(level(SIX)).toBe(1);
    expect(trait.map((t) => t.dream)).toEqual([
      { openSleepSec: 3, openCount: 1, vsSleepersPct: 30 },
      { openSleepSec: 3, openCount: 2, wakeStunSec: 0.5, vsSleepersPct: 35 },
    ]);
  });

  it('opens the fight with the enemy of most attack damage asleep, and the members step into the Dream', () => {
    const r = fight(idle(SIX.slice(0, 3)), [setup('t_striker', 3, 1, brute), setup('t_dummy', 5, 1, still)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    const sleep = statuses(r, striker, 'asleep');
    expect(sleep).toHaveLength(1);
    expect(sleep[0]!.tick).toBe(0);
    expect(sleep[0]!.untilTick).toBe(3 * tps);
    expect(statuses(r, uidOf(r, 't_dummy', 'enemy'), 'asleep')).toHaveLength(0);
    // The members step in while it sleeps (the Dream Knight stays awake) and out when it wakes.
    const nm = uidOf(r, 'nightmare');
    expect(statuses(r, nm, 'dream').map((s) => s.tick)).toEqual([0]);
    expect(ended(r, nm, 'dream').map((s) => s.tick)).toEqual([3 * tps]);
    expect(statuses(r, uidOf(r, 'dream_knight'), 'dream')).toHaveLength(0);
  });

  it('does nothing for two members', () => {
    const r = fight(idle(SIX.slice(0, 2)), [setup('t_striker', 3, 1, brute)]);
    expect(eventsOf(r, 'statusApplied').filter((s) => s.status === 'asleep')).toHaveLength(0);
  });

  it('in the Dream, a waking enemy can’t pick a member, and the member can pick the sleeper', () => {
    // The Nightmare stands between a waking enemy and the sleeping brute.
    const r = fight(
      [setup('nightmare', 3, 3, noCast), ...idle(['sleeper', 'sandman'])],
      [setup('t_striker', 2, 2, brute), setup('t_striker', 4, 2, still)],
    );
    const nm = uidOf(r, 'nightmare');
    const [brute1, awake] = eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'enemy')
      .map((s) => s.uid);
    const dreamEnds = 3 * tps;
    expect(hits(r, awake!, nm).filter((d) => d.tick < dreamEnds)).toHaveLength(0);
    expect(hits(r, nm, brute1).filter((d) => d.tick < dreamEnds).length).toBeGreaterThan(0);
    expect(hits(r, nm, awake).filter((d) => d.tick < dreamEnds)).toHaveLength(0);
    // Once it wakes, the waking enemy finds the Nightmare again.
    expect(hits(r, awake!, nm).length).toBeGreaterThan(0);
  });

  it('at six, a sleeper hit in the Dream wakes stunned', () => {
    const r = fight(
      [setup('nightmare', 3, 3, noCast), ...idle(SIX.filter((id) => id !== 'nightmare'))],
      [setup('t_striker', 3, 2, brute), setup('t_dummy', 6, 0, still)],
    );
    const b = uidOf(r, 't_striker', 'enemy');
    expect(statuses(r, b, 'asleep')[0]!.untilTick).toBe(3 * tps);
    expect(statuses(r, b, 'stun').map((s) => [s.tick, s.untilTick])).toEqual([[3 * tps, 3.5 * tps]]);
  });
});

describe('sleep', () => {
  it('a sleeper is out of reach of a waking unit: without the trait it is only out of the fight', () => {
    // A lone Sleeper (no trait) lulls the striker in front of a plain ally.
    const r = fight(
      [setup('sleeper', 3, 5, caster), setup('t_striker', 3, 3, still)],
      [setup('t_dummy', 3, 2, still)],
    );
    const dummy = uidOf(r, 't_dummy', 'enemy');
    const ally = uidOf(r, 't_striker');
    const sleeps = statuses(r, dummy, 'asleep');
    expect(sleeps.length).toBeGreaterThan(0);
    const { tick, untilTick } = sleeps[0]!;
    expect(hits(r, ally, dummy).filter((d) => d.tick > tick + 1 && d.tick < untilTick! - 1)).toHaveLength(0);
  });

  it('a unit that never sleeps shrugs it off', () => {
    const r = fight([setup('dream_knight', 3, 3, still)], [setup('sandman', 3, 1, caster)]);
    expect(statuses(r, uidOf(r, 'dream_knight'), 'asleep')).toHaveLength(0);
  });
});

describe('the Dreamwalker lines', () => {
  it('Sleeper: Lull hits with magic and lulls the target; Heavy Eyes makes it drowsy', () => {
    const r = fight([setup('sleeper', 3, 5, caster)], [setup('t_dummy', 3, 2, still)]);
    const s = uidOf(r, 'sleeper');
    const d = uidOf(r, 't_dummy', 'enemy');
    expect(hits(r, s, d).some((h) => h.damageType === 'magic' && h.cause === 'ability')).toBe(true);
    expect(statuses(r, d, 'asleep').length).toBeGreaterThan(0);
    const r2 = fight([setup('sleeper', 3, 5, noCast)], [setup('t_dummy', 3, 2, still)]);
    expect(statuses(r2, uidOf(r2, 't_dummy', 'enemy'), 'drowsy').length).toBeGreaterThan(0);
  });

  it('Dream Knight: Rouse wakes a sleeping ally; Sleepwalker taunts the enemies next to him', () => {
    const r = fight(
      [setup('dream_knight', 3, 3, caster), setup('t_dummy', 4, 4, still)],
      [setup('sandman', 4, 1, caster)],
    );
    const ally = uidOf(r, 't_dummy');
    const asleep = statuses(r, ally, 'asleep');
    expect(asleep.length).toBeGreaterThan(0);
    // At least one of its sleeps ends before its time: roused.
    const early = ended(r, ally, 'asleep').filter((e) =>
      asleep.some((s) => e.tick > s.tick && e.tick < s.untilTick!),
    );
    expect(early.length).toBeGreaterThan(0);
    const r2 = fight([setup('dream_knight', 3, 3, noCast)], [setup('t_striker', 3, 2, still)]);
    expect(statuses(r2, uidOf(r2, 't_striker', 'enemy'), 'taunt').length).toBeGreaterThan(0);
  });

  it('Nightmare: Night Ride strikes, then lulls; it deals twice as much to sleepers', () => {
    const r = fight([setup('nightmare', 3, 3, caster)], [setup('t_dummy', 3, 2, still)]);
    const nm = uidOf(r, 'nightmare');
    const d = uidOf(r, 't_dummy', 'enemy');
    expect(hits(r, nm, d).some((h) => h.cause === 'ability')).toBe(true);
    expect(statuses(r, d, 'asleep').length).toBeGreaterThan(0);
    // With the trait open, its blows on the sleeping brute land twice as hard as on the woken one.
    const r2 = fight(
      [setup('nightmare', 3, 3, noCast), ...idle(['sleeper', 'sandman'])],
      [
        setup('t_striker', 3, 2, {
          bonus: { flat: { moveSpeed: -100, attackDamage: 100, maxHp: 100000, armor: -1000 } },
        }),
      ],
    );
    const nm2 = uidOf(r2, 'nightmare');
    const plain = hits(r2, nm2).filter((h) => h.cause === 'attack' && !h.crit);
    const inDream = plain.filter((h) => h.tick < 3 * tps).map((h) => h.amount);
    const awake = plain.filter((h) => h.tick > 3 * tps).map((h) => h.amount);
    expect(inDream.length).toBeGreaterThan(0);
    expect(awake.length).toBeGreaterThan(0);
    // Feeds on Fear (+100%) and the trait's +30%.
    expect(Math.min(...inDream)).toBeGreaterThan(2 * Math.max(...awake));
  });

  it('Counting Sheep: calls dream sheep that make enemies drowsy; a fallen sheep lulls the enemies by it', () => {
    const r = fight(
      [setup('counting_sheep', 3, 6, caster)],
      [setup('t_striker', 3, 2, { bonus: { flat: { attackDamage: 400 } } })],
    );
    const sheep = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'dream_sheep');
    expect(sheep.length).toBeGreaterThan(0);
    const st = uidOf(r, 't_striker', 'enemy');
    expect(statuses(r, st, 'fleece').length).toBeGreaterThan(0);
    const sheepDied = eventsOf(r, 'unitDied').filter((e) => sheep.some((s) => s.uid === e.uid));
    expect(sheepDied.length).toBeGreaterThan(0);
    expect(statuses(r, st, 'asleep').some((s) => s.tick === sheepDied[0]!.tick)).toBe(true);
  });

  it('Sandman: Sand Cloud lulls the target and the enemies next to it; Dreamdust lulls the one with most mana', () => {
    const r = fight(
      [setup('sandman', 3, 4, caster)],
      [setup('t_dummy', 3, 2, still), setup('t_dummy', 4, 2, still), setup('t_dummy', 6, 0, still)],
    );
    const sleepers = new Set(
      eventsOf(r, 'statusApplied')
        .filter((s) => s.status === 'asleep')
        .map((s) => s.uid),
    );
    expect(sleepers.size).toBeGreaterThanOrEqual(2);
    const r2 = fight(
      [setup('sandman', 3, 6, noCast)],
      [setup('t_caster', 3, 2, still), setup('t_dummy', 4, 2, still)],
    );
    const lulled = eventsOf(r2, 'statusApplied').filter((s) => s.status === 'asleep');
    expect(lulled.length).toBeGreaterThan(0);
    expect(lulled[0]!.uid).toBe(uidOf(r2, 't_caster', 'enemy'));
    expect(lulled[0]!.tick).toBe(10 * tps);
  });

  it('Insomniac: never sleeps, shoots into the Dream, and Night Watch hits every sleeper', () => {
    // A lone Sandman beside him lulls the enemies (no trait): the Insomniac still shoots them.
    const r = fight(
      [setup('insomniac', 3, 6, noCast), setup('sandman', 4, 4, caster)],
      [setup('t_dummy', 3, 2, still), setup('t_dummy', 4, 2, still)],
    );
    const ins = uidOf(r, 'insomniac');
    const sleeps = eventsOf(r, 'statusApplied').filter((s) => s.status === 'asleep');
    expect(sleeps.length).toBeGreaterThan(0);
    const inDream = hits(r, ins).filter((h) =>
      sleeps.some((s) => s.uid === h.target && h.tick > s.tick && h.tick < s.untilTick!),
    );
    expect(inDream.length).toBeGreaterThan(0);
    const r2 = fight([setup('insomniac', 3, 6, still)], [setup('sandman', 3, 1, caster)]);
    expect(statuses(r2, uidOf(r2, 'insomniac'), 'asleep')).toHaveLength(0);
    // Night Watch: his target, then every sleeper.
    const r3 = fight(
      [setup('insomniac', 3, 6, caster), setup('sandman', 4, 4, caster)],
      [setup('t_dummy', 3, 2, still), setup('t_dummy', 6, 1, still)],
    );
    const ins3 = uidOf(r3, 'insomniac');
    expect(hits(r3, ins3).filter((h) => h.cause === 'ability').length).toBeGreaterThan(1);
  });
});
