import { afterEach, describe, expect, it, vi } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';
import { stillOf } from '../src/art/sprites/still';
import { drawStills } from '../src/ui/spriteStage';
import { nextStill, StillPool } from '../src/ui/stillPool';

/** A frame in which each picture takes `cost` ms to draw. */
function frame(figures: { drawn: boolean; can: boolean }[], cost: number, budget: number): number {
  let now = 0;
  let drawn = 0;
  drawStills(
    figures,
    (l) => l.can && !l.drawn,
    (l) => {
      l.drawn = true;
      now += cost;
      drawn++;
    },
    () => now,
    budget,
  );
  return drawn;
}
const still = (can = true): { drawn: boolean; can: boolean } => ({ drawn: false, can });

describe('still portraits (the library froze for 18 s drawing them all at once)', () => {
  it('stops at the frame budget and goes on in the next frame', () => {
    const many = Array.from({ length: 10 }, () => still());
    expect(frame(many, 5, 12)).toBe(3);
    expect(frame(many, 5, 12)).toBe(3);
    expect(many.filter((l) => l.drawn).length).toBe(6);
  });

  it('draws at least one a frame, however slow, and skips what it may not draw', () => {
    expect(frame([still(false), still(), still()], 100, 12)).toBe(1);
  });

  const orderOf = (count: number, onScreen: readonly number[]): number[] => {
    const list = Array.from({ length: count }, (_, id) => ({
      id,
      seen: onScreen.includes(id),
      built: false,
    }));
    const order: number[] = [];
    for (;;) {
      const l = nextStill(list, (x) => !x.built);
      if (!l) return order;
      l.built = true;
      order.push(l.id);
    }
  };

  it('builds what is on screen first, then what is below it, then what is above', () => {
    expect(orderOf(6, [2, 3])).toEqual([2, 3, 4, 5, 1, 0]);
    expect(orderOf(3, [])).toEqual([2, 1, 0]);
  });

  it('goes on down the list when the last figure is always on screen, as in the library', () => {
    expect(orderOf(7, [0, 1, 6])).toEqual([0, 1, 6, 2, 3, 4, 5]);
  });

  it('is the same picture the page would compose', () => {
    const def = SPRITE_DEFS['knight']!;
    const s = stillOf(def);
    expect(s.rgba).toEqual(composeFrame(def, 'idle', 0, 'player').rgba);
    expect(s.box.x1).toBeGreaterThan(s.box.x0);
    expect(s.box.y1).toBeLessThanOrEqual(s.h);
  });
});

describe('the workers that build them', () => {
  class FakeWorker {
    static made: FakeWorker[] = [];
    onmessage: ((e: { data: unknown }) => void) | null = null;
    onerror: (() => void) | null = null;
    sent: unknown[] = [];
    ended = false;
    constructor() {
      FakeWorker.made.push(this);
    }
    postMessage(m: unknown): void {
      this.sent.push(m);
    }
    terminate(): void {
      this.ended = true;
    }
  }
  const setup = (): { pool: StillPool<string>; done: string[] } => {
    FakeWorker.made = [];
    vi.stubGlobal('Worker', FakeWorker);
    vi.stubGlobal('navigator', { hardwareConcurrency: 8 });
    vi.useFakeTimers();
    const done: string[] = [];
    return { pool: new StillPool<string>((k) => done.push(k)), done };
  };
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const one = (key: string) => ({ key, job: { unit: key, wolf: false } });

  it('get work once loaded, hand it back, and stop when nothing waits', () => {
    const { pool, done } = setup();
    pool.start();
    const w = FakeWorker.made[0]!;
    expect(FakeWorker.made.length).toBe(3);
    expect(pool.running).toBe(false);
    for (const m of FakeWorker.made) m.onmessage?.({ data: { still: null } });
    expect(pool.running).toBe(true);
    const queue = ['a', 'b', 'c', 'd'];
    const next = () => (queue.length ? one(queue.shift()!) : undefined);
    pool.feed(next);
    expect(queue).toEqual(['d']);
    expect(pool.isBuilding('a')).toBe(true);
    for (const m of FakeWorker.made) m.onmessage?.({ data: { still: {} } });
    expect([...done].sort()).toEqual(['a', 'b', 'c']);
    pool.feed(next);
    for (const m of FakeWorker.made) if (m.sent.length === 2) m.onmessage?.({ data: { still: {} } });
    pool.feed(next);
    vi.advanceTimersByTime(11_000);
    expect(w.ended).toBe(true);
    expect(pool.running).toBe(false);
  });

  it('give way to the page when one breaks', () => {
    const { pool } = setup();
    pool.start();
    FakeWorker.made[0]!.onmessage?.({ data: { still: null } });
    FakeWorker.made[1]!.onerror?.();
    expect(pool.running).toBe(false);
    expect(FakeWorker.made.every((w) => w.ended)).toBe(true);
    pool.start();
    expect(FakeWorker.made.length).toBe(3);
  });
});
