import { describe, expect, it } from 'vitest';
import { config } from '../src/content/config';
import type { PassiveDef, UnitDef } from '../src/core/defs';
import type { AilmentElement, Effect } from '../src/core/effects/types';
import { AILMENT_ELEMENTS } from '../src/core/effects/types';
import { battle, eventsOf, exactCtx, setup, testDb, uidOf } from './helpers';
import { contentDb } from '../src/content';

/** Stacking ailments (spec 0055), each rule on a minimal test unit. */
const ail = (
  element: AilmentElement,
  dps: number,
  extra: Partial<Extract<Effect, { type: 'ailment' }>> = {},
): Effect => ({
  type: 'ailment',
  element,
  ...(element === 'poison' ? {} : { dps: { flat: dps } }),
  ...extra,
});
/** A passive that puts `effect` on the attack target on every hit (or only the first). */
const onHit = (effect: Effect, once = false): PassiveDef => ({
  id: 'p',
  name: 'P',
  role: 'Test.',
  description: 'Test.',
  triggers: [
    {
      trigger: 'onAttackHit',
      ...(once ? { oncePerBattle: true } : {}),
      steps: [{ target: { kind: 'eventTarget' }, effects: [effect] }],
    },
  ],
});
const unit = (id: string, stats: Partial<UnitDef['stats']>, passive?: PassiveDef): UnitDef => ({
  ...testDb.units.t_striker!,
  id,
  name: id,
  stats: {
    maxHp: 5000,
    attackDamage: 1,
    attackSpeed: 1,
    range: 6,
    armor: 0,
    magicResist: 0,
    maxMana: 0,
    ...stats,
  },
  ...(passive ? { passive } : {}),
});

const units: UnitDef[] = [
  unit('a_fire', {}, onHit(ail('fire', 10))),
  unit('a_fire_strong', {}, onHit(ail('fire', 50))),
  unit('a_frost6', {}, onHit(ail('frost', 0, { stacks: 6 }), true)),
  unit('a_bleed', { range: 8 }, onHit(ail('bleed', 20), true)),
  unit('a_plague', { attackDamage: 50, attackSpeed: 0.1 }, onHit(ail('poison', 0, { stacks: 4, burst: 1 }))),
  unit('a_venom', {}, onHit(ail('poison', 0, { stacks: 8 }))),
  unit('a_chill2', { attackDamage: 100, vsChilledPct: 100 }, onHit(ail('frost', 0, { stacks: 2 }), true)),
  unit('a_chill3', { attackDamage: 100, vsChilledPct: 100 }, onHit(ail('frost', 0, { stacks: 3 }), true)),
  unit('a_target', { maxHp: 100000, attackDamage: 0, magicResist: 0, range: 1, moveSpeed: 0 }),
  unit('a_walker', { maxHp: 100000, attackDamage: 0, range: 1, moveSpeed: 1 }),
  unit('a_frail', { maxHp: 100, attackDamage: 0, range: 1, moveSpeed: 0 }),
];
const c = exactCtx({
  ...testDb,
  units: { ...testDb.units, ...Object.fromEntries(units.map((u) => [u.id, u])) },
});
const run = (p: Parameters<typeof battle>[0], e: Parameters<typeof battle>[1]) => battle(p, e, 1, c);
const sec = (s: number): number => Math.round(s * config.battle.ticksPerSecond);

