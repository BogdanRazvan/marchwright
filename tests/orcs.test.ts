import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Orc Warbands (spec 0117): Bloodlust and each line's skill, passive and star twists, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: an orc that only watches the dead pile up. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const tiers = ctx.content.db.traits.orcs!.thresholds;
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'orcs')?.level ?? -1;
/** Rage stacks an orc carries at the end, from the status events (no stack ever ends in a fight). */
const rage = (r: BattleResult, uid: number) =>
  eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === 'bloodlust').length;
/** Fourteen frail enemies an archer of ours kills one by one. */
const frails = Array.from({ length: 14 }, (_, i) => setup('t_frail', i % 8, i < 8 ? 1 : 0, still));
const killer = () => setup('t_archer', 3, 7, { bonus: { flat: { moveSpeed: -100, range: 10 } } });
const SIX = ['grunt', 'spear_chucker', 'wolf_rider', 'blood_shaman', 'pit_brute', 'chieftain'];

describe('the Orc trait', () => {
  it('works from two orcs, and again from six', () => {
    expect(level(['grunt'])).toBe(-1);
    expect(level(['grunt', 'spear_chucker'])).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(0);
    expect(level(SIX)).toBe(1);
  });

  it('every death on the field gives every orc a rage stack, up to the cap', () => {
    const team = [setup('grunt', 0, 5, quiet), setup('spear_chucker', 7, 5, quiet), killer()];
    const r = fight(team, frails);
    const cap = (tiers[0]!.triggers![0]!.steps[0]!.effects[0] as { buff: { maxStacks: number } }).buff
      .maxStacks;
    expect(eventsOf(r, 'unitDied').length).toBeGreaterThan(cap);
    expect(rage(r, uidOf(r, 'grunt'))).toBe(cap);
    expect(rage(r, uidOf(r, 'spear_chucker'))).toBe(cap);
    // The archer is no orc: no rage for it.
    expect(rage(r, uidOf(r, 't_archer'))).toBe(0);
  });

  it('a lone orc gains no rage', () => {
    const r = fight([setup('grunt', 0, 5, quiet), killer()], frails);
    expect(rage(r, uidOf(r, 'grunt'))).toBe(0);
  });

  it('at six orcs, two stacks a death, and full rage brings lifesteal', () => {
    const team = SIX.map((id, i) => setup(id, i, 6, quiet));
    const r = fight([...team, killer()], frails);
    const grunt = uidOf(r, 'grunt');
    const first = eventsOf(r, 'unitDied')[0]!;
    expect(
      eventsOf(r, 'statusApplied').filter(
        (e) => e.uid === grunt && e.status === 'bloodlust' && e.tick === first.tick,
      ),
    ).toHaveLength(2);
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === grunt && e.status === 'bloodlust_full')).toBe(
      true,
    );
    const cap = (tiers[1]!.triggers![0]!.steps[0]!.effects[0] as { buff: { maxStacks: number } }).buff
      .maxStacks;
    expect(rage(r, grunt)).toBe(cap);
  });
});

describe('the Grunt line', () => {
  it('Cleaving Frenzy hits every enemy beside him and heals him', () => {
    const r = fight([setup('grunt', 3, 3, { ...still, hpPct: 0.5 })], [dummy(2, 2), dummy(4, 2)]);
    const c = casts(r, 'grunt')[0]!;
    const hits = eventsOf(r, 'damage').filter((e) => e.tick === c.tick && e.source === uidOf(r, 'grunt'));
    expect(new Set(hits.map((e) => e.target)).size).toBe(2);
    expect(eventsOf(r, 'heal').some((e) => e.tick === c.tick && e.target === uidOf(r, 'grunt'))).toBe(true);
  });

  it('the Ravager spins twice', () => {
    const r = fight([setup('ravager', 3, 3, still)], [dummy(3, 2)]);
    const c = casts(r, 'ravager')[0]!;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.tick === c.tick && e.source === uidOf(r, 'ravager') && e.cause === 'ability',
    );
    expect(hits).toHaveLength(2);
  });

  it('Thick Skull: under half health he flies into a rage', () => {
    const r = fight(
      [setup('grunt', 3, 3, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } })],
      [setup('t_striker', 3, 2, still)],
    );
    expect(rage(r, uidOf(r, 'grunt'))).toBe(2);
  });
});

