import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { GameCtx } from '../src/core/context';
import { contentDb, createGameCtx } from '../src/content';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Elves: a hunting pack, and their first unit, the Swiftbow. */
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

describe('the hunting pack', () => {
  // The faction has one line so far: a second elf made for the test switches the bonus on.
  const two: GameCtx = createGameCtx({
    ...contentDb,
    units: {
      ...contentDb.units,
      squire: { ...units.squire!, faction: 'elves', evolvesInto: [], lineEnds: true },
    },
  });
  const fight = (c: GameCtx) =>
    simulate(
      {
        seed: 3,
        player: [setup('swiftbow', 3, 6, noMana), setup('squire', 2, 5), setup('genin', 4, 5)],
        enemy: [setup('marshal', 3, 3), setup('marshal', 4, 3)],
      },
      c,
    );

  it('needs two different elves', () => {
    const level = (c: GameCtx): number | undefined =>
      teamTraits(c.content, ['swiftbow', 'squire']).find((t) => t.trait === 'elves')?.level;
    expect(level(ctx)).toBe(-1);
    expect(level(two)).toBe(0);
  });

  it('elven attacks mark prey; any ally, elf or not, hits prey for extra', () => {
    const on = fight(two);
    const genin = uidOf(on, 'genin');
    expect(eventsOf(on, 'statusApplied').some((e) => e.status === 'prey')).toBe(true);
    const extra = (r: ReturnType<typeof fight>): number =>
      eventsOf(r, 'damage').filter((e) => e.source === genin && e.cause === 'trait').length;
    const off = fight(ctx);
    expect(eventsOf(off, 'statusApplied').some((e) => e.status === 'prey')).toBe(false);
    // A few of these come from other traits; the pack adds one for nearly every hit.
    expect(extra(on)).toBeGreaterThan(extra(off) + 2);
  });
});
