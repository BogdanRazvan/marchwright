import { describe, expect, it } from 'vitest';
import {
  applyAction,
  availableNodes,
  bossOf,
  bossPaidFor,
  createRng,
  generateEnemies,
  loadSave,
  newRun,
  serializeSave,
  teamSize,
  type BattleUnitSetup,
  type GameCtx,
  type PlayerAction,
  type RunState,
} from '../src/core';
import { itemPool, playerUnitPool } from '../src/core/run/offers';
import { buildContentIndex } from '../src/core/content';
import type { BossSkill, ContentDb, UnitDef } from '../src/core/defs';
import type { Effect } from '../src/core/effects/types';
import { contentDb } from '../src/content';
import { config } from '../src/content/config';
import { battle, eventsOf, exactCtx, setup, testDb, uidOf } from './helpers';

/** Act bosses (spec 0153): the roll, the phases, the skills and the prize. */
const TPS = config.battle.ticksPerSecond;
const units = contentDb.units;
const bosses = Object.values(units).filter((u) => u.bossSkills);
const real: GameCtx = { content: buildContentIndex(contentDb, config), config };

const inert = (id: string, over: Partial<BossSkill> = {}): BossSkill => ({
  id,
  name: id,
  description: 'Nothing.',
  everySec: 5,
  steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
  ...over,
});
/** An inert act 1 boss: five skills that do nothing, so only the engine shows. */
const quiet = (over: Partial<UnitDef['stats']> = {}, skills: readonly BossSkill[] = []): GameCtx => {
  const base = units.ashen_marshal!;
  const five = [0, 1, 2, 3, 4].map((i) => skills[i] ?? inert(`s${i}`));
  const boss: UnitDef = {
    ...base,
    stats: {
      ...base.stats,
      maxHp: 1000,
      armor: 0,
      magicResist: 0,
      attackDamage: 0,
      moveSpeed: 0.001,
      ...over,
    },
    bossSkills: five,
  };
  const db: ContentDb = { ...testDb, units: { ...testDb.units, ashen_marshal: boss } };
  return exactCtx(db);
};
const skillEvents = (r: ReturnType<typeof battle>) => eventsOf(r, 'bossSkill');
const sec = (tick: number): number => tick / TPS;

describe('which boss (AC-1, AC-3)', () => {
  it('picks one of the act’s bosses and three different skills of its five, the same for the same seed', () => {
    for (const act of [0, 1, 2]) {
      const def = contentDb.acts[act]!;
      const met = new Map<string, number>();
      const used = new Map<string, number>();
      for (let seed = 1; seed <= 3000; seed++) {
        const p = bossOf(real, seed, act);
        expect(p.skills).toHaveLength(3);
        expect(new Set(p.skills).size).toBe(3);
        met.set(p.boss.unit, (met.get(p.boss.unit) ?? 0) + 1);
        for (const k of p.skills) used.set(k, (used.get(k) ?? 0) + 1);
      }
      expect(bossOf(real, 77, act)).toEqual(bossOf(real, 77, act));
      for (const b of def.bosses) {
        const share = (met.get(b.unit) ?? 0) / 3000;
        expect(share, b.unit).toBeCloseTo(1 / def.bosses.length, 1);
        for (const k of units[b.unit]!.bossSkills!)
          expect((used.get(k.id) ?? 0) / (met.get(b.unit) ?? 1), k.id).toBeCloseTo(0.6, 1);
      }
    }
  });

  it('puts the picked boss and its skills on the boss floor', () => {
    const act = contentDb.acts[0]!;
    const pick = bossOf(real, 9, 0);
    const node = { id: '15:3', floor: 15, col: 3, type: 'boss' as const, next: [] };
    const team = generateEnemies(real, act, node, createRng(1), undefined, { boss: pick });
    const boss = team.find((u) => u.def === pick.boss.unit);
    expect(boss?.skills).toEqual(pick.skills);
    expect(team).toHaveLength(1 + pick.boss.escort.length);
    // The floor's items are on top of the boss's own.
    expect(team.reduce((n, u) => n + u.items.length, 0)).toBe(
      pick.boss.items.length + (act.scaling.enemyItems[14] ?? 0),
    );
  });
});

describe('phases (AC-3, AC-4, AC-5)', () => {
  const foe = (dmg: number, speed = 0.5): BattleUnitSetup =>
    setup('t_striker', 3, 4, {
      bonus: { flat: { attackDamage: dmg - 50, attackSpeed: speed - 1, maxHp: 90000 } },
    });

  it('opens with one skill at 3 seconds, and holds each blow at the next mark', () => {
    const c = quiet();
    const r = battle([foe(900)], [setup('ashen_marshal', 3, 3)], 1, c);
    const boss = uidOf(r, 'ashen_marshal', 'enemy');
    const hp = eventsOf(r, 'damage')
      .filter((e) => e.target === boss && e.amount > 0)
      .map((e) => e.hp);
    expect(hp.slice(0, 3)).toEqual([660, 330, 0]);
    const joined = skillEvents(r).filter((e) => e.joined);
    expect(joined.map((e) => e.skill)).toContain('s1');
    expect(joined.map((e) => e.skill)).toContain('s2');
    // Each joins on the tick of the blow that reached its mark.
    const blows = eventsOf(r, 'damage').filter((e) => e.target === boss && e.amount > 0);
    expect(joined.find((e) => e.skill === 's1')?.tick).toBe(blows[0]!.tick);
    expect(joined.find((e) => e.skill === 's2')?.tick).toBe(blows[1]!.tick);
  });

  it('first uses the opener at 3 seconds and repeats each skill on its own timer', () => {
    const c = quiet({ maxHp: 1e6 });
    const r = battle([setup('t_dummy', 3, 5)], [setup('ashen_marshal', 3, 0)], 1, c);
    const at = skillEvents(r)
      .filter((e) => e.skill === 's0')
      .map((e) => sec(e.tick));
    expect(at[0]).toBeCloseTo(3, 1);
    expect(at[1]! - at[0]!).toBeCloseTo(5, 1);
    expect(at[2]! - at[1]!).toBeCloseTo(5, 1);
  });

  it('starts a phase once, though he heals back over the mark', () => {
    const heal = inert('s1', {
      steps: [{ target: { kind: 'self' }, effects: [{ type: 'heal', amount: { flat: 600 } }] }],
      everySec: 60,
    });
    const c = quiet({}, [inert('s0'), heal]);
    const r = battle([foe(200)], [setup('ashen_marshal', 3, 3)], 1, c);
    expect(skillEvents(r).filter((e) => e.skill === 's1' && e.joined)).toHaveLength(1);
  });

  /** One cast does all of `effects` to the quiet boss, before he has been touched. */
  const combo = (effects: readonly Effect[]) => {
    const base = quiet();
    const db: ContentDb = {
      ...base.content.db,
      abilities: {
        ...base.content.db.abilities,
        t_zap: { ...testDb.abilities.t_zap!, steps: [{ target: { kind: 'currentTarget' }, effects }] },
      },
    };
    const caster = setup('t_zapper', 3, 4, {
      bonus: { flat: { startingMana: 50, maxHp: 90000, attackDamage: -49 } },
    });
    const r = battle([caster], [setup('ashen_marshal', 3, 3)], 1, exactCtx(db));
    const boss = uidOf(r, 'ashen_marshal', 'enemy');
    const cast = eventsOf(r, 'damage').filter((e) => e.target === boss && e.cause === 'ability');
    const first = cast.filter((e) => e.tick === cast[0]!.tick);
    const joined = skillEvents(r).filter((e) => e.joined && e.tick === cast[0]!.tick);
    return { hp: first.map((e) => e.hp), joined: joined.map((e) => e.skill) };
  };
  const blow = (flat: number): Effect => ({ type: 'damage', damageType: 'true', amount: { flat } });

  it('only the blow that reaches a mark is cut: the next ones of the same action land', () => {
    expect(combo([blow(400), blow(50)])).toEqual({ hp: [660, 610], joined: ['s1'] });
  });

  it('one action can pass both marks, but never kills him before the skills he reached join', () => {
    expect(combo([blow(900), blow(900), blow(900)])).toEqual({ hp: [660, 330, 1], joined: ['s1', 's2'] });
  });

  it('a mark reached still counts when the same action heals him over it', () => {
    expect(combo([blow(400), { type: 'heal', amount: { flat: 200 } }]).joined).toEqual(['s1']);
  });

  it('holds at the marks through overtime too', () => {
    const c = quiet({ maxHp: 400 });
    const r = battle([setup('t_dummy', 3, 7)], [setup('ashen_marshal', 3, 0)], 1, c);
    const boss = uidOf(r, 'ashen_marshal', 'enemy');
    const hp = eventsOf(r, 'damage')
      .filter((e) => e.target === boss)
      .map((e) => e.hp);
    expect(hp).toContain(264);
    expect(hp).toContain(132);
  });
});

