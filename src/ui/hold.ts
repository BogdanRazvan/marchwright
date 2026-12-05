/**
 * The unit being carried in a drag (spec 0066). The browser's drag image is blanked and `HeldUnit` draws
 * the unit hanging from the cursor instead; the native drag and drop itself is unchanged.
 */
import type { DragEvent } from 'react';
import { create } from 'zustand';
import type { UnitId } from '../core';

export interface Held {
  def: UnitId;
  /** The board unit's key (its uid), hidden from its spot while carried; null for a card. */
  key: number | null;
  /** Where the drag started (client pixels). */
  x: number;
  y: number;
}

export const useHold = create<{ held: Held | null }>(() => ({ held: null }));

/** A 1×1 transparent gif, loaded ahead so it is ready as a drag image at the first drag. */
const BLANK: HTMLImageElement | null =
  typeof Image === 'undefined'
    ? null
    : Object.assign(new Image(), {
        src: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
      });

/** Call from `onDragStart`: carry `def` hanging from the cursor instead of the browser's snapshot. */
export function holdUnit(e: DragEvent, def: UnitId, key: number | null = null): void {
  if (BLANK) e.dataTransfer.setDragImage(BLANK, 0, 0);
  // `dragend` fires on the source; a native listener still hears it if React unmounts the source
  // mid-drag (the window's listener in `HeldUnit` would not).
  e.currentTarget.addEventListener('dragend', releaseUnit, { once: true });
  useHold.setState({ held: { def, key, x: e.clientX, y: e.clientY } });
}

export const releaseUnit = (): void => {
  if (useHold.getState().held) useHold.setState({ held: null });
};

/** The hanging figure's tuning (spec 0066). Pixels are client pixels (stage pixels for sizes). */
export const HOLD = {
  /** Figure size (stage pixels). */
  size: 150,
  /** Cord from the cursor to the figure's head (stage pixels). */
  cord: 4,
  /** Empty canvas above a 3D model figure's head (share of the size); sprites measure their own. */
  headroom: 0.08,
  /** How fast the grip catches the cursor (per second): smooths `dragover`'s uneven rate. */
  follow: 28,
  /** Pendulum: gravity over length (rad/s² per rad), the swing's pull back to hanging. */
  pull: 34,
  /** How much of the grip's acceleration swings the figure (rad/s² per px/s²). */
  push: 0.0042,
  /** The figure trails its motion a little, as through air (rad per px/s, eased in). */
  trail: 0.00045,
  /** Damping of the swing (per second). */
  damp: 3.2,
  /** Largest swing either way (rad). */
  max: 1.15,
  /** The slow breathing sway when held still: amplitude (rad) and speed (rad/s). */
  sway: 0.045,
  swaySpeed: 2.1,
} as const;

/** The grip (following the cursor) and the figure's swing under it. `angle` > 0: feet swung right. */
export interface Swing {
  x: number;
  y: number;
  vx: number;
  angle: number;
  spin: number;
  trail: number;
}

/** Advance the swing `dt` seconds toward the cursor at (`tx`, `ty`). */
export function swingStep(s: Swing, tx: number, ty: number, dt: number): void {
  if (dt <= 0) return;
  const k = 1 - Math.exp(-HOLD.follow * dt);
  const nx = s.x + (tx - s.x) * k;
  const vx = (nx - s.x) / dt;
  const ax = (vx - s.vx) / dt;
  s.x = nx;
  s.y += (ty - s.y) * k;
  s.vx = vx;
  // A grip pulled right leaves the feet behind, to the left.
  const acc = -HOLD.pull * Math.sin(s.angle) - HOLD.push * ax * Math.cos(s.angle) - HOLD.damp * s.spin;
  s.spin += acc * dt;
  s.angle += s.spin * dt;
  if (Math.abs(s.angle) > HOLD.max) {
    s.angle = Math.sign(s.angle) * HOLD.max;
    s.spin *= -0.3;
  }
  s.trail += (-HOLD.trail * vx - s.trail) * Math.min(1, dt * 6);
}
