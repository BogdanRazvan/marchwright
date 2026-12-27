import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Legion (spec 0116): the Shield Wall and each line's skill, passive and star twists, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts: a mana bar it can't fill. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const legion = ctx.content.db.traits.legion!.thresholds[0]!;
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
/** Whether the Legion tier holds for this board (level -1: no tier met). */
const level = (ids: string[]) =>
  (teamTraits(ctx.content, ids).find((t) => t.trait === 'legion')?.level ?? -1) >= 0 ? 1 : 0;

/** Basic attack hits the optio takes from one striker, as raw amounts (health plus shield). */
const hitsOn = (r: BattleResult, def: string): number[] =>
  eventsOf(r, 'damage')
    .filter((e) => e.target === uidOf(r, def) && e.cause === 'attack' && !e.blocked)
    .map((e) => e.amount + e.absorbed);

describe('the Legion trait', () => {
  it('holds only at exactly four Legion units', () => {
    const five = ['hastatus', 'velite', 'signifer', 'optio', 'centurion'];
    expect(level(five.slice(0, 3))).toBe(0);
    expect(level(five.slice(0, 4))).toBe(1);
    expect(level(five)).toBe(0);
    // Two stars of one line count once (spec 0032): three lines, not four.
    expect(level(['hastatus', 'princeps', 'velite', 'optio'])).toBe(0);
  });

  it('Shield Wall: a legionary with three allies beside it takes 24% less, none when spread out', () => {
    const target = setup('optio', 3, 5, quiet);
    const tight = [
      target,
      setup('velite', 2, 5, quiet),
      setup('signifer', 4, 5, quiet),
      setup('centurion', 3, 6, quiet),
    ];
    const loose = [
      target,
      setup('velite', 0, 7, quiet),
      setup('signifer', 7, 7, quiet),
      setup('centurion', 5, 7, quiet),
    ];
    const striker = [setup('t_striker', 3, 4, still)];
    const a = hitsOn(fight(tight, striker), 'optio')[0]!;
    const b = hitsOn(fight(loose, striker), 'optio')[0]!;
    const per = legion.stats!.flat!.wallPct! + legion.memberStats!.flat!.wallPct!;
    expect(a / b).toBeCloseTo(1 - (per * 3) / 100, 1);
  });

  it('no wall with a fifth Legion unit on the board', () => {
    const target = setup('optio', 3, 5, quiet);
    const five = [
      target,
      setup('velite', 2, 5, quiet),
      setup('signifer', 4, 5, quiet),
      setup('centurion', 3, 6, quiet),
      setup('legate', 7, 7, quiet),
    ];
    const alone = [target];
    const striker = [setup('t_striker', 3, 4, still)];
    expect(hitsOn(fight(five, striker), 'optio')[0]).toBe(hitsOn(fight(alone, striker), 'optio')[0]);
  });

  it('counts at most three neighbours', () => {
    const target = setup('optio', 3, 5, quiet);
    const ring = [
      target,
      setup('velite', 2, 5, quiet),
      setup('signifer', 4, 5, quiet),
      setup('centurion', 3, 6, quiet),
      setup('t_dummy', 2, 6, still),
      setup('t_dummy', 4, 6, still),
    ];
    const three = [
      target,
      setup('velite', 2, 5, quiet),
      setup('signifer', 4, 5, quiet),
      setup('centurion', 3, 6, quiet),
    ];
    const striker = [setup('t_striker', 3, 4, still)];
    expect(hitsOn(fight(ring, striker), 'optio')[0]).toBe(hitsOn(fight(three, striker), 'optio')[0]);
  });
});