describe('the Spear Chucker line', () => {
  it('Jagged Spear makes the target bleed, and he throws faster at the bleeding', () => {
    const r = fight([setup('spear_chucker', 3, 5, still)], [dummy(3, 2)]);
    const st = eventsOf(r, 'statusApplied');
    expect(st.some((e) => e.status === 'bleed')).toBe(true);
    expect(st.some((e) => e.status === 'scent_of_blood')).toBe(true);
  });

  it('the Skull Hurler spear bounces to a second enemy', () => {
    const r = fight([setup('skull_hurler', 3, 5, still)], [dummy(3, 2), dummy(4, 2)]);
    const c = casts(r, 'skull_hurler')[0]!;
    const hit = eventsOf(r, 'damage').filter(
      (e) => e.tick === c.tick && e.source === uidOf(r, 'skull_hurler') && e.cause === 'ability',
    );
    expect(new Set(hit.map((e) => e.target)).size).toBe(2);
  });
});

describe('the Wolf Rider line', () => {
  it('Run Them Down hits the line and lands beside the farthest enemy', () => {
    const r = fight([setup('wolf_rider', 3, 3, still)], [dummy(3, 2), dummy(3, 0)]);
    const c = casts(r, 'wolf_rider')[0]!;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.tick === c.tick && e.source === uidOf(r, 'wolf_rider') && e.cause === 'ability',
    );
    expect(new Set(hits.map((e) => e.target)).size).toBe(2);
    expect(eventsOf(r, 'unitMoved').some((e) => e.tick === c.tick && e.uid === uidOf(r, 'wolf_rider'))).toBe(
      true,
    );
  });

  it('Pack Hunt: his wolf bites what an ally hits, only on his own target and at most once a second', () => {
    const q = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
    const bites = (r: BattleResult) =>
      eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 'wolf_rider') && e.cause === 'trait');
    const pack = fight([setup('wolf_rider', 3, 3, q), setup('t_archer', 4, 3, still)], [dummy(3, 2)]);
    const got = bites(pack);
    expect(got.length).toBeGreaterThan(2);
    const second = ctx.config.battle.ticksPerSecond;
    for (let i = 1; i < got.length; i++)
      expect(got[i]!.tick - got[i - 1]!.tick).toBeGreaterThanOrEqual(second);
    const archer = uidOf(pack, 't_archer');
    for (const b of got)
      expect(eventsOf(pack, 'damage').some((e) => e.source === archer && e.tick === b.tick)).toBe(true);
    // His own hits don't call the wolf, nor do an ally's on somebody else.
    expect(bites(fight([setup('wolf_rider', 3, 3, q)], [dummy(3, 2)]))).toEqual([]);
    const apart = fight(
      [setup('wolf_rider', 0, 4, q), setup('t_archer', 7, 4, still)],
      [dummy(0, 3), dummy(7, 3)],
    );
    expect(bites(apart)).toEqual([]);
  });

  it('the Wolf Lord howls: every orc gains rage', () => {
    const r = fight([setup('wolf_lord', 3, 3, still), setup('grunt', 0, 7, quiet)], [dummy(3, 2)]);
    expect(rage(r, uidOf(r, 'grunt'))).toBeGreaterThan(0);
  });
});

describe('the Blood Shaman line', () => {
  it('Blood Totem: deaths near it feed every orc once more', () => {
    const team = [setup('blood_shaman', 3, 5, still), setup('grunt', 0, 7, quiet)];
    const r = fight(team, [setup('t_frail', 3, 3, still), setup('t_dummy', 4, 3, still)]);
    expect(eventsOf(r, 'unitSpawned').some((e) => e.def === 'blood_totem')).toBe(true);
  });

  it('Dark Tithe: any death gives her mana', () => {
    const r = fight(
      [setup('blood_shaman', 3, 5, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } }), killer()],
      [setup('t_frail', 3, 1, still)],
    );
    const died = eventsOf(r, 'unitDied')[0]!;
    expect(eventsOf(r, 'mana').some((e) => e.uid === uidOf(r, 'blood_shaman') && e.tick === died.tick)).toBe(
      true,
    );
  });
});

describe('the Pit Brute line', () => {
  it('Bellow taunts the enemies near him and shields him for each', () => {
    const r = fight(
      [setup('pit_brute', 3, 4, still)],
      [setup('t_striker', 3, 3, still), setup('t_striker', 4, 3, still)],
    );
    const c = casts(r, 'pit_brute')[0]!;
    const sh = eventsOf(r, 'shield').find((e) => e.tick === c.tick && e.target === uidOf(r, 'pit_brute'))!;
    const both = (ctx.content.db.units.pit_brute!.stats.maxHp * 6 * 2) / 100;
    // One rounding for each of the two.
    expect(Math.abs(sh.amount - both)).toBeLessThanOrEqual(1);
  });

  it('Blood Feast: any death heals him', () => {
    const r = fight(
      [setup('pit_brute', 3, 5, { ...still, hpPct: 0.5 }), killer()],
      [setup('t_frail', 3, 1, still)],
    );
    const died = eventsOf(r, 'unitDied')[0]!;
    expect(eventsOf(r, 'heal').some((e) => e.target === uidOf(r, 'pit_brute') && e.tick === died.tick)).toBe(
      true,
    );
  });
});

