import type { LayoutDef } from '../../core/terrain';

/**
 * Battlefield layouts (spec 0036). Rows run from the enemy back row (top) to the player back row.
 * Mirrored layouts list the enemy half only. Cells: `.` open, `~` river, `=` bridge, `#` rock,
 * `f` forest, `m` mud. `tests/terrain.test.ts` checks every one.
 */
const list: LayoutDef[] = [
  // ---- mirrored: the same ground for both sides ----
  {
    id: 'twin_bridges',
    name: 'Twin Bridges',
    mirrored: true,
    favours: 'none',
    rows: ['........', '........', '........', '~==~~==~'],
  },
  {
    id: 'scattered_rocks',
    name: 'Scattered Rocks',
    mirrored: true,
    favours: 'none',
    rows: ['........', '.#....#.', '...#....', '........'],
  },
  {
    id: 'forest_edges',
    name: 'Forest Edges',
    mirrored: true,
    favours: 'none',
    rows: ['ff....ff', 'f......f', '........', '........'],
  },
  {
    id: 'bog',
    name: 'The Bog',
    mirrored: true,
    favours: 'none',
    rows: ['........', '........', '..mmmm..', '..mmmm..'],
  },
  {
    id: 'rocky_pass',
    name: 'Rocky Pass',
    mirrored: true,
    favours: 'none',
    rows: ['........', '........', '##....##', '#......#'],
  },
  {
    id: 'river_woods',
    name: 'River Woods',
    mirrored: true,
    favours: 'none',
    rows: ['f......f', 'ff....ff', '........', '~~==~==~'],
  },
  {
    id: 'stone_circle',
    name: 'Stone Circle',
    mirrored: true,
    favours: 'none',
    rows: ['........', '..#..#..', '........', '.#....#.'],
  },
  {
    id: 'mud_flats',
    name: 'Mud Flats',
    mirrored: true,
    favours: 'none',
    rows: ['mm....mm', '........', '..m..m..', 'mm....mm'],
  },
  // ---- one sided: designed to favour a side ----
  {
    id: 'the_ford',
    name: 'The Ford',
    mirrored: false,
    favours: 'enemy',
    // The river runs along your front row: your line wades in through one narrow ford.
    rows: ['........', '........', '........', '........', '~~~==~~~', '........', '........', '........'],
  },
  {
    id: 'dark_wood',
    name: 'The Dark Wood',
    mirrored: false,
    favours: 'enemy',
    // Their back line waits hidden in the trees.
    rows: ['ffffffff', 'ffffffff', '........', '........', '........', '........', '........', '........'],
  },
  {
    id: 'ambush_wood',
    name: 'Ambush Wood',
    mirrored: false,
    favours: 'player',
    // Your front line starts hidden in the trees.
    rows: ['........', '........', '........', '........', 'ffffffff', 'ffffffff', '........', '........'],
  },
  {
    id: 'sunken_road',
    name: 'Sunken Road',
    mirrored: false,
    favours: 'player',
    // Their front line stands in mud.
    rows: ['........', '........', '........', 'mmmmmmmm', '........', '........', '........', '........'],
  },
];

export const layouts: Readonly<Record<string, LayoutDef>> = Object.fromEntries(list.map((l) => [l.id, l]));
