import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import {
  PIXEL,
  WheelSteps,
  hexToRgb,
  lowResSize,
  nearestPaletteIndex,
  nearestStep,
  orthoHalfHeight,
  pixelScale,
  snapToPixels,
  zoomSteps,
} from '../src/render3d/pixel';
import { TEAM_COLOR, parseLook } from '../src/render3d/types';
import { isTyping, readLook, writeLook, type LookStorage } from '../src/ui/look';

describe('pixel look sizes (spec 0025)', () => {
  it('picks a whole number scale near 360 tall and covers the buffer with k by k pixels', () => {
    const cases: [number, number, number][] = [
      [1080, 1920, 3],
      [1440, 2560, 4],
      [1000, 1600, 3],
      [600, 960, 2],
      [200, 300, 1],
    ];
    for (const [h, w, k] of cases) {
      expect(pixelScale(h)).toBe(k);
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

describe('pixel look zoom steps', () => {
  it('spreads five steps over a board range, middle one in the centre', () => {
    const s = zoomSteps(11, 32);
    expect(s).toEqual([11, 16.25, 21.5, 26.75, 32]);
    expect(nearestStep(s, 22)).toBe(2);
    expect(nearestStep(s, 0)).toBe(0);
    expect(nearestStep(s, 99)).toBe(4);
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
