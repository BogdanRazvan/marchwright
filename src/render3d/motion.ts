/**
 * Weighted steps (spec 0070 C): how far along a step between two cells a unit is, from the step's
 * linear progress. A step that starts from rest eases in, one that comes to rest eases out; inside a
 * chained walk the speed carries straight through (the slope at a joined end is 1), so a long walk
 * never stutters at every cell.
 */
export function weightedStep(m: number, easeIn: boolean, easeOut: boolean): number {
  const t = Math.min(1, Math.max(0, m));
  if (easeIn && easeOut) return t * t * (3 - 2 * t);
  if (easeIn) return t * t * (2 - t);
  if (easeOut) return 1 - (1 - t) * (1 - t) * (1 + t);
  return t;
}

/** A small hop per cell while walking (0 at each cell, 1 midway): the body's weight shifting. */
export function stepBob(m: number): number {
  return Math.sin(Math.PI * Math.min(1, Math.max(0, m)));
}
