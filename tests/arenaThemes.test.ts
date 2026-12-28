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
    // A siege raises the enemy rows (spec 0097).
    const raised = buildCells(
      'rampart',
      () => [0.5, 0.5, 0.5],
      (_x, y) => (y < BOARD_H / 2 ? 0.5 : 0),
    );
    raised.forEach((c) => {
      c.geometry.computeBoundingBox();
      const top = c.position.y + (c.geometry.boundingBox?.max.y ?? 0);
      expect(top).toBeCloseTo(c.position.z < 0 ? 0.56 : 0.06, 1);
    });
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

describe('the siege rampart (spec 0097)', () => {
  it('raises the enemy half by a cell and a half, only on the siege theme', async () => {
    const { groundTop } = await import('../src/render3d/arenaThemes');
    expect(groundTop('siege_rampart', -0.5)).toBeCloseTo(1.56);
    expect(groundTop('siege_rampart', -3.5)).toBeCloseTo(1.56);
    expect(groundTop('siege_rampart', 0.5)).toBeCloseTo(0.06);
    for (const id of ARENA_THEME_IDS.filter((t) => t !== 'siege_rampart')) {
      expect(groundTop(id, -0.5), id).toBeCloseTo(0.06);
      expect(ARENA_THEMES[id].raise ?? 0, id).toBe(0);
    }
  });

  // covers: spec 0104 AC-5, AC-10, AC-11 (the wall's ladders, its arrow towers and your catapult).
  it('builds the castle with a ladder at each climbing column, a burning turret and the catapult', async () => {
    const { siegeCastle, siegeDressing, batterySpot } = await import('../src/render3d/siegeCastle');
    expect(siegeCastle(4, 0.5).perches.length).toBeGreaterThan(0);
    const d = siegeDressing(4, 0.5, [1, 4, 6]);
    // One ladder per column (each short of the middle of row 4, z 0.5, clear of a unit there), and the catapult.
    expect(d.group.children).toHaveLength(4);
    for (const l of d.group.children.slice(0, 3)) expect(l.position.z).toBeLessThan(0.4);
    expect(d.group.children[0]!.position.x).toBeCloseTo(1 - 3.5);
    // The fire sits on the near front turret (+x, by the seam), which both cameras frame.
    expect(d.flames.length).toBeGreaterThan(0);
    for (const f of d.flames) {
      expect(f.x).toBeGreaterThan(4);
      expect(f.z).toBeGreaterThan(-1);
    }
    expect(d.smoke.length).toBeGreaterThan(0);
    // The towers shoot from above the wall walk, off the board; the catapult stands behind your side.
    for (const spot of ['leftTower', 'rightTower'] as const) {
      const p = batterySpot(4, 0.5, spot);
      expect(Math.abs(p.x)).toBeGreaterThan(4);
      expect(p.y).toBeGreaterThan(0.56);
    }
    expect(batterySpot(4, 0.5, 'catapult').x).toBeLessThan(-4);
  });

  // covers: spec 0104 AC-13, AC-15 (the courtyard closed in on every side, the keep's throne).
  it('closes the courtyard in with walls on four sides and puts a throne in the keep', async () => {
    const { courtyardWalls, keepThrone } = await import('../src/render3d/siegeCastle');
    const yard = courtyardWalls(4);
    expect(yard.perches.length).toBeGreaterThan(0);
    yard.group.updateMatrixWorld(true);
    const xs = yard.group.children.map((c) => c.position.x);
    const zs = yard.group.children.map((c) => c.position.z);
    expect(Math.min(...xs)).toBeLessThan(-4);
    expect(Math.max(...xs)).toBeGreaterThan(4);
    expect(Math.min(...zs)).toBeLessThan(-4);
    expect(Math.max(...zs)).toBeGreaterThan(4);
    // Nothing of the walls stands on the board.
    for (const c of yard.group.children) {
      const onBoard = Math.abs(c.position.x) < 4 && Math.abs(c.position.z) < 4;
      expect(onBoard).toBe(false);
    }
    expect(keepThrone(4).children.length).toBeGreaterThan(0);
  });

  it('keeps every fixed ground height in the battle view on the ground helper', async () => {
    const { readFileSync } = await import('node:fs');
    // A literal height over the floor (`.setY(0.1)`, `.y = 0.12`, `position.set(x, 0.085, z)`, `this.v.set(x, 0.15, z)`) would leave an
    // effect under the raised half: heights go through `groundY`/`atGround`/`onGround` instead.
    const bad =
      /\.setY\(0(\.\d+)?\)(?!\.normalize)|\b[a-z]\.y = ([a-z]\.y = )?0\.\d+;|position\.set\([^,]+, 0\.0\d+, [^)]+\)|\bv\.set\([^,]+, 0\.\d+, [^)]+\)/;
    for (const f of ['BattleView3D.ts', 'castFx.ts', 'spellFx.ts', 'fx3d.ts']) {
      const lines = readFileSync(new URL(`../src/render3d/${f}`, import.meta.url), 'utf8').split('\n');
      const hits = lines.map((l, i) => [i + 1, l] as const).filter(([, l]) => bad.test(l));
      expect(hits.map(([n, l]) => `${f}:${n} ${l.trim()}`)).toEqual([]);
    }
  });
});
