import { describe, expect, it } from 'vitest';
import { ctx, battle, eventsOf, setup, uidOf } from './helpers';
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
        setup('t_striker', 4, 4),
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
    const r = battle(
      [setup('necromancer', 3, 4, noMana)],
      [setup('t_striker', 3, 3, { bonus: { pct: { maxHp: 100 } } })],
    );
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

  it('the Bone Priest consumes a summon and shields nobody', () => {
    const r = battle(
      [setup('bone_priest', 2, 6, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }), digger],
      [setup('t_dummy', 3, 0, still)],
    );
    const priest = uidOf(r, 'bone_priest');
    const offered = eventsOf(r, 'statusApplied').filter((e) => e.status === 'offered' && e.source === priest);
    expect(offered.length).toBeGreaterThan(0);
    expect(defOf(r, offered[0]!.uid)).toBe('risen_minion');
    expect(eventsOf(r, 'unitDied').some((e) => e.uid === offered[0]!.uid && e.killer === null)).toBe(true);
    expect(eventsOf(r, 'shield').some((e) => e.source === priest)).toBe(false);
  });

  it.each([
    ['bone_priest', 30],
    ['bone_bishop', 35],
    ['charnel_pontiff', 55],
  ])('%s shares %i%% of the victim’s max health, filling whoever misses the most first', (id, pct) => {
    const r = battle(
      [
        setup(id, 0, 7, { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } }),
        setup('gravedigger', 1, 7, { bonus: { flat: { startingMana: 80, moveSpeed: -100 } } }),
        setup('t_dummy', 3, 5, still),
        setup('t_archer', 5, 5, { bonus: { flat: { maxHp: 100000, moveSpeed: -100 } } }),
      ],
      [
        setup('t_striker', 3, 4, still),
        setup('t_striker', 5, 4, { bonus: { flat: { moveSpeed: -100, attackDamage: 40 } } }),
      ],
    );
    const me = uidOf(r, id);
    const max = new Map(eventsOf(r, 'unitSpawned').map((e) => [e.uid, e.maxHp]));
    let checked = 0;
    let gift: { left: number; last: number } | null = null;
    for (const e of r.events) {
      if (e.type === 'statusApplied' && e.status === 'offered' && e.source === me)
        gift = { left: Math.round((max.get(e.uid)! * pct) / 100), last: Infinity };
      if (e.type === 'heal') {
        if (gift && e.source === me) {
          const missing = max.get(e.target)! - (e.hp - e.amount);
          expect(e.amount).toBe(Math.min(gift.left, missing));
          expect(missing).toBeLessThanOrEqual(gift.last);
          gift = { left: gift.left - e.amount, last: missing };
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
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
  it('takes the attack damage Siphon Power removes, and keeps it until combat ends', () => {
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

describe('Soul Chains (spec 0137)', () => {
  /** Casts once at the start, never attacks to any effect. */
  const lich = setup('necromancer', 3, 5, {
    bonus: { flat: { startingMana: 1000, manaRegen: -1000, attackDamage: -100000, moveSpeed: -100 } },
  });
  const foes = () => [
    setup('t_dummy', 3, 3, still),
    setup('t_dummy', 4, 3, still),
    setup('t_dummy', 2, 3, still),
    setup('t_dummy', 0, 0, still),
  ];
  const chained = (r: BattleResult) =>
    eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'soul_chain' && e.source === uidOf(r, 'necromancer'),
    );

  it('chains the 3 nearest enemies and hits each once, with no body on the field', () => {
    const r = battle([lich], foes());
    const first = chained(r).filter((e) => e.tick === chained(r)[0]!.tick);
    const all = eventsOf(r, 'unitSpawned').filter((e) => e.def === 't_dummy');
    const far = all.find((e) => e.cell.x === 0 && e.cell.y === 0)!;
    expect(first).toHaveLength(3);
    expect(first.map((e) => e.uid)).not.toContain(far.uid);
    // The cast's own hits don't run along the chain they start.
    expect(eventsOf(r, 'damage').some((e) => e.cause === 'chained' && e.tick === first[0]!.tick)).toBe(false);
  });

  it('passes a share of what one loses to the others, once, and stops when the chain ends', () => {
    const r = battle([lich, setup('t_striker', 3, 4, still)], foes());
    const cast = chained(r)[0]!;
    const on = new Set(chained(r).map((e) => e.uid));
    const step = ctx.content.db.abilities.soul_chains!.steps[0]!.effects[1]!;
    if (step.type !== 'soulChain') throw new Error('no chain');
    const blow = eventsOf(r, 'damage').find(
      (e) => e.cause === 'attack' && on.has(e.target) && e.amount > 0 && e.tick > cast.tick,
    )!;
    expect(blow.tick).toBeLessThan(cast.untilTick!);
    const shares = eventsOf(r, 'damage').filter((e) => e.cause === 'chained' && e.tick === blow.tick);
    expect(shares).toHaveLength(2);
    for (const s of shares) {
      expect(s.target).not.toBe(blow.target);
      expect(s.source).toBe(uidOf(r, 'necromancer'));
      expect(s.amount).toBe(Math.round((blow.amount * (step.sharePct as number)) / 100));
    }
    const last = Math.max(...chained(r).map((e) => e.untilTick!));
    expect(eventsOf(r, 'statusEnded').some((e) => e.status === 'soul_chain')).toBe(true);
    expect(eventsOf(r, 'damage').some((e) => e.cause === 'chained' && e.tick > last)).toBe(false);
  });

  it('a new cast lets the old chain go', () => {
    const often = setup('necromancer', 3, 5, {
      bonus: { flat: { startingMana: 1000, manaRegen: 60, attackDamage: -100000, moveSpeed: -100 } },
    });
    const r = battle([often], foes());
    const casts = [...new Set(chained(r).map((e) => e.tick))];
    expect(casts.length).toBeGreaterThan(1);
    expect(casts[1]! - casts[0]!).toBeLessThan(5 * 20);
    const ended = eventsOf(r, 'statusEnded').filter((e) => e.status === 'soul_chain' && e.tick === casts[1]);
    expect(ended).toHaveLength(3);
  });
});

describe('what each star adds (spec 0166)', () => {
  const tough = { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } };
  const once = { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } };
  /** Stands there: never casts, never hurts. */
  const quiet = {
    bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000, maxHp: 50000 } },
  };
  const killer = (x: number, y: number, attackDamage = 5000) =>
    setup('t_striker', x, y, { bonus: { flat: { attackDamage, maxHp: 500000 } } });
  const enemies = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned')
      .filter((s) => s.team === 'enemy')
      .map((s) => s.uid);
  const status = (r: BattleResult, uid: number, id: string) =>
    eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === id);
  /** Blows of `by` on the tick after one of `casts`. */
  const hitsAfter = (r: BattleResult, by: number[], casts: number[]) =>
    eventsOf(r, 'damage').filter(
      (d) => d.source !== null && by.includes(d.source) && casts.includes(d.tick - 1),
    ).length;
  const castAt = (r: BattleResult, unit: string) =>
    eventsOf(r, 'abilityCast').find((e) => e.uid === uidOf(r, unit))!.tick;

  it('Grave Wight: Siphon Power also steals its buffs', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 4, { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } })],
        [
          setup('t_dummy', 3, 3, tough),
          setup('sand_novice', 3, 2, {
            bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 40, maxHp: 100000 } },
          }),
        ],
      );
      return status(r, uidOf(r, id), 'quicken').length > 0;
    };
    expect(run('grave_wight')).toBe(true);
    expect(run('barrow_wight')).toBe(false);
  });

  it('Wight Lord: his summons on the board get a share of what he steals', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 4, tough), setup('gravedigger', 0, 7, once)],
        [setup('t_striker', 3, 3, { bonus: { flat: { moveSpeed: -100, maxHp: 100000 } } })],
      );
      const minion = eventsOf(r, 'unitSpawned').find((s) => s.def === 'risen_minion')!.uid;
      return status(r, minion, 'stolen_strength').length > 0;
    };
    expect(run('wight_lord')).toBe(true);
    expect(run('grave_wight')).toBe(false);
  });

  it('Wraith Archer: his skeleton archers shoot along with each cast', () => {
    const shots = (id: string) => {
      const r = battle(
        [setup(id, 3, 7, { bonus: { flat: { moveSpeed: -100, manaRegen: 30, attackDamage: -100000 } } })],
        [
          setup('t_dummy', 3, 3, { ...still, hpPct: 1 }),
          setup('t_dummy', 4, 3, tough),
          setup('t_dummy', 2, 3, tough),
        ],
      );
      const bones = eventsOf(r, 'unitSpawned')
        .filter((s) => s.def === 'risen_archer')
        .map((s) => s.uid);
      expect(bones.length).toBeGreaterThan(0);
      const casts = eventsOf(r, 'abilityCast')
        .filter((e) => e.uid === uidOf(r, id))
        .map((e) => e.tick);
      return hitsAfter(r, bones, casts);
    };
    expect(shots('wraith_archer')).toBeGreaterThan(shots('deadeye'));
  });

  it('Ghoul: a Devour that kills makes his bone pile ready again', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 5, { bonus: { flat: { maxMana: -40, manaRegen: 15 } } })],
        [
          killer(3, 4),
          setup('t_dummy', 2, 4, { ...still, hpPct: 1 }),
          setup('t_dummy', 4, 4, { ...still, hpPct: 1 }),
        ],
      );
      return eventsOf(r, 'collapsed').filter((e) => e.uid === uidOf(r, id)).length;
    };
    expect(run('shambler')).toBeLessThanOrEqual(1);
    expect(run('ghoul')).toBeGreaterThanOrEqual(1);
  });

  it('Ghast: his bone pile poisons the enemies next to it', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 4, noMana)],
        [
          setup('t_striker', 3, 3, {
            bonus: { flat: { attackDamage: 9000, attackSpeed: -0.85, maxHp: 100000 } },
          }),
        ],
      );
      return status(r, enemies(r)[0]!, 'poison').length;
    };
    expect(run('ghast')).toBeGreaterThanOrEqual(1);
    expect(run('ghoul')).toBe(0);
  });

  it('Death Knight: his summons near him turn on the enemy he drags in; the Dread Knight drags a second', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 6, once)],
        [
          setup('t_archer', 0, 0, { bonus: { flat: { maxHp: 100000 } } }),
          setup('t_archer', 6, 1, { bonus: { flat: { maxHp: 100000, maxMana: 100000, startingMana: 900 } } }),
        ],
      );
      const at = castAt(r, id);
      return new Set(
        eventsOf(r, 'unitMoved')
          .filter((m) => m.forced && m.tick === at)
          .map((m) => m.uid),
      ).size;
    };
    expect(run('death_knight')).toBe(1);
    expect(run('dread_knight')).toBe(2);
  });

  it('Death Knight: his summons turn from their own fight to the enemy he drags in', () => {
    const run = (id: string) => {
      const r = battle(
        [
          setup(id, 3, 6, { bonus: { flat: { maxHp: 50000, attackDamage: -100000 } } }),
          setup('gravedigger', 3, 7, {
            bonus: { flat: { startingMana: 1000, maxHp: 50000, moveSpeed: -100 } },
          }),
        ],
        [
          setup('t_dummy', 3, 3, { bonus: { flat: { maxHp: 100000 } } }),
          setup('t_archer', 0, 0, { bonus: { flat: { maxHp: 100000, moveSpeed: -1.4 } } }),
        ],
      );
      const at = castAt(r, id);
      const bones = eventsOf(r, 'unitSpawned')
        .filter((s) => s.def === 'risen_minion' && s.tick < at)
        .map((s) => s.uid);
      expect(bones.length).toBeGreaterThan(0);
      expect(eventsOf(r, 'unitMoved').some((m) => m.forced && m.tick === at)).toBe(true);
      const next = eventsOf(r, 'attack').find((a) => bones.includes(a.uid) && a.tick > at + 1);
      return next?.target === uidOf(r, 't_archer', 'enemy');
    };
    expect(run('death_knight')).toBe(true);
  });

  it('Dread Knight: his summons near the two enemies he drags in turn on both', () => {
    const r = battle(
      [
        setup('dread_knight', 3, 6, { bonus: { flat: { maxHp: 50000, attackDamage: -100000 } } }),
        setup('gravedigger', 3, 7, {
          bonus: { flat: { startingMana: 1000, maxHp: 50000, moveSpeed: -100 } },
        }),
        setup('gravedigger', 4, 7, {
          bonus: { flat: { startingMana: 1000, maxHp: 50000, moveSpeed: -100 } },
        }),
      ],
      [
        setup('t_dummy', 3, 3, { bonus: { flat: { maxHp: 100000 } } }),
        setup('t_archer', 0, 0, { bonus: { flat: { maxHp: 100000, moveSpeed: -1.4 } } }),
        setup('t_striker', 6, 1, {
          bonus: { flat: { maxHp: 100000, moveSpeed: -1.4, maxMana: 100000, startingMana: 900 } },
        }),
      ],
    );
    const at = castAt(r, 'dread_knight');
    const bones = eventsOf(r, 'unitSpawned')
      .filter((s) => s.def === 'risen_minion' && s.tick < at)
      .map((s) => s.uid);
    const next = bones.map((b) => eventsOf(r, 'attack').find((a) => a.uid === b && a.tick > at + 1)?.target);
    expect(next).toContain(uidOf(r, 't_archer', 'enemy'));
    expect(next).toContain(uidOf(r, 't_striker', 'enemy'));
    expect(next).not.toContain(uidOf(r, 't_dummy', 'enemy'));
  });

  it('Bone Bishop: the summon he offers bursts; the Charnel Pontiff’s stands up again once', () => {
    const run = (id: string) => {
      const r = battle(
        [
          setup(id, 0, 7, quiet),
          setup('gravedigger', 6, 7, {
            bonus: {
              flat: {
                moveSpeed: -100,
                startingMana: 1000,
                manaRegen: -1000,
                maxHp: 50000,
                attackDamage: -100000,
              },
            },
          }),
        ],
        [setup('t_dummy', 3, 0, tough)],
      );
      const offered = eventsOf(r, 'statusApplied').find((s) => s.status === 'offered')!;
      return {
        burst: eventsOf(r, 'boneBurst').some((b) => b.tick === offered.tick),
        back: eventsOf(r, 'unitSpawned').some((s) => s.def === 'risen_minion' && s.tick > offered.tick),
        times: eventsOf(r, 'statusApplied').filter((s) => s.status === 'offered').length,
      };
    };
    expect(run('bone_priest')).toMatchObject({ burst: false, back: false });
    expect(run('bone_bishop')).toMatchObject({ burst: true, back: false });
    expect(run('charnel_pontiff')).toEqual({ burst: true, back: true, times: 2 });
  });

  it('Banshee: a Soul Rend that kills takes her to the most hurt enemy, untouchable', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 7, { bonus: { flat: { startingMana: 1000, manaRegen: -1000 } } })],
        [
          setup('t_dummy', 3, 0, { bonus: { flat: { moveSpeed: -100, maxHp: -99000 } }, hpPct: 10 }),
          setup('t_dummy', 6, 3, { bonus: { flat: { moveSpeed: -100 } }, hpPct: 50 }),
        ],
      );
      const at = castAt(r, id);
      return {
        ghost: status(r, uidOf(r, id), 'ethereal').some((s) => s.tick === at),
        leap: eventsOf(r, 'unitMoved').some((m) => m.uid === uidOf(r, id) && m.leap && m.tick === at),
      };
    };
    expect(run('shade').leap).toBe(false);
    expect(run('banshee')).toEqual({ ghost: true, leap: true });
  });

  it('Keening Queen: her wail stuns and silences every enemy next to her', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 7, noMana), setup('t_frail', 0, 5, { bonus: { flat: { maxHp: 300 } } })],
        [setup('t_dummy', 3, 0, tough), setup('t_dummy', 3, 1, tough), killer(0, 4, 100)],
      );
      const near = enemies(r).slice(0, 2);
      return near.filter((u) => status(r, u, 'silence').length > 0).length;
    };
    expect(run('keening_queen')).toBe(2);
    expect(run('banshee')).toBe(0);
  });

  it('Lich: an enemy that dies on his chain rises as his minion', () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 5, once), setup('t_striker', 3, 4, tough)],
        [
          setup('t_dummy', 3, 3, { bonus: { flat: { maxHp: -99000, moveSpeed: -100 } }, hpPct: 25 }),
          setup('t_dummy', 4, 3, tough),
        ],
      );
      return eventsOf(r, 'unitSpawned').some((s) => s.def === 'risen_minion' && s.team === 'player');
    };
    expect(run('lich')).toBe(true);
    expect(run('necromancer')).toBe(false);
  });

  it('Archlich: whoever hits his phylactery is chained', () => {
    const run = (id: string) => {
      const r = battle([setup(id, 3, 4, noMana)], [killer(3, 3), killer(2, 3)]);
      const down = eventsOf(r, 'collapsed')[0]!.tick;
      return enemies(r).filter((u) => status(r, u, 'soul_chain').some((s) => s.tick > down)).length;
    };
    expect(run('archlich')).toBeGreaterThan(0);
    expect(run('lich')).toBe(0);
  });
});

