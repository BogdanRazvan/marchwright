import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';
import type { BattleResult, BattleUnitSetup } from '../src/core/battle/types';

/** Spec 0166, Part 3: the 13 upgrades that only raised numbers each do something the star before does not. */
type Flat = Record<string, number>;
const tps = ctx.config.battle.ticksPerSecond;
const at = (def: string, x: number, y: number, flat: Flat = {}): BattleUnitSetup =>
  setup(def, x, y, { bonus: { flat } });
const still = { moveSpeed: -100 };
/** Stands still and never casts. */
const mute = { ...still, maxMana: 100000 };
/** Stands still and casts at once. */
const ready = { ...still, startingMana: 1000 };
/** Takes one step, then is ages on the next. */
const crawl = { moveSpeed: -1.45 };
const on = (r: BattleResult, status: string, uid?: number) =>
  eventsOf(r, 'statusApplied').filter((e) => e.status === status && (uid === undefined || e.uid === uid));
const all = (r: BattleResult, def: string, team: 'player' | 'enemy') =>
  eventsOf(r, 'unitSpawned')
    .filter((e) => e.def === def && e.team === team)
    .map((e) => e.uid);
const died = (r: BattleResult, uid: number) => eventsOf(r, 'unitDied').find((e) => e.uid === uid)?.tick;

