import { describe, expect, it } from 'vitest';
import { pixelSize } from '../src/ui/spriteStage';

const box = (w: number, h: number) => ({ x0: 0, y0: 0, x1: w, y1: h });
/** A recruit card's canvas: 160 by 120, the figure filling 84% of its height. */
const onCard = (w: number, h: number, snug: boolean, crop = 0) =>
  pixelSize(box(w, h), 160, 120, 0.84, crop, snug);

describe('the size of a figure on a card', () => {
  it('a unit that fits is drawn at two pixels, snug or not', () => {
    expect(onCard(40, 50, false)).toBe(2);
    expect(onCard(40, 50, true)).toBe(2);
  });

  it('a unit a little too tall (the Ringmaster on his podium) shrinks a little, not to half', () => {
    expect(onCard(34, 60, false)).toBe(1);
    expect(onCard(34, 60, true)).toBeCloseTo(1.84, 2);
  });

  it('a snug figure always fits its canvas', () => {
    for (const [w, h] of [
      [64, 76],
      [96, 70],
      [109, 97],
      [40, 90],
    ] as const) {
      const s = onCard(w, h, true);
      expect(w * s).toBeLessThanOrEqual(160);
      expect(h * s).toBeLessThanOrEqual(120 * 0.92 + 1e-9);
    }
  });

  it('a raised weapon may still leave the card, but a unit that must shrink (the Trebuchet) shows whole', () => {
    expect(onCard(40, 70, true, 0.3)).toBe(2);
    expect(97 * onCard(109, 97, true, 0.3)).toBeLessThanOrEqual(120 * 0.92 + 1e-9);
  });
});
