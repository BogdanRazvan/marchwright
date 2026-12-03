import { describe, expect, it } from 'vitest';
import type { AbilityDef, UnitDef } from '../src/core/defs';
import type { Effect, EffectStep } from '../src/core/effects/types';
import { bleed, frost, poison } from '../src/content/elements';
import { battle, eventsOf, exactCtx, setup, testDb, uidOf } from './helpers';

/** Combat mechanics added with the five factions: resistances, penetration, regen, stealth, root,
 * knockback, damage over time, summons and distance damage. Test units only, so no faction leaks in. */

const ability = (id: string, steps: EffectStep[]): AbilityDef => ({
  id,
  name: id,
  description: 'Test.',
  steps,
});
const caster = (id: string, stats: Partial<UnitDef['stats']> = {}): UnitDef => ({
  id,
  name: id,
  faction: 't_neutral',
  styles: ['dps'],
  stars: 1,
  rarity: 1,
  cost: 1,
  evolvesInto: [],
  ability: id,
  unlocked: true,
  pool: 'enemy',
  // Full mana at the start: casts on its first action.
  stats: {
    maxHp: 1000,
    attackDamage: 0,
    attackSpeed: 1,
    range: 1,
    armor: 0,
    maxMana: 50,
    startingMana: 50,
    ...stats,
  },
});
const on = (target: EffectStep['target'], ...effects: Effect[]): EffectStep[] => [{ target, effects }];
const tgt = { kind: 'currentTarget' } as const;

const abilities: AbilityDef[] = [
  ability('t_true', on(tgt, { type: 'damage', damageType: 'true', amount: { flat: 200 } })),
  ability('t_magic', on(tgt, { type: 'damage', damageType: 'magic', amount: { flat: 200 } })),
  ability('t_hide', on({ kind: 'self' }, { type: 'stealth', durationSec: 3 })),
  ability('t_root', on(tgt, { type: 'root', durationSec: 3 })),
  ability('t_push', on(tgt, { type: 'knockback', cells: 2 })),
  ability('t_bleed', on(tgt, bleed(50), { type: 'knockback', cells: 2 })),
  ability('t_poison', on(tgt, poison(10, 12))),
  ability('t_frost', on(tgt, frost(10, 6))),
  ability('t_turret_idle', on({ kind: 'self' }, { type: 'gainMana', amount: { flat: 0 } })),
  ability('t_build', on({ kind: 'self' }, { type: 'summon', unit: 't_turret', count: 2 })),
];
const units: UnitDef[] = [
  caster('t_true'),
  caster('t_magic'),
  caster('t_hide'),
  caster('t_root', { range: 4 }),
  caster('t_push'),
  caster('t_bleed'),
  caster('t_poison', { range: 4 }),
  caster('t_frost'),
  caster('t_build', { maxHp: 50 }),
  // A summoned turret: never moves, shoots what is in reach, never casts.
  {
    ...caster('t_turret', {
      maxHp: 160,
      armor: 15,
      moveSpeed: 0,
      attackDamage: 10,
      attackSpeed: 0.9,
      range: 4,
    }),
    ability: 't_turret_idle',
    pool: 'summon',
    stats: {
      maxHp: 160,
      attackDamage: 10,
      attackSpeed: 0.9,
      range: 4,
      armor: 15,
      moveSpeed: 0,
      maxMana: 0,
      startingMana: 0,
    },
  },
];
const c = exactCtx({
  ...testDb,
  units: { ...testDb.units, ...Object.fromEntries(units.map((u) => [u.id, u])) },
  abilities: { ...testDb.abilities, ...Object.fromEntries(abilities.map((a) => [a.id, a])) },
});
const run = (p: Parameters<typeof battle>[0], e: Parameters<typeof battle>[1], seed = 1) =>
  battle(p, e, seed, c);
const firstHit = (r: ReturnType<typeof run>, cause: string, target?: number) =>
  eventsOf(r, 'damage').find((d) => d.cause === cause && (target === undefined || d.target === target));

