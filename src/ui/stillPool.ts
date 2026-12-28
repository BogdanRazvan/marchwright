/**
 * The workers that build still portraits in the background: what is on screen first, then the rest of the list, so
 * scrolling down the library finds its units already drawn. They stop once nothing has waited for a while.
 */
import type { Still } from '../art/sprites/still';

export interface StillJob {
  readonly unit: string;
  readonly wolf: boolean;
}
/** `still` is null when a worker says it has loaded. */
export interface StillAnswer {
  readonly still: Still | null;
}

/**
 * Which waiting figure to build next: one on screen, else the one that follows a figure on screen most closely
 * (the library's detail panel comes last and is always on screen), else the last one above the screen.
 * `figures` are in the order they are listed.
 */
export function nextStill<T extends { readonly seen: boolean }>(
  figures: Iterable<T>,
  waits: (l: T) => boolean,
): T | undefined {
  let above: T | undefined;
  let below: T | undefined;
  let nearest = Infinity;
  /** Figures since the last one on screen; Infinity before the first. */
  let since = Infinity;
  for (const l of figures) {
    since = l.seen ? 0 : since + 1;
    if (!waits(l)) continue;
    if (l.seen) return l;
    if (since === Infinity) above = l;
    else if (since < nearest) {
      nearest = since;
      below = l;
    }
  }
  return below ?? above;
}

/** At most this many at once: the page and the rest of the computer keep their cores. */
const WORKERS = 3;
const IDLE_MS = 10_000;

export class StillPool<K> {
  private workers: Worker[] = [];
  private free: Worker[] = [];
  private readonly building = new Map<Worker, K>();
  private broken = typeof Worker !== 'function';
  private rest: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly done: (key: K, still: Still) => void) {}

  /** A worker has loaded, so the page need not build anything itself. */
  get running(): boolean {
    return this.free.length + this.building.size > 0;
  }

  isBuilding(key: K): boolean {
    for (const k of this.building.values()) if (k === key) return true;
    return false;
  }

  start(): void {
    if (this.broken || this.workers.length) return;
    const cores = navigator.hardwareConcurrency || 2;
    try {
      for (let i = 0; i < Math.max(1, Math.min(WORKERS, cores - 2)); i++) {
        const w = new Worker(new URL('./still.worker.ts', import.meta.url), { type: 'module' });
        this.workers.push(w);
        w.onmessage = (e: MessageEvent<StillAnswer>) => {
          const key = this.building.get(w);
          this.building.delete(w);
          this.free.push(w);
          if (e.data.still && key !== undefined) this.done(key, e.data.still);
        };
        // A broken worker: the page builds what is on screen itself, as it does without workers.
        w.onerror = () => {
          this.broken = true;
          this.stop();
        };
      }
    } catch {
      this.broken = true;
      this.stop();
    }
  }

  /** Hands work to every free worker; `next` gives nothing when nothing waits. */
  feed(next: () => { readonly key: K; readonly job: StillJob } | undefined): void {
    while (this.free.length) {
      const n = next();
      if (!n) break;
      clearTimeout(this.rest);
      this.rest = undefined;
      const w = this.free.pop() as Worker;
      this.building.set(w, n.key);
      w.postMessage(n.job);
    }
    if (this.workers.length && this.free.length === this.workers.length)
      this.rest ??= setTimeout(() => this.stop(), IDLE_MS);
  }

  private stop(): void {
    clearTimeout(this.rest);
    this.rest = undefined;
    for (const w of this.workers) w.terminate();
    this.workers = [];
    this.free = [];
    this.building.clear();
  }
}
