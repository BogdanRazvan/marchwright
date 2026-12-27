import { describe, expect, it } from 'vitest';
import { HALF, simulate, teamTraits } from '../src/core';
import type { BattleInput, UnitDef } from '../src/core';
import { cannonSpot } from '../src/core/board';
import { contentDb } from '../src/content';
import { battle, ctx, eventsOf, exactCtx, setup, testDb, testUnits, uidOf } from './helpers';

/** The Deepforge Dwarves (spec 0112): the cannon, the Anvilguard, Sapper and Thunderer lines. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
const trio = [setup('anvilguard', 2, 5), setup('sapper', 3, 5), setup('thunderer', 4, 6)];
const five = [...trio, setup('tinkerer', 1, 5), setup('steam_knight', 5, 6)];
const dummies = [setup('t_dummy', 3, 1, still)];

const fight = (input: Partial<BattleInput>) =>
  simulate({ seed: 1, player: trio, enemy: dummies, ...input }, ctx);

describe('the cannon', () => {
  it('comes with 3 dwarves, on its own side, and not with 2', () => {
    expect(teamTraits(ctx.content, ['anvilguard', 'sapper']).find((t) => t.trait === 'dwarves')?.level).toBe(
      -1,
    );
    const has = (n: number) =>
      eventsOf(fight({ player: trio.slice(0, n) }), 'unitSpawned').some((e) => e.def === 'dwarf_cannon');
    expect([has(2), has(3)]).toEqual([false, true]);
    const e = eventsOf(
      fight({
        player: dummies.map(() => setup('t_dummy', 3, 6)),
        enemy: [setup('anvilguard', 2, 2), setup('sapper', 3, 2), setup('thunderer', 4, 1)],
      }),
      'unitSpawned',
    ).find((x) => x.def === 'dwarf_cannon')!;
    expect([e.team, e.cell.y]).toEqual(['enemy', 0]);
  });

  it('stands where the player put it, or on the nearest free cell', () => {
    const cell = (c?: { x: number; y: number }) =>
      eventsOf(fight(c ? { cannon: c } : {}), 'unitSpawned').find((e) => e.def === 'dwarf_cannon')!.cell;
    expect(cell({ x: 6, y: 5 })).toEqual({ x: 6, y: 5 });
    expect(cell()).toEqual({ x: 3, y: 7 });
    const taken = cell({ x: 3, y: 5 });
    expect(taken).not.toEqual({ x: 3, y: 5 });
    expect(Math.abs(taken.x - 3)).toBeLessThanOrEqual(1);
    expect(cannonSpot('player', { x: 0, y: 0 }, () => false)!.y).toBe(HALF);
    expect(cannonSpot('player', undefined, () => true)).toBeNull();
  });

  it('grows with the stars of the dwarves who brought it', () => {
    const maxHp = (ids: string[]) => {
      const r = fight({ player: ids.map((id, i) => setup(id, i + 2, 5)) });
      return eventsOf(r, 'unitSpawned').find((e) => e.def === 'dwarf_cannon')!.maxHp;
    };
    const one = maxHp(['anvilguard', 'sapper', 'thunderer']);
    const two = maxHp(['forgewarden', 'blastminer', 'boomgunner']);
    const three = maxHp(['anvil_thane', 'master_of_mines', 'thunderlord']);
    const pct = contentDb.traits.dwarves!.thresholds[0]!.cannon!.starPct as readonly number[];
    expect(two / one).toBeCloseTo(1 + pct[1]! / 100, 1);
    expect(three / one).toBeCloseTo(1 + pct[2]! / 100, 1);
  });

  it('does not keep its side in the fight', () => {
    const r = fight({
      player: trio.map((u) => ({ ...u, bonus: { pct: { maxHp: -99 } } })),
      enemy: [setup('t_striker', 2, 4 - 1), setup('t_striker', 3, 3), setup('t_striker', 4, 3)],
    });
    expect(r.winner).toBe('enemy');
  });

  it('reloads sooner with 5 dwarves when one casts, not with 3', () => {
    const shots = (player: typeof trio) => {
      const r = fight({ player });
      const gun = uidOf(r, 'dwarf_cannon');
      return eventsOf(r, 'attack').filter(
        (e) => e.uid === gun && e.tick < 20 * ctx.config.battle.ticksPerSecond,
      ).length;
    };
    expect(shots(five)).toBeGreaterThan(shots(trio));
  });
});

describe('Anvilguard', () => {
  it('shields the most hurt ally beside him, else himself', () => {
    const r = battle(
      [setup('anvilguard', 3, 5, still), setup('t_dummy', 4, 5, { ...still, hpPct: 50 })],
      [setup('t_dummy', 3, 4, still)],
    );
    const me = uidOf(r, 'anvilguard');
    const s = eventsOf(r, 'shield').find((e) => e.source === me && e.amount > 0)!;
    expect(s.target).toBe(uidOf(r, 't_dummy'));
    const alone = battle([setup('anvilguard', 3, 5, still)], [setup('t_dummy', 3, 4, still)]);
    expect(eventsOf(alone, 'shield').find((e) => e.amount > 0)!.target).toBe(uidOf(alone, 'anvilguard'));
  });

  it('a shield he made bursts around whoever wore it when it breaks', () => {
    const r = battle(
      [
        setup('anvilguard', 2, 6, { bonus: { flat: { moveSpeed: -100, startingMana: 60 } } }),
        setup('t_dummy', 3, 5, { ...still, hpPct: 50 }),
      ],
      [
        setup('t_striker', 4, 4, { bonus: { flat: { moveSpeed: -100, attackDamage: 300 } } }),
        setup('t_dummy', 7, 0, still),
      ],
    );
    const me = uidOf(r, 'anvilguard');
    const burst = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'trait');
    expect(burst.length).toBeGreaterThan(0);
    // Around the ally at 3,5: the striker at 4,4 is hit though it is two cells from the Anvilguard.
    expect(new Set(burst.map((e) => e.target))).toEqual(new Set([uidOf(r, 't_striker', 'enemy')]));
  });
});

describe('Sapper', () => {
  const tps = ctx.config.battle.ticksPerSecond;
  const dug = (r: ReturnType<typeof battle>, uid: number) =>
    eventsOf(r, 'statusEnded').find((e) => e.uid === uid && e.status === 'tunnel')!.tick;

  it('goes under at once, digs to the farthest enemy and stuns it for the trip plus 0.5s', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const r = battle(
        [setup('sapper', 3, 5), setup('t_dummy', 0, 7)],
        [setup('t_dummy', 3, 3, still), setup('t_frail', 6, 0, still)],
        seed,
      );
      const me = uidOf(r, 'sapper');
      const far = uidOf(r, 't_frail', 'enemy');
      const under = eventsOf(r, 'statusApplied').find((e) => e.uid === me && e.status === 'tunnel')!;
      expect(under.tick).toBe(0);
      const up = dug(r, me);
      const at = eventsOf(r, 'unitMoved').find((e) => e.uid === me && e.tick === up)!.to;
      expect(Math.max(Math.abs(at.x - 6), at.y)).toBe(1);
      const stuns = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.tick === up);
      expect(stuns.map((e) => [e.uid, e.untilTick! - e.tick])).toEqual([[far, up + tps / 2]]);
      const first = eventsOf(r, 'attack').find((e) => e.uid === me)!;
      expect([first.target, first.tick >= up]).toEqual([far, true]);
    }
  });

  it('is never hit underground, and leaves his cell free', () => {
    const r = battle([setup('sapper', 3, 4), setup('t_dummy', 0, 7)], [setup('t_striker', 3, 0, still)]);
    const me = uidOf(r, 'sapper');
    expect(dug(r, me)).toBeGreaterThan(0);
    expect(eventsOf(r, 'damage').some((e) => e.target === me && e.tick < dug(r, me))).toBe(false);
  });

  it('goes on to another enemy when the one he digs to dies, and Sappers find each other', () => {
    const r = battle(
      [setup('sapper', 0, 7), setup('t_striker', 6, 4)],
      [
        setup('t_frail', 7, 0, { bonus: { flat: { moveSpeed: -100, maxHp: -99999 } } }),
        setup('t_dummy', 3, 2, still),
      ],
    );
    expect(dug(r, uidOf(r, 'sapper'))).toBeGreaterThan(0);
    const both = battle([setup('sapper', 1, 7)], [setup('sapper', 6, 0)]);
    const ups = eventsOf(both, 'statusEnded').filter((e) => e.status === 'tunnel');
    expect(ups.length).toBe(2);
  });

  it('at two stars stuns one more beside it', () => {
    const r = battle(
      [setup('blastminer', 3, 5), setup('t_dummy', 0, 7)],
      [setup('t_dummy', 6, 0, still), setup('t_dummy', 7, 0, still), setup('t_dummy', 3, 3, still)],
    );
    const up = dug(r, uidOf(r, 'blastminer'));
    expect(eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.tick === up).length).toBe(2);
  });

  it('sticks a bomb that goes off after 2s, or at once when its carrier dies', () => {
    const r = battle([setup('sapper', 3, 5), setup('t_dummy', 0, 7)], dummies);
    const put = eventsOf(r, 'statusApplied').find((e) => e.status === 'bomb')!;
    const boom = eventsOf(r, 'bombBurst')[0]!;
    expect(boom.tick).toBe(put.tick + 2 * ctx.config.battle.ticksPerSecond);
    const q = battle(
      [setup('sapper', 3, 5, { bonus: { flat: { startingMana: 1000 } } }), setup('t_dummy', 0, 7)],
      [
        setup('t_frail', 3, 1, { bonus: { flat: { moveSpeed: -100, maxHp: 80 } } }),
        setup('t_dummy', 4, 1, still),
      ],
      3,
    );
    const frail = uidOf(q, 't_frail', 'enemy');
    const b = eventsOf(q, 'statusApplied').find((e) => e.status === 'bomb' && e.uid === frail);
    const died = eventsOf(q, 'unitDied').find((e) => e.uid === frail);
    if (b && died && died.tick > b.tick && died.tick < b.untilTick!)
      expect(eventsOf(q, 'bombBurst').some((e) => e.uid === frail && e.tick === died.tick)).toBe(true);
  });
});

describe('Thunderer', () => {
  it('pushes its target back a cell on every fourth shot', () => {
    const r = battle(
      [setup('thunderer', 3, 6, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } })],
      [setup('t_dummy', 3, 4, { bonus: { flat: { moveSpeed: -0.9 } } })],
    );
    const me = uidOf(r, 'thunderer');
    const hits = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'attack');
    const push = eventsOf(r, 'unitMoved').find((e) => e.forced)!;
    expect(push.tick).toBe(hits[3]!.tick);
    expect(push.to.y).toBe(push.from.y - 1);
  });

  it('blasts a group back, the far one first; what cannot move is stunned', () => {
    const cast = { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } };
    const r = battle(
      [setup('thunderer', 3, 6, cast)],
      [setup('t_mover', 3, 3), setup('t_mover', 3, 2), setup('t_dummy', 4, 3, still)],
    );
    const me = uidOf(r, 'thunderer');
    const tick = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!.tick;
    const pushed = eventsOf(r, 'unitMoved').filter((e) => e.forced && e.tick === tick);
    expect(pushed.length).toBeGreaterThanOrEqual(1);
    for (const p of pushed) expect(p.to.y).toBeLessThan(p.from.y);
    const stuck = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.tick === tick);
    for (const s of stuck) expect(pushed.some((p) => p.uid === s.uid)).toBe(false);
    expect(pushed.length + stuck.length).toBeGreaterThanOrEqual(2);
  });

  it('shoots 3 cells far at every star', () => {
    for (const id of ['thunderer', 'boomgunner', 'thunderlord'])
      expect(contentDb.units[id]!.stats.range).toBe(3);
  });
});

describe('Big Bertha (the rule the Master Bombardier will use)', () => {
  /** A test unit that marks itself when the faction cannon fires, and every 6s without one. */
  const bertha: UnitDef = {
    ...testUnits.t_dummy!,
    id: 't_bertha',
    faction: 'dwarves',
    passive: {
      id: 'big_bertha',
      name: 'Big Bertha',
      role: 'Test.',
      description: 'Test.',
      triggers: (['onCannonFire', 'onInterval'] as const).map((trigger) => ({
        trigger,
        ...(trigger === 'onInterval' ? { intervalSec: 6, withoutCannon: true } : {}),
        steps: [
          {
            target: { kind: 'self' as const },
            effects: [
              {
                type: 'buff' as const,
                buff: { id: `b_${trigger}`, durationSec: 0.1, stacking: 'refresh' as const },
              },
            ],
          },
        ],
      })),
    },
  };
  const c = exactCtx({ ...testDb, units: { ...testDb.units, t_bertha: bertha } });
  const marks = (player: typeof trio, enemy = dummies) => {
    const r = simulate({ seed: 1, player, enemy }, c);
    const on = (id: string) =>
      eventsOf(r, 'statusApplied')
        .filter((e) => e.status === id)
        .map((e) => e.tick);
    return { r, fire: on('b_onCannonFire'), alone: on('b_onInterval') };
  };
  const tps = c.config.battle.ticksPerSecond;

  it('fires with the cannon while it stands', () => {
    const { r, fire, alone } = marks([...trio, setup('t_bertha', 6, 7)]);
    const gun = uidOf(r, 'dwarf_cannon');
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === gun)?.tick ?? Infinity;
    const shots = eventsOf(r, 'attack')
      .filter((e) => e.uid === gun)
      .map((e) => e.tick);
    expect(fire.length).toBeGreaterThan(0);
    expect(shots).toEqual(expect.arrayContaining(fire));
    expect(alone.every((t) => t > died)).toBe(true);
  });

  it('fires on its own every 6s with no cannon', () => {
    const { fire, alone } = marks([setup('t_bertha', 6, 7)]);
    expect(fire).toEqual([]);
    expect(alone.slice(0, 3)).toEqual([6 * tps, 12 * tps, 18 * tps]);
  });
});

