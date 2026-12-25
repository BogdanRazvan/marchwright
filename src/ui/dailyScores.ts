/**
 * Your scores in the daily run (spec 0164): for each day the best try, how many there were, and the first one, which goes
 * on the day's table on Steam (spec 0165).
 */
import { isDay } from '../core';

const SENT = ['pending', 'posted', 'unranked'] as const;

export interface DayScore {
  /** Null until a try ends. */
  readonly best: number | null;
  readonly tries: number;
  /** A try was played to its end, won or lost, and not given up (spec 0165). */
  readonly finished?: true;
  /** The first try's score, once it ends. Only that one goes on the table on Steam. */
  readonly first?: number;
  /** The game version the first try started on. */
  readonly version?: string;
  /** Where the first try's score is. `unranked`: the game was updated since that try began, or it can't be opened. */
  readonly sent?: (typeof SENT)[number];
}
export type DailyScores = Readonly<Record<string, DayScore>>;

/** Days kept. */
const KEEP = 30;

/** The day of the daily run, as `2026-12-25`: it changes at midnight UTC, at the same moment for everyone. */
export const dayOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const DAY_MS = 24 * 60 * 60 * 1000;

/** When the next daily starts, on the player's own clock: "02:00". */
export const nextDailyAt = (ms: number): string =>
  new Date((Math.floor(ms / DAY_MS) + 1) * DAY_MS).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

/** A stored day in words: "25 Dec". */
export function dayName(day: string): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const count = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

const sentOf = (v: unknown): Pick<DayScore, 'sent'> => {
  const sent = SENT.find((s) => s === v);
  return sent ? { sent } : {};
};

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
                    ...(count(s.first) ? { first: s.first } : {}),
                    ...(typeof s.version === 'string' ? { version: s.version } : {}),
                    ...sentOf(s.sent),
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

/** A try begins. The day's first notes its version; a day already played before versions were noted can't be ranked. */
export function startTry(all: DailyScores, day: string, version: string | null): DailyScores {
  const had = all[day];
  const tries = had?.tries ?? 0;
  const ranked: Partial<DayScore> =
    version === null || had?.version !== undefined ? {} : tries === 0 ? { version } : { sent: 'unranked' };
  return withDay(all, day, { ...had, best: had?.best ?? null, tries: tries + 1, ...ranked });
}

/** `finished`: played to its end, not given up. `version`: the game's now. */
export function endTry(
  all: DailyScores,
  day: string,
  score: number,
  finished: boolean,
  version: string | null,
): DailyScores {
  const had = all[day];
  const tries = Math.max(1, had?.tries ?? 0);
  const first: Partial<DayScore> =
    tries > 1 || had?.first !== undefined
      ? {}
      : {
          first: score,
          ...(version === null ? {} : { sent: had?.version === version ? 'pending' : 'unranked' }),
        };
  return withDay(all, day, {
    ...had,
    best: Math.max(score, had?.best ?? 0),
    tries,
    ...(finished ? { finished: true } : {}),
    ...first,
  });
}

/** After a daily couldn't be opened: first tries that never ended, but for the one under way, won't be ranked. */
export function loseTries(all: DailyScores, underWay: string | undefined): DailyScores {
  const lost = Object.entries(all).filter(
    ([day, s]) => day !== underWay && s.version !== undefined && s.first === undefined && s.tries === 1,
  );
  if (lost.length === 0) return all;
  return {
    ...all,
    ...Object.fromEntries(lost.map(([day, s]) => [day, { ...s, sent: 'unranked' as const }])),
  };
}

export const markPosted = (all: DailyScores, day: string): DailyScores => {
  const s = all[day];
  return s ? { ...all, [day]: { ...s, sent: 'posted' } } : all;
};
