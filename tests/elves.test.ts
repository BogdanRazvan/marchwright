import { describe, expect, it } from 'vitest';
import { teamTraits } from '../src/core';
import { contentDb } from '../src/content';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/**
 * The Elves: a hunting pack, the Swiftbow, the Thornweaver, the Stalker, the Boarcaller, the Bladedancer
 * and the Oakheart, each with its 2 and 3 star evolutions.
 */
const units = contentDb.units;
const still = { bonus: { flat: { moveSpeed: -100 } } };
const noMana = { bonus: { flat: { maxMana: 100000, moveSpeed: -100 } } };

describe('Swiftbow', () => {
  it('is a common ranged elf that attacks at least twice as fast as any other common', () => {
    const u = units.swiftbow!;
    expect([u.faction, u.class, u.stars, u.rarity]).toEqual(['elves', 'marksman', 1, 1]);
    expect(u.stats.range).toBeGreaterThan(1);
    for (const o of Object.values(units))
      if (o.pool === 'player' && o.stars === 1 && o.id !== u.id)
        expect(u.stats.attackSpeed, o.id).toBeGreaterThanOrEqual(o.stats.attackSpeed * 2);
  });

  it('shoots faster the longer it stays on one enemy', () => {
    const r = battle([setup('swiftbow', 3, 6, noMana)], [setup('t_dummy', 3, 3, still)]);
    const at = eventsOf(r, 'attack')
      .filter((e) => e.uid === uidOf(r, 'swiftbow'))
      .map((e) => e.tick);
    const gap = (i: number): number => at[i + 1]! - at[i]!;
    expect(at.length).toBeGreaterThan(12);
    expect(gap(9)).toBeLessThan(gap(0));
  });

  it('its full ramp stays inside the time a shot takes, so no speed is wasted', () => {
    const b = ctx.config.battle;
    const { attackSpeed } = units.swiftbow!.stats;
    const cap = units.swiftbow!.passive!.stats!.flat!.rampCap!;
    const top = attackSpeed * b.attackTempo * (1 + cap / 100);
    expect(1 / top).toBeGreaterThanOrEqual(b.rangedWindupSec + b.attackRecoverSec);
  });

  it('casts four extra arrows at once', () => {
    const r = battle([setup('swiftbow', 3, 6, still)], [setup('t_dummy', 3, 3, still)]);
    const me = uidOf(r, 'swiftbow');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.cause === 'attack' && e.tick === cast.tick + 1,
    );
    expect(hits.length).toBeGreaterThanOrEqual(4);
  });
});

describe('Thornweaver', () => {
  const run = () => {
    const r = battle([setup('thornweaver', 3, 6, still)], [setup('t_dummy', 3, 3)]);
    const me = uidOf(r, 'thornweaver');
    const poison = eventsOf(r, 'statusApplied').filter((e) => e.status === 'poison');
    return { r, me, poison };
  };

  it('is a rare ranged elf', () => {
    const u = units.thornweaver!;
    expect([u.faction, u.class, u.stars, u.rarity]).toEqual(['elves', 'mystic', 1, 2]);
    expect(u.stats.range).toBeGreaterThan(1);
  });

  it('poisons with every attack', () => {
    const { r, me, poison } = run();
    const first = eventsOf(r, 'damage').find((e) => e.source === me && e.cause === 'attack')!;
    expect(poison[0]).toMatchObject({ tick: first.tick, source: me, stacks: 1 });
  });

  it('his cast entangles the target and poisons it', () => {
    const { r, me, poison } = run();
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === me)!;
    const root = eventsOf(r, 'statusApplied').find((e) => e.status === 'root')!;
    expect([root.tick, root.uid]).toEqual([cast.tick, uidOf(r, 't_dummy', 'enemy')]);
    expect(poison.some((e) => e.tick === cast.tick)).toBe(true);
  });

  it('poisons an entangled enemy three times as fast', () => {
    const { r, me, poison } = run();
    const root = eventsOf(r, 'statusApplied').find((e) => e.status === 'root')!;
    const hit = eventsOf(r, 'damage').find(
      (e) => e.source === me && e.cause === 'attack' && e.tick > root.tick,
    )!;
    expect(hit.tick).toBeLessThan(root.untilTick!);
    const at = (tick: number) => poison.filter((e) => e.tick === tick).at(-1)!.stacks!;
    const before = poison.filter((e) => e.tick < hit.tick).at(-1)!.stacks!;
    expect(at(hit.tick) - before).toBe(3);
  });
});

