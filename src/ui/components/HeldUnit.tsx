import { useEffect, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { HOLD, releaseUnit, swingStep, useHold, type Swing } from '../hold';
import { useStage } from '../Stage';
import { UnitFigure } from './info';
import { spriteTop } from '../spriteStage';

const reducedMotion = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The unit being dragged, hanging by a cord from the cursor (spec 0066): it swings with the motion,
 * kicks its legs (its own run loop) and settles when the cursor stops. Drawn over everything, on
 * `document.body`, while `useHold` holds a unit. The cursor, where the cord is held, picks the spot
 * (the board lights it); the figure dangles below.
 */
export function HeldUnit() {
  const held = useHold((s) => s.held);
  const { scale } = useStage();
  const grip = useRef<HTMLDivElement>(null);
  const swing = useRef<HTMLDivElement>(null);
  const still = reducedMotion();

  useEffect(() => {
    if (!held) return;
    const end = (): void => releaseUnit();
    const target = { x: held.x, y: held.y };
    const onOver = (e: DragEvent): void => {
      // Some browsers report 0,0 for the last event of a drag; keep the last real point.
      if (e.clientX === 0 && e.clientY === 0) return;
      target.x = e.clientX;
      target.y = e.clientY;
    };
    window.addEventListener('dragover', onOver, true);
    window.addEventListener('dragend', end, true);
    window.addEventListener('drop', end, true);
    // Backstop: no pointer presses happen during a native drag, so one means the drag is over.
    window.addEventListener('pointerdown', end, true);

    const sw: Swing = { x: held.x, y: held.y, vx: 0, angle: 0, spin: 0, trail: 0 };
    let last = performance.now();
    const born = last;
    let raf = 0;
    const step = (now: number): void => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (still) {
        sw.x = target.x;
        sw.y = target.y;
      } else swingStep(sw, target.x, target.y, dt);
      const sway = still ? 0 : Math.sin(((now - born) / 1000) * HOLD.swaySpeed) * HOLD.sway;
      const a = Math.max(-HOLD.max, Math.min(HOLD.max, sw.angle + sw.trail + sway));
      if (grip.current) grip.current.style.transform = `translate(${sw.x}px, ${sw.y}px)`;
      // CSS turns clockwise; feet to the right is a counter-clockwise turn about the grip.
      if (swing.current) swing.current.style.transform = `rotate(${-a}rad)`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('dragover', onOver, true);
      window.removeEventListener('dragend', end, true);
      window.removeEventListener('drop', end, true);
      window.removeEventListener('pointerdown', end, true);
    };
  }, [held, still]);

  if (!held) return null;
  const size = Math.round(HOLD.size * scale);
  const cord = Math.round(HOLD.cord * scale);
  // The figure's head, not its canvas top, hangs just under the cord.
  const head = spriteTop(held.def, size) ?? size * HOLD.headroom;
  return createPortal(
    <div
      ref={grip}
      className="held-unit"
      style={{ transform: `translate(${held.x}px, ${held.y}px)`, '--hs': scale } as CSSProperties}
      aria-hidden="true"
    >
      <div ref={swing} className="held-swing">
        <span className="held-knot" />
        <span className="held-cord" style={{ height: cord + size * 0.04 }} />
        <div className="held-body" style={{ top: cord - head, left: -size / 2 }}>
          <UnitFigure def={held.def} size={size} animate={!still} role="run" />
        </div>
      </div>
    </div>,
    document.body,
  );
}
