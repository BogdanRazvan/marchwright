import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { applyAction, teamSize } from '../src/core';
import { practiceFight } from '../src/tools/practice';
import {
  benchOf,
  EMPTY_SETUP,
  lineup,
  move,
  place,
  remove,
  sanitize,
  TEST_BENCH_SIZE,
  update,
  withBench,
  type TestSetup,
} from '../src/ui/testing';

// Spec 0101 AC-4 and AC-5: the testing area's item bench, and Watch fight through the prepare screen.
const ctx = createGameCtx();
const db = ctx.content.db;
const ones = Object.values(db.units).filter((u) => u.pool === 'player' && u.stars === 1);
const items = Object.values(db.items);
const unit = (i: number): string => ones[i % ones.length]!.id;
const item = (i: number): string => items[i % items.length]!.id;

describe('testing area item bench (spec 0101)', () => {
  it('keeps known bench items in a saved setup and drops unknown ones', () => {
    const s = sanitize(ctx, {
      units: [{ def: unit(0), x: 1, y: 5, items: [] }],
      bench: [item(0), 'no_such_item', 7, item(1)],
    });
    expect(s.bench).toEqual([item(0), item(1)]);
  });

  it('reads a save from before the bench as an empty bench', () => {
    const s = sanitize(ctx, { units: [{ def: unit(0), x: 1, y: 5, items: [] }] });
    expect(benchOf(s)).toEqual([]);
    expect(s).toEqual(lineup(s));
  });

  it('caps the bench at the game item bench size', () => {
    const many = Array.from({ length: TEST_BENCH_SIZE + 3 }, (_, i) => item(i));
    expect(benchOf(withBench(EMPTY_SETUP, many))).toHaveLength(TEST_BENCH_SIZE);
    expect(benchOf(sanitize(ctx, { units: [], bench: many }))).toHaveLength(TEST_BENCH_SIZE);
  });

  it('keeps the bench through edits of the units, and leaves it out of the line-up', () => {
    let s = withBench(EMPTY_SETUP, [item(2)]);
    s = place(s, unit(0), 2, 5);
    s = place(s, unit(1), 3, 5);
    s = move(s, 0, 4, 6);
    s = update(s, 0, (u) => ({ ...u, items: [item(0)] }));
    s = remove(s, 1);
    expect(s.bench).toEqual([item(2)]);
    expect(lineup(s)).toEqual({ units: s.units });
  });
});

describe('Watch fight as a practice run (spec 0101)', () => {
  // Six of yours (more than the first floors allow), two foes, items on both and on the bench.
  let setup: TestSetup = EMPTY_SETUP;
  for (let i = 0; i < 6; i++) setup = place(setup, unit(i), i, 4 + (i % 2));
  setup = update(setup, 0, (u) => ({ ...u, items: [item(0), item(1)] }));
  setup = place(setup, unit(7), 3, 1);
  setup = place(setup, unit(8), 5, 2);
  setup = update(setup, 6, (u) => ({ ...u, items: [item(3)] }));
  setup = withBench(setup, [item(4), item(5), item(4)]);

  const found = practiceFight(ctx, setup, 5);
  if (!found) throw new Error('no practice run reached a battle');
  const { run, node } = found;

  it('stands on the prepare screen of a battle', () => {
    expect(run.phase.kind).toBe('prepare');
    if (run.phase.kind !== 'prepare') return;
    expect(run.phase.node).toBe(node);
    expect(run.map.nodes[node]?.type).toBe('battle');
    expect(run.phase.terrain).toBeUndefined();
    expect(run.phase.fightEvent).toBeUndefined();
  });

  it('fields the test player units on their cells with their items, and the bench', () => {
    const mine = setup.units.filter((u) => u.y >= 4);
    expect(run.units).toHaveLength(mine.length);
    for (const u of mine) {
      const owned = run.units.find((o) => o.slot.kind === 'board' && o.slot.x === u.x && o.slot.y === u.y);
      expect(owned?.def).toBe(u.def);
      expect(owned?.items).toEqual(u.items);
    }
    expect(new Set(run.units.map((u) => u.uid)).size).toBe(run.units.length);
    expect(run.units.every((u) => u.uid < run.nextUid)).toBe(true);
    expect(run.inventory).toEqual([item(4), item(5), item(4)]);
    expect(run.health).toBe(ctx.config.run.health);
  });

  it('puts the test enemy units on the other side', () => {
    if (run.phase.kind !== 'prepare') throw new Error('not on the prepare screen');
    expect(run.phase.enemy).toEqual([
      { def: unit(7), items: [item(3)], cell: { x: 3, y: 1 } },
      { def: unit(8), items: [], cell: { x: 5, y: 2 } },
    ]);
  });

  it('has a board slot for every test unit, and the fight starts and finishes without ending the run', () => {
    expect(teamSize(ctx, run)).toBeGreaterThanOrEqual(run.units.length);
    const started = applyAction(ctx, run, { type: 'startBattle', seed: 1 });
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    const ph = started.state.phase;
    expect(ph.kind).toBe('battle');
    if (ph.kind !== 'battle') return;
    expect(ph.input.player).toHaveLength(6);
    expect(ph.input.enemy).toHaveLength(2);
    const done = applyAction(ctx, started.state, { type: 'finishBattle' });
    expect(done.ok).toBe(true);
    if (done.ok) expect(done.state.phase.kind).not.toBe('ended');
  });

  it('gives the test weather to the fight', () => {
    const rainy = practiceFight(ctx, setup, 5, 'rain');
    expect(rainy?.run.phase.kind === 'prepare' && rainy.run.phase.fightEvent).toEqual({ kind: 'rain' });
  });
});
