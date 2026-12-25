/**
 * Your scores in the daily run (spec 0164), kept in this browser: for each day the best try and how many there were.
 */
import { isDay } from '../core';

export interface DayScore {
  /** Null until a try ends. */
  readonly best: number | null;
  readonly tries: number;
  /** A try was played to its end, won or lost, and not given up (spec 0165). */
  readonly finished?: true;
}
export type DailyScores = Readonly<Record<string, DayScore>>;

/** Days kept. */
const KEEP = 30;

/** Today where the player is, as `2026-12-25`. */
export function dayOf(ms: number): string {
  const d = new Date(ms);
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** A stored day in words: "25 Dec". */
export function dayName(day: string): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const count = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

export function readScores(raw: string | null): DailyScores {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (typeof v !== 'object' || v === null) return {};
    return Object.fromEntries(
      Object.entries(v as Record<string, Partial<Record<keyof DayScore, unknown>> | null>).flatMap(
        ([day, s]) =>
          isDay(day) && s && count(s.tries)
            ? [
                [
                  day,
                  {
                    best: count(s.best) ? s.best : null,
                    tries: s.tries,
                    ...(s.finished === true ? { finished: true as const } : {}),
                  },
                ],
              ]
            : [],
      ),
    );
  } catch {
    return {};
  }
}

const withDay = (all: DailyScores, day: string, s: DayScore): DailyScores =>
  Object.fromEntries(
    Object.entries({ ...all, [day]: s })
      .sort(([a], [b]) => (a < b ? 1 : -1))
      .slice(0, KEEP),
  );

export const startTry = (all: DailyScores, day: string): DailyScores =>
  withDay(all, day, { ...all[day], best: all[day]?.best ?? null, tries: (all[day]?.tries ?? 0) + 1 });

/** `finished`: played to its end, not given up. */
export function endTry(all: DailyScores, day: string, score: number, finished: boolean): DailyScores {
  const had = all[day];
  return withDay(all, day, {
    ...had,
    best: Math.max(score, had?.best ?? 0),
    tries: Math.max(1, had?.tries ?? 0),
    ...(finished ? { finished: true } : {}),
  });
}
