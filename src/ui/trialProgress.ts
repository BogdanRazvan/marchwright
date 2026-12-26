/**
 * Which trials are open (spec 0162), kept apart from the saved run: winning at your highest opens the
 * next. `chosen` is the one the next run starts at.
 */
export interface TrialProgress {
  readonly unlocked: number;
  readonly chosen: number;
}

export const NO_TRIAL: TrialProgress = { unlocked: 0, chosen: 0 };

const within = (n: unknown, max: number): number =>
  typeof n === 'number' && Number.isInteger(n) ? Math.max(0, Math.min(max, n)) : 0;

/** The stored progress. A win from before trials existed (`wonBefore`) opens the first. */
export function readProgress(raw: string | null, max: number, wonBefore: boolean): TrialProgress {
  let saved: Partial<Record<keyof TrialProgress, unknown>> = {};
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (typeof v === 'object' && v !== null) saved = v;
  } catch {
    // Unreadable: start over from what the history shows.
  }
  const unlocked = within(saved.unlocked, max);
  if (unlocked === 0 && wonBefore && max > 0) return { unlocked: 1, chosen: 1 };
  return { unlocked, chosen: within(saved.chosen, unlocked) };
}

/** After a win at `trial`: a win at the highest one open opens the next, and picks it. */
export function afterWin(p: TrialProgress, trial: number, max: number): TrialProgress {
  if (trial < p.unlocked || p.unlocked >= max) return p;
  return { unlocked: p.unlocked + 1, chosen: p.unlocked + 1 };
}

/** The trial picked by clicking the box of trial `n`: the highest ticked box comes off, any other becomes the highest. */
export const tickTrial = (chosen: number, n: number): number => (n === chosen ? Math.max(0, n - 1) : n);
