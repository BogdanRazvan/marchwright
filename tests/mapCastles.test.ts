import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { actArena } from '../src/core';
import { newRun } from '../src/core/run/run';
import { CASTLE_RX, CASTLE_RY, castleMark } from '../src/ui/mapCastles';
import { sceneryInput } from '../src/ui/mapLand';
import { drawScenery } from '../src/ui/mapScenery';

/** The centre of each castle drawn: its banner pole stands over the keep, at the foot's x. */
const castles = (svg: string): { x: number; foot: number }[] =>
  [...svg.matchAll(/<g class="ml-castle"><ellipse cx="([\d.-]+)" cy="([\d.-]+)"/g)].map((m) => ({
    x: Number(m[1]) - 4,
    foot: Number(m[2]) - 2,
  }));

// Spec 0097: every siege node has a castle on a crag beside it on the act map.
describe('siege castles on the map', () => {
  const ctx = createGameCtx();

  it('draws a castle in the map ink, named, as its own landmark', () => {
    const m = castleMark(100, 100, 'summer', 'Ravenhold');
    expect(m.svg).toContain('ml-castle');
    expect(m.svg).not.toContain('ml-arena');
    expect(m.name).toBe('Ravenhold');
    expect(castleMark(100, 100, 'winter', 'x').svg).not.toBe(m.svg);
  });

  it('puts one castle by each siege node, clear of every place and road, and leaves the arena alone', async () => {
    let sieges = 0;
    let drawn = 0;
    // 30 maps over three sizes, the smallest crowded: every siege still finds room for its castle.
    for (let i = 0; i < 30; i++) {
      const [W, H] = (
        [
          [1600, 900],
          [1700, 760],
          [1280, 720],
        ] as const
      )[i % 3] ?? [1600, 900];
      const run = newRun(ctx, i + 1);
      const arena = actArena(ctx, run.seed, run.act);
      const input = sceneryInput(run.map, run.seed, run.act, W, H, arena);
      const scene = drawScenery(input);
      const siegePlaces = input.places.filter((p) => p.kind === 'siege');
      const found = castles(scene.land);
      sieges += siegePlaces.length;
      drawn += found.length;
      expect(found.length, `seed ${i + 1}`).toBe(siegePlaces.length);
      expect(scene.land.split('ml-castle-road').length - 1).toBe(siegePlaces.length);
      // Named, never with a town's name.
      const { NAMES } = await import('../src/ui/mapLandmarks');
      for (const town of NAMES.town) expect(scene.land).not.toContain(`${town} Castle`);
      for (const c of found) {
        const cy = c.foot - CASTLE_RY;
        // Beside a siege node: within the placement search's outer ring (330 on a crowded map).
        expect(
          Math.min(...siegePlaces.map((p) => Math.hypot(p.x - c.x, p.y - cy))),
          `seed ${i + 1} ${W}x${H}`,
        ).toBeLessThanOrEqual(331);
        // Off every place.
        for (const p of input.places)
          expect(Math.hypot(p.x - c.x, p.y - cy)).toBeGreaterThan(p.r + CASTLE_RY);
        // Off every road: no point along a road inside the castle's room.
        for (const r of input.roads)
          for (let t = 0; t <= 1; t += 0.05) {
            const x = r.a.x + (r.b.x - r.a.x) * t;
            const y = r.a.y + (r.b.y - r.a.y) * t;
            expect(((x - c.x) / CASTLE_RX) ** 2 + ((y - cy) / CASTLE_RY) ** 2).toBeGreaterThan(0.5);
          }
      }
      // The siege castles never take the boss arena's place.
      const noSieges = { ...input, places: input.places.map((p) => ({ x: p.x, y: p.y, r: p.r })) };
      const arenas = (s: string): number => s.split('ml-arena').length - 1;
      expect(arenas(scene.land)).toBe(arenas(drawScenery(noSieges).land));
      expect(castles(drawScenery(noSieges).land)).toHaveLength(0);
    }
    expect(sieges).toBeGreaterThan(0);
    expect(drawn).toBe(sieges);
  }, 60000);
});
