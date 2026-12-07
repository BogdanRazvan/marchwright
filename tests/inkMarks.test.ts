import { describe, expect, it } from 'vitest';
import type { InkMark } from '../src/art/spellLook';
import { Brush, paintMark } from '../src/render3d/inkMarks';

/** A 2D context that records the fills, enough for the brush. */
function recorder(): { ctx: CanvasRenderingContext2D; fills: string[] } {
  const fills: string[] = [];
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    beginPath: () => undefined,
    arc: () => undefined,
    fill() {
      fills.push(String(ctx.fillStyle));
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, fills };
}

const MARKS: InkMark[] = [
  'dashes',
  'hanko',
  'bloom',
  'enso',
  'slash',
  'splat',
  'frost',
  'rune',
  'crack',
  'wave',
  'line',
  'sun',
];

describe('ink marks (spec 0091)', () => {
  it('paints each mark in ink and the accent, with a write order from 0 to 1', () => {
    for (const mark of MARKS) {
      const c = recorder();
      const o = recorder();
      paintMark(new Brush(c.ctx, o.ctx), mark, '#c8281e');
      expect(c.fills.length, mark).toBeGreaterThan(10);
      expect(c.fills, mark).toContain('#c8281e');
      expect(o.fills.length, mark).toBe(c.fills.length);
      const order = o.fills.map((f) => Number(/rgb\((\d+)/.exec(f)?.[1]));
      expect(Math.min(...order), mark).toBeGreaterThanOrEqual(0);
      expect(Math.max(...order), mark).toBeLessThanOrEqual(255);
      // Written over time, not all at once (a seal's stamp is the exception: it lands in one press).
      expect(new Set(order).size, mark).toBeGreaterThan(3);
    }
  });

  it('paints the same mark the same way every time', () => {
    const a = recorder();
    const b = recorder();
    paintMark(new Brush(a.ctx, recorder().ctx), 'dashes', '#2f8a6e');
    paintMark(new Brush(b.ctx, recorder().ctx), 'dashes', '#2f8a6e');
    expect(a.fills).toEqual(b.fills);
  });
});
