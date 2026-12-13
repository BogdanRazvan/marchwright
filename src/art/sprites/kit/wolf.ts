/**
 * The war wolf for the Orc Warbands' riders (spec 0117), made from the horse's poses like the camel so it
 * shares their gait: the mane and long tail go, the hooves become dark paws, the horse's neck and head give
 * way to a thick shaggy neck reaching forward to a wolf's head (pricked ears, a long muzzle, a black nose and
 * bared teeth), and a bushy tail with a dark tip streams from the rump. Same letters as the horse: coat in
 * c d p q, the tail tip in J, the eye o.
 */
import type { SpritePart } from '../types';
import { HORSE_PARTS } from './horse';

const COAT = 'cdpq';

/** The wolf's head, facing right: its top left goes at the end of the neck. */
const HEAD = [
  '..q......q.......',
  '.cdq....cdq......',
  '.cddp..cdddp.....',
  '.cdddddddddp.....',
  'cddddddddddpp....',
  'cdddddoddddddddq.',
  'cdddddddddddddqq.',
  '.cddddddddpppppq.',
  '..pddddpppWpWp...',
  '...ppppp.........',
];

function wolfize(src: SpritePart): SpritePart {
  const W = (src.rows[0]?.length ?? 0) + 6;
  const g = src.rows.map((r) => r.padEnd(W, '.').split(''));
  const H = g.length;
  const get = (x: number, y: number): string => g[y]?.[x] ?? '.';
  const put = (x: number, y: number, ch: string): void => {
    const row = g[y];
    if (row && x >= 0 && x < W) row[x] = ch;
  };
  const coat = (x: number, y: number): boolean => COAT.includes(get(x, y));
  for (const row of g) {
    for (let x = 0; x < W; x++) {
      if (row[x] === 'r' || row[x] === 'J') row[x] = '.';
      // Paws, not hooves.
      if (row[x] === 'N') row[x] = 'q';
    }
  }
  const id = src.id.replace('horse_', 'wolf_');

  // A bushy tail, thick at the root and dark at the tip, hanging back from the rump.
  const tail = (x0: number, y0: number): void => {
    const p0 = [x0, y0] as const;
    const c = [x0 - 9, y0 + 1] as const;
    const p2 = [x0 - 10, y0 + 11] as const;
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const cx = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0];
      const cy = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1];
      const r = 1.6 + 1.4 * Math.min(1, t * 2.2) - (t > 0.85 ? 1 : 0);
      for (let y = Math.floor(cy - r) - 1; y <= Math.floor(cy + r) + 1; y++) {
        for (let x = Math.floor(cx - r) - 1; x <= Math.floor(cx + r) + 1; x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
          if (coat(x, y) && t < 0.2) continue;
          put(x, y, t > 0.88 ? 'J' : y < cy - r * 0.3 ? 'c' : y > cy + r * 0.4 ? 'p' : 'd');
        }
      }
    }
  };

  if (src.id === 'horse_heap') {
    // No bridle on a wolf.
    for (const row of g) for (let x = 0; x < W; x++) if (row[x] === 'L') row[x] = 'd';
    let rump = 0;
    while (rump < W && !coat(rump, 36)) rump++;
    tail(rump + 1, 36);
    return { id, rows: g.map((r) => r.join('')) };
  }

  // The top of the back under the saddle.
  let bt = 0;
  while (bt < H && !coat(30, bt)) bt++;
  // The horse's neck and head go.
  for (let y = 0; y < bt; y++) for (let x = 34; x < W; x++) put(x, y, '.');
  for (let y = bt; y < bt + 3; y++) for (let x = 50; x < W; x++) put(x, y, '.');
  // Sturdier legs than a horse's: each leg a pixel thicker at the front.
  for (let y = bt + 11; y < H; y++) {
    const starts: number[] = [];
    for (let x = 1; x < W; x++) if (coat(x, y) && !coat(x - 1, y) && get(x - 1, y) === '.') starts.push(x);
    for (const x of starts) put(x - 1, y, 'c');
  }
  // The neck: thick and shaggy, forward from the chest and a little up to the head.
  const p0 = [44, bt + 4] as const;
  const c = [52, bt + 2] as const;
  const p2 = [57, bt - 4] as const;
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const cx = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0];
    const cy = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1];
    const r = 4.6 - 1.0 * t;
    for (let y = Math.floor(cy - r) - 1; y <= Math.floor(cy + r) + 1; y++) {
      for (let x = Math.floor(cx - r) - 1; x <= Math.floor(cx + r) + 1; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        put(x, y, y < cy - r * 0.45 ? 'c' : y > cy + r * 0.35 ? 'p' : 'd');
      }
    }
  }
  // A ragged ruff along the top of the neck.
  for (const [x, y] of [
    [45, bt - 2],
    [48, bt - 4],
    [51, bt - 6],
  ] as const) {
    put(x, y, 'c');
    put(x + 1, y, 'd');
  }
  // The head.
  const [hx, hy] = [p2[0] - 3, p2[1] - 6];
  HEAD.forEach((row, dy) => {
    [...row].forEach((ch, dx) => {
      if (ch !== '.') put(hx + dx, hy + dy, ch);
    });
  });
  let rump = 0;
  while (rump < W && !coat(rump, bt + 2)) rump++;
  tail(rump + 1, bt + 2);
  return { id, rows: g.map((r) => r.join('')) };
}

/** Every horse pose as a wolf (`wolf_stand`, `wolf_g1` …); the saddle cloth and rider's leg stay the horse's. */
export const WOLF_PARTS: SpritePart[] = HORSE_PARTS.filter(
  (p) => p.id.startsWith('horse_') && p.id !== 'horse_cloth',
).map(wolfize);
