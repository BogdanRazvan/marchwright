import { describe, expect, it } from 'vitest';
import { teamTraits } from '../src/core';
import { contentDb } from '../src/content';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Elves: a hunting pack, the Swiftbow, the Thornweaver, the Stalker and the Boarcaller. */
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

  it('is a unique elf marksman, out of runs for now', () => {
    const u = units.boarcaller!;
    expect([u.faction, u.class, u.stars, u.cost, u.unlocked]).toEqual(['elves', 'marksman', 1, 3, false]);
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