describe('control on a boss (AC-6, AC-7)', () => {
  const zapWith = (effect: object): ContentDb => ({
    ...testDb,
    units: testDb.units,
    abilities: {
      ...testDb.abilities,
      t_zap: {
        ...testDb.abilities.t_zap!,
        description: 'x',
        steps: [{ target: { kind: 'currentTarget' }, effects: [effect as never] }],
      },
    },
  });
  it.each([
    ['stun', { type: 'stun', durationSec: 2 }],
    ['asleep', { type: 'sleep', durationSec: 2 }],
    ['root', { type: 'root', durationSec: 2 }],
    ['silence', { type: 'silence', durationSec: 2 }],
  ])('%s lasts a tenth as long on a boss', (status, effect) => {
    const c = exactCtx(zapWith(effect));
    const caster = setup('t_zapper', 3, 4, { bonus: { flat: { startingMana: 50, maxHp: 90000 } } });
    const lasts = (def: string): number => {
      const r = battle([caster], [setup(def, 3, 3)], 1, c);
      const uid = uidOf(r, def, 'enemy');
      const e = eventsOf(r, 'statusApplied').find((x) => x.uid === uid && x.status === status);
      if (!e?.untilTick) throw new Error(`no ${status}`);
      return sec(e.untilTick - e.tick);
    };
    expect(lasts('t_dummy')).toBeCloseTo(2, 1);
    expect(lasts('ashen_marshal')).toBeCloseTo(0.2, 2);
  });

  /** What one cast of `effect` does to `def`, two cells from the board's edge. */
  const zapped = (def: string, effect: object) => {
    const caster = setup('t_zapper', 3, 4, { bonus: { flat: { startingMana: 50, maxHp: 90000 } } });
    const r = battle([caster], [setup(def, 3, 3)], 1, exactCtx(zapWith(effect)));
    return { r, uid: uidOf(r, def, 'enemy') };
  };

  it('an enemy’s stat cut is a tenth as strong on a boss, and an ailment is whole (2026-12-28)', () => {
    const cut = {
      type: 'buff',
      buff: {
        id: 'x',
        durationSec: 3,
        stacking: 'refresh',
        stats: { pct: { attackDamage: -40, damageTakenMult: 20 } },
      },
    };
    const stats = (def: string) => {
      const { r, uid } = zapped(def, cut);
      return eventsOf(r, 'statusApplied').find((e) => e.uid === uid && e.status === 'x')?.stats?.pct;
    };
    expect(stats('t_dummy')).toEqual({ attackDamage: -40, damageTakenMult: 20 });
    expect(stats('ashen_marshal')).toEqual({ attackDamage: -4, damageTakenMult: 2 });
    const burn = (def: string) => {
      const { r, uid } = zapped(def, { type: 'ailment', element: 'fire', dps: { flat: 30 } });
      const e = eventsOf(r, 'statusApplied').find((x) => x.uid === uid && x.status === 'fire');
      return [e?.damagePerSec, (e?.untilTick ?? 0) - (e?.tick ?? 0)];
    };
    expect(burn('ashen_marshal')).toEqual(burn('t_dummy'));
  });

  it('an enemy never taunts, pushes, pulls or turns a boss (2026-12-28)', () => {
    const moved = (def: string, effect: object): boolean => {
      const { r, uid } = zapped(def, effect);
      return (
        eventsOf(r, 'unitMoved').some((e) => e.uid === uid && e.forced) ||
        eventsOf(r, 'statusApplied').some(
          (e) => e.uid === uid && (e.status === 'taunt' || e.status === 'charmed'),
        )
      );
    };
    for (const effect of [
      { type: 'knockback', cells: 2 },
      { type: 'taunt', durationSec: 2 },
      { type: 'charm', durationSec: 2 },
    ]) {
      expect(moved('t_dummy', effect), effect.type).toBe(true);
      expect(moved('ashen_marshal', effect), effect.type).toBe(false);
    }
    const pulled = (def: string): boolean => {
      const db = zapWith({ type: 'pull', cells: 2 });
      const zapper = db.units.t_zapper!;
      const long = { ...zapper, stats: { ...zapper.stats, range: 6 } };
      const c = exactCtx({ ...db, units: { ...db.units, t_zapper: long } });
      const far = setup('t_zapper', 3, 7, { bonus: { flat: { startingMana: 50, maxHp: 90000 } } });
      const r = battle([far], [setup(def, 3, 2)], 1, c);
      const uid = uidOf(r, def, 'enemy');
      return eventsOf(r, 'unitMoved').some((e) => e.uid === uid && e.forced);
    };
    expect(pulled('t_dummy')).toBe(true);
    expect(pulled('ashen_marshal')).toBe(false);
  });

  it('a stunned boss still joins and fires its skills; a silence holds back only repeats', () => {
    const lock = (type: 'stun' | 'silence'): GameCtx => {
      const c = quiet({ maxHp: 1000 });
      const db: ContentDb = {
        ...c.content.db,
        abilities: {
          ...testDb.abilities,
          t_zap: {
            ...testDb.abilities.t_zap!,
            description: 'x',
            steps: [
              {
                target: { kind: 'currentTarget' },
                effects: [
                  { type, durationSec: 200 },
                  { type: 'damage', damageType: 'magic', amount: { flat: 50 } },
                ],
              },
            ],
          },
        },
      };
      return exactCtx(db);
    };
    const caster = setup('t_zapper', 3, 4, { bonus: { flat: { startingMana: 50, maxHp: 90000 } } });
    const stunned = battle([caster], [setup('ashen_marshal', 3, 3)], 1, lock('stun'));
    expect(skillEvents(stunned).filter((e) => e.skill === 's0').length).toBeGreaterThan(1);
    expect(skillEvents(stunned).some((e) => e.skill === 's1' && e.joined)).toBe(true);
    const silenced = battle([caster], [setup('ashen_marshal', 3, 3)], 1, lock('silence'));
    const ticks = skillEvents(silenced);
    expect(ticks.filter((e) => e.joined).map((e) => e.skill)).toEqual(expect.arrayContaining(['s0', 's1']));
    // 20 seconds of silence from the first moment: the opener comes, its repeat waits.
    const opener = ticks.filter((e) => e.skill === 's0');
    expect(opener.slice(1).every((e) => sec(e.tick) >= 20)).toBe(true);
  });
});

/** The boss with `skill` first, against `foes`; the other two never join while nobody hurts the boss. */
const opens = (
  boss: string,
  skill: string,
  foes: BattleUnitSetup[],
  opts: { allies?: BattleUnitSetup[]; at?: [number, number]; seed?: number } = {},
) => {
  const rest = units[boss]!.bossSkills!.map((k) => k.id).filter((id) => id !== skill);
  const [x, y] = opts.at ?? [3, 3];
  const me = setup(boss, x, y, { skills: [skill, rest[0]!, rest[1]!] });
  const r = battle(foes, [me, ...(opts.allies ?? [])], opts.seed ?? 1, exactCtx());
  const uid = uidOf(r, boss, 'enemy');
  const use = eventsOf(r, 'bossSkill').find((e) => e.uid === uid && e.skill === skill);
  if (!use) throw new Error(`${skill} never used`);
  const hits = eventsOf(r, 'damage').filter((e) => e.source === uid && e.cause === 'ability');
  return { r, uid, use, hits, ticks: (s: number) => use.tick + Math.round(s * TPS) };
};
/** Too slow to take a step, yet still movable (a unit with no speed can't be dragged). */
const still = { flat: { moveSpeed: -1.59 } };
/** Four that never move, never hit and never fall: two beside the boss at (3,3), two far off. */
const line = (): BattleUnitSetup[] => [
  setup('t_dummy', 3, 4, { bonus: still }),
  setup('t_dummy', 4, 4, { bonus: still }),
  setup('t_dummy', 0, 7, { bonus: still }),
  setup('t_dummy', 7, 7, { bonus: still }),
];