describe('stacking ailments', () => {
  it('two appliers share one pile, each credited for its own stacks', () => {
    const r = run([setup('a_fire', 2, 6), setup('a_fire_strong', 4, 6)], [setup('a_target', 3, 1)]);
    const target = uidOf(r, 'a_target', 'enemy');
    const counts = eventsOf(r, 'statusApplied')
      .filter((e) => e.uid === target && e.status === 'fire')
      .map((e) => e.stacks ?? 0);
    expect(Math.max(...counts)).toBe(config.ailments.fire.cap);
    const sources = new Set(
      eventsOf(r, 'damage')
        .filter((d) => d.cause === 'dot')
        .map((d) => d.source),
    );
    expect(sources).toEqual(new Set([uidOf(r, 'a_fire'), uidOf(r, 'a_fire_strong')]));
  });

  it('never holds more than the cap, and a stronger stack replaces the weakest', () => {
    const r = run([setup('a_fire', 2, 6), setup('a_fire_strong', 4, 6)], [setup('a_target', 3, 1)]);
    const counts = eventsOf(r, 'statusApplied')
      .filter((e) => e.status === 'fire')
      .map((e) => e.stacks ?? 0);
    expect(Math.max(...counts)).toBeLessThanOrEqual(config.ailments.fire.cap);
    // In the end every stack is the strong one: the weak unit deals nothing more.
    const weak = uidOf(r, 'a_fire');
    const ticks = eventsOf(r, 'damage').filter((d) => d.cause === 'dot');
    const last = ticks.slice(-5);
    expect(last.every((d) => d.source !== weak)).toBe(true);
    expect(Math.max(...last.map((d) => d.amount))).toBe(25 * config.ailments.fire.cap);
  });

  it('frost at six stacks slows by its per stack rule, then every stack drops at once', () => {
    const r = run([setup('a_frost6', 3, 6)], [setup('a_target', 3, 1)]);
    const target = uidOf(r, 'a_target', 'enemy');
    const applied = eventsOf(r, 'statusApplied').find((e) => e.uid === target && e.status === 'frost');
    expect(applied?.stacks).toBe(6);
    const log = r.statLog.filter((s) => s.uid === target);
    const base = log[0]!.stats;
    const slowed = log.find((s) => s.tick >= applied!.tick)!.stats;
    const f = config.ailments.frost.perStack;
    expect(slowed.attackSpeed).toBeCloseTo(base.attackSpeed * (1 + (6 * f.attackSpeed) / 100), 5);
    expect(slowed.moveSpeed).toBeCloseTo(base.moveSpeed * (1 + (6 * f.moveSpeed) / 100), 5);
    const ended = eventsOf(r, 'statusEnded').find((e) => e.uid === target && e.status === 'frost');
    expect(ended!.tick - applied!.tick).toBe(sec(config.ailments.frost.durationSec));
    const after = log.filter((s) => s.tick <= ended!.tick).at(-1)!.stats;
    expect(after.attackSpeed).toBeCloseTo(base.attackSpeed, 5);
  });

  it('the first pulse lands half a second after the first stack', () => {
    const r = run([setup('a_frost6', 3, 6), setup('a_fire', 2, 6)], [setup('a_target', 3, 1)]);
    const first = eventsOf(r, 'statusApplied').find((e) => e.status === 'fire')!;
    const tick = eventsOf(r, 'damage').find((d) => d.cause === 'dot')!;
    expect(tick.tick - first.tick).toBe(sec(0.5));
  });

  it('bleed hurts double while its target travels', () => {
    const r = run([setup('a_bleed', 3, 7)], [setup('a_walker', 3, 0)]);
    const amounts = new Set(
      eventsOf(r, 'damage')
        .filter((d) => d.cause === 'dot')
        .map((d) => d.amount),
    );
    // The walker never stops on its way in: every pulse is doubled.
    expect([...amounts]).toEqual([20]);
    const standing = run([setup('a_bleed', 3, 7)], [setup('a_target', 3, 0)]);
    const still = eventsOf(standing, 'damage').filter((d) => d.cause === 'dot');
    expect(still.length).toBeGreaterThan(0);
    expect(still.every((d) => d.amount === 10)).toBe(true);
  });

  it('chilled needs the frost threshold', () => {
    const hits = (who: string): number[] => {
      const r = run([setup(who, 3, 6)], [setup('a_target', 3, 1)]);
      return eventsOf(r, 'damage')
        .filter((d) => d.cause === 'attack')
        .slice(1, 3)
        .map((d) => d.amount);
    };
    expect(config.ailments.frost.chilledAt).toBe(3);
    const two = hits('a_chill2');
    const three = hits('a_chill3');
    expect(three[0]).toBeGreaterThan(0);
    // +100% against chilled: only the three stack target counts.
    expect(three).toEqual(two.map((d) => d * 2));
  });

  it('a poisoned death bursts its stacks onto allies, and the copies never burst again', () => {
    const r = run(
      [setup('a_plague', 4, 6)],
      [setup('a_frail', 4, 1), setup('a_frail', 3, 1), setup('a_frail', 5, 1), setup('a_target', 0, 0)],
    );
    // The first frail hit dies to its poison and bursts onto its neighbour, which dies to the copy;
    // a copy never bursts, so the frail two cells from the first lives on.
    const deaths = eventsOf(r, 'unitDied').filter((d) => d.tick < sec(9));
    expect(deaths.length).toBe(2);
    expect(eventsOf(r, 'plagueBurst').filter((b) => b.tick < sec(9)).length).toBe(1);
  });

  it('poison deals 25 a second a stack, holds 20, and ends 4 seconds after the last one', () => {
    const r = run([setup('a_venom', 3, 6)], [setup('a_target', 3, 1)]);
    const target = uidOf(r, 'a_target', 'enemy');
    const got = eventsOf(r, 'statusApplied').filter((e) => e.uid === target && e.status === 'poison');
    for (const e of got) {
      expect(e.damagePerSec).toBe(e.stacks! * 25);
      expect(e.untilTick).toBe(e.tick + sec(4));
    }
    expect(got.slice(0, 4).map((e) => e.stacks)).toEqual([8, 16, 20, 20]);
  });

  it('only the four elements are applied by any content', () => {
    const found = new Set<string>();
    const walk = (v: unknown): void => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (o.type === 'dot') found.add('dot');
        if (o.type === 'ailment') found.add(String(o.element));
        Object.values(o).forEach(walk);
      }
    };
    walk([contentDb.units, contentDb.abilities, contentDb.items, contentDb.traits]);
    expect([...found].every((x) => (AILMENT_ELEMENTS as readonly string[]).includes(x))).toBe(true);
  });
});