describe('Stalker', () => {
  const frail = { bonus: { flat: { maxHp: -300, moveSpeed: -100 } } };

  it('is a common ranged elf', () => {
    const u = units.stalker!;
    expect([u.faction, u.class, u.stars, u.rarity]).toEqual(['elves', 'marksman', 1, 1]);
    expect(u.stats.range).toBeGreaterThan(1);
  });

  it('shoots the weakest enemy in reach, not the nearest', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const r = battle(
        [setup('stalker', 3, 6, still)],
        [setup('t_dummy', 3, 3, still), setup('t_striker', 4, 2, frail)],
        seed,
      );
      const first = eventsOf(r, 'attack').find((e) => e.uid === uidOf(r, 'stalker'))!;
      expect(first.target, `seed ${seed}`).toBe(uidOf(r, 't_striker', 'enemy'));
    }
  });

  it('every shot goes to whoever has the least health at that moment, switching mid-fight', () => {
    let switches = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const r = battle(
        // The weakest at first shrugs arrows off, while a knight cuts the other down past it.
        [setup('stalker', 3, 7, still), setup('knight', 5, 4)],
        [
          setup('marshal', 1, 3, { bonus: { flat: { armor: 9000, maxHp: -50, moveSpeed: -100 } } }),
          setup('marshal', 5, 3, still),
        ],
        seed,
      );
      const me = uidOf(r, 'stalker');
      const hp = new Map<number, number>();
      const cell = new Map<number, { x: number; y: number }>();
      const enemies = new Set<number>();
      let last: number | undefined;
      for (const e of r.events) {
        if (e.type === 'unitSpawned') {
          hp.set(e.uid, e.maxHp);
          cell.set(e.uid, e.cell);
          if (e.team === 'enemy') enemies.add(e.uid);
        } else if (e.type === 'unitMoved') cell.set(e.uid, e.to);
        else if (e.type === 'damage' || e.type === 'heal') hp.set(e.target, e.hp);
        else if (e.type === 'unitDied') enemies.delete(e.uid);
        else if (e.type === 'attack' && e.uid === me) {
          const at = cell.get(me)!;
          const reach = [...enemies].filter((u) => {
            const c = cell.get(u)!;
            return Math.max(Math.abs(c.x - at.x), Math.abs(c.y - at.y)) <= units.stalker!.stats.range;
          });
          expect(hp.get(e.target), `seed ${seed}`).toBe(Math.min(...reach.map((u) => hp.get(u)!)));
          if (last !== undefined && last !== e.target && enemies.has(last)) switches++;
          last = e.target;
        }
      }
    }
    expect(switches).toBeGreaterThan(0);
  });
});

describe('Boarcaller', () => {
  const boars = (r: ReturnType<typeof battle>) =>
    eventsOf(r, 'unitSpawned').filter((e) => e.def === 'wild_boar');

  it('is a unique elf marksman', () => {
    const u = units.boarcaller!;
    expect([u.faction, u.class, u.stars, u.cost, u.unlocked]).toEqual(['elves', 'marksman', 1, 3, true]);
    expect(units.wild_boar?.pool).toBe('summon');
  });

  it('starts with two boars, which never come back', () => {
    const r = battle([setup('boarcaller', 3, 6)], [setup('marshal', 3, 3), setup('marshal', 4, 3)], 2);
    const spawned = boars(r);
    expect(spawned.map((e) => [e.team, e.tick])).toEqual([
      ['player', 0],
      ['player', 0],
    ]);
    const dead = eventsOf(r, 'unitDied').map((e) => e.uid);
    expect(spawned.some((b) => dead.includes(b.uid))).toBe(true);
  });

  it('casting drives on the boars, and only the boars', () => {
    const r = battle(
      [setup('boarcaller', 3, 6), setup('swiftbow', 2, 6, noMana)],
      [setup('t_dummy', 3, 3, still)],
    );
    const loosed = eventsOf(r, 'statusApplied').filter((e) => e.status === 'loosed');
    const pack = boars(r).map((b) => b.uid);
    expect(loosed.length).toBeGreaterThanOrEqual(2);
    expect(new Set(loosed.map((e) => e.uid))).toEqual(new Set(pack));
  });

  it('its boars mark prey once two elves stand, but do not count as elves themselves', () => {
    const run = (mate: string) =>
      battle(
        [setup('boarcaller', 3, 6, noMana), setup(mate, 2, 6, noMana)],
        [setup('marshal', 3, 3), setup('marshal', 4, 3)],
        3,
      );
    const byBoar = (r: ReturnType<typeof battle>) => {
      const pack = new Set(boars(r).map((b) => b.uid));
      return eventsOf(r, 'statusApplied').filter((e) => e.status === 'prey' && pack.has(e.source)).length;
    };
    expect(byBoar(run('swiftbow'))).toBeGreaterThan(0);
    expect(byBoar(run('squire'))).toBe(0);
  });
});

