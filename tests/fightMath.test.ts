import { describe, expect, it } from 'vitest';
import type { ItemDef } from '../src/core/defs';
import type { BattleResult } from '../src/core/battle/types';
import { battleMeter } from '../src/core';
import type { Effect } from '../src/core/effects/types';
import { applyMods, baseStats } from '../src/core/units';
import { battle, ctx, eventsOf, exactCtx, setup, testDb, testUnits, uidOf } from './helpers';

/** A context where `t_gear` is an item with these stats and triggers. */
const withGear = (gear: Pick<ItemDef, 'stats' | 'triggers'>) =>
  exactCtx({
    ...testDb,
    items: { ...testDb.items, t_gear: { ...Object.values(testDb.items)[0]!, id: 't_gear', ...gear } },
  });

describe('fight arithmetic', () => {
  it('a heal set off by a killing blow does not undo it', () => {
    const c = withGear({
      stats: { flat: { maxHp: -990 } },
      triggers: [
        {
          trigger: 'onDamaged',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'heal', amount: { flat: 500 } }] }],
        },
      ],
    });
    const r = battle([setup('t_striker', 3, 4, { items: ['t_gear'] })], [setup('t_striker', 3, 3)], 1, c);
    const uid = uidOf(r, 't_striker');
    const first = eventsOf(r, 'damage').find((e) => e.target === uid)!;
    expect(first.hp).toBe(0);
    expect(eventsOf(r, 'heal').filter((e) => e.target === uid)).toEqual([]);
    expect(eventsOf(r, 'unitDied').find((e) => e.uid === uid)?.tick).toBe(first.tick);
  });

  it('attack damage and max mana never go under zero, however many debuffs stack', () => {
    const base = baseStats(ctx.config, { ...testUnits.t_caster! });
    const s = applyMods(base, [{ pct: { attackDamage: -130, maxMana: -130 } }], false);
    expect(s.attackDamage).toBe(0);
    expect(s.maxMana).toBe(0);
  });

  it('different debuffs multiply on what is left, stacks of one add up, and raises add up first', () => {
    const base = { ...baseStats(ctx.config, { ...testUnits.t_caster! }), attackDamage: 100 };
    const ad = (...mods: Parameters<typeof applyMods>[1]): number =>
      applyMods(base, mods, false).attackDamage;
    const cut = (pct: number, source?: string) => ({
      pct: { attackDamage: -pct },
      ...(source ? { source } : {}),
    });
    expect(ad(cut(10, 'a'), cut(25, 'b'))).toBeCloseTo(67.5);
    expect(ad(cut(25, 'b'), cut(10, 'a'))).toBeCloseTo(67.5);
    expect(ad(cut(10, 'a'), cut(10, 'a'), cut(25, 'b'))).toBeCloseTo(60);
    expect(ad(cut(10), cut(10))).toBeCloseTo(81);
    expect(ad({ pct: { attackDamage: 30 } }, cut(50, 'a'), { pct: { attackDamage: 20 } })).toBeCloseTo(75);
    // Taking less damage is a buff: it adds up.
    expect(
      applyMods(base, [{ pct: { damageTakenMult: -50 } }, { pct: { damageTakenMult: -25 } }], false)
        .damageTakenMult,
    ).toBeCloseTo(0.25);
    // A lost royal bonus is taken back, not cut.
    expect(ad({ pct: { attackDamage: 20 } }, { ...cut(20), undo: true })).toBeCloseTo(100);
  });

  it('different chances to miss combine, stacks of one add up', () => {
    const base = baseStats(ctx.config, { ...testUnits.t_caster! });
    const miss = (v: number, source: string) => ({ flat: { missChance: v }, source });
    expect(applyMods(base, [], false).missChance).toBe(0);
    expect(applyMods(base, [miss(0.3, 'a'), miss(0.4, 'b')], false).missChance).toBeCloseTo(0.58);
    expect(applyMods(base, [miss(0.3, 'a'), miss(0.3, 'a')], false).missChance).toBeCloseTo(0.6);
  });

  it('in a fight, two debuffs multiply', () => {
    const debuff = (id: string, pct: number) => ({
      type: 'buff' as const,
      buff: { id, stacking: 'refresh' as const, stats: { pct: { attackDamage: -pct } } },
    });
    const c = withGear({
      stats: {},
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'self' }, effects: [debuff('t_ten', 10), debuff('t_quarter', 25)] }],
        },
      ],
    });
    const r = battle([setup('t_striker', 3, 4, { items: ['t_gear'] })], [setup('t_striker', 3, 3)], 1, c);
    const log = r.statLog.filter((s) => s.uid === uidOf(r, 't_striker')).map((s) => s.stats.attackDamage);
    expect(Math.min(...log) / log[0]!).toBeCloseTo(0.675);
  });

  it('a shield is a whole number, so what it takes and lets through are too', () => {
    const c = withGear({
      stats: {},
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { flat: 10.5 }, durationSec: 60 }],
            },
          ],
        },
      ],
    });
    const r = battle([setup('t_striker', 3, 4, { items: ['t_gear'] })], [setup('t_striker', 3, 3)], 1, c);
    expect(eventsOf(r, 'shield').length).toBeGreaterThan(0);
    for (const e of eventsOf(r, 'shield')) expect(Number.isInteger(e.amount)).toBe(true);
    for (const e of eventsOf(r, 'damage')) {
      expect(Number.isInteger(e.amount)).toBe(true);
      expect(Number.isInteger(e.absorbed)).toBe(true);
    }
  });

  it('a totem planted late pulses once as it lands, then every 5 seconds', () => {
    const r = battle(
      [setup('skull_seer', 3, 6, { bonus: { flat: { maxHp: 90000 } } }), setup('t_dummy', 3, 5)],
      [setup('t_striker', 3, 3, { bonus: { flat: { maxHp: 90000 } } })],
    );
    const totem = eventsOf(r, 'unitSpawned').find((e) => e.def === 'skull_totem')!;
    expect(totem.tick).toBeGreaterThan(0);
    const seer = uidOf(r, 'skull_seer');
    const ticks = [
      ...new Set(
        eventsOf(r, 'statusApplied')
          .filter((e) => e.source === totem.uid && e.uid !== seer)
          .map((e) => e.tick),
      ),
    ];
    expect(ticks.length).toBeGreaterThan(1);
    for (let i = 1; i < ticks.length; i++) expect(ticks[i]! - ticks[i - 1]!).toBe(100);
  });

  it('a burn deals all it promises: every half second of its time', () => {
    const c = withGear({
      stats: {},
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: { kind: 'nearest', team: 'enemies' },
              effects: [{ type: 'ailment', element: 'fire', dps: { flat: 40 } }],
            },
          ],
        },
      ],
    });
    const r = battle([setup('t_dummy', 3, 4, { items: ['t_gear'] })], [setup('t_dummy', 3, 3)], 1, c);
    const burned = eventsOf(r, 'damage').filter((e) => e.cause === 'dot');
    expect(burned.reduce((n, e) => n + e.amount, 0)).toBe(40 * ctx.config.ailments.fire.durationSec);
  });

  /** A battle start effect on the nearest enemy, from an item. */
  const opening = (effect: Effect) =>
    withGear({
      stats: {},
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [{ target: { kind: 'nearest', team: 'enemies' }, effects: [effect] }],
        },
      ],
    });
  const last = (r: BattleResult, uid: number, tick: number) =>
    r.statLog.filter((l) => l.uid === uid && l.tick <= tick).at(-1)!.stats;

  it('copied strength is the strength copied, whatever bonuses the copier has', () => {
    const c = opening({ type: 'mimic', durationSec: 5 });
    const r = battle(
      [setup('t_striker', 3, 4, { items: ['t_gear'], bonus: { pct: { attackDamage: 50, maxHp: 900 } } })],
      [setup('t_striker', 3, 3, { bonus: { pct: { attackDamage: 300, maxHp: 900 } } })],
      1,
      c,
    );
    expect(last(r, uidOf(r, 't_striker'), 20).attackDamage).toBeCloseTo(200);
  });

  it('a blow in the air when its target changes sides does not heal it', () => {
    // Turned a little later in each fight, so in some of them with the arrow in the air.
    for (let tick = 1; tick <= 40; tick++) {
      const c = withGear({
        stats: {},
        triggers: [
          {
            trigger: 'onInterval',
            intervalSec: tick / ctx.config.battle.ticksPerSecond,
            oncePerBattle: true,
            steps: [
              {
                target: { kind: 'nearest', team: 'enemies' },
                effects: [{ type: 'charm', durationSec: 0 }],
              },
            ],
          },
        ],
      });
      const hurt = { bonus: { flat: { maxHp: 3000 } }, hpPct: 50 };
      const r = battle(
        [setup('t_dummy', 3, 4, { ...hurt, items: ['t_gear'] })],
        [setup('t_archer', 3, 2, hurt), setup('t_dummy', 7, 0, hurt)],
        1,
        c,
      );
      expect(eventsOf(r, 'heal'), `turned at ${tick}`).toEqual([]);
    }
  });

  it('the damage report counts held damage once', () => {
    const r = battle(
      [setup('clock_knight', 3, 4, { bonus: { flat: { startingMana: 60 } } })],
      [setup('t_striker', 3, 3, { bonus: { flat: { maxHp: 9000 } } })],
    );
    const row = battleMeter(r.events, 'player', ctx.content.db).find((x) => x.def === 'clock_knight')!;
    expect(eventsOf(r, 'damage').some((e) => e.held === 'landed')).toBe(true);
    expect(row.taken).toBe(r.stats.find((x) => x.uid === row.uid)!.damageTaken);
  });

  it('a pawn promoted on the back row keeps whole health', () => {
    const r = battle([setup('pawn', 3, 0, { bonus: { flat: { maxHp: 7 } } })], [setup('t_striker', 3, 2)]);
    const hits = eventsOf(r, 'damage').filter((e) => e.target === uidOf(r, 'pawn'));
    expect(hits.length).toBeGreaterThan(0);
    for (const e of hits) expect(Number.isInteger(e.hp)).toBe(true);
  });
});