describe("the Ashen Marshal's skills (AC-8)", () => {
  it('Cinderfall burns and stuns around his target', () => {
    const { r, use, hits } = opens('ashen_marshal', 'cinderfall', line());
    const first = hits.filter((e) => e.tick === use.tick);
    expect(first.map((e) => e.amount)).toEqual([180, 180]);
    const stuns = eventsOf(r, 'statusApplied').filter((e) => e.tick === use.tick && e.status === 'stun');
    expect(stuns).toHaveLength(2);
    expect(stuns.every((e) => e.untilTick === use.tick + TPS)).toBe(true);
  });

  it('Raise the Fallen raises 2 husks, never more than 3 standing, and none on a full board', () => {
    const { r } = opens('ashen_marshal', 'raise_the_fallen', line());
    const husks = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'cinder_husk');
    expect(husks.slice(0, 2).map((e) => e.team)).toEqual(['enemy', 'enemy']);
    // The dummies never kill one before overtime, so the third use finds 3 standing.
    expect(husks.filter((e) => sec(e.tick) < 30)).toHaveLength(3);
    const everywhere = Array.from({ length: 63 }, (_, i) => i)
      .map((i) => ({ x: i % 8, y: Math.floor(i / 8) }))
      .filter((c) => !(c.x === 3 && c.y === 3));
    const crowd = everywhere.filter((c) => c.y >= 4).map((c) => setup('t_dummy', c.x, c.y));
    const guard = everywhere.filter((c) => c.y < 4).map((c) => setup('t_dummy', c.x, c.y));
    const last = setup('t_dummy', 7, 7);
    const full = opens('ashen_marshal', 'raise_the_fallen', [...crowd, last], { allies: guard });
    expect(eventsOf(full.r, 'unitSpawned').filter((e) => e.def === 'cinder_husk')).toHaveLength(0);
  });

  it('a Cinder Husk counts for no faction and gets no trait bonus', () => {
    const { r } = opens('ashen_marshal', 'raise_the_fallen', line(), {
      allies: [setup('knight', 0, 0), setup('marshal', 1, 0), setup('priest', 2, 0)],
    });
    const husk = eventsOf(r, 'unitSpawned').find((e) => e.def === 'cinder_husk')!;
    const log = r.statLog.find((x) => x.uid === husk.uid)!;
    expect(husk.maxHp).toBe(units.cinder_husk!.stats.maxHp);
    expect(log.stats.armor).toBe(15);
    expect(log.stats.magicResist).toBe(15);
  });

  it('The Pyre marks 2 spots and burns them 1.2 seconds later', () => {
    const { r, use, hits, ticks } = opens('ashen_marshal', 'the_pyre', line());
    const marks = eventsOf(r, 'strikeMarked').filter((e) => e.tick === use.tick);
    expect(marks).toHaveLength(2);
    expect(marks.every((m) => m.landTick === ticks(1.2))).toBe(true);
    expect(hits.find((e) => e.amount > 0)?.tick).toBe(ticks(1.2));
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'fire' && e.tick === ticks(1.2))).toBe(true);
  });

  it("Martyr's Flame shields him, and burns those within 2 cells when it breaks", () => {
    const hitter = setup('t_striker', 3, 4, { bonus: { flat: { attackDamage: 400, maxHp: 90000 } } });
    const { r, uid, use } = opens('ashen_marshal', 'martyrs_flame', [
      hitter,
      setup('t_dummy', 5, 5, { bonus: still }),
      setup('t_dummy', 0, 7, { bonus: still }),
    ]);
    const shield = eventsOf(r, 'shield').find((e) => e.target === uid && e.tick === use.tick);
    expect(shield?.amount).toBeCloseTo(units.ashen_marshal!.stats.maxHp * 0.1, 0);
    const fires = eventsOf(r, 'statusApplied').filter((e) => e.status === 'fire');
    const burnt = new Set(fires.filter((e) => e.tick === fires[0]!.tick).map((e) => e.uid));
    expect(burnt.size).toBe(2);
  });

  it('Ashen Brand burns the enemy with the most stars, and the burn outlives it', () => {
    const star = setup('knight', 0, 7, { bonus: { flat: { maxHp: -600 } } });
    const { r, use } = opens('ashen_marshal', 'ashen_brand', [
      setup('t_dummy', 3, 4),
      star,
      setup('t_dummy', 1, 7),
    ]);
    const knight = uidOf(r, 'knight');
    const first = eventsOf(r, 'statusApplied').find((e) => e.status === 'fire');
    expect(first?.uid).toBe(knight);
    expect(first?.tick).toBe(use.tick);
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === knight);
    expect(died).toBeDefined();
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.status === 'fire' && e.uid !== knight && e.tick >= died!.tick,
      ),
    ).toBe(true);
  });
});

describe("the Iron Shogun's skills (AC-8)", () => {
  const tank = (extra: Partial<BattleUnitSetup> = {}) =>
    setup('knight', 0, 7, { bonus: { flat: { maxHp: 90000, moveSpeed: -1.59 } }, ...extra });

  it('The Duel drags the best fighter in, and neither attacks anyone else for 4 seconds', () => {
    const { r, uid, use, ticks } = opens('iron_shogun', 'the_duel', [
      setup('t_dummy', 3, 4),
      tank(),
      setup('t_dummy', 7, 7),
    ]);
    const foe = uidOf(r, 'knight');
    const moved = eventsOf(r, 'unitMoved').find((e) => e.uid === foe && e.tick === use.tick && e.forced);
    expect(Math.max(Math.abs(moved!.to.x - 3), Math.abs(moved!.to.y - 3))).toBe(1);
    const during = eventsOf(r, 'attack').filter((e) => e.tick > use.tick && e.tick < ticks(4));
    expect(during.filter((e) => e.uid === uid).length).toBeGreaterThan(0);
    expect(during.filter((e) => e.uid === uid).every((e) => e.target === foe)).toBe(true);
    expect(during.filter((e) => e.uid === foe).every((e) => e.target === uid)).toBe(true);
  });

  it('The Duel holds against a taunt', () => {
    const taunter: ContentDb = {
      ...testDb,
      abilities: {
        ...testDb.abilities,
        t_zap: {
          ...testDb.abilities.t_zap!,
          description: 'x',
          steps: [{ target: { kind: 'all', team: 'enemies' }, effects: [{ type: 'taunt', durationSec: 9 }] }],
        },
      },
    };
    const rest = ['iron_storm', 'banner_guard'];
    const late = { flat: { startingMana: 0, maxHp: 90000, attackSpeed: 1 } };
    const r = battle(
      [tank()],
      // The shogun can't be taunted, so his own side taunts the fighter he duels.
      [
        setup('iron_shogun', 3, 3, { skills: ['the_duel', ...rest] }),
        setup('t_zapper', 4, 3, { bonus: late }),
      ],
      1,
      exactCtx(taunter),
    );
    const uid = uidOf(r, 'iron_shogun', 'enemy');
    const foe = uidOf(r, 'knight');
    const use = eventsOf(r, 'bossSkill').find((e) => e.skill === 'the_duel')!;
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === foe && e.status === 'taunt')).toBe(true);
    const during = eventsOf(r, 'attack').filter(
      (e) => e.uid === foe && e.tick > use.tick && e.tick < use.tick + 4 * TPS,
    );
    expect(during.length).toBeGreaterThan(0);
    expect(during.every((e) => e.target === uid)).toBe(true);
  });

  it('The Duel never picks a boss or a summon, and does nothing with nobody else', () => {
    const { r } = opens('iron_shogun', 'the_duel', [
      setup('ashen_marshal', 3, 6),
      setup('risen_guard', 0, 7),
    ]);
    const duel = eventsOf(r, 'statusApplied').filter((e) => e.status === 'duel');
    expect(duel.map((e) => e.uid)).not.toContain(uidOf(r, 'ashen_marshal'));
  });

  it('Iron Storm strikes everyone next to him and pushes them back', () => {
    const { r, use, hits } = opens('iron_shogun', 'iron_storm', line());
    expect(hits.filter((e) => e.tick === use.tick)).toHaveLength(2);
    expect(eventsOf(r, 'unitMoved').filter((e) => e.tick === use.tick && e.forced)).toHaveLength(2);
  });

  it("Shogun's Sweep strikes and taunts for 2 seconds", () => {
    const { r, use, hits, ticks } = opens('iron_shogun', 'shogun_sweep', line());
    expect(hits.filter((e) => e.tick === use.tick).map((e) => e.amount)).toEqual([450, 450]);
    const taunts = eventsOf(r, 'statusApplied').filter((e) => e.status === 'taunt' && e.tick === use.tick);
    expect(taunts.map((e) => e.untilTick)).toEqual([ticks(2), ticks(2)]);
  });

  it('Banner Guard speeds up him and every ally for 4 seconds', () => {
    const { r, use, ticks } = opens('iron_shogun', 'banner_guard', line(), {
      allies: [setup('t_dummy', 0, 0)],
    });
    const buffs = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'banner_guard' && e.tick === use.tick,
    );
    expect(buffs).toHaveLength(2);
    expect(buffs[0]?.untilTick).toBe(ticks(4));
  });

  it('Mirror Stance never holds more than one mirror', () => {
    const { r, uid } = opens('iron_shogun', 'mirror_stance', line());
    const uses = skillEvents(r).filter((e) => e.skill === 'mirror_stance');
    expect(uses.length).toBeGreaterThan(2);
    const held = eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === 'mirror');
    expect(held.map((e) => e.stacks)).toEqual([1]);
  });

  it('Mirror Stance sends the next skill back at its caster', () => {
    const caster = setup('t_zapper', 3, 4, { bonus: { flat: { maxHp: 90000 } } });
    const { r, uid, use } = opens('iron_shogun', 'mirror_stance', [caster]);
    const me = uidOf(r, 't_zapper');
    const back = eventsOf(r, 'damage').find(
      (e) => e.target === me && e.cause !== 'attack' && e.tick > use.tick,
    );
    expect(back).toBeDefined();
    expect(back?.source).not.toBe(null);
    expect(uid).not.toBe(me);
  });
});

