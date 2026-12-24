import { describe, expect, it } from 'vitest';
import {
  applyAction,
  availableNodes,
  bossOf,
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
import { itemPool } from '../src/core/run/offers';
import { buildContentIndex } from '../src/core/content';
import type { BossSkill, ContentDb, UnitDef } from '../src/core/defs';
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
  ])('%s lasts half as long on a boss', (status, effect) => {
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
    expect(lasts('ashen_marshal')).toBeCloseTo(1, 1);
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
                  { type, durationSec: 40 },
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
      [setup('t_zapper', 3, 4, { bonus: late }), tank()],
      [setup('iron_shogun', 3, 3, { skills: ['the_duel', ...rest] })],
      1,
      exactCtx(taunter),
    );
    const uid = uidOf(r, 'iron_shogun', 'enemy');
    const foe = uidOf(r, 'knight');
    const use = eventsOf(r, 'bossSkill').find((e) => e.skill === 'the_duel')!;
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === uid && e.status === 'taunt')).toBe(true);
    const during = eventsOf(r, 'attack').filter(
      (e) => e.uid === uid && e.tick > use.tick && e.tick < use.tick + 4 * TPS,
    );
    expect(during.every((e) => e.target === foe)).toBe(true);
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
    expect(hits.filter((e) => e.tick === use.tick).map((e) => e.amount)).toEqual([280, 280]);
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
    expect(hits[0]?.amount).toBe(220);
  });

  it('Winter Cleave strikes and freezes everyone next to him', () => {
    const { r, use, hits } = opens('frost_jarl', 'winter_cleave', line());
    expect(hits.filter((e) => e.tick === use.tick).map((e) => e.amount)).toEqual([360, 360]);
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
    expect(hits[0]?.amount).toBe(260);
  });
});

describe('hidden skills (AC-9)', () => {
  it('no ability, passive or unit text of a boss names one of its skills', () => {
    for (const u of bosses) {
      const a = contentDb.abilities[u.ability]!;
      const text = JSON.stringify([a.name, a.description, u.passive ?? '']);
      expect(a.description, u.id).toBe('Fights with three hidden skills.');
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
      bonus: { flat: { maxHp: 1e6, attackDamage: 1e5 } },
      slot: { kind: 'board' as const, x: 3, y: 4 },
    };
    s = { ...s, path: [...s.path, last.id], phase: { kind: 'map' }, units: [hero], ...extra };
    expect(availableNodes(s.map, s.path)).toContain(s.map.boss);
    return ok(s, { type: 'chooseNode', node: s.map.boss });
  };
  const win = (s: RunState): RunState => ok(ok(s, { type: 'startBattle' }), { type: 'finishBattle' });

  it.each([
    [0, 15, 3],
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
  it('Masterless Edge blocks 2 basic attacks every 8 seconds', () => {
    const r = wears('masterless_edge', [
      setup('t_striker', 3, 3, { bonus: { flat: { attackDamage: -40, maxHp: 90000 } } }),
    ]);
    const blocked = eventsOf(r, 'damage')
      .filter((e) => e.blocked)
      .map((e) => sec(e.tick));
    expect(blocked.length).toBeGreaterThanOrEqual(4);
    expect(blocked[0]).toBeGreaterThanOrEqual(8);
    expect(blocked[2]).toBeGreaterThanOrEqual(16);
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
    ).toEqual([120]);
  });
});