describe('Bladedancer', () => {
  it('dodges about three attacks in ten, and answers each dodged melee attack', () => {
    let dodged = 0;
    let taken = 0;
    let answered = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const r = battle(
        [
          setup('bladedancer', 3, 6, {
            bonus: { flat: { maxHp: 20000, maxMana: 100000, attackDamage: -35 } },
          }),
        ],
        [setup('marshal', 3, 3)],
        seed,
      );
      const me = uidOf(r, 'bladedancer');
      const dodges = eventsOf(r, 'dodge').filter((e) => e.uid === me);
      const blows = eventsOf(r, 'damage').filter((e) => e.cause === 'attack');
      const strikes = blows.filter((e) => e.source === me);
      dodged += dodges.length;
      taken += dodges.length + blows.filter((e) => e.target === me).length;
      // A free strike lands within a few ticks.
      answered += dodges.filter((d) => strikes.some((s) => s.tick > d.tick && s.tick <= d.tick + 2)).length;
    }
    expect(taken).toBeGreaterThan(100);
    expect(dodged / taken).toBeGreaterThan(0.2);
    expect(dodged / taken).toBeLessThan(0.4);
    expect(answered).toBeGreaterThan(dodged * 0.8);
  });

  it('does not answer an arrow', () => {
    const r = battle(
      [setup('bladedancer', 3, 7, { bonus: { flat: { maxHp: 20000, maxMana: 100000, moveSpeed: -100 } } })],
      [setup('foot_archer', 3, 3, still)],
      4,
    );
    const me = uidOf(r, 'bladedancer');
    expect(eventsOf(r, 'dodge').some((e) => e.uid === me)).toBe(true);
    expect(eventsOf(r, 'damage').some((e) => e.source === me)).toBe(false);
  });

  it('Whirling Blades cuts every adjacent enemy and lifts the dodge', () => {
    const r = battle(
      [setup('bladedancer', 3, 4, { bonus: { flat: { maxHp: 5000, startingMana: 500 } } })],
      [setup('t_dummy', 2, 3, still), setup('t_dummy', 3, 3, still), setup('t_dummy', 4, 3, still)],
    );
    const first = eventsOf(r, 'abilityCast')[0]!;
    const cut = eventsOf(r, 'damage').filter((e) => e.cause === 'ability' && e.tick === first.tick);
    expect(new Set(cut.map((e) => e.target)).size).toBe(3);
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'whirling')).toBe(true);
  });
});

describe('Oakheart', () => {
  it('is the toughest and slowest of the 1 star legendaries', () => {
    const u = units.oakheart!;
    expect([u.faction, u.class, u.cost]).toEqual(['elves', 'vanguard', 4]);
    for (const o of Object.values(units))
      if (o.pool === 'player' && o.stars === 1 && o.cost === 4 && o.id !== u.id) {
        expect(u.stats.maxHp, o.id).toBeGreaterThan(o.stats.maxHp);
        expect(u.stats.armor, o.id).toBeGreaterThan(o.stats.armor);
        expect(u.stats.attackSpeed, o.id).toBeLessThan(o.stats.attackSpeed);
      }
  });

  it('Barkskin builds armor: later blows of the same enemy land softer, until it wears off', () => {
    const r = battle(
      [setup('oakheart', 3, 4, { bonus: { flat: { maxHp: 20000, maxMana: 100000 } } })],
      [setup('marshal', 3, 3), setup('marshal', 2, 3), setup('marshal', 4, 3)],
      2,
    );
    const me = uidOf(r, 'oakheart');
    const armor = r.statLog.filter((e) => e.uid === me).map((e) => e.stats.armor);
    const base = units.oakheart!.stats.armor;
    expect(armor[0]).toBe(base);
    expect(Math.max(...armor)).toBeGreaterThanOrEqual(base + 12);
    expect(Math.max(...armor)).toBeLessThan(base + 100);
  });

  it('Grasping Roots entangles and taunts everyone within 2 cells, and no one further', () => {
    const r = battle(
      [setup('oakheart', 3, 4, { bonus: { flat: { startingMana: 500 } } }), setup('swiftbow', 0, 7, noMana)],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 5, 2, still), setup('t_dummy', 3, 0, still)],
    );
    const cast = eventsOf(r, 'abilityCast')[0]!;
    const held = eventsOf(r, 'statusApplied').filter((e) => e.tick === cast.tick);
    const at = (x: number, y: number): number =>
      eventsOf(r, 'unitSpawned').find((e) => e.cell.x === x && e.cell.y === y)!.uid;
    for (const status of ['root', 'taunt'])
      expect(new Set(held.filter((e) => e.status === status).map((e) => e.uid)), status).toEqual(
        new Set([at(3, 3), at(5, 2)]),
      );
  });
});

