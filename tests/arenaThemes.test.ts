import { describe, expect, it } from 'vitest';
import { ARENA_THEME_IDS, ARENA_THEMES, arenaTheme } from '../src/render3d/arenaThemes';

/** Board themes (2026-12-03): the dungeon first, each theme complete and its own. */
describe('arena themes', () => {
  it('lists the dungeon and two more, each named and described, the dungeon the default', () => {
    expect(ARENA_THEME_IDS[0]).toBe('dungeon');
    expect(ARENA_THEME_IDS.length).toBeGreaterThanOrEqual(9);
    expect(arenaTheme(undefined).id).toBe('dungeon');
    for (const id of ARENA_THEME_IDS) {
      const t = ARENA_THEMES[id];
      expect(t.id, id).toBe(id);
      expect(t.name.length, id).toBeGreaterThan(0);
      expect(t.blurb.length, id).toBeGreaterThan(0);
    }
    expect(new Set(ARENA_THEME_IDS.map((id) => ARENA_THEMES[id].background)).size).toBe(
      ARENA_THEME_IDS.length,
    );
  });

  it('gives every arena its own ground: only the dungeon lays the dungeon flagstones', () => {
    const grounds = ARENA_THEME_IDS.map((id) => ARENA_THEMES[id].ground);
    expect(new Set(grounds).size).toBe(grounds.length);
    expect(ARENA_THEMES.dungeon.ground).toBe('flagstone');
  });
});

describe('arena grounds', () => {
  it('lays one cell per board square at the board height, and land that keeps its own colours', async () => {
    const { BOARD_H, BOARD_W } = await import('../src/core');
    const { buildCells, buildLand } = await import('../src/render3d/arenaGround');
    const cells = buildCells('grass', () => [0.5, 0.5, 0.5]);
    expect(cells).toHaveLength(BOARD_W * BOARD_H);
    for (const c of cells) {
      c.geometry.computeBoundingBox();
      expect(c.position.y + (c.geometry.boundingBox?.max.y ?? 0)).toBeCloseTo(0.06);
    }
    const land = buildLand('sandstone', Math.max(BOARD_W, BOARD_H) / 2);
    expect(land.geometry.getAttribute('color')).toBeDefined();
    expect((land.userData as { keepColors?: boolean }).keepColors).toBe(true);
  });
});

describe('arena themes in the acts', () => {
  it('every act lists three known themes, and a run shows one of them, the same on every call', async () => {
    const { createGameCtx } = await import('../src/content');
    const { actArena } = await import('../src/core');
    const { isArenaTheme } = await import('../src/render3d/arenaThemes');
    const ctx = createGameCtx();
    ctx.content.db.acts.forEach((act, i) => {
      expect(act.arenas, act.id).toHaveLength(3);
      for (const id of act.arenas ?? []) expect(isArenaTheme(id), id).toBe(true);
      const seen = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const a = actArena(ctx, seed, i);
        expect(act.arenas).toContain(a);
        expect(actArena(ctx, seed, i)).toBe(a);
        if (a) seen.add(a);
      }
      expect(seen.size, `${act.id} picks every theme over many runs`).toBe(3);
    });
  });
});
