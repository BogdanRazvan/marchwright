/**
 * What a Templar's horse wears (specs 0140 and 0141), cut from the horse kit's own poses so it fits every
 * step of the gallop: a scout's bridle and white markings, a knight's cloth from nose to knee, or gilded
 * plate over that cloth. What stands off the horse (reins, horn, plume) is drawn by the rider's kit, from
 * where `horseEye` finds the head.
 */
import type { SpritePart } from '../types';
import { HORSE_PARTS } from './horse';
import type { Pt } from './ink';

/**
 * `blanket`: a saddle cloth, on a horse with a white blaze and socks. `caparison`: cloth from a hood with
 * eyeholes down to the knees. `barding`: gilded plate on head, neck and body, cloth hung beneath it.
 */
export type Tack = 'blanket' | 'caparison' | 'barding';

/** The horse's letters, moved out of the way of the rider's. */
const COAT: Readonly<Record<string, string>> = { c: '0', d: '8', p: '9', q: '4', r: '5', J: '6' };
const CLOTH: Readonly<Record<string, string>> = { c: 'T', d: 'U', p: 'V', q: 'X' };
const PLATE: Readonly<Record<string, string>> = { c: 'A', d: 'A', p: 'B', q: 'C' };
/** White hair on a marked horse, a tone darker where the coat was. */
const WHITE: Readonly<Record<string, string>> = { '0': 'W', '8': 'W', '9': 'z', '4': 'd' };

/** How far each pose's trunk lies under the standing one. */
const LOW: Readonly<Record<string, number>> = { horse_kneel: 10, horse_heap: 11 };

const eyeOf = (rows: readonly string[]): Pt => {
  const y = rows.findIndex((r) => r.includes('o'));
  return [rows[y]?.indexOf('o') ?? 0, y];
};
const EYES = new Map(HORSE_PARTS.map((p) => [p.id, eyeOf(p.rows)]));
/** The horse's eye in a pose, from the corner of its part: the head is drawn round it the same way in each. */
export const horseEye = (id: string): Pt => EYES.get(id) ?? [59, 8];

type Grid = string[][];
const text = (id: string, g: Grid): SpritePart => ({ id, rows: g.map((r) => r.join('')) });

/** A white blaze down the nose and four white socks. */
function mark(g: Grid, [ex, ey]: Pt): void {
  for (let y = ey - 1; y <= ey + 6; y++) {
    const row = g[y];
    if (!row) continue;
    let end = row.length - 1;
    while (end > ex && !WHITE[row[end] ?? '.']) end--;
    if (end > ex) row[end] = 'W';
    if (y > ey && end - 1 > ex && WHITE[row[end - 1] ?? '.']) row[end - 1] = 'W';
  }
  // Up from every hoof, through the leg it belongs to.
  let edge: Pt[] = [];
  g.forEach((r, y) => r.forEach((ch, x) => ch === 'N' && edge.push([x, y])));
  for (let step = 0; step < 7; step++) {
    const next: Pt[] = [];
    for (const [x, y] of edge)
      for (const [nx, ny] of [
        [x, y - 1],
        [x - 1, y],
        [x + 1, y],
        [x, y + 1],
      ] as const) {
        const white = WHITE[g[ny]?.[nx] ?? '.'];
        if (!white) continue;
        (g[ny] as string[])[nx] = white;
        next.push([nx, ny]);
      }
    edge = next;
  }
}

/** Head and neck: a hood of cloth, or a face guard and gilt edged lames. The muzzle and the eye stay bare. */
function hood(g: Grid, rows: Grid, [ex, ey]: Pt, tack: Tack): void {
  const cloth = tack === 'caparison';
  for (let y = Math.max(0, ey - 8); y <= ey + 11; y++) {
    const from = rows[y];
    const to = g[y];
    if (!from || !to) continue;
    const first = from.findIndex((ch, x) => x > ex - 24 && 'cdpq'.includes(ch));
    if (first < 0) continue;
    for (let x = ex - 24; x < from.length; x++) {
      const ch = from[x] ?? '.';
      const nose = x - ex + (y - ey);
      if ('rJ'.includes(ch)) {
        if (!cloth) continue;
        // The mane is under the hood; its loose strands are gone.
        to[x] = x < first - 5 ? '.' : ch === 'r' ? 'T' : 'U';
        continue;
      }
      if (nose > 8 && x > ex) continue;
      if (ch === 'L') {
        to[x] = 'H';
        continue;
      }
      const cover = (cloth ? CLOTH : PLATE)[ch];
      if (!cover) continue;
      const ring = Math.abs(x - ex) <= 1 && Math.abs(y - ey) <= 1;
      const lame = !cloth && x < ex - 3 && y > ey + 1 ? (((y * 4 - x * 3) % 20) + 20) % 20 : -1;
      to[x] = ring || (nose >= 7 && x > ex) ? 'H' : lame >= 0 && lame < 4 ? 'H' : cover;
    }
  }
}

