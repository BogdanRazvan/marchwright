import { weaker } from '../src/core/effects/weaker';
import type { AbilityDef } from '../src/core/defs';
import { describe, expect, it } from 'vitest';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';
import type { BattleResult, BattleUnitSetup } from '../src/core/battle/types';

/** Spec 0166, Part 4: the units whose ability repeated another line's each have one of their own. */
type Flat = Record<string, number>;
const tps = ctx.config.battle.ticksPerSecond;
const at = (def: string, x: number, y: number, flat: Flat = {}): BattleUnitSetup =>
  setup(def, x, y, { bonus: { flat } });
const still = { moveSpeed: -100 };
const tough = { ...still, maxHp: 100000 };
const mute = { ...still, maxMana: 100000 };
const ready = { ...still, startingMana: 1000 };
const enemies = (r: BattleResult) =>
  eventsOf(r, 'unitSpawned')
    .filter((e) => e.team === 'enemy')
    .map((e) => e.uid);
const first = (r: BattleResult, def: string) =>
  eventsOf(r, 'abilityCast').find((e) => e.uid === uidOf(r, def))!.tick;
/** Ability damage `def` deals at the tick of its first cast, by enemy. */
const blow = (r: BattleResult, def: string): Map<number, number> => {
  const tick = first(r, def);
  const m = new Map<number, number>();
  for (const e of eventsOf(r, 'damage'))
    if (e.source === uidOf(r, def) && e.cause === 'ability' && e.tick === tick)
      m.set(e.target, (m.get(e.target) ?? 0) + e.amount);
  return m;
};
const on = (r: BattleResult, status: string) =>
  eventsOf(r, 'statusApplied').filter((e) => e.status === status);

