import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Grand Carnival (spec 0119): Applause and each line's skill, passive and star twists, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Stands still, never casts and deals nothing: a performer that only counts for the trait. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Casts at once. */
const ready = { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
/** A dummy that can be pushed (a still one has no speed to slide with). */
const loose = (x: number, y: number) => setup('t_dummy', x, y);
const tiers = ctx.content.db.traits.circus!.thresholds;
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'circus')?.level ?? -1;
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const claps = (r: BattleResult, uid: number) =>
  eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === 'applause');
const encores = (r: BattleResult, uid: number) =>
  eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === 'encore');
const FIVE = ['juggler', 'strongman', 'acrobat', 'fire_eater', 'lion_tamer'];
/** A juggler who crits every throw. */
const critter = (x = 3, y = 6) =>
  setup('juggler', x, y, { bonus: { flat: { moveSpeed: -100, critChance: 1, maxMana: 100000 } } });

describe('the Carnival trait', () => {
  it('works from two performers, and again from five', () => {
    expect(level(['juggler'])).toBe(-1);
    expect(level(['juggler', 'strongman'])).toBe(0);
    expect(level(FIVE.slice(0, 4))).toBe(0);
    expect(level(FIVE)).toBe(1);
    expect(tiers[1]!.applause!.need).toBeLessThanOrEqual(tiers[0]!.applause!.need);
    expect(tiers[1]!.stats!.flat!.critChance!).toBeGreaterThanOrEqual(tiers[0]!.stats!.flat!.critChance!);
  });

  it('each crit fills the meter by one, and a full meter fills every performer’s mana', () => {
    const r = fight([critter(), setup('ringmaster', 6, 7, quiet)], [dummy(3, 4)]);
    const j = uidOf(r, 'juggler');
    const ring = uidOf(r, 'ringmaster');
    const need = tiers[0]!.applause!.need;
    const counts = claps(r, j).map((e) => e.stacks);
    expect(counts.slice(0, need - 1)).toEqual(Array.from({ length: need - 1 }, (_, i) => i + 1));
    expect(claps(r, j).every((e) => e.cap === need)).toBe(true);
    const first = encores(r, ring)[0]!;
    expect(first).toBeDefined();
    expect(encores(r, j)[0]!.tick).toBe(first.tick);
    // The ringmaster's mana fills at the encore (his own bar is huge here, so it can only come from it).
    const mana = eventsOf(r, 'mana').filter((e) => e.uid === ring && e.tick === first.tick);
    expect(mana.some((e) => e.mana >= 100000)).toBe(true);
  });

  it('a lone performer gets no applause', () => {
    const r = fight([critter()], [dummy(3, 4)]);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'applause' || e.status === 'encore')).toBe(
      false,
    );
  });

  it('a dodge counts', () => {
    const acro = setup('acrobat', 3, 3, {
      bonus: { flat: { moveSpeed: -100, dodgeChance: 1, maxMana: 100000 } },
    });
    const r = fight([acro, setup('strongman', 7, 7, quiet)], [setup('t_striker', 3, 2, still)]);
    const a = uidOf(r, 'acrobat');
    expect(eventsOf(r, 'dodge').filter((e) => e.uid === a).length).toBeGreaterThan(0);
    expect(claps(r, a).some((e) => e.source === a)).toBe(true);
  });

  it("a stun counts, the lion's too", () => {
    const r = fight([setup('lion_tamer', 3, 6, ready), setup('strongman', 7, 7, quiet)], [dummy(3, 3)]);
    const lion = uidOf(r, 'circus_lion');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stun' && e.source === lion)).toBe(true);
    expect(claps(r, uidOf(r, 'lion_tamer')).some((e) => e.source === lion)).toBe(true);
  });

  it('each side keeps its own meter', () => {
    const r = fight(
      [critter(1, 5), setup('strongman', 7, 7, quiet)],
      [critter(1, 2), setup('strongman', 7, 0, quiet)],
    );
    const mine = claps(r, uidOf(r, 'juggler')).map((e) => e.stacks);
    const theirs = claps(r, uidOf(r, 'juggler', 'enemy')).map((e) => e.stacks);
    expect(mine[0]).toBe(1);
    expect(theirs[0]).toBe(1);
  });
});