describe('the Hastatus line', () => {
  it('Testudo shields him and the allies beside him', () => {
    const r = fight(
      [setup('hastatus', 3, 5, still), setup('t_dummy', 4, 5, still)],
      [setup('t_striker', 3, 4, still)],
    );
    expect(casts(r, 'hastatus').length).toBeGreaterThan(0);
    const st = eventsOf(r, 'statusApplied');
    expect(st.some((e) => e.status === 'testudo' && e.uid === uidOf(r, 'hastatus'))).toBe(true);
    expect(st.some((e) => e.status === 'testudo_cover' && e.uid === uidOf(r, 't_dummy'))).toBe(true);
  });

  it('Locked Shields blocks the first attack of an enemy that steps next to him', () => {
    const r = fight([setup('hastatus', 3, 5, quiet)], [setup('t_striker', 3, 1)]);
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.target === uidOf(r, 'hastatus') && e.cause === 'attack',
    );
    expect(hits[0]!.blocked).toBe(true);
    expect(hits[1]!.blocked).toBeFalsy();
  });

  it('the Princeps makes the enemies beside him attack him', () => {
    const r = fight([setup('princeps', 3, 5, still)], [setup('t_striker', 3, 4, still)]);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'taunt' || e.status === 'taunted')).toBe(
      true,
    );
  });
});

describe('the Velite line', () => {
  it('Pilum Volley pierces a line and bends their armor', () => {
    const r = fight([setup('velite', 3, 6, still)], [dummy(3, 2), dummy(3, 1)]);
    const first = casts(r, 'velite')[0]!;
    const bent = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'bent_pilum' && e.tick === first.tick,
    );
    expect(new Set(bent.map((e) => e.uid)).size).toBe(2);
  });

  it('Skirmisher: more damage on an enemy one of his allies stands beside', () => {
    const alone = fight([setup('velite', 3, 6, quiet)], [dummy(3, 2)]);
    const engaged = fight([setup('velite', 3, 6, quiet), setup('t_archer', 3, 3, still)], [dummy(3, 2)]);
    const hit = (r: BattleResult) =>
      eventsOf(r, 'damage').find((e) => e.source === uidOf(r, 'velite') && e.cause === 'attack')!.amount;
    const v = ctx.content.db.units.velite!.passive!.stats!.flat!.vsEngagedPct!;
    expect(hit(engaged) / hit(alone)).toBeCloseTo(1 + v / 100, 1);
  });
});

describe('the Signifer line', () => {
  it('Raise the Standard plants a standard that hastens the allies around it', () => {
    const r = fight([setup('signifer', 3, 6, still), setup('t_dummy', 4, 6, still)], [dummy(3, 1)]);
    const spawned = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'legion_standard');
    expect(spawned.length).toBeGreaterThan(0);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'rallied')).toBe(true);
  });

  it('the Eagle Bearer raises her fallen standard again at once, the first time only', () => {
    const r = battle(
      [setup('eagle_bearer', 0, 7, { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })],
      [
        setup('t_striker', 0, 4, { bonus: { flat: { attackDamage: 90000 } } }),
        setup('t_striker', 1, 4, { bonus: { flat: { attackDamage: 90000 } } }),
      ],
    );
    const raised = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'eagle_standard');
    const fell = eventsOf(r, 'unitDied').filter((e) => e.uid === raised[0]?.uid);
    expect(fell).toHaveLength(1);
    expect(raised[1]?.tick).toBe(fell[0]!.tick);
  });
});

describe('the Optio line', () => {
  it('Gladius Drill stabs three times, harder with allies beside him', () => {
    const stabs = (r: BattleResult) => {
      const c = casts(r, 'optio')[0]!;
      return eventsOf(r, 'damage').filter(
        (e) => e.tick === c.tick && e.source === uidOf(r, 'optio') && e.cause === 'ability',
      );
    };
    const alone = stabs(fight([setup('optio', 3, 3, still)], [dummy(3, 2)]));
    const flanked = stabs(fight([setup('optio', 3, 3, still), setup('t_dummy', 2, 3, still)], [dummy(3, 2)]));
    expect(alone).toHaveLength(3);
    expect(flanked[0]!.amount / alone[0]!.amount).toBeCloseTo(1.15, 1);
  });

  it('Close Ranks: an ally beside him dies and he attacks faster', () => {
    const r = fight(
      [setup('optio', 3, 5, quiet), setup('t_frail', 4, 5, still)],
      [setup('t_archer', 4, 2, still)],
    );
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'close_ranks')).toBe(true);
  });
});

