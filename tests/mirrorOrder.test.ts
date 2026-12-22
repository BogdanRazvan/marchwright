import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Mirror Order (spec 0123): the mirrors, the copied cast, and each line's skill and passive, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: a member that only stands there. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Fights, never casts: to see a passive alone. */
const noCast = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
/** Casts at once and often: to see a skill. */
const caster = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 200 } } };
/** An enemy zapper that casts its 220 magic hit at once and often, never hits, and outlasts its reflections. */
const zapAgain = {
  bonus: { flat: { moveSpeed: -100, startingMana: 1000, maxHp: 100000, attackDamage: -100000 } },
};
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'mirror')?.level ?? -1;
const casts = (r: BattleResult, unit: string, team: 'player' | 'enemy' = 'player') =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit, team) && !e.echo);
const hits = (r: BattleResult, from: number, to?: number) =>
  eventsOf(r, 'damage').filter((d) => d.source === from && (to === undefined || d.target === to));
const statuses = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === status);
const SIX = [
  'glass_novice',
  'shard_thrower',
  'lens_grinder',
  'silvered_sister',
  'echo',
  'kaleidoscope_child',
];
const trait = ctx.content.db.traits.mirror!.thresholds;

describe('the Mirror Order trait', () => {
  it('works from three members, again from five', () => {
    expect(level(SIX.slice(0, 2))).toBe(-1);
    expect(level(SIX.slice(0, 3))).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(1);
    expect(trait[0]!.mirror).toEqual({ charges: 5, pct: 250 });
    expect(trait[1]!.mirror).toEqual({ charges: 5, pct: 250, copy: true });
  });

  it('sends enemy skills back at its caster while its mirrors last, then lets them through', () => {
    const team = [
      setup('glass_novice', 3, 4, quiet),
      setup('shard_thrower', 0, 5, quiet),
      setup('lens_grinder', 6, 5, quiet),
    ];
    const zapper = setup('t_zapper', 3, 3, {
      bonus: { flat: { moveSpeed: -100, attackDamage: -100000, startingMana: 1000, maxHp: 100000 } },
    });
    const r = fight(team, [zapper]);
    const novice = uidOf(r, 'glass_novice');
    const z = uidOf(r, 't_zapper', 'enemy');
    const onNovice = hits(r, z, novice).filter((d) => d.cause === 'ability');
    // Five mirrors at the first tier: five zaps go back, the sixth lands.
    expect(onNovice.slice(0, 5).map((d) => d.amount)).toEqual([0, 0, 0, 0, 0]);
    expect(onNovice[5]!.amount).toBeGreaterThan(0);
    const back = hits(r, novice, z).filter((d) => d.cause === 'reflect');
    expect(back).toHaveLength(5);
    // At 250% of the 220 zap.
    expect(back[0]!.amount).toBe(550);
    // No trait, no mirror: the first zap lands.
    const bare = fight([setup('glass_novice', 3, 4, quiet)], [zapper]);
    const first = hits(bare, uidOf(bare, 't_zapper', 'enemy'), uidOf(bare, 'glass_novice'))[0]!;
    expect(first.amount).toBeGreaterThan(0);
  });

  it('at five, a member uses the last enemy skill as its next cast', () => {
    const team = SIX.slice(0, 5).map((id, i) => setup(id, i, 5, quiet));
    team[0] = setup('glass_novice', 0, 5, {
      bonus: { flat: { moveSpeed: -100, attackDamage: -100000, maxMana: 300, manaRegen: 50 } },
    });
    const r = fight(team, [setup('t_zapper', 0, 4, zapAgain)]);
    const zapTick = casts(r, 't_zapper', 'enemy')[0]!.tick;
    const after = casts(r, 'glass_novice').find((c) => c.tick > zapTick);
    expect(after?.ability).toBe('t_zap');
    // Below five, no copy.
    const three = SIX.slice(0, 3).map((id, i) => setup(id, i, 5, quiet));
    three[0] = team[0]!;
    const r3 = fight(three, [setup('t_zapper', 0, 4, zapAgain)]);
    expect(casts(r3, 'glass_novice').every((c) => c.ability === 'silver_ward')).toBe(true);
  });
});

