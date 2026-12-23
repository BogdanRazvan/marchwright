import { describe, expect, it } from 'vitest';
import { battle, eventsOf, setup, uidOf } from './helpers';
import type { BattleResult } from '../src/core/battle/types';

/** The Barrow Host's later lines (spec 0052): their engine pieces. */
const noMana = { bonus: { flat: { maxMana: 100000 } } };
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Casts at once and often: a tiny mana bar. */
const defOf = (r: BattleResult, uid: number): string | undefined =>
  eventsOf(r, 'unitSpawned').find((e) => e.uid === uid)?.def;

describe('Reassemble', () => {
  it('the first death leaves a bone pile that stands up at 40% if nobody breaks it', () => {
    // One slow, heavy striker: it fells the Shambler, then can't land 5 blows in 2 seconds.
    const r = battle(
      [setup('shambler', 3, 4, noMana)],
      [setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: 5000, attackSpeed: -0.85 } } })],
    );
    const me = uidOf(r, 'shambler');
    const down = eventsOf(r, 'collapsed').filter((e) => e.uid === me);
    expect(down).toHaveLength(1);
    expect(down[0]!.look).toBe('pile');
    const up = eventsOf(r, 'unitRevived').find((e) => e.uid === me && e.tick > down[0]!.tick);
    expect(up).toBeDefined();
    const max = eventsOf(r, 'unitSpawned').find((e) => e.uid === me)!.maxHp;
    expect(up!.hp).toBe(Math.round(max * 0.4));
    // The second death is for good.
    expect(eventsOf(r, 'unitDied').some((e) => e.uid === me)).toBe(true);
  });

  it('enough blows break the pile: it dies without standing up', () => {
    const r = battle(
      [setup('shambler', 3, 4, noMana)],
      [
        setup('t_striker', 3, 3),
        setup('t_striker', 2, 3),
        setup('t_striker', 4, 3),
        setup('t_striker', 2, 4),
      ],
    );
    const me = uidOf(r, 'shambler');
    const down = eventsOf(r, 'collapsed').find((e) => e.uid === me)!;
    expect(down).toBeDefined();
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === me)!;
    expect(died.tick).toBeLessThan(down.untilTick);
    expect(eventsOf(r, 'unitRevived').some((e) => e.uid === me)).toBe(false);
  });

  it("the Lich's phylactery is the same rule", () => {
    const r = battle([setup('necromancer', 3, 4, noMana)], [setup('t_striker', 3, 3)]);
    const me = uidOf(r, 'necromancer');
    expect(eventsOf(r, 'collapsed').find((e) => e.uid === me)?.look).toBe('phylactery');
  });
});

describe('Unholy Aura and Offering', () => {
  // A Gravedigger that digs at once gives the knight and the priest a minion to work with.
  const digger = setup('gravedigger', 3, 6, { bonus: { flat: { startingMana: 80, moveSpeed: -100 } } });

  it('only summons near the Death Knight get the aura', () => {
    const r = battle(
      [setup('fallen_knight', 3, 5, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }), digger],
      [setup('t_dummy', 3, 0, still)],
    );
    const minions = new Set(
      eventsOf(r, 'risen')
        .map((e) => e.uid)
        .filter((u) => defOf(r, u) === 'risen_minion'),
    );
    const aura = eventsOf(r, 'statusApplied').filter((e) => e.status === 'unholy_aura');
    expect(aura.length).toBeGreaterThan(0);
    for (const e of aura) expect(minions.has(e.uid)).toBe(true);
  });

  it('the Bone Priest consumes a summon and shields an ally with it', () => {
    const r = battle(
      [setup('bone_priest', 2, 6, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }), digger],
      [setup('t_dummy', 3, 0, still)],
    );
    const priest = uidOf(r, 'bone_priest');
    const offered = eventsOf(r, 'statusApplied').filter((e) => e.status === 'offered' && e.source === priest);
    expect(offered.length).toBeGreaterThan(0);
    expect(defOf(r, offered[0]!.uid)).toBe('risen_minion');
    expect(eventsOf(r, 'unitDied').some((e) => e.uid === offered[0]!.uid && e.killer === null)).toBe(true);
    expect(eventsOf(r, 'shield').some((e) => e.source === priest && e.tick === offered[0]!.tick)).toBe(true);
  });

  it('with no summon and nobody low, the Bone Priest consumes nothing', () => {
    const r = battle(
      [
        setup('bone_priest', 2, 6, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
        setup('t_dummy', 3, 6),
      ],
      [setup('t_dummy', 3, 0, still)],
    );
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'offered')).toBe(false);
  });
});

