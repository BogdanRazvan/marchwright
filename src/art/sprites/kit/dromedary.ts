/**
 * The Sun Sultanate's camels (spec 0147), drawn from joints on the rider's frame: a deep chest, a hump behind
 * the saddle, a neck that dips before it climbs, long legs with knobbed knees, and the pace, where both legs of
 * a side swing together. Coat in 0 % & @, lit to dark; what it wears is in the rider's letters.
 */
import { lerp, type Ink, type Pt, type Tones } from './ink';
import { joint, type Pose } from './joints';

/** `blanket`: a cloth and a rope halter. `caravan`: a longer one, bags and tassels. `royal`: cloth to the knee and gold. */
export type CamelTack = 'blanket' | 'caravan' | 'royal';

const COAT: Tones = ['0', '%', '&'];
const FAR_COAT: Tones = ['%', '&', '@'];
const TEAM: Tones = ['T', 'U', 'V'];
const GOLD: Tones = ['G', 'H', 'I'];
const ROPE: Tones = ['e', 'f', 'g'];

/** Where the rider sits when the camel stands. */
export const CAMEL_SEAT: Pt = [47, 47];

/** How far this pose carries the camel's back down. */
export function camelDrop(p: Pose): number {
  if (p.gait !== undefined) return [0, 1, 1, 0, 0, 1, 1, 0][p.gait] ?? 0;
  const sink = p.sink ?? 0;
  return sink >= 7 ? sink * 1.5 : Math.min(2, sink * 0.5);
}

const quad = (a: Pt, b: Pt, c: Pt, t: number): Pt => [
  (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0],
  (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1],
];

/** The camel's head, its eye at `at`. */
function head(ink: Ink, [x, y]: Pt, tack: CamelTack, wave: number, flow: number): void {
  // Ear, skull, the long split lip, and a beard under the jaw.
  ink.limb([x - 4, y - 2], [x - 6, y - 5], 1, COAT);
  ink.blob(x - 1, y, 4.4, 3.6, COAT);
  ink.limb([x + 1, y + 0.6], [x + 7, y + 2.2], 2.5, COAT);
  ink.limb([x + 6, y + 4.4], [x + 8, y + 4.4], 1, ['&', '&', '@']);
  ink.set(x + 8, y + 1, '@');
  ink.set(x + 6, y + 3.4, '@');
  ink.set(x + 7, y + 3.6, '@');
  ink.set(x, y - 1, 'F');
  ink.set(x + 1, y - 1, 'F');
  ink.limb([x - 1, y - 2.4], [x + 2, y - 2.2], 0.5, ['@', '@', '@']);
  for (let i = 0; i < 4; i++)
    ink.limb([x - 4 + i, y + 3], [x - 5 + i, y + 6 - (i % 2)], 0.6, ['&', '&', '@']);
  if (tack === 'royal') {
    // A gold plate down the brow, a plume in the side's colour.
    ink.limb([x - 2, y - 3.4], [x + 6, y - 0.6], 1, GOLD);
    ink.set(x + 1, y - 2.4, 'K');
    let from: Pt = [x - 2, y - 4];
    for (let i = 0; i < 6; i++) {
      const to: Pt = [from[0] - 1.5 - flow * 0.4, from[1] + (i < 3 ? -1.6 : 0.7) + Math.sin(wave + i) * 0.4];
      ink.limb(from, to, 1.2 + Math.sin(((i + 1) / 7) * Math.PI) * 1.2, TEAM);
      from = to;
    }
  }
  const strap = tack === 'blanket' ? ROPE : GOLD;
  ink.limb([x + 4, y - 1.4], [x + 3.4, y + 3.6], 0.6, strap);
  ink.limb([x - 4, y - 1], [x - 2, y + 3.4], 0.6, strap);
  ink.limb([x - 2, y + 3], [x + 3.4, y + 2.4], 0.5, strap);
}

