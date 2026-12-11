/**
 * How the act map marks the places you can march to (spec 0062, round 4): one of four looks, picked by the
 * run's seed so it stays the same for the whole run. The shapes here are pure; `components/MapMarks.tsx`
 * draws them.
 */
import { choices, newRun, type GameCtx, type RunState } from '../core';

export const MARK_STYLES = ['bloom', 'ink', 'flame', 'lantern'] as const;
export type MarkStyle = (typeof MARK_STYLES)[number];

/** The run's look. The seed is mixed first, so it does not follow the season, which reads the seed too. */
export function markStyle(seed: number): MarkStyle {
  let h = Math.imul(seed ^ 0x5bd1e995, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return MARK_STYLES[((h ^ (h >>> 16)) >>> 0) % MARK_STYLES.length] as MarkStyle;
}

/** The way from the start to the first fork, so a run that has walked it stands before a choice. */
export function pathToFork(run: RunState): string[] {
  const path = choices(run).slice(0, 1);
  for (;;) {
    const next = run.map.nodes[path[path.length - 1] ?? '']?.next ?? [];
    if (next.length !== 1 || path.length > 60) return path;
    path.push(next[0] as string);
  }
}

/** A fresh run whose map has this look: the first from `seed` on. */
export function runWithLook(ctx: GameCtx, look: MarkStyle, seed: number): RunState {
  let s = seed >>> 0;
  while (markStyle(s) !== look) s = (s + 1) >>> 0;
  const run = newRun(ctx, s);
  // A new run opens on its first fight: this one has marched past it, to the map.
  return { ...run, path: pathToFork({ ...run, path: [] }), phase: { kind: 'map' } };
}

const n1 = (n: number): string => n.toFixed(1);
/** A steady number from a place's id, so each place's shape is its own and never changes. */
export const seedOf = (id: string): number => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7);

/** An animation's frames: `count` steps round one full turn, ending where it began so it loops. */
export function frames(shape: (phase: number) => string, count = 10): string {
  return Array.from({ length: count + 1 }, (_, i) => shape(((i % count) / count) * Math.PI * 2)).join(';');
}

/** A blot of ink of radius `r`; `phase` (0 to 2π) swells and sinks its rim a little. */
export function inkPath(id: string, r: number, phase: number): string {
  const n = 15;
  const s = seedOf(id);
  const at = (i: number): [number, number] => {
    const k = ((i % n) + n) % n;
    const t = (k / n) * Math.PI * 2;
    const rim = k % 2 ? 0.92 : 1.1 + 0.11 * (1 + Math.sin(s + k * 5.3));
    const q = r * rim * (1 + 0.065 * Math.sin(phase + k * 2.4 + s));
    return [Math.cos(t) * q, Math.sin(t) * q];
  };
  let d = '';
  for (let i = 0; i <= n; i++) {
    const [ax, ay] = at(i);
    const [bx, by] = at(i + 1);
    const mid = `${n1((ax + bx) / 2)} ${n1((ay + by) / 2)}`;
    d += i ? `Q${n1(ax)} ${n1(ay)} ${mid}` : `M${mid}`;
  }
  return `${d}Z`;
}

/** The droplets thrown out around a blot. */
export function inkDrops(id: string, r: number): { x: number; y: number; r: number }[] {
  const s = seedOf(id);
  return Array.from({ length: 6 }, (_, i) => {
    const t = s + i * 1.05 + 0.5 * Math.sin(s + i * 7);
    const q = r * (1.34 + 0.16 * Math.sin(s * 3 + i * 4));
    return { x: Math.cos(t) * q, y: Math.sin(t) * q * 0.85, r: 2 + 1.7 * (1 + Math.sin(s + i * 9)) };
  });
}

/** One tongue of fire: a drop standing on `y`, its tip swaying and reaching as `phase` turns. */
function tongue(x: number, y: number, w: number, h: number, phase: number, sway: number): string {
  const tip = h * (1 + 0.1 * Math.sin(phase * 2 + x));
  const tx = x + sway * Math.sin(phase + x * 0.2);
  // The middle leans the other way from the tip, so the tongue curls instead of tilting.
  const mx = -sway * 0.55 * Math.sin(phase + x * 0.2 - 0.9);
  return (
    `M${n1(x - w)} ${n1(y - w * 0.5)}` +
    `C${n1(x - w * 1.12 + mx)} ${n1(y - tip * 0.5)} ${n1(tx - w * 0.1)} ${n1(y - tip * 0.62)} ${n1(tx)} ${n1(y - tip)}` +
    `C${n1(tx + w * 0.22)} ${n1(y - tip * 0.64)} ${n1(x + w * 1.14 + mx)} ${n1(y - tip * 0.55)} ${n1(x + w)} ${n1(y - w * 0.5)}` +
    `C${n1(x + w)} ${n1(y + w * 0.15)} ${n1(x + w * 0.5)} ${n1(y + w * 0.3)} ${n1(x)} ${n1(y + w * 0.3)}` +
    `C${n1(x - w * 0.5)} ${n1(y + w * 0.3)} ${n1(x - w)} ${n1(y + w * 0.15)} ${n1(x - w)} ${n1(y - w * 0.5)}Z`
  );
}

/** A fire's layers, from the red outside in: each is three tongues that move out of step. */
export const FLAME_LAYERS = ['outer', 'middle', 'inner'] as const;
export function flamePath(layer: (typeof FLAME_LAYERS)[number], phase: number): string {
  if (layer === 'inner') return tongue(0, 18, 24, 64, phase + 1.8, 5);
  const k = layer === 'outer' ? 1 : 0.78;
  const lag = layer === 'outer' ? 0 : 0.9;
  const y = layer === 'outer' ? 22 : 21;
  return (
    tongue(-19 * k, y, 19 * k, 76 * k, phase + lag + 2.2, 8 * k) +
    tongue(20 * k, y, 18 * k, 68 * k, phase + lag + 4.1, 8 * k) +
    tongue(0, y, 30 * k, 108 * k, phase + lag, 10 * k)
  );
}
