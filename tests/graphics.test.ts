import { describe, expect, it } from 'vitest';
import {
  GRAPHICS,
  RESOLUTION_IDS,
  capAllows,
  frameIn,
  nextLevel,
  resolutionRatio,
  resolutionSize,
  startLevel,
} from '../src/render3d/graphics';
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
    setSettings({ resolution: '3440x1440' });
    expect(GRAPHICS.resolution).toBe('3440x1440');
    setSettings(DEFAULT_SETTINGS);
    expect(GRAPHICS.resolution).toBe('window');
  });
});

describe('resolution shapes (spec 0082)', () => {
  it('offers 16:9, 16:10 and 21:9 sizes', () => {
    expect(RESOLUTION_IDS).toContain('1920x1200');
    expect(RESOLUTION_IDS).toContain('3440x1440');
    expect(resolutionSize('2560x1080')).toEqual({ w: 2560, h: 1080 });
    expect(resolutionSize('window')).toBeNull();
  });
  it('letterboxes a 21:9 frame in a 16:9 window and pillarboxes 16:10', () => {
    expect(frameIn(1920, 1080, '2560x1080')).toEqual({ left: 0, top: 135, w: 1920, h: 810 });
    expect(frameIn(1920, 1080, '1920x1200')).toEqual({ left: 96, top: 0, w: 1728, h: 1080 });
    expect(frameIn(1920, 1080, 'window')).toEqual({ left: 0, top: 0, w: 1920, h: 1080 });
    expect(frameIn(1920, 1080, '1280x720')).toEqual({ left: 0, top: 0, w: 1920, h: 1080 });
  });
});
