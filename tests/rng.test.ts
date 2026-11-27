import { describe, expect, it } from 'vitest';
import { createRng, hashSeed } from '../src/core/rng';

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const xs = Array.from({ length: 100 }, () => a.next());
    const ys = Array.from({ length: 100 }, () => b.next());
    expect(xs).toEqual(ys);
  });

  it('resumes from a persisted state', () => {
    const a = createRng(7);
    a.next();
    a.next();
    const resumed = createRng(a.state());
    expect(resumed.next()).toBe(a.next());
  });

  it('stays in range', () => {
    const r = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(-2, 3);
      expect(v).toBeGreaterThanOrEqual(-2);
      expect(v).toBeLessThanOrEqual(3);
      const f = r.next();
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
    }
  });

  it('weighted never returns zero-weight entries', () => {
    const r = createRng(3);
    for (let i = 0; i < 500; i++)
      expect(
        r.weighted([
          ['a', 0],
          ['b', 1],
          ['c', 0],
        ]),
      ).toBe('b');
  });

  it('hashSeed separates inputs', () => {
    expect(hashSeed(1, 'battle', '3:2', 0)).toBe(hashSeed(1, 'battle', '3:2', 0));
    expect(hashSeed(1, 'battle', '3:2', 0)).not.toBe(hashSeed(1, 'battle', '3:2', 1));
    expect(hashSeed(12, 'a')).not.toBe(hashSeed(1, '2a'));
  });
});
