import { describe, expect, it } from 'vitest';
import { simulate } from '../src/core/battle/simulate';
import { createGameCtx } from '../src/content';
import {
  addResult,
  clearSide,
  evenMatchSearch,
  EMPTY_SETUP,
  finish,
  mirror,
  move,
  newTally,
  place,
  randomTeam,
  sanitize,
  swapSides,
  teamOf,
  toBattleInput,
} from '../src/ui/testing';

const ctx = createGameCtx();
const db = ctx.content.db;
const ids = Object.values(db.units).filter((u) => u.pool === 'player' && u.stars === 1);
const a = ids[0]!.id;
const b = ids[1]!.id;
const item = Object.values(db.items)[0]!.id;

describe('testing area setup (spec 0078)', () => {
  it('places units by side and refuses a taken cell', () => {
    let s = place(EMPTY_SETUP, a, 2, 6);
    s = place(s, b, 3, 1);
    expect(place(s, b, 2, 6)).toBe(s);
    expect(teamOf(s, 'player').map((u) => u.def)).toEqual([a]);
    expect(teamOf(s, 'enemy').map((u) => u.def)).toEqual([b]);
  });

  it('clears one side and keeps the other', () => {
    const s = place(place(EMPTY_SETUP, a, 1, 4), b, 5, 0);
    expect(clearSide(s, 'enemy').units.map((u) => u.def)).toEqual([a]);
    expect(clearSide(s, 'player').units.map((u) => u.def)).toEqual([b]);
  });

  it('swaps two units when one moves onto the other', () => {
    const s = move(place(place(EMPTY_SETUP, a, 0, 4), b, 7, 7), 0, 7, 7);
    expect(s.units.map((u) => [u.def, u.x, u.y])).toEqual([
      [a, 7, 7],
      [b, 0, 4],
    ]);
  });

  it('mirrors one side onto the other and swaps sides', () => {
    const s = place(place(EMPTY_SETUP, a, 1, 4), b, 5, 0);
    const m = mirror(s, 'player');
    expect(m.units).toHaveLength(2);
    expect(teamOf(m, 'enemy')[0]).toMatchObject({ def: a, x: 6, y: 3 });
    const sw = swapSides(s);
    expect(teamOf(sw, 'enemy')[0]).toMatchObject({ def: a, x: 6, y: 3 });
    expect(teamOf(sw, 'player')[0]).toMatchObject({ def: b, x: 2, y: 7 });
  });

  it('drops unknown units, items, off-board cells and extra items from a saved setup', () => {
    const s = sanitize(ctx, {
      units: [
        { def: a, x: 1, y: 5, items: [item, 'nope', item, item, item] },
        { def: 'no_such_unit', x: 2, y: 5, items: [] },
        { def: b, x: 9, y: 5, items: [] },
        { def: b, x: 1, y: 5, items: [] },
      ],
    });
    expect(s.units).toHaveLength(1);
    expect(s.units[0]!.items).toHaveLength(ctx.config.run.itemSlots);
    expect(sanitize(ctx, null)).toEqual(EMPTY_SETUP);
  });

  it('sums many fights into a win rate and per unit means', () => {
    const s = place(place(EMPTY_SETUP, a, 3, 4), a, 4, 3);
    const t = newTally();
    for (let i = 1; i <= 6; i++) addResult(t, simulate(toBattleInput(s, i), ctx));
    const sum = finish(t, ctx.config.battle.ticksPerSecond);
    expect(sum.fights).toBe(6);
    expect(sum.playerWins).toBeGreaterThanOrEqual(0);
    expect(sum.playerWins).toBeLessThanOrEqual(6);
    expect(sum.units.map((u) => u.team)).toEqual(['player', 'enemy']);
    expect(sum.seconds).toBeGreaterThan(0);
  });

  it('builds a random team on its own half, melee in front, no shared cells', () => {
    let k = 0;
    const rand = (): number => (k = (k * 9301 + 49297) % 233280) / 233280;
    const team = randomTeam(ctx, 'enemy', 7, rand);
    expect(team).toHaveLength(7);
    expect(new Set(team.map((u) => `${u.x},${u.y}`)).size).toBe(7);
    for (const u of team) {
      expect(u.y).toBeLessThan(4);
      expect(u.items.length).toBeLessThanOrEqual(ctx.config.run.itemSlots);
    }
  });

  it('searches for a match close to an even split', () => {
    let k = 7;
    const rand = (): number => (k = (k * 9301 + 49297) % 233280) / 233280;
    const search = evenMatchSearch(ctx, 3, rand, { quick: 8, confirm: 16, tolerance: 0.2, maxTries: 12 });
    while (!search.step(1000));
    const best = search.best();
    expect(best).not.toBeNull();
    expect(teamOf(best!.setup, 'player')).toHaveLength(3);
    expect(teamOf(best!.setup, 'enemy')).toHaveLength(3);
    expect(search.tries()).toBeLessThanOrEqual(12);
  });
});
