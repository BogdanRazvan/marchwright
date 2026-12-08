/**
 * Air, light and grade per arena (spec 0070 I, J, M). Every arena gets a low ground fog, a horizon
 * glow, light shafts where light falls in, drifting motes, a colour grade and its weather. The fog and
 * the glow are kept faint (your note: they must never cover the interface): sheets of a few percent.
 */
import type { ArenaThemeId } from './arenaThemes';

type RGB = readonly [number, number, number];

export interface Atmosphere {
  /** The colour grade: lift (added to shadows), gain (times highlights), saturation (1 = as is). */
  readonly grade: { readonly lift: RGB; readonly gain: RGB; readonly sat: number };
  /** Low fog hugging the ground around the board (the board itself stays clear), or none. */
  readonly fog: { readonly color: string; readonly opacity: number } | null;
  /** A soft glow along the far horizon. */
  readonly glow: { readonly color: string; readonly opacity: number };
  /** Shafts of light slanting in, or none. */
  readonly shafts: string | null;
  /** Motes drifting in the light, or none (the arena's own dust already covers some). */
  readonly motes: string | null;
  /** Weather that rides the gusts. */
  readonly weather: readonly ('ash' | 'leaves' | 'fireflies' | 'snowGusts')[];
}

/** Most a fog sheet or the horizon glow may show: the interface stays clear over them. */
export const AIR_MAX_OPACITY = 0.12;

