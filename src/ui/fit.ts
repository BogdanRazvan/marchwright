import { useCallback, useRef } from 'react';

/** The smallest a dialog shrinks to fit (2026-12-07): below it, the screen scrolls instead. */
export const FIT_MIN = 0.6;

/** The scale that fits content `need` px tall into `avail` px: 1 when it fits, never under FIT_MIN. */
export function fitScale(need: number, avail: number): number {
  if (need <= 0 || avail <= 0 || need <= avail) return 1;
  return Math.max(FIT_MIN, avail / need);
}

/**
 * Every dialog fits one screen, so players never scroll (2026-12-07). Put the returned ref on the dialog:
 * when it is taller than its `.screen` leaves room for, it shrinks (the CSS `scale` property, so it still
 * composes with an entrance `transform` animation) and gives back the space it no longer uses, so it stays
 * centred and the screen gets no scrollbar.
 */
export function useFitScreen<T extends HTMLElement>(): (el: T | null) => void {
  const stop = useRef<(() => void) | null>(null);
  // A callback ref: the dialog may mount after the screen does (a screen can render nothing first).
  return useCallback((el: T | null) => {
    stop.current?.();
    stop.current = null;
    const host = el?.closest('.screen');
    if (!el || !(host instanceof HTMLElement)) return;
    const fit = (): void => {
      const cs = getComputedStyle(host);
      const avail = host.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      // offsetHeight is the layout height: neither `scale` nor the margins below change it.
      const h = el.offsetHeight;
      const s = fitScale(h, avail);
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
  }, []);
}
