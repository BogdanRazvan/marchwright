import { describe, expect, it } from 'vitest';
import { arrowPath, midRoad, roadPath } from '../src/ui/mapRoads';

// Spec 0062: roads ease out of and into their places; a lane crossing carries a bridge halfway.
describe('map roads', () => {
  it('draws a road leaving and entering its places level', () => {
    expect(roadPath({ x: 0, y: 0 }, { x: 100, y: 50 })).toBe('M0 0C50 0 50 50 100 50');
  });

  it('stands the bridge halfway, turned along the road', () => {
    expect(midRoad({ x: 0, y: 0 }, { x: 100, y: 0 })).toEqual({ x: 50, y: 0, angle: 0 });
    const m = midRoad({ x: 0, y: 0 }, { x: 100, y: 50 });
    expect(m.x).toBe(50);
    expect(m.y).toBe(25);
    expect(m.angle).toBeCloseTo(45, 5);
  });

  // Spec 0062, round 4: the arrow's point lands on the target's ring, near or far, so it always shows.
  it.each([
    [88, 4],
    [88, 264],
    [88, -264],
    [44, -120],
  ])('points an arrow at the rim of the place %i, %i away', (x, y) => {
    const pts = arrowPath({ x: 0, y: 0 }, { x, y }, 37, 20)
      .slice(1, -1)
      .split('L')
      .map((p) => p.split(' ').map(Number) as [number, number]);
    const reach = pts.map(([px, py]) => Math.hypot(px - x, py - y));
    const near = Math.min(...reach);
    expect(near).toBeGreaterThanOrEqual(36);
    expect(near).toBeLessThan(40);
    expect(reach[(pts.length - 1) / 2]).toBeLessThan(40);
    expect(pts.flat().every(Number.isFinite)).toBe(true);
  });
});
