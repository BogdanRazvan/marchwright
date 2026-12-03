/**
 * Battle board themes (2026-12-03): the board keeps its cells, size and readability; a theme sets the
 * tiles' tints, the surroundings, the props, the light and the flame colour. The plan: each act lists
 * three themes and a run picks one per act with its seeded dice (not wired yet). The dungeon is the
 * first; the others follow it.
 */
export const ARENA_THEME_IDS = [
  'dungeon',
  'frost_hall',
  'forest_glade',
  'cathedral',
  'ember_pit',
  'temple_court',
  'barrow_field',
  'sunken_ruins',
  'mire',
] as const;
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
  readonly decor: ArenaThemeId;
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
  cathedral: {
    id: 'cathedral',
    name: 'Cathedral Nave',
    blurb: 'The order’s great church: pale stone, crimson banners, rows of candles and columns.',
    tiles: {
      light: [0.96, 0.9, 0.78],
      dark: [0.82, 0.76, 0.64],
      enemy: [0.98, 0.82, 0.72],
      enemyDark: [0.84, 0.66, 0.58],
    },
    outer: [0.62, 0.58, 0.52],
    wall: [0.86, 0.82, 0.74],
    decor: 'cathedral',
    background: '#140f0a',
    sky: 0xfff0d0,
    ground: 0x3a3024,
    sun: 0xfff2dc,
    flame: 0xffc060,
    sparks: ['#ffd27a', '#fff2c0'],
    seam: 0xf0c060,
  },
  ember_pit: {
    id: 'ember_pit',
    name: 'Ember Pit',
    blurb: 'A forge cave on a volcano’s flank: black basalt, rivers of lava, red heat.',
    tiles: {
      light: [0.42, 0.38, 0.38],
      dark: [0.3, 0.27, 0.27],
      enemy: [0.62, 0.36, 0.3],
      enemyDark: [0.48, 0.26, 0.22],
    },
    outer: [0.22, 0.18, 0.17],
    wall: [0.34, 0.28, 0.26],
    decor: 'ember_pit',
    background: '#1a0806',
    sky: 0xffb08a,
    ground: 0x3a140c,
    sun: 0xffc8a0,
    flame: 0xff5a1c,
    sparks: ['#ff6a1c', '#ffb040'],
    seam: 0xff6a2a,
  },
  temple_court: {
    id: 'temple_court',
    name: 'Temple Court',
    blurb: 'An Eastern temple courtyard: red lacquer gates, cherry blossoms, paper lanterns.',
    tiles: {
      light: [0.86, 0.72, 0.56],
      dark: [0.72, 0.58, 0.44],
      enemy: [0.92, 0.6, 0.52],
      enemyDark: [0.78, 0.46, 0.4],
    },
    outer: [0.46, 0.42, 0.38],
    wall: [0.64, 0.3, 0.26],
    decor: 'temple_court',
    background: '#140a0a',
    sky: 0xffe0d0,
    ground: 0x3a2420,
    sun: 0xfff0e0,
    flame: 0xff7040,
    sparks: ['#ff8a50', '#ffd0a0'],
    seam: 0xe85a4a,
  },
  barrow_field: {
    id: 'barrow_field',
    name: 'Barrow Field',
    blurb: 'A burial ground under a sick moon: tombstones, dead trees, green grave lights.',
    tiles: {
      light: [0.6, 0.66, 0.58],
      dark: [0.46, 0.52, 0.44],
      enemy: [0.62, 0.6, 0.56],
      enemyDark: [0.48, 0.46, 0.42],
    },
    outer: [0.26, 0.3, 0.26],
    wall: [0.5, 0.54, 0.5],
    decor: 'barrow_field',
    background: '#0a0f0c',
    sky: 0xc8e0c8,
    ground: 0x1c241e,
    sun: 0xd8ecd8,
    flame: 0x7aff8a,
    sparks: ['#8aff9a', '#d0ffd0'],
    seam: 0x8aff9a,
  },
  sunken_ruins: {
    id: 'sunken_ruins',
    name: 'Sunken Ruins',
    blurb: 'A buried city in the dunes: sun-bleached flagstones, broken columns, drifting sand.',
    tiles: {
      light: [1.0, 0.88, 0.64],
      dark: [0.86, 0.74, 0.52],
      enemy: [1.0, 0.78, 0.56],
      enemyDark: [0.86, 0.64, 0.44],
    },
    outer: [0.78, 0.64, 0.42],
    wall: [0.84, 0.74, 0.56],
    decor: 'sunken_ruins',
    background: '#1a120a',
    sky: 0xfff0d0,
    ground: 0x5a4024,
    sun: 0xfff4d8,
    flame: 0xffa040,
    sparks: ['#ffb050', '#ffe0a0'],
    seam: 0xf0c070,
  },
  mire: {
    id: 'mire',
    name: 'The Mire',
    blurb: 'A drowned wood: black pools, reeds, rotten stumps and pale marsh lights.',
    tiles: {
      light: [0.54, 0.58, 0.4],
      dark: [0.42, 0.46, 0.3],
      enemy: [0.58, 0.52, 0.36],
      enemyDark: [0.46, 0.4, 0.26],
    },
    outer: [0.22, 0.28, 0.18],
    wall: [0.4, 0.42, 0.32],
    decor: 'mire',
    background: '#0a0e08',
    sky: 0xd8e8b8,
    ground: 0x1c2414,
    sun: 0xe8f0c8,
    flame: 0xc8ff8a,
    sparks: ['#d8ffa0', '#f0ffd0'],
    seam: 0xc0e080,
  },
};

export const isArenaTheme = (id: string): id is ArenaThemeId =>
  (ARENA_THEME_IDS as readonly string[]).includes(id);

/** A theme by id; unknown or missing ids fall back to the dungeon. */
export const arenaTheme = (id: string | undefined): ArenaTheme =>
  id !== undefined && isArenaTheme(id) ? ARENA_THEMES[id] : ARENA_THEMES.dungeon;
