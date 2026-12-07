import { describe, expect, it } from 'vitest';
import { holdWipe, WIPE, wipeHeld, wipeRadius, wipes } from '../src/ui/components/ScreenWipe';
import { DIRECTOR, sweepAt } from '../src/render3d/director';

describe('ink wipe between screens (spec 0070 D)', () => {
  it('wipes on a screen change, not into the fight from its board', () => {
    expect(wipes('map', 'prepare')).toBe(true);
    expect(wipes('battle', 'map')).toBe(true);
    expect(wipes('prepare', 'battle')).toBe(false);
    expect(wipes('map', 'map')).toBe(false);
    expect(wipes(undefined, 'map')).toBe(false);
  });
  it('grows from nothing to past the farthest corner', () => {
    expect(wipeRadius(0, 1000)).toBe(0);
    expect(wipeRadius(1, 1000)).toBe(1000 + WIPE.edge);
    expect(wipeRadius(0.25, 1000)).toBeLessThan(wipeRadius(0.5, 1000));
  });
  it('stays shut while a screen is building, until every hold is released once', () => {
    expect(wipeHeld()).toBe(false);
    const a = holdWipe();
    const b = holdWipe();
    a();
    a();
    expect(wipeHeld()).toBe(true);
    b();
    expect(wipeHeld()).toBe(false);
    expect(WIPE.holdMs).toBeGreaterThan(WIPE.ms);
  });
});

describe('the fight from its board (spec 0070 E)', () => {
  it('sweeps out and back, starting and ending on the placement view', () => {
    expect(sweepAt(0)).toBe(0);
    expect(sweepAt(1)).toBeCloseTo(0);
    expect(sweepAt(0.5)).toBeCloseTo(DIRECTOR.sweepDeg);
  });
});
