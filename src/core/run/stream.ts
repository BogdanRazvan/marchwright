import { createRng, type Rng, type RngStream } from '../rng';
import type { DeepMutable, Draft } from './draft';

/** Use one persisted RNG stream inside the draft. */
export function stream<T>(s: Draft, name: RngStream, fn: (rng: Rng) => T): T {
  const rng = createRng(s.rng[name]);
  const v = fn(rng);
  s.rng[name] = rng.state();
  return v;
}

export const mut = <T>(v: T): DeepMutable<T> => v as DeepMutable<T>;
