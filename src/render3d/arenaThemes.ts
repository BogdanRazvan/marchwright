/**
 * Battle board themes (2026-12-03): the board keeps its cells, size and readability; a theme sets the
 * tiles' tints, the surroundings, the props, the light and the flame colour. The plan: each act lists
 * three themes and a run picks one per act with its seeded dice (not wired yet). The dungeon is the
 * first; the others follow it.
 */
export const ARENA_THEME_IDS = ['dungeon', 'frost_hall', 'forest_glade'] as const;
export type ArenaThemeId = (typeof ARENA_THEME_IDS)[number];

type RGB = readonly [number, number, number];

export interface ArenaTheme {
  readonly id: ArenaThemeId;
  readonly name: string;
  /** One line on the place, for the library. */
  readonly blurb: string;
  /** Board tiles: the player's half (light, dark) and the enemy's (light, dark). */
  readonly tiles: { readonly light: RGB; readonly dark: RGB; readonly enemy: RGB; readonly enemyDark: RGB };
  /** The floor around the board, and the stone of walls and pillars. */
  readonly outer: RGB;
  readonly wall: RGB;
  /** What stands around the board. */
  readonly decor: 'dungeon' | 'frost_hall' | 'forest_glade';
  /** Scene colours: the clear colour and fog, the sky and ground light, the sun, the flames. */
  readonly background: string;
  readonly sky: number;
  readonly ground: number;
  readonly sun: number;
  readonly flame: number;
  /** The flame particles: two colours. */
  readonly sparks: readonly [string, string];
  /** The faint seam between the halves. */
  readonly seam: number;
}

export const ARENA_THEMES: Readonly<Record<ArenaThemeId, ArenaTheme>> = {
  dungeon: {
    id: 'dungeon',
    name: 'Dungeon',
    blurb: 'Torchlit stone under the keep: arches, banners and old crates.',
    tiles: {
      light: [0.74, 0.7, 0.64],
      dark: [0.6, 0.56, 0.51],
      enemy: [0.8, 0.64, 0.56],
      enemyDark: [0.66, 0.51, 0.45],
    },
    outer: [0.4, 0.36, 0.32],
    wall: [0.55, 0.5, 0.46],
    decor: 'dungeon',
    background: '#120d09',
    sky: 0xffe0b5,
    ground: 0x3a2c20,
    sun: 0xffefd6,
    flame: 0xff8c3a,
    sparks: ['#ff9a3c', '#ffd36a'],
    seam: 0xe0a848,
  },
  frost_hall: {
    id: 'frost_hall',
    name: 'Frost Hall',
    blurb: 'A jarl’s hall gone to ice: rimed stone, snowdrifts, blue witchfire in the sconces.',
    tiles: {
      light: [0.62, 0.86, 1.25],
      dark: [0.46, 0.68, 1.08],
      enemy: [0.72, 0.74, 1.2],
      enemyDark: [0.54, 0.54, 1.0],
    },
    outer: [0.36, 0.5, 0.78],
    wall: [0.62, 0.76, 0.92],
    decor: 'frost_hall',
    background: '#0a1018',
    sky: 0xcfe6ff,
    ground: 0x26323e,
    sun: 0xe6f2ff,
    flame: 0x6ec8ff,
    sparks: ['#8fd4ff', '#e6f8ff'],
    seam: 0x8fd4ff,
  },
  forest_glade: {
    id: 'forest_glade',
    name: 'Forest Glade',
    blurb: 'A mossy clearing in an old wood at dusk: lanterns, standing stones and pines.',
    tiles: {
      light: [0.62, 0.8, 0.42],
      dark: [0.46, 0.64, 0.3],
      enemy: [0.74, 0.66, 0.4],
      enemyDark: [0.58, 0.5, 0.28],
    },
    outer: [0.26, 0.44, 0.2],
    wall: [0.5, 0.5, 0.46],
    decor: 'forest_glade',
    background: '#0b130c',
    sky: 0xe6f0c8,
    ground: 0x24301c,
    sun: 0xfff0c8,
    flame: 0xffb050,
    sparks: ['#ffc060', '#fff0a0'],
    seam: 0xd8d070,
  },
};

export const arenaTheme = (id: ArenaThemeId | undefined): ArenaTheme => ARENA_THEMES[id ?? 'dungeon'];
