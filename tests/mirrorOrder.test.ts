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
    expect(trait[0]!.mirror).toEqual({ charges: 5, pct: 165 });
    expect(trait[1]!.mirror).toEqual({ charges: 5, pct: 165, copy: true });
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
    // At 165% of the 220 zap.
    expect(back[0]!.amount).toBe(363);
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

  it('Twin Light: heals the most hurt ally and links it to another, who gets a share', () => {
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
    expect(Math.max(...heals.map((h) => h.amount))).toBeGreaterThan(Math.min(...heals.map((h) => h.amount)));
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

describe('what each star adds (spec 0166)', () => {
  const tough = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
  const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } };
  const zap = (x: number, y: number) =>
    setup('t_zapper', x, y, {
      bonus: { flat: { moveSpeed: -100, startingMana: 1000, maxHp: 100000, attackDamage: -100000 } },
    });
  const enemies = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'enemy')
      .map((s) => s.uid);
  const pct = 1 / 100;

  it('Shard Thrower: each hit lodges a shard; the skill pulls them back through the enemies on the way', () => {
    const r = fight([setup('shard_thrower', 3, 5, still)], [setup('t_dummy', 3, 2, tough)]);
    const me = uidOf(r, 'shard_thrower');
    const cast = casts(r, 'shard_thrower')[0]!;
    const foe = enemies(r)[0]!;
    const lodged = statuses(r, foe, 'lodged_shard').filter((s) => s.tick <= cast.tick).length;
    const pulled = hits(r, me, foe).filter((d) => d.tick === cast.tick && d.cause === 'ability');
    expect(lodged).toBeGreaterThan(2);
    expect(pulled).toHaveLength(Math.min(6, lodged));
  });

  it('Glass Archer: shards in an enemy that dies fly into the enemies near it', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 5, noCast)],
        [setup('t_dummy', 3, 2, { ...still, hpPct: 1 }), setup('t_dummy', 4, 1, tough)],
      );
      const [first, second] = enemies(r);
      const fell = eventsOf(r, 'unitDied').find((d) => d.uid === first);
      return fell ? statuses(r, second!, 'lodged_shard').some((s) => s.tick === fell.tick) : null;
    };
    expect(run('glass_archer')).toBe(true);
    expect(run('shard_thrower')).toBe(false);
  });

  it('Prism Archer: shards that hit three enemies give him a mirror', () => {
    const run = (id: string, n: number) => {
      const foes = [
        [3, 3],
        [2, 2],
        [4, 2],
      ]
        .slice(0, n)
        .map(([x, y]) => setup('t_dummy', x!, y!, tough));
      const r = fight([setup(id, 3, 5, still)], foes);
      return statuses(r, uidOf(r, id), 'mirror').length > 0;
    };
    expect(run('prism_archer', 3)).toBe(true);
    expect(run('prism_archer', 2)).toBe(false);
    expect(run('glass_archer', 3)).toBe(false);
  });

  it('Lens Grinder: the beam bounces off an ally with a mirror to the enemy nearest that ally', () => {
    const run = (id: string, mates: BattleUnitSetup[]) => {
      const r = fight(
        [...mates, setup(id, 0, 5, once)],
        [setup('t_dummy', 0, 3, tough), setup('t_dummy', 6, 3, tough), setup('t_dummy', 3, 2, tough)],
      );
      const at = casts(r, id)[0]!.tick;
      const [, side, mid] = enemies(r);
      const by = (uid: number) =>
        hits(r, uidOf(r, id), uid).filter((d) => d.tick === at && d.cause === 'ability').length;
      return [by(side!), by(mid!)];
    };
    // The Novice mirrors himself and the ally next to him first.
    const pair = (x: number) => [setup('glass_novice', x, 6, once), setup('t_dummy', x, 7, quiet)];
    expect(run('lens_grinder', [])).toEqual([0, 0]);
    expect(run('lens_grinder', pair(6))).toEqual([1, 0]);
    expect(run('lantern_lens', pair(6))).toEqual([2, 0]);
  });

  it('Sun Lens: an enemy hit by two beams of one cast catches fire', () => {
    const run = (id: string) => {
      const r = fight(
        [
          setup('glass_novice', 4, 5, once),
          setup(id, 3, 5, { bonus: { flat: { moveSpeed: -100, manaRegen: 60 } } }),
        ],
        [setup('t_dummy', 3, 3, tough)],
      );
      const cast = eventsOf(r, 'abilityCast')
        .filter((e) => e.uid === uidOf(r, id))
        .map((e) => e.tick);
      return statuses(r, enemies(r)[0]!, 'fire').some((s) => cast.includes(s.tick));
    };
    expect(run('sun_lens')).toBe(true);
    expect(run('lantern_lens')).toBe(false);
  });

  it('Mirror Monk: a mirror he gave shields its holder when it sends a skill back', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 5, once), setup('t_dummy', 3, 4, tough)],
        [zap(3, 3), setup('t_dummy', 4, 3, tough)],
      );
      const ally = uidOf(r, 't_dummy');
      const back = eventsOf(r, 'damage').find((d) => d.cause === 'reflect' && d.source === ally);
      const at = back?.tick ?? -1;
      return {
        shielded: eventsOf(r, 'shield').some((s) => s.target === ally && s.tick === at),
        around: hits(r, uidOf(r, id), enemies(r)[1]).some((d) => d.tick === at),
      };
    };
    expect(run('glass_novice')).toEqual({ shielded: false, around: false });
    expect(run('mirror_monk')).toEqual({ shielded: true, around: false });
    expect(run('speculum')).toEqual({ shielded: true, around: true });
  });

  it('Silvered Sister: while two allies are linked, a heal on either reaches the other', () => {
    const hurt = (hpPct: number) => ({ ...still, hpPct }) as Partial<BattleUnitSetup>;
    const r = fight([setup('silvered_sister', 3, 5, once), setup('t_dummy', 2, 5, hurt(30))], [dummy(3, 1)]);
    const at = casts(r, 'silvered_sister')[0]!.tick;
    const linked = eventsOf(r, 'statusApplied').filter((s) => s.status === 'twin_light' && s.tick === at);
    expect(new Set(linked.map((s) => s.uid)).size).toBe(2);
    const solo = fight(
      [
        setup('silvered_sister', 3, 5, once),
        setup('t_dummy', 2, 5, hurt(30)),
        setup('t_dummy', 4, 5, hurt(40)),
      ],
      [dummy(3, 1)],
      2,
    );
    const heals = eventsOf(solo, 'heal').filter((h) => h.tick === casts(solo, 'silvered_sister')[0]!.tick);
    const share = ctx.content.db.abilities.twin_light!.steps[0]!.effects.find((e) => e.type === 'twin')!;
    if (heals.length === 2)
      expect(heals[0]!.amount / heals[1]!.amount).toBeCloseTo(
        Number(share.type === 'twin' ? share.pct : 0) * pct,
        1,
      );
  });

  it('Doppel: each cast leaves a glass double that taunts, stands a few seconds, and does nothing', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 3, once)],
        [setup('t_dummy', 3, 2, tough), setup('t_dummy', 2, 2, tough)],
      );
      const copies = eventsOf(r, 'unitSpawned')
        .filter((s) => s.def === id && s.team === 'player')
        .slice(1);
      return { r, copies };
    };
    expect(run('echo').copies).toHaveLength(0);
    const { r, copies } = run('doppel');
    const copy = copies[0]!;
    expect(copy.maxHp).toBeLessThan(0.3 * eventsOf(r, 'unitSpawned')[0]!.maxHp);
    expect(eventsOf(r, 'statusApplied').some((s) => s.status === 'taunt' && s.source === copy.uid)).toBe(
      true,
    );
    const gone = eventsOf(r, 'unitDied').find((d) => d.uid === copy.uid)!;
    expect(gone.tick - copy.tick).toBeLessThanOrEqual(3 * ctx.config.battle.ticksPerSecond);
    expect(hits(r, copy.uid)).toHaveLength(0);
  });

  it('Perfect Copy: the enemy he copies loses what he took', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 3, once)],
        [
          setup('t_striker', 3, 2, {
            bonus: { flat: { moveSpeed: -100, maxHp: 100000, attackDamage: 2000 } },
          }),
        ],
      );
      return statuses(r, enemies(r)[0]!, 'copied_out').length > 0;
    };
    expect(run('perfect_copy')).toBe(true);
    expect(run('doppel')).toBe(false);
  });

  it('Kaleidoscope: a broken shard makes the enemies next to it bleed', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 7, noCast)],
        [setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: 400, maxHp: 100000 } } })],
      );
      return statuses(r, enemies(r)[0]!, 'bleed').length > 0;
    };
    expect(run('kaleidoscope')).toBe(true);
    expect(run('kaleidoscope_child')).toBe(false);
  });

  it('The Shattered One: when he would die a shard breaks in his place, twice at most', () => {
    const run = (id: string) => {
      const r = fight(
        [setup(id, 3, 5, { ...noCast, hpPct: 1 })],
        [
          setup('t_striker', 3, 4, {
            bonus: { flat: { attackDamage: 9000, attackSpeed: 2, maxHp: 1000000 } },
          }),
        ],
      );
      const me = uidOf(r, id);
      return eventsOf(r, 'unitRevived').filter((e) => e.uid === me).length;
    };
    expect(run('kaleidoscope')).toBe(0);
    const times = run('the_shattered_one');
    expect(times).toBeGreaterThan(0);
    expect(times).toBeLessThanOrEqual(2);
  });
});

