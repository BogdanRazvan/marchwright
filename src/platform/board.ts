/** The daily table on Steam (spec 0165), as the page and the desktop shell both know it. */

export interface BoardRow {
  readonly rank: number;
  /** Null until Steam sends it. */
  readonly name: string | null;
  readonly score: number;
  readonly me: boolean;
}

export interface BoardRows {
  /** The best ten. */
  readonly top: readonly BoardRow[];
  /** Your friends, without you. */
  readonly friends: readonly BoardRow[];
  /** Your own row, also when it is in the top. */
  readonly mine: BoardRow | null;
}

/** `already`: Steam has a score of yours for that day, so this one was not sent. */
export type Submitted = 'posted' | 'already' | 'offline';

export interface Board {
  submit(table: string, score: number): Promise<Submitted>;
  read(table: string): Promise<BoardRows | 'offline'>;
}

/** Each day and game version has its own table: a balance change makes another run of the same day. */
export const tableOf = (day: string, version: string): string => `daily_${day}_${version}`;

export const isTable = (v: unknown): v is string =>
  typeof v === 'string' && /^daily_\d{4}-\d{2}-\d{2}_\d[0-9A-Za-z.-]{0,31}$/.test(v);

/** Steam keeps scores as 32 bit whole numbers. */
export const isScore = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 2 ** 31;