describe('placing the cannon', () => {
  it('moves by action, swaps with a unit, and is refused without one', async () => {
    const { newRun, applyAction, cannonCell } = await import('../src/core');
    const { createGameCtx } = await import('../src/content');
    const g = createGameCtx();
    const base = newRun(g, 1);
    const unit = (def: string, x: number, y: number, uid: number) => ({
      uid,
      def,
      items: [],
      bonus: {},
      slot: { kind: 'board' as const, x, y },
    });
    const run = {
      ...base,
      units: [unit('anvilguard', 2, 5, 101), unit('sapper', 3, 5, 102), unit('thunderer', 4, 6, 103)],
      phase: { kind: 'map' as const },
    } as typeof base;
    expect(cannonCell(g, run)).toEqual({ unit: 'dwarf_cannon', cell: { x: 3, y: 7 } });
    const a = applyAction(g, run, { type: 'moveCannon', to: { x: 6, y: 6 } });
    if (!a.ok) throw new Error(a.error);
    expect(cannonCell(g, a.state)!.cell).toEqual({ x: 6, y: 6 });
    const b = applyAction(g, a.state, { type: 'moveCannon', to: { x: 3, y: 5 } });
    if (!b.ok) throw new Error(b.error);
    expect(cannonCell(g, b.state)!.cell).toEqual({ x: 3, y: 5 });
    expect(b.state.units.find((u) => u.uid === 102)!.slot).toEqual({ kind: 'board', x: 6, y: 6 });
    // A unit dropped on the cannon takes its cell; the cannon takes the unit's.
    const d = applyAction(g, b.state, { type: 'moveUnit', uid: 101, to: { kind: 'board', x: 3, y: 5 } });
    if (!d.ok) throw new Error(d.error);
    expect(cannonCell(g, d.state)!.cell).toEqual({ x: 2, y: 5 });
    expect(applyAction(g, run, { type: 'moveCannon', to: { x: 3, y: 2 } }).ok).toBe(false);
    const none = { ...run, units: run.units.slice(0, 2) };
    expect(applyAction(g, none, { type: 'moveCannon', to: { x: 6, y: 6 } }).ok).toBe(false);
  });
});