describe('links, shards and copies end when they should (spec 0166)', () => {
  const rested = { bonus: { flat: { moveSpeed: -100 } } };

  it('Twin Light ends on screen as well', () => {
    const r = simulate(
      {
        seed: 1,
        player: [
          setup('silvered_sister', 3, 7, {
            bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: -1000 } },
          }),
          setup('t_dummy', 3, 5, rested),
        ],
        enemy: [setup('t_dummy', 3, 0, rested)],
      },
      ctx,
    );
    const on = eventsOf(r, 'statusApplied').filter((s) => s.status === 'twin_light');
    expect(on).toHaveLength(2);
    for (const s of on)
      expect(
        eventsOf(r, 'statusEnded').some(
          (e) => e.uid === s.uid && e.status === 'twin_light' && e.tick === s.untilTick,
        ),
      ).toBe(true);
  });

  it('two Shard Throwers each lodge up to their own limit', () => {
    const r = simulate(
      {
        seed: 1,
        player: [2, 4].map((x) =>
          setup('shard_thrower', x, 4, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } }),
        ),
        enemy: [setup('t_dummy', 3, 2, rested)],
      },
      ctx,
    );
    for (const s of eventsOf(r, 'unitSpawned').filter((u) => u.def === 'shard_thrower'))
      expect(
        eventsOf(r, 'statusApplied').filter((e) => e.status === 'lodged_shard' && e.source === s.uid),
      ).toHaveLength(6);
  });

  it('a Dream Knight can’t rouse a glass double, nor throw its stillness at an enemy', () => {
    const r = simulate(
      {
        seed: 1,
        player: [
          setup('doppel', 3, 5, {
            bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 30, maxHp: 50000 } },
          }),
          setup('dream_knight', 4, 5, {
            bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 60, maxHp: 50000 } },
          }),
        ],
        enemy: [setup('t_dummy', 3, 3, rested)],
      },
      ctx,
    );
    const doubles = eventsOf(r, 'unitSpawned')
      .filter((s) => s.def === 'doppel' && s.tick > 0)
      .map((s) => s.uid);
    expect(doubles.length).toBeGreaterThan(0);
    expect(eventsOf(r, 'attack').filter((a) => doubles.includes(a.uid))).toEqual([]);
    const foe = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'statusApplied').filter((s) => s.uid === foe && s.status === 'stun')).toEqual([]);
  });
});
