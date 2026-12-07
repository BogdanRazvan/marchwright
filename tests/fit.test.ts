import { describe, expect, it } from 'vitest';
import { FIT_MIN, fitScale } from '../src/ui/fit';

describe('fitScale: dialogs fit one screen', () => {
  it('leaves a dialog that fits alone', () => {
    expect(fitScale(800, 960)).toBe(1);
    expect(fitScale(960, 960)).toBe(1);
  });
  it('shrinks a taller dialog to the room there is', () => {
    expect(fitScale(1200, 960)).toBeCloseTo(0.8);
  });
  it('never shrinks past the floor; the screen scrolls past it', () => {
    expect(fitScale(5000, 960)).toBe(FIT_MIN);
  });
  it('ignores sizes not measured yet', () => {
    expect(fitScale(0, 960)).toBe(1);
    expect(fitScale(1200, 0)).toBe(1);
  });
});