describe('Tinkerer', () => {
  const rich = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 40 } } };
  const still = { bonus: { flat: { moveSpeed: -100 } } };
  const count = (r: ReturnType<typeof battle>, def: string, tick: number) => {
    const born = eventsOf(r, 'unitSpawned').filter((e) => e.def === def && e.tick <= tick);
    const dead = new Set(
      eventsOf(r, 'unitDied')
        .filter((e) => e.tick <= tick)
        .map((e) => e.uid),
    );
    return born.filter((e) => !dead.has(e.uid)).length;
  };

  it('builds turrets that shoot and stand still, never more than two, and three at three stars', () => {
    for (const [id, turret, max] of [
      ['tinkerer', 'clockwork_turret', 2],
      ['machinist', 'repeater_turret', 2],
      ['grand_artificer', 'grand_turret', 3],
    ] as const) {
      const r = battle([setup(id, 3, 7, rich)], [setup('t_dummy', 3, 3, still)]);
      const ticks = eventsOf(r, 'unitSpawned')
        .filter((e) => e.def === turret)
        .map((e) => e.tick);
      expect(Math.max(...ticks.map((t) => count(r, turret, t))), id).toBe(max);
      const gun = uidOf(r, turret);
      expect(eventsOf(r, 'attack').some((e) => e.uid === gun)).toBe(true);
      expect(eventsOf(r, 'unitMoved').some((e) => e.uid === gun)).toBe(false);
    }
  });

  it('repairs his turrets when no more fit', () => {
    const r = battle([setup('tinkerer', 3, 7, rich)], [setup('t_striker', 3, 5, still)]);
    const guns = new Set(
      eventsOf(r, 'unitSpawned')
        .filter((e) => e.def === 'clockwork_turret')
        .map((e) => e.uid),
    );
    expect(eventsOf(r, 'heal').some((e) => guns.has(e.target) && !guns.has(e.source))).toBe(true);
  });

  it('gains mana when one of his own machines breaks, and from two stars it bursts', () => {
    for (const [id, turret] of [
      ['tinkerer', 'clockwork_turret'],
      ['machinist', 'repeater_turret'],
    ] as const) {
      const frail = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, attackDamage: -1000 } } };
      const r = battle(
        [setup(id, 3, 7, frail)],
        [setup('t_striker', 3, 5, { bonus: { flat: { attackDamage: 3000, moveSpeed: -1 } } })],
      );
      const me = uidOf(r, id);
      const gun = uidOf(r, turret);
      const died = eventsOf(r, 'unitDied').find((e) => e.uid === gun);
      expect(died, id).toBeDefined();
      const bursts = eventsOf(r, 'damage').filter((e) => e.source === me && e.tick === died!.tick);
      if (id === 'tinkerer') expect(bursts).toEqual([]);
      else expect(bursts.length).toBeGreaterThan(0);
      expect(eventsOf(r, 'mana').some((e) => e.uid === me && e.tick === died!.tick && e.mana >= 20)).toBe(
        true,
      );
    }
  });
});

