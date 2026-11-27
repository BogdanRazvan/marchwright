import { describe, expect, it } from 'vitest';
import { previewStats, teamTraits } from '../src/core/units';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

const firstCastTick = (r: ReturnType<typeof battle>, uid: number): number =>
  eventsOf(r, 'abilityCast').find((c) => c.uid === uid)?.tick ?? Infinity;

const stats = (def: string, items: string[], team: string[] = [def]) =>
  previewStats(ctx.content, ctx.config, def, items, {}, teamTraits(ctx.content, team))!;

describe('item effects', () => {
  it('Giantslayer: bonus damage from target max HP', () => {
    const r = battle([setup('t_striker', 2, 3, { items: ['giantslayer'] })], [setup('t_dummy', 2, 2)]);
    const bonus = eventsOf(r, 'damage').find((d) => d.cause === 'item' && d.source === uidOf(r, 't_striker'));
    expect(bonus?.amount).toBe(3000); // 3% of 100000
  });

  it('Thorn Gauntlet: reflects attack damage', () => {
    const r = battle([setup('t_dummy', 2, 3, { items: ['thorn_gauntlet'] })], [setup('t_striker', 2, 2)]);
    const enemy = uidOf(r, 't_striker', 'enemy');
    const reflect = eventsOf(r, 'damage').find((d) => d.cause === 'item' && d.target === enemy);
    expect(reflect).toBeDefined();
    expect(reflect!.amount).toBeGreaterThan(0);
  });

  it('Bloodfang: lifesteal on attacks', () => {
    const r = battle([setup('t_striker', 2, 3, { items: ['bloodfang'] })], [setup('t_striker', 2, 2)]);
    const me = uidOf(r, 't_striker');
    expect(eventsOf(r, 'heal').some((h) => h.source === me && h.target === me)).toBe(true);
  });

  it('Twinstrike: every third attack hits twice', () => {
    const r = battle([setup('t_striker', 2, 3, { items: ['twinstrike'] })], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_striker');
    const attacks = eventsOf(r, 'attack').filter((a) => a.uid === me && a.tick < 400).length;
    const hits = eventsOf(r, 'damage').filter(
      (d) => d.source === me && d.cause === 'attack' && d.tick < 400,
    ).length;
    expect(hits - attacks).toBeGreaterThanOrEqual(Math.floor(attacks / 3) - 1);
    expect(hits).toBeGreaterThan(attacks);
  });

  it('Spellblade: attacks after casting deal bonus damage', () => {
    const r = battle([setup('t_caster', 2, 3, { items: ['spellblade'] })], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_caster');
    const cast = firstCastTick(r, me);
    const procs = eventsOf(r, 'damage').filter((d) => d.source === me && d.cause === 'item');
    expect(procs.length).toBeGreaterThan(0);
    expect(procs.every((d) => d.tick > cast)).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((s) => s.status === 'spellblade')).toBe(true);
  });

  it('Battle Hymn: attacks grant extra mana (casts sooner)', () => {
    const base = battle([setup('t_caster', 2, 3)], [setup('t_dummy', 2, 2)]);
    const hymn = battle([setup('t_caster', 2, 3, { items: ['battle_hymn'] })], [setup('t_dummy', 2, 2)]);
    expect(firstCastTick(hymn, uidOf(hymn, 't_caster'))).toBeLessThan(
      firstCastTick(base, uidOf(base, 't_caster')),
    );
  });

  it('Bulwark Plate: flat reduction on every hit', () => {
    const r = battle([setup('t_dummy', 2, 3, { items: ['bulwark_plate'] })], [setup('t_striker', 2, 2)]);
    const hit = eventsOf(r, 'damage').find((d) => d.cause === 'attack' && d.target === uidOf(r, 't_dummy'));
    // 50 / tempo * 100/140, minus 14 flat
    expect(hit?.amount).toBe(Math.round(((50 / ctx.config.battle.attackTempo) * 100) / 140 - 14));
  });

  it("Guardian's Oath: shield on self and a smaller one on adjacent allies", () => {
    const r = battle(
      [
        setup('t_striker', 2, 4, { items: ['guardians_oath'] }),
        setup('t_dummy', 3, 4),
        setup('t_archer', 0, 5),
      ],
      [setup('t_dummy', 2, 0)],
    );
    const shields = eventsOf(r, 'shield').filter((s) => s.tick === 0);
    expect(shields.find((s) => s.target === uidOf(r, 't_striker'))?.amount).toBe(320);
    expect(shields.find((s) => s.target === uidOf(r, 't_dummy'))?.amount).toBe(160);
    expect(shields.find((s) => s.target === uidOf(r, 't_archer'))).toBeUndefined();
  });

  it('Riposte Buckler: dodges and counterattacks', () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['riposte_buckler'], bonus: { flat: { maxHp: 50000 } } })],
      [setup('t_striker', 2, 2, { bonus: { flat: { maxHp: 50000 } } })],
    );
    const dodges = eventsOf(r, 'dodge');
    expect(dodges.length).toBeGreaterThan(0);
    const me = uidOf(r, 't_striker');
    const counters = dodges.filter((d) =>
      eventsOf(r, 'damage').some((x) => x.source === me && x.tick === d.tick + 1),
    );
    expect(counters.length).toBeGreaterThan(0);
  });

  it('Runed Aegis: shield whenever it casts', () => {
    const r = battle([setup('t_caster', 2, 3, { items: ['runed_aegis'] })], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_caster');
    const cast = firstCastTick(r, me);
    expect(eventsOf(r, 'shield').some((s) => s.target === me && s.tick === cast && s.amount === 220)).toBe(
      true,
    );
  });

  it("Warden's Sigil: much more mana from damage taken", () => {
    const enemies = [setup('t_striker', 2, 2), setup('t_striker', 3, 2), setup('t_striker', 1, 2)];
    const base = battle([setup('templar_crusader', 2, 3)], enemies);
    const sig = battle([setup('templar_crusader', 2, 3, { items: ['wardens_sigil'] })], enemies);
    expect(firstCastTick(sig, uidOf(sig, 'templar_crusader'))).toBeLessThan(
      firstCastTick(base, uidOf(base, 'templar_crusader')),
    );
  });

  it('Titan Heart: regenerates every second', () => {
    const r = battle([setup('t_striker', 2, 3, { items: ['titan_heart'] })], [setup('t_striker', 2, 2)]);
    const me = uidOf(r, 't_striker');
    const heals = eventsOf(r, 'heal').filter((h) => h.source === me && h.target === me);
    expect(heals.length).toBeGreaterThan(1);
    expect(heals.every((h) => h.tick % ctx.config.battle.ticksPerSecond === 0)).toBe(true);
  });

  it('Second Wind: heals and gains attack speed once below 40%', () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['second_wind'] })],
      [setup('t_striker', 2, 2), setup('t_striker', 3, 2), setup('t_striker', 1, 2)],
    );
    const me = uidOf(r, 't_striker');
    expect(
      eventsOf(r, 'statusApplied').filter((s) => s.uid === me && s.status === 'second_wind'),
    ).toHaveLength(1);
    expect(eventsOf(r, 'heal').some((h) => h.target === me && h.amount >= 300)).toBe(true);
  });

  it('Lifebloom Staff: ability damage heals the most wounded ally', () => {
    const r = battle(
      [setup('t_zapper', 2, 3, { items: ['lifebloom_staff'] }), setup('t_striker', 4, 3)],
      [setup('t_striker', 4, 2), setup('t_dummy', 2, 2)],
    );
    const me = uidOf(r, 't_zapper');
    expect(eventsOf(r, 'heal').some((h) => h.source === me)).toBe(true);
  });

  it('Phoenix Feather: revives once', () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['phoenix_feather'] })],
      [setup('t_striker', 2, 2), setup('t_striker', 3, 2)],
    );
    const me = uidOf(r, 't_striker');
    expect(eventsOf(r, 'unitRevived').filter((e) => e.uid === me)).toHaveLength(1);
    expect(eventsOf(r, 'unitDied').filter((e) => e.uid === me)).toHaveLength(1);
  });

  it('Stormfeather: +1 range for ranged units only, attacks chain', () => {
    expect(stats('t_archer', ['stormfeather']).range).toBe(5);
    expect(stats('t_striker', ['stormfeather']).range).toBe(1);
    const r = battle(
      [setup('t_archer', 2, 5, { items: ['stormfeather'] })],
      [setup('t_dummy', 2, 1), setup('t_dummy', 3, 1)],
    );
    const me = uidOf(r, 't_archer');
    const targets = new Set(
      eventsOf(r, 'damage')
        .filter((d) => d.source === me)
        .map((d) => d.target),
    );
    expect(targets.size).toBe(2);
  });

  it('Echo Charm: sometimes casts twice', () => {
    let echoes = 0;
    for (let s = 1; s <= 10; s++) {
      const r = battle([setup('t_caster', 2, 3, { items: ['echo_charm'] })], [setup('t_dummy', 2, 2)], s);
      echoes += eventsOf(r, 'abilityCast').filter((c) => c.echo).length;
    }
    expect(echoes).toBeGreaterThan(0);
  });

  it('Hasty Chalice: starts at full mana', () => {
    const r = battle([setup('t_caster', 2, 3, { items: ['hasty_chalice'] })], [setup('t_dummy', 2, 2)]);
    expect(firstCastTick(r, uidOf(r, 't_caster'))).toBe(0);
  });

  it("Archmage's Orb: large ability power", () => {
    expect(stats('t_caster', ['archmages_orb']).abilityPower).toBe(70);
    const r = battle([setup('t_zapper', 2, 3, { items: ['archmages_orb'] })], [setup('t_dummy', 2, 2)]);
    expect(eventsOf(r, 'damage').find((d) => d.cause === 'ability')?.amount).toBe(374); // 220 * 1.7
  });

  it('Frost Sigil: ability damage chills', () => {
    const r = battle([setup('t_zapper', 2, 3, { items: ['frost_sigil'] })], [setup('t_dummy', 2, 2)]);
    expect(
      eventsOf(r, 'statusApplied').some(
        (s) => s.status === 'chill' && s.uid === uidOf(r, 't_dummy', 'enemy'),
      ),
    ).toBe(true);
  });

  it('Wellspring: refunds mana after casting', () => {
    const r = battle([setup('t_caster', 2, 3, { items: ['wellspring'] })], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_caster');
    const cast = firstCastTick(r, me);
    const after = eventsOf(r, 'mana').filter((m) => m.uid === me && m.tick === cast);
    expect(after.at(-1)?.mana).toBe(15); // 30% of 50
  });

  it('components are plain stats', () => {
    const base = stats('t_striker', []);
    expect(stats('t_striker', ['whetstone']).attackDamage).toBe(base.attackDamage + 12);
    expect(stats('t_striker', ['iron_plate']).armor).toBe(base.armor + 20);
    expect(stats('t_striker', ['heartstone']).maxHp).toBe(base.maxHp + 150);
    expect(stats('t_striker', ['quickfeather']).attackSpeed).toBeCloseTo(base.attackSpeed * 1.12);
    expect(stats('t_striker', ['focus_shard']).abilityPower).toBe(15);
    expect(stats('t_striker', ['mana_vial']).startingMana).toBe(15);
  });
});

