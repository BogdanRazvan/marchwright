import { describe, expect, it } from 'vitest';
import { simulate } from '../src/core/battle/simulate';
import type { BattleResult, BattleUnitSetup } from '../src/core/battle/types';
import type { GameCtx } from '../src/core/context';
import type { MapNode } from '../src/core/map/types';
import { autoPlace } from '../src/core/run/enemies';
import { applyAction, newRun } from '../src/core/run/run';
import { rollTerrain, settleBoard } from '../src/core/run/terrain';
import type { RunState } from '../src/core/run/types';
import {
  blocksWalk,
  placeable,
  resolveLayout,
  terrainAt,
  validateLayout,
  type TerrainGrid,
} from '../src/core/terrain';
import { buildContentIndex } from '../src/core/content';
import { createGameCtx } from '../src/content';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** Spec 0036: battlefield terrain. */
const grid = (rows: string[]): TerrainGrid =>
  resolveLayout({ id: 't', name: 't', rows, mirrored: false, favours: 'none' });
const open = (): string[] => Array.from({ length: 8 }, () => '........');
const fight = (
  player: BattleUnitSetup[],
  enemy: BattleUnitSetup[],
  terrain?: TerrainGrid,
  c: GameCtx = ctx,
  seed = 1,
) => simulate({ seed, player, enemy, ...(terrain ? { terrain } : {}) }, c);
const still = (def: string, x: number, y: number): BattleUnitSetup =>
  setup(def, x, y, { bonus: { flat: { moveSpeed: -100 } } });
const moves = (r: BattleResult, uid: number) => eventsOf(r, 'unitMoved').filter((e) => e.uid === uid);

describe('layouts', () => {
  const real = createGameCtx();
  const all = Object.values(real.content.db.layouts);

  it('ships at least 12, mirrored and one sided, every one valid (AC-2, AC-3)', () => {
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(all.some((l) => l.mirrored)).toBe(true);
    expect(all.some((l) => !l.mirrored && l.favours !== 'none')).toBe(true);
    for (const l of all) expect(validateLayout(l, real.config.terrain.minFreePerHalf)).toEqual([]);
  });

  it('mirrored layouts are exact mirrors, columns kept', () => {
    for (const l of all.filter((x) => x.mirrored)) {
      const g = resolveLayout(l);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) expect(terrainAt(g, x, y)).toBe(terrainAt(g, x, 7 - y));
    }
  });

  const bad = (rows: string[]) =>
    validateLayout({ id: 'bad', name: 'bad', rows, mirrored: false, favours: 'none' }, 16);
  it('rejects a wall across the board, a one cell crossing and a diagonal squeeze (AC-3)', () => {
    const wall = open();
    wall[3] = '########';
    expect(bad(wall).join()).toMatch(/cut apart/);
    const ford = open();
    ford[3] = '~~~=~~~~';
    expect(bad(ford).join()).toMatch(/only through cell/);
    const squeeze = open();
    squeeze[3] = '~~~~#~~~';
    squeeze[4] = '~~~#~~~~';
    expect(bad(squeeze).join()).toMatch(/cut apart/);
  });
});

