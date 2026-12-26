import { useCallback, useRef } from 'react';
import { useStage } from './Stage';

/** The smallest text in the game's CSS, on the 1920x1080 stage (`tests/smallText.test.ts`). */
export const SMALLEST_TEXT = 14;
/** The smallest text may get on the screen itself, in pixels (spec 0165). A Steam Deck shows the stage at two thirds. */
const READABLE = 9;

/** The smallest a dialog shrinks on a stage drawn at `stage`: below it, the screen scrolls instead. */
export function fitMin(stage: number): number {
  return Math.min(1, Math.max(0.6, READABLE / (SMALLEST_TEXT * stage)));
}

/** The scale that fits content `need` px tall into `avail` px: 1 when it fits, never under `min`. */
export function fitScale(need: number, avail: number, min: number): number {
  if (need <= 0 || avail <= 0 || need <= avail) return 1;
  return Math.max(min, avail / need);
}

/**
 * Every dialog fits one screen, so players never scroll (2026-12-07). Put the returned ref on the dialog:
 * when it is taller than its `.screen` leaves room for, it shrinks (the CSS `scale` property, so it still
 * composes with an entrance `transform` animation) and gives back the space it no longer uses, so it stays
 * centred and the screen gets no scrollbar.
 */
export function useFitScreen<T extends HTMLElement>(): (el: T | null) => void {
  const min = fitMin(useStage().scale);
  const stop = useRef<(() => void) | null>(null);
  // A callback ref: the dialog may mount after the screen does (a screen can render nothing first).
  return useCallback(
    (el: T | null) => {
      stop.current?.();
      stop.current = null;
      const host = el?.closest('.screen');
      if (!el || !(host instanceof HTMLElement)) return;
      const fit = (): void => {
        const cs = getComputedStyle(host);
        const avail = host.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        // offsetHeight is the layout height: neither `scale` nor the margins below change it.
        const h = el.offsetHeight;
        const s = fitScale(h, avail, min);
        el.style.scale = s < 1 ? String(s) : '';
        const m = s < 1 ? `${(-h * (1 - s)) / 2}px` : '';
        el.style.marginTop = m;
        el.style.marginBottom = m;
      };
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      ro.observe(host);
      fit();
      stop.current = () => ro.disconnect();
    },
    [min],
  );
}
