/**
 * Battlefield terrain (spec 0036): what lies on each cell of the board, the hand made layouts it comes
 * from, and the checks that keep every layout fair to walk. Pure and deterministic.
 */
import { BOARD_H, BOARD_W, HALF } from './board';

export type TerrainKind = 'open' | 'river' | 'bridge' | 'rock' | 'forest' | 'mud';

/** One kind per cell, index `y * BOARD_W + x`. Absent means open ground everywhere. */
export type TerrainGrid = readonly TerrainKind[];

/** A hand made layout. Rows are top (enemy back row) to bottom (player back row). */
export interface LayoutDef {
  readonly id: string;
  readonly name: string;
  /**
   * `mirrored`: the 4 enemy rows (0 to 3); the player half is their mirror (row r is row 7 minus r,
   * columns not flipped). Otherwise all 8 rows. Cells: `.` open, `~` river, `=` bridge, `#` rock,
   * `f` forest, `m` mud.
   */
  readonly rows: readonly string[];
  readonly mirrored: boolean;
  /** Which side the ground helps, as designed. Mirrored layouts are always 'none'. */
  readonly favours: 'none' | 'player' | 'enemy';
}

export const TERRAIN_CHARS: Readonly<Record<string, TerrainKind>> = {
  '.': 'open',
  '~': 'river',
  '=': 'bridge',
  '#': 'rock',
  f: 'forest',
  m: 'mud',
};

/** River and rock: nothing walks, stands or is placed there. */
export const blocksWalk = (k: TerrainKind): boolean => k === 'river' || k === 'rock';
export const placeable = (k: TerrainKind): boolean => !blocksWalk(k);

export function terrainAt(grid: TerrainGrid | undefined, x: number, y: number): TerrainKind {
  return grid?.[y * BOARD_W + x] ?? 'open';
}

/** The full grid of a layout (mirrored layouts get their player half). */
export function resolveLayout(def: LayoutDef): TerrainKind[] {
  const rows = def.mirrored ? [...def.rows, ...[...def.rows].reverse()] : def.rows;
  const out: TerrainKind[] = [];
  for (let y = 0; y < BOARD_H; y++)
    for (let x = 0; x < BOARD_W; x++) out.push(TERRAIN_CHARS[rows[y]?.[x] ?? '.'] ?? 'open');
  return out;
}

const STEPS: readonly (readonly [number, number])[] = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
];

/**
 * Whether a unit may step from (x, y) by (dx, dy) as far as terrain goes: the target is walkable and a
 * diagonal step does not squeeze between two blocked cells.
 */
export function terrainStepOk(
  grid: TerrainGrid | undefined,
  x: number,
  y: number,
  dx: number,
  dy: number,
): boolean {
  if (!grid) return true;
  const nx = x + dx;
  const ny = y + dy;
  if (blocksWalk(terrainAt(grid, nx, ny))) return false;
  if (dx !== 0 && dy !== 0 && blocksWalk(terrainAt(grid, nx, y)) && blocksWalk(terrainAt(grid, x, ny)))
    return false;
  return true;
}

/** Walkable cells reachable from `start` without `skip` (terrain only, units ignored). */
function reachable(grid: TerrainGrid, start: number, skip = -1): Set<number> {
  const seen = new Set<number>([start]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i] as number;
    const x = k % BOARD_W;
    const y = (k - x) / BOARD_W;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD_W || ny >= BOARD_H) continue;
      const nk = ny * BOARD_W + nx;
      if (nk === skip || seen.has(nk) || !terrainStepOk(grid, x, y, dx, dy)) continue;
      seen.add(nk);
      queue.push(nk);
    }
  }
  return seen;
}

/**
 * Everything wrong with a layout (empty when it is fine): known cells and sizes, exact mirrors, one
 * connected walkable region, no single cell the halves depend on (crossings at least 2 wide), and at
 * least `minFreePerHalf` placeable cells per half.
 */
export function validateLayout(def: LayoutDef, minFreePerHalf: number): string[] {
  const out: string[] = [];
  const want = def.mirrored ? HALF : BOARD_H;
  if (def.rows.length !== want) out.push(`${def.id}: ${def.rows.length} rows, want ${want}`);
  def.rows.forEach((r, i) => {
    if (r.length !== BOARD_W) out.push(`${def.id}: row ${i} has ${r.length} cells, want ${BOARD_W}`);
    for (const c of r) if (!(c in TERRAIN_CHARS)) out.push(`${def.id}: unknown cell '${c}' in row ${i}`);
  });
  if (def.mirrored && def.favours !== 'none') out.push(`${def.id}: a mirrored layout favours no side`);
  if (out.length) return out;

  const grid = resolveLayout(def);
  const walkable = grid.flatMap((k, i) => (blocksWalk(k) ? [] : [i]));
  const first = walkable[0];
  if (first === undefined) return [`${def.id}: no walkable cell`];
  if (reachable(grid, first).size !== walkable.length) out.push(`${def.id}: walkable cells are cut apart`);

  const enemyHalf = walkable.filter((k) => k < HALF * BOARD_W);
  const playerHalf = walkable.filter((k) => k >= HALF * BOARD_W);
  for (const [name, cells] of [
    ['enemy', enemyHalf],
    ['player', playerHalf],
  ] as const)
    if (cells.length < minFreePerHalf)
      out.push(`${def.id}: the ${name} half has ${cells.length} placeable cells, want ${minFreePerHalf}`);

  // Crossings at least 2 wide: losing any one cell still leaves a way between the halves.
  for (const cut of walkable) {
    const from = enemyHalf.find((k) => k !== cut);
    if (from === undefined) continue;
    const seen = reachable(grid, from, cut);
    if (!playerHalf.some((k) => k !== cut && seen.has(k))) {
      out.push(`${def.id}: the halves meet only through cell ${cut % BOARD_W},${Math.floor(cut / BOARD_W)}`);
      break;
    }
  }
  return out;
}