describe('the Juggler line', () => {
  it('Knife Cascade: the knife bounces to the enemy nearest the target', () => {
    const r = fight([setup('juggler', 3, 6, ready)], [dummy(3, 3), dummy(4, 2), dummy(0, 0)]);
    const cast = casts(r, 'juggler')[0]!;
    const hit = new Set(
      eventsOf(r, 'damage')
        .filter((e) => e.source === uidOf(r, 'juggler') && e.cause === 'ability' && e.tick === cast.tick)
        .map((e) => e.target),
    );
    expect(hit.size).toBe(2);
  });

  it('Master of Blades: the knife bounces to three more', () => {
    const r = fight(
      [setup('master_of_blades', 3, 6, ready)],
      [dummy(3, 3), dummy(4, 2), dummy(2, 2), dummy(5, 3), dummy(0, 0)],
    );
    const cast = casts(r, 'master_of_blades')[0]!;
    const hit = new Set(
      eventsOf(r, 'damage')
        .filter(
          (e) => e.source === uidOf(r, 'master_of_blades') && e.cause === 'ability' && e.tick === cast.tick,
        )
        .map((e) => e.target),
    );
    expect(hit.size).toBe(4);
  });

  it('Stray Knife: some throws reach an enemy out of his reach', () => {
    const r = fight([setup('juggler', 3, 7, still)], [dummy(3, 4), dummy(0, 0), dummy(7, 0)]);
    const me = uidOf(r, 'juggler');
    const far = eventsOf(r, 'unitSpawned')
      .filter((e) => e.team === 'enemy' && e.cell.y === 0)
      .map((e) => e.uid);
    expect(eventsOf(r, 'damage').some((e) => e.source === me && far.includes(e.target))).toBe(true);
  });
});

describe('the Strongman line', () => {
  it('Human Cannonball: throws his target into another enemy, stunning both', () => {
    const r = fight([setup('strongman', 3, 5, ready)], [loose(3, 4), dummy(3, 1)]);
    const stunned = new Set(
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === 'stun' && e.source === uidOf(r, 'strongman'))
        .map((e) => e.uid),
    );
    expect(stunned.size).toBe(2);
  });

  it('Look at Me!: taunts the enemies next to him', () => {
    const r = fight([setup('strongman', 3, 5, quiet)], [setup('t_striker', 3, 4, still)]);
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.status === 'taunt' && e.source === uidOf(r, 'strongman')),
    ).toBe(true);
  });

  it('Iron Strongman: the throw shields him', () => {
    const r = fight([setup('iron_strongman', 3, 5, ready)], [dummy(3, 4)]);
    const me = uidOf(r, 'iron_strongman');
    expect(eventsOf(r, 'shield').some((e) => e.target === me && e.source === me)).toBe(true);
  });

  it('Titan of the Ring: throws every enemy next to him at the farthest one', () => {
    const r = fight(
      [setup('titan_of_the_ring', 3, 5, ready)],
      [loose(2, 4), loose(4, 4), loose(3, 4), dummy(3, 0)],
    );
    const thrown = eventsOf(r, 'unitMoved').filter((e) => e.forced);
    expect(new Set(thrown.map((e) => e.uid)).size).toBe(3);
    for (const e of thrown.slice(0, 3)) expect(Math.max(Math.abs(e.to.x - 3), e.to.y)).toBe(1);
  });

  it('Human Cannonball: with nobody to throw it at, the target is stunned where it stands', () => {
    const r = fight([setup('strongman', 3, 5, ready)], [loose(3, 4)]);
    expect(eventsOf(r, 'unitMoved').some((e) => e.forced)).toBe(false);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stun')).toBe(true);
  });
});

