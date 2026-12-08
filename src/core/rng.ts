/**
 * Seeded RNG: the only source of randomness in src/core. mulberry32 keeps its state in one uint32,
 * so it serialises straight into RunState.
 */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  weighted<T>(entries: readonly (readonly [T, number])[]): T;
  shuffle<T>(items: readonly T[]): T[];
  /** Current state, to persist. */
  state(): number;
}

/** Independent streams so that, for example, rolling an inn never changes the map or a battle. */
/** `pit` rolls the Fighting Pit's table and coin (spec 0105). `places` rolls place offers (prisoners, bands, quests) and `minigames` the games (spec 0059). */
export type RngStream =
  'map' | 'draft' | 'rewards' | 'offers' | 'events' | 'enemies' | 'places' | 'minigames' | 'pit';
export const RNG_STREAMS: readonly RngStream[] = [
  'map',
  'draft',
  'rewards',
  'offers',
  'events',
  'enemies',
  'places',
  'minigames',
  'pit',
];

export function createRng(seed: number): Rng {
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    chance: (p) => p > 0 && next() < p,
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) throw new Error('rng.pick on empty list');
      return items[int(0, items.length - 1)] as T;
    },
    weighted<T>(entries: readonly (readonly [T, number])[]): T {
      let total = 0;
      for (const [, w] of entries) total += Math.max(0, w);
      if (total <= 0) throw new Error('rng.weighted with no positive weights');
      let roll = next() * total;
      let last: T | undefined;
      for (const [value, w] of entries) {
        if (w <= 0) continue;
        last = value;
        roll -= w;
        if (roll < 0) return value;
      }
      return last as T; // float edge case
    },
    shuffle<T>(items: readonly T[]): T[] {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i);
        const tmp = out[i] as T;
        out[i] = out[j] as T;
        out[j] = tmp;
      }
      return out;
    },
    state: () => s,
  };
}

/** Deterministic 32-bit hash for deriving seeds, e.g. hashSeed(runSeed, 'battle', nodeId, attempt). */
export function hashSeed(...parts: readonly (string | number)[]): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const str = typeof part === 'number' ? `#${part >>> 0}` : `$${part}`;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Run `fn` with a stream rng and return its result plus the advanced state. */
export function withStream<T>(state: number, fn: (rng: Rng) => T): { value: T; state: number } {
  const rng = createRng(state);
  const value = fn(rng);
  return { value, state: rng.state() };
}