describe('damage types and resistances', () => {
  it('magic resist reduces magic damage like armor reduces physical', () => {
    const r = run(
      [setup('t_magic', 2, 3)],
      [setup('t_dummy', 2, 2, { bonus: { flat: { magicResist: 100 } } })],
    );
    expect(firstHit(r, 'ability')?.amount).toBe(100);
  });

  it('armor does not reduce magic damage, magic resist does not reduce physical', () => {
    const r = run([setup('t_magic', 2, 3)], [setup('t_dummy', 2, 2, { bonus: { flat: { armor: 300 } } })]);
    expect(firstHit(r, 'ability')?.amount).toBe(200);
    const plain = run([setup('t_striker', 2, 3)], [setup('t_dummy', 2, 2)]);
    const mr = run(
      [setup('t_striker', 2, 3)],
      [setup('t_dummy', 2, 2, { bonus: { flat: { magicResist: 300 } } })],
    );
    expect(firstHit(mr, 'attack')?.amount).toBe(firstHit(plain, 'attack')?.amount);
  });

  it('true damage ignores armor and magic resist', () => {
    const r = run(
      [setup('t_true', 2, 3)],
      [setup('t_dummy', 2, 2, { bonus: { flat: { armor: 300, magicResist: 300 } } })],
    );
    expect(firstHit(r, 'ability')?.amount).toBe(200);
  });

  it('magic penetration ignores part of magic resist', () => {
    const r = run(
      [setup('t_magic', 2, 3, { bonus: { flat: { magicPen: 0.5 } } })],
      [setup('t_dummy', 2, 2, { bonus: { flat: { magicResist: 100 } } })],
    );
    expect(firstHit(r, 'ability')?.amount).toBe(133); // 200 * 100 / 150
  });

  it('armor penetration ignores part of armor', () => {
    const armored = { bonus: { flat: { armor: 100 } } };
    const plain = run([setup('t_striker', 2, 3)], [setup('t_dummy', 2, 2)]);
    const full = run(
      [setup('t_striker', 2, 3, { bonus: { flat: { armorPen: 1 } } })],
      [setup('t_dummy', 2, 2, armored)],
    );
    const none = run([setup('t_striker', 2, 3)], [setup('t_dummy', 2, 2, armored)]);
    expect(firstHit(full, 'attack')?.amount).toBe(firstHit(plain, 'attack')?.amount);
    expect(firstHit(none, 'attack')!.amount).toBeLessThan(firstHit(plain, 'attack')!.amount);
  });

  it('attack damage grows with distance (damagePerCell)', () => {
    const still = { bonus: { pct: { moveSpeed: -100 } } };
    const base = run([setup('t_archer', 2, 6)], [setup('t_dummy', 2, 2, still)]);
    const far = run(
      [setup('t_archer', 2, 6, { bonus: { flat: { damagePerCell: 10 } } })],
      [setup('t_dummy', 2, 2, still)],
    );
    expect(firstHit(far, 'attack')!.amount).toBe(Math.round(firstHit(base, 'attack')!.amount * 1.4));
  });
});

describe('mana regeneration', () => {
  it('fills mana with nobody to fight', () => {
    const r = run(
      [setup('t_caster', 0, 7, { bonus: { flat: { manaRegen: 25 } } })],
      [setup('t_dummy', 7, 0)],
    );
    const me = uidOf(r, 't_caster');
    expect(eventsOf(r, 'abilityCast').some((e) => e.uid === me && e.tick <= 2 * 20 + 1)).toBe(true);
  });
});

describe('control', () => {
  it('stealth: enemies cannot target the unit until it expires', () => {
    // The hider cannot move or reach anyone, so it never breaks its own stealth.
    const r = run(
      [setup('t_hide', 0, 7, { bonus: { pct: { moveSpeed: -100 } } })],
      [setup('t_archer', 0, 3)],
    );
    const me = uidOf(r, 't_hide');
    const seen = eventsOf(r, 'attack').filter((a) => a.target === me);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen[0]!.tick).toBeGreaterThanOrEqual(3 * 20);
  });

  it('stealth breaks when the unit lands a basic attack', () => {
    const r = run([setup('t_hide', 2, 3)], [setup('t_striker', 2, 2)]);
    const me = uidOf(r, 't_hide');
    const hit = eventsOf(r, 'attack').find((a) => a.uid === me)!;
    const ended = eventsOf(r, 'statusEnded').find((s) => s.uid === me && s.status === 'stealth');
    expect(ended?.tick).toBe(hit.hitTick);
  });

  it('root: the target cannot move while entangled', () => {
    const r = run([setup('t_root', 2, 6)], [setup('t_striker', 2, 0)]);
    const enemy = uidOf(r, 't_striker', 'enemy');
    const rooted = eventsOf(r, 'statusApplied').find((s) => s.status === 'root' && s.uid === enemy);
    expect(rooted).toBeDefined();
    const moves = eventsOf(r, 'unitMoved').filter(
      (m) => m.uid === enemy && m.tick > rooted!.tick && m.tick < rooted!.untilTick!,
    );
    expect(moves).toHaveLength(0);
  });

  it('knockback pushes the target straight away, stopping at the edge', () => {
    const r = run([setup('t_push', 2, 3)], [setup('t_dummy', 2, 2)]);
    const enemy = uidOf(r, 't_dummy', 'enemy');
    const push = eventsOf(r, 'unitMoved').find((m) => m.uid === enemy);
    expect(push?.from).toEqual({ x: 2, y: 2 });
    expect(push?.to).toEqual({ x: 2, y: 0 });
    expect(push?.forced).toBe(true);
  });
});