describe('the Centurion line', () => {
  it('Hold the Line swaps him with a hurt ally beside him and blocks', () => {
    const hurt = setup('t_dummy', 4, 5, { ...still, hpPct: 0.5 });
    const r = fight([setup('centurion', 3, 5, still), hurt], [setup('t_striker', 3, 4, still)]);
    const cast = casts(r, 'centurion')[0]!;
    const moved = eventsOf(r, 'unitMoved').filter((e) => e.tick === cast.tick);
    expect(new Set(moved.map((e) => e.uid))).toEqual(new Set([uidOf(r, 'centurion'), uidOf(r, 't_dummy')]));
  });

  it('Vine Staff: allies beside him deal more', () => {
    const r = fight([setup('centurion', 3, 5, quiet), setup('t_dummy', 4, 5, still)], [dummy(3, 1)]);
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.status === 'vine_staff' && e.uid === uidOf(r, 't_dummy')),
    ).toBe(true);
  });
});

describe('the Legate line', () => {
  it('Form Testudo pulls the Legion in around him and shields each', () => {
    const team = [setup('legate', 3, 6, still), setup('velite', 0, 7, still), setup('optio', 7, 7, still)];
    const r = fight(team, [setup('t_striker', 3, 5, still)]);
    const cast = casts(r, 'legate')[0]!;
    const moved = eventsOf(r, 'unitMoved').filter((e) => e.tick === cast.tick);
    expect(new Set(moved.map((e) => e.uid))).toEqual(new Set([uidOf(r, 'velite'), uidOf(r, 'optio')]));
    const shields = eventsOf(r, 'shield').filter((e) => e.tick === cast.tick);
    expect(shields.length).toBeGreaterThanOrEqual(3);
  });

  it('Triumph: an enemy dies and every ally gets a shield', () => {
    const r = fight(
      [setup('legate', 3, 5, quiet), setup('t_dummy', 4, 5, still)],
      [setup('t_frail', 3, 4, still)],
    );
    const died = eventsOf(r, 'unitDied')[0]!;
    expect(eventsOf(r, 'shield').filter((e) => e.tick === died.tick).length).toBe(2);
  });
});

describe('the wall pips (spec 0116)', () => {
  it('report how many neighbours the wall counts, and drop when one dies', () => {
    const team = [
      setup('optio', 3, 5, quiet),
      setup('velite', 2, 5, quiet),
      setup('signifer', 4, 5, quiet),
      setup('t_frail', 3, 4, still),
    ];
    // Four Legion units: velite, signifer and optio, plus a centurion far off.
    const r = fight(
      [...team, setup('centurion', 7, 7, quiet)],
      [setup('t_archer', 3, 1, { bonus: { flat: { moveSpeed: -100, range: 10 } } })],
    );
    const optio = uidOf(r, 'optio');
    const walls = eventsOf(r, 'statusApplied').filter((e) => e.uid === optio && e.status === 'wall');
    expect(walls[0]!.stacks).toBe(3);
    expect(walls.some((e) => e.stacks === 2)).toBe(true);
  });
});

describe('Skirmisher counts fighters only (review 2026-12-13)', () => {
  it('a standard beside the target does not engage it', () => {
    const hit = (r: BattleResult) =>
      eventsOf(r, 'damage').find((e) => e.source === uidOf(r, 'velite') && e.cause === 'attack')!.amount;
    const alone = fight([setup('velite', 3, 6, quiet)], [dummy(3, 2)]);
    const standard = fight([setup('velite', 3, 6, quiet), setup('legion_standard', 3, 3)], [dummy(3, 2)]);
    expect(hit(standard)).toBe(hit(alone));
  });
});
