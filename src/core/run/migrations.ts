/**
 * Runs saved by an older version (spec 0165). Raising `RUN_STATE_VERSION` needs one of two things for the version
 * it leaves behind: a step here that turns its runs into the next version's, or an entry in `BREAKS`.
 */

/** A run as it was parsed, of a shape only its own version knows. */
export type OldRun = Readonly<Record<string, unknown>>;

/**
 * The save version of the first public build. Until that build is out, raise it together with
 * `RUN_STATE_VERSION`: nobody has a run to convert yet.
 */
export const FIRST_RELEASE = 24;

/** `MIGRATIONS[n]` turns a version `n` run into version `n + 1`. The version number itself is set for it. */
export const MIGRATIONS: Readonly<Record<number, (run: OldRun) => OldRun>> = {};

/** For a version with no step: the Steam branch that still plays its runs. */
export const BREAKS: Readonly<Record<number, string>> = {};

/** The run brought up to version `to`, or the version it got stuck at. A step may throw on a damaged run. */
export function convertRun(
  run: OldRun,
  from: number,
  to: number,
): { readonly run: OldRun } | { readonly stuckAt: number } {
  let now = run;
  for (let v = from; v < to; v++) {
    const step = MIGRATIONS[v];
    if (!step) return { stuckAt: v };
    now = { ...step(now), version: v + 1 };
  }
  return { run: now };
}
