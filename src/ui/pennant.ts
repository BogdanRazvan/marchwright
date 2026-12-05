/**
 * The pennant where you stand (spec 0062, 2026-12-05): a swallowtail cloth on a pole whose edges ripple.
 * `pennantPath` draws one moment of the ripple; the map steps through `pennantFrames` to make it wave.
 */
const LEN = 28;
const TALL = 16;
const NOTCH = 7;
const SAMPLES = 8;

/** The ripple's height at a point along the cloth: none at the pole, growing toward the tail. */
const lift = (x: number, phase: number): number => (x / LEN) * 2.8 * Math.sin(phase - x / 7);

const f = (v: number): string => (Math.round(v * 10) / 10).toString();

/** The cloth at one phase of its ripple, hanging from the pole top at (0, 0). */
export function pennantPath(phase: number): string {
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => (i / SAMPLES) * LEN);
  const top = xs.map((x) => `L${f(x)} ${f(lift(x, phase))}`);
  const bottom = [...xs].reverse().map((x) => `L${f(x)} ${f(TALL + lift(x, phase))}`);
  const notch = `L${f(LEN - NOTCH)} ${f(TALL / 2 + lift(LEN - NOTCH, phase))}`;
  const [first, ...restBottom] = bottom;
  return `M0 0${top.slice(1).join('')}${notch}${first ?? ''}${restBottom.join('')}Z`;
}

/** A light fold line just under the top edge, rippling with it. */
export function pennantFold(phase: number): string {
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => (i / SAMPLES) * (LEN - NOTCH));
  return xs.map((x, i) => `${i ? 'L' : 'M'}${f(x)} ${f(4 + lift(x, phase))}`).join('');
}

/** One full ripple in four steps, back to the start, for an SVG `animate` of `d`. */
export function pennantFrames(draw: (phase: number) => string): string {
  return [0, 1, 2, 3, 4].map((k) => draw((k * Math.PI) / 2)).join(';');
}
