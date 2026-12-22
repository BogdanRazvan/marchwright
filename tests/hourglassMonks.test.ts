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
    expect(trait.map((t) => t.rewind)).toEqual([{ sec: 3 }, { sec: 5 }, { sec: 10, enemyMana: true }]);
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
  it('Clock Knight: swings at every enemy next to him and holds them; strikes hard on the hour', () => {
    const r = fight([setup('clock_knight', 3, 3, caster)], [dummy(3, 2), dummy(4, 2)]);
    const knight = uidOf(r, 'clock_knight');
    for (const d of eventsOf(r, 'unitSpawned').filter((s) => s.team === 'enemy'))
      expect(hits(r, knight, d.uid).some((h) => h.cause === 'ability')).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((s) => s.status === 'taunt' && s.source === knight)).toBe(true);
    const plain = fight([setup('clock_knight', 3, 3, noCast)], [dummy(3, 2)]);
    const k = uidOf(plain, 'clock_knight');
    const blows = hits(plain, k).filter((h) => h.tick === 12 * tps);
    expect(blows.some((h) => h.amount >= 6 * 52 - 1)).toBe(true);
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

  it('Sand Novice: quickens herself and her allies; mends the most hurt ally', () => {
    const r = fight([setup('sand_novice', 3, 5, caster), setup('clock_knight', 3, 4, quiet)], [dummy(3, 1)]);
    expect(statuses(r, uidOf(r, 'sand_novice'), 'quicken').length).toBeGreaterThan(0);
    expect(statuses(r, uidOf(r, 'clock_knight'), 'quicken').length).toBeGreaterThan(0);
    const hurt = fight([setup('sand_novice', 3, 3, noCast)], [setup('t_striker', 3, 2, still)]);
    const nov = uidOf(hurt, 'sand_novice');
    expect(eventsOf(hurt, 'heal').some((h) => h.source === nov && h.amount > 0)).toBe(true);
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

  it('Sundial Keeper: a beam of sun through his target; at noon the sun strikes a row', () => {
    const r = fight([setup('sundial_keeper', 3, 5, caster)], [dummy(3, 3), dummy(3, 2), dummy(3, 1)]);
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
