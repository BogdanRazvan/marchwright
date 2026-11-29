/** Small helpers for writing sprite defs by hand (spec 0026). */
import type { SpriteAnim, SpriteFrame, SpriteKey, SpritePlacement } from './types';

/** A part placed at x, y (top left), optionally mirrored. */
export function at(part: string, x: number, y: number, flip = false): SpritePlacement {
  return flip ? { part, x, y, flip } : { part, x, y };
}

/** A frame from placements, drawn in order; `hold` in 16ths of a second. */
export function frame(parts: SpritePlacement[], hold = 1, flash = false): SpriteFrame {
  return { parts, ...(hold !== 1 ? { hold } : {}), ...(flash ? { flash: true } : {}) };
}

export function anim(frames: SpriteFrame[], loop: boolean, contact?: number): SpriteAnim {
  return contact === undefined ? { frames, loop } : { frames, loop, contact };
}

/** Moves every placement of a frame by dx, dy. */
export function shift(parts: SpritePlacement[], dx: number, dy: number): SpritePlacement[] {
  return parts.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
}

/** Key letters for one ramp, light to dark: `tones('steel', 'ABCD')`. */
export function tones(ramp: string, letters: string): Record<string, SpriteKey> {
  return Object.fromEntries([...letters].map((ch, tone) => [ch, { ramp, tone }]));
}

/**
 * A part from a block of rows, one per line (indentation ignored); shorter rows are padded with
 * `.` on the right so every row has the same width.
 */
export function part(id: string, block: string): { id: string; rows: string[] } {
  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const w = Math.max(...lines.map((l) => l.length));
  return { id, rows: lines.map((l) => l.padEnd(w, '.')) };
}
