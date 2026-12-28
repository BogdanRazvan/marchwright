import { describe, expect, it } from 'vitest';
import { drawStills } from '../src/ui/spriteStage';

/** A frame in which each picture takes `cost` ms to draw. */
function frame(
  figures: { seen: boolean; animate: boolean; drawnKey: string }[],
  cost: number,
  budget: number,
): number {
  let now = 0;
  let drawn = 0;
  drawStills(
    figures,
    (l) => {
      l.drawnKey = 'drawn';
      now += cost;
      drawn++;
    },
    () => now,
    budget,
  );
  return drawn;
}
const still = (seen = true): { seen: boolean; animate: boolean; drawnKey: string } => ({
  seen,
  animate: false,
  drawnKey: '',
});

describe('still portraits (the library froze for 18 s drawing them all at once)', () => {
  it('stops at the frame budget and goes on in the next frame', () => {
    const many = Array.from({ length: 10 }, () => still());
    expect(frame(many, 5, 12)).toBe(3);
    expect(frame(many, 5, 12)).toBe(3);
    expect(many.filter((l) => l.drawnKey).length).toBe(6);
  });

  it('draws at least one a frame, however slow', () => {
    expect(frame([still(), still()], 100, 12)).toBe(1);
  });

  it('leaves out what is off screen, already drawn, or animated', () => {
    const shown = still();
    const others = [still(false), { ...still(), drawnKey: 'x' }, { ...still(), animate: true }];
    expect(frame([...others, shown], 1, 12)).toBe(1);
    expect(shown.drawnKey).toBe('drawn');
  });
});
