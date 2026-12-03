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
  'dune_sea',
  'mire',
] as const;
export type ArenaThemeId = (typeof ARENA_THEME_IDS)[number];

import type { GroundKind } from './arenaGround';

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
  /** What the board and the land are made of (`arenaGround.ts`); flagstone is KayKit's dungeon floor. */
  readonly ground: GroundKind;
  /** Light levels, for the open air: the sky light and the sun (defaults 0.9 and 2.2). */
  readonly light?: { readonly hemi: number; readonly sun: number };
  /** Fog start and end from the camera (default 17 to 32). */
  readonly fog?: readonly [number, number];
  /** Scene colours: the clear colour and fog, the sky and ground light, the sun, the flames. */
  readonly background: string;
  readonly sky: number;
  readonly groundLight: number;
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
    ground: 'flagstone',
    background: '#120d09',
    sky: 0xffe0b5,
    groundLight: 0x3a2c20,
    sun: 0xffefd6,
    flame: 0xff8c3a,
    sparks: ['#ff9a3c', '#ffd36a'],
    seam: 0xe0a848,
  },
  frost_hall: {
    id: 'frost_hall',
    name: 'Frost Hall',
    blurb: 'A jarl’s hall gone to ice: a frozen floor, snowdrifts, blue witchfire in the sconces.',
    tiles: {
      light: [0.78, 0.9, 1.0],
      dark: [0.62, 0.78, 0.94],
      enemy: [0.8, 0.8, 0.98],
      enemyDark: [0.64, 0.64, 0.88],
    },
    outer: [1, 1, 1],
    wall: [0.62, 0.76, 0.92],
    decor: 'frost_hall',
    ground: 'ice',
    background: '#0c1624',
    sky: 0xcfe6ff,
    groundLight: 0x26323e,
    sun: 0xe6f2ff,
    flame: 0x6ec8ff,
    sparks: ['#8fd4ff', '#e6f8ff'],
    seam: 0x8fd4ff,
  },

  forest_glade: {
    id: 'forest_glade',
    name: 'Forest Glade',
    blurb: 'A sunlit clearing in an old wood: soft grass, pines, ferns, mushrooms and a mossy log.',
    tiles: {
      light: [0.42, 0.56, 0.27],
      dark: [0.36, 0.49, 0.23],
      enemy: [0.5, 0.52, 0.28],
      enemyDark: [0.43, 0.45, 0.23],
    },
    outer: [1, 1, 1],
    wall: [0.5, 0.5, 0.46],
    decor: 'forest_glade',
    ground: 'grass',
    light: { hemi: 1.25, sun: 2.8 },
    fog: [16, 34],
    background: '#a8c8c4',
    sky: 0xe4f2ff,
    groundLight: 0x3a5228,
    sun: 0xfff0cc,
    flame: 0xffe08a,
    sparks: ['#fff2a0', '#d8ff9a'],
    seam: 0xf0f0a0,
  },

  cathedral: {
    id: 'cathedral',
    name: 'Cathedral Nave',
    blurb: 'The order’s great church: a polished marble floor, crimson banners, candles and columns.',
    tiles: {
      light: [0.95, 0.93, 0.88],
      dark: [0.74, 0.72, 0.68],
      enemy: [0.94, 0.84, 0.8],
      enemyDark: [0.72, 0.58, 0.56],
    },
    outer: [1, 1, 1],
    wall: [0.86, 0.82, 0.74],
    decor: 'cathedral',
    ground: 'marble',
    background: '#1c150e',
    sky: 0xfff0d0,
    groundLight: 0x3a3024,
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
      light: [0.3, 0.27, 0.26],
      dark: [0.22, 0.19, 0.18],
      enemy: [0.42, 0.24, 0.2],
      enemyDark: [0.32, 0.17, 0.14],
    },
    outer: [1, 1, 1],
    wall: [0.34, 0.28, 0.26],
    decor: 'ember_pit',
    ground: 'basalt',
    fog: [15, 28],
    background: '#2a0d06',
    sky: 0xffb08a,
    groundLight: 0x5a1c0c,
    sun: 0xffc8a0,
    flame: 0xff5a1c,
    sparks: ['#ff6a1c', '#ffb040'],
    seam: 0xff6a2a,
  },

  temple_court: {
    id: 'temple_court',
    name: 'Temple Court',
    blurb:
      'An Eastern temple courtyard at twilight: raked gravel, red lacquer gates, cherry blossoms, paper lanterns.',
    tiles: {
      light: [0.72, 0.68, 0.62],
      dark: [0.62, 0.58, 0.53],
      enemy: [0.76, 0.6, 0.56],
      enemyDark: [0.66, 0.5, 0.47],
    },
    outer: [1, 1, 1],
    wall: [0.64, 0.3, 0.26],
    decor: 'temple_court',
    ground: 'paving',
    light: { hemi: 1.0, sun: 1.6 },
    background: '#4a3a5c',
    sky: 0xe8d8ff,
    groundLight: 0x3a2a30,
    sun: 0xffc8a8,
    flame: 0xff8a40,
    sparks: ['#ff8a50', '#ffd0a0'],
    seam: 0xe85a4a,
  },

  barrow_field: {
    id: 'barrow_field',
    name: 'Barrow Field',
    blurb: 'A burial ground under a cold moon: dead grass, tombstones, bare trees, green grave lights.',
    tiles: {
      light: [0.46, 0.48, 0.36],
      dark: [0.38, 0.4, 0.3],
      enemy: [0.48, 0.44, 0.36],
      enemyDark: [0.4, 0.36, 0.29],
    },
    outer: [1, 1, 1],
    wall: [0.5, 0.54, 0.5],
    decor: 'barrow_field',
    ground: 'earth',
    light: { hemi: 0.8, sun: 1.6 },
    fog: [14, 28],
    background: '#18242a',
    sky: 0xb8d4e0,
    groundLight: 0x1c241e,
    sun: 0xc8dcf0,
    flame: 0x7aff8a,
    sparks: ['#8aff9a', '#d0ffd0'],
    seam: 0x8aff9a,
  },

  sunken_ruins: {
    id: 'sunken_ruins',
    name: 'Sunken Ruins',
    blurb: 'A buried city in the dunes at midday: sun-bleached flagstones, broken columns, drifting sand.',
    tiles: {
      light: [0.92, 0.8, 0.6],
      dark: [0.8, 0.68, 0.5],
      enemy: [0.94, 0.72, 0.54],
      enemyDark: [0.82, 0.6, 0.44],
    },
    outer: [1, 1, 1],
    wall: [0.84, 0.74, 0.56],
    decor: 'sunken_ruins',
    ground: 'sandstone',
    light: { hemi: 1.2, sun: 3.0 },
    fog: [18, 38],
    background: '#e8d4ae',
    sky: 0xfff4e0,
    groundLight: 0x8a6a40,
    sun: 0xfff2d8,
    flame: 0xffa040,
    sparks: ['#ffe0a0', '#fff4d8'],
    seam: 0xf0c070,
  },

  dune_sea: {
    id: 'dune_sea',
    name: 'Dune Sea',
    blurb:
      'Open desert under a white sun: red dunes, buttes on the skyline, cacti, old bones, an oasis and circling vultures.',
    tiles: {
      light: [0.9, 0.7, 0.48],
      dark: [0.83, 0.62, 0.41],
      enemy: [0.92, 0.63, 0.44],
      enemyDark: [0.85, 0.55, 0.38],
    },
    outer: [1, 1, 1],
    wall: [0.7, 0.4, 0.28],
    decor: 'dune_sea',
    ground: 'dunes',
    light: { hemi: 1.3, sun: 3.3 },
    fog: [22, 46],
    background: '#f2c48c',
    sky: 0xfff0d8,
    groundLight: 0xa0603a,
    sun: 0xfff0d0,
    flame: 0xffa040,
    sparks: ['#ffd090', '#fff0c8'],
    seam: 0xf0a060,
  },
  mire: {
    id: 'mire',
    name: 'The Mire',
    blurb: 'A drowned wood in the fog: black pools, reeds, rotten stumps and pale marsh lights.',
    tiles: {
      light: [0.36, 0.4, 0.24],
      dark: [0.29, 0.33, 0.19],
      enemy: [0.4, 0.36, 0.22],
      enemyDark: [0.33, 0.29, 0.17],
    },
    outer: [1, 1, 1],
    wall: [0.4, 0.42, 0.32],
    decor: 'mire',
    ground: 'bog',
    fog: [12, 26],
    background: '#3a4636',
    sky: 0xd8e8b8,
    groundLight: 0x1c2414,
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