describe('the Chieftain line', () => {
  it('Horde Charge leaps at the strongest enemy and speeds every orc', () => {
    const r = fight([setup('chieftain', 3, 6, still), setup('grunt', 0, 7, quiet)], [dummy(3, 5)]);
    const c = casts(r, 'chieftain')[0]!;
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.status === 'horde_charge' && e.uid === uidOf(r, 'grunt')),
    ).toBe(true);
    expect(eventsOf(r, 'unitMoved').some((e) => e.tick === c.tick && e.uid === uidOf(r, 'chieftain'))).toBe(
      true,
    );
  });

  it('Trophies: each kill he makes gives every orc rage', () => {
    const r = fight(
      [setup('chieftain', 3, 3, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } })],
      [setup('t_frail', 3, 2, still)],
    );
    expect(rage(r, uidOf(r, 'chieftain'))).toBe(1);
  });
});

describe('the rage marks (spec 0117)', () => {
  it('each rage stack reports the count the orc carries', () => {
    const r = fight([setup('grunt', 0, 5, quiet), setup('spear_chucker', 7, 5, quiet), killer()], frails);
    const counts = eventsOf(r, 'statusApplied')
      .filter((e) => e.uid === uidOf(r, 'grunt') && e.status === 'bloodlust')
      .map((e) => e.stacks);
    expect(counts.slice(0, 3)).toEqual([1, 2, 3]);
  });
});

describe('the rage cap belongs to the orc (review 2026-12-13)', () => {
  const cap = (tier: number) =>
    (tiers[tier]!.triggers![0]!.steps[0]!.effects[0] as { buff: { maxStacks: number } }).buff.maxStacks;

  it('rage a unit grants never passes the tier 1 cap', () => {
    // A Grunt's Thick Skull and a Wolf Lord's howl on top of the trait's stacks.
    const team = [setup('grunt', 0, 5, quiet), setup('wolf_lord', 7, 5, still), killer()];
    const r = fight(team, frails);
    expect(rage(r, uidOf(r, 'grunt'))).toBeLessThanOrEqual(cap(0));
    const counts = eventsOf(r, 'statusApplied')
      .filter((e) => e.status === 'bloodlust')
      .map((e) => e.stacks ?? 0);
    expect(Math.max(...counts)).toBe(cap(0));
  });

  it('at six orcs, full rage brings lifesteal whoever lands the last stack', () => {
    const team = SIX.map((id, i) => setup(id, i, 6, quiet));
    const r = fight([...team, killer()], frails);
    const full = eventsOf(r, 'statusApplied').filter((e) => e.status === 'bloodlust_full');
    // Every orc reaches the cap, and each gets its full-rage marker once.
    expect(new Set(full.map((e) => e.uid)).size).toBe(SIX.length);
    expect(full).toHaveLength(SIX.length);
    const last = eventsOf(r, 'statusApplied').filter((e) => e.status === 'bloodlust' && e.stacks === cap(1));
    expect(last).toHaveLength(SIX.length);
  });

  it('the Blood Totem doubles only the deaths near it', () => {
    const shaman = setup('blood_shaman', 3, 5, { bonus: { flat: { moveSpeed: -100, startingMana: 100 } } });
    const team = [shaman, setup('grunt', 0, 7, quiet)];
    // The archer kills the far frail first (it stands nearer the archer), then the one by the totem.
    const r = fight(
      [
        ...team,
        setup('t_archer', 7, 7, { bonus: { flat: { moveSpeed: -100, range: 10, attackSpeed: -50 } } }),
      ],
      [setup('t_frail', 7, 0, still), setup('t_frail', 3, 3, still), setup('t_dummy', 0, 0, still)],
    );
    const grunt = uidOf(r, 'grunt');
    const deaths = eventsOf(r, 'unitDied').filter((e) => e.uid !== grunt);
    const gained = (tick: number) =>
      eventsOf(r, 'statusApplied').filter(
        (e) => e.uid === grunt && e.status === 'bloodlust' && e.tick === tick,
      ).length;
    const perDeath = (tiers[0]!.triggers![0]!.steps[0]!.effects[0] as { buff: { stacks: number } }).buff
      .stacks;
    const byCell = (uid: number) => eventsOf(r, 'unitSpawned').find((e) => e.uid === uid)!;
    const near = deaths.find((d) => byCell(d.uid).cell.y === 3)!;
    const far = deaths.find((d) => byCell(d.uid).cell.y === 0)!;
    expect(gained(far.tick)).toBe(perDeath);
    expect(gained(near.tick)).toBe(perDeath + 1);
  });
});