function dress(part: SpritePart, tack: Tack): SpritePart {
  const rows: Grid = part.rows.map((r) => [...r]);
  const eye = eyeOf(part.rows);
  const coat = (g: Grid): Grid => g.map((r) => r.map((ch) => COAT[ch] ?? ch));
  if (tack === 'blanket') {
    const bare = coat(rows);
    mark(bare, eye);
    return text(part.id, bare);
  }
  const low = LOW[part.id] ?? 0;
  const at = (x: number, y: number): string => rows[y]?.[x] ?? '.';
  // The trunk's ends, measured on the barrel, where no leg or tail confuses them.
  let [left, right] = [99, 0];
  for (let y = 20 + low; y <= 26 + low; y++)
    for (let x = 14; x < 56; x++)
      if ('cdpq'.includes(at(x, y))) {
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
  const out = rows.map((r) => [...r]);
  const set = (x: number, y: number, ch: string): void => {
    const row = out[y];
    if (row && x >= 0) row[x] = ch;
  };
  const neck = 13 + low;
  const plated = tack === 'barding';
  const belly = 29 + low;
  for (let y = neck; y < belly; y++)
    for (let x = 0; x <= 55; x++) {
      const ch = (plated ? PLATE : CLOTH)[at(x, y)];
      if (ch) set(x, y, ch);
    }
  hood(out, rows, eye, tack);
  if (part.id === 'horse_heap') return text(part.id, coat(out));
  // Below the belly it hangs free: pleats, a scalloped hem edged in trim.
  const hem = (plated ? 39 : 41) + low;
  const top = plated ? belly - 3 : belly;
  for (let y = top; y <= Math.min(hem, out.length - 1); y++) {
    const t = (y - top) / (hem - top);
    const [l, r] = [Math.round(left - t * 2), Math.round(right + t * 1.5)];
    for (let x = l; x <= r; x++) {
      const lobe = Math.abs((((x - l) % 7) + 7) % 7) - 3;
      const end = hem - Math.round((lobe * lobe) / 4.5);
      if (y > end) continue;
      const u = (x - l) / (r - l);
      const fold = Math.sin(x * 0.9 + t) * 0.7 + u * 1.6;
      set(
        x,
        y,
        y >= end
          ? 'G'
          : y === end - 1
            ? 'H'
            : 'TUVX'.charAt(Math.max(0, Math.min(3, Math.round(fold + 0.4)))),
      );
    }
  }
  if (plated) {
    // Three great plates with gilt lips: over the haunch, under the saddle, before the chest.
    for (let x = left; x <= right; x++) {
      const drop = top + (x < left + 14 || x > right - 13 ? 2 : 0);
      for (let y = top; y <= drop; y++)
        set(x, y, y === drop ? 'H' : x < left + 7 ? 'A' : x > right - 6 ? 'C' : 'B');
      if (x === left + 14 || x === right - 13)
        for (let y = neck + 4; y < top; y++) if ('cdpq'.includes(at(x, y))) set(x, y, 'H');
    }
    for (const x of [left + 4, left + 9, right - 8, right - 3]) set(x, top, 'G');
  } else
    // A white cross on the haunch and one on the chest.
    for (const cx of [left + 6, right - 5])
      for (let i = -3; i <= 3; i++) {
        set(cx, belly + 3 + i, 'W');
        if (Math.abs(i) < 3) set(cx + i, belly + 2, 'W');
      }
  return text(part.id, coat(out));
}

/** Every pose of the horse in its tack; the rider's own leg and saddle cloth stay out. */
export const horseIn = (tack: Tack): SpritePart[] =>
  HORSE_PARTS.filter((p) => p.id !== 'rider_leg' && p.id !== 'horse_cloth').map((p) => dress(p, tack));
