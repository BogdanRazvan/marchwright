import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import type { AbilityDef, ContentDb, UnitDef } from '../src/core/defs';
import { eventsOf, exactCtx, setup, testDb, testUnits, uidOf } from './helpers';

/**
 * The Coven's hex (spec 0115), on test witches: every skill a witch casts hexes each enemy it reaches; the
 * tier (from 1, 3 or 5 witches) decides whether the hex bursts and spreads.
 */
const ability = (id: string, steps: AbilityDef['steps']): AbilityDef => ({
  id,
  name: id,
  description: 'Test.',
  steps,
});
const hexAll = ability('t_hex_all', [
  {
    target: { kind: 'all', team: 'enemies' },
    effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 1 } }],
  },
]);
/** Always the enemy with the least health: dummy A below. */
const hexLow = ability('t_hex_low', [
  {
    target: { kind: 'lowest', team: 'enemies', by: 'hp' },
    effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 1 } }],
  },
]);
/** Hexes the farthest enemy, then strikes the most hexed one: the second hit follows the hex. */
const seek = ability('t_hex_seek', [
  {
    target: { kind: 'farthest', team: 'enemies' },
    effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 1 } }],
  },
  { target: { kind: 'mostHexed' }, effects: [{ type: 'damage', damageType: 'magic', amount: { flat: 2 } }] },
]);
const rootOnly = ability('t_hex_root', [
  { target: { kind: 'currentTarget' }, effects: [{ type: 'root', durationSec: 1 }] },
]);
/** Calls a test dummy (a summon) 2s after the cast (a delayed summon, spec 0115 Nine Lives). */
const later = ability('t_later', [
  { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 't_called', count: 1, delaySec: 2 }] },
]);
/** Doom Brew on the current target; 7 flat magic when the team has no Coven tier. */
const brew = ability('t_brew', [
  {
    target: { kind: 'currentTarget' },
    effects: [
      {
        type: 'doomBrew',
        radius: 2,
        otherwise: [{ type: 'damage', damageType: 'magic', amount: { flat: 7 } }],
      },
    ],
  },
]);
const zap = testUnits.t_zapper as UnitDef;
const witch = (id: string, abilityId: string, stats: Partial<UnitDef['stats']> = {}): UnitDef => ({
  ...zap,
  id,
  faction: 'coven',
  ability: abilityId,
  stats: { ...zap.stats, range: 8, maxMana: 50, startingMana: 50, ...stats },
});
const witches: UnitDef[] = [
  witch('w_all1', 't_hex_all'),
  witch('w_all2', 't_hex_all'),
  witch('w_low', 't_hex_low'),
  witch('w_idle1', 't_noop', { maxMana: 0, startingMana: 0 }),
  witch('w_idle2', 't_noop', { maxMana: 0, startingMana: 0 }),
  witch('w_zap', 't_zap', { startingMana: 0 }),
  witch('w_root', 't_hex_root', { range: 1, startingMana: 50 }),
  witch('w_seek', 't_hex_seek'),
  witch('w_later', 't_later'),
  witch('w_brew', 't_brew'),
  { ...witch('o_brew', 't_brew'), faction: zap.faction },
  { ...(testUnits.t_dummy as UnitDef), id: 't_called', pool: 'summon' },
];
const db: ContentDb = {
  ...testDb,
  units: { ...testDb.units, ...Object.fromEntries(witches.map((w) => [w.id, w])) },
  abilities: {
    ...testDb.abilities,
    t_hex_all: hexAll,
    t_hex_low: hexLow,
    t_hex_root: rootOnly,
    t_hex_seek: seek,
    t_later: later,
    t_brew: brew,
  },
};
const ctx = exactCtx(db);
const tps = ctx.config.battle.ticksPerSecond;
const tiers = ctx.content.db.traits.coven!.thresholds;
const rule = ctx.config.ailments.hex;
/** Stacks a lone witch's cast puts on (the first tier), and the share each of hers adds to damage or healing taken. */
const solo = Math.min(rule.cap, tiers[0]!.hex!.stacksPerCast);
const soloMult = tiers[0]!.hex!.perStackMult ?? 1;
const dmgPer = (rule.perStack.damageTakenPct! / 100) * soloMult;
const healPer = (rule.perStack.healingTakenPct! / 100) * soloMult;
const burstPct = (i: number) => tiers[i]!.hex!.burst!.maxHpPct;
/** A burst on a test dummy: its magic resist leaves 90% of the raw 100000 health share. */
const onDummy = (pct: number) => Math.round(100000 * (pct / 100) * 0.9);
const still = { bonus: { flat: { moveSpeed: -100 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
/** Three dummies in a row: A (least health) at x 2, B beside it, C beside B only. */
const row = () => [
  setup('t_dummy', 2, 1, { ...still, bonus: { flat: { moveSpeed: -100, maxHp: -10000 } } }),
  setup('t_dummy', 3, 1, still),
  setup('t_dummy', 4, 1, still),
];
const at = (ids: string[]) => ids.map((id, i) => setup(id, i + 1, 6, still));
const hexes = (r: BattleResult) => eventsOf(r, 'statusApplied').filter((e) => e.status === 'hex');
const bursts = (r: BattleResult) => eventsOf(r, 'hexBurst');
const enemyUids = (r: BattleResult) =>
  r.stats
    .filter((u) => u.team === 'enemy')
    .map((u) => u.uid)
    .sort((a, b) => a - b);

describe('the hex (spec 0115)', () => {
  it('a lone witch puts the first tier’s stacks per cast on each enemy her skill reaches, up to the cap, with no burst', () => {
    const r = fight(at(['w_all1']), row());
    const first = hexes(r).filter((e) => e.tick === hexes(r)[0]!.tick);
    expect(first).toHaveLength(3);
    expect(first.every((e) => e.stacks === solo)).toBe(true);
    expect(Math.max(...hexes(r).map((e) => e.stacks ?? 0))).toBe(rule.cap);
    expect(bursts(r)).toHaveLength(0);
  });

  it('two witches keep the first bonus, four the second', () => {
    const level = (n: number) =>
      teamTraits(ctx.content, ['w_all1', 'w_all2', 'w_low', 'w_idle1', 'w_idle2', 'w_zap'].slice(0, n)).find(
        (t) => t.trait === 'coven',
      )!.level;
    expect([1, 2, 3, 4, 5, 6].map(level)).toEqual([0, 0, 1, 1, 2, 2]);
    const two = fight(at(['w_all1', 'w_idle1']), row());
    expect(hexes(two).length).toBeGreaterThan(0);
    expect(bursts(two)).toEqual([]);
    expect(bursts(fight(at(['w_all1', 'w_all2', 'w_low', 'w_idle1']), row())).length).toBeGreaterThan(0);
  });

  it('counts distinct witches: two of the same count once', () => {
    expect(hexes(fight(at(['w_all1', 'w_all1']), row())).length).toBeGreaterThan(0);
  });

  it('hexes even when the skill deals no damage', () => {
    const r = fight([setup('w_root', 3, 2, still)], [setup('t_dummy', 3, 1, still)]);
    expect(hexes(r).length).toBeGreaterThan(0);
  });

  it('only skills hex: basic attacks add no stacks', () => {
    const r = fight(at(['w_idle1']), [setup('t_dummy', 1, 5, still)]);
    expect(hexes(r)).toHaveLength(0);
  });

  it('each stack makes the enemy take more damage', () => {
    const r = fight(at(['w_zap']), [setup('t_dummy', 1, 1, still)]);
    const zaps = eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 'w_zap') && e.cause === 'ability');
    expect(zaps[0]!.amount).toBe(220);
    expect(zaps[1]!.amount).toBe(Math.round(220 * (1 + dmgPer * solo)));
    expect(zaps[2]!.amount).toBe(Math.round(220 * (1 + dmgPer * Math.min(rule.cap, 2 * solo))));
  });

  it('the boost applies after flat damage reduction', () => {
    const flat = 20;
    const r = fight(at(['w_zap']), [
      setup('t_dummy', 1, 1, { ...still, bonus: { flat: { moveSpeed: -100, damageReductionFlat: flat } } }),
    ]);
    const zaps = eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 'w_zap') && e.cause === 'ability');
    expect(zaps[0]!.amount).toBe(220 - flat);
    expect(zaps[1]!.amount).toBe(Math.round((220 - flat) * (1 + dmgPer * solo)));
  });

  it('each stack cuts healing', () => {
    const r = fight(
      [setup('w_zap', 3, 4, { ...still, bonus: { flat: { maxHp: 100000 } } })],
      [setup('t_striker', 3, 3, { ...still, bonus: { flat: { lifeSteal: 100, maxHp: 5000 } } })],
    );
    const foe = uidOf(r, 't_striker', 'enemy');
    const firstHex = hexes(r).find((e) => e.uid === foe)!;
    const heals = eventsOf(r, 'heal').filter((e) => e.target === foe);
    const base = heals.find((e) => e.tick < firstHex.tick)!.amount;
    const after = heals.filter((e) => e.tick > firstHex.tick);
    expect(after.length).toBeGreaterThan(0);
    expect(after.every((e) => e.amount < base)).toBe(true);
    expect(after[0]!.amount).toBe(Math.round(base * (1 + healPer * solo)));
  });

  it('with exactly 3 witches, a hex at the cap bursts for its share of max health, clears, and does not spread', () => {
    const r = fight(at(['w_all1', 'w_all2', 'w_low']), row());
    const b = bursts(r)[0]!;
    const [a, bb, c] = enemyUids(r);
    expect(b.target).toBe(a);
    const hit = eventsOf(r, 'damage').find(
      (e) => e.tick === b.tick && e.target === a && e.cause === 'trait',
    )!;
    expect(hit.amount).toBe(onDummy(burstPct(1)));
    // No spread: B and C still hold the 4 stacks of the two hex-all casts.
    const sameTick = hexes(r).filter((e) => e.tick === b.tick && (e.uid === bb || e.uid === c));
    expect(Math.max(...sameTick.map((e) => e.stacks ?? 0))).toBe(4);
    expect(bursts(r).filter((e) => e.tick === b.tick)).toHaveLength(1);
    const ended = eventsOf(r, 'statusEnded').find(
      (e) => e.tick === b.tick && e.uid === a && e.status === 'hex',
    );
    expect(ended).toBeDefined();
  });

  it('with exactly 5, a burst spreads 2 stacks beside it, and a burst that spread causes does not spread again', () => {
    const r = fight(at(['w_all1', 'w_all2', 'w_low', 'w_idle1', 'w_idle2']), row());
    const [a, b, c] = enemyUids(r);
    const first = bursts(r)[0]!;
    const tick = bursts(r).filter((e) => e.tick === first.tick);
    // A bursts, spreads to B (4 + 2 = 6), B bursts, but B's burst never reaches C.
    expect(tick.map((e) => e.target)).toEqual([a, b]);
    const cHex = hexes(r).filter((e) => e.uid === c && e.tick === first.tick);
    expect(Math.max(...cHex.map((e) => e.stacks ?? 0))).toBe(4);
    const hitA = eventsOf(r, 'damage').find(
      (e) => e.tick === first.tick && e.target === a && e.cause === 'trait',
    )!;
    expect(hitA.amount).toBe(onDummy(burstPct(2)));
  });

  it('`mostHexed` picks the enemy in reach with the most hex stacks, not the current target', () => {
    const r = fight(
      [setup('w_seek', 3, 4, still)],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 3, 1, still)],
    );
    const [, far] = enemyUids(r);
    // The cast's second blow (the flat 2, raised by the hex) goes to the far enemy the first blow hexed.
    const second = eventsOf(r, 'damage').filter(
      (e) => e.source === uidOf(r, 'w_seek') && e.cause === 'ability',
    )[1]!;
    expect(second.target).toBe(far);
  });

  it('a boss takes half from a burst', () => {
    const boss = 'ashen_marshal';
    const r = fight(at(['w_all1', 'w_all2', 'w_low']), [setup(boss, 3, 1, still)]);
    const b = bursts(r)[0]!;
    const hit = eventsOf(r, 'damage').find(
      (e) => e.tick === b.tick && e.target === b.target && e.cause === 'trait',
    )!;
    const u = r.stats.find((x) => x.uid === b.target)!;
    const stats = r.statLog.find((s) => s.uid === b.target)!.stats;
    const raw = (stats.maxHp * burstPct(1) * tiers[1]!.hex!.burst!.bossMult) / 100;
    const expected = Math.round((raw * 100) / (100 + stats.magicResist));
    expect(u.def).toBe(boss);
    expect(hit.amount).toBeGreaterThanOrEqual(expected - 1);
    expect(hit.amount).toBeLessThanOrEqual(expected + 1);
  });

  it('the hexer team’s tier rules its hexes: an enemy Coven hexes the player', () => {
    const r = fight([setup('t_dummy', 3, 6, still)], [setup('w_all1', 3, 1, still)]);
    const me = uidOf(r, 't_dummy');
    expect(hexes(r).some((e) => e.uid === me)).toBe(true);
    expect(r.ticks).toBeGreaterThan(tps);
  });

  it('at exactly 3, each stack counts once: the lone witch multiplier stays off', () => {
    const r = fight(at(['w_zap', 'w_idle1', 'w_idle2']), [setup('t_dummy', 1, 1, still)]);
    const zaps = eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 'w_zap') && e.cause === 'ability');
    const per = (rule.perStack.damageTakenPct! / 100) * (tiers[1]!.hex!.perStackMult ?? 1);
    expect(zaps[1]!.amount).toBe(Math.round(220 * (1 + per * tiers[1]!.hex!.stacksPerCast)));
  });
});