export const ATMOSPHERE: Readonly<Record<ArenaThemeId, Atmosphere>> = {
  dungeon: {
    grade: { lift: [0.02, 0.012, 0.004], gain: [1.03, 0.99, 0.93], sat: 1.02 },
    fog: { color: '#6a5642', opacity: 0.05 },
    glow: { color: '#ff9a4a', opacity: 0.07 },
    shafts: '#ffd9a0',
    motes: null,
    weather: [],
  },
  frost_hall: {
    grade: { lift: [0.0, 0.012, 0.03], gain: [0.95, 1.0, 1.06], sat: 0.92 },
    fog: null,
    glow: { color: '#9fd0ff', opacity: 0.08 },
    shafts: '#d8ecff',
    motes: '#e8f4ff',
    weather: ['snowGusts'],
  },
  forest_glade: {
    grade: { lift: [0.006, 0.014, 0.004], gain: [1.02, 1.03, 0.95], sat: 1.06 },
    fog: { color: '#d8ecd0', opacity: 0.05 },
    glow: { color: '#fff0b0', opacity: 0.08 },
    shafts: '#fff4c8',
    motes: null,
    weather: ['leaves', 'fireflies'],
  },
  cathedral: {
    grade: { lift: [0.016, 0.01, 0.004], gain: [1.04, 1.0, 0.92], sat: 0.98 },
    fog: { color: '#8a7860', opacity: 0.04 },
    glow: { color: '#ffd890', opacity: 0.07 },
    shafts: null,
    motes: null,
    weather: [],
  },
  ember_pit: {
    grade: { lift: [0.03, 0.006, 0.0], gain: [1.05, 0.95, 0.86], sat: 1.04 },
    fog: { color: '#7a3a20', opacity: 0.06 },
    glow: { color: '#ff5a1c', opacity: 0.1 },
    shafts: null,
    motes: null,
    weather: ['ash'],
  },
  temple_court: {
    grade: { lift: [0.014, 0.006, 0.02], gain: [1.03, 0.99, 1.0], sat: 1.03 },
    fog: { color: '#b8a8d0', opacity: 0.05 },
    glow: { color: '#ffb080', opacity: 0.09 },
    shafts: null,
    motes: '#ffe0c0',
    weather: [],
  },
  barrow_field: {
    grade: { lift: [0.0, 0.012, 0.016], gain: [0.95, 1.0, 1.02], sat: 0.88 },
    fog: null,
    glow: { color: '#8affb0', opacity: 0.06 },
    shafts: null,
    motes: '#c8ffd8',
    weather: [],
  },
  sunken_ruins: {
    grade: { lift: [0.012, 0.012, 0.006], gain: [1.03, 1.01, 0.95], sat: 1.0 },
    fog: { color: '#f4e4c4', opacity: 0.05 },
    glow: { color: '#ffe0a0', opacity: 0.08 },
    shafts: '#fff0d0',
    motes: null,
    weather: [],
  },
  dune_sea: {
    grade: { lift: [0.02, 0.012, 0.0], gain: [1.04, 1.0, 0.9], sat: 1.02 },
    fog: null,
    glow: { color: '#ffc070', opacity: 0.1 },
    shafts: null,
    motes: null,
    weather: [],
  },
  mire: {
    grade: { lift: [0.006, 0.014, 0.006], gain: [0.96, 1.01, 0.95], sat: 0.9 },
    fog: null,
    glow: { color: '#c8e0a0', opacity: 0.06 },
    shafts: null,
    motes: null,
    weather: ['fireflies'],
  },
  // The map land (spec 0072): the season's light and weather.
  land_spring: {
    grade: { lift: [0.008, 0.012, 0.01], gain: [1.01, 1.03, 1.0], sat: 1.05 },
    fog: { color: '#eef4ec', opacity: 0.06 },
    glow: { color: '#fff4e0', opacity: 0.07 },
    shafts: '#fff8e0',
    motes: null,
    weather: ['leaves'],
  },
  land_summer: {
    grade: { lift: [0.008, 0.008, 0.0], gain: [1.02, 1.01, 0.97], sat: 1.0 },
    fog: null,
    glow: { color: '#ffe4a0', opacity: 0.09 },
    shafts: '#fff0c0',
    motes: '#fff6c0',
    weather: [],
  },
  land_autumn: {
    grade: { lift: [0.01, 0.006, 0.0], gain: [1.02, 1.0, 0.95], sat: 0.98 },
    fog: { color: '#e8d8c0', opacity: 0.05 },
    glow: { color: '#ffb070', opacity: 0.1 },
    shafts: '#ffd8a0',
    motes: null,
    weather: ['leaves'],
  },
  land_winter: {
    grade: { lift: [0.0, 0.008, 0.02], gain: [0.97, 1.0, 1.05], sat: 0.9 },
    fog: { color: '#e8f0f6', opacity: 0.07 },
    glow: { color: '#d8ecff', opacity: 0.08 },
    shafts: null,
    motes: null,
    weather: ['snowGusts'],
  },
  siege_courtyard: {
    grade: { lift: [0.01, 0.005, 0.0], gain: [1.02, 1.0, 0.96], sat: 0.94 },
    fog: { color: '#d8ccb8', opacity: 0.06 },
    glow: { color: '#ffb070', opacity: 0.07 },
    shafts: '#ffe0b0',
    motes: null,
    weather: [],
  },
  siege_keep: {
    grade: { lift: [0.016, 0.008, 0.0], gain: [1.05, 1.0, 0.9], sat: 0.96 },
    fog: { color: '#6a5840', opacity: 0.05 },
    glow: { color: '#ffc880', opacity: 0.08 },
    shafts: null,
    motes: null,
    weather: [],
  },
  siege_rampart: {
    grade: { lift: [0.01, 0.005, 0.0], gain: [1.02, 1.0, 0.96], sat: 0.95 },
    fog: { color: '#e0d4c0', opacity: 0.06 },
    glow: { color: '#ffb070', opacity: 0.08 },
    shafts: '#ffe0b0',
    motes: null,
    weather: [],
  },
};

/**
 * The wind's push along x at time `t` (world units): a slow steady drift plus gusts every ~12 s.
 * It is the integral of the wind speed, so a mote's position is a pure function of time.
 */
export function windDrift(t: number): number {
  // Speed 0.12 + 0.9·sin²(0.26 t): integral 0.12 t + 0.9 (t/2 − sin(0.52 t)/1.04).
  return 0.12 * t + 0.9 * (t / 2 - Math.sin(0.52 * t) / 1.04);
}

/** The wind's speed now (for tilting falling things into a gust). */
export function windSpeed(t: number): number {
  const s = Math.sin(0.26 * t);
  return 0.12 + 0.9 * s * s;
}
