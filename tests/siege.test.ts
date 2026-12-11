import { describe, expect, it } from 'vitest';
import { areaCells, BOARD_W, lineCells } from '../src/core/board';
import { buildContentIndex } from '../src/core/content';
import type { AbilityDef, ContentDb, UnitDef } from '../src/core/defs';
import type { BattleResult } from '../src/core/battle/types';
import { config } from '../src/content/config';
import { battle, ctx, eventsOf, setup, testDb, testUnits, uidOf } from './helpers';

/** The Templar siege line (spec 0045): Ballista, Catapult, Trebuchet, and the engine rules they need. */
const units = ctx.content.db.units;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };
/** A target that stands where it is put. */
const still = { bonus: { flat: { moveSpeed: -10 } } };

/** Where a unit stands at `tick`, from its spawn and move events. */
function cellAt(r: BattleResult, uid: number, tick: number): { x: number; y: number } {
  let cell = eventsOf(r, 'unitSpawned').find((e) => e.uid === uid)?.cell ?? { x: -1, y: -1 };
  for (const m of eventsOf(r, 'unitMoved')) if (m.uid === uid && m.tick <= tick) cell = m.to;
  return cell;
}
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** A content index with extra test units and abilities. */
function extended(extra: UnitDef[], abilities: AbilityDef[]): typeof ctx {
  const db: ContentDb = {
    ...testDb,
    units: { ...testDb.units, ...Object.fromEntries(extra.map((u) => [u.id, u])) },
    abilities: { ...testDb.abilities, ...Object.fromEntries(abilities.map((a) => [a.id, a])) },
  };
  const cfg = { ...ctx.config };
  return { content: buildContentIndex(db, cfg), config: cfg };
}
const like = (id: string, ability: string, stats: Partial<UnitDef['stats']> = {}): UnitDef => ({
  ...testUnits.t_striker!,
  id,
  ability,
  stats: { ...testUnits.t_striker!.stats, maxMana: 10, ...stats },
});

describe('siege line roster', () => {
  it('is one unique Templar Marksman line of machines: immobile, board wide, blind next to it', () => {
    expect(units.ballista?.evolvesInto).toEqual(['catapult']);
    expect(units.catapult?.evolvesInto).toEqual(['trebuchet']);
    expect(units.trebuchet?.evolvesInto).toEqual([]);
    expect(units.trebuchet?.lineEnds).toBe(true);
    expect([units.ballista?.cost, units.catapult?.cost, units.trebuchet?.cost]).toEqual([3, 6, 16]);
    for (const id of ['ballista', 'catapult', 'trebuchet']) {
      const u = units[id]!;
      expect([u.faction, u.class, u.rarity, u.stats.moveSpeed, u.stats.range, u.stats.minRange], id).toEqual([
        'templars',
        'marksman',
        3,
        0,
        BOARD_W,
        2,
      ]);
      expect(u.styles, id).toEqual(['dps', 'disabler']);
      expect(u.targeting, id).toBe('randomShot');
    }
    expect(units.ballista?.attackShape).toEqual({ kind: 'line' });
    expect(units.catapult?.attackShape).toEqual({ kind: 'splash', radius: 1 });
    expect(units.trebuchet?.attackShape?.kind).toBe('splash');
    // Each star turns slower than the last.
    const turn = ['ballista', 'catapult', 'trebuchet'].map((id) => units[id]!.stats.turnSpeed ?? 0);
    expect(turn[0]).toBeGreaterThan(turn[1]!);
    expect(turn[1]).toBeGreaterThan(turn[2]!);
  });
});