describe('Doom Brew (spec 0115)', () => {
  const brewer = (r: BattleResult) => uidOf(r, 'w_brew');

  it('with nothing hexed yet, the brew bursts nothing and only hexes its target', () => {
    const r = fight([setup('w_brew', 3, 4, still)], [setup('t_dummy', 3, 1, still)]);
    const first = eventsOf(r, 'abilityCast').find((e) => e.uid === brewer(r))!;
    expect(bursts(r).filter((e) => e.tick === first.tick)).toHaveLength(0);
    expect(hexes(r).some((e) => e.tick === first.tick)).toBe(true);
  });

  it('cast by someone of another faction, it deals its fallback damage and bursts nothing', () => {
    const r = fight([setup('o_brew', 3, 4, still)], [setup('t_dummy', 3, 1, still)]);
    const own = eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 'o_brew') && e.cause === 'ability');
    expect(own.length).toBeGreaterThan(0);
    expect(bursts(r)).toHaveLength(0);
  });

  it('with a Coven tier, the brew never deals its fallback damage', () => {
    const r = fight([setup('w_brew', 3, 4, still)], [setup('t_dummy', 3, 1, still)]);
    const own = eventsOf(r, 'damage').filter((e) => e.source === brewer(r) && e.cause === 'ability');
    expect(own).toHaveLength(0);
    expect(bursts(r).length).toBeGreaterThan(0);
  });
});

describe('delayed summons (spec 0115, Nine Lives)', () => {
  const called = (r: BattleResult) =>
    eventsOf(r, 'unitSpawned').filter((e) => e.team === 'player' && e.def === 't_called');

  it('land the given seconds after the effect', () => {
    const r = fight([setup('w_later', 3, 6, still)], [setup('t_dummy', 3, 1, still)]);
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === uidOf(r, 'w_later'))!;
    expect(called(r)[0]!.tick).toBe(cast.tick + 2 * tps);
  });

  it('are dropped when the owner falls before they land', () => {
    const r = fight(
      [setup('w_later', 3, 4, still)],
      [setup('t_striker', 3, 3, { ...still, bonus: { flat: { attackDamage: 100000 } } })],
    );
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 'w_later'))!;
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === uidOf(r, 'w_later'))!;
    expect(died.tick).toBeLessThan(cast.tick + 2 * tps);
    expect(called(r)).toHaveLength(0);
  });
});