describe('damage over time', () => {
  it('bleed hurts over time, double while its target is on the move', () => {
    const r = run([setup('t_bleed', 2, 3)], [setup('t_dummy', 2, 2)]);
    const enemy = uidOf(r, 't_dummy', 'enemy');
    const dots = eventsOf(r, 'damage').filter((d) => d.cause === 'dot' && d.target === enemy);
    // 50 a second in half-second pulses, doubled while the pushed dummy walks back in.
    expect(dots[0]?.amount).toBe(50);
    expect(dots.some((d) => d.amount === 25)).toBe(true);
  });

  it('poison slows movement and frost slows attacks, at full stacks', () => {
    // Poisoned striker walks slower: each step takes longer.
    const clean = run([setup('t_dummy', 2, 7)], [setup('t_striker', 2, 0)]);
    const poisoned = run([setup('t_poison', 2, 7)], [setup('t_striker', 2, 0)]);
    const stepTicks = (r: ReturnType<typeof run>) => {
      const enemy = uidOf(r, 't_striker', 'enemy');
      const m = eventsOf(r, 'unitMoved').filter((x) => x.uid === enemy && x.tick > 20);
      return m[0] ? m[0].arriveTick - m[0].tick : 0;
    };
    expect(stepTicks(poisoned)).toBeGreaterThan(stepTicks(clean));

    const fast = run([setup('t_dummy', 2, 3)], [setup('t_striker', 2, 2)]);
    const chilled = run([setup('t_frost', 2, 3)], [setup('t_striker', 2, 2)]);
    const attacks = (r: ReturnType<typeof run>) =>
      eventsOf(r, 'attack').filter((a) => a.tick < 4 * 20).length;
    expect(attacks(chilled)).toBeLessThan(attacks(fast));
  });
});

describe('summons', () => {
  it('turrets appear mid-battle beside the builder, never move, and do not keep a team alive', () => {
    const fight = (seed: number) =>
      run([setup('t_build', 3, 6)], [setup('t_striker', 3, 3), setup('t_striker', 4, 3)], seed);
    // Attackers pick at random among enemies in reach; use a battle where a turret is still standing
    // when the builder falls (nobody killed it).
    const standing = (r: ReturnType<typeof fight>): boolean => {
      const ids = eventsOf(r, 'unitSpawned')
        .filter((s) => s.def === 't_turret')
        .map((s) => s.uid);
      const killed = eventsOf(r, 'unitDied').filter((d) => d.killer !== null);
      return ids.some((id) => !killed.some((d) => d.uid === id));
    };
    const seed = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].find((n) => standing(fight(n)));
    expect(seed).toBeDefined();
    const r = fight(seed ?? 1);
    const turrets = eventsOf(r, 'unitSpawned').filter((s) => s.def === 't_turret');
    expect(turrets).toHaveLength(2);
    for (const t of turrets) {
      expect(t.team).toBe('player');
      expect(Math.max(Math.abs(t.cell.x - 3), Math.abs(t.cell.y - 6))).toBe(1);
      expect(eventsOf(r, 'unitMoved').some((m) => m.uid === t.uid)).toBe(false);
    }
    expect(eventsOf(r, 'attack').some((a) => turrets.some((t) => t.uid === a.uid))).toBe(true);
    // The builder is frail; once it dies the battle ends even though turrets still stand. They shut
    // down with their side: they fall as the battle ends, with no killer, and are not survivors.
    expect(r.winner).toBe('enemy');
    const end = eventsOf(r, 'battleEnded')[0]!;
    for (const t of turrets) expect(end.survivors).not.toContain(t.uid);
    const shutDown = eventsOf(r, 'unitDied').filter(
      (d) => d.tick === end.tick && d.killer === null && turrets.some((t) => t.uid === d.uid),
    );
    expect(shutDown.length).toBeGreaterThan(0);
    for (const d of shutDown) expect(r.stats.find((s) => s.uid === d.uid)?.survived).toBe(false);
  });

  it("the winning side's turrets stay standing and count as survivors", () => {
    const r = run([setup('t_build', 3, 6), setup('t_striker', 3, 5)], [setup('t_frail', 3, 1)]);
    expect(r.winner).toBe('player');
    const turrets = eventsOf(r, 'unitSpawned').filter((s) => s.def === 't_turret');
    expect(turrets).toHaveLength(2);
    const end = eventsOf(r, 'battleEnded')[0]!;
    for (const t of turrets) {
      expect(end.survivors).toContain(t.uid);
      expect(eventsOf(r, 'unitDied').some((d) => d.uid === t.uid)).toBe(false);
    }
  });
});