describe('the 13 upgrades', () => {
  it('Sworn Knight: a kill calls out the enemy with the most attack damage', () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 3, 5, mute)],
        [
          at('t_frail', 3, 4, still),
          at('t_archer', 6, 0, { ...still, attackDamage: 1 }),
          at('t_dummy', 0, 0, still),
        ],
      );
      return on(r, 'taunt', uidOf(r, 't_archer', 'enemy'));
    };
    expect(run('knight_brother').length).toBeGreaterThan(0);
    expect(run('knight')).toEqual([]);
  });

  it('Winter Lord: the storm strikes again, on the crowd as it stands then', () => {
    const run = (id: string) => {
      const r = battle([at(id, 3, 7, ready)], [at('t_dummy', 3, 3, still), at('t_dummy', 4, 3, still)]);
      const me = uidOf(r, id);
      const first = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!.tick;
      return eventsOf(r, 'damage').filter(
        (e) => e.source === me && e.cause === 'ability' && e.tick === first + 2 * tps && e.amount > 0,
      ).length;
    };
    expect(run('winter_lord')).toBe(2);
    expect(run('fimbul_king')).toBe(2);
    expect(run('ice_priest')).toBe(0);
  });

  it('Ossuary Keeper: a death next to one of his skeletons raises another, however far from him', () => {
    const run = (id: string) => {
      // He digs once; the skeletons walk off to the frail ones across the board.
      const r = battle(
        [at(id, 0, 7, { ...ready, maxMana: 5000, startingMana: 9999, attackDamage: -1000 })],
        [at('t_frail', 7, 0, still), at('t_dummy', 7, 1, still)],
      );
      const fell = died(r, uidOf(r, 't_frail', 'enemy'))!;
      return eventsOf(r, 'risen').filter((e) => e.tick === fell).length;
    };
    expect(run('ossuary_keeper')).toBe(1);
    expect(run('bone_collector')).toBe(0);
  });

  it('Pestilent: a poisoned enemy that casts passes its stacks on, and keeps its own', () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 3, 6, mute)],
        [at('t_caster', 3, 3, { ...still, maxHp: 90000, manaRegen: 50 }), at('t_dummy', 4, 2, still)],
      );
      return on(r, 'poison', uidOf(r, 't_dummy', 'enemy')).length;
    };
    expect(run('pestilent')).toBeGreaterThan(0);
    expect(run('plague_lord')).toBeGreaterThan(0);
    expect(run('plague_bearer')).toBe(0);
  });

  it('Boomgunner: a push moves the whole line behind the target', () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 3, 7, mute)],
        [at('t_dummy', 3, 5, crawl), at('t_dummy', 3, 4, crawl), at('t_dummy', 3, 3, crawl)],
      );
      const shoves = eventsOf(r, 'unitMoved').filter((e) => e.forced);
      return shoves.filter((e) => e.tick === shoves[0]?.tick).length;
    };
    expect(run('boomgunner')).toBe(3);
    expect(run('thunderlord')).toBe(3);
    expect(run('thunderer')).toBeLessThan(3);
  });

  it('Sandstorm Lord: the falling wall sweeps back enemies by it, not those farther off', () => {
    const r = battle(
      [at('sandstorm_lord', 3, 6, ready)],
      [at('t_dummy', 3, 4, { moveSpeed: -1.45 }), at('t_dummy', 3, 1, { moveSpeed: -1.45 })],
    );
    const [near, far] = all(r, 't_dummy', 'enemy');
    const fell = eventsOf(r, 'wallFell')[0]!.tick;
    const swept = (uid?: number) => eventsOf(r, 'unitMoved').some((e) => e.uid === uid && e.tick === fell);
    expect(swept(near)).toBe(true);
    expect(swept(far)).toBe(false);
  });

  it('Vizier of Night: whoever kills the turned enemy is turned too, for 4 seconds', () => {
    const r = battle(
      [at('vizier_of_night', 3, 7, ready)],
      [
        at('horse_lord', 3, 4, { ...mute, maxHp: -2000 }),
        at('t_striker', 3, 3, { ...still, maxHp: 90000, attackDamage: 9000 }),
        at('t_dummy', 0, 0, still),
      ],
    );
    const lord = uidOf(r, 'horse_lord', 'enemy');
    const killer = uidOf(r, 't_striker', 'enemy');
    const next = on(r, 'charmed', killer)[0]!;
    expect(next.tick).toBe(died(r, lord));
    expect(next.untilTick! - next.tick).toBe(4 * tps);
  });

  it("Hollow Witch: a cat's killer has bad luck and starts missing", () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 3, 7, ready)],
        [at('t_striker', 3, 2, { ...still, maxHp: 90000, attackDamage: 9000 })],
      );
      return on(r, 'bad_luck', uidOf(r, 't_striker', 'enemy')).length;
    };
    expect(run('hollow_witch')).toBeGreaterThan(0);
    expect(run('mother_of_cats')).toBeGreaterThan(0);
    expect(run('hearth_witch')).toBe(0);
  });

  it('Triarius: he steps into the place of an ally that falls near him, and blocks one more', () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 3, 7, { maxMana: 100000, moveSpeed: -1 }), at('t_frail', 3, 5, still)],
        [at('t_striker', 3, 4, { ...still, maxHp: 90000 })],
      );
      const fell = died(r, uidOf(r, 't_frail'));
      const me = uidOf(r, id);
      return {
        steps: eventsOf(r, 'unitMoved').filter(
          (e) => e.uid === me && e.tick === fell && e.to.x === 3 && e.to.y === 5,
        ).length,
        blocks: on(r, 'block', me).filter((e) => e.tick === fell).length,
      };
    };
    expect(run('triarius')).toEqual({ steps: 1, blocks: 1 });
    expect(run('princeps').blocks).toBe(0);
  });

  it('Consul: the ally that kills takes the mana the enemy had', () => {
    const run = (id: string) => {
      const r = battle(
        [
          at(id, 0, 7, mute),
          at('t_caster', 3, 5, { ...still, attackDamage: 5000, maxMana: 950, attackSpeed: -0.5 }),
        ],
        [
          at('t_caster', 3, 4, { ...still, maxMana: 950, startingMana: 300, attackDamage: -49 }),
          at('t_dummy', 7, 0, still),
        ],
      );
      const fell = died(r, uidOf(r, 't_caster', 'enemy'))!;
      const mine = eventsOf(r, 'mana').filter((e) => e.uid === uidOf(r, 't_caster') && e.tick <= fell);
      return mine.at(-1)?.mana ?? 0;
    };
    expect(run('consul')).toBeGreaterThanOrEqual(300);
    expect(run('imperator')).toBeGreaterThanOrEqual(300);
    expect(run('legate')).toBeLessThan(100);
  });

  it('Zealot: his own death feeds the egg and heals the most hurt ally', () => {
    const run = (id: string) => {
      const r = battle(
        [
          at(id, 0, 4, { ...mute, maxHp: -500 }),
          at('hoard_keeper', 7, 7, mute),
          at('wyvern_rider', 6, 7, mute),
          setup('t_dummy', 5, 4, { hpPct: 50, bonus: { flat: still } }),
        ],
        [at('t_striker', 0, 3, { ...still, attackDamage: 1200 })],
      );
      const me = uidOf(r, id);
      const fell = died(r, me)!;
      const mana = eventsOf(r, 'mana').filter((e) => e.uid === uidOf(r, 'dragon_egg') && e.tick === fell);
      return {
        egg: mana.at(-1)?.mana ?? 0,
        heals: eventsOf(r, 'heal').filter((e) => e.tick === fell && e.target === uidOf(r, 't_dummy')).length,
      };
    };
    for (const id of ['zealot', 'dragon_priest']) expect(run(id), id).toEqual({ egg: 40, heals: 1 });
    expect(run('acolyte')).toEqual({ egg: 0, heals: 0 });
  });

  it('Dragon Knight: whoever breaks his shield burns, and he guards the hatched dragon too', () => {
    const shield = (id: string) => {
      const r = battle(
        [at(id, 3, 5, ready)],
        [at('t_striker', 3, 4, { ...still, maxHp: 90000, attackDamage: 900 })],
      );
      return on(r, 'fire', uidOf(r, 't_striker', 'enemy')).length;
    };
    expect(shield('dragon_knight')).toBeGreaterThan(0);
    expect(shield('wyrm_guard')).toBe(0);
  });

  it('Dragon Knight: he leaps at whoever strikes the hatched dragon', () => {
    const run = (id: string) => {
      const r = battle(
        [at(id, 6, 4, mute), at('acolyte', 0, 4, { ...still, startingMana: 1000, manaRegen: 200 })],
        // One he calls away from the egg; the other is still there when it hatches.
        [
          at('t_striker', 2, 7, { ...still, maxHp: 90000 }),
          at('t_striker', 4, 7, { ...still, maxHp: 90000 }),
        ],
      );
      const dragon = uidOf(r, 'dragon_whelp');
      const hatched = eventsOf(r, 'unitSpawned').find((e) => e.uid === dragon)!.tick;
      const me = uidOf(r, id);
      const foes = all(r, 't_striker', 'enemy');
      const hits = eventsOf(r, 'damage').filter(
        (e) => e.target === dragon && foes.includes(e.source!) && e.tick > hatched,
      );
      expect(hits.length).toBeGreaterThan(0);
      const leapt = (tick: number) =>
        eventsOf(r, 'damage').some(
          (e) => e.tick === tick && e.source === me && foes.includes(e.target) && e.cause !== 'attack',
        );
      return hits.some((h) => leapt(h.tick));
    };
    expect(run('dragon_knight')).toBe(true);
    expect(run('wyrm_guard')).toBe(false);
  });

  it('Mirror Saint: a mirror given to one of the linked pair goes to both', () => {
    const run = (id: string) => {
      const r = battle(
        [
          at(id, 3, 7, { ...still, manaRegen: 200 }),
          setup('t_dummy', 5, 7, { hpPct: 50, bonus: { flat: still } }),
        ],
        [at('t_dummy', 3, 0, still)],
      );
      const first = on(r, 'mirror')[0]!.tick;
      return on(r, 'mirror').filter((e) => e.tick === first).length;
    };
    expect(run('mirror_saint')).toBe(2);
    expect(run('looking_glass_abbess')).toBe(2);
    expect(run('silvered_sister')).toBe(1);
  });

  // From the review.
  it('a cough reaches neither the one that coughs nor, once it is turned, the side of whoever poisoned it', () => {
    const piles = (r: BattleResult, uid: number) => on(r, 'poison', uid).map((e) => e.tick);
    const alone = battle(
      [at('pestilent', 3, 6, mute)],
      [at('t_caster', 3, 3, { ...still, maxHp: 90000, manaRegen: 50 })],
    );
    const bearer = uidOf(alone, 't_caster', 'enemy');
    const hits = eventsOf(alone, 'damage')
      .filter((e) => e.target === bearer && e.cause === 'attack')
      .map((e) => e.tick);
    expect(piles(alone, bearer).filter((t) => !hits.includes(t))).toEqual([]);

    const turned = battle(
      [
        at('pestilent', 2, 6, mute),
        at('t_dummy', 4, 4, still),
        at('grand_vizier', 0, 7, { ...still, maxMana: 60, startingMana: 0, manaRegen: 5 }),
      ],
      [at('t_caster', 3, 3, { ...still, maxHp: 90000, manaRegen: 50 }), at('t_dummy', 7, 0, still)],
    );
    expect(on(turned, 'charmed', uidOf(turned, 't_caster', 'enemy')).length).toBeGreaterThan(0);
    expect(on(turned, 'poison', uidOf(turned, 't_dummy'))).toEqual([]);
  });

  it("a Zealot's last heal never comes back to him over Twin Light", () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = battle(
        [setup('zealot', 3, 5), setup('silvered_sister', 4, 6), setup('scale_guard', 3, 4)],
        [setup('knight', 3, 2), setup('knight', 4, 2), setup('raider', 2, 2)],
        seed,
      );
      const me = uidOf(r, 'zealot');
      expect(eventsOf(r, 'unitRevived').filter((e) => e.uid === me)).toEqual([]);
    }
  });

  it('the whisper never passes to the last enemy that holds its side', () => {
    const r = battle(
      [at('vizier_of_night', 3, 7, ready)],
      [
        at('horse_lord', 3, 4, { ...mute, maxHp: -2000 }),
        at('t_striker', 3, 3, { ...still, maxHp: 90000, attackDamage: 9000 }),
      ],
    );
    const lord = uidOf(r, 'horse_lord', 'enemy');
    const turned = on(r, 'charmed', uidOf(r, 't_striker', 'enemy')).filter((e) => e.tick === died(r, lord));
    expect(turned).toEqual([]);
    expect(eventsOf(r, 'battleEnded')[0]!.tick).toBeGreaterThan(died(r, lord)! + tps);
  });

  it('two Consuls: the mana of the dead is taken once', () => {
    const run = (n: number) => {
      const r = battle(
        [
          ...Array.from({ length: n }, (_, i) => at('consul', i, 7, mute)),
          at('t_caster', 3, 5, { ...still, attackDamage: 5000, maxMana: 950, attackSpeed: -0.5 }),
        ],
        [
          at('t_caster', 3, 4, { ...still, maxMana: 950, startingMana: 300, attackDamage: -49 }),
          at('t_dummy', 7, 0, still),
        ],
      );
      const fell = died(r, uidOf(r, 't_caster', 'enemy'))!;
      const mine = eventsOf(r, 'mana').filter((e) => e.uid === uidOf(r, 't_caster') && e.tick <= fell);
      return mine.at(-1)?.mana;
    };
    expect(run(2)).toBe(run(1));
  });

  it('Triarius: with a skeleton risen on the spot he takes the cell next to it', () => {
    const run = (foes: BattleUnitSetup[]) => {
      const r = battle(
        [at('triarius', 3, 7, { maxMana: 100000, moveSpeed: -1 }), at('t_frail', 3, 5, still)],
        [at('t_striker', 3, 4, { ...still, maxHp: 90000 }), ...foes],
      );
      const fell = died(r, uidOf(r, 't_frail'));
      const me = uidOf(r, 'triarius');
      return eventsOf(r, 'unitMoved').find((e) => e.uid === me && e.tick === fell)?.to;
    };
    const beside = run([at('ossuary_keeper', 4, 4, mute), at('t_dummy', 2, 7, still)]);
    expect(beside).toBeDefined();
    expect(Math.max(Math.abs(beside!.x - 3), Math.abs(beside!.y - 5))).toBe(1);
  });
});
