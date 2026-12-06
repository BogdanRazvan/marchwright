/**
 * The damage board's lines (spec 0073): one per unit, or every summon of a side folded into one line
 * once there are two or more. Pure, so it is tested on its own.
 */
import type { MeterRow } from '../core';

export type TypeTotals = MeterRow['byType'];

/** One line of the board: a unit, or every summon of a side folded together. */
export interface MeterLine {
  key: string;
  name: string;
  color: string;
  summon: boolean;
  /** How many summons this line stands for (folded line only). */
  count?: number;
  byType: TypeTotals;
  taken: number;
  healed: number;
}

/** Damage dealt: the three types summed. */
export const dealtOf = (t: TypeTotals): number => t.physical + t.magic + t.true;

/**
 * The board's lines for `rows`. `look` names and colours a row. Summons fold into one
 * "Summons ×N" line (coloured as the first) unless `showSummons` or there are fewer than two; the lines
 * are then sorted by damage dealt, a unit before the folded line on a tie.
 */
export function meterLines(
  rows: readonly MeterRow[],
  look: (r: MeterRow) => { name: string; color: string },
  showSummons: boolean,
): MeterLine[] {
  const line = (r: MeterRow): MeterLine => ({
    key: String(r.uid),
    ...look(r),
    summon: r.summoned,
    byType: r.byType,
    taken: r.taken,
    healed: r.healed,
  });
  const summons = rows.filter((r) => r.summoned);
  const first = summons[0];
  if (showSummons || summons.length < 2 || !first) return rows.map(line);
  const sum = (f: (r: MeterRow) => number): number => summons.reduce((n, r) => n + f(r), 0);
  const folded: MeterLine = {
    key: 'summons',
    name: `Summons ×${summons.length}`,
    color: look(first).color,
    summon: true,
    count: summons.length,
    byType: {
      physical: sum((r) => r.byType.physical),
      magic: sum((r) => r.byType.magic),
      true: sum((r) => r.byType.true),
    },
    taken: sum((r) => r.taken),
    healed: sum((r) => r.healed),
  };
  return [...rows.filter((r) => !r.summoned).map(line), folded].sort(
    (a, b) => dealtOf(b.byType) - dealtOf(a.byType) || (a.summon ? 1 : 0) - (b.summon ? 1 : 0),
  );
}
