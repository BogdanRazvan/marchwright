/** Board geometry: one place for the size and the two halves. */
export const BOARD_W = 8;
export const BOARD_H = 8;

/** The enemy holds rows 0..HALF-1, the player HALF..BOARD_H-1. */
export const HALF = BOARD_H / 2;
/** Player rows, front line first. */
export const PLAYER_ROWS: readonly number[] = Array.from({ length: BOARD_H - HALF }, (_, i) => HALF + i);
/** Enemy rows, front line first. */
export const ENEMY_ROWS: readonly number[] = Array.from({ length: HALF }, (_, i) => HALF - 1 - i);
/**
 * The rows of a team's half in the order the computer fills them for a unit of this range: the row farthest
 * back that still reaches the other side's front line, so the unit attacks from where it stands, then the
 * rows nearer the front, and only then the ones too far back.
 */
export function standRows(team: 'player' | 'enemy', range: number): readonly number[] {
  // The row at index i is i + 1 cells from the other side's front line.
  const front = team === 'enemy' ? ENEMY_ROWS : PLAYER_ROWS;
  const reach = Math.max(1, Math.min(range, front.length));
  return [...front.slice(0, reach).reverse(), ...front.slice(reach)];
}
/** Columns from the centre outwards (auto-placement fills the middle first). */
export const COLUMN_ORDER: readonly number[] = Array.from({ length: BOARD_W }, (_, i) =>
  i % 2 === 0 ? Math.floor((BOARD_W - 1) / 2) - i / 2 : Math.ceil((BOARD_W - 1) / 2) + (i - 1) / 2,
);

export function isPlayerCell(x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < BOARD_W && y >= HALF && y < BOARD_H;
}

/** Whether a cell is on the board. */
export const onBoard = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;

/**
 * A bolt's path (spec 0045): from the cell after `from`, through `through`, on to the board's edge, one
 * cell per step along the longer axis (Bresenham order: the cells a straight line from centre to centre
 * crosses). Never a cell behind `from`. Empty when the two are the same cell.
 */
export function lineCells(
  from: { x: number; y: number },
  through: { x: number; y: number },
): { x: number; y: number }[] {
  const dx = through.x - from.x;
  const dy = through.y - from.y;
  const m = Math.max(Math.abs(dx), Math.abs(dy));
  if (m === 0) return [];
  const out: { x: number; y: number }[] = [];
  for (let i = 1; ; i++) {
    // Halves round away from the start, the same way in both directions, so a line and its mirror match.
    const step = (d: number): number => Math.sign(d) * Math.floor((Math.abs(d) * i) / m + 0.5);
    const x = from.x + step(dx);
    const y = from.y + step(dy);
    if (!onBoard(x, y)) break;
    out.push({ x, y });
  }
  return out;
}

/** The cell `center` and every cell within `radius` of it (Chebyshev), on the board, row by row. */
export function areaCells(center: { x: number; y: number }, radius: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let y = center.y - radius; y <= center.y + radius; y++)
    for (let x = center.x - radius; x <= center.x + radius; x++) if (onBoard(x, y)) out.push({ x, y });
  return out;
}

/**
 * Where a team's cannon stands (spec 0112): the free cell of its half nearest `want`, by default the middle
 * of its back row. Null when the half is full.
 */
export function cannonSpot(
  team: 'player' | 'enemy',
  want: { x: number; y: number } | undefined,
  taken: (x: number, y: number) => boolean,
): { x: number; y: number } | null {
  const rows = [...(team === 'player' ? PLAYER_ROWS : ENEMY_ROWS)].reverse();
  const at = want ?? { x: COLUMN_ORDER[0] ?? 0, y: rows[0] ?? 0 };
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (const y of rows)
    for (const x of COLUMN_ORDER) {
      if (taken(x, y)) continue;
      // The same row first: a cannon shoved off its cell stays in line.
      const d = Math.max(Math.abs(x - at.x), Math.abs(y - at.y)) * 10 + Math.abs(y - at.y);
      if (d < bestD) {
        best = { x, y };
        bestD = d;
      }
    }
  return best;
}
