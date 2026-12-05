/**
 * What the panel games share (spec 0059 step 6): a frame loop, keys, and the motion speed. Animation may
 * use frame time; outcomes come from the rolls stored in the phase and the score sent to the core.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/** With reduced motion, timed games run their motion at 0.7× over the same duration. */
export function motionScale(): number {
  if (typeof window === 'undefined' || !window.matchMedia) return 1;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.7 : 1;
}

/** `later(fn, ms)`: a timeout that is cleared if the panel unmounts first (a late finish is a no-op anyway). */
export function useLater(): (fn: () => void, ms: number) => void {
  const ids = useRef(new Set<number>());
  useEffect(() => {
    const live = ids.current;
    return () => {
      for (const id of live) window.clearTimeout(id);
      live.clear();
    };
  }, []);
  return (fn, ms) => {
    const id = window.setTimeout(() => {
      ids.current.delete(id);
      fn();
    }, ms);
    ids.current.add(id);
  };
}

/** Calls `step(dt)` each frame while `running`, and redraws. `dt` is in seconds, at most 1/20. */
export function useLoop(running: boolean, step: (dt: number) => void): void {
  const ref = useRef(step);
  useLayoutEffect(() => {
    ref.current = step;
  });
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let id = 0;
    const frame = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ref.current(dt);
      redraw((n) => (n + 1) % 1_000_000);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [running]);
}

/** Key handlers while the panel is up; Space and the arrows don't scroll the page. */
export function useKeys(
  down: (key: string, e: KeyboardEvent) => void,
  up?: (key: string, e: KeyboardEvent) => void,
): void {
  const ref = useRef({ down, up });
  useLayoutEffect(() => {
    ref.current = { down, up };
  });
  useEffect(() => {
    const game = (k: string): boolean => k === ' ' || k.startsWith('Arrow');
    const onDown = (e: KeyboardEvent): void => {
      // Keys typed into a slider or button belong to it, except Space on the play area.
      const t = e.target as HTMLElement | null;
      if (t && t.tagName === 'INPUT') return;
      // A focused button already answers Space and Enter with a click.
      if (t && t.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
      if (game(e.key)) e.preventDefault();
      // A held key fires once (a repeat could roll the bones into a skull); held arrows still step a slider.
      if (e.repeat && !e.key.startsWith('Arrow')) return;
      ref.current.down(e.key, e);
    };
    const onUp = (e: KeyboardEvent): void => ref.current.up?.(e.key, e);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);
}

/** 0 → 1 → 0 as `u` runs on: a target sweeping across a lane and back. */
export const sweep = (u: number): number => {
  const m = ((u % 2) + 2) % 2;
  return m <= 1 ? m : 2 - m;
};

export interface GameProps {
  /** A skill game's score, sent once. */
  readonly finish: (score: number) => void;
}