/** The camel under a rider: the pose sets its step, its height and its cloth. `reins` is where they end. */
export function drawCamel(ink: Ink, p: Pose, tack: CamelTack, reins: Pt): void {
  const wave = p.wave ?? 0;
  const flow = p.flow ?? 0;
  const drop = camelDrop(p);
  const x = (p.dx ?? 0) * 0.5;
  const top = 53 + drop;
  const nod = Math.sin(wave) * 0.8 + (p.gait !== undefined ? Math.sin((p.gait / 8) * Math.PI * 4) * 1.4 : 0);

  // Legs: the pace moves near fore with near hind.
  const step = (phase: number): Pt => {
    const t = (((phase % 8) + 8) % 8) / 8;
    return t < 0.5 ? [9 - t * 36, 0] : [-9 + (t - 0.5) * 36, -Math.sin((t - 0.5) * Math.PI * 2) * 7];
  };
  const braced = p.gait === undefined ? Math.min(4, Math.abs(p.near?.[0] ?? 0) * 0.6) : 0;
  const leg = (from: Pt, foot: Pt, fore: boolean, far: boolean): void => {
    const t = far ? FAR_COAT : COAT;
    const knee = joint(from, foot, 14.5, 14.5, fore ? -1 : 1);
    ink.limb(from, knee, fore ? 2.3 : 3.1, t);
    ink.limb(knee, [foot[0], foot[1] - 2], 1.8, t);
    ink.blob(knee[0], knee[1], 2.6, 2.6, t);
    ink.limb(
      [foot[0] - 0.8, foot[1] - 0.8],
      [foot[0] + 2.4, foot[1] - 0.8],
      1.7,
      far ? ['&', '@', '@'] : ['&', '&', '@'],
    );
  };
  for (const far of [true, false]) {
    const s: Pt =
      p.gait === undefined ? [0, Math.min(0, far ? 0 : (p.near?.[1] ?? 0))] : step(p.gait + (far ? 4 : 0));
    const o = far ? 8 : 0;
    leg([31 + x + o * 0.6, top + 12], [26 + x + o - braced + s[0], 96 + s[1]], false, far);
    leg([64 + x + o * 0.6, top + 12], [62 + x + o + braced + s[0], 96 + s[1]], true, far);
  }

  // Tail, then the trunk: haunch, barrel, deep chest, and the hump over it.
  ink.limb([25 + x, top + 5], [21 + x - flow + Math.sin(wave), top + 16], 1, COAT);
  ink.blob(21 + x - flow + Math.sin(wave), top + 18, 1.8, 3, ['&', '@', '@']);
  ink.limb([33 + x, top + 7.5], [60 + x, top + 8], 8.4, COAT);
  ink.blob(31 + x, top + 9, 8, 9, COAT);
  ink.blob(62 + x, top + 9, 8.6, 10, COAT);
  ink.blob(30 + x, top - 2, 7.6, 12.6, COAT);
  for (let i = -3; i <= 3; i++)
    ink.limb(
      [30 + x + i, top - 13 + Math.abs(i) * 0.6],
      [29 + x + i * 1.4, top - 15.5 + Math.abs(i)],
      0.7,
      i % 2 ? ['&', '&', '@'] : COAT,
    );

  // The neck, down out of the chest and up, a mane of rough hair at its throat.
  const [a, b, c]: [Pt, Pt, Pt] = [
    [65 + x, top + 8],
    [90 + x, top + 18],
    [80 + x + flow * 1.5, top - 15 + nod + flow * 2],
  ];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const m = quad(a, b, c, t);
    ink.blob(m[0], m[1], lerp(5.6, 2.6, t ** 0.6), lerp(5.6, 2.6, t ** 0.6), COAT);
  }
  for (let i = 6; i <= 20; i++) {
    const t = i / 26;
    const m = quad(a, b, c, t);
    const r = lerp(5.6, 2.6, t ** 0.6);
    ink.limb([m[0] + r * 0.6, m[1] + r * 0.6], [m[0] + r * 0.8, m[1] + r + 2 + (i % 3)], 0.7, [
      '&',
      '&',
      '@',
    ]);
  }
  const eye: Pt = [c[0] + 3, c[1] - 1];

  // The cloth, over the hump on a royal camel.
  const long = tack === 'blanket' ? 12 : tack === 'caravan' ? 17 : 24;
  const [l0, r0] = tack === 'blanket' ? [37, 58] : tack === 'caravan' ? [35, 61] : [24, 66];
  if (tack === 'royal') {
    ink.blob(30 + x, top - 2.4, 8, 12.4, TEAM);
    for (let i = 0; i <= 12; i++) {
      const an = Math.PI * (1 + i / 12);
      ink.set(30 + x + Math.cos(an) * 5.6, top + 1 + Math.sin(an) * 9.6, i % 2 ? 'G' : 'H');
    }
  }
  const edge = (t: number): Pt => [
    l0 + x - t * (1 + flow),
    r0 + x + t * 1.4 - flow * t + Math.sin(wave + t * 3) * t * 0.6,
  ];
  ink.pleats(top - 1, top + long, edge, 'TUVX', wave);
  const [l, r] = edge(1).map(Math.round) as [number, number];
  for (let px = l; px <= r; px++) {
    const y = Math.round(top + long);
    ink.set(px, y - 2, tack === 'blanket' ? 'e' : 'G');
    ink.set(px, y, 'H');
    if ((px - l) % 3 !== 2) ink.set(px, y + 1, tack === 'blanket' ? 'f' : 'G');
    if (tack !== 'blanket' && (px - l) % 3 === 0) ink.set(px, y + 2, 'I');
  }
  if (tack !== 'blanket')
    for (let i = 0; i < 4; i++) {
      // Lozenges woven down the middle of it.
      const cx = Math.round(lerp(l + 5, r - 5, i / 3));
      const cy = Math.round(top + long - 7);
      ink.stamp(['.G.', 'GKH', '.H.'], cx - 1, cy - 1);
    }
  if (tack === 'caravan') {
    // Bags behind the saddle, a waterskin, a rolled rug.
    ink.limb([28 + x, top + 5], [29 + x, top + 13], 4.4, ['L', 'M', 'N']);
    ink.limb([24 + x, top + 5], [33 + x, top + 5], 1, GOLD);
    ink.set(29 + x, top + 8, 'G');
    ink.limb([21 + x, top], [35 + x, top - 2], 2.6, ['e', 'f', 'g']);
    ink.limb([25 + x, top - 3], [25.6 + x, top + 2], 0.6, GOLD);
    ink.limb([31 + x, top - 4], [31.6 + x, top + 1], 0.6, GOLD);
  }
  // A collar round the neck, with what hangs from it.
  if (tack !== 'blanket') {
    const m = quad(a, b, c, 0.42);
    const n = quad(a, b, c, 0.5);
    ink.limb([m[0] - 5, m[1] - 4], [n[0] + 3, n[1] + 4], 1.4, TEAM);
    for (let i = 0; i < 3; i++) {
      const at: Pt = [lerp(m[0] - 3, n[0] + 3, i / 2), lerp(m[1] - 1, n[1] + 6, i / 2)];
      ink.limb(at, [at[0], at[1] + 3 + Math.sin(wave + i) * 0.5], 1, GOLD);
    }
  }
  head(ink, eye, tack, wave, flow);
  // Slack reins from the bit to the hand.
  const bit: Pt = [eye[0] + 3, eye[1] + 3];
  for (let i = 0; i < 14; i++) {
    const at = (t: number): Pt => [
      lerp(bit[0], reins[0], t),
      lerp(bit[1], reins[1], t) + Math.sin(t * Math.PI) * 6,
    ];
    ink.limb(at(i / 14), at((i + 1) / 14), 0.45, tack === 'blanket' ? ['f', 'g', 'g'] : ['H', 'I', 'I']);
  }
}

