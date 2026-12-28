/** One unit's still picture and the area its idle loop covers. Pure: the page and its workers both build it. */
import { composeFrame } from './compose';
import type { SpriteDef } from './types';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Still {
  readonly w: number;
  readonly h: number;
  /** The first idle frame in the player's colours, RGBA. */
  readonly rgba: Uint8Array;
  readonly box: Box;
}

/** The idle loop's drawn area (union of its frames), which sets how a figure is framed. */
export function idleArea(def: SpriteDef): Box {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  def.anims.idle.frames.forEach((_, i) => {
    const f = composeFrame(def, 'idle', i, 'player');
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        if (!f.rgba[(y * f.w + x) * 4 + 3]) continue;
        b.x0 = Math.min(b.x0, x);
        b.y0 = Math.min(b.y0, y);
        b.x1 = Math.max(b.x1, x + 1);
        b.y1 = Math.max(b.y1, y + 1);
      }
  });
  return b;
}

export function stillOf(def: SpriteDef): Still {
  const { w, h, rgba } = composeFrame(def, 'idle', 0, 'player');
  return { w, h, rgba, box: idleArea(def) };
}
