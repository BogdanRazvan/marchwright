import { describe, expect, it } from 'vitest';
import { pennantFold, pennantFrames, pennantPath } from '../src/ui/pennant';

// Spec 0062 (2026-12-05): the pennant where you stand ripples; every frame must share one shape.
describe('pennant', () => {
  const commands = (d: string): string => d.replace(/[-\d. ]+/g, '');

  it('stays fixed at the pole and ripples toward the tail', () => {
    const a = pennantPath(0);
    const b = pennantPath(Math.PI / 2);
    expect(a.startsWith('M0 0')).toBe(true);
    expect(b.startsWith('M0 0')).toBe(true);
    expect(a).not.toBe(b);
  });

  it('gives every frame the same commands, so the browser can morph between them', () => {
    const frames = pennantFrames(pennantPath).split(';');
    expect(frames).toHaveLength(5);
    expect(new Set(frames.map(commands)).size).toBe(1);
    expect(frames[0]).toBe(frames[4]);
    expect(new Set(pennantFrames(pennantFold).split(';').map(commands)).size).toBe(1);
  });
});
