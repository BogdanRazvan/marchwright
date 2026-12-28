import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { BOARD_H } from '../src/core/board';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Dragon Cult (spec 0122): the egg, its hatching, and each line's skill and passive, in battle. */
const tps = ctx.config.battle.ticksPerSecond;
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: a cultist that only stands there. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Fights, never casts: to see a passive alone. */
const noCast = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
/** Casts at once and often, never hits: to see a skill alone. */
const caster = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 200 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'cult')?.level ?? -1;
const spawned = (r: BattleResult, def: string, team: 'player' | 'enemy' = 'player') =>
  eventsOf(r, 'unitSpawned').filter((e) => e.def === def && e.team === team);
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const eggMana = (r: BattleResult) => eventsOf(r, 'mana').filter((e) => e.uid === uidOf(r, 'dragon_egg'));
const hatchTick = (r: BattleResult, dragon: string) => spawned(r, dragon)[0]?.tick;
/** A melee foe standing next to the egg, out of reach of everyone else. */
const nextToEgg = setup('t_striker', 2, BOARD_H - 1, still);
const SIX = ['acolyte', 'scale_guard', 'ember_monk', 'kobold_digger', 'hoard_keeper', 'wyvern_rider'];
const egg = ctx.content.db.traits.cult!.thresholds;

describe('the Dragon Cult trait', () => {
  it('works from two cultists, again from four and from six', () => {
    expect(level(SIX.slice(0, 1))).toBe(-1);
    expect(level(SIX.slice(0, 2))).toBe(0);
    expect(level(SIX.slice(0, 4))).toBe(1);
    expect(level(SIX)).toBe(2);
  });

  it('puts the egg in the middle of the back row, and only with the trait', () => {
    const r = fight([setup('acolyte', 1, 5, quiet), setup('scale_guard', 2, 5, quiet)], [dummy()]);
    const e = spawned(r, 'dragon_egg');
    expect(e).toHaveLength(1);
    expect(e[0]!.cell.y).toBe(BOARD_H - 1);
    expect(spawned(fight([setup('acolyte', 1, 5, quiet)], [dummy()]), 'dragon_egg')).toHaveLength(0);
  });

  it('hatches each tier into its own dragon', () => {
    const tiers: [number, string][] = [
      [2, 'dragon_whelp'],
      [4, 'drake'],
      [6, 'great_dragon'],
    ];
    for (const [n, dragon] of tiers) {
      const team = SIX.slice(0, n).map((id, i) => setup(id, i, 5, caster));
      const r = fight(team, [dummy()]);
      expect(spawned(r, dragon), dragon).toHaveLength(1);
      expect(spawned(r, dragon)[0]!.cell).toEqual(spawned(r, 'dragon_egg')[0]!.cell);
      const left = eventsOf(r, 'unitDied').find((d) => d.uid === uidOf(r, 'dragon_egg'));
      expect(left?.left).toBe(true);
    }
  });

  it("the Bone Priest's Offering never kills the egg or the dragon (it takes other summons)", () => {
    const offered = (r: BattleResult) =>
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === 'offered')
        .map((e) => e.uid);
    // The egg, waiting: no cultist casts.
    const waiting = fight(
      [setup('acolyte', 1, 5, quiet), setup('scale_guard', 2, 5, quiet), setup('bone_priest', 5, 5, quiet)],
      [setup('t_dummy', 3, 2, still)],
    );
    expect(waiting.ticks).toBeGreaterThan(5 * 20);
    expect(offered(waiting)).not.toContain(uidOf(waiting, 'dragon_egg'));
    // Hatched: the dragon is the only summon on the board, and hurt allies go before it.
    const hatched = fight(
      [setup('acolyte', 1, 5, caster), setup('scale_guard', 2, 5, caster), setup('bone_priest', 5, 5, quiet)],
      [dummy()],
    );
    const dragon = spawned(hatched, 'dragon_whelp')[0]!;
    expect(hatched.ticks).toBeGreaterThan(dragon.tick + 5 * 20);
    expect(offered(hatched)).not.toContain(dragon.uid);
  });

  it('a cultist cast feeds the egg the tier amount; nothing else does', () => {
    const r = fight([setup('acolyte', 1, 5, quiet), setup('scale_guard', 2, 5, caster)], [dummy()]);
    const first = casts(r, 'scale_guard')[0]!.tick;
    expect(eggMana(r).find((m) => m.tick === first)?.mana).toBe(egg[0]!.egg!.feed);
    // Blows on the egg never feed it.
    const hit = fight([setup('acolyte', 0, 4, quiet), setup('scale_guard', 6, 4, quiet)], [nextToEgg]);
    expect(eventsOf(hit, 'damage').some((d) => d.target === uidOf(hit, 'dragon_egg'))).toBe(true);
    expect(eggMana(hit).every((m) => m.mana === 0)).toBe(true);
  });

  it('a broken egg never hatches', () => {
    const r = fight(
      [setup('acolyte', 0, 5, quiet), setup('scale_guard', 6, 5, quiet)],
      [setup('t_archer', 3, 2, { bonus: { flat: { moveSpeed: -100, range: 10, attackDamage: 5000 } } })],
    );
    expect(eventsOf(r, 'unitDied').some((d) => d.uid === uidOf(r, 'dragon_egg') && !d.left)).toBe(true);
    expect(spawned(r, 'dragon_whelp')).toHaveLength(0);
  });

  it('the dragon does not decide the battle', () => {
    const r = fight(
      [setup('acolyte', 3, 5, caster), setup('scale_guard', 4, 5, caster)],
      [setup('t_striker', 3, 2, { bonus: { flat: { attackDamage: 3000, attackSpeed: 3 } } })],
    );
    expect(spawned(r, 'dragon_whelp')).toHaveLength(1);
    expect(r.winner).toBe('enemy');
  });
});