describe('Death Grip', () => {
  it('drags the farthest enemy to the knight and stuns it', () => {
    const r = battle(
      [setup('fallen_knight', 3, 6, { bonus: { flat: { maxMana: -85, moveSpeed: -100 } } })],
      [setup('t_dummy', 3, 5, still), setup('t_dummy', 6, 0)],
    );
    const far = eventsOf(r, 'unitSpawned').find((e) => e.cell.x === 6 && e.cell.y === 0)!.uid;
    const knight = uidOf(r, 'fallen_knight');
    expect(eventsOf(r, 'unitMoved').some((e) => e.uid === far)).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.uid === far && e.status === 'stun' && e.source === knight),
    ).toBe(true);
  });

  it('drags it past a full row in the way, to the free cell next to him', () => {
    const row = Array.from({ length: 8 }, (_, x) => setup('t_dummy', x, 3, still));
    const r = battle(
      [setup('fallen_knight', 3, 6, { bonus: { flat: { maxMana: -85, moveSpeed: -100 } } })],
      [...row, setup('t_archer', 3, 0)],
    );
    const far = eventsOf(r, 'unitSpawned').find((e) => e.def === 't_archer')!.uid;
    const drag = eventsOf(r, 'unitMoved').find((e) => e.uid === far && e.forced)!;
    expect(drag).toBeDefined();
    expect(Math.max(Math.abs(drag.to.x - 3), Math.abs(drag.to.y - 6))).toBe(1);
  });
});

describe('Stolen Strength', () => {
  it('takes the attack damage Chill Touch removes, and keeps it until combat ends', () => {
    const r = battle(
      [setup('barrow_wight', 3, 4, { bonus: { flat: { maxHp: 50000, maxMana: -30 } } })],
      [setup('t_striker', 3, 3, { bonus: { flat: { maxHp: 50000, attackDamage: 150 } } })],
    );
    const me = uidOf(r, 'barrow_wight');
    const foe = uidOf(r, 't_striker', 'enemy');
    const ad = (uid: number) => r.statLog.filter((s) => s.uid === uid).map((s) => s.stats.attackDamage);
    const start = { me: ad(me)[0]!, foe: ad(foe)[0]! };
    const thefts = eventsOf(r, 'statusApplied').filter((e) => e.uid === me && e.status === 'stolen_strength');
    expect(thefts.length).toBeGreaterThan(1);
    expect(thefts.every((e) => e.untilTick === null)).toBe(true);
    const loss = start.foe * 0.3;
    expect(Math.min(...ad(foe))).toBeCloseTo(start.foe - loss);
    // Every theft adds the full loss, a renewed one too, and none of it runs out.
    expect(Math.max(...ad(me))).toBeCloseTo(start.me + loss * thefts.length);
    expect(ad(me).at(-1)).toBeCloseTo(start.me + loss * thefts.length);
  });
});

describe('Ethereal and Wail', () => {
  it('starts beside the farthest enemy, untouchable', () => {
    const r = battle(
      [setup('shade', 3, 7, noMana)],
      [setup('t_striker', 3, 4, still), setup('t_dummy', 6, 0, still)],
    );
    const me = uidOf(r, 'shade');
    expect(
      eventsOf(r, 'statusApplied').some((e) => e.uid === me && e.status === 'ethereal' && e.tick === 0),
    ).toBe(true);
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === me && e.leap);
    expect(leap?.tick).toBe(0);
    expect(Math.max(Math.abs(leap!.to.x - 6), Math.abs(leap!.to.y - 0))).toBe(1);
  });

  it("an ally's death stuns her target, at most once every 8 seconds", () => {
    // Allies that last a moment, so she has a target when they fall.
    const sturdy = { bonus: { flat: { maxHp: 400 } } };
    const r = battle(
      [
        setup('shade', 3, 7, noMana),
        setup('t_frail', 0, 4, sturdy),
        setup('t_frail', 1, 4, sturdy),
        setup('t_frail', 5, 4, sturdy),
      ],
      [
        setup('t_dummy', 6, 0, still),
        setup('t_striker', 0, 3),
        setup('t_striker', 1, 3),
        setup('t_striker', 5, 3),
      ],
    );
    const me = uidOf(r, 'shade');
    const stuns = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.source === me);
    expect(stuns.length).toBeGreaterThan(0);
    const tps = 20;
    for (let i = 1; i < stuns.length; i++)
      expect(stuns[i]!.tick - stuns[i - 1]!.tick).toBeGreaterThanOrEqual(8 * tps);
  });
});