describe('the Acrobat line', () => {
  it('Somersault: flips onto the enemy farthest away', () => {
    const r = fight([setup('acrobat', 3, 6, ready)], [dummy(3, 5), dummy(0, 0)]);
    const me = uidOf(r, 'acrobat');
    const moved = eventsOf(r, 'unitMoved').find((e) => e.uid === me)!;
    expect(Math.max(Math.abs(moved.to.x - 0), Math.abs(moved.to.y - 0))).toBe(1);
  });

  it('Misdirection: a dodged blow lands on an enemy at once', () => {
    const acro = setup('acrobat', 3, 3, {
      bonus: { flat: { moveSpeed: -100, dodgeChance: 1, maxMana: 100000 } },
    });
    const r = fight([acro], [setup('t_striker', 3, 2, still)]);
    const me = uidOf(r, 'acrobat');
    const dodge = eventsOf(r, 'dodge').find((e) => e.uid === me)!;
    expect(eventsOf(r, 'damage').some((e) => e.source === me && e.tick === dodge.tick)).toBe(true);
  });

  it('Flying Star: flips on to two more enemies, and dodges more with each landing', () => {
    const r = fight(
      [setup('flying_star', 3, 6, ready)],
      [dummy(3, 5), dummy(0, 0), dummy(1, 2), dummy(6, 1)],
    );
    const me = uidOf(r, 'flying_star');
    const lit = eventsOf(r, 'statusApplied').filter((e) => e.status === 'spotlight' && e.uid === me);
    const cast = casts(r, 'flying_star')[0]!.tick;
    expect(lit.filter((e) => e.tick <= cast + 2 * ctx.config.battle.ticksPerSecond)).toHaveLength(2);
  });
});

describe('the Fire Eater line', () => {
  it('Fire Breath: burns every enemy in the line', () => {
    const r = fight([setup('fire_eater', 3, 6, ready)], [dummy(3, 4), dummy(3, 2), dummy(6, 2)]);
    const burnt = new Set(
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === 'fire' && e.source === uidOf(r, 'fire_eater'))
        .map((e) => e.uid),
    );
    expect(burnt.size).toBe(2);
  });

  it('Fire Breath: sets his target alight without a mana gift', () => {
    const r2 = fight([setup('fire_eater', 3, 6, still)], [dummy(3, 4)]);
    expect(eventsOf(r2, 'statusApplied').some((e) => e.status === 'fire')).toBe(true);
  });

  it('Flamebreather: the breath knocks enemies back', () => {
    const r = fight([setup('flamebreather', 3, 6, ready)], [loose(3, 4)]);
    expect(eventsOf(r, 'unitMoved').some((e) => e.forced && e.to.y < e.from.y)).toBe(true);
  });

  it('Inferno Showman: the enemies next to him catch fire too', () => {
    const r = fight([setup('inferno_showman', 3, 6, ready)], [dummy(3, 3), dummy(4, 7)]);
    const side = eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.cell.y === 7)!.uid;
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'fire' && e.uid === side)).toBe(true);
  });
});

describe('the Lion Tamer line', () => {
  it('Into the Ring: brings his lion; Whip Crack: the lion pounces and stuns', () => {
    const r = fight([setup('lion_tamer', 3, 7, ready)], [dummy(3, 3)]);
    const lion = uidOf(r, 'circus_lion');
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stun' && e.source === lion)).toBe(true);
  });

  it('Beast Tamer brings a great lion; the Master of Beasts a great lion and a bear', () => {
    const r = fight([setup('beast_tamer', 3, 7, still)], [dummy(3, 3)]);
    expect(uidOf(r, 'great_lion')).toBeGreaterThan(0);
    const r2 = fight([setup('master_of_beasts', 3, 7, ready)], [dummy(3, 3)]);
    const bear = uidOf(r2, 'circus_bear');
    const cast = casts(r2, 'master_of_beasts')[0]!;
    expect(eventsOf(r2, 'damage').some((e) => e.source === bear && e.tick === cast.tick)).toBe(true);
  });
});