describe('abilities of their own', () => {
  it('Phylactery: a death brings him back sooner', () => {
    const back = (others: BattleUnitSetup[]) => {
      const r = battle(
        [at('necromancer', 0, 7, { ...mute, maxHp: -800 }), at('t_dummy', 7, 7, tough), ...others],
        [
          at('t_archer', 0, 4, { ...still, attackDamage: 200, attackSpeed: -0.7 }),
          at('t_striker', 7, 4, tough),
        ],
      );
      const down = eventsOf(r, 'collapsed')[0]!.tick;
      return eventsOf(r, 'unitRevived').find((e) => e.tick > down)!.tick - down;
    };
    const alone = back([]);
    expect(alone).toBe(8 * tps);
    // A frail ally falls to the striker a little later.
    expect(back([at('t_frail', 7, 5, still), at('t_frail', 6, 5, still)])).toBeLessThan(alone);
  });

  it('Misdirection: a dodged blow lands on the enemy next to the attacker', () => {
    const r = battle(
      [at('acrobat', 3, 4, { ...mute, dodgeChance: 1, attackDamage: 1, maxHp: 50000 })],
      [at('t_striker', 3, 3, tough), at('t_dummy', 4, 2, tough)],
    );
    const other = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'damage').some((e) => e.target === other && e.source === uidOf(r, 'acrobat'))).toBe(
      true,
    );
  });

  it('Shuriken: every enemy within 3 cells, none beyond', () => {
    const r = battle(
      [at('chunin', 3, 7, still)],
      [at('t_dummy', 3, 6, tough), at('t_dummy', 5, 5, tough), at('t_dummy', 0, 0, tough)],
    );
    const [a, b] = enemies(r);
    expect(new Set(blow(r, 'chunin').keys())).toEqual(new Set([a, b]));
  });

  it('Wither: every other hexed enemy feels it too', () => {
    const wither = ctx.content.db.abilities.wither!;
    expect(wither.steps.at(-1)!.target).toMatchObject({ kind: 'all', has: 'hex' });
  });

  it('Sand Volley: the Horse Lord shoots every enemy within 4 cells', () => {
    const near = [1, 2, 3, 4, 5].map((x) => at('t_dummy', x, 3, tough));
    const r = battle([at('horse_lord', 3, 6, ready)], [...near, at('t_dummy', 7, 0, tough)]);
    expect(blow(r, 'horse_lord').size).toBe(5);
  });

  it('Fed by Fire: a burning target fills his mana', () => {
    // A dummy that burns against one that ran out of fire: how long until his second and third breath.
    const casts = (def: string) => {
      const r = battle([at(def, 3, 6, ready)], [at('t_dummy', 3, 3, tough)]);
      return eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, def));
    };
    const { stats } = ctx.content.db.units.fire_eater!;
    const [a, b] = casts('fire_eater');
    // Ten mana an attack and nothing else would take this many attacks.
    const attacks = Math.ceil(stats.maxMana / ctx.config.battle.manaPerAttack);
    expect(b!.tick - a!.tick).toBeLessThan((attacks / stats.attackSpeed) * tps);
  });

  it('Searing Faith: the ally he blessed burns what it attacks', () => {
    const r = battle(
      [at('priest', 3, 7, ready), at('t_striker', 3, 5, { ...tough })],
      [at('t_dummy', 3, 4, { ...tough, attackDamage: 50 })],
    );
    const ally = uidOf(r, 't_striker');
    expect(on(r, 'searing_faith').some((e) => e.uid === ally)).toBe(true);
    expect(on(r, 'fire').some((e) => e.uid === enemies(r)[0])).toBe(true);
  });

  it('Plague Flask: all the poison on his target spreads around it, two cells wide at 3 stars', () => {
    const sick = (id: string) => {
      const r = battle(
        [at(id, 3, 6, ready)],
        [
          at('t_dummy', 3, 3, tough),
          at('t_dummy', 4, 2, tough),
          at('t_dummy', 5, 1, tough),
          at('t_dummy', 0, 0, tough),
        ],
      );
      const tick = first(r, id);
      return new Set(
        on(r, 'poison')
          .filter((e) => e.tick === tick)
          .map((e) => e.uid),
      ).size;
    };
    expect(sick('plague_bearer')).toBe(2);
    expect(sick('plague_lord')).toBe(3);
  });

  it('Plague Flask: a target it kills spreads its poison once, by dying', () => {
    // At one of these healths it is the flask that kills, with poison from his attacks already on the target.
    const spreads = Array.from({ length: 30 }, (_, i) => 200 + i * 25).flatMap((hp) => {
      const r = battle(
        [at('plague_bearer', 3, 6, still)],
        [at('t_dummy', 3, 3, { ...still, maxHp: hp - 100000 }), at('t_dummy', 4, 2, tough)],
      );
      const [target, neighbour] = enemies(r);
      const died = eventsOf(r, 'unitDied').find((e) => e.uid === target)!;
      const byFlask = eventsOf(r, 'abilityCast').some((c) => c.tick === died.tick);
      return byFlask
        ? [on(r, 'poison').filter((e) => e.uid === neighbour && e.tick === died.tick).length]
        : [];
    });
    expect(spreads.length).toBeGreaterThan(0);
    expect(new Set(spreads)).toEqual(new Set([1]));
  });

  it('Human Cannonball: never lands on an enemy he cannot see', () => {
    const r = battle(
      [at('strongman', 3, 5, { ...still, startingMana: 1000, manaRegen: 60, maxHp: 50000 })],
      [
        at('t_dummy', 3, 4, { maxHp: 100000 }),
        at('t_dummy', 5, 3, tough),
        ...['sootling', 'candle_thief', 'lantern_eater'].map((id, i) => at(id, i, 0, tough)),
      ],
    );
    const me = uidOf(r, 'strongman');
    const hidden = on(r, 'stealth');
    const landed = on(r, 'stun').filter((e) => e.source === me);
    expect(hidden.length).toBeGreaterThan(0);
    expect(landed.length).toBeGreaterThan(0);
    for (const l of landed)
      expect(hidden.some((h) => h.uid === l.uid && h.tick <= l.tick && l.tick < (h.untilTick ?? 0))).toBe(
        false,
      );
  });

  it('Soul Rend: twice the damage on a target that stands alone', () => {
    const hit = (more: BattleUnitSetup[]) => {
      const r = battle([at('shade', 3, 4, ready)], [at('t_dummy', 3, 3, tough), ...more]);
      return [...blow(r, 'shade').values()][0]!;
    };
    const lone = hit([]);
    expect(lone).toBeCloseTo(2 * hit([at('t_dummy', 4, 2, tough)]), -1);
  });

  it('Battering Ram: he follows the enemy he pushed and attacks again', () => {
    const r = battle([at('rook', 3, 5, { maxMana: 100000 })], [at('t_dummy', 3, 4, { maxHp: 100000 })]);
    const push = eventsOf(r, 'unitMoved').find((e) => e.forced)!;
    const me = uidOf(r, 'rook');
    const step = eventsOf(r, 'unitMoved').find((e) => e.uid === me && e.tick > push.tick);
    expect(step?.to).toEqual({ x: push.to.x, y: push.to.y + 1 });
    // The free attack lands at once, well before his next one.
    const soon = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.tick > push.tick && e.tick < push.tick + tps / 2,
    );
    expect(soon.length).toBeGreaterThan(0);
  });

  it('Bone Ward: blocks basic attacks on him and the allies next to him', () => {
    const r = battle(
      [at('bone_priest', 3, 6, ready), at('t_dummy', 4, 6, tough), at('t_dummy', 7, 7, tough)],
      [at('t_dummy', 3, 3, tough)],
    );
    const tick = first(r, 'bone_priest');
    expect(on(r, 'block').filter((e) => e.tick === tick)).toHaveLength(2);
  });

  it('Bulwark: the enemies at the allies he guards must attack him', () => {
    const r = battle(
      [at('marshal', 3, 5, ready), at('t_dummy', 4, 5, tough)],
      [at('t_striker', 5, 4, tough), at('t_dummy', 0, 0, tough)],
    );
    const [near, far] = enemies(r);
    const called = on(r, 'taunt').map((e) => e.uid);
    expect(called).toContain(near);
    expect(called).not.toContain(far);
  });

  it('Moonlight: the enemy nearest the healed ally is slowed', () => {
    const r = battle(
      [at('moon_priestess', 3, 7, ready), at('t_dummy', 3, 5, tough)],
      [at('t_striker', 3, 4, tough)],
    );
    expect(on(r, 'moonstruck').some((e) => e.uid === enemies(r)[0])).toBe(true);
  });

  it('Into the Ring: the Beast Tamer calls one more lion when the first dies', () => {
    const lions = (id: string, lion: string) => {
      const r = battle(
        [at(id, 3, 7, { ...mute, maxHp: 50000 })],
        [at('t_striker', 3, 4, { ...tough, moveSpeed: 0, attackDamage: 900 })],
      );
      return eventsOf(r, 'unitSpawned').filter((e) => e.def === lion).length;
    };
    expect(lions('beast_tamer', 'great_lion')).toBe(2);
    expect(lions('lion_tamer', 'circus_lion')).toBe(1);
  });
});

