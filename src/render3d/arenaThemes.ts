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
  // The act map's land (spec 0072): a fight off the boss and elite places stands in its season's land.
  'land_spring',
  'land_summer',
  'land_autumn',
  'land_winter',
  // A siege (spec 0097): the enemy half is a castle's raised wall walk.
  'siege_rampart',
  // Inside the castle (spec 0104): the courtyard behind the wall, and the keep's great hall.
  'siege_courtyard',
  'siege_keep',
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
  /** What stands around the board; `land` lays the place's own map land (spec 0072). */
  readonly decor: ArenaThemeId | 'land';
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
  /** How far the enemy half stands above the player's (spec 0097); absent means a flat board. */
  readonly raise?: number;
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
  land_spring: {
    id: 'land_spring',
    name: 'Spring Fields',
    blurb: 'The map’s own land in spring: young fields, blossom trees and the farms around the place.',
    tiles: {
      light: [0.5, 0.64, 0.33],
      dark: [0.43, 0.57, 0.28],
      enemy: [0.6, 0.58, 0.34],
      enemyDark: [0.52, 0.5, 0.28],
    },
    outer: [1, 1, 1],
    wall: [0.55, 0.52, 0.46],
    decor: 'land',
    ground: 'sward',
    light: { hemi: 1.25, sun: 2.6 },
    fog: [18, 40],
    background: '#c4dcd8',
    sky: 0xeaf4ff,
    groundLight: 0x4a6a30,
    sun: 0xfff4dc,
    flame: 0xffe08a,
    sparks: ['#fff2c0', '#f6c8d8'],
    seam: 0xf0f0b0,
  },
  land_summer: {
    id: 'land_summer',
    name: 'Summer Fields',
    blurb: 'The map’s own land in summer: wheat and green fields, deep green copses, a golden light.',
    tiles: {
      light: [0.58, 0.64, 0.4],
      dark: [0.5, 0.56, 0.34],
      enemy: [0.68, 0.6, 0.44],
      enemyDark: [0.6, 0.52, 0.38],
    },
    outer: [1, 1, 1],
    wall: [0.55, 0.52, 0.46],
    decor: 'land',
    ground: 'meadow',
    light: { hemi: 1.2, sun: 2.9 },
    fog: [18, 40],
    background: '#d8d4b0',
    sky: 0xfff4dc,
    groundLight: 0x5a5a28,
    sun: 0xfff2d8,
    flame: 0xffd070,
    sparks: ['#ffe8a0', '#fff6d0'],
    seam: 0xf0d890,
  },
  land_autumn: {
    id: 'land_autumn',
    name: 'Autumn Fields',
    blurb: 'The map’s own land in autumn: stubble and ploughed fields, orange copses, a low dusk sun.',
    tiles: {
      light: [0.66, 0.6, 0.44],
      dark: [0.58, 0.52, 0.38],
      enemy: [0.7, 0.56, 0.44],
      enemyDark: [0.62, 0.48, 0.38],
    },
    outer: [1, 1, 1],
    wall: [0.55, 0.5, 0.44],
    decor: 'land',
    ground: 'stubble',
    light: { hemi: 1.05, sun: 2.5 },
    fog: [16, 36],
    background: '#d8b890',
    sky: 0xfff0e0,
    groundLight: 0x5a4028,
    sun: 0xffe4c8,
    flame: 0xffa050,
    sparks: ['#ffb060', '#ffe0a0'],
    seam: 0xe0a060,
  },
  land_winter: {
    id: 'land_winter',
    name: 'Winter Fields',
    blurb: 'The map’s own land in winter: snowy fields edged by hedges, snowy pines and a frozen river.',
    tiles: {
      light: [0.86, 0.89, 0.92],
      dark: [0.76, 0.8, 0.85],
      enemy: [0.88, 0.82, 0.82],
      enemyDark: [0.78, 0.72, 0.73],
    },
    outer: [1, 1, 1],
    wall: [0.6, 0.64, 0.68],
    decor: 'land',
    ground: 'snow',
    light: { hemi: 1.1, sun: 2.2 },
    fog: [16, 36],
    background: '#c8d6e0',
    sky: 0xeef6ff,
    groundLight: 0x8a98a8,
    sun: 0xf0f6ff,
    flame: 0x9fd4ff,
    sparks: ['#e6f6ff', '#ffffff'],
    seam: 0xa8c8e8,
  },
  siege_rampart: {
    id: 'siege_rampart',
    name: 'Castle Rampart',
    blurb:
      'A siege: trampled earth below a castle wall, the defenders on its raised wall walk, ladders up the face.',
    tiles: {
      light: [0.62, 0.55, 0.42],
      dark: [0.54, 0.47, 0.36],
      enemy: [0.72, 0.69, 0.63],
      enemyDark: [0.62, 0.59, 0.54],
    },
    outer: [1, 1, 1],
    wall: [0.66, 0.63, 0.58],
    decor: 'land',
    ground: 'rampart',
    light: { hemi: 1.0, sun: 2.4 },
    fog: [18, 40],
    background: '#cbbfa6',
    sky: 0xf6efe2,
    groundLight: 0x56483a,
    sun: 0xfff0d8,
    flame: 0xff9040,
    sparks: ['#ffa050', '#ffe0a0'],
    seam: 0xd8cfc0,
    raise: 0.5,
  },
  siege_courtyard: {
    id: 'siege_courtyard',
    name: 'Castle Courtyard',
    blurb:
      'Inside the walls: a cobbled bailey closed in on every side, the defenders pouring in from all of them.',
    tiles: {
      light: [0.66, 0.61, 0.52],
      dark: [0.56, 0.51, 0.43],
      enemy: [0.66, 0.61, 0.52],
      enemyDark: [0.56, 0.51, 0.43],
    },
    outer: [1, 1, 1],
    wall: [0.66, 0.63, 0.58],
    decor: 'siege_courtyard',
    ground: 'bailey',
    light: { hemi: 1.0, sun: 2.3 },
    fog: [18, 40],
    background: '#bfb39c',
    sky: 0xf2eadc,
    groundLight: 0x4e4234,
    sun: 0xffeccc,
    flame: 0xff9040,
    sparks: ['#ffa050', '#ffe0a0'],
    seam: 0xc8bea8,
  },
  siege_keep: {
    id: 'siege_keep',
    name: 'The Keep',
    blurb: 'The lord’s great hall: dark flags, blue banners, a long carpet to the throne where he waits.',
    tiles: {
      light: [0.72, 0.68, 0.62],
      dark: [0.6, 0.56, 0.5],
      enemy: [0.74, 0.62, 0.58],
      enemyDark: [0.6, 0.48, 0.45],
    },
    outer: [1, 1, 1],
    wall: [0.7, 0.66, 0.6],
    decor: 'siege_keep',
    ground: 'hall',
    background: '#17120d',
    sky: 0xffe8c8,
    groundLight: 0x342a20,
    sun: 0xffe6c4,
    flame: 0xffb050,
    sparks: ['#ffc070', '#fff0c0'],
    seam: 0xe0b060,
  },
};

export const isArenaTheme = (id: string): id is ArenaThemeId =>
  (ARENA_THEME_IDS as readonly string[]).includes(id);

/** A theme by id; unknown or missing ids fall back to the dungeon. */
export const arenaTheme = (id: string | undefined): ArenaTheme =>
  id !== undefined && isArenaTheme(id) ? ARENA_THEMES[id] : ARENA_THEMES.dungeon;

/** The board's top at world depth `z` (spec 0097): 0.06, and the theme's raise higher over the enemy half (z < 0). */
export function groundTop(themeId: string | undefined, z: number): number {
  return z < 0 ? 0.06 + (arenaTheme(themeId).raise ?? 0) : 0.06;
}