describe('the Ringmaster line', () => {
  it('Change of Act: the enemy farthest back trades places with his front fighter and is stunned', () => {
    const r = fight(
      [setup('ringmaster', 3, 7, ready), setup('strongman', 3, 4, quiet)],
      [setup('t_striker', 3, 3, still), setup('t_archer', 6, 0, still)],
    );
    const archer = uidOf(r, 't_archer', 'enemy');
    const strong = uidOf(r, 'strongman');
    const hop = eventsOf(r, 'unitMoved').find((e) => e.uid === archer)!;
    expect(hop.to).toEqual({ x: 3, y: 4 });
    expect(eventsOf(r, 'unitMoved').find((e) => e.uid === strong)!.to).toEqual({ x: 6, y: 0 });
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === archer && e.status === 'stun')).toBe(true);
  });

  it('Encore: every third skill his side casts gives the caster mana back', () => {
    const r = fight([setup('ringmaster', 3, 7, quiet), setup('t_caster', 3, 5, still)], [dummy(3, 4)]);
    const caster = uidOf(r, 't_caster');
    const castTicks = eventsOf(r, 'abilityCast')
      .filter((e) => e.uid === caster)
      .map((e) => e.tick);
    expect(castTicks.length).toBeGreaterThanOrEqual(3);
    const third = castTicks[2]!;
    expect(eventsOf(r, 'mana').some((e) => e.uid === caster && e.tick === third && e.mana >= 30)).toBe(true);
  });

  it('Grand Ringmaster: his fighters around the newcomer get a shield', () => {
    const r = fight(
      [
        setup('grand_ringmaster', 3, 7, ready),
        setup('strongman', 3, 4, quiet),
        setup('juggler', 2, 5, quiet),
      ],
      [setup('t_striker', 3, 3, still), setup('t_archer', 6, 0, still)],
    );
    const j = uidOf(r, 'juggler');
    expect(eventsOf(r, 'shield').some((e) => e.target === j)).toBe(true);
  });

  it('Master of Ceremonies: every ally in reach attacks the newcomer', () => {
    const r = fight(
      [
        setup('master_of_ceremonies', 3, 7, ready),
        setup('strongman', 3, 4, quiet),
        setup('t_archer', 3, 6, still),
      ],
      [setup('t_striker', 3, 3, still), setup('t_dummy', 6, 0, still)],
    );
    const far = uidOf(r, 't_dummy', 'enemy');
    const archer = uidOf(r, 't_archer');
    const cast = casts(r, 'master_of_ceremonies')[0]!;
    const next = eventsOf(r, 'damage').find((e) => e.source === archer && e.tick > cast.tick + 2)!;
    expect(next.target).toBe(far);
  });
});

describe('what each star adds to the knives (spec 0166)', () => {
  const sure = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, attackDamage: 1000 } } };

  it("every third of the Knife Juggler's knives burns", () => {
    const burnt = (unit: string) => {
      const r = fight([setup(unit, 3, 6, ready)], [dummy(3, 3), dummy(4, 2), dummy(2, 2)]);
      const me = uidOf(r, unit);
      const at = casts(r, unit)[0]!.tick;
      return eventsOf(r, 'statusApplied').filter(
        (e) => e.source === me && e.status === 'fire' && e.tick === at,
      ).length;
    };
    // Three knives a cast at 2 stars: one of them is the torch.
    expect(burnt('knife_juggler')).toBe(1);
    expect(burnt('juggler')).toBe(0);
  });

  it("a knife of the Master of Blades' that kills bounces once more", () => {
    const struck = (unit: string) => {
      const r = fight(
        [setup(unit, 3, 6, sure)],
        [setup('t_frail', 3, 3), dummy(4, 2), dummy(2, 2), dummy(5, 3), dummy(0, 0)],
      );
      const me = uidOf(r, unit);
      const at = casts(r, unit)[0]!.tick;
      return eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'ability' && e.tick === at)
        .length;
    };
    // The target and three bounces, and one more for the kill; the Knife Juggler has two bounces and no more.
    expect(struck('master_of_blades')).toBe(5);
    expect(struck('knife_juggler')).toBe(3);
  });
});