describe('the lines', () => {
  it('Offering heals the most hurt ally and feeds the egg', () => {
    const r = fight(
      [setup('acolyte', 1, 5, caster), setup('scale_guard', 2, 5, { ...quiet, hpPct: 50 })],
      [dummy()],
    );
    const at = casts(r, 'acolyte')[0]!.tick;
    expect(eventsOf(r, 'heal').some((h) => h.tick === at && h.target === uidOf(r, 'scale_guard'))).toBe(true);
    // The cast's own feed and the Offering's.
    expect(eggMana(r).findLast((m) => m.tick === at)?.mana).toBe(egg[0]!.egg!.feed + 15);
  });

  it('Dragon Priest shields the egg', () => {
    const r = fight([setup('dragon_priest', 1, 5, caster), setup('scale_guard', 2, 5, quiet)], [dummy()]);
    const eggUid = uidOf(r, 'dragon_egg');
    expect(eventsOf(r, 'shield').some((s) => s.target === eggUid)).toBe(true);
  });

  it('Devotion feeds the egg when an ally near the acolyte dies', () => {
    const r = fight(
      [setup('acolyte', 3, 5, quiet), setup('scale_guard', 3, 4, { ...quiet, hpPct: 1 })],
      [setup('t_striker', 3, 3, still)],
    );
    const died = eventsOf(r, 'unitDied').find((d) => d.uid === uidOf(r, 'scale_guard'))!.tick;
    expect(eggMana(r).find((m) => m.tick === died)?.mana).toBe(20);
  });

  it('Devotion heals the most hurt ally when one dies near him, with or without an egg', () => {
    for (const extra of [['wyvern_rider'], []]) {
      const r = fight(
        [
          setup('acolyte', 3, 5, { ...noCast, hpPct: 50 }),
          setup('t_dummy', 3, 4, { ...quiet, hpPct: 1 }),
          ...extra.map((id) => setup(id, 7, 7, quiet)),
        ],
        [setup('t_striker', 3, 3, still)],
      );
      const died = eventsOf(r, 'unitDied').find((d) => d.uid === uidOf(r, 't_dummy'))!.tick;
      const heals = eventsOf(r, 'heal').filter((h) => h.tick === died && h.source === uidOf(r, 'acolyte'));
      expect(heals.map((h) => h.target)).toEqual([uidOf(r, 'acolyte')]);
    }
  });

  it('Sworn to the Egg also guards a ranged ally from a melee enemy, never from a ranged one', () => {
    const struck = (foe: BattleUnitSetup) => {
      const r = fight([setup('scale_guard', 6, 4, noCast), setup('t_archer', 0, 4, quiet)], [foe]);
      return eventsOf(r, 'damage').some((d) => d.source === uidOf(r, 'scale_guard') && d.tick < 5 * tps);
    };
    expect(struck(setup('t_striker', 0, 3, still))).toBe(true);
    expect(struck(setup('t_archer', 0, 1, { bonus: { flat: { moveSpeed: -100, range: 10 } } }))).toBe(false);
  });

  it("a kobold's hits take mana from the enemy, without an egg too", () => {
    const foe = setup('t_caster', 3, 3, {
      bonus: { flat: { ...still.bonus.flat, startingMana: 40, manaRegen: -100 } },
    });
    const r = fight([setup('kobold_digger', 3, 5, quiet)], [foe]);
    const kobold = spawned(r, 'kobold')[0]!.uid;
    const hit = eventsOf(r, 'damage').find((d) => d.source === kobold)!.tick;
    const mana = eventsOf(r, 'mana').filter((m) => m.uid === uidOf(r, 't_caster', 'enemy'));
    const at = mana.findIndex((m) => m.tick === hit);
    expect(mana[at]!.mana).toBe((mana[at - 1]?.mana ?? 40) - 2);
  });

  it("the Hoard Keeper's cast gives mana to the ally with the most, without an egg too", () => {
    const slow = { bonus: { flat: { moveSpeed: -100, attackDamage: -100000, manaRegen: -100 } } };
    const r = fight(
      [
        setup('hoard_keeper', 3, 5, caster),
        setup('t_caster', 1, 7, { bonus: { flat: { ...slow.bonus.flat, startingMana: 20 } } }),
        setup('t_caster', 5, 7, slow),
      ],
      [dummy()],
    );
    const at = casts(r, 'hoard_keeper')[0]!.tick;
    const [full, empty] = eventsOf(r, 'unitSpawned').filter((e) => e.def === 't_caster');
    const given = eventsOf(r, 'mana').filter((m) => m.tick === at);
    expect(given.some((m) => m.uid === full!.uid && m.mana >= 28)).toBe(true);
    expect(given.some((m) => m.uid === empty!.uid)).toBe(false);
  });

  it('once the dragon is out, what would feed the egg gives it mana', () => {
    const r = fight([setup('acolyte', 1, 5, quiet), setup('scale_guard', 2, 5, caster)], [dummy()]);
    const dragon = spawned(r, 'dragon_whelp')[0]!;
    const gains = casts(r, 'scale_guard')
      .filter((c) => c.tick > dragon.tick)
      .map((c) => {
        const mana = eventsOf(r, 'mana').filter((m) => m.uid === dragon.uid);
        const before = mana.findLast((m) => m.tick < c.tick)?.mana ?? 0;
        return (mana.findLast((m) => m.tick === c.tick)?.mana ?? before) - before;
      });
    expect(Math.max(...gains)).toBeGreaterThanOrEqual(egg[0]!.egg!.feed);
  });

  it('the Ember Monk and the Wyvern Rider attack faster from the start, without an egg', () => {
    for (const id of ['ember_monk', 'wyvern_rider']) {
      const base = ctx.content.db.units[id]!.stats.attackSpeed;
      const r = fight([setup(id, 3, 5, quiet)], [dummy()]);
      const first = r.statLog.find((s) => s.uid === uidOf(r, id))!;
      expect(first.stats.attackSpeed, id).toBeCloseTo(base * 1.1, 5);
    }
  });

  it('Wyrmshield shields the guard and the egg and taunts the enemies next to him', () => {
    const r = fight([setup('scale_guard', 3, 3, caster), setup('acolyte', 0, 5, quiet)], [dummy(3, 2)]);
    const at = casts(r, 'scale_guard')[0]!.tick;
    const shields = eventsOf(r, 'shield')
      .filter((s) => s.tick === at)
      .map((s) => s.target);
    expect(shields).toContain(uidOf(r, 'scale_guard'));
    expect(shields).toContain(uidOf(r, 'dragon_egg'));
    expect(
      eventsOf(r, 'statusApplied').some((s) => s.tick === at && s.uid === uidOf(r, 't_dummy', 'enemy')),
    ).toBe(true);
  });

  it('Sworn to the Egg leaps at whoever strikes the egg', () => {
    const r = fight([setup('scale_guard', 6, 4, noCast), setup('acolyte', 0, 4, quiet)], [nextToEgg]);
    const archer = uidOf(r, 't_striker', 'enemy');
    const struck = eventsOf(r, 'damage').find((d) => d.target === uidOf(r, 'dragon_egg'))!.tick;
    expect(
      eventsOf(r, 'damage').some(
        (d) => d.tick === struck && d.source === uidOf(r, 'scale_guard') && d.target === archer,
      ),
    ).toBe(true);
  });

  it("Dragon's Breath burns a line of enemies", () => {
    const r = fight(
      [setup('ember_monk', 3, 3, caster), setup('acolyte', 0, 5, quiet)],
      [dummy(3, 2), dummy(3, 1), dummy(3, 0)],
    );
    const at = casts(r, 'ember_monk')[0]!.tick;
    expect(
      eventsOf(r, 'damage').filter((d) => d.tick === at && d.source === uidOf(r, 'ember_monk')).length,
    ).toBe(3);
  });

  it('Kindled and Wyrm Bond wake when the egg hatches', () => {
    const r = fight(
      [
        setup('ember_monk', 1, 5, noCast),
        setup('wyvern_rider', 2, 5, quiet),
        setup('acolyte', 3, 5, caster),
        setup('scale_guard', 4, 5, caster),
      ],
      [dummy()],
    );
    const at = hatchTick(r, 'drake')!;
    expect(at).toBeDefined();
    const on = (unit: string, status: string) =>
      eventsOf(r, 'statusApplied').some(
        (s) => s.uid === uidOf(r, unit) && s.status === status && s.tick === at,
      );
    expect(on('ember_monk', 'kindled')).toBe(true);
    expect(on('wyvern_rider', 'wyrm_bond')).toBe(true);
  });

  it('Dig Up and Tunnel Crew bring kobolds, whose hits feed the egg', () => {
    const r = fight([setup('kobold_digger', 1, 5, quiet), setup('acolyte', 2, 5, quiet)], [dummy(3, 4)]);
    expect(spawned(r, 'kobold').length).toBeGreaterThanOrEqual(1);
    const kobold = spawned(r, 'kobold')[0]!.uid;
    const hit = eventsOf(r, 'damage').find((d) => d.source === kobold)!.tick;
    expect(eggMana(r).find((m) => m.tick === hit)?.mana).toBe(4);
    // Tunnel Crew's one, then Dig Up's: two standing at most.
    const dig = fight([setup('kobold_digger', 1, 5, caster), setup('acolyte', 2, 5, quiet)], [dummy()]);
    expect(spawned(dig, 'kobold').filter((e) => e.tick <= 10).length).toBe(2);
  });

  it('Tribute drains the enemy with the most mana into the egg', () => {
    const r = fight(
      // A vanguard beside him: two mystics would echo the cast.
      [setup('hoard_keeper', 3, 5, caster), setup('scale_guard', 0, 5, quiet)],
      [
        setup('t_caster', 1, 2, { bonus: { flat: { moveSpeed: -100, startingMana: 10 } } }),
        setup('t_caster', 5, 2, { bonus: { flat: { moveSpeed: -100, startingMana: 40 } } }),
      ],
    );
    const at = casts(r, 'hoard_keeper')[0]!.tick;
    const full = eventsOf(r, 'unitSpawned').filter((e) => e.team === 'enemy')[1]!.uid;
    expect(eventsOf(r, 'damage').some((d) => d.tick === at && d.target === full)).toBe(true);
    // The cast's feed, and the 20 it took.
    expect(eggMana(r).findLast((m) => m.tick === at)?.mana).toBe(egg[0]!.egg!.feed + 20);
  });

  it("Dragon's Hoard makes the hatched dragon bigger", () => {
    const base = fight([setup('acolyte', 1, 5, caster), setup('scale_guard', 2, 5, caster)], [dummy()]);
    const rich = fight([setup('acolyte', 1, 5, caster), setup('hoard_keeper', 2, 5, caster)], [dummy()]);
    const hp = (r: BattleResult) => spawned(r, 'dragon_whelp')[0]!.maxHp;
    expect(hp(rich)).toBeCloseTo(hp(base) * 1.15, 0);
  });

  it('Sky Dive leaps on the enemy with the most mana and empties it', () => {
    const r = fight(
      [setup('wyvern_rider', 3, 5, caster), setup('acolyte', 0, 5, quiet)],
      [
        setup('t_caster', 1, 2, { bonus: { flat: { moveSpeed: -100, startingMana: 10 } } }),
        setup('t_caster', 5, 1, { bonus: { flat: { moveSpeed: -100, startingMana: 40 } } }),
      ],
    );
    const at = casts(r, 'wyvern_rider')[0]!.tick;
    const full = eventsOf(r, 'unitSpawned').filter((e) => e.team === 'enemy')[1]!.uid;
    expect(eventsOf(r, 'damage').some((d) => d.tick === at && d.target === full)).toBe(true);
    expect(eventsOf(r, 'mana').some((m) => m.uid === full && m.tick === at && m.mana === 0)).toBe(true);
  });
});

