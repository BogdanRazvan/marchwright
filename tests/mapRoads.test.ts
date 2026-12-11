import { describe, expect, it } from 'vitest';
import { midRoad, roadPath } from '../src/ui/mapRoads';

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
});
