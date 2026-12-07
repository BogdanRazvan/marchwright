import { describe, expect, it } from 'vitest';
import { GRAPHICS, capAllows, nextLevel, resolutionRatio, startLevel } from '../src/render3d/graphics';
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

describe('screen resolution (spec 0081)', () => {
  it('draws the chosen height across the window', () => {
    // A 1440-line window on a stage shown at full size: 720p halves the pixels, 2160p takes one and a half.
    expect(resolutionRatio(720, 1440, 1, 2)).toBeCloseTo(0.5);
    expect(resolutionRatio(2160, 1440, 1, 2)).toBeCloseTo(1.5);
    // The stage shown at half size draws half as many pixels per stage unit.
    expect(resolutionRatio(1080, 1080, 0.5, 1)).toBeCloseTo(0.5);
  });
  it('keeps the window pixels for Window, and stays in bounds', () => {
    expect(resolutionRatio(0, 1440, 1, 2)).toBe(2);
    expect(resolutionRatio(720, 100000, 1, 1)).toBe(0.25);
  });
  it('reaches the renderer from the menu', () => {
    setSettings({ resolution: 1440 });
    expect(GRAPHICS.resolution).toBe(1440);
    setSettings(DEFAULT_SETTINGS);
    expect(GRAPHICS.resolution).toBe(0);
  });
});