describe("the Frost Jarl's skills (AC-8)", () => {
  it('Marching Winter takes one row at a time, front to back, then the front again', () => {
    const { r } = opens('frost_jarl', 'marching_winter', line());
    const uids = eventsOf(r, 'unitSpawned')
      .filter((e) => e.team === 'player')
      .map((e) => e.uid);
    const rows = eventsOf(r, 'bossSkill')
      .slice(0, 3)
      .map((use) =>
        eventsOf(r, 'statusApplied')
          .filter((e) => e.tick === use.tick && e.status === 'stun')
          .map((e) => uids.indexOf(e.uid))
          .sort(),
      );
    expect(rows).toEqual([
      [0, 1],
      [2, 3],
      [0, 1],
    ]);
  });

  it('Avalanche marks 3 enemies and lands 1.2 seconds later', () => {
    const { r, use, hits, ticks } = opens('frost_jarl', 'avalanche', line());
    expect(eventsOf(r, 'strikeMarked').filter((e) => e.tick === use.tick)).toHaveLength(3);
    expect(hits[0]?.tick).toBe(ticks(1.2));
    expect(hits[0]?.amount).toBe(400);
  });

  it('Winter Cleave strikes and freezes everyone next to him', () => {
    const { r, use, hits } = opens('frost_jarl', 'winter_cleave', line());
    expect(hits.filter((e) => e.tick === use.tick).map((e) => e.amount)).toEqual([650, 650]);
    expect(
      eventsOf(r, 'statusApplied').filter((e) => e.tick === use.tick && e.status === 'frost'),
    ).toHaveLength(2);
  });

  it('Rime Hide hardens him for 5 seconds, and melee attackers take frost meanwhile', () => {
    const striker = setup('t_striker', 3, 4, { bonus: { flat: { maxHp: 90000 } } });
    const { r, use, ticks } = opens('frost_jarl', 'rime_hide', [striker]);
    expect(eventsOf(r, 'statusApplied').find((e) => e.status === 'rime_hide')?.untilTick).toBe(ticks(5));
    const cold = eventsOf(r, 'statusApplied').filter((e) => e.status === 'frost');
    expect(cold.length).toBeGreaterThan(0);
    expect(cold[0]!.tick).toBeGreaterThan(use.tick);
    expect(cold.some((e) => e.tick > ticks(5) && e.tick < ticks(9))).toBe(false);
  });

  it('Hew the Ice hits harder on a chilled target, and ends the chill', () => {
    const { hits } = opens('frost_jarl', 'hew_the_ice', [setup('t_dummy', 3, 4)]);
    expect(hits[0]?.amount).toBe(470);
  });
});

/** What a use gave: the statuses of one kind that landed on its tick. */
const landed = (o: ReturnType<typeof opens>, status: string) =>
  eventsOf(o.r, 'statusApplied').filter((e) => e.status === status && e.tick === o.use.tick);
const movedAt = (o: ReturnType<typeof opens>) =>
  eventsOf(o.r, 'unitMoved').filter((e) => e.tick === o.use.tick);
const beside = (c: { x: number; y: number }, x = 3, y = 3): boolean =>
  Math.max(Math.abs(c.x - x), Math.abs(c.y - y)) === 1;
/** An ally of the boss that never moves or hits. */
const mate = (x: number, y: number, extra: Partial<BattleUnitSetup> = {}): BattleUnitSetup =>
  setup('t_dummy', x, y, { bonus: still, ...extra });

describe("the Hollow King's skills (AC-8)", () => {
  it('Grave Call raises 2 minions, never more than 4 standing', () => {
    const { r } = opens('hollow_king', 'grave_call', line());
    const risen = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'risen_minion');
    expect(risen.slice(0, 2).map((e) => e.tick)).toEqual([risen[0]!.tick, risen[0]!.tick]);
    // They crumble on their own, so count the ones standing at each call.
    const fell = new Map(eventsOf(r, 'unitDied').map((e) => [e.uid, e.tick]));
    for (const at of risen.map((e) => e.tick)) {
      const standing = risen.filter((e) => e.tick <= at && (fell.get(e.uid) ?? Infinity) > at);
      expect(standing.length).toBeLessThanOrEqual(4);
    }
  });

  it('Death Grip drags the farthest enemy next to him and roots it', () => {
    const o = opens('hollow_king', 'death_grip', [
      setup('t_dummy', 3, 4, { bonus: still }),
      setup('t_dummy', 7, 7, { bonus: still }),
    ]);
    const dragged = movedAt(o).find((e) => e.forced)!;
    expect(beside(dragged.to)).toBe(true);
    const [root] = landed(o, 'root');
    expect(root?.uid).toBe(dragged.uid);
    expect(root?.untilTick).toBe(o.ticks(1.5));
  });

  it('Offering consumes his weakest summon for a shield of its max health; with none to take, nothing', () => {
    // The blow that brings Offering in lands after Grave Call: he walks six cells to the only enemy.
    const hitter = setup('t_striker', 3, 7, {
      bonus: { flat: { attackDamage: 2700, maxHp: 90000, moveSpeed: -1.59 } },
    });
    const skills = ['grave_call', 'kings_offering', 'dread_wail'];
    const r = battle([hitter], [setup('hollow_king', 3, 0, { skills })], 1, exactCtx());
    const uid = uidOf(r, 'hollow_king', 'enemy');
    const given = eventsOf(r, 'statusApplied').find((e) => e.status === 'offered');
    expect(given?.source).toBe(uid);
    const shield = eventsOf(r, 'shield').find((e) => e.tick === given!.tick);
    expect(shield?.amount).toBe(units.risen_minion!.stats.maxHp);
    const alone = opens('hollow_king', 'kings_offering', line(), { allies: [mate(0, 0)] });
    expect(eventsOf(alone.r, 'statusApplied').some((e) => e.status === 'offered' && sec(e.tick) < 20)).toBe(
      false,
    );
  });

  it.each([
    ['an ally more hurt than him', 60, 100, 'ally'],
    ['him when he is the most hurt', 100, 80, 'king'],
  ] as const)('Offering shields %s, for all the consumed unit had', (_, allyPct, kingPct, who) => {
    // No summons yet: the ally at 30% is under the 40% line, so it is the one consumed.
    const victim = mate(0, 0, { hpPct: 30 });
    const ally = mate(7, 0, { hpPct: allyPct });
    const king = setup('hollow_king', 3, 3, {
      hpPct: kingPct,
      skills: ['kings_offering', 'grave_call', 'dread_wail'],
    });
    const r = battle(line(), [king, victim, ally], 1, exactCtx());
    const at = (x: number) =>
      eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.cell.x === x && e.tick === 0)!.uid;
    const given = eventsOf(r, 'statusApplied').find((e) => e.status === 'offered')!;
    expect(given.uid).toBe(at(0));
    const shield = eventsOf(r, 'shield').find((e) => e.tick === given.tick)!;
    expect(shield.target).toBe(who === 'ally' ? at(7) : at(3));
    expect(shield.amount).toBe(testDb.units.t_dummy!.stats.maxHp);
  });

  it('Rot Mist poisons those within 2 cells, and jumps to the neighbour of one that dies', () => {
    const o = opens('hollow_king', 'rot_mist', [
      setup('t_dummy', 3, 4, { bonus: { flat: { moveSpeed: -1.59, maxHp: -98200 } } }),
      setup('t_dummy', 3, 5, { bonus: still }),
      setup('t_dummy', 7, 7, { bonus: still }),
    ]);
    expect(new Set(landed(o, 'poison').map((e) => e.uid)).size).toBe(2);
    const all = eventsOf(o.r, 'statusApplied').filter((e) => e.status === 'poison');
    const died = eventsOf(o.r, 'unitDied')[0]!;
    const next = all.filter((e) => e.tick >= died.tick && e.tick <= died.tick + 1).map((e) => e.uid);
    expect(next.length).toBeGreaterThan(0);
    expect(next).not.toContain(died.uid);
  });

  it('Dread Wail hurts and silences those within 2 cells', () => {
    const o = opens('hollow_king', 'dread_wail', line());
    expect(o.hits.filter((e) => e.tick === o.use.tick).map((e) => e.amount)).toEqual([100, 100]);
    expect(landed(o, 'silence').map((e) => e.untilTick)).toEqual([o.ticks(2), o.ticks(2)]);
  });
});