describe('the Mirror Order lines', () => {
  it('Silver Ward: mirrors on him and allies near him, and a shield on him', () => {
    const r = fight(
      [setup('glass_novice', 3, 5, caster), setup('t_dummy', 4, 5, still), setup('t_dummy', 0, 0, still)],
      [dummy(3, 1)],
    );
    const me = uidOf(r, 'glass_novice');
    const near = eventsOf(r, 'unitSpawned').filter((s) => s.def === 't_dummy' && s.team === 'player');
    expect(statuses(r, me, 'mirror').length).toBeGreaterThan(0);
    expect(statuses(r, near[0]!.uid, 'mirror').length).toBeGreaterThan(0);
    expect(statuses(r, near[1]!.uid, 'mirror')).toHaveLength(0);
    expect(eventsOf(r, 'shield').some((s) => s.target === me)).toBe(true);
  });

  it('Polished Plate: a ranged hit on him goes partly back at the shooter', () => {
    const r = fight([setup('glass_novice', 3, 5, quiet)], [setup('t_archer', 3, 2, still)]);
    const back = hits(r, uidOf(r, 'glass_novice'), uidOf(r, 't_archer', 'enemy')).filter(
      (d) => d.cause !== 'attack',
    );
    expect(back.length).toBeGreaterThan(0);
    expect(back[0]!.amount).toBeGreaterThan(0);
    const melee = fight([setup('glass_novice', 3, 5, quiet)], [setup('t_striker', 3, 4, still)]);
    expect(hits(melee, uidOf(melee, 'glass_novice')).filter((d) => d.cause !== 'attack')).toHaveLength(0);
  });

  it('Shatter: hits the target and the enemies next to it', () => {
    const r = fight([setup('shard_thrower', 3, 5, caster)], [dummy(3, 2), dummy(4, 2), dummy(0, 0)]);
    const cast = casts(r, 'shard_thrower')[0]!;
    const hit = new Set(
      hits(r, uidOf(r, 'shard_thrower'))
        .filter((d) => d.tick === cast.tick)
        .map((d) => d.target),
    );
    expect(hit.size).toBe(2);
  });

  it('Splinters: each hit also strikes one enemy next to the target', () => {
    const r = fight([setup('shard_thrower', 3, 5, noCast)], [dummy(3, 2), dummy(4, 2)]);
    const me = uidOf(r, 'shard_thrower');
    const first = hits(r, me).find((d) => d.cause === 'attack')!;
    const same = hits(r, me).filter((d) => d.tick === first.tick && d.target !== first.target);
    expect(same).toHaveLength(1);
  });

  it('Focus Beam: hits along a line and sharpens the lens, stacking', () => {
    const r = fight([setup('lens_grinder', 3, 5, caster)], [dummy(3, 3), dummy(3, 2)]);
    const me = uidOf(r, 'lens_grinder');
    const cast = casts(r, 'lens_grinder')[0]!;
    const hit = new Set(
      hits(r, me)
        .filter((d) => d.tick === cast.tick)
        .map((d) => d.target),
    );
    expect(hit.size).toBe(2);
    const focus = statuses(r, me, 'focus');
    expect(Math.max(...focus.map((f) => f.stacks ?? 1))).toBe(5);
  });

  it('Burning Glass: every third hit burns', () => {
    const r = fight([setup('lens_grinder', 3, 5, noCast)], [dummy(3, 2)]);
    const target = uidOf(r, 't_dummy', 'enemy');
    const attacks = hits(r, uidOf(r, 'lens_grinder'), target).filter((d) => d.cause === 'attack');
    const burns = eventsOf(r, 'statusApplied').filter((s) => s.uid === target && s.status === 'fire');
    expect(burns.length).toBeGreaterThan(0);
    expect(burns[0]!.tick).toBe(attacks[2]!.tick);
  });

  it('Twin Light: heals the most hurt ally, then a second', () => {
    const hurt = { bonus: { flat: { moveSpeed: -100 } }, hpPct: 40 } as Partial<BattleUnitSetup>;
    const r = fight(
      [setup('silvered_sister', 3, 5, caster), setup('t_dummy', 2, 5, hurt), setup('t_dummy', 4, 5, hurt)],
      [dummy(3, 1)],
    );
    const cast = casts(r, 'silvered_sister')[0]!;
    const heals = eventsOf(r, 'heal').filter(
      (h) => h.source === uidOf(r, 'silvered_sister') && h.tick === cast.tick,
    );
    expect(heals.length).toBe(2);
    expect(heals[0]!.amount).toBeGreaterThan(heals[1]!.amount);
  });

  it('Silvering: every second cast gives the most hurt ally a mirror', () => {
    const r = fight([setup('silvered_sister', 3, 5, caster)], [dummy(3, 1)]);
    const me = uidOf(r, 'silvered_sister');
    const second = casts(r, 'silvered_sister')[1]!;
    const first = casts(r, 'silvered_sister')[0]!;
    expect(statuses(r, me, 'mirror').filter((s) => s.tick === first.tick)).toHaveLength(0);
    expect(statuses(r, me, 'mirror').some((s) => s.tick === second.tick)).toBe(true);
  });

  it('Reflection: he takes on the stronger enemy stats and look, then strikes', () => {
    const big = { bonus: { flat: { moveSpeed: -100, attackDamage: 400, armor: 200 } } };
    const r = fight([setup('echo', 3, 5, caster)], [setup('t_striker', 3, 4, big)]);
    const me = uidOf(r, 'echo');
    const mimic = statuses(r, me, 'mimic');
    expect(mimic.length).toBeGreaterThan(0);
    expect(mimic[0]!.source).toBe(uidOf(r, 't_striker', 'enemy'));
    expect(eventsOf(r, 'statusEnded').some((s) => s.uid === me && s.status === 'mimic')).toBe(true);
    const cast = casts(r, 'echo')[0]!;
    const strike = hits(r, me).find((d) => d.tick === cast.tick && d.cause === 'ability')!;
    // Echo's own 150% of a 400+ blade: far over what his own attack would give.
    const own = ctx.content.db.units.echo!.stats.attackDamage;
    expect(strike.amount).toBeGreaterThan(own * 2);
  });

  it('Mirror Step: when his mirror sends a skill back, he leaps to the caster and strikes', () => {
    const team = [
      setup('echo', 3, 5, noCast),
      setup('glass_novice', 0, 5, quiet),
      setup('shard_thrower', 6, 5, quiet),
    ];
    const r = fight(team, [setup('t_zapper', 3, 4, zapAgain)]);
    const me = uidOf(r, 'echo');
    const z = uidOf(r, 't_zapper', 'enemy');
    expect(hits(r, me, z).some((d) => d.cause === 'reflect')).toBe(true);
    const step = eventsOf(r, 'damage').filter(
      (d) => d.source === me && d.target === z && d.cause !== 'reflect',
    );
    expect(step.length).toBeGreaterThan(0);
  });

  it('Kaleidoscope: splits off shards up to the cap, then mirrors them', () => {
    const r = fight([setup('kaleidoscope_child', 3, 5, caster)], [dummy(3, 0)]);
    const shards = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'glass_shard' && s.team === 'player');
    // Prism Heart's shard and the first cast's at once, then up to the cap and no further until one breaks.
    expect(shards.filter((s) => s.tick === 0)).toHaveLength(2);
    const firstDeath =
      eventsOf(r, 'unitDied').find((d) => shards.some((s) => s.uid === d.uid))?.tick ?? Infinity;
    expect(shards.filter((s) => s.tick < firstDeath)).toHaveLength(3);
    expect(shards.some((s) => statuses(r, s.uid, 'mirror').length > 0)).toBe(true);
  });

  it('Prism Heart: starts with a shard, and a broken shard gives him a mirror', () => {
    const r = fight(
      [setup('kaleidoscope_child', 3, 5, quiet)],
      [setup('t_archer', 3, 0, { bonus: { flat: { moveSpeed: -100, range: 10, attackDamage: 5000 } } })],
    );
    const first = eventsOf(r, 'unitSpawned').find((s) => s.def === 'glass_shard');
    expect(first?.tick).toBe(0);
    const died = eventsOf(r, 'unitDied').find((d) => d.uid === first!.uid);
    if (died)
      expect(statuses(r, uidOf(r, 'kaleidoscope_child'), 'mirror').some((s) => s.tick >= died.tick)).toBe(
        true,
      );
  });

  it('Brittle: a breaking shard hurts the enemies next to it', () => {
    const r = fight(
      [setup('kaleidoscope_child', 0, 5, quiet)],
      [setup('t_striker', 1, 4, { bonus: { flat: { moveSpeed: -100, attackDamage: 5000 } } })],
    );
    const shard = eventsOf(r, 'unitSpawned').find((s) => s.def === 'glass_shard')!;
    const died = eventsOf(r, 'unitDied').find((d) => d.uid === shard.uid);
    expect(died).toBeDefined();
    expect(hits(r, shard.uid).some((d) => d.tick === died!.tick)).toBe(true);
  });
});
