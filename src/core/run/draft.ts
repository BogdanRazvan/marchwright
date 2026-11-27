import type { RunState } from './types';

/** Deep-mutable view used inside the reducer; callers only ever see the readonly RunState. */
export type DeepMutable<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly (infer U)[]
    ? DeepMutable<U>[]
    : T extends object
      ? { -readonly [K in keyof T]: DeepMutable<T[K]> }
      : T;

export type Draft = DeepMutable<RunState>;

export function draftOf(state: RunState): Draft {
  return structuredClone(state) as Draft;
}

export class RuleError extends Error {}

export function fail(message: string): never {
  throw new RuleError(message);
}
