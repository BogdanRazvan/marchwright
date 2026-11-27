/** Board geometry: one place for the size and the two halves. */
export const BOARD_W = 8;
export const BOARD_H = 8;

/** The enemy holds rows 0..HALF-1, the player HALF..BOARD_H-1. */
export const HALF = BOARD_H / 2;
/** Player rows, front line first. */
export const PLAYER_ROWS: readonly number[] = Array.from({ length: BOARD_H - HALF }, (_, i) => HALF + i);
/** Enemy rows, front line first. */
export const ENEMY_ROWS: readonly number[] = Array.from({ length: HALF }, (_, i) => HALF - 1 - i);
/** Columns from the centre outwards (auto-placement fills the middle first). */
export const COLUMN_ORDER: readonly number[] = Array.from({ length: BOARD_W }, (_, i) =>
  i % 2 === 0 ? Math.floor((BOARD_W - 1) / 2) - i / 2 : Math.ceil((BOARD_W - 1) / 2) + (i - 1) / 2,
);

export function isPlayerCell(x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < BOARD_W && y >= HALF && y < BOARD_H;
}