describe('a page of the Living Library is weaker in every part', () => {
  const strike = {
    id: 'x',
    name: 'X',
    description: '',
    steps: [
      {
        target: { kind: 'self' },
        effects: [
          {
            type: 'damage',
            damageType: 'magic',
            amount: { flat: 100, pct: { of: 'selfAttackDamage', value: 200 } },
          },
          { type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 50 } } },
          { type: 'gainMana', amount: { flat: 10 } },
          {
            type: 'later',
            delaySec: 2,
            steps: [
              {
                target: { kind: 'self' },
                effects: [{ type: 'shield', amount: { flat: [10, 20, 30] }, durationSec: 4 }],
              },
            ],
          },
        ],
      },
    ],
  } as unknown as AbilityDef;

  it('scales what lands later too, and never the same damage twice', () => {
    const half = JSON.parse(JSON.stringify(weaker(strike, 0.5))) as typeof strike;
    expect(half.steps[0]!.effects).toEqual([
      {
        type: 'damage',
        damageType: 'magic',
        amount: { flat: 50, pct: { of: 'selfAttackDamage', value: 100 } },
      },
      { type: 'heal', amount: { pct: { of: 'previousStepDamage', value: 50 } } },
      { type: 'gainMana', amount: { flat: 10 } },
      {
        type: 'later',
        delaySec: 2,
        steps: [
          {
            target: { kind: 'self' },
            effects: [{ type: 'shield', amount: { flat: [5, 10, 15] }, durationSec: 4 }],
          },
        ],
      },
    ]);
    expect(weaker(strike, 1)).toBe(strike);
  });
});
