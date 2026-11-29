import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  PIXEL,
  WheelSteps,
  clampLevel,
  defaultPixelScale,
  hexToRgb,
  lowResSize,
  nearestPaletteIndex,
  orthoHalfHeight,
  pixelLevels,
  snapToPixels,
  stepLevel,
} from '../src/render3d/pixel';
import { TEAM_COLOR, parseLook } from '../src/render3d/types';
import { isTyping, readLook, writeLook, type LookStorage } from '../src/ui/look';

describe('pixel look sizes (spec 0025)', () => {
  it('covers the buffer with k by k pixels', () => {
    const cases: [number, number, number][] = [
      [1080, 1920, 3],
      [1440, 2560, 4],
      [1000, 1600, 3],
      [600, 960, 2],
      [200, 300, 1],
    ];
    for (const [h, w, k] of cases) {
      const low = lowResSize(w, h, k);
      expect(low.w * k).toBeGreaterThanOrEqual(w);
      expect((low.w - 1) * k).toBeLessThan(w);
      expect(low.h * k).toBeGreaterThanOrEqual(h);
      expect((low.h - 1) * k).toBeLessThan(h);
    }
    expect(lowResSize(1000, 1000, 3)).toEqual({ w: 334, h: 334 });
  });

  it('frames the target like the perspective camera', () => {
    expect(orthoHalfHeight(22, 25)).toBeCloseTo(22 * Math.tan((12.5 * Math.PI) / 180), 10);
  });
});

describe('pixel look zoom by pixel size (spec 0026)', () => {
  // The ink look's framing at the battle's home orbit: distance 22, 25 degree lens.
  const home = 2 * orthoHalfHeight(22, 25);

  it('picks the default scale whose view best matches the ink framing', () => {
    expect(defaultPixelScale(1080, home)).toBe(3);
    expect(defaultPixelScale(1440, home)).toBe(4);
    expect(defaultPixelScale(900, home)).toBe(2);
    expect(defaultPixelScale(100, home)).toBe(1);
  });

  it('offers one level below to three above, never below 1', () => {
    expect(pixelLevels(3)).toEqual([2, 3, 4, 5, 6]);
    expect(pixelLevels(4)).toEqual([3, 4, 5, 6, 7]);
    expect(pixelLevels(2)).toEqual([1, 2, 3, 4, 5]);
    expect(pixelLevels(1)).toEqual([1, 2, 3, 4]);
  });

  it('moves one level per wheel step, zooming out to smaller scales, clamped', () => {
    const levels = pixelLevels(3);
    expect(stepLevel(levels, 3, 1)).toBe(2);
    expect(stepLevel(levels, 3, -1)).toBe(4);
    expect(stepLevel(levels, 2, 1)).toBe(2);
    expect(stepLevel(levels, 6, -2)).toBe(6);
    expect(clampLevel(levels, 9)).toBe(6);
    expect(clampLevel(levels, 1)).toBe(2);
  });

  it('keeps 40 scene pixels per world unit at every level', () => {
    expect(1 / PIXEL.worldPerPixel).toBe(40);
  });

  it('adds wheel delta up so small trackpad moves still make a step', () => {
    const w = new WheelSteps(100);
    expect(w.add(30)).toBe(0);
    expect(w.add(30)).toBe(0);
    expect(w.add(50)).toBe(1);
    expect(w.add(-250)).toBe(-2);
    expect(w.add(-50)).toBe(0);
    w.reset();
    expect(w.add(99)).toBe(0);
  });
});

describe('pixel look camera snap', () => {
  it('moves the camera onto whole scene pixels along its own axes only', () => {
    const right = new Vector3(1, 0, 1).normalize();
    const up = new Vector3(-0.3, 1, 0.3).normalize();
    const fwd = new Vector3().crossVectors(right, up).normalize();
    const px = 0.037;
    for (const start of [new Vector3(3.21, 7.7, -2.05), new Vector3(-0.004, 12.5, 9.999)]) {
      const p = snapToPixels(start.clone(), right, up, px);
      const r = p.dot(right) / px;
      const u = p.dot(up) / px;
      expect(Math.abs(r - Math.round(r))).toBeLessThan(1e-6);
      expect(Math.abs(u - Math.round(u))).toBeLessThan(1e-6);
      // Nothing moves along the view direction, and never by more than half a pixel per axis.
      expect(p.dot(fwd)).toBeCloseTo(start.dot(fwd), 9);
      expect(p.distanceTo(start)).toBeLessThanOrEqual(px);
    }
  });

  it('puts pixel edges on the grid for odd sized views (half pixel offset)', () => {
    const right = new Vector3(1, 0, 0);
    const up = new Vector3(0, 1, 0);
    const px = 0.025;
    const p = snapToPixels(new Vector3(0.0131, -0.4, 0), right, up, px, 0.5, 0);
    expect(p.x / px - 0.5).toBeCloseTo(Math.round(p.x / px - 0.5), 9);
    expect(p.y / px).toBeCloseTo(Math.round(p.y / px), 9);
    // A view 7 pixels wide centred there has its left edge on a whole pixel.
    const left = p.x - 3.5 * px;
    expect(left / px).toBeCloseTo(Math.round(left / px), 9);
  });
});

describe('pixel look palette', () => {
  it('has 32 valid colours, ink first, both team colours exactly', () => {
    expect(PIXEL.palette).toHaveLength(32);
    for (const h of PIXEL.palette) expect(h).toMatch(/^#[0-9a-f]{6}$/);
    expect(new Set(PIXEL.palette).size).toBe(32);
    expect(PIXEL.palette).toContain(TEAM_COLOR.player);
    expect(PIXEL.palette).toContain(TEAM_COLOR.enemy);
  });

  it('maps a palette colour to itself and nearby colours to it', () => {
    PIXEL.palette.forEach((h, i) => expect(nearestPaletteIndex(hexToRgb(h))).toBe(i));
    const [r, g, b] = hexToRgb(TEAM_COLOR.player);
    expect(PIXEL.palette[nearestPaletteIndex([r + 0.01, g - 0.01, b])]).toBe(TEAM_COLOR.player);
  });
});

describe('look setting', () => {
  const mem = (init: Record<string, string> = {}): LookStorage & { data: Record<string, string> } => ({
    data: { ...init },
    getItem(k) {
      return this.data[k] ?? null;
    },
    setItem(k, v) {
      this.data[k] = v;
    },
  });
  const broken: LookStorage = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };

  it('defaults to ink, keeps pixel, and reads anything else as ink', () => {
    expect(readLook(mem())).toBe('ink');
    expect(readLook(mem({ 'marchwright.look': 'pixel' }))).toBe('pixel');
    expect(readLook(mem({ 'marchwright.look': 'PIXEL' }))).toBe('ink');
    expect(readLook(null)).toBe('ink');
    expect(readLook(broken)).toBe('ink');
    expect(parseLook(42)).toBe('ink');
  });

  it('writes the choice back, and survives a storage that throws', () => {
    const s = mem();
    writeLook('pixel', s);
    expect(readLook(s)).toBe('pixel');
    expect(() => writeLook('pixel', broken)).not.toThrow();
  });

  it('knows when the player is typing', () => {
    expect(isTyping({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isTyping({ tagName: 'textarea' } as unknown as EventTarget)).toBe(true);
    expect(isTyping({ tagName: 'SELECT' } as unknown as EventTarget)).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(isTyping({ tagName: 'DIV', isContentEditable: false } as unknown as EventTarget)).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});
