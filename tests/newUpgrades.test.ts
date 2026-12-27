import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';
import type { BattleResult, BattleUnitSetup } from '../src/core/battle/types';

/** Spec 0166, Part 5: upgrades that only added more of the same, or a stun, now do something of their own. */
type Flat = Record<string, number>;
const tps = ctx.config.battle.ticksPerSecond;
const at = (def: string, x: number, y: number, flat: Flat = {}): BattleUnitSetup =>
  setup(def, x, y, { bonus: { flat } });
const still = { moveSpeed: -100 };
/** Stands still and never casts. */
const mute = { ...still, maxMana: 100000 };
/** Stands still and casts at once. */
const ready = { ...still, startingMana: 1000 };
const on = (r: BattleResult, status: string, uid?: number) =>
  eventsOf(r, 'statusApplied').filter((e) => e.status === status && (uid === undefined || e.uid === uid));
const foes = (r: BattleResult) =>
  eventsOf(r, 'unitSpawned')
    .filter((e) => e.team === 'enemy')
    .map((e) => e.uid);
const cast = (r: BattleResult, uid: number) => eventsOf(r, 'abilityCast').find((e) => e.uid === uid)!.tick;
const hits = (r: BattleResult, source: number, target?: number) =>
  eventsOf(r, 'damage').filter((e) => e.source === source && (target === undefined || e.target === target));
/** Each pair: the star that has it, and the star before, that does not. */
const only = (has: string, before: string, run: (id: string) => boolean) =>
  expect([has, before].map(run)).toEqual([true, false]);

