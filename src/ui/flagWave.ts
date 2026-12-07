/**
 * The Fight flag's cloth in the wind (spec 0074, option P of the second design round): the shape of a
 * swallowtail flag on a pole, as SVG path data. A travelling wave runs from the pole to the fly, held
 * still at the pole and growing towards the free end. `phase` is how far the wave has travelled (the
 * caller adds `speed` times the frame's seconds, so a change of wind never jumps); `amp` its height.
 */

/** The flag's frame in its SVG (viewBox 0 0 184 92): where the cloth meets the pole, and its size. */
export const FLAG = { x0: 16, top: 10, height: 50, length: 152, notch: 16 } as const;

/** Samples along each edge: enough that the curve reads smooth at the flag's size. */
const STEPS = 18;

export interface Wind {
  /** Wave height at the fly end, in SVG units. */
  readonly amp: number;
  /** Radians a second the wave travels. */
  readonly speed: number;
}

export const BREEZE: Wind = { amp: 3.2, speed: 2.4 };
export const GUST: Wind = { amp: 8.5, speed: 9 };

/** Waves along the flag's length: one and a bit, so the cloth shows a fold and a half. */
const K = (Math.PI * 2 * 1.25) / FLAG.length;

/** How far the cloth at `u` (0 at the pole, 1 at the fly) is lifted at wave `phase`. */
export function lift(u: number, phase: number, amp: number): number {
  return amp * Math.pow(u, 1.2) * Math.sin(K * u * FLAG.length - phase);
}

/** The wave's slope at `u`: light on the rising side of a fold, shade on the falling side (-1 to 1). */
export function slope(u: number, phase: number): number {
  return Math.cos(K * u * FLAG.length - phase) * Math.min(1, u * 3);
}

const f = (n: number): string => n.toFixed(2);

/** Points along an edge `dy` below the top, from the pole to the fly. */
function edge(phase: number, amp: number, dy: number, inset = 0): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= STEPS; i++) {
    const u = i / STEPS;
    // The cloth draws in a little as it waves: the fly end comes back towards the pole.
    const pull = Math.abs(lift(u, phase, amp)) * 0.25 * u;
    const x = FLAG.x0 + inset + u * (FLAG.length - 2 * inset) - pull;
    pts.push([x, FLAG.top + dy + lift(u, phase, amp)]);
  }
  return pts;
}

/** The cloth's outline at wave `phase`: top edge out, the swallowtail notch, bottom edge back. */
export function clothPath(phase: number, amp: number): string {
  const top = edge(phase, amp, 0);
  const bottom = edge(phase, amp, FLAG.height);
  const mid = lift(1, phase, amp) + FLAG.top + FLAG.height / 2;
  const end = top[top.length - 1] ?? [0, 0];
  const notchX = end[0] - FLAG.notch;
  return (
    `M${top.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')}` +
    ` L${f(notchX)} ${f(mid)}` +
    ` L${bottom
      .slice()
      .reverse()
      .map(([x, y]) => `${f(x)} ${f(y)}`)
      .join(' L')} Z`
  );
}

/** A line `dy` below the top, inset from the pole and the notch: the stitched hems and the word's path. */
export function linePath(phase: number, amp: number, dy: number, inset: number): string {
  const pts = edge(phase, amp, dy, inset).filter(
    ([x]) => x <= FLAG.x0 + FLAG.length - FLAG.notch - inset / 2,
  );
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')}`;
}

/** The wind between two settings, `k` of the way (0 to 1). */
export function mixWind(a: Wind, b: Wind, k: number): Wind {
  return { amp: a.amp + (b.amp - a.amp) * k, speed: a.speed + (b.speed - a.speed) * k };
}