describe('faction bonuses', () => {
  const ofFaction = (f: string, n: number): string[] =>
    Object.values(ctx.content.db.units)
      .filter((u) => u.pool === 'player' && u.faction === f)
      .slice(0, n)
      .map((u) => u.id);
  const level = (team: readonly string[], trait: string): number | undefined =>
    teamTraits(ctx.content, team).find((t) => t.trait === trait)?.level;

  it('there are exactly the five factions and no classes', () => {
    expect(
      Object.keys(ctx.content.db.traits)
        .filter((t) => !t.startsWith('t_'))
        .sort(),
    ).toEqual(['mages', 'ninjas', 'rangers', 'robots', 'templars']);
  });

  it('counts distinct units only', () => {
    const t = teamTraits(ctx.content, ['templar_squire', 'templar_squire']).find(
      (x) => x.trait === 'templars',
    );
    expect(t?.count).toBe(1);
  });

  it('turrets never count toward a faction', () => {
    expect(
      teamTraits(ctx.content, ['robot_bulwark', 'sentry_turret']).find((x) => x.trait === 'robots')?.count,
    ).toBe(1);
  });

  it('tiers switch on at their counts', () => {
    expect(level(ofFaction('templars', 1), 'templars')).toBe(-1);
    expect(level(ofFaction('templars', 2), 'templars')).toBe(0);
    expect(level(ofFaction('templars', 4), 'templars')).toBe(1);
    expect(level(ofFaction('ninjas', 2), 'ninjas')).toBe(-1);
    expect(level(ofFaction('ninjas', 3), 'ninjas')).toBe(0);
    expect(level(ofFaction('ninjas', 9), 'ninjas')).toBe(2);
    expect(level(ofFaction('mages', 6), 'mages')).toBe(2);
  });

  it('Templars: armor and magic resist', () => {
    const alone = stats('templar_squire', []);
    const pair = stats('templar_squire', [], ['templar_squire', 'templar_arbalist']);
    const tier = ctx.content.db.traits.templars?.thresholds[0]?.stats?.flat;
    expect(pair.armor).toBe(alone.armor + (tier?.armor ?? NaN));
    expect(pair.magicResist).toBe(alone.magicResist + (tier?.magicResist ?? NaN));
  });

  it('Mages: all allies regenerate mana, so the first cast comes sooner', () => {
    const solo = battle([setup('mage_apprentice', 2, 7)], [setup('t_dummy', 2, 0)]);
    const pair = battle(
      [setup('mage_apprentice', 2, 7), setup('mage_spellguard', 4, 7)],
      [setup('t_dummy', 2, 0)],
    );
    expect(stats('mage_apprentice', [], ['mage_apprentice', 'mage_spellguard']).manaRegen).toBe(4);
    expect(
      stats('templar_squire', [], ['templar_squire', 'mage_apprentice', 'mage_spellguard']).manaRegen,
    ).toBe(4);
    expect(firstCastTick(pair, uidOf(pair, 'mage_apprentice'))).toBeLessThan(
      firstCastTick(solo, uidOf(solo, 'mage_apprentice')),
    );
  });

  it('Ninjas: attack speed and dodge at 3', () => {
    const team = ofFaction('ninjas', 3);
    const s = stats(team[0]!, [], team);
    const base = stats(team[0]!, []);
    expect(s.attackSpeed).toBeCloseTo(base.attackSpeed * 1.3);
    expect(s.dodgeChance).toBeCloseTo(base.dodgeChance + 0.2);
  });

  it('Ninjas: at 6 they charge the back row at the start, faster than walking but not instantly', () => {
    const team = ofFaction('ninjas', 6);
    const r = battle(
      team.map((n, i) => setup(n, i, 7)),
      [setup('t_dummy', 3, 3), setup('t_frail', 0, 0)],
    );
    const mine = new Set(
      eventsOf(r, 'unitSpawned')
        .filter((s) => s.team === 'player')
        .map((s) => s.uid),
    );
    const b = ctx.config.battle;
    const walk = Math.round(b.ticksPerSecond / b.defaultStats.moveSpeed);
    const opening = eventsOf(r, 'unitMoved').filter((m) => m.tick === 0 && mine.has(m.uid));
    expect(opening).toHaveLength(6);
    for (const m of opening) {
      // One cell per step (no teleport), quicker than a walk.
      expect(Math.max(Math.abs(m.to.x - m.from.x), Math.abs(m.to.y - m.from.y))).toBe(1);
      expect(m.arriveTick - m.tick).toBeLessThan(walk);
    }
    // They do get to the back row, over several steps.
    const reached = eventsOf(r, 'unitMoved').filter((m) => mine.has(m.uid) && m.to.y <= 1);
    expect(reached.length).toBeGreaterThan(0);
    expect(Math.min(...reached.map((m) => m.arriveTick))).toBeGreaterThan(walk);
  });

  it('Robots: repair over time, and deploy one turret per team at 4', () => {
    const team = ofFaction('robots', 4);
    const r = battle(
      team.map((n, i) => setup(n, i, 7)),
      [setup('t_striker', 0, 0)],
    );
    const turrets = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'sentry_turret');
    expect(turrets).toHaveLength(1);
    expect(turrets[0]!.tick).toBe(0);
  });

  it('Rangers: more attack damage per cell of distance', () => {
    const near = stats('ranger_scout', [], ['ranger_scout', 'ranger_trapper']);
    expect(near.damagePerCell).toBe(15);
  });
});
