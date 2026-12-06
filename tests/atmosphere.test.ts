import { describe, expect, it } from 'vitest';
import { ARENA_THEME_IDS } from '../src/render3d/arenaThemes';
import { AIR_MAX_OPACITY, ATMOSPHERE, windDrift, windSpeed } from '../src/render3d/atmosphere';

describe('arena air (spec 0070 I, J, M)', () => {
  it('every arena has its air and grade', () => {
    for (const id of ARENA_THEME_IDS) expect(ATMOSPHERE[id]).toBeDefined();
  });
  it('keeps fog and the horizon glow faint, so the interface stays clear', () => {
    for (const id of ARENA_THEME_IDS) {
      const a = ATMOSPHERE[id];
      expect(a.glow.opacity).toBeLessThanOrEqual(AIR_MAX_OPACITY);
      if (a.fog) expect(a.fog.opacity).toBeLessThanOrEqual(AIR_MAX_OPACITY);
    }
  });
  it('grades gently: no channel pushed or pulled hard', () => {
    for (const id of ARENA_THEME_IDS) {
      const g = ATMOSPHERE[id].grade;
      for (const v of g.lift) expect(Math.abs(v)).toBeLessThanOrEqual(0.04);
      for (const v of g.gain) expect(Math.abs(v - 1)).toBeLessThanOrEqual(0.15);
      expect(Math.abs(g.sat - 1)).toBeLessThanOrEqual(0.15);
    }
  });
  it('gives the ember pit ash, the glade leaves and fireflies, the frost hall gusting snow', () => {
    expect(ATMOSPHERE.ember_pit.weather).toContain('ash');
    expect(ATMOSPHERE.forest_glade.weather).toEqual(expect.arrayContaining(['leaves', 'fireflies']));
    expect(ATMOSPHERE.frost_hall.weather).toContain('snowGusts');
  });
  it('drifts with the wind: the drift grows at the wind speed, faster in a gust', () => {
    for (const t of [0, 3, 6.04, 11]) {
      const slope = (windDrift(t + 1e-3) - windDrift(t - 1e-3)) / 2e-3;
      expect(slope).toBeCloseTo(windSpeed(t), 3);
    }
    expect(windSpeed(Math.PI / 2 / 0.26)).toBeGreaterThan(windSpeed(0) * 5);
  });
});