describe('lines and areas', () => {
  it('a bolt runs from the cell after it, through its target, to the board edge', () => {
    expect(lineCells({ x: 3, y: 7 }, { x: 3, y: 4 })).toEqual(
      [6, 5, 4, 3, 2, 1, 0].map((y) => ({ x: 3, y })),
    );
    const diag = lineCells({ x: 0, y: 7 }, { x: 2, y: 5 });
    expect(diag[0]).toEqual({ x: 1, y: 6 });
    expect(diag[diag.length - 1]).toEqual({ x: 7, y: 0 });
    // Never behind it, never its own cell; a shallow line steps one cell along its long axis at a time.
    const shallow = lineCells({ x: 1, y: 6 }, { x: 5, y: 4 });
    expect(shallow.every((c) => c.x > 1)).toBe(true);
    for (let i = 1; i < shallow.length; i++) expect(shallow[i]!.x - shallow[i - 1]!.x).toBe(1);
    expect(lineCells({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([]);
  });

  it('an area is the cell and every cell within the radius, cut at the board edge', () => {
    expect(areaCells({ x: 3, y: 3 }, 1)).toHaveLength(9);
    expect(areaCells({ x: 0, y: 0 }, 2)).toHaveLength(9);
  });
});

describe('a siege machine', () => {
  it('Ballista: its bolt hits every enemy on the line behind its target', () => {
    const r = battle(
      [setup('ballista', 3, 7)],
      [setup('t_dummy', 3, 4, still), setup('t_dummy', 3, 3, still), setup('t_dummy', 3, 1, still)],
    );
    const b = uidOf(r, 'ballista');
    const shot = eventsOf(r, 'attack').find((e) => e.uid === b)!;
    expect(shot.shape).toBe('line');
    const hit = eventsOf(r, 'damage').filter(
      (e) => e.source === b && e.cause === 'attack' && e.tick === shot.hitTick,
    );
    expect(hit.map((e) => e.target).sort()).toHaveLength(3);
  });

  it('fires point blank at an enemy next to it when no other is left', () => {
    const r = battle([setup('ballista', 3, 7)], [setup('t_dummy', 3, 6, still)]);
    const b = uidOf(r, 'ballista');
    expect(eventsOf(r, 'attack').filter((e) => e.uid === b).length).toBeGreaterThan(0);
  });

  it('never picks the enemy next to it while another stands farther out', () => {
    const r = battle(
      [setup('ballista', 3, 7, tough)],
      [
        setup('t_dummy', 3, 6, still),
        setup('t_dummy', 3, 1, { bonus: { flat: { moveSpeed: -10 }, pct: { maxHp: 20000 } } }),
      ],
    );
    const b = uidOf(r, 'ballista');
    const near = eventsOf(r, 'unitSpawned').find((e) => e.team === 'enemy' && e.cell.y === 6)!.uid;
    const shots = eventsOf(r, 'attack').filter((e) => e.uid === b);
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((e) => e.target !== near)).toBe(true);
  });

  it('drops an enemy that walks up next to it and does not chase', () => {
    const r = battle(
      [setup('ballista', 3, 7, tough)],
      [
        setup('t_mover', 3, 2, tough),
        setup('t_dummy', 0, 0, { bonus: { flat: { moveSpeed: -10 }, pct: { maxHp: 20000 } } }),
      ],
    );
    const b = uidOf(r, 'ballista');
    const m = uidOf(r, 't_mover', 'enemy');
    const shots = eventsOf(r, 'attack').filter((e) => e.uid === b && e.target === m);
    for (const s of shots)
      expect(cheb(cellAt(r, b, s.tick), cellAt(r, m, s.tick)), `tick ${s.tick}`).toBeGreaterThanOrEqual(2);
    expect(eventsOf(r, 'unitMoved').filter((e) => e.uid === b)).toHaveLength(0);
  });

  it('turns slowly toward a target behind it before it fires', () => {
    // Facing the enemy side at the start; a target off to the side costs a turn.
    const r = battle([setup('trebuchet', 0, 7, tough)], [setup('t_dummy', 7, 7, still)]);
    const t = uidOf(r, 'trebuchet');
    const turn = eventsOf(r, 'unitTurned').find((e) => e.uid === t)!;
    const first = eventsOf(r, 'attack').find((e) => e.uid === t)!;
    // 90 degrees at the Trebuchet's turn speed.
    const secs = 90 / (units.trebuchet!.stats.turnSpeed ?? 1);
    expect(turn.untilTick - turn.tick).toBe(Math.ceil(secs * config.battle.ticksPerSecond));
    expect(first.tick).toBeGreaterThanOrEqual(turn.untilTick);
  });

  it('every shot picks a new random enemy it can hit', () => {
    const r = battle(
      [setup('ballista', 3, 7, tough)],
      [setup('t_dummy', 0, 1, still), setup('t_dummy', 3, 1, still), setup('t_dummy', 6, 1, still)],
      3,
    );
    const b = uidOf(r, 'ballista');
    const targets = new Set(
      eventsOf(r, 'attack')
        .filter((e) => e.uid === b)
        .map((e) => e.target),
    );
    expect(targets.size).toBeGreaterThan(1);
  });

  it('is the same battle for the same seed', () => {
    const run = (): string =>
      JSON.stringify(
        battle([setup('catapult', 3, 7)], [setup('t_dummy', 2, 2, still), setup('t_dummy', 3, 1, still)], 9)
          .events,
      );
    expect(run()).toBe(run());
  });

  it('a push leaves it where it stands', () => {
    const kick: AbilityDef = {
      id: 't_kick',
      name: 'Kick',
      description: 'Kicks.',
      steps: [{ target: { kind: 'currentTarget' }, effects: [{ type: 'knockback', cells: 2 }] }],
    };
    const c = extended([like('t_kicker', 't_kick')], [kick]);
    const r = battle([setup('ballista', 3, 7, tough)], [setup('t_kicker', 3, 6, mana)], 1, c);
    expect(eventsOf(r, 'unitMoved').filter((e) => e.uid === uidOf(r, 'ballista'))).toHaveLength(0);
  });

  it('ignores a taunt from an enemy next to it', () => {
    const taunt: AbilityDef = {
      id: 't_taunt',
      name: 'Taunt',
      description: 'Taunts.',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 5 }],
        },
      ],
    };
    const c = extended([like('t_taunter', 't_taunt', { attackDamage: 0 })], [taunt]);
    const r = battle(
      [setup('ballista', 3, 7, tough)],
      [setup('t_taunter', 3, 6, mana), setup('t_dummy', 3, 2, still)],
      1,
      c,
    );
    const b = uidOf(r, 'ballista');
    const taunter = uidOf(r, 't_taunter', 'enemy');
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === b && e.status === 'taunt')).toBe(true);
    const shots = eventsOf(r, 'attack').filter((e) => e.uid === b);
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((e) => e.target !== taunter)).toBe(true);
  });

  it('what a victim sends back never reaches it from afar', () => {
    const r = battle(
      [setup('ballista', 3, 7)],
      [setup('t_dummy', 3, 3, { ...still, items: ['thorn_gauntlet'] })],
    );
    const b = uidOf(r, 'ballista');
    expect(eventsOf(r, 'damage').filter((e) => e.target === b && e.cause !== 'overtime')).toHaveLength(0);
  });
});

