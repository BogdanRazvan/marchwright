import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { simulate } from '../src/core/battle/simulate';
import { BOARD_H, HALF, standRows } from '../src/core/board';
import { createRng } from '../src/core/rng';
import { autoPlace, generateEnemies } from '../src/core/run/enemies';

const ctx = createGameCtx();
const units = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player');

describe('where the computer stands its units', () => {
  it('every unit reaches the front line of the other side from its own cell', () => {
    for (const u of units) {
      const [enemy] = autoPlace(ctx, [u.id], 'enemy');
      const [player] = autoPlace(ctx, [u.id], 'player');
      expect(HALF - enemy!.y, u.id).toBeLessThanOrEqual(u.stats.range);
      expect(player!.y - (HALF - 1), u.id).toBeLessThanOrEqual(u.stats.range);
    }
  });

  it('and stands no nearer than it has to', () => {
    for (const u of units) {
      const [c] = autoPlace(ctx, [u.id], 'enemy');
      expect(HALF - c!.y, u.id).toBe(Math.min(u.stats.range, HALF));
    }
  });

  it('a full row spills toward the front first, and to the far rows last', () => {
    expect(standRows('enemy', 1)).toEqual([3, 2, 1, 0]);
    expect(standRows('enemy', 3)).toEqual([1, 2, 3, 0]);
    expect(standRows('player', 3)).toEqual([6, 5, 4, 7]);
    expect(standRows('player', 9)).toEqual([BOARD_H - 1, 6, 5, 4]);
  });

  it('the shortest reach picks its cell first, whatever the order given', () => {
    const melee = units.find((u) => u.stats.range === 1)!.id;
    const bows = units.filter((u) => u.stats.range === 2).map((u) => u.id);
    const team = [...Array.from({ length: 9 }, (_, i) => bows[i % bows.length]!), melee];
    const cells = autoPlace(ctx, team, 'enemy');
    expect(cells[9]!.y).toBe(HALF - 1);
    expect(new Set(cells.map((c) => `${c.x},${c.y}`)).size).toBe(10);
  });

  it('in real fights hardly any enemy walks before its first attack', () => {
    let walked = 0;
    let all = 0;
    const acts = ctx.content.db.acts;
    for (let i = 0; i < 90; i++) {
      const rng = createRng(1000 + i);
      const act = acts[i % acts.length]!;
      const node = {
        id: 'x',
        floor: 2 + (i % 12) + 15 * (i % acts.length),
        col: 3,
        type: 'battle' as const,
        next: [],
      };
      const enemy = generateEnemies(ctx, act, node, rng);
      const other = generateEnemies(ctx, act, node, rng);
      const cells = autoPlace(
        ctx,
        other.map((u) => u.def),
        'player',
      );
      const player = other.map((u, k) => ({ ...u, cell: cells[k]! }));
      const first = new Map<number, 'walk' | 'act'>();
      const foes = new Set<number>();
      for (const e of simulate({ seed: i + 1, player, enemy }, ctx).events) {
        // A unit that hunts the archers behind the line (`rangedFirst`) is meant to run at them.
        if (e.type === 'unitSpawned' && e.tick === 0 && e.team === 'enemy') {
          if (ctx.content.db.units[e.def]?.targeting !== 'rangedFirst') foes.add(e.uid);
        } else if (e.type === 'unitMoved' && !first.has(e.uid)) first.set(e.uid, e.leap ? 'act' : 'walk');
        else if ((e.type === 'attack' || e.type === 'abilityCast') && !first.has(e.uid))
          first.set(e.uid, 'act');
      }
      all += foes.size;
      for (const uid of foes) if (first.get(uid) === 'walk') walked++;
    }
    expect(all).toBeGreaterThan(300);
    // It was 28% when every ranged unit stood in the back row; teams of up to 11 are a tighter fit (2026-12-27).
    expect(walked / all).toBeLessThan(0.08);
  }, 30_000);
});
