import { describe, expect, it } from 'vitest';
import { fitMin, fitScale } from '../src/ui/fit';

describe('fitScale: dialogs fit one screen', () => {
  it('leaves a dialog that fits alone', () => {
    expect(fitScale(800, 960, 0.6)).toBe(1);
    expect(fitScale(960, 960, 0.6)).toBe(1);
  });
  it('shrinks a taller dialog to the room there is', () => {
    expect(fitScale(1200, 960, 0.6)).toBeCloseTo(0.8);
  });
  it('never shrinks past the floor; the screen scrolls past it', () => {
    expect(fitScale(5000, 960, 0.7)).toBe(0.7);
  });
  it('ignores sizes not measured yet', () => {
    expect(fitScale(0, 960, 0.6)).toBe(1);
    expect(fitScale(1200, 0, 0.6)).toBe(1);
  });
  it('keeps the smallest text at 9 pixels or more, so a small screen scrolls sooner (spec 0165)', () => {
    const deck = 1280 / 1920;
    expect(14 * deck * fitMin(deck)).toBeCloseTo(9);
    expect(fitMin(1)).toBeCloseTo(9 / 14);
    expect(fitMin(2)).toBe(0.6);
    expect(fitMin(0.4)).toBe(1);
  });
});