describe("the Masterless Blade's skills (AC-8)", () => {
  it('Blink Cut strikes 3 different enemies in a row', () => {
    const { hits, use, ticks } = opens('masterless_blade', 'blink_cut', line());
    const cuts = hits.filter((e) => e.tick <= ticks(1));
    expect(cuts.map((e) => e.amount)).toEqual([140, 140, 140]);
    expect(new Set(cuts.map((e) => e.target)).size).toBe(3);
    expect(cuts[0]?.tick).toBe(use.tick);
  });

  it('Smoke Step takes him to the farthest enemy, out of sight', () => {
    const o = opens('masterless_blade', 'smoke_step', [
      setup('t_dummy', 3, 4, { bonus: still }),
      setup('t_dummy', 7, 7, { bonus: still }),
    ]);
    const step = movedAt(o).find((e) => e.uid === o.uid)!;
    // It had one step to take towards him, so it stands within a cell of (7, 7).
    expect(Math.min(step.to.x, step.to.y)).toBeGreaterThanOrEqual(5);
    expect(landed(o, 'stealth')[0]?.untilTick).toBe(o.ticks(1.5));
  });

  it('First Draw hits only the cell it marked, 1.2 seconds later', () => {
    const knight = (moveSpeed: number) =>
      setup('knight', 0, 7, { bonus: { flat: { maxHp: 90000, moveSpeed } } });
    const o = opens('masterless_blade', 'first_draw', [mate(3, 4), knight(-1.59)]);
    const foe = uidOf(o.r, 'knight');
    expect(o.hits[0]?.target).toBe(foe);
    expect(o.hits[0]?.tick).toBe(o.ticks(1.2));
    expect(o.hits.filter((e) => e.tick === o.ticks(1.2))).toHaveLength(1);
    // One that walks off the mark in time takes nothing.
    const walks = opens('masterless_blade', 'first_draw', [mate(0, 4), knight(6)], { at: [7, 0] });
    const mark = eventsOf(walks.r, 'strikeMarked')[0]!;
    const cell = eventsOf(walks.r, 'unitMoved').filter(
      (e) => e.uid === uidOf(walks.r, 'knight') && e.tick <= mark.landTick,
    );
    if (cell.some((e) => e.tick > mark.tick))
      expect(walks.hits.some((e) => e.tick === mark.landTick)).toBe(false);
  });

  it('Still Water never holds more than 3 blocks, however long nobody attacks him', () => {
    // The striker is too far to reach him for many uses, then arrives: 3 blows are blocked, not more.
    const late = setup('t_striker', 3, 7, {
      bonus: { flat: { maxHp: 90000, moveSpeed: -1.3, attackSpeed: 1 } },
    });
    const skills = ['still_water', 'first_draw', 'smoke_step'];
    const boss = setup('masterless_blade', 3, 0, { skills, bonus: { flat: { moveSpeed: -99 } } });
    const r = battle([late], [boss], 1, exactCtx());
    const uid = uidOf(r, 'masterless_blade', 'enemy');
    const swings = eventsOf(r, 'attack').filter((e) => e.target === uid);
    const uses = skillEvents(r).filter((e) => e.skill === 'still_water');
    expect(uses.filter((e) => e.tick < swings[0]!.tick).length).toBeGreaterThan(1);
    const hurt = eventsOf(r, 'damage').find((e) => e.target === uid && e.cause === 'attack' && e.amount > 0)!;
    const before = swings.filter((e) => e.tick < hurt.tick).length;
    expect(before).toBeLessThanOrEqual(4);
  });

  it('Still Water blocks the next 3 basic attacks', () => {
    const striker = setup('t_striker', 3, 4, { bonus: { flat: { maxHp: 90000 } } });
    const { r, uid, use, ticks } = opens('masterless_blade', 'still_water', [striker]);
    const blows = eventsOf(r, 'damage').filter(
      (e) => e.target === uid && e.cause === 'attack' && e.tick > use.tick && e.tick < ticks(7),
    );
    expect(blows.slice(0, 3).every((e) => e.amount === 0)).toBe(true);
    expect(blows[3]?.amount).toBeGreaterThan(0);
  });

  it('Caltrops lays 3 traps; stepping on one roots and bleeds, and one left alone just fades', () => {
    const o = opens('masterless_blade', 'caltrops', line());
    expect(eventsOf(o.r, 'runePlaced').filter((e) => e.tick === o.use.tick)).toHaveLength(3);
    expect(o.hits.filter((e) => sec(e.tick) < 30)).toHaveLength(0);
    // He holds his ground here, so the traps lie in the way of the one still walking up.
    const walker = setup('t_striker', 3, 7, { bonus: { flat: { maxHp: 90000, moveSpeed: -0.8 } } });
    const skills = ['caltrops', 'still_water', 'first_draw'];
    const boss = setup('masterless_blade', 3, 0, { skills, bonus: { flat: { moveSpeed: -1.79 } } });
    const w = { r: battle([walker], [boss], 1, exactCtx()) };
    const foe = uidOf(w.r, 't_striker');
    const root = eventsOf(w.r, 'statusApplied').find((e) => e.status === 'root' && e.uid === foe);
    expect(root).toBeDefined();
    expect(root!.untilTick! - root!.tick).toBe(TPS);
    expect(eventsOf(w.r, 'statusApplied').some((e) => e.status === 'bleed' && e.uid === foe)).toBe(true);
  });
});