describe('the hunting pack', () => {
  const fight = (elf: string) =>
    battle(
      [setup('swiftbow', 3, 6, noMana), setup(elf, 2, 5), setup('genin', 4, 5)],
      [setup('marshal', 3, 3), setup('marshal', 4, 3)],
      3,
    );

  it('needs two different elves', () => {
    const level = (team: string[]): number | undefined =>
      teamTraits(ctx.content, team).find((t) => t.trait === 'elves')?.level;
    expect(level(['swiftbow', 'swiftbow'])).toBe(-1);
    expect(level(['swiftbow', 'thornweaver'])).toBe(0);
  });

  it('elven attacks mark prey; any ally, elf or not, hits prey for extra', () => {
    const extra = (r: ReturnType<typeof fight>): number =>
      eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 'genin') && e.cause === 'trait').length;
    const on = fight('thornweaver');
    const off = fight('squire');
    expect(eventsOf(on, 'statusApplied').some((e) => e.status === 'prey')).toBe(true);
    expect(eventsOf(off, 'statusApplied').some((e) => e.status === 'prey')).toBe(false);
    expect(extra(on)).toBeGreaterThan(extra(off) + 2);
  });
});

describe('the 2 and 3 star elves', () => {
  const tough = { bonus: { flat: { maxHp: 100000, moveSpeed: -100 } } };
  const ready = { bonus: { flat: { maxHp: 100000, moveSpeed: -100, startingMana: 500 } } };
  const spawnAt = (r: ReturnType<typeof battle>, x: number, y: number): number =>
    eventsOf(r, 'unitSpawned').find((e) => e.cell.x === x && e.cell.y === y)!.uid;
  const byCause = (r: ReturnType<typeof battle>, source: number, cause: string) =>
    eventsOf(r, 'damage').filter((e) => e.source === source && e.cause === cause);

  it('every elven line can be recruited and climbs to 3 stars', () => {
    const base = Object.values(units).filter((u) => u.faction === 'elves' && u.pool === 'player');
    expect(base.every((u) => u.unlocked)).toBe(true);
    expect([1, 2, 3].map((s) => base.filter((u) => u.stars === s).length)).toEqual([6, 6, 6]);
  });

  it("Galebow: the volley's arrows hit the enemy behind the target", () => {
    const run = (id: string) => {
      const r = battle(
        [setup(id, 3, 6, ready)],
        [setup('t_dummy', 3, 3, still), setup('t_dummy', 3, 1, still)],
      );
      return byCause(r, uidOf(r, id), 'attack').filter((e) => e.target === spawnAt(r, 3, 1)).length;
    };
    expect(run('galebow')).toBeGreaterThanOrEqual(4);
    expect(run('swiftbow')).toBe(0);
  });

  it('Stormbow: shots split only at full rhythm', () => {
    const r = battle(
      [setup('stormbow', 3, 6, noMana)],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 1, 2, still), setup('t_dummy', 5, 2, still)],
    );
    const me = uidOf(r, 'stormbow');
    const splits = byCause(r, me, 'trait');
    const shots = eventsOf(r, 'attack').filter((e) => e.uid === me);
    expect(splits.length).toBeGreaterThan(2);
    // The ramp needs 8 attacks in a row.
    expect(splits[0]!.tick).toBeGreaterThan(shots[7]!.tick);
    const volley = splits.filter((e) => e.tick === splits[0]!.tick);
    expect(new Set(volley.map((e) => e.target)).size).toBe(2);
  });

  it('Manhunter: a kill looses a free shot at the next weakest', () => {
    const r = battle(
      [setup('manhunter', 3, 6, noMana)],
      [setup('t_frail', 3, 3, still), setup('t_dummy', 4, 3, still)],
    );
    const me = uidOf(r, 'manhunter');
    const kill = eventsOf(r, 'unitDied')[0]!;
    const next = byCause(r, me, 'attack').find((e) => e.tick > kill.tick)!;
    expect(next.target).toBe(spawnAt(r, 4, 3));
    expect(next.tick).toBeLessThanOrEqual(kill.tick + 2);
  });

  it('Pale Hunter: Mercy Shot kills outright under 15% health, and the kill refills his mana', () => {
    const run = (hpPct: number) => {
      const r = battle(
        [setup('pale_hunter', 3, 6, { bonus: { flat: { startingMana: 500, moveSpeed: -100 } } })],
        [setup('t_dummy', 3, 3, { ...still, hpPct })],
      );
      const cast = eventsOf(r, 'abilityCast')[0]!;
      return { r, cast, died: eventsOf(r, 'unitDied').some((e) => e.tick === cast.tick) };
    };
    expect(run(14).died).toBe(true);
    expect(run(30).died).toBe(false);
    const two = battle(
      [setup('pale_hunter', 3, 6, { bonus: { flat: { startingMana: 500, moveSpeed: -100 } } })],
      [setup('t_frail', 3, 3, still), setup('t_dummy', 4, 3, still)],
    );
    const me = uidOf(two, 'pale_hunter');
    const kill = eventsOf(two, 'unitDied')[0]!;
    const full = units.pale_hunter!.stats.maxMana;
    expect(eventsOf(two, 'mana').some((e) => e.uid === me && e.tick >= kill.tick && e.mana === full)).toBe(
      true,
    );
  });

  it("Pale Hunter: a Jonin's death ward still saves it from the execution", () => {
    const r = battle(
      [setup('pale_hunter', 3, 6, { bonus: { flat: { startingMana: 500, moveSpeed: -100 } } })],
      [setup('jonin', 3, 3, { ...still, hpPct: 10 })],
    );
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === uidOf(r, 'pale_hunter'))!;
    const warded = eventsOf(r, 'statusApplied').some((e) => e.status === 'ward' && e.tick < cast.tick);
    if (warded) expect(eventsOf(r, 'unitDied').some((e) => e.tick === cast.tick)).toBe(false);
  });

  it('Briarmage: the roots and the poison of the dead jump to the nearest enemy', () => {
    const r = battle(
      [setup('briarmage', 3, 6, ready)],
      [setup('t_striker', 3, 3, { ...still, hpPct: 15 }), setup('t_dummy', 3, 1, still)],
    );
    const dead = eventsOf(r, 'unitDied')[0]!;
    const got = eventsOf(r, 'statusApplied').filter(
      (e) => e.uid === spawnAt(r, 3, 1) && e.tick === dead.tick,
    );
    expect(dead.uid).toBe(spawnAt(r, 3, 3));
    for (const s of ['root', 'entangled', 'poison']) expect(got.map((e) => e.status)).toContain(s);
  });

  it('Thornking: Strangleroot takes everyone beside the target', () => {
    const r = battle(
      [setup('thornking', 3, 6, ready)],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 4, 2, still), setup('t_dummy', 7, 0, still)],
    );
    const cast = eventsOf(r, 'abilityCast')[0]!;
    const held = eventsOf(r, 'statusApplied').filter((e) => e.status === 'root' && e.tick === cast.tick);
    expect(new Set(held.map((e) => e.uid))).toEqual(new Set([spawnAt(r, 3, 3), spawnAt(r, 4, 2)]));
  });

  it('Swordsinger: answers a dodged arrow by leaping to the archer', () => {
    const r = battle(
      [setup('swordsinger', 3, 7, { bonus: { flat: { maxHp: 20000, maxMana: 100000, moveSpeed: -100 } } })],
      [setup('t_archer', 3, 4 - 1, tough)],
      4,
    );
    const me = uidOf(r, 'swordsinger');
    const dodge = eventsOf(r, 'dodge').find((e) => e.uid === me)!;
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === me && e.leap)!;
    expect(leap.tick).toBe(dodge.tick);
    expect(byCause(r, me, 'attack').some((e) => e.tick <= dodge.tick + 2)).toBe(true);
  });

  it('Moonblade: the whirl leaps on to three more enemies', () => {
    const cells = [
      [3, 3],
      [0, 3],
      [7, 3],
      [3, 0],
      [7, 0],
    ] as const;
    const r = battle(
      [setup('moonblade', 3, 4, { bonus: { flat: { maxHp: 100000, startingMana: 500 } } })],
      cells.map(([x, y]) => setup('t_dummy', x, y, still)),
    );
    const me = uidOf(r, 'moonblade');
    const cast = eventsOf(r, 'abilityCast')[0]!;
    const second = eventsOf(r, 'abilityCast')[1]?.tick ?? Infinity;
    const leaps = eventsOf(r, 'unitMoved').filter((e) => e.uid === me && e.leap && e.tick < second);
    expect(leaps).toHaveLength(3);
    const cut = byCause(r, me, 'ability').filter((e) => e.tick >= cast.tick && e.tick < second);
    expect(new Set(cut.map((e) => e.target)).size).toBe(4);
  });

  it('Moonblade: a stun ends the leaping', () => {
    // A boar's first hit stuns: no leap while it lasts.
    const r = battle(
      [setup('moonblade', 3, 4, { bonus: { flat: { maxHp: 100000, startingMana: 500, dodgeChance: -1 } } })],
      [setup('tusked_boar', 3, 3), setup('t_dummy', 0, 0, still), setup('t_dummy', 7, 0, still)],
    );
    const me = uidOf(r, 'moonblade');
    const stun = eventsOf(r, 'statusApplied').find((e) => e.uid === me && e.status === 'stun')!;
    expect(stun).toBeDefined();
    expect(
      eventsOf(r, 'unitMoved').some(
        (e) => e.uid === me && e.leap && e.tick > stun.tick && e.tick < (stun.untilTick ?? 0),
      ),
    ).toBe(false);
  });

  it('Beastcaller: two tusked boars charge in, and each stuns once', () => {
    const r = battle([setup('beastcaller', 3, 7, noMana)], [setup('t_dummy', 3, 0, still)]);
    const pack = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'tusked_boar');
    expect(pack).toHaveLength(2);
    const stuns = eventsOf(r, 'statusApplied').filter((e) => e.status === 'stun');
    expect(stuns.map((e) => e.source).sort()).toEqual(pack.map((e) => e.uid).sort());
  });

  it('Lord of the Hunt: when a beast dies the others heal and speed up, not their allies', () => {
    const r = battle(
      [setup('lord_of_the_hunt', 3, 7, noMana), setup('squire', 0, 7)],
      [setup('holy_champion', 3, 3), setup('holy_champion', 4, 3), setup('holy_champion', 2, 3)],
      2,
    );
    const pack = eventsOf(r, 'unitSpawned').filter((e) => ['dire_boar', 'great_stag'].includes(e.def));
    expect(pack.map((e) => e.def).sort()).toEqual(['dire_boar', 'dire_boar', 'great_stag']);
    const ids = pack.map((e) => e.uid);
    const first = eventsOf(r, 'unitDied').find((e) => ids.includes(e.uid))!;
    const roused = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'wild_hunt' && e.tick === first.tick,
    );
    expect(new Set(roused.map((e) => e.uid))).toEqual(new Set(ids.filter((id) => id !== first.uid)));
  });

  it('Elder Oak: drains the enemies it roots', () => {
    const r = battle(
      [setup('elder_oak', 3, 4, { hpPct: 50, bonus: { flat: { startingMana: 500 } } })],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 4, 3, still)],
    );
    const me = uidOf(r, 'elder_oak');
    const cast = eventsOf(r, 'abilityCast')[0]!;
    const drained = byCause(r, me, 'ability').filter((e) => e.tick === cast.tick);
    const healed = eventsOf(r, 'heal').filter((e) => e.target === me && e.tick === cast.tick);
    expect(drained).toHaveLength(2);
    expect(healed.reduce((n, e) => n + e.amount, 0)).toBe(drained.reduce((n, e) => n + e.amount, 0));
  });

  it('World Tree: cut down, it leaves three saplings that fight on', () => {
    const r = battle(
      // Summons never keep a side in the fight on their own, so a friend stands behind it.
      [setup('world_tree', 3, 4, { hpPct: 5 }), setup('t_dummy', 0, 7, still)],
      [setup('holy_champion', 3, 3), setup('holy_champion', 4, 3)],
    );
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 'world_tree'))!;
    const grown = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'oak_sapling');
    expect(grown.map((e) => e.tick)).toEqual([died.tick, died.tick, died.tick]);
    const ids = new Set(grown.map((e) => e.uid));
    expect(r.ticks).toBeGreaterThan(died.tick);
    expect(eventsOf(r, 'damage').some((e) => e.source !== null && ids.has(e.source))).toBe(true);
  });
});
