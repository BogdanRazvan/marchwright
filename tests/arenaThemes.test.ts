import { describe, expect, it } from 'vitest';
import { ARENA_THEME_IDS, ARENA_THEMES, arenaTheme } from '../src/render3d/arenaThemes';

/** Board themes (2026-12-03): the dungeon first, each theme complete and its own. */
describe('arena themes', () => {
  it('lists the dungeon and two more, each named and described, the dungeon the default', () => {
    expect(ARENA_THEME_IDS[0]).toBe('dungeon');
    expect(ARENA_THEME_IDS.length).toBeGreaterThanOrEqual(3);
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
});
