import { describe, expect, it } from 'vitest';
import type { BattleResult } from '../src/core/battle/types';
import { items as itemDefs } from '../src/content/items';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The items of spec 0161: each does what its text says. */
const TPS = ctx.config.battle.ticksPerSecond;
const tough = { bonus: { flat: { maxHp: 50000 } } };
const statuses = (r: BattleResult, uid: number) => eventsOf(r, 'statusApplied').filter((e) => e.uid === uid);
const itemHits = (r: BattleResult, source: number) =>
  eventsOf(r, 'damage').filter((d) => d.source === source && d.cause === 'item');

describe('items of spec 0161', () => {
  it('no two items share a text or an effect', () => {
    const made = Object.values(itemDefs).filter((i) => i.tier > 1);
    expect(new Set(made.map((i) => i.description)).size).toBe(made.length);
    const effects = made.filter((i) => i.triggers?.length).map((i) => JSON.stringify(i.triggers));
    expect(new Set(effects).size).toBe(effects.length);
  });

  it("Headsman's Axe kills an enemy under its line, but no boss", () => {
    const e = itemDefs.headsmans_axe!.triggers![0]!.steps[0]!.effects[0]!;
    const line = e.type === 'damage' ? Number(e.executeBelowPct) / 100 : 0;
    // The lowest health the foe was ever seen at and lived, and whether it fell to 0 from under the line.
    const lows = (foe: string, hpPct = 100) => {
      const r = battle(
        [setup('t_striker', 2, 3, { items: ['headsmans_axe'], ...tough })],
        [setup(foe, 2, 2, { hpPct, bonus: { flat: { attackDamage: -100000, maxHp: 1500 } } })],
      );
      const uid = uidOf(r, foe, 'enemy');
      const max = eventsOf(r, 'unitSpawned').find((u) => u.uid === uid)!.maxHp;
      const left = eventsOf(r, 'damage').filter((d) => d.target === uid && d.hp > 0 && d.cause === 'item');
      return Math.min(...left.map((d) => d.hp / max));
    };
    expect(line).toBeGreaterThan(0);
    expect(lows('t_striker')).toBeGreaterThanOrEqual(line);
    expect(lows('ashen_marshal', 11)).toBeLessThan(line);
  });

  it("Sentinel's Visor blocks the first attacks", () => {
    const e = itemDefs.sentinels_visor!.triggers![0]!.steps[0]!.effects[0]!;
    const n = e.type === 'block' ? Number(e.attacks) : 0;
    const r = battle([setup('t_dummy', 2, 3, { items: ['sentinels_visor'] })], [setup('t_striker', 2, 2)]);
    const foe = uidOf(r, 't_striker', 'enemy');
    const swings = eventsOf(r, 'attack').filter((a) => a.uid === foe);
    const first = eventsOf(r, 'damage').find((d) => d.source === foe && d.amount > 0)!;
    expect(n).toBeGreaterThan(0);
    expect(swings.filter((a) => a.tick < first.tick).length).toBeGreaterThanOrEqual(n);
  });

  it("Hunter's Trophy heals and grows on a kill, up to its cap", () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['hunters_trophy'], ...tough })],
      [0, 1, 2, 3, 4, 5].map((x) => setup('t_frail', x, 1)),
    );
    const got = statuses(r, uidOf(r, 't_striker')).filter((e) => e.status === 'hunters_trophy');
    expect(got.length).toBeGreaterThan(0);
    expect(eventsOf(r, 'heal').length + got.length).toBeGreaterThan(1);
  });

  it('Falcon Anklet attacks the same enemy faster and faster', () => {
    const swings = (item: string) => {
      const r = battle([setup('t_striker', 2, 3, { items: [item] })], [setup('t_dummy', 2, 2)]);
      return eventsOf(r, 'attack').filter((a) => a.tick < 20 * TPS).length;
    };
    expect(swings('falcon_anklet')).toBeGreaterThan(swings('quickfeather'));
  });

  it.each([
    ['venom_vial', 'poison'],
    ['plague_censer', 'poison'],
    ['hydra_fang', 'poison'],
  ])('%s poisons what it attacks', (item, status) => {
    const r = battle([setup('t_striker', 2, 3, { items: [item] })], [setup('t_dummy', 2, 2)]);
    expect(statuses(r, uidOf(r, 't_dummy', 'enemy')).some((e) => e.status === status)).toBe(true);
  });

  it('Spellbreaker keeps an enemy from casting as soon', () => {
    const first = (items: string[]) => {
      const r = battle([setup('t_striker', 2, 3, { items, ...tough })], [setup('t_zapper', 2, 2, tough)]);
      return (
        eventsOf(r, 'abilityCast').find((c) => c.uid === uidOf(r, 't_zapper', 'enemy'))?.tick ?? Infinity
      );
    };
    expect(first(['spellbreaker'])).toBeGreaterThan(first([]));
  });

  it.each(['mirror_buckler', 'sun_mirror', 'eclipse_mirror'])(
    '%s sends a skill back at its caster',
    (item) => {
      const r = battle(
        [setup('t_striker', 2, 3, { items: [item], ...tough })],
        [setup('t_zapper', 2, 2, tough)],
      );
      const foe = uidOf(r, 't_zapper', 'enemy');
      expect(eventsOf(r, 'damage').some((d) => d.target === foe && d.cause === 'reflect')).toBe(true);
    },
  );

  it('Mistveil Locket cannot be hurt for a moment when low', () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['mistveil_locket'] })],
      [setup('t_striker', 1, 2), setup('t_striker', 2, 2)],
    );
    const me = uidOf(r, 't_striker');
    expect(eventsOf(r, 'heal').filter((h) => h.target === me)).toHaveLength(1);
  });

  it.each(['dusk_cloak', 'duskfang'])('%s cannot be targeted at first', (item) => {
    const r = battle(
      [setup('t_archer', 2, 7, { items: [item] }), setup('t_dummy', 6, 4)],
      [setup('t_archer', 2, 4, tough)],
    );
    const shot = eventsOf(r, 'attack').find((a) => a.uid === uidOf(r, 't_archer', 'enemy'));
    expect(shot?.target).not.toBe(uidOf(r, 't_archer'));
  });

  it('Stillwater Bell stuns the farthest enemy on a cast', () => {
    const r = battle(
      [setup('t_caster', 2, 4, { items: ['stillwater_bell'] })],
      [
        setup('t_dummy', 2, 3),
        setup('t_striker', 7, 0, { bonus: { flat: { moveSpeed: -100, maxHp: 9000 } } }),
      ],
    );
    expect(statuses(r, uidOf(r, 't_striker', 'enemy')).some((e) => e.status === 'stun')).toBe(true);
  });

  it("Pilgrim's Censer gives mana to allies nearby", () => {
    const first = (items: string[]) => {
      const r = battle(
        [setup('t_caster', 2, 3, { items }), setup('t_zapper', 3, 3)],
        [setup('t_dummy', 2, 2)],
      );
      return eventsOf(r, 'abilityCast').find((c) => c.uid === uidOf(r, 't_zapper'))!.tick;
    };
    expect(first(['pilgrims_censer'])).toBeLessThan(first(['mana_vial']));
  });

  it('Moonstone Mantle heals back damage from skills, not from attacks', () => {
    const heals = (foe: string) => {
      const r = battle([setup('t_dummy', 2, 3, { items: ['moonstone_mantle'] })], [setup(foe, 2, 2)]);
      return eventsOf(r, 'heal').length;
    };
    expect(heals('t_zapper')).toBeGreaterThan(0);
    expect(heals('t_striker')).toBe(0);
  });

  it("Witchfinder's Seal silences the enemy with the most mana", () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['witchfinders_seal'], ...tough })],
      [setup('t_caster', 2, 2, { bonus: { flat: { maxMana: 5000, maxHp: 9000 } } })],
    );
    expect(statuses(r, uidOf(r, 't_caster', 'enemy')).some((e) => e.status === 'silence')).toBe(true);
  });

  it('Piercing Lance and Earthshaker Maul reach a second enemy', () => {
    for (const [item, x, y] of [
      ['piercing_lance', 2, 1],
      ['earthshaker_maul', 3, 2],
    ] as const) {
      const r = battle(
        [setup('t_striker', 2, 3, { items: [item] })],
        [setup('t_dummy', 2, 2), setup('t_dummy', x, y)],
      );
      expect(new Set(itemHits(r, uidOf(r, 't_striker')).map((d) => d.target)).size, item).toBe(2);
    }
  });

  it('Piercing Lance runs through once a shot, even from a siege engine that splashes', () => {
    const r = battle(
      [setup('trebuchet', 2, 7, { items: ['piercing_lance'] })],
      [setup('t_dummy', 2, 3), setup('t_dummy', 2, 2), setup('t_dummy', 2, 1)],
    );
    const hits = itemHits(r, uidOf(r, 'trebuchet'));
    const at = hits[0]!.tick;
    const each = new Map<number, number>();
    for (const h of hits.filter((d) => d.tick === at)) each.set(h.target, (each.get(h.target) ?? 0) + 1);
    // At most its share of max health and one run-through.
    expect(Math.max(...each.values())).toBeLessThanOrEqual(2);
  });

  it('War Drum speeds up the bearer and allies near it', () => {
    const r = battle(
      [setup('t_caster', 2, 3, { items: ['war_drum'] }), setup('t_striker', 3, 3)],
      [setup('t_dummy', 2, 2)],
    );
    for (const d of ['t_caster', 't_striker'])
      expect(
        statuses(r, uidOf(r, d)).some((e) => e.status === 'war_drum'),
        d,
      ).toBe(true);
  });

  it("Gravecaller's Horn raises guards, never more than its limit at once", () => {
    const r = battle(
      [setup('t_striker', 2, 3, { items: ['gravecallers_horn'], ...tough })],
      [1, 2, 3].flatMap((x) => [setup('t_frail', x, 2), setup('t_frail', x, 1)]),
    );
    const guards = eventsOf(r, 'unitSpawned').filter((u) => u.def === 'risen_guard');
    expect(guards.length).toBeGreaterThan(0);
    expect(guards.length).toBeLessThanOrEqual(2);
  });

  it("two Gravecaller's Horns facing each other still let the fight end", () => {
    // Late in a fight the overtime damage fells every guard, and each fall used to raise one on the other side.
    const horn = { items: ['gravecallers_horn'], bonus: { flat: { maxHp: 1e6, attackDamage: -100000 } } };
    const r = battle(
      [setup('t_dummy', 2, 4, horn), setup('t_frail', 3, 4)],
      [setup('t_dummy', 2, 3, horn), setup('t_frail', 3, 3)],
    );
    expect(eventsOf(r, 'overtimeStarted')).toHaveLength(1);
    expect(eventsOf(r, 'unitSpawned').some((u) => u.def === 'risen_guard')).toBe(true);
  });

  it.each(['comet_orb', 'skyfall_sceptre'])('%s drops a comet after a cast', (item) => {
    const r = battle([setup('t_caster', 2, 3, { items: [item] })], [setup('t_dummy', 2, 2)]);
    const me = uidOf(r, 't_caster');
    const cast = eventsOf(r, 'abilityCast').find((c) => c.uid === me)!.tick;
    const hit = eventsOf(r, 'damage').find((d) => d.source === me && d.cause !== 'attack' && d.tick > cast);
    expect(hit!.tick - cast).toBeGreaterThanOrEqual(TPS - 1);
  });

  it.each(['shepherds_crook', 'everbloom'])('%s heals wounded allies', (item) => {
    const r = battle(
      [setup('t_archer', 5, 7, { items: [item] }), setup('t_striker', 2, 3, tough)],
      [setup('t_striker', 2, 2, tough)],
    );
    const ally = uidOf(r, 't_striker');
    expect(eventsOf(r, 'heal').some((h) => h.target === ally)).toBe(true);
  });

  it('Duskfang hits each enemy harder once', () => {
    const r = battle([setup('t_striker', 2, 3, { items: ['duskfang'] })], [setup('t_dummy', 2, 2)]);
    expect(itemHits(r, uidOf(r, 't_striker'))).toHaveLength(1);
  });

  it("Reaper's Cowl strikes again on a kill, and Kingsfall speeds up the team", () => {
    const foes = [setup('t_frail', 2, 2), setup('t_dummy', 2, 1)];
    const r = battle([setup('t_striker', 2, 3, { items: ['kingsfall'] }), setup('t_dummy', 0, 7)], foes);
    expect(statuses(r, uidOf(r, 't_dummy')).some((e) => e.status === 'kingsfall')).toBe(true);
    const c = battle([setup('t_striker', 2, 3, { items: ['reapers_cowl'] })], foes);
    const me = uidOf(c, 't_striker');
    const died = eventsOf(c, 'unitDied')[0]!.tick;
    expect(
      eventsOf(c, 'damage').some(
        (d) =>
          d.source === me &&
          d.tick >= died &&
          d.tick <= died + 2 &&
          d.target === uidOf(c, 't_dummy', 'enemy'),
      ),
    ).toBe(true);
  });

  it("First King's Banner shields the team and rallies it when an ally falls", () => {
    const r = battle(
      [setup('t_striker', 2, 4, { items: ['first_kings_banner'], ...tough }), setup('t_frail', 5, 4)],
      [setup('t_striker', 5, 3, tough)],
    );
    const me = uidOf(r, 't_striker');
    expect(eventsOf(r, 'shield').filter((e) => e.tick === 0).length).toBe(2);
    expect(statuses(r, me).some((e) => e.status === 'first_king')).toBe(true);
  });

  it("Seer's Prism marks who its skill hits; Eagle Eye crits harder", () => {
    const r = battle([setup('t_zapper', 2, 3, { items: ['seers_prism'] })], [setup('t_dummy', 2, 2)]);
    expect(statuses(r, uidOf(r, 't_dummy', 'enemy')).some((e) => e.status === 'seers_prism')).toBe(true);
    expect(itemDefs.eagle_eye!.stats.flat!.critDamage!).toBeGreaterThan(0);
  });
});