describe('Catapult and Trebuchet stones', () => {
  it('Catapult: the stone hits its target and every enemy beside it, each rolled on its own', () => {
    const r = battle(
      [setup('catapult', 3, 7, tough)],
      [
        setup('t_dummy', 3, 2, still),
        setup('t_dummy', 2, 2, still),
        setup('t_dummy', 4, 1, still),
        setup('t_dummy', 6, 2, still),
      ],
    );
    const c = uidOf(r, 'catapult');
    const shot = eventsOf(r, 'attack').find((e) => e.uid === c)!;
    expect(shot.shape).toBe('splash');
    const hit = eventsOf(r, 'damage').filter(
      (e) => e.source === c && e.cause === 'attack' && e.tick === shot.hitTick,
    );
    const near = shot.cells!.length;
    expect(near).toBe(9);
    // Everyone standing in the nine cells, nobody outside them.
    const inside = (uid: number): boolean =>
      shot.cells!.some(
        (cell) => cell.x === cellAt(r, uid, shot.tick).x && cell.y === cellAt(r, uid, shot.tick).y,
      );
    const enemies = eventsOf(r, 'unitSpawned')
      .filter((e) => e.team === 'enemy')
      .map((e) => e.uid);
    expect(hit.map((e) => e.target).sort()).toEqual(enemies.filter(inside).sort());
  });

  it('Trebuchet: the cells are marked first; an enemy that walks out before it lands takes nothing', () => {
    const r = battle([setup('trebuchet', 3, 7, tough)], [setup('t_mover', 3, 3, tough)]);
    const t = uidOf(r, 'trebuchet');
    const m = uidOf(r, 't_mover', 'enemy');
    const mark = eventsOf(r, 'strikeMarked')[0]!;
    expect(mark.uid).toBe(t);
    expect(mark.landTick - mark.tick).toBe(config.battle.ticksPerSecond);
    const landed = eventsOf(r, 'strikeLanded').find((e) => e.id === mark.id)!;
    expect(landed.tick).toBe(mark.landTick);
    const where = cellAt(r, m, landed.tick);
    const stillIn = mark.cells.some((c) => c.x === where.x && c.y === where.y);
    expect(stillIn).toBe(false);
    expect(
      eventsOf(r, 'damage').some((e) => e.source === t && e.tick === landed.tick && e.target === m),
    ).toBe(false);
  });

  it('a strike still in the air when the battle ends never lands', () => {
    const r = battle([setup('trebuchet', 3, 7), setup('t_striker', 3, 2)], [setup('t_frail', 3, 1)]);
    expect(eventsOf(r, 'strikeMarked').length).toBeGreaterThan(0);
    expect(eventsOf(r, 'strikeLanded')).toHaveLength(0);
  });
});