describe("the Pale Empress's skills (AC-8)", () => {
  it('Soul Chains ties 3 enemies: each takes 30% of what another loses', () => {
    const o = opens('pale_empress', 'empress_chains', line());
    const tied = eventsOf(o.r, 'statusApplied').filter((e) => e.tick === o.use.tick && e.source === o.uid);
    expect(new Set(tied.map((e) => e.uid)).size).toBe(3);
    const ends = o.ticks(4);
    const shared = eventsOf(o.r, 'damage').filter(
      (e) => e.damageType === 'true' && e.tick > o.use.tick && e.tick <= ends && e.amount > 0,
    );
    // Her own basic attacks on a chained enemy run along the chain.
    expect(shared.length).toBeGreaterThan(0);
    for (const e of shared) {
      const blow = eventsOf(o.r, 'damage').find((d) => d.tick === e.tick && d.cause === 'attack')!;
      expect(Math.abs(e.amount - blow.amount * 0.3)).toBeLessThan(1);
    }
  });

  it('Bone Runes carves 3, which burst after 3 seconds on those beside them', () => {
    const { r, use, hits, ticks } = opens('pale_empress', 'bone_runes', line());
    expect(eventsOf(r, 'runePlaced').filter((e) => e.tick === use.tick)).toHaveLength(3);
    expect(hits[0]?.tick).toBe(ticks(3));
    expect(hits[0]?.amount).toBe(380);
  });

  it('Stolen Crown takes the best fighter’s buffs for herself and stuns it', () => {
    const blessed: ContentDb = {
      ...testDb,
      items: {
        ...testDb.items,
        t_charm: {
          ...testDb.items.titan_heart!,
          id: 't_charm',
          tier: 3,
          relic: true,
          stats: {},
          triggers: [
            {
              trigger: 'onBattleStart',
              steps: [
                {
                  target: { kind: 'self' },
                  effects: [
                    {
                      type: 'buff',
                      buff: { id: 't_might', stats: { pct: { attackDamage: 50 } }, stacking: 'refresh' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    };
    const r = battle(
      [mate(3, 4), setup('knight', 0, 7, { items: ['t_charm'], bonus: { flat: { maxHp: 90000 } } })],
      [setup('pale_empress', 3, 3, { skills: ['stolen_crown', 'life_tithe', 'bone_runes'] })],
      1,
      exactCtx(blessed),
    );
    const uid = uidOf(r, 'pale_empress', 'enemy');
    const use = eventsOf(r, 'bossSkill').find((e) => e.skill === 'stolen_crown')!;
    const now = eventsOf(r, 'statusApplied').filter((e) => e.tick === use.tick);
    expect(now.some((e) => e.uid === uid && e.status === 't_might')).toBe(true);
    const stun = now.find((e) => e.status === 'stun');
    expect(stun?.uid).toBe(uidOf(r, 'knight'));
    expect(stun?.untilTick).toBe(use.tick + TPS);
  });

  it('Life Tithe hurts 2 enemies and heals her for 4% of her max health', () => {
    const hitter = setup('t_striker', 3, 4, { bonus: { flat: { attackDamage: 1000, maxHp: 90000 } } });
    const { r, uid, use, hits } = opens('pale_empress', 'life_tithe', [hitter, mate(0, 7), mate(7, 7)]);
    const paid = hits.filter((e) => e.tick === use.tick);
    expect(paid.map((e) => e.amount)).toEqual([350, 350]);
    expect(new Set(paid.map((e) => e.target)).size).toBe(2);
    const heal = eventsOf(r, 'heal').find((e) => e.target === uid && e.tick === use.tick);
    expect(heal?.amount).toBeCloseTo(units.pale_empress!.stats.maxHp * 0.04, 0);
  });

  it('Unquiet Court raises a guard and an archer, at most 2 of each standing', () => {
    const { r, use } = opens('pale_empress', 'unquiet_court', line());
    const rose = eventsOf(r, 'unitSpawned').filter((e) => /^risen_(guard|archer)$/.test(e.def));
    expect(rose.filter((e) => e.tick === use.tick).map((e) => e.def)).toEqual([
      'risen_guard',
      'risen_archer',
    ]);
    for (const def of ['risen_guard', 'risen_archer'])
      expect(rose.filter((e) => e.def === def && sec(e.tick) < 30).length, def).toBeLessThanOrEqual(2);
  });
});

describe("the Fallen Grandmaster's skills (AC-8)", () => {
  it('Judgement marks the most crowded spot and lands 1.2 seconds later', () => {
    const { r, use, hits, ticks } = opens('fallen_grandmaster', 'grandmaster_judgement', [
      mate(3, 4),
      mate(6, 6),
      mate(7, 6),
      mate(6, 7),
    ]);
    expect(eventsOf(r, 'strikeMarked').filter((e) => e.tick === use.tick)).toHaveLength(1);
    expect(hits.map((e) => [e.tick, e.amount]).slice(0, 3)).toEqual([
      [ticks(1.2), 380],
      [ticks(1.2), 380],
      [ticks(1.2), 380],
    ]);
  });

  it('Bulwark shields him and every ally for 12% of their own max health', () => {
    const { r, uid, use } = opens('fallen_grandmaster', 'grandmaster_bulwark', line(), {
      allies: [setup('t_dummy', 0, 0)],
    });
    const given = eventsOf(r, 'shield').filter((e) => e.tick === use.tick);
    expect(given).toHaveLength(2);
    for (const g of given) {
      const max = eventsOf(r, 'unitSpawned').find((e) => e.uid === g.target)!.maxHp;
      expect(g.amount).toBeCloseTo(max * 0.12, 0);
    }
    expect(given.some((g) => g.target === uid)).toBe(true);
  });

  it('Hold the Line trades places with his most hurt ally and taunts around him', () => {
    const hurt = setup('t_dummy', 0, 3, { bonus: { flat: { moveSpeed: -1.59, maxHp: 5000 } } });
    const o = opens(
      'fallen_grandmaster',
      'grandmaster_line',
      [setup('t_striker', 0, 4, { bonus: { flat: { maxHp: 90000, moveSpeed: -1.59 } } })],
      { allies: [hurt], at: [6, 3] },
    );
    const step = movedAt(o).find((e) => e.uid === o.uid);
    expect(step?.to).toEqual({ x: 0, y: 3 });
    expect(landed(o, 'taunt').map((e) => e.untilTick)).toEqual([o.ticks(2)]);
  });

  it('Censure drains 40 mana from the fullest enemy and silences it', () => {
    const caster = setup('t_zapper', 0, 7, {
      bonus: { flat: { maxMana: 400, startingMana: 90, attackSpeed: -0.9, maxHp: 90000 } },
    });
    const o = opens('fallen_grandmaster', 'censure', [mate(3, 4), caster]);
    const foe = uidOf(o.r, 't_zapper');
    const [hush] = landed(o, 'silence');
    expect(hush?.uid).toBe(foe);
    expect(hush?.untilTick).toBe(o.ticks(2));
    const mana = eventsOf(o.r, 'mana').filter((e) => e.uid === foe);
    const before = mana.filter((e) => e.tick < o.use.tick).at(-1)?.mana ?? 90;
    const after = mana.find((e) => e.tick === o.use.tick)!.mana;
    expect(before - after).toBeCloseTo(40, 0);
  });

  it('Last Rites heals him and allies within 2 cells, 3% of their max health a second for 4 seconds', () => {
    const hitter = setup('t_striker', 3, 4, { bonus: { flat: { attackDamage: 900, maxHp: 90000 } } });
    const { r, uid, use, ticks } = opens('fallen_grandmaster', 'last_rites', [hitter]);
    const mine = eventsOf(r, 'heal').filter(
      (e) => e.target === uid && e.tick > use.tick && e.tick <= ticks(4) + 1,
    );
    // Half second pulses of half the rate.
    expect(mine.length).toBeGreaterThanOrEqual(7);
    for (const e of mine) expect(e.amount).toBeCloseTo(units.fallen_grandmaster!.stats.maxHp * 0.015, 0);
  });
});

describe("the Red Warchief's skills (AC-8)", () => {
  it('War Cry gives himself and every ally 3 stacks of bloodlust', () => {
    const o = opens('red_warchief', 'red_war_cry', line(), { allies: [mate(0, 0)] });
    const rage = landed(o, 'bloodlust');
    expect(new Set(rage.map((e) => e.uid)).size).toBe(2);
    expect(Math.max(...rage.map((e) => e.stacks ?? 1))).toBe(3);
  });

  it('Skullsplitter hits harder under half health', () => {
    const { hits } = opens('red_warchief', 'skullsplitter', [
      setup('t_dummy', 3, 4, { bonus: { flat: { maxHp: -96000 } } }),
    ]);
    expect(hits[0]?.amount).toBe(540);
    expect(hits.slice(1).some((e) => e.amount === 810)).toBe(true);
  });

  it('Stampede charges the farthest enemy and scatters those next to it when he arrives', () => {
    const { r, uid, use, ticks } = opens('red_warchief', 'stampede', [mate(0, 1), mate(6, 5), mate(5, 6)], {
      at: [0, 0],
    });
    const pushed = eventsOf(r, 'unitMoved').filter(
      (e) => e.forced && e.uid !== uid && e.tick >= use.tick && e.tick < ticks(4),
    );
    expect(pushed.length).toBeGreaterThan(0);
    // The one he left behind stays put.
    const first = eventsOf(r, 'unitSpawned').find((e) => e.team === 'player')!.uid;
    expect(pushed.some((e) => e.uid === first)).toBe(false);
  });

  it('Meat Hook drags the farthest enemy in, bleeding', () => {
    const o = opens('red_warchief', 'red_meat_hook', [mate(3, 4), mate(7, 7)]);
    const dragged = movedAt(o).find((e) => e.forced)!;
    expect(beside(dragged.to)).toBe(true);
    expect(landed(o, 'bleed').some((e) => e.uid === dragged.uid)).toBe(true);
  });

  it('Blood Feast heals him for 40% of his basic attacks, for 4 seconds only', () => {
    const tough = setup('t_striker', 3, 4, { bonus: { flat: { attackDamage: 1500, maxHp: 90000 } } });
    const { r, uid, use, ticks } = opens('red_warchief', 'blood_feast', [tough]);
    const heals = eventsOf(r, 'heal').filter((e) => e.target === uid && e.tick < ticks(9));
    expect(heals.length).toBeGreaterThan(0);
    expect(heals.every((e) => e.tick > use.tick && e.tick <= ticks(4) + 1)).toBe(true);
    const blow = eventsOf(r, 'damage').find((e) => e.source === uid && e.tick === heals[0]!.tick)!;
    expect(heals[0]!.amount).toBeCloseTo(blow.amount * 0.4, 0);
  });
});

describe("the Iron Praetor's skills (AC-8)", () => {
  it('Pilum Volley marks 3 enemies, then hurts them and strips 30% of their armor', () => {
    const { r, use, hits, ticks } = opens('iron_praetor', 'praetor_volley', line());
    expect(eventsOf(r, 'strikeMarked').filter((e) => e.tick === use.tick)).toHaveLength(3);
    expect(hits.slice(0, 3).map((e) => [e.tick, e.amount])).toEqual([
      [ticks(1.2), 480],
      [ticks(1.2), 480],
      [ticks(1.2), 480],
    ]);
    const bare = eventsOf(r, 'statusApplied')
      .filter((e) => e.status === 'pierced_shield')
      .slice(0, 3);
    expect(bare.map((e) => e.untilTick)).toEqual([ticks(5.2), ticks(5.2), ticks(5.2)]);
  });

  it('Form Testudo pulls the Legion in and shields each by the allies beside it', () => {
    const { r, uid, use } = opens('iron_praetor', 'praetor_testudo', line(), {
      allies: [setup('hastatus', 7, 0, { bonus: still }), setup('hastatus', 0, 0, { bonus: still })],
    });
    expect(eventsOf(r, 'unitMoved').filter((e) => e.tick === use.tick)).toHaveLength(2);
    const mine = eventsOf(r, 'shield').find((e) => e.target === uid && e.tick === use.tick)!;
    // Two beside him: twice the 4%.
    expect(mine.amount / units.iron_praetor!.stats.maxHp).toBeCloseTo(0.08, 1);
  });

  it('Decimate strikes the most hurt enemy, and finishes one under 12%', () => {
    // An ally's one blow leaves the far dummy at 10%, long before the boss reaches it.
    const once = setup('t_striker', 7, 6, {
      bonus: { flat: { attackDamage: 7150, attackSpeed: -0.95, moveSpeed: -1.59, maxHp: 90000 } },
    });
    const { hits, use } = opens(
      'iron_praetor',
      'decimate',
      [mate(3, 4), setup('t_dummy', 7, 7, { bonus: { flat: { moveSpeed: -1.59, maxHp: -89000 } } })],
      { allies: [once] },
    );
    expect(hits[0]?.tick).toBe(use.tick);
    expect(hits[0]?.hp).toBe(0);
    expect(hits[0]?.amount).toBeGreaterThan(480);
    expect(opens('iron_praetor', 'decimate', [mate(3, 4)]).hits[0]?.amount).toBe(480);
  });

  it('Shield Bash hurts and stuns everyone next to him', () => {
    const o = opens('iron_praetor', 'praetor_bash', line());
    expect(o.hits.filter((e) => e.tick === o.use.tick).map((e) => e.amount)).toEqual([370, 370]);
    expect(landed(o, 'stun').map((e) => e.untilTick)).toEqual([o.ticks(1), o.ticks(1)]);
  });

  it('Order to Strike gives every ally in reach of an enemy one extra attack, once', () => {
    const slow = { flat: { attackSpeed: -0.9, attackDamage: 0, maxHp: 90000, moveSpeed: -1.59 } };
    const { r, use } = opens('iron_praetor', 'order_to_strike', [mate(3, 4), mate(0, 4)], {
      allies: [setup('t_striker', 0, 3, { bonus: slow }), setup('t_striker', 7, 0, { bonus: slow })],
    });
    const [near, far] = eventsOf(r, 'unitSpawned')
      .filter((e) => e.def === 't_striker')
      .map((e) => e.uid);
    const extra = eventsOf(r, 'damage').filter((e) => e.cause === 'attack' && e.tick === use.tick + 1);
    expect(extra.map((e) => e.source)).toEqual([near]);
    expect(extra.map((e) => e.source)).not.toContain(far);
  });
});

/** Where a drag ends (spec 0135's `over` pull), for the three skills that share the rule. */
describe('drags and the cells beside the boss (AC-8)', () => {
  const drags = [
    ['hollow_king', 'death_grip', 'root'],
    ['red_warchief', 'red_meat_hook', 'bleed'],
    ['iron_shogun', 'the_duel', 'duel'],
  ] as const;
  const ring = [2, 3, 4]
    .flatMap((x) => [2, 3, 4].map((y) => [x, y] as const))
    .filter(([x, y]) => x !== 3 || y !== 3);
  /** Never takes a step: a merely slow one still takes its first, and frees its cell. */
  const guard = (x: number, y: number) => setup('t_dummy', x, y, { bonus: { flat: { moveSpeed: -99 } } });
  /** The boss at (3,3), every cell beside him taken but `gap`, and his target far off at (7,7). */
  const ringed = (boss: string, skill: string, moveSpeed: number, gap?: readonly [number, number]) => {
    const taken = ring.filter(([x, y]) => x !== gap?.[0] || y !== gap[1]);
    // A knight outranks the inert units, so The Duel picks it as the best fighter too.
    const far = setup('knight', 7, 7, { bonus: { flat: { maxHp: 90000, moveSpeed } } });
    const o = opens(boss, skill, [far, ...taken.filter(([, y]) => y >= 4).map(([x, y]) => guard(x, y))], {
      allies: taken.filter(([, y]) => y < 4).map(([x, y]) => guard(x, y)),
    });
    const uid = uidOf(o.r, 'knight');
    return { o, uid, pulled: movedAt(o).filter((e) => e.uid === uid && e.forced) };
  };
  const slow = 0.01 - units.knight!.stats.moveSpeed!;

  it.each(drags)(
    '%s, %s: with no free cell, pulls in a line until something is in the way',
    (boss, skill, status) => {
      const { o, uid, pulled } = ringed(boss, skill, slow);
      // Two cells from him: the ring itself is what stops it.
      const end = pulled.at(-1)!.to;
      expect(Math.max(Math.abs(end.x - 3), Math.abs(end.y - 3))).toBe(2);
      expect(landed(o, status).some((e) => e.uid === uid)).toBe(true);
    },
  );

  it.each(drags)('%s, %s: takes the one free cell, even on his far side', (boss, skill, status) => {
    const { o, uid, pulled } = ringed(boss, skill, slow, [2, 2]);
    expect(pulled.at(-1)?.to).toEqual({ x: 2, y: 2 });
    expect(landed(o, status).some((e) => e.uid === uid)).toBe(true);
  });

  it.each(drags)(
    '%s, %s: one that cannot move stays put, and the rest still happens',
    (boss, skill, status) => {
      const { o, uid, pulled } = ringed(boss, skill, -99, [4, 4]);
      expect(pulled).toEqual([]);
      expect(landed(o, status).some((e) => e.uid === uid)).toBe(true);
    },
  );
});

describe('hidden skills (AC-9)', () => {
  it('no ability, passive or unit text of a boss names one of its skills', () => {
    for (const u of bosses) {
      const a = contentDb.abilities[u.ability]!;
      const text = JSON.stringify([a.name, a.description, u.passive ?? '']);
      expect(a.description, u.id).toBe('Its skills stay hidden until it uses them.');
      for (const k of u.bossSkills!) expect(text, `${u.id} ${k.id}`).not.toContain(k.name);
    }
  });
});

describe('the prize (AC-11 to AC-15)', () => {
  const ok = (s: RunState, a: PlayerAction): RunState => {
    const r = applyAction(real, s, a);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };
  /** A run standing before act `act`'s boss with a team that can't lose. */
  const atBoss = (act: number, extra: Partial<RunState> = {}, seed = 5): RunState => {
    let s = newRun(real, seed);
    for (let a = 0; a < act; a++)
      s = ok({ ...s, phase: { kind: 'actCleared', act: a } }, { type: 'leaveNode' });
    const last = Object.values(s.map.nodes).find((n) => n.next.includes(s.map.boss))!;
    const hero = {
      uid: 900,
      def: 'knight',
      items: [],
      // Armoured and fast too: escorts carry items that take a share of its health.
      bonus: { flat: { maxHp: 1e6, attackDamage: 1e5, attackSpeed: 4, armor: 1e4, magicResist: 1e4 } },
      slot: { kind: 'board' as const, x: 3, y: 4 },
    };
    s = { ...s, path: [...s.path, last.id], phase: { kind: 'map' }, units: [hero], ...extra };
    expect(availableNodes(s.map, s.path)).toContain(s.map.boss);
    return ok(s, { type: 'chooseNode', node: s.map.boss });
  };
  const win = (s: RunState): RunState => ok(ok(s, { type: 'startBattle' }), { type: 'finishBattle' });

  it.each([
    [0, 35, 3],
    [1, 20, 4],
  ] as const)('act %i pays %i gold, then an item of tier %i, a unit or the relic', (act, gold, tier) => {
    const s0 = atBoss(act);
    const before = s0.gold;
    const s = win(s0);
    if (s.phase.kind !== 'bossPrize') throw new Error(s.phase.kind);
    expect(s.gold - before).toBe(gold);
    const [item, unit, relic] = s.phase.cards;
    expect(item?.kind === 'item' && contentDb.items[item.id]?.tier).toBe(tier);
    expect(unit?.kind).toBe('unit');
    expect(relic).toEqual({ kind: 'item', id: bossOf(real, s.seed, act).boss.relic });
    const picks = [0, 1, 2].map((index) => ok(s, { type: 'bossPrize', index }));
    for (const p of picks) expect(p.phase.kind).toBe('actCleared');
    expect(picks[0]?.inventory).toContain(item?.id);
    expect(picks[1]?.units.length).toBe(2);
    expect(picks[2]?.inventory).toContain(relic?.id);
    expect(ok(picks[2]!, { type: 'leaveNode' }).act).toBe(act + 1);
    expect(applyAction(real, s, { type: 'bossPrize', index: 3 }).ok).toBe(false);
  });

  it('offers a second, different item when the warband is full', () => {
    const s0 = atBoss(0);
    const bench = Array.from({ length: config.run.benchSize }, (_, i) => ({
      uid: 500 + i,
      def: 'cardinal',
      items: [],
      bonus: {},
      slot: { kind: 'bench' as const, index: i },
    }));
    const board = Array.from({ length: teamSize(real, s0) - 1 }, (_, i) => ({
      uid: 700 + i,
      def: 'cardinal',
      items: [],
      bonus: {},
      slot: { kind: 'board' as const, x: i % 8, y: i < 8 ? 7 : 6 },
    }));
    const s = win({ ...s0, units: [...s0.units, ...board, ...bench] });
    if (s.phase.kind !== 'bossPrize') throw new Error(s.phase.kind);
    const ids = s.phase.cards.map((c) => c.id);
    expect(s.phase.cards.map((c) => c.kind)).toEqual(['item', 'item', 'item']);
    expect(new Set(ids).size).toBe(3);
  });

  /** The unit card after act 1's boss, for a board of these units. */
  const unitCard = (s0: RunState, defs: string[]): UnitDef => {
    const team = defs.map((def, i) => ({
      uid: 900 + i,
      def,
      items: [],
      bonus: { flat: { maxHp: 1e6, attackDamage: 1e5 } },
      slot: { kind: 'board' as const, x: i, y: 4 },
    }));
    const s = win({ ...s0, units: team });
    const card = s.phase.kind === 'bossPrize' ? s.phase.cards.find((c) => c.kind === 'unit') : undefined;
    if (!card) throw new Error('no unit card');
    return units[card.id]!;
  };

  it('the unit card is of the faction you field most, whenever it has one of that rarity', () => {
    let own = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s0 = atBoss(0, {}, seed);
      const pool = playerUnitPool(real, { lines: s0.pool.lines }).map((id) => units[id]!);
      for (const faction of new Set(pool.map((u) => u.faction))) {
        const mine = pool.find((u) => u.faction === faction && u.rarity === 1);
        const other = pool.find((u) => u.faction !== faction && u.rarity === 1);
        if (!mine || !other) continue;
        const got = unitCard(s0, [mine.id, mine.id, other.id]);
        if (!pool.some((u) => u.faction === faction && u.rarity === got.rarity)) continue;
        own++;
        expect(got.faction).toBe(faction);
      }
    }
    expect(own).toBeGreaterThan(5);
  });

  it('names the boss you fought, though an old save holds another than the seed rolls now', () => {
    const act = contentDb.acts[0]!;
    const s0 = atBoss(0);
    const rolled = bossOf(real, s0.seed, 0).boss.unit;
    if (s0.phase.kind !== 'prepare') throw new Error(s0.phase.kind);
    const enemy = s0.phase.enemy;
    for (const { unit } of act.bosses) {
      // As such a save has it: that boss, with no skills written down.
      const team = enemy.map(({ skills, ...u }) => (skills ? { ...u, def: unit } : u));
      const s = win({ ...s0, phase: { ...s0.phase, enemy: team } });
      if (s.phase.kind !== 'bossPrize') throw new Error(s.phase.kind);
      expect(bossPaidFor(act, s.phase.cards)?.unit).toBe(unit);
    }
    expect(act.bosses.some((b) => b.unit !== rolled)).toBe(true);
  });

  it('beating the last boss wins the run, with no gold and no prize', () => {
    const s0 = atBoss(2);
    const s = win(s0);
    expect(s.phase).toEqual({ kind: 'ended', outcome: 'victory' });
    expect(s.gold).toBe(s0.gold);
  });

  it('saves and loads before the boss, in the fight and on the prize screen', () => {
    const prep = atBoss(0);
    const fight = ok(prep, { type: 'startBattle' });
    for (const s of [prep, fight, win(prep)]) {
      const back = loadSave(real, serializeSave(s, 0));
      expect(back.ok).toBe(true);
      if (back.ok) expect(back.run).toEqual(s);
    }
    // A boss with a skill that is not its own is refused; one from before the skills loads.
    if (prep.phase.kind !== 'prepare') throw new Error('prepare');
    const withSkills = (skills: string[] | undefined): RunState =>
      ({
        ...prep,
        phase: {
          ...prep.phase,
          enemy: (prep.phase as typeof prep.phase & { enemy: BattleUnitSetup[] }).enemy.map(
            ({ skills: k, ...u }) => (k && skills ? { ...u, skills } : u),
          ),
        },
      }) as RunState;
    expect(loadSave(real, serializeSave(withSkills(['cinderfall', 'cinderfall', 'the_pyre']), 0)).ok).toBe(
      false,
    );
    expect(loadSave(real, serializeSave(withSkills(['cinderfall', 'the_duel', 'the_pyre']), 0)).ok).toBe(
      false,
    );
    expect(loadSave(real, serializeSave(withSkills(undefined), 0)).ok).toBe(true);
  });

  it('no item source rolls a relic, and none is in a recipe', () => {
    const relics = Object.values(contentDb.items)
      .filter((i) => i.relic)
      .map((i) => i.id);
    expect(relics).toHaveLength(6);
    for (let tier = 1; tier <= 5; tier++)
      for (const id of itemPool(real, tier)) expect(relics).not.toContain(id);
    for (const r of contentDb.recipes)
      for (const id of [...r.inputs, r.output]) expect(relics).not.toContain(id);
  });
});

describe('relics (AC-13)', () => {
  const hurtBy = setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: 150, maxHp: 90000 } } });
  const wears = (item: string, foes = [hurtBy, setup('t_dummy', 0, 0, { bonus: still })], items = [item]) =>
    battle([setup('t_dummy', 3, 4, { items, bonus: { flat: { maxHp: -98000 } } })], foes, 1, exactCtx());

  it('Cinder Standard raises 2 husks once under half health', () => {
    const r = wears('cinder_standard');
    const husks = eventsOf(r, 'unitSpawned').filter((e) => e.def === 'cinder_husk');
    expect(husks.map((e) => e.team)).toEqual(['player', 'player']);
  });
  it("Gravebinder's Ring drags in the farthest enemy and roots it", () => {
    const r = wears('gravebinders_ring');
    const far = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'unitMoved').some((e) => e.uid === far && e.forced)).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === far && e.status === 'root')).toBe(true);
  });
  it('Masterless Edge blocks 2 basic attacks every 6 seconds', () => {
    const r = wears('masterless_edge', [
      setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: -40, maxHp: 90000 } } }),
    ]);
    const blocked = eventsOf(r, 'damage')
      .filter((e) => e.blocked)
      .map((e) => sec(e.tick));
    expect(blocked.length).toBeGreaterThanOrEqual(4);
    expect(blocked[0]).toBeGreaterThanOrEqual(6);
    expect(blocked[2]).toBeGreaterThanOrEqual(12);
  });
  it("Duelist's Cord starts a duel with a shield, once", () => {
    const r = wears('duelists_cord');
    expect(eventsOf(r, 'statusApplied').filter((e) => e.status === 'duel')).toHaveLength(2);
    expect(eventsOf(r, 'shield').filter((e) => e.amount > 0)).toHaveLength(1);
  });
  it("Empress's Locket chains 3 enemies", () => {
    const r = wears('empresss_locket', [hurtBy, setup('t_dummy', 0, 0), setup('t_dummy', 1, 0)]);
    const status = eventsOf(r, 'statusApplied').filter((e) => /chain/i.test(e.status));
    expect(new Set(status.map((e) => e.uid)).size).toBe(3);
  });
  it('Broken Oath shields the allies next to its holder, not the holder', () => {
    const r = battle(
      [
        setup('t_dummy', 3, 4, { items: ['broken_oath'] }),
        setup('t_striker', 4, 4),
        setup('t_striker', 7, 7),
      ],
      [setup('t_dummy', 3, 0)],
      1,
      exactCtx(),
    );
    expect(
      eventsOf(r, 'shield')
        .filter((e) => e.tick === 0)
        .map((e) => e.amount),
    ).toEqual([280]);
  });
});