describe('Corpse Burst', () => {
  it('a plagued enemy that dies spreads the plague to the enemies beside it', () => {
    const hardy = { bonus: { flat: { maxHp: 120, moveSpeed: -100 } } };
    const r = battle(
      [setup('plague_bearer', 3, 6, noMana)],
      [setup('t_frail', 3, 3, hardy), setup('t_frail', 2, 3, hardy), setup('t_frail', 4, 3, hardy)],
    );
    const bursts = eventsOf(r, 'plagueBurst');
    expect(bursts.length).toBeGreaterThan(0);
    const first = bursts[0]!;
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.status === 'poison' && e.tick === first.tick && e.uid !== first.uid,
      ),
    ).toBe(true);
  });
});

describe('Raise Champion', () => {
  it('the strongest fallen rises on the Necromancer side', () => {
    const r = battle(
      [
        setup('necromancer', 3, 7, { bonus: { flat: { maxMana: -85, moveSpeed: -100 } } }),
        setup('t_frail', 3, 5),
      ],
      [setup('t_striker', 3, 4, still)],
    );
    const me = uidOf(r, 'necromancer');
    const champ = eventsOf(r, 'risen').find((e) => e.from === me);
    expect(champ).toBeDefined();
    expect(defOf(r, champ!.uid)).toBe('t_frail');
    expect(eventsOf(r, 'unitSpawned').find((e) => e.uid === champ!.uid)?.team).toBe('player');
  });

  // Casts often, with a dummy that never dies in front of him.
  const caster = setup('necromancer', 3, 6, {
    bonus: { flat: { startingMana: 90, maxMana: -30, moveSpeed: -100 } },
  });
  const raisedBy = (r: BattleResult) => {
    const me = uidOf(r, 'necromancer');
    return eventsOf(r, 'risen').filter((e) => e.from === me);
  };

  it('a living champion stronger than every corpse stays and heals (spec 0133)', () => {
    // The Dread Knight falls first and rises; the frail ally that falls later is no match for him.
    const r = battle(
      [
        caster,
        setup('dread_knight', 3, 4, { bonus: { flat: { maxHp: -100000 } } }),
        setup('t_frail', 0, 4, { bonus: { flat: { maxHp: 300 } } }),
      ],
      // The first striker is too tough for the champion to kill, so he keeps getting hurt.
      [
        setup('t_striker', 3, 3, { bonus: { flat: { moveSpeed: -100, maxHp: 20000 } } }),
        setup('t_striker', 0, 3, still),
        setup('t_dummy', 7, 0, still),
      ],
    );
    const raised = raisedBy(r);
    const first = raised.find((e) => defOf(r, e.uid) === 'dread_knight')!;
    expect(first).toBeDefined();
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === first.uid)?.tick ?? Infinity;
    const frail = eventsOf(r, 'unitDied').find((e) => defOf(r, e.uid) === 't_frail')!;
    expect(frail.tick).toBeLessThan(died);
    // Nobody replaces him while he lives, and he is healed with that corpse on the field.
    expect(raised.filter((e) => e.tick > first.tick && e.tick <= died && e.uid !== first.uid)).toEqual([]);
    const me = uidOf(r, 'necromancer');
    expect(
      eventsOf(r, 'heal').some(
        (e) => e.source === me && e.target === first.uid && e.tick > frail.tick && e.tick < died,
      ),
    ).toBe(true);
  });

  it('the Bone Priest never consumes a champion (spec 0133)', () => {
    const r = battle(
      [
        caster,
        setup('bone_priest', 5, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
        setup('t_frail', 3, 4),
      ],
      [setup('t_striker', 3, 3, still)],
    );
    const champs = new Set(raisedBy(r).map((e) => e.uid));
    expect(champs.size).toBeGreaterThan(0);
    const offered = eventsOf(r, 'statusApplied').filter((e) => e.status === 'offered');
    expect(offered.filter((e) => champs.has(e.uid))).toEqual([]);
  });
});