describe('Steam Knight', () => {
  const punch = { bonus: { flat: { startingMana: 1000, moveSpeed: -100 } } };
  const tps = ctx.config.battle.ticksPerSecond;
  const brute = { bonus: { flat: { attackDamage: 4000, moveSpeed: -100 } } };

  it('punches its target back three cells', () => {
    const r = battle([setup('steam_knight', 3, 4, punch)], [setup('t_dummy', 3, 3)]);
    const me = uidOf(r, 'steam_knight');
    const push = eventsOf(r, 'unitMoved').find((e) => e.forced)!;
    expect([push.from, push.to]).toEqual([
      { x: 3, y: 3 },
      { x: 3, y: 0 },
    ]);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stun' && e.source === me)).toBe(false);
  });

  it('hurts and stuns both when the target slams into another enemy, moved or not', () => {
    for (const [near, far] of [
      [3, 1],
      [3, 2],
    ] as const) {
      const r = battle(
        [setup('steam_knight', 3, 4, punch)],
        [
          setup('t_dummy', 3, near),
          setup('t_frail', 3, far, { bonus: { flat: { maxHp: 5000, moveSpeed: -100 } } }),
        ],
      );
      const me = uidOf(r, 'steam_knight');
      const stuns = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.source === me);
      const first = stuns.filter((e) => e.tick === stuns[0]!.tick);
      expect(first.map((e) => e.uid).sort()).toEqual(
        [uidOf(r, 't_dummy', 'enemy'), uidOf(r, 't_frail', 'enemy')].sort(),
      );
      expect(first[0]!.untilTick! - first[0]!.tick).toBe(tps);
      const hurt = new Set(
        eventsOf(r, 'damage')
          .filter((e) => e.source === me && e.tick === first[0]!.tick)
          .map((e) => e.target),
      );
      expect(hurt.size).toBe(2);
    }
  });

  it('ejects his pilot, who keeps the side in the fight and is beaten once more', () => {
    const r = battle([setup('steam_knight', 3, 4)], [setup('t_striker', 3, 3, brute)]);
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 'steam_knight'))!;
    const pilot = eventsOf(r, 'unitSpawned').find((e) => e.def === 'steam_pilot')!;
    expect([pilot.tick, pilot.team]).toEqual([died.tick, 'player']);
    const out = eventsOf(r, 'unitDied').find((e) => e.uid === pilot.uid)!;
    expect(out.tick).toBeGreaterThan(died.tick);
    expect(eventsOf(r, 'battleEnded')[0]!.tick).toBe(out.tick);
    expect(r.winner).toBe('enemy');
  });

  it('counts as standing, hurt, when only his pilot is left', () => {
    const r = battle(
      [setup('steam_knight', 3, 4, { bonus: { pct: { maxHp: -99 } } })],
      [
        setup('t_striker', 3, 3, {
          bonus: { flat: { attackDamage: -1000, moveSpeed: -100 }, pct: { maxHp: -60 } },
        }),
      ],
    );
    const row = r.stats.find((s) => s.setup === 0 && s.team === 'player')!;
    if (eventsOf(r, 'unitSpawned').some((e) => e.def === 'steam_pilot') && r.winner === 'player') {
      expect(row.def).toBe('steam_pilot');
      expect(row.hpEnd).toBeLessThanOrEqual(25);
    }
    expect(r.stats.filter((s) => s.setup === 0 && s.team === 'player')).toHaveLength(1);
  });

  it('from two stars the machine blows up under him; at three he rebuilds the machine, once', () => {
    const r = battle(
      [setup('iron_juggernaut', 3, 5), setup('t_dummy', 0, 7)],
      [
        setup('t_striker', 3, 4 - 1, {
          bonus: { flat: { attackDamage: 3000 }, pct: { attackSpeed: -70, maxHp: 900 } },
        }),
      ],
    );
    const pilots = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'steam_pilot_iron');
    expect(pilots.length).toBeGreaterThan(0);
    const me = pilots[0]!;
    const striker = uidOf(r, 't_striker', 'enemy');
    expect(
      eventsOf(r, 'damage').some((e) => e.target === striker && e.tick === me.tick && e.cause !== 'attack'),
    ).toBe(true);
    expect(eventsOf(r, 'unitMoved').some((e) => e.uid === striker && e.tick === me.tick)).toBe(true);
    const tough = battle(
      [setup('iron_juggernaut', 3, 5, { bonus: { pct: { maxHp: -99 } } }), setup('t_dummy', 0, 7)],
      [setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: 1 }, pct: { maxHp: 900 } } })],
    );
    const machines = eventsOf(tough, 'unitSpawned').filter((e) => e.def === 'iron_juggernaut');
    const left = eventsOf(tough, 'unitDied').filter((e) => e.left);
    expect([machines.length, left.length]).toEqual([2, 1]);
    expect(machines[1]!.tick).toBe(left[0]!.tick);
    expect(machines[1]!.hp! / machines[1]!.maxHp).toBeCloseTo(0.3, 1);
    const first = eventsOf(tough, 'unitSpawned').find((e) => e.def === 'steam_pilot_iron')!;
    expect(left[0]!.tick - first.tick).toBe(6 * tps);
  });
});

