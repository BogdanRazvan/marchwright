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

/** When the opening sleep ends. */
const OPEN = 3.5 * tps;

describe('the Dreamwalkers trait', () => {
  it('works from three members, again from six', () => {
    expect(level(SIX.slice(0, 2))).toBe(-1);
    expect(level(SIX.slice(0, 3))).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(0);
    expect(level(SIX)).toBe(1);
    expect(trait.map((t) => t.dream)).toEqual([
      { openSleepSec: 3.5, openCount: 1, vsSleepersPct: 40 },
      { openSleepSec: 3.5, openCount: 2, wakeStunSec: 0.25, vsSleepersPct: 40 },
    ]);
  });

  it('opens the fight with the enemy of most attack damage asleep, and the members step into the Dream', () => {
    const r = fight(idle(SIX.slice(0, 3)), [setup('t_striker', 3, 1, brute), setup('t_dummy', 5, 1, still)]);
    const striker = uidOf(r, 't_striker', 'enemy');
    const sleep = statuses(r, striker, 'asleep');
    expect(sleep).toHaveLength(1);
    expect(sleep[0]!.tick).toBe(0);
    expect(sleep[0]!.untilTick).toBe(OPEN);
    expect(statuses(r, uidOf(r, 't_dummy', 'enemy'), 'asleep')).toHaveLength(0);
    // The members step in while it sleeps (the Dream Knight stays awake) and out when it wakes.
    const nm = uidOf(r, 'nightmare');
    expect(statuses(r, nm, 'dream').map((s) => s.tick)).toEqual([0]);
    expect(ended(r, nm, 'dream').map((s) => s.tick)).toEqual([OPEN]);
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
    const dreamEnds = OPEN;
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
    expect(statuses(r, b, 'asleep')[0]!.untilTick).toBe(OPEN);
    expect(statuses(r, b, 'stun').map((s) => [s.tick, s.untilTick])).toEqual([[OPEN, OPEN + 0.25 * tps]]);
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

  it('Dream Knight: Rouse wakes a sleeping ally; the sleep it ends lands on the enemy nearest that ally', () => {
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
    const foe = uidOf(r, 'sandman', 'enemy');
    expect(statuses(r, foe, 'asleep')[0]!.tick).toBe(early[0]!.tick);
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

describe('what each star adds (spec 0166)', () => {
  const tough = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
  const enemies = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'enemy')
      .map((s) => s.uid);
  const died = (r: BattleResult, uid: number) => eventsOf(r, 'unitDied').find((e) => e.uid === uid)?.tick;

  it('Lucid: a target at full drowsiness falls asleep, and the drowsiness ends', () => {
    const r = fight([setup('lucid', 3, 5, noCast)], [setup('t_dummy', 3, 3, tough)]);
    const [d] = enemies(r);
    const drowsy = statuses(r, d!, 'drowsy');
    const sleep = statuses(r, d!, 'asleep')[0]!;
    expect(drowsy.filter((s) => s.tick <= sleep.tick)).toHaveLength(4);
    expect(ended(r, d!, 'drowsy').some((e) => e.tick === sleep.tick)).toBe(true);
    // The 1 star Sleeper never does.
    const one = fight([setup('sleeper', 3, 5, noCast)], [setup('t_dummy', 3, 3, tough)]);
    expect(statuses(one, enemies(one)[0]!, 'asleep')).toHaveLength(0);
  });

  it('Oneiromancer: when her sleeper wakes, the nearest awake enemy falls asleep, and it goes no further', () => {
    const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, attackDamage: -100000 } } };
    const r = fight(
      [setup('oneiromancer', 3, 5, once)],
      [setup('t_dummy', 3, 3, tough), setup('t_dummy', 4, 2, tough), setup('t_dummy', 6, 0, tough)],
    );
    const [a, b, c] = enemies(r);
    const first = statuses(r, a!, 'asleep')[0]!;
    const passed = statuses(r, b!, 'asleep')[0]!;
    expect(passed.tick).toBe(first.untilTick);
    expect(statuses(r, c!, 'asleep').filter((s) => s.tick <= passed.untilTick!)).toHaveLength(0);
  });

  it('Oneiromancer: the sleep also passes when her sleeper dies', () => {
    const r2 = fight(
      [setup('oneiromancer', 3, 5, caster), setup('nightmare', 2, 2, noCast)],
      [setup('t_dummy', 3, 3, { ...still, hpPct: 1 }), setup('t_dummy', 6, 0, tough)],
    );
    const [x, y] = enemies(r2);
    const dead = died(r2, x!)!;
    const asleep = statuses(r2, x!, 'asleep').some((s) => s.tick <= dead && s.untilTick! > dead);
    expect(asleep).toBe(true);
    expect(statuses(r2, y!, 'asleep').some((s) => s.tick === dead)).toBe(true);
  });

  it('Somnambulist: whoever breaks his shield falls asleep, and nobody else', () => {
    const r = fight(
      [setup('somnambulist', 3, 4, caster)],
      [
        setup('t_striker', 3, 3, { bonus: { flat: { moveSpeed: -100, attackDamage: 900, maxHp: 100000 } } }),
        setup('t_dummy', 6, 0, tough),
      ],
    );
    const [striker, other] = enemies(r);
    expect(statuses(r, striker!, 'asleep').length).toBeGreaterThan(0);
    expect(statuses(r, other!, 'asleep')).toHaveLength(0);
  });

  it('Waking Lord: allies he roused can’t be stunned, rooted or put to sleep for a while', () => {
    const r = fight(
      [setup('waking_lord', 3, 6, caster), setup('t_dummy', 4, 6, tough)],
      [setup('sandman', 4, 3, caster)],
    );
    const ally = uidOf(r, 't_dummy');
    const awake = statuses(r, ally, 'wide_awake');
    expect(awake.length).toBeGreaterThan(0);
    for (const s of statuses(r, ally, 'asleep'))
      expect(awake.some((w) => s.tick > w.tick && s.tick < w.untilTick!)).toBe(false);
    // The same fight beside a Somnambulist: the ally is lulled again soon after he rouses it.
    const r2 = fight(
      [setup('somnambulist', 3, 6, caster), setup('t_dummy', 4, 6, tough)],
      [setup('sandman', 4, 3, caster)],
    );
    expect(statuses(r2, uidOf(r2, 't_dummy'), 'asleep').length).toBeGreaterThan(
      statuses(r, ally, 'asleep').length,
    );
  });

  it('Night Ride: the enemies next to her sleeping target are driven away from it', () => {
    const r = fight(
      [setup('nightmare', 3, 4, caster)],
      [setup('t_dummy', 3, 3, tough), setup('t_dummy', 4, 2, { bonus: { flat: { maxHp: 100000 } } })],
    );
    const fled = eventsOf(r, 'unitMoved').find((e) => e.forced)!;
    expect(fled.uid).toBe(enemies(r)[1]);
    expect(fled.to).toEqual({ x: 6, y: 0 });
  });

  it('Night Hag: killing a sleeper gives her mana', () => {
    const run = (prey: string) => {
      const r = fight(
        [setup('night_hag', 3, 3, { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })],
        [setup('t_dummy', 3, 2, tough), setup(prey, 4, 2, { ...still, hpPct: 50 })],
      );
      const casts = eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, 'night_hag'));
      return casts[1]!.tick - casts[0]!.tick;
    };
    // The ride leaves it asleep and nearly dead: her next blow kills it.
    expect(run('t_striker')).toBeLessThan(run('t_dummy') * 0.8);
  });

  it('Mare Queen: cast on a sleeper, nothing hurts her until it wakes', () => {
    const r = fight(
      [setup('mare_queen', 3, 3, caster)],
      [
        setup('t_dummy', 3, 2, tough),
        setup('t_striker', 4, 3, { bonus: { flat: { moveSpeed: -100, attackDamage: 50, maxHp: 100000 } } }),
      ],
    );
    const me = uidOf(r, 'mare_queen');
    const inDream = statuses(r, me, 'ethereal');
    expect(inDream.length).toBeGreaterThan(0);
    const from = inDream[0]!.tick;
    const to = ended(r, me, 'ethereal').find((e) => e.tick >= from)?.tick ?? r.ticks;
    expect(to).toBeGreaterThan(from);
    expect(eventsOf(r, 'damage').filter((d) => d.target === me && d.tick > from && d.tick < to)).toHaveLength(
      0,
    );
    // Not on her first cast: her target was awake.
    expect(from).toBeGreaterThan(eventsOf(r, 'abilityCast')[0]!.tick);
  });

  it('Ram of Dreams: each cast his sheep jump at his target, hit it and knock it back', () => {
    const r = fight(
      [
        setup('ram_of_dreams', 3, 6, {
          bonus: { flat: { startingMana: 1000, moveSpeed: -100, attackDamage: 10 } },
        }),
      ],
      [setup('t_archer', 3, 4, { bonus: { flat: { maxHp: 100000 } } })],
    );
    const sheep = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'dream_sheep')[0]!;
    const [foe] = enemies(r);
    expect(eventsOf(r, 'unitMoved').some((m) => m.uid === sheep.uid && m.tick === sheep.tick)).toBe(true);
    expect(eventsOf(r, 'unitMoved').some((m) => m.uid === foe && m.tick === sheep.tick)).toBe(true);
  });

  it('Golden Fleece: every fourth sheep he calls puts the awake enemy with the most attack damage to sleep', () => {
    const r = fight(
      [setup('golden_fleece', 3, 7, caster)],
      [
        setup('t_dummy', 0, 0, tough),
        setup('t_striker', 6, 0, { bonus: { flat: { moveSpeed: -100, attackDamage: 300, maxHp: 100000 } } }),
      ],
    );
    const sheep = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'dream_sheep');
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(statuses(r, striker, 'asleep').some((s) => s.tick === sheep[3]!.tick)).toBe(true);
    expect(statuses(r, striker, 'asleep').some((s) => s.tick < sheep[3]!.tick)).toBe(false);
  });

  it('Dustman: enemies that wake from his sand miss some of their attacks', () => {
    const r = fight(
      [setup('dustman', 3, 5, { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })],
      [setup('t_striker', 3, 3, brute)],
    );
    const [foe] = enemies(r);
    const sleep = statuses(r, foe!, 'asleep')[0]!;
    expect(statuses(r, foe!, 'sand_in_eyes').length).toBeGreaterThan(0);
    expect(statuses(r, foe!, 'sand_in_eyes')[0]!.tick).toBeGreaterThanOrEqual(sleep.untilTick!);
  });

  it('The Sandman: the cloud stays, takes each enemy once, and catches one that walks in', () => {
    const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, attackDamage: -100 } } };
    const r = fight(
      [setup('the_sandman', 3, 5, once), setup('t_dummy', 3, 3, tough)],
      [setup('t_dummy', 3, 2, tough), setup('t_striker', 6, 0, { bonus: { flat: { maxHp: 100000 } } })],
    );
    const me = uidOf(r, 'the_sandman');
    const [still1, walker] = enemies(r);
    const pulses = eventsOf(r, 'zonePulsed');
    expect(pulses.slice(0, 7).map((p) => p.tick - pulses[0]!.tick)).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((n) => (n * tps) / 2),
    );
    const end = pulses[6]!.tick;
    const by = (uid: number) => hits(r, me, uid).filter((h) => h.cause === 'ability' && h.tick <= end);
    expect(by(still1!)).toHaveLength(1);
    const late = by(walker!);
    expect(late).toHaveLength(1);
    expect(late[0]!.tick).toBeGreaterThan(pulses[0]!.tick);
    expect(statuses(r, walker!, 'asleep')[0]!.tick).toBe(late[0]!.tick);
  });

  it('Watcher: his attack on a sleeper goes through it and hits the enemy behind', () => {
    const r = fight(
      [setup('watcher', 3, 5, noCast), setup('sandman', 5, 5, caster)],
      [setup('t_dummy', 3, 3, tough), setup('t_dummy', 3, 1, tough)],
    );
    const me = uidOf(r, 'watcher');
    const [front, back] = enemies(r);
    const through = hits(r, me, back);
    expect(through.length).toBeGreaterThan(0);
    const sleeps = statuses(r, front!, 'asleep');
    for (const h of through) expect(sleeps.some((s) => h.tick >= s.tick)).toBe(true);
    const alone = fight(
      [setup('watcher', 3, 5, noCast)],
      [setup('t_dummy', 3, 3, tough), setup('t_dummy', 3, 1, tough)],
    );
    expect(hits(alone, uidOf(alone, 'watcher'), enemies(alone)[1])).toHaveLength(0);
  });

  it('The Unsleeping: part of what he dealt to a sleeper lands again when it wakes', () => {
    const r = fight(
      [setup('the_unsleeping', 3, 5, noCast), setup('sandman', 5, 5, caster)],
      [setup('t_dummy', 3, 3, tough)],
    );
    const me = uidOf(r, 'the_unsleeping');
    const [d] = enemies(r);
    const again = hits(r, me, d).filter((h) => h.damageType === 'true');
    expect(again.length).toBeGreaterThan(0);
    const wakes = ended(r, d!, 'asleep').map((e) => e.tick);
    expect(wakes).toContain(again[0]!.tick);
    const asleepFrom = statuses(r, d!, 'asleep')[0]!.tick;
    const dealt = hits(r, me, d)
      .filter((h) => h.damageType !== 'true' && h.tick >= asleepFrom && h.tick < again[0]!.tick)
      .reduce((n, h) => n + h.amount, 0);
    expect(again[0]!.amount / dealt).toBeCloseTo(0.25, 1);
  });
});
