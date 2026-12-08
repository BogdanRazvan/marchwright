/**
 * Where everyone stands in a siege's later fights (spec 0104). You place your board once, for the wall;
 * the courtyard and the keep move your units into a formation by reach, and the courtyard puts the enemy
 * on every side.
 */
import { BOARD_H, BOARD_W, COLUMN_ORDER, HALF } from '../board';
import type { BattleUnitSetup, SiegeStage } from '../battle/types';
import type { GameCtx } from '../context';
import type { Cell, UnitId } from '../ids';
import { isRanged } from '../units';

/**
 * A square ring's cells, spread around it: one cell per side in turn (top, right, bottom, left), each side
 * from its centre outwards, the corners last. `lo` and `hi` are the ring's first and last row and column.
 */
function ringOrder(lo: number, hi: number): Cell[] {
  // The inner cells of a side, centre first (the board's column order, trimmed to the side).
  const inner = COLUMN_ORDER.filter((v) => v > lo && v < hi);
  const sides: ((v: number) => Cell)[] = [
    (v) => ({ x: v, y: lo }),
    (v) => ({ x: hi, y: v }),
    // The bottom and left walk the other way round, so the ring turns one way.
    (v) => ({ x: lo + hi - v, y: hi }),
    (v) => ({ x: lo, y: lo + hi - v }),
  ];
  const out: Cell[] = [];
  for (const v of inner) for (const side of sides) out.push(side(v));
  out.push({ x: lo, y: lo }, { x: hi, y: lo }, { x: hi, y: hi }, { x: lo, y: hi });
  return out;
}

/** The courtyard's enemies on the board's outer ring, all four sides in turn (spec 0104, AC-14b). */
export function ringPlace(enemy: readonly BattleUnitSetup[]): BattleUnitSetup[] {
  const cells = ringOrder(0, BOARD_W - 1);
  return enemy.map((u, i) => ({ ...u, cell: cells[i] ?? u.cell }));
}

/** The keep's lord stands at the back, in the middle (spec 0104, AC-16). */
export const LORD_CELL: Cell = { x: Math.floor((BOARD_W - 1) / 2), y: 0 };

/** Placed order: the front row first (the lowest row on your half), then left to right. */
const byPlaced = (a: Cell, b: Cell): number => a.y - b.y || a.x - b.x;

/**
 * Your units' cells for a siege fight (spec 0104, AC-14 and AC-15), in input order. The wall keeps the
 * board as placed. The courtyard puts melee units (reach 1) on the outer ring of the middle 4x4 and the
 * rest in its inner 2x2; the keep puts melee units in rows 4 and 5 and the rest in rows 6 and 7, each on
 * its placed column where it can. A group too big for its cells spills into the other group's.
 */
export function formation(
  ctx: GameCtx,
  stage: SiegeStage,
  units: readonly { readonly def: UnitId; readonly cell: Cell }[],
): Cell[] {
  if (stage === 'wall') return units.map((u) => u.cell);
  const ranged = (u: { def: UnitId }): boolean => {
    const d = ctx.content.db.units[u.def];
    return d ? isRanged(d) : false;
  };
  const order = units.map((u, i) => ({ u, i })).sort((a, b) => byPlaced(a.u.cell, b.u.cell) || a.i - b.i);
  const melee = order.filter((o) => !ranged(o.u));
  const far = order.filter((o) => ranged(o.u));
  const out: Cell[] = units.map((u) => u.cell);
  const taken = new Set<string>();
  const key = (c: Cell): string => `${c.x},${c.y}`;

  if (stage === 'courtyard') {
    const lo = HALF - 2;
    const hi = HALF + 1;
    const outer = ringOrder(lo, hi);
    const inner: Cell[] = [];
    for (let y = lo + 1; y < hi; y++) for (let x = lo + 1; x < hi; x++) inner.push({ x, y });
    const fill = (group: typeof order, first: Cell[], then: Cell[]): void => {
      for (const o of group) {
        const c = [...first, ...then].find((cell) => !taken.has(key(cell)));
        if (!c) continue;
        taken.add(key(c));
        out[o.i] = c;
      }
    };
    fill(melee, outer, inner);
    fill(far, inner, outer);
    return out;
  }

  // The keep: front rows for melee, back rows for the rest, nearest free column to the placed one.
  const front = [HALF, HALF + 1];
  const back = [HALF + 2, HALF + 3].filter((y) => y < BOARD_H);
  const seat = (o: (typeof order)[number], rows: number[], spill: number[]): void => {
    for (const ys of [rows, spill]) {
      // Columns by distance from the placed one, ties to the left.
      const cols = Array.from({ length: BOARD_W }, (_, x) => x).sort(
        (a, b) => Math.abs(a - o.u.cell.x) - Math.abs(b - o.u.cell.x) || a - b,
      );
      for (const x of cols)
        for (const y of ys) {
          const c = { x, y };
          if (taken.has(key(c))) continue;
          taken.add(key(c));
          out[o.i] = c;
          return;
        }
    }
  };
  for (const o of melee) seat(o, front, back);
  for (const o of far) seat(o, back, front);
  return out;
}