describe('abilities', () => {
  it('Pinning Bolt: damage to everyone on the line, the nearest of them rooted', () => {
    const r = battle(
      [setup('ballista', 3, 7, mana)],
      [setup('t_dummy', 3, 4, still), setup('t_dummy', 3, 2, still)],
    );
    const b = uidOf(r, 'ballista');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === b)!;
    const hurt = eventsOf(r, 'damage').filter(
      (e) => e.source === b && e.cause === 'ability' && e.tick === cast.tick,
    );
    expect(hurt).toHaveLength(2);
    const rooted = eventsOf(r, 'statusApplied').filter((e) => e.status === 'root' && e.tick === cast.tick);
    expect(rooted.map((e) => cellAt(r, e.uid, cast.tick))).toEqual([{ x: 3, y: 4 }]);
  });

  it('Scatter Shot: three stones, the same enemy again when there are fewer', () => {
    const r = battle(
      [setup('catapult', 3, 7, mana)],
      [setup('t_dummy', 2, 2, still), setup('t_dummy', 5, 1, still)],
    );
    const c = uidOf(r, 'catapult');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === c)!;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === c && e.cause === 'ability' && e.tick === cast.tick,
    );
    expect(hits).toHaveLength(3);
  });

  it('Great Stone: marked, then it lands a second later and stuns everyone in the area', () => {
    const r = battle(
      [setup('trebuchet', 3, 7, mana)],
      [setup('t_dummy', 3, 2, still), setup('t_dummy', 4, 3, still)],
    );
    const t = uidOf(r, 'trebuchet');
    const cast = eventsOf(r, 'abilityCast').find((e) => e.uid === t)!;
    const mark = eventsOf(r, 'strikeMarked').find((e) => e.tick === cast.tick)!;
    expect(mark.cells).toHaveLength(25);
    const stunned = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'stun' && e.tick === mark.landTick,
    );
    expect(stunned).toHaveLength(2);
  });
});