describe('Offering, chains and sleep: what lasts past a fall (spec 0166)', () => {
  const quietly = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };

  it('a glass double offered by the Charnel Pontiff stays gone', () => {
    const r = battle(
      [
        setup('charnel_pontiff', 0, 7, quietly),
        setup('perfect_copy', 4, 7, {
          bonus: {
            flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 60, attackDamage: -100000, maxHp: 50000 },
          },
        }),
      ],
      [setup('t_dummy', 4, 6, still)],
    );
    const doubles = eventsOf(r, 'unitSpawned').filter((s) => s.def === 'perfect_copy' && s.tick > 0);
    const offered = eventsOf(r, 'statusApplied').filter(
      (s) => s.status === 'offered' && doubles.some((d) => d.uid === s.uid),
    );
    expect(offered.length).toBeGreaterThan(0);
    // Every double stands where a cast put it: none comes back on its own.
    const casts = new Set(
      eventsOf(r, 'abilityCast')
        .filter((c) => c.uid === uidOf(r, 'perfect_copy'))
        .map((c) => c.tick),
    );
    expect(doubles.every((d) => casts.has(d.tick))).toBe(true);
  });

  it('whoever hits the Archlich’s phylactery is chained to rise as his minion too', () => {
    const jar = ctx.content.db.units.archlich!.passive!.reassemble!.chain!;
    expect(jar.raises).toBe('risen_minion');
  });

  it('a sleeper that falls to a phylactery wakes, and its sleep moves on', () => {
    const r = battle(
      // His own attacks fell the sleeper: allies let one lie.
      [
        setup('oneiromancer', 3, 4, {
          bonus: { flat: { startingMana: 1000, manaRegen: -1000, moveSpeed: -100, attackDamage: 100 } },
        }),
      ],
      [setup('necromancer', 3, 3, quietly), setup('t_dummy', 6, 0, still)],
    );
    const lich = uidOf(r, 'necromancer', 'enemy');
    const down = eventsOf(r, 'collapsed').find((e) => e.uid === lich)!;
    const slept = eventsOf(r, 'statusApplied').find((s) => s.uid === lich && s.status === 'asleep')!;
    expect(slept.tick).toBeLessThan(down.tick);
    expect(slept.untilTick!).toBeGreaterThan(down.tick);
    expect(
      eventsOf(r, 'statusEnded').some((s) => s.uid === lich && s.status === 'asleep' && s.tick === down.tick),
    ).toBe(true);
    const next = eventsOf(r, 'statusApplied').filter((s) => s.status === 'asleep' && s.uid !== lich);
    expect(next.some((s) => s.tick === down.tick)).toBe(true);
  });
});