describe('upgrades that do something new', () => {
  it('Lancer Primus: the shields of those he hits are his', () => {
    only('lancer_primus', 'pilum_hurler', (id) => {
      const r = battle(
        [at(id, 3, 6, { ...still, manaRegen: 60 })],
        [at('lantern_eater', 3, 3, { ...mute, maxHp: 90000 })],
      );
      const me = uidOf(r, id);
      return eventsOf(r, 'shield').some((e) => e.target === me && e.amount > 0);
    });
  });

  it('Warlord: he and the enemy leader can only attack each other', () => {
    only('warlord', 'chieftain', (id) => {
      const r = battle([at(id, 3, 5, ready)], [at('t_dummy', 3, 2, still)]);
      return on(r, 'duel', foes(r)[0]).length > 0;
    });
  });

  it('Silverbolt: his leap as a wolf silvers the target and the enemy next to it', () => {
    only('silverbolt', 'cursed_hunter', (id) => {
      const r = battle(
        [at(id, 3, 5, mute)],
        [at('t_striker', 3, 4, { ...still, attackDamage: 400, maxHp: 90000 }), at('t_dummy', 4, 4, still)],
      );
      return foes(r).every((u) => on(r, 'silvered', u).length > 0);
    });
  });

  it('Ironhide: the ground shakes again a second later, two cells wide', () => {
    only('ironhide', 'hulking_brute', (id) => {
      const r = battle([at(id, 3, 5, ready)], [at('t_dummy', 3, 3, still)]);
      const me = uidOf(r, id);
      return hits(r, me, foes(r)[0]).some((e) => e.cause === 'ability' && e.tick === cast(r, me) + tps);
    });
  });

  it('Moon Colossus: as a wolf, skills no longer stop his healing', () => {
    only('moon_colossus', 'ironhide', (id) => {
      const r = battle(
        [at(id, 3, 5, { ...mute, maxHp: 3000 })],
        [at('t_zapper', 3, 4, { ...still, manaRegen: 60, attackDamage: 250, maxHp: 90000 })],
      );
      const me = uidOf(r, id);
      const turned = eventsOf(r, 'heal').filter((e) => e.target === me);
      return turned.length > 4;
    });
  });

  it('Wyrm Guard: whoever strikes the egg must fight him', () => {
    only('wyrm_guard', 'scale_guard', (id) => {
      const r = battle(
        [at(id, 6, 4, mute), at('acolyte', 0, 4, mute)],
        [at('t_striker', 2, 7, { ...still, maxHp: 90000 })],
      );
      return on(r, 'taunt', uidOf(r, 't_striker', 'enemy')).length > 0;
    });
  });

  it('Sky Lancer: the mana he drains bursts on enemies next to the target', () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 3, 5, ready)],
        [at('t_caster', 3, 2, { ...still, maxMana: 100, startingMana: 40 }), at('t_dummy', 4, 2, still)],
      );
      const me = uidOf(r, id);
      return hits(r, me, foes(r)[1])
        .filter((e) => e.tick === cast(r, me))
        .reduce((n, e) => n + e.amount, 0);
    };
    expect(run('wyvern_rider')).toBe(0);
    expect(run('sky_lancer')).toBeGreaterThanOrEqual(3 * 40);
  });

  it('Bone Collector: a dead skeleton blocks an attack on the most hurt ally', () => {
    only('bone_collector', 'gravedigger', (id) => {
      const r = battle(
        [at(id, 3, 7, { ...still, startingMana: 1000 })],
        [at('t_striker', 3, 4, { attackDamage: 5000, maxHp: 90000 })],
      );
      return on(r, 'block').length > 0;
    });
  });

  it('Plague Lord: where a poisoned enemy dies, a cloud poisons for three seconds', () => {
    only('plague_lord', 'pestilent', (id) => {
      const r = battle(
        [at(id, 3, 5, mute)],
        [at('t_dummy', 3, 3, { ...still, maxHp: -98500 }), at('t_dummy', 0, 0, still)],
      );
      return eventsOf(r, 'zonePulsed').filter((e) => e.uid === uidOf(r, id)).length === 3;
    });
  });

  it('Ulfhednar: enraged, the next killing hit leaves him at 1 health', () => {
    only('ulfhednar', 'berserker', (id) => {
      const r = battle(
        [at(id, 3, 5, mute)],
        [at('t_striker', 3, 4, { ...still, attackDamage: 700, maxHp: 90000 })],
      );
      return on(r, 'ward', uidOf(r, id)).length > 0;
    });
  });

  it('Grand Artificer: each cast makes every turret of his shoot at once', () => {
    const volleys = (id: string, turret: string) => {
      const r = battle(
        [at(id, 3, 7, { ...still, startingMana: 1000, manaRegen: 40 })],
        [at('t_dummy', 3, 4, still)],
      );
      const me = uidOf(r, id);
      const guns = eventsOf(r, 'unitSpawned')
        .filter((e) => e.def === turret)
        .map((e) => e.uid);
      const casts = eventsOf(r, 'abilityCast').filter((e) => e.uid === me && e.tick > 2 * tps);
      const shots = eventsOf(r, 'damage').filter((e) => guns.includes(e.source!));
      return casts.slice(0, 5).every((c) => shots.some((s) => s.tick > c.tick && s.tick <= c.tick + 1));
    };
    expect(volleys('grand_artificer', 'grand_turret')).toBe(true);
    expect(volleys('machinist', 'repeater_turret')).toBe(false);
  });

  it('Master of Djinn: when a djinn dies he hides in its lamp', () => {
    only('master_of_djinn', 'lamp_keeper', (id) => {
      const r = battle([at(id, 3, 7, ready)], [at('t_striker', 3, 4, { attackDamage: 9000, maxHp: 90000 })]);
      return on(r, 'ethereal', uidOf(r, id)).length > 0;
    });
  });

  it('Cunning Woman: the withering of a dead enemy moves to the nearest one', () => {
    only('cunning_woman', 'hedge_witch', (id) => {
      const r = battle(
        [at(id, 3, 5, ready)],
        [at('t_dummy', 3, 3, { ...still, maxHp: -99700 }), at('t_dummy', 7, 0, still)],
      );
      return on(r, 'withered', foes(r)[1]).length > 0;
    });
  });

  it('Ravager: his second spin heals the ally next to him too', () => {
    only('ravager', 'grunt', (id) => {
      const r = battle(
        [at(id, 3, 5, { ...still, manaRegen: 30 }), at('t_dummy', 4, 5, still)],
        [at('t_striker', 4, 4, { ...still, maxHp: 90000 })],
      );
      const ally = uidOf(r, 't_dummy');
      return eventsOf(r, 'heal').some((e) => e.target === ally && e.source === uidOf(r, id));
    });
  });

  it('Blastminer: a kill sends him digging again', () => {
    only('blastminer', 'sapper', (id) => {
      const r = battle(
        [at(id, 3, 5, { maxMana: 100000 })],
        [at('t_frail', 3, 0, still), at('t_dummy', 0, 3, still)],
      );
      return on(r, 'tunnel', uidOf(r, id)).length > 1;
    });
  });

  it('Anvil Thane: his broken shields leave the enemies around bleeding', () => {
    only('anvil_thane', 'forgewarden', (id) => {
      const r = battle(
        [at(id, 3, 5, ready)],
        [at('t_striker', 3, 4, { ...still, attackDamage: 900, maxHp: 90000 })],
      );
      return on(r, 'bleed', foes(r)[0]).length > 0;
    });
  });
});