describe('Mountain King', () => {
  const tps = ctx.config.battle.ticksPerSecond;
  const ready = { bonus: { flat: { startingMana: 1000, moveSpeed: -100 } } };
  const rock = (x: number, y: number) =>
    setup('t_dummy', x, y, { bonus: { flat: { moveSpeed: -100 }, pct: { maxHp: 900 } } });
  const first = (r: ReturnType<typeof battle>) => eventsOf(r, 'chasmOpened')[0]!;

  it('splits the fullest row of the enemy side, and hurts and stuns only who stands on it', () => {
    const r = battle([setup('mountain_king', 3, 4, ready)], [rock(3, 3), rock(1, 1), rock(6, 1)]);
    const c = first(r);
    expect(c.cells.map((x) => [x.x, x.y])).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((x) => [x, 1]));
    expect(c.untilTick - c.tick).toBe(3 * tps);
    expect(eventsOf(r, 'chasmClosed')[0]!.tick).toBe(c.untilTick);
    const me = uidOf(r, 'mountain_king');
    const on = eventsOf(r, 'unitSpawned')
      .filter((e) => e.team === 'enemy' && e.cell.y === 1)
      .map((e) => e.uid);
    const stunned = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun' && e.tick === c.tick);
    expect(stunned.map((e) => e.uid)).toEqual(on);
    const hurt = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.cause === 'ability' && e.tick === c.tick,
    );
    expect(hurt.map((e) => e.target)).toEqual(on);
  });

  it('nobody steps onto the chasm, either side, and the way opens when it closes', () => {
    const r = battle(
      [setup('mountain_king', 0, 7, ready), setup('t_striker', 3, 4, { bonus: { pct: { maxHp: 900 } } })],
      [rock(2, 1), rock(5, 1), rock(4, 0)],
    );
    const c = first(r);
    const onto = eventsOf(r, 'unitMoved').filter((e) => e.to.y === 1);
    expect(onto.filter((e) => e.tick >= c.tick && e.tick < c.untilTick)).toEqual([]);
    // A striker shut out on the far side reaches the enemy behind only once it has closed.
    const far = battle(
      [setup('mountain_king', 0, 7, ready), setup('t_striker', 3, 4)],
      [rock(7, 1), rock(0, 0)],
    );
    const f = first(far);
    const crossed = eventsOf(far, 'unitMoved').find(
      (e) => e.from.y > f.cells[0]!.y && e.to.y <= f.cells[0]!.y,
    );
    if (crossed) expect(crossed.tick).toBeGreaterThanOrEqual(f.untilTick);
  });

  it('a push stops at the edge', () => {
    const r = battle(
      [
        setup('mountain_king', 0, 7, ready),
        setup('steam_knight', 3, 4, {
          bonus: { flat: { startingMana: 70, moveSpeed: -100, manaRegen: 100 } },
        }),
      ],
      [setup('t_dummy', 3, 3), rock(1, 1), rock(6, 1)],
    );
    const c = first(r);
    const push = eventsOf(r, 'unitMoved').find((e) => e.forced && e.tick >= c.tick && e.tick < c.untilTick);
    expect(push?.to).toEqual({ x: 3, y: 2 });
  });

  it('Aftershock hurts and slows every enemy on each 6th skill of the team', () => {
    const caster = (x: number) =>
      setup('steam_knight', x, 4, {
        bonus: { flat: { startingMana: 1000, moveSpeed: -100 }, pct: { maxHp: 900 } },
      });
    const r = battle(
      [setup('mountain_king', 0, 7, { bonus: { flat: { moveSpeed: -100 } } }), caster(2), caster(4)],
      [rock(2, 3), rock(4, 3), rock(7, 0)],
    );
    const team = new Set(
      eventsOf(r, 'unitSpawned')
        .filter((e) => e.team === 'player')
        .map((e) => e.uid),
    );
    const casts = eventsOf(r, 'abilityCast').filter((e) => team.has(e.uid));
    expect(casts.length).toBeGreaterThan(5);
    const quakes = [
      ...new Set(
        eventsOf(r, 'statusApplied')
          .filter((e) => e.status === 'aftershock')
          .map((e) => e.tick),
      ),
    ];
    expect(quakes[0]).toBe(casts[5]!.tick);
    const hit = eventsOf(r, 'statusApplied').filter((e) => e.status === 'aftershock' && e.tick === quakes[0]);
    expect(hit).toHaveLength(3);
  });

  it('at two stars it slams shut on its neighbours; at three a second one crosses it', () => {
    const r = battle([setup('high_king', 3, 4, ready)], [rock(1, 1), rock(6, 1), rock(3, 2), rock(5, 3)]);
    const shut = eventsOf(r, 'chasmClosed')[0]!;
    expect(shut.slam).toBe(true);
    const me = uidOf(r, 'high_king');
    const hit = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.cause === 'ability' && e.tick === shut.tick,
    );
    expect(hit).toHaveLength(3);
    const two = battle([setup('worldbreaker', 3, 4, ready)], [rock(1, 1), rock(6, 1), rock(6, 3)]);
    const cells = first(two).cells;
    expect(cells).toHaveLength(8 + HALF - 1);
    expect(
      cells
        .filter((c) => c.x === 6)
        .map((c) => c.y)
        .sort(),
    ).toEqual([0, 1, 2, 3]);
  });
});

