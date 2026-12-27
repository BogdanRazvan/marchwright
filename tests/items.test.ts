import { describe, expect, it } from 'vitest';
import { previewStats, teamTraits } from '../src/core/units';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

const firstCastTick = (r: ReturnType<typeof battle>, uid: number): number =>
  eventsOf(r, 'abilityCast').find((c) => c.uid === uid)?.tick ?? Infinity;

const stats = (def: string, items: string[], team: string[] = [def]) =>
  previewStats(ctx.content, ctx.config, def, items, {}, teamTraits(ctx.content, team))!;

/** An item's own number, so a tuning change needs no edit here. */
function amountOf(item: string, trigger = 0, step = 0, effect = 0): number {
  const e = ctx.content.db.items[item]?.triggers?.[trigger]?.steps[step]?.effects[effect];
  const n =
    e && 'amount' in e && typeof e.amount === 'object' && 'pct' in e.amount
      ? Number(e.amount.pct?.value)
      : Number.NaN;
  if (Number.isNaN(n)) throw new Error(`${item} has no such number`);
  return n;
}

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
    const plate = ctx.content.db.items.bulwark_plate!.stats.flat!.damageReductionFlat!;
    // 50 / tempo * 100/140, minus the plate's flat cut
    expect(hit?.amount).toBe(Math.round(((50 / ctx.config.battle.attackTempo) * 100) / 140 - plate));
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
    const maxHp = stats('t_striker', ['guardians_oath']).maxHp;
    expect(shields.find((s) => s.target === uidOf(r, 't_striker'))?.amount).toBe(
      Math.round((maxHp * amountOf('guardians_oath')) / 100),
    );
    expect(shields.find((s) => s.target === uidOf(r, 't_dummy'))?.amount).toBe(
      Math.round((maxHp * amountOf('guardians_oath', 0, 1)) / 100),
    );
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
    const { maxHp } = stats('t_caster', ['runed_aegis']);
    expect(
      eventsOf(r, 'shield').some(
        (s) =>
          s.target === me &&
          s.tick === cast &&
          s.amount === Math.round((maxHp * amountOf('runed_aegis')) / 100),
      ),
    ).toBe(true);
  });

  it("Warden's Sigil: much more mana from damage taken", () => {
    const enemies = [setup('t_striker', 2, 2), setup('t_striker', 3, 2), setup('t_striker', 1, 2)];
    const base = battle([setup('knight', 2, 3)], enemies);
    const sig = battle([setup('knight', 2, 3, { items: ['wardens_sigil'] })], enemies);
    expect(firstCastTick(sig, uidOf(sig, 'knight'))).toBeLessThan(firstCastTick(base, uidOf(base, 'knight')));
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
    expect(
      eventsOf(r, 'heal').some(
        (h) =>
          h.target === me &&
          h.amount >= stats('t_striker', ['second_wind']).maxHp * (amountOf('second_wind') / 100 - 0.02),
      ),
    ).toBe(true);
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

  it("Archmage's Orb: much more mana, so the skill comes sooner (spec 0103)", () => {
    expect(stats('t_caster', ['archmages_orb']).manaGainMult).toBeCloseTo(
      1 + ctx.content.db.items.archmages_orb!.stats.pct!.manaGainMult! / 100,
    );
    const plain = battle([setup('t_zapper', 2, 3)], [setup('t_dummy', 2, 2)]);
    const orb = battle([setup('t_zapper', 2, 3, { items: ['archmages_orb'] })], [setup('t_dummy', 2, 2)]);
    expect(firstCastTick(orb, uidOf(orb, 't_zapper'))).toBeLessThan(
      firstCastTick(plain, uidOf(plain, 't_zapper')),
    );
    // No ability power: the skill hits for its own number.
    expect(eventsOf(orb, 'damage').find((d) => d.cause === 'ability')?.amount).toBe(220);
  });

  it('Frost Sigil: ability damage chills', () => {
    const r = battle([setup('t_zapper', 2, 3, { items: ['frost_sigil'] })], [setup('t_dummy', 2, 2)]);
    expect(
      eventsOf(r, 'statusApplied').some(
        (s) => s.status === 'frost' && s.uid === uidOf(r, 't_dummy', 'enemy'),
      ),
    ).toBe(true);
  });

  it('Wellspring: refunds mana after casting', () => {
    const r = battle([setup('t_caster', 2, 3, { items: ['wellspring'] })], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_caster');
    const cast = firstCastTick(r, me);
    const after = eventsOf(r, 'mana').filter((m) => m.uid === me && m.tick === cast);
    expect(after.at(-1)?.mana).toBe(amountOf('wellspring') / 2); // of 50 max mana
  });

  it('components are plain stats', () => {
    const base = stats('t_striker', []);
    expect(stats('t_striker', ['whetstone']).attackDamage).toBe(base.attackDamage + 12);
    expect(stats('t_striker', ['iron_plate']).armor).toBe(base.armor + 20);
    expect(stats('t_striker', ['heartstone']).maxHp).toBe(base.maxHp + 150);
    expect(stats('t_striker', ['quickfeather']).attackSpeed).toBeCloseTo(base.attackSpeed * 1.12);
    expect(stats('t_striker', ['focus_shard']).manaGainMult).toBeCloseTo(1.15);
    expect(stats('t_striker', ['mana_vial']).startingMana).toBe(15);
    expect(stats('t_striker', ['hawk_lens']).critChance).toBeCloseTo(base.critChance + 0.15);
    expect(stats('t_striker', ['ward_charm']).magicResist).toBe(base.magicResist + 20);
  });
});

describe('faction bonuses', () => {
  const ofFaction = (f: string, n: number): string[] =>
    Object.values(ctx.content.db.units)
      // One unit per line: bonuses count lines (spec 0032).
      .filter((u) => u.pool === 'player' && u.faction === f && u.stars === 1)
      .slice(0, n)
      .map((u) => u.id);
  const level = (team: readonly string[], trait: string): number | undefined =>
    teamTraits(ctx.content, team).find((t) => t.trait === trait)?.level;

  it('has the six factions (the Barrow Host: spec 0050; the Elves; the Dwarves: spec 0112) and the four classes (spec 0030)', () => {
    const of = (kind: string): string[] =>
      Object.values(ctx.content.db.traits)
        .filter((t) => !t.id.startsWith('t_') && t.kind === kind)
        .map((t) => t.id)
        .sort();
    expect(of('faction')).toEqual([
      'barrow',
      'bramble',
      'chess',
      'circus',
      'coven',
      'cult',
      'dream',
      'dwarves',
      'elves',
      'empire',
      'hourglass',
      'legion',
      'library',
      'mirror',
      'moonbound',
      'northmen',
      'orcs',
      'sultanate',
      'templars',
      'unlit',
    ]);
    expect(of('class')).toEqual(['blade', 'herald', 'marksman', 'mystic', 'vanguard']);
  });

  it('every player unit counts toward its faction and its class', () => {
    for (const u of Object.values(ctx.content.db.units).filter((x) => x.pool === 'player')) {
      const t = teamTraits(ctx.content, [u.id]).map((x) => x.trait);
      expect(t.sort(), u.id).toEqual([u.faction, u.class ?? ''].sort());
    }
  });

  it('counts distinct units only', () => {
    const t = teamTraits(ctx.content, ['squire', 'squire']).find((x) => x.trait === 'templars');
    expect(t?.count).toBe(1);
  });

  it('tiers switch on at their counts', () => {
    expect(level(ofFaction('templars', 1), 'templars')).toBe(-1);
    expect(level(ofFaction('templars', 2), 'templars')).toBe(0);
    expect(level(ofFaction('templars', 4), 'templars')).toBe(1);
    // Eastern Dynasty: exactly 3, so 4 switches it off again.
    expect(level(ofFaction('empire', 2), 'empire')).toBe(-1);
    expect(level(ofFaction('empire', 3), 'empire')).toBe(0);
    expect(level(ofFaction('empire', 4), 'empire')).toBe(-1);
  });

  it('Templars: armor and magic resist for the whole team', () => {
    const tier = ctx.content.db.traits.templars?.thresholds[0]?.stats?.flat;
    // A non-templar ally gets it too (team-wide bonus, spec 0030).
    const alone = stats('genin', []);
    const withPair = stats('genin', [], ['genin', 'squire', 'foot_archer']);
    expect(withPair.armor).toBe(alone.armor + (tier?.armor ?? NaN));
    expect(withPair.magicResist).toBe(alone.magicResist + (tier?.magicResist ?? NaN));
  });

  it('Eastern Dynasty, exactly 3: a little attack speed for all, more and dodge for its own units', () => {
    const th = ctx.content.db.traits.empire?.thresholds[0];
    const all = th?.stats?.pct?.attackSpeed ?? NaN;
    const own = th?.memberStats?.pct?.attackSpeed ?? NaN;
    const team = ofFaction('empire', 3);
    const s = stats(team[0]!, [], team);
    const base = stats(team[0]!, []);
    expect(s.attackSpeed).toBeCloseTo(base.attackSpeed * (1 + (all + own) / 100));
    expect(s.dodgeChance).toBeCloseTo(base.dodgeChance + (th?.memberStats?.flat?.dodgeChance ?? NaN));
    // A templar beside them gets only the team-wide part.
    const squire = stats('squire', [], [...team, 'squire']);
    expect(squire.attackSpeed).toBeCloseTo(stats('squire', []).attackSpeed * (1 + all / 100));
    expect(squire.dodgeChance).toBeCloseTo(stats('squire', []).dodgeChance);
    const four = ofFaction('empire', 4);
    expect(stats(four[0]!, [], four).attackSpeed).toBeCloseTo(base.attackSpeed);
  });
});
