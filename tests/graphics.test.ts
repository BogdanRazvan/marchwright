import { describe, expect, it } from 'vitest';
import { GRAPHICS, capAllows, nextLevel, startLevel } from '../src/render3d/graphics';
import { DEFAULT_SETTINGS, setSettings } from '../src/ui/settings';

describe('auto quality (spec 0070 A)', () => {
  it('steps down when frames stay slow', () => {
    expect(nextLevel(2, 40, 0)).toBe(1);
    expect(nextLevel(0, 40, 0)).toBe(0);
  });
  it('steps back up when frames stay fast, after a hold since the last drop', () => {
    expect(nextLevel(1, 12, 20000)).toBe(2);
    expect(nextLevel(1, 12, 3000)).toBe(1);
    expect(nextLevel(2, 12, 99999)).toBe(2);
  });
  it('keeps its level in between', () => {
    expect(nextLevel(1, 22, 99999)).toBe(1);
  });
  it('fixed modes start at their level', () => {
    expect(startLevel('low')).toBe(0);
    expect(startLevel('medium')).toBe(1);
    expect(startLevel('high')).toBe(2);
    expect(startLevel('auto')).toBe(2);
  });
});

describe('frame cap (spec 0070 N)', () => {
  it('draws every frame with no cap', () => {
    expect(capAllows(1000, 999, 0)).toBe(true);
  });
  it('draws every other 60 Hz frame at 30', () => {
    expect(capAllows(1016.7, 1000, 30)).toBe(false);
    expect(capAllows(1033.3, 1000, 30)).toBe(true);
  });
  it('lets a 60 Hz display through at 60', () => {
    expect(capAllows(1016.6, 1000, 60)).toBe(true);
  });
});

describe('graphics settings reach the renderer', () => {
  it('pushes the menu choices into GRAPHICS', () => {
    setSettings({
      quality: 'low',
      resolutionScale: 0.75,
      frameCap: 30,
      reduceMotion: true,
      directorCamera: false,
    });
    expect(GRAPHICS).toMatchObject({
      quality: 'low',
      resolutionScale: 0.75,
      frameCap: 30,
      reduceMotion: true,
      director: false,
    });
    setSettings(DEFAULT_SETTINGS);
    expect(GRAPHICS.quality).toBe('auto');
    expect(GRAPHICS.director).toBe(true);
  });
});