describe('what each star changes (spec 0166)', () => {
  const pulses = (r: BattleResult) => eventsOf(r, 'zonePulsed');
  const key = (c: { x: number; y: number }) => `${c.x},${c.y}`;
  /** One cast, then no more: what a single skill leaves behind. */
  const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, attackDamage: -10 } } };

  it("the Ember Monk's breath leaves the target's cell and the two behind it burning, and the fire feeds the egg", () => {
    const r = fight([setup('ember_monk', 3, 4, once), setup('acolyte', 0, 7, quiet)], [dummy(3, 3)]);
    const at = casts(r, 'ember_monk')[0]!.tick;
    const lit = new Set(
      pulses(r)
        .filter((z) => z.tick > at && z.tick <= at + 25)
        .map((z) => key(z.cell)),
    );
    expect(lit).toEqual(new Set(['3,3', '3,2', '3,1']));
    const second = pulses(r).find((z) => z.tick > at && z.cell.y === 3)!.tick;
    expect(eggMana(r).some((m) => m.tick === second)).toBe(true);
  });

  it("only the Flame Tongue's fire creeps on toward an enemy", () => {
    const cells = (unit: string) => {
      const r = fight([setup(unit, 3, 4, once), setup('acolyte', 0, 7, quiet)], [dummy(3, 3), dummy(6, 0)]);
      const at = casts(r, unit)[0]!.tick;
      return new Set(
        pulses(r)
          .filter((z) => z.tick > at && z.tick <= at + 75)
          .map((z) => key(z.cell)),
      );
    };
    expect(cells('ember_monk').size).toBe(3);
    // The target's cell and three behind it are in the line; what is beyond them is the spread.
    const spread = cells('flame_tongue');
    expect([...spread].some((c) => !c.startsWith('3,'))).toBe(true);
  });

  it("the Dragon Breath's ground erupts at the hatch, and goes out", () => {
    const run = (unit: string) =>
      fight(
        [setup(unit, 3, 4, caster), setup('acolyte', 1, 7, caster), setup('scale_guard', 0, 7, caster)],
        [dummy(3, 3)],
      );
    const burst = (r: BattleResult, unit: string) => {
      const at = spawned(r, 'dragon_whelp')[0]?.tick ?? spawned(r, 'drake')[0]!.tick;
      return eventsOf(r, 'damage').filter(
        (d) => d.tick === at && d.source === uidOf(r, unit) && d.damageType === 'magic',
      );
    };
    const r = run('dragon_breath');
    const at = (spawned(r, 'dragon_whelp')[0] ?? spawned(r, 'drake')[0])!.tick;
    expect(pulses(r).some((z) => z.tick === at && z.radius === 1)).toBe(true);
    expect(burst(r, 'dragon_breath').length).toBeGreaterThan(
      burst(run('flame_tongue'), 'flame_tongue').length,
    );
  });

  it('kobolds come up around the farthest enemy', () => {
    const r = fight(
      [setup('kobold_digger', 3, 7, caster), setup('acolyte', 0, 7, quiet)],
      [dummy(3, 5), dummy(3, 1)],
    );
    // The first came with the fight, beside him; the second he dug up.
    const dug = spawned(r, 'kobold')[1]!;
    expect(Math.max(Math.abs(dug.cell.x - 3), Math.abs(dug.cell.y - 1))).toBe(1);
  });

  it("the Kobold Chief's kobolds take mana from the enemy nearest them", () => {
    const run = (unit: string) => {
      const r = fight(
        [setup(unit, 3, 7, caster), setup('acolyte', 0, 7, quiet)],
        [
          setup('t_caster', 3, 1, {
            bonus: { flat: { moveSpeed: -100, startingMana: 40, manaRegen: -100 } },
          }),
        ],
      );
      const foe = eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy')!.uid;
      const at = casts(r, unit)[0]!.tick;
      const m = eventsOf(r, 'mana').filter((e) => e.uid === foe && e.tick <= at);
      return m.findLast((e) => e.tick === at)?.mana ?? 40;
    };
    expect(run('kobold_digger')).toBeGreaterThanOrEqual(40);
    expect(run('kobold_chief')).toBeLessThan(40);
  });

  it("a Kobold King's kobold that dies leaves a pit that roots the next enemy to step in", () => {
    const run = (unit: string) =>
      fight(
        [setup(unit, 3, 7, quiet), setup('acolyte', 0, 7, quiet)],
        [setup('t_striker', 3, 4), setup('t_striker', 4, 4), setup('t_striker', 2, 4)],
      );
    const rooted = (r: BattleResult) =>
      eventsOf(r, 'statusApplied').filter((s) => s.status === 'root' || s.status === 'rooted').length;
    expect(rooted(run('kobold_king'))).toBeGreaterThan(0);
    expect(rooted(run('kobold_chief'))).toBe(0);
  });

  it("the Gold Warden's tribute shields the egg", () => {
    const run = (unit: string) => {
      const r = fight(
        [setup(unit, 3, 5, once), setup('scale_guard', 0, 5, quiet)],
        [setup('t_caster', 3, 2, { bonus: { flat: { moveSpeed: -100, startingMana: 40 } } })],
      );
      const at = casts(r, unit)[0]!.tick;
      return eventsOf(r, 'shield').filter((s) => s.tick === at && s.target === uidOf(r, 'dragon_egg'));
    };
    expect(run('hoard_keeper')).toEqual([]);
    expect(run('gold_warden').length).toBe(1);
  });

  it('when the egg breaks, each cultist gains part of its mana with a Treasurer alive', () => {
    const gained = (unit: string) => {
      const r = fight(
        [setup(unit, 6, 5, quiet), setup('acolyte', 5, 7, quiet), setup('scale_guard', 4, 7, caster)],
        [setup('t_striker', 2, BOARD_H - 1, { bonus: { flat: { moveSpeed: -100, attackDamage: 2000 } } })],
      );
      const died = eventsOf(r, 'unitDied').find((d) => d.uid === uidOf(r, 'dragon_egg'))!;
      expect(died).toBeDefined();
      return eventsOf(r, 'mana').some((m) => m.tick === died.tick && m.uid === uidOf(r, 'acolyte'));
    };
    expect(gained('treasurer')).toBe(true);
    expect(gained('gold_warden')).toBe(false);
  });
});