describe('Master Bombardier', () => {
  const ready = { bonus: { flat: { startingMana: 1000, moveSpeed: -100 } } };
  /** It creeps, so it is still there when the shell lands and can be thrown; or it cannot move at all. */
  const foe = (x: number, y: number, moves = true) =>
    setup('t_striker', x, y, {
      bonus: {
        flat: { attackDamage: -1000, ...(moves ? {} : { moveSpeed: -100 }) },
        pct: { maxHp: 900, ...(moves ? { moveSpeed: -90 } : {}) },
      },
    });

  it('Overload throws everyone in the biggest crowd outward from its middle', () => {
    const r = battle([setup('master_bombardier', 3, 7, ready)], [foe(3, 3), foe(2, 3), foe(4, 3), foe(7, 0)]);
    const me = uidOf(r, 'master_bombardier');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!;
    const mark = eventsOf(r, 'strikeMarked').find((e) => e.uid === me && e.tick === cast.tick)!;
    const mid = mark.cells[4]!;
    const thrown = eventsOf(r, 'unitMoved').filter((e) => e.forced && e.tick === mark.landTick);
    expect(thrown.length).toBeGreaterThan(0);
    const dist = (c: { x: number; y: number }) => Math.max(Math.abs(c.x - mid.x), Math.abs(c.y - mid.y));
    for (const e of thrown) expect(dist(e.to)).toBeGreaterThan(dist(e.from));
    const hurt = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.tick === mark.landTick && e.cause === 'ability',
    );
    expect(hurt.length).toBeGreaterThanOrEqual(thrown.length);
  });

  it('from two stars some shells do not go off at once: they lie there for 4 seconds, then burst', () => {
    const duds = (id: string) => {
      const r = battle([setup(id, 3, 7, ready)], [foe(3, 3, false), foe(2, 3, false)]);
      const cast = eventsOf(r, 'abilityCast')[0]!.tick;
      const laid = eventsOf(r, 'runePlaced').filter((e) => e.tick === cast);
      const late = eventsOf(r, 'damage').some(
        (e) => e.source === uidOf(r, id) && e.tick === cast + 4 * ctx.config.battle.ticksPerSecond,
      );
      return [laid.length, late];
    };
    expect(duds('master_bombardier')).toEqual([0, false]);
    expect(duds('siegewright')).toEqual([2, true]);
    expect(duds('doomcannon')).toEqual([3, true]);
  });

  it('Big Bertha: a shell each time the cannon fires; alone, every 6 seconds; two at three stars', () => {
    const tps = ctx.config.battle.ticksPerSecond;
    const quiet = { bonus: { flat: { attackDamage: -1000, moveSpeed: -100, manaGainMult: -1 } } };
    const shells = (id: string, mates: typeof trio) => {
      const r = battle(
        [setup(id, 3, 7, quiet), ...mates],
        [setup('t_dummy', 3, 1, { bonus: { flat: { moveSpeed: -100 }, pct: { maxHp: 900 } } })],
      );
      const me = uidOf(r, id);
      return {
        r,
        at: eventsOf(r, 'strikeMarked')
          .filter((e) => e.uid === me)
          .map((e) => e.tick),
      };
    };
    const alone = shells('master_bombardier', []);
    expect(alone.at.slice(0, 2)).toEqual([6 * tps, 12 * tps]);
    expect(shells('doomcannon', []).at.slice(0, 2)).toEqual([6 * tps, 6 * tps]);
    const { r, at } = shells('master_bombardier', [setup('anvilguard', 0, 7), setup('sapper', 1, 7)]);
    const gun = uidOf(r, 'dwarf_cannon');
    const shots = eventsOf(r, 'attack').filter((e) => e.uid === gun);
    expect(at.slice(0, 2)).toEqual(shots.slice(0, 2).map((e) => e.tick));
  });
});
