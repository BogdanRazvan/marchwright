import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';

/** The share of a body that must differ between two units of a faction. */
const MIN = 0.33;

/**
 * Pairs that read as one body with two weapons: only the columns of the head, trunk and legs are compared,
 * so the weapon does not count (`left` is where they start). For kits drawn from joints, which share one frame size.
 */
export function sameBodies(ids: readonly string[], left = 12): string[] {
  const right = left + 22;
  const frames = ids.map((id) => ({ id, f: composeFrame(SPRITE_DEFS[id]!, 'idle', 0, 'player') }));
  const close: string[] = [];
  frames.forEach((a, n) => {
    for (const b of frames.slice(n + 1)) {
      let either = 0;
      let differ = 0;
      for (let y = 0; y < a.f.h; y++)
        for (let x = left; x < right; x++) {
          const i = (y * a.f.w + x) * 4;
          const [p, q] = [a.f.rgba.subarray(i, i + 4), b.f.rgba.subarray(i, i + 4)];
          if (!p[3] && !q[3]) continue;
          either++;
          const gap = Math.abs(p[0]! - q[0]!) + Math.abs(p[1]! - q[1]!) + Math.abs(p[2]! - q[2]!);
          if (!p[3] || !q[3] || gap > 90) differ++;
        }
      if (differ / either < MIN) close.push(`${a.id}|${b.id} ${(differ / either).toFixed(2)}`);
    }
  });
  return close;
}
