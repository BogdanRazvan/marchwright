/**
 * What a Templar's horse wears (spec 0140), cut from the horse kit's own poses so it fits every step of the
 * gallop: a caparison in the side's colour from neck to knee, or plate over the whole beast.
 */
import type { SpritePart } from '../types';
import { HORSE_PARTS } from './horse';

/** `blanket`: a saddle cloth. `caparison`: cloth to the knees. `barding`: steel plate and a face guard. */
export type Tack = 'blanket' | 'caparison' | 'barding';

/** The horse's letters, moved out of the way of the rider's. */
const COAT: Readonly<Record<string, string>> = { c: '0', d: '8', p: '9', q: '4', r: '5', J: '6' };
const CLOTH: Readonly<Record<string, string>> = { c: 'T', d: 'U', p: 'V', q: 'X' };
const PLATE: Readonly<Record<string, string>> = { c: 'A', d: 'B', p: 'C', q: 'D' };

/** How far each pose's trunk lies under the standing one. */
const LOW: Readonly<Record<string, number>> = { horse_kneel: 10, horse_heap: 11 };

const dress = (part: SpritePart, tack: Tack): SpritePart => {
  const rows = part.rows.map((r) => [...r]);
  const low = LOW[part.id] ?? 0;
  const bare = (): SpritePart => ({
    id: part.id,
    rows: rows.map((r) => r.map((ch) => COAT[ch] ?? ch).join('')),
  });
  if (tack === 'blanket') return bare();
  const cover = tack === 'caparison' ? CLOTH : PLATE;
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
  const neck = 13 + low;
  const belly = 29 + low;
  for (let y = neck; y < belly; y++)
    for (let x = 0; x <= 55; x++) {
      const ch = cover[at(x, y)];
      if (ch) (out[y] as string[])[x] = ch;
    }
  if (tack === 'barding') {
    // Lames: a dark seam and a bright lip across the plates, and gilt along the edge.
    for (let y = neck; y < belly; y++)
      for (let x = 0; x <= 55; x++) {
        if (!cover[at(x, y)]) continue;
        const seam = (x + Math.round((y - neck) * 0.5)) % 9;
        if (seam === 0) (out[y] as string[])[x] = 'D';
        else if (seam === 1) (out[y] as string[])[x] = 'A';
      }
    // The face guard.
    for (let y = 0; y < neck + 4; y++)
      for (let x = 50; x < (rows[y]?.length ?? 0); x++) {
        const ch = PLATE[at(x, y)];
        if (ch && (y < neck || x > 56)) (out[y] as string[])[x] = ch;
      }
  }
  const hem = tack === 'caparison' ? 41 : 32;
  // Below the belly it hangs free: pleats, a scalloped hem edged in trim.
  if (part.id !== 'horse_heap')
    for (let y = belly; y <= Math.min(hem + low, out.length - 1); y++) {
      const t = (y - belly) / (hem + low - belly);
      const [l, r] = [Math.round(left - t * 2), Math.round(right + t * 1.5)];
      for (let x = l; x <= r; x++) {
        const lobe = Math.abs((((x - l) % 7) + 7) % 7) - 3;
        const end = hem + low - Math.round((lobe * lobe) / 4.5);
        if (y > end) continue;
        const u = (x - l) / (r - l);
        const fold = Math.sin(x * 0.9 + t) * 0.7 + u * 1.6;
        const tone = tack === 'caparison' ? 'TUVX' : 'ABCD';
        const ch =
          y >= end
            ? 'G'
            : y === end - 1 && tack === 'caparison'
              ? 'H'
              : tone.charAt(Math.max(0, Math.min(3, Math.round(fold + 0.4))));
        (out[y] as string[])[Math.max(0, x)] = ch;
      }
    }
  if (tack === 'caparison' && part.id !== 'horse_heap') {
    // A white cross on the haunch and one on the chest.
    for (const cx of [left + 6, right - 5])
      for (let i = -3; i <= 3; i++) {
        (out[belly + 3 + i] as string[])[cx] = 'W';
        if (Math.abs(i) < 3) (out[belly + 2] as string[])[cx + i] = 'W';
      }
  }
  return { id: part.id, rows: out.map((r) => r.map((ch) => COAT[ch] ?? ch).join('')) };
};

/** Every pose of the horse in its tack; the rider's own leg and saddle cloth stay out. */
export const horseIn = (tack: Tack): SpritePart[] =>
  HORSE_PARTS.filter((p) => p.id !== 'rider_leg' && p.id !== 'horse_cloth')
    .map((p) => dress(p, tack))
    .concat(HORSE_PARTS.filter((p) => p.id === 'horse_cloth'));