describe('terrain in the run (AC-4, AC-5)', () => {
  const real = createGameCtx();
  const act = real.content.db.acts[0]!;
  const node = (type: MapNode['type']): MapNode => ({ type }) as MapNode;

  it('no map gets ground for now (terrain.chance is 0)', () => {
    expect(real.config.terrain.chance).toBe(0);
    for (let i = 0; i < 200; i++) expect(rollTerrain(real, act, 42, node('battle'), `n${i}`)).toBeNull();
  });

  it('at 70%, about 70% of battles get ground, bosses never, the same node always the same', () => {
    const cfg = { ...real.config, terrain: { ...real.config.terrain, chance: 0.7 } };
    const seventy = { ...real, config: cfg };
    let hits = 0;
    for (let i = 0; i < 1000; i++) if (rollTerrain(seventy, act, 42, node('battle'), `n${i}`)) hits++;
    expect(hits).toBeGreaterThan(640);
    expect(hits).toBeLessThan(760);
    for (let i = 0; i < 50; i++) expect(rollTerrain(seventy, act, 42, node('boss'), `n${i}`)).toBeNull();
    for (let i = 0; i < 50; i++)
      expect(rollTerrain(seventy, act, 7, node('elite'), `e${i}`)).toEqual(
        rollTerrain(seventy, act, 7, node('elite'), `e${i}`),
      );
  });

  const prepared = (terrain: TerrainGrid): RunState => {
    const s = newRun(real, 123);
    return {
      ...s,
      phase: { kind: 'prepare', node: s.map.start[0]!, enemy: [], attempt: 0, layout: 't', terrain },
      units: [
        { uid: 1, def: 'squire', items: [], slot: { kind: 'board', x: 3, y: 4 } },
        { uid: 2, def: 'squire', items: [], slot: { kind: 'board', x: 4, y: 4 } },
      ],
      nextUid: 3,
    } as unknown as RunState;
  };

  it("you can't place a unit on river or rock", () => {
    const rows = open();
    rows[5] = '~~====~~';
    const r = applyAction(real, prepared(grid(rows)), {
      type: 'moveUnit',
      uid: 1,
      to: { kind: 'board', x: 0, y: 5 },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/can't stand there/);
  });

  it('a unit on new rock slides to the nearest free cell, front row first', () => {
    const rows = open();
    rows[4] = '...#....';
    const g = grid(rows);
    const s = structuredClone(prepared(g)) as RunState & { units: { slot: unknown }[] };
    settleBoard(real, s as never, g);
    expect(s.units[0]!.slot).toEqual({ kind: 'board', x: 2, y: 4 });
    expect(s.units[1]!.slot).toEqual({ kind: 'board', x: 4, y: 4 });
  });

  it('enemies are never placed on blocked ground', () => {
    const rows = open();
    rows[3] = '~~==~==~';
    const g = grid(rows);
    const cells = autoPlace(real, ['squire', 'squire', 'squire', 'squire', 'squire', 'squire'], 'enemy', g);
    for (const c of cells) expect(placeable(terrainAt(g, c.x, c.y))).toBe(true);
  });
});

describe('terrain in battle', () => {
  it('a melee unit crosses by the bridge to reach its foe, never on the water (AC-1, AC-6)', () => {
    const rows = open();
    rows[3] = '~~~~~~==';
    rows[4] = '~~~~~~==';
    const g = grid(rows);
    const r = fight([setup('t_striker', 0, 6)], [still('t_dummy', 0, 1)], g);
    const me = uidOf(r, 't_striker');
    for (const m of moves(r, me)) expect(blocksWalk(terrainAt(g, m.to.x, m.to.y))).toBe(false);
    expect(eventsOf(r, 'damage').some((e) => e.source === me)).toBe(true);
  });

  it('stepping into mud takes 3 times as long, and paths go round a single mud cell (AC-6)', () => {
    const one = open();
    one[4] = '...m....';
    const r1 = fight([setup('t_striker', 3, 5)], [still('t_dummy', 3, 1)], grid(one));
    expect(moves(r1, uidOf(r1, 't_striker'))[0]!.to).not.toEqual({ x: 3, y: 4 });

    const rowOf = open();
    rowOf[4] = 'mmmmmmmm';
    const flat = fight([setup('t_striker', 3, 5)], [still('t_dummy', 3, 1)]);
    const bog = fight([setup('t_striker', 3, 5)], [still('t_dummy', 3, 1)], grid(rowOf));
    const step = (r: BattleResult) => {
      const m = moves(r, uidOf(r, 't_striker'))[0]!;
      return m.arriveTick - m.tick;
    };
    expect(step(bog)).toBeGreaterThanOrEqual(step(flat) * 3 - 1);
    expect(step(bog)).toBeLessThanOrEqual(step(flat) * 3 + 1);
  });

  it('a unit standing in mud attacks 15% slower (AC-6)', () => {
    const rows = open();
    rows[4] = '...m....';
    const gap = (r: BattleResult) => {
      const a = eventsOf(r, 'attack').filter((e) => e.uid === uidOf(r, 't_striker'));
      return a[2]!.tick - a[1]!.tick;
    };
    const flat = fight([still('t_striker', 3, 4)], [still('t_dummy', 3, 3)]);
    const bog = fight([still('t_striker', 3, 4)], [still('t_dummy', 3, 3)], grid(rows));
    expect(gap(bog) / gap(flat)).toBeCloseTo(1 / 0.85, 1);
  });

  it('a unit hidden in forest is only targeted once a foe stands next to it (AC-7)', () => {
    const rows = open();
    rows[7] = 'f.......';
    const r = fight([still('t_dummy', 0, 7)], [setup('t_archer', 0, 3)], grid(rows));
    const archer = uidOf(r, 't_archer', 'enemy');
    expect(eventsOf(r, 'hidden')[0]).toMatchObject({ hidden: true });
    const first = eventsOf(r, 'attack').find((e) => e.uid === archer);
    expect(first).toBeDefined();
    const moved = moves(r, archer).filter((m) => m.tick <= first!.tick);
    const at = moved.length ? moved[moved.length - 1]!.to : { x: 0, y: 3 };
    expect(Math.max(Math.abs(at.x - 0), Math.abs(at.y - 7))).toBeLessThanOrEqual(1);
  });

  it('attacking reveals a hidden unit for the rest of the battle (AC-7)', () => {
    const rows = open();
    rows[4] = '...f....';
    const r = fight([still('t_striker', 3, 4)], [still('t_dummy', 3, 3)], grid(rows));
    const me = uidOf(r, 't_striker');
    const hid = eventsOf(r, 'hidden').filter((e) => e.uid === me);
    expect(hid.map((e) => e.hidden)).toEqual([true, false]);
    const firstAttack = eventsOf(r, 'attack').find((e) => e.uid === me)!;
    expect(hid[1]!.tick).toBe(firstAttack.tick);
  });

  it('forest gives cover against ranged attacks only (AC-8)', () => {
    const cfg = { ...ctx.config, terrain: { ...ctx.config.terrain, forestRangedDodge: 0.5 } };
    const c: GameCtx = { content: buildContentIndex(ctx.content.db, cfg), config: cfg };
    const rows = open();
    rows[4] = 'ffffffff';
    // The player archer reveals itself with its first shot; then the enemy archer shoots back.
    const r = fight([still('t_archer', 3, 4)], [still('t_archer', 3, 1)], grid(rows), c);
    const mine = uidOf(r, 't_archer');
    expect(eventsOf(r, 'dodge').filter((e) => e.uid === mine).length).toBeGreaterThan(3);
    const melee = fight([still('t_striker', 3, 4)], [still('t_striker', 3, 3)], grid(rows), c);
    expect(eventsOf(melee, 'dodge')).toHaveLength(0);
  });

  it('a push into rock stops there and stuns, like a wall (AC-9)', () => {
    const rows = open();
    rows[2] = '...#....';
    const raider = setup('frost_raider', 3, 4, { bonus: { flat: { startingMana: 500 } } });
    const r = fight([raider], [still('t_dummy', 3, 3)], grid(rows));
    const dummy = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'abilityCast').length).toBeGreaterThan(0);
    for (const m of moves(r, dummy)) expect(m.to).not.toEqual({ x: 3, y: 2 });
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === dummy && e.status === 'stun')).toBe(true);
  });

  it('summons never appear on river or rock (AC-9)', () => {
    const rows = open();
    for (let y = 4; y < 8; y++) rows[y] = '##....##';
    const g = grid(rows);
    const summoner = Object.values(ctx.content.db.units).find((u) =>
      ctx.content.db.abilities[u.ability]?.steps.some((st) => st.effects.some((e) => e.type === 'summon')),
    )!;
    const r = fight(
      [setup(summoner.id, 3, 6, { bonus: { flat: { startingMana: 500 } } })],
      [still('t_dummy', 3, 1)],
      g,
    );
    const spawned = eventsOf(r, 'unitSpawned').filter((e) => e.tick > 0);
    expect(spawned.length).toBeGreaterThan(0);
    for (const e of spawned) expect(blocksWalk(terrainAt(g, e.cell.x, e.cell.y))).toBe(false);
  });

  it('the same input replays the same, and all open ground matches no terrain (AC-11)', () => {
    const rows = open();
    rows[3] = '~~==~==~';
    rows[4] = 'f.mm..#.';
    const g = grid(rows);
    const teams = (): [BattleUnitSetup[], BattleUnitSetup[]] => [
      [setup('t_striker', 2, 6), setup('t_archer', 5, 7)],
      [setup('t_striker', 2, 1), setup('t_archer', 5, 0)],
    ];
    expect(fight(...teams(), g).events).toEqual(fight(...teams(), g).events);
    expect(fight(...teams(), grid(open())).events).toEqual(fight(...teams()).events);
  });
});