/** The camel down on its side of the field: folded legs, its neck along the sand. */
export function fallenCamel(ink: Ink, tack: CamelTack, x: number, floor: number): void {
  const y = floor - 9;
  ink.limb([x + 6, floor - 2], [x - 4, floor - 1], 1.8, FAR_COAT);
  ink.limb([x + 40, floor - 3], [x + 30, floor - 1], 2, FAR_COAT);
  ink.limb([x + 6, y], [x + 34, y + 1], 9, COAT);
  ink.blob(x + 12, y - 8, 8.5, 8, COAT);
  ink.limb([x + 38, y + 2], [x + 54, floor - 3], 4, COAT);
  ink.limb([x + 54, floor - 3], [x + 60, floor - 3], 3, COAT);
  const [l, r] = tack === 'royal' ? [2, 34] : [12, 32];
  ink.pleats(y - 9, floor - 3, (t) => [x + l - t, x + r + t], 'TUVX', 0);
  for (let px = x + l - 1; px <= x + r + 1; px++) ink.set(px, floor - 3, px % 3 ? 'G' : 'H');
  if (tack === 'royal') ink.blob(x + 12, y - 8, 8.7, 7.8, TEAM);
  head(ink, [x + 63, floor - 6], tack, 0, 0);
  // Its eye is shut.
  ink.limb([x + 62, floor - 7], [x + 65, floor - 7], 0.5, ['@', '@', '@']);
}
