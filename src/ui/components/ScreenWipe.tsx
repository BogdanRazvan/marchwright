/**
 * The ink wipe between screens (spec 0070 D): when the run moves to another screen, the new one opens
 * through a hole of ink growing from where you last pressed (about 420 ms), its edge soft like wet ink.
 * Under reduced motion it is a 150 ms fade instead. Placement into its fight needs no wipe: that one is
 * one continuous scene (spec 0070 E).
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { calmMotion } from '../../render3d/graphics';
import { useGame } from '../store';

/** Wipe length, the ink's soft edge (px) and the longest the ink waits for a screen still being built. */
export const WIPE = { ms: 420, calmMs: 150, edge: 70, holdMs: 1500 } as const;

/**
 * Screens still building something heavy (a 3D board: its models and shaders). The ink stays shut
 * while any is held, so the opening runs smooth once they are ready instead of freezing halfway.
 */
let holds = 0;

/** Whether a screen is still holding the ink shut. */
export const wipeHeld = (): boolean => holds > 0;

/** Hold the ink shut until the returned release is called (at most `WIPE.holdMs`). */
export function holdWipe(): () => void {
  holds++;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    holds--;
  };
}

/** Screen changes that do not wipe: the board flows straight into its fight. */
export function wipes(from: string | undefined, to: string | undefined): boolean {
  if (!from || !to || from === to) return false;
  return !(from === 'prepare' && to === 'battle');
}

/** The hole's radius at progress `p` (0..1): eased in and out, reaching past the farthest corner. */
export function wipeRadius(p: number, reach: number): number {
  const t = Math.min(1, Math.max(0, p));
  const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  return e * (reach + WIPE.edge);
}

let pressX = -1;
let pressY = -1;
if (typeof window !== 'undefined')
  window.addEventListener(
    'pointerdown',
    (e) => {
      pressX = e.clientX;
      pressY = e.clientY;
    },
    { capture: true, passive: true },
  );

export function ScreenWipe() {
  const kind = useGame((s) => s.run?.phase.kind);
  const last = useRef(kind);
  const [wipe, setWipe] = useState<{ id: number; x: number; y: number; calm: boolean } | null>(null);
  const el = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const from = last.current;
    last.current = kind;
    if (!wipes(from, kind)) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // From the last press (a key press: the middle of the screen).
    const x = pressX >= 0 ? pressX : w / 2;
    const y = pressY >= 0 ? pressY : h / 2;
    pressX = -1;
    pressY = -1;
    const id = performance.now();
    // Before paint, so the new screen never shows a frame without its ink.
    setWipe({ id, x, y, calm: calmMotion() });
  }, [kind]);

  useLayoutEffect(() => {
    if (!wipe) return;
    const node = el.current;
    if (!node) return;
    const begun = performance.now();
    let start = begun;
    const reach = Math.hypot(
      Math.max(wipe.x, window.innerWidth - wipe.x),
      Math.max(wipe.y, window.innerHeight - wipe.y),
    );
    const dur = wipe.calm ? WIPE.calmMs : WIPE.ms;
    let raf = 0;
    const step = (now: number): void => {
      // Shut while the new screen is still being built (at least one frame, so its effects have run).
      if ((wipeHeld() && now - begun < WIPE.holdMs) || now === begun) {
        start = now;
        raf = requestAnimationFrame(step);
        return;
      }
      const p = (now - start) / dur;
      if (p >= 1) {
        setWipe((cur) => (cur?.id === wipe.id ? null : cur));
        return;
      }
      if (wipe.calm) node.style.opacity = String(1 - p);
      else {
        const r = wipeRadius(p, reach);
        const mask = `radial-gradient(circle at ${wipe.x}px ${wipe.y}px, transparent ${Math.max(0, r - WIPE.edge)}px, #000 ${r}px)`;
        node.style.maskImage = mask;
        node.style.webkitMaskImage = mask;
      }
      raf = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(raf);
  }, [wipe]);

  if (!wipe) return null;
  return createPortal(<div ref={el} className="screen-wipe" aria-hidden="true" />, document.body);
}
