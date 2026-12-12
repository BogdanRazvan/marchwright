/**
 * The camel for the Sultanate's riders (spec 0114), made from the horse's poses so it shares their gait: the
 * mane and long tail go, the horse's neck and head give way to a camel's long neck, which leaves the chest low
 * and curves up to a small head with a heavy lip, a hump rises under the saddle, and a short tufted tail hangs
 * from the rump. Same letters as the horse: coat in c d p q, the tuft in J, the eye o.
 */
import type { SpritePart } from '../types';
import { HORSE_PARTS } from './horse';

/** How far the hump lifts the saddle and rider above the horse's back. */
export const CAMEL_LIFT = 5;

const COAT = 'cdpq';

function camelize(src: SpritePart): SpritePart {
  const W = (src.rows[0]?.length ?? 0) + 6;
  const g = src.rows.map((r) => r.padEnd(W, '.').split(''));
  const H = g.length;
  const get = (x: number, y: number): string => g[y]?.[x] ?? '.';
  const put = (x: number, y: number, ch: string): void => {
    const row = g[y];
    if (row && x >= 0 && x < W) row[x] = ch;
  };
  for (const row of g) for (let x = 0; x < W; x++) if (row[x] === 'r' || row[x] === 'J') row[x] = '.';
  const id = src.id.replace('horse_', 'camel_');
  if (src.id === 'horse_heap') return { id, rows: g.map((r) => r.join('')) };

  // The top of the back under the saddle.
  let bt = 0;
  while (bt < H && !COAT.includes(get(30, bt))) bt++;
  // The horse's neck and head go.
  for (let y = 0; y < bt; y++) for (let x = 34; x < W; x++) put(x, y, '.');
  for (let y = bt; y < bt + 3; y++) for (let x = 50; x < W; x++) put(x, y, '.');
  // The hump under the saddle.
  for (let x = 14; x <= 40; x++) {
    const top = Math.round(bt - 7 * Math.sin((Math.PI * (x - 14)) / 26));
    for (let y = top; y < bt + 2; y++) {
      if (get(x, y) !== '.' && y >= bt) continue;
      put(x, y, y - top < 2 && x < 30 ? 'c' : x > 34 && y - top < 3 ? 'p' : 'd');
    }
  }
  // The neck: forward and down from the chest, then up to the head.
  const p0 = [44, bt + 2] as const;
  const c = [62, bt + 14] as const;
  const p2 = [58, bt - 9] as const;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const cx = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0];
    const cy = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1];
    const r = 3.6 - 1.6 * t;
    for (let y = Math.floor(cy - r) - 1; y <= Math.floor(cy + r) + 1; y++) {
      for (let x = Math.floor(cx - r) - 1; x <= Math.floor(cx + r) + 1; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        put(x, y, y > cy + r * 0.3 ? 'p' : y < cy - r * 0.4 ? 'c' : 'd');
      }
    }
  }
  // The head: small and long, with a heavy lip, a small ear and the eye.
  const [hx, hy] = [p2[0] + 3, p2[1] - 2];
  for (let y = hy - 3; y <= hy + 3; y++) {
    for (let x = hx - 4; x <= hx + 7; x++) {
      if (((x - hx - 1) / 5.5) ** 2 + ((y - hy) / 2.8) ** 2 > 1) continue;
      put(x, y, y < hy - 1 ? 'c' : y < hy + 2 ? 'd' : 'p');
    }
  }
  put(hx + 7, hy + 1, 'q');
  put(hx + 7, hy + 2, 'q');
  put(hx + 6, hy + 2, 'p');
  put(hx + 2, hy - 1, 'o');
  put(hx - 3, hy - 4, 'p');
  put(hx - 2, hy - 4, 'q');
  put(hx - 3, hy - 5, 'q');
  // A short tail with a dark tuft.
  let rump = 0;
  while (rump < W && !COAT.includes(get(rump, bt + 3))) rump++;
  for (let k = 0; k < 9; k++) {
    put(rump - 1 - Math.floor(k / 4), bt + 3 + k, 'p');
    put(rump - Math.floor(k / 4), bt + 3 + k, 'q');
  }
  put(rump - 3, bt + 12, 'J');
  put(rump - 2, bt + 12, 'J');
  put(rump - 3, bt + 13, 'J');
  return { id, rows: g.map((r) => r.join('')) };
}

/** Every horse pose as a camel (`camel_stand`, `camel_g1` …); the saddle cloth and rider's leg stay the horse's. */
export const CAMEL_PARTS: SpritePart[] = HORSE_PARTS.filter(
  (p) => p.id.startsWith('horse_') && p.id !== 'horse_cloth',
).map(camelize);
