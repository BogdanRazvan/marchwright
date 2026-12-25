/**
 * The one theme file: palette, faction colours, node colours. Used by the React UI, the Pixi
 * renderer and the placeholder-asset generator. Plain data, no imports.
 */
export const palette = {
  ink: '#16140f', // deepest background
  night: '#1f1c16', // panels
  slate: '#2b2720', // raised panels
  edge: '#4a4234', // borders
  parchment: '#e9dfc7', // primary text
  dust: '#b3a688', // secondary text
  faded: '#7d735e', // disabled text
  gold: '#d9a441', // currency, highlights
  goldDeep: '#a8771f',
  life: '#c4473a', // lives, damage
  heal: '#6fb36a',
  shield: '#c9d3dc',
  mana: '#4f86c6',
  player: '#5f8fb3', // player-side tint
  enemy: '#b35f52', // enemy-side tint
  boardLight: '#3a3428',
  boardDark: '#332e24',
} as const;

/** One distinct colour per faction. */
export const factionColors: Record<string, string> = {
  templars: '#d8c98f',
  mages: '#8a5cc4',
  empire: '#c0392b',
  northmen: '#5fa8d3',
  barrow: '#8fa874',
  elves: '#e07b1f',
  dwarves: '#c9853e',
  sultanate: '#e3b23c',
  coven: '#7a3fb0',
  legion: '#a8323a',
  orcs: '#5a8a3a',
  circus: '#d0345a',
  moonbound: '#5c6e9a',
  cult: '#a8321f',
  mirror: '#7fa3bd',
  library: '#8a5a3c',
  hourglass: '#9a8444',
  dream: '#6c5fa8',
  chess: '#7b5432',
  bramble: '#6f8a3e',
  unlit: '#4a5068',
  robots: '#4f9a9c',
  rangers: '#4f8a3c',
  // Classes (spec 0030).
  vanguard: '#8a9bb0',
  blade: '#c8c8d0',
  mystic: '#6fc2b4',
  marksman: '#c98a3a',
};

export const nodeColors: Record<string, string> = {
  battle: '#b3a688',
  elite: '#c4473a',
  pit: '#c2703d', // spec 0105: a raised fist over the sand
  event: '#8c7bb8',
  rest: '#6fb36a',
  treasure: '#e0c25a',
  boss: '#d0643a',
  inn: '#b5894f', // spec 0099: a tankard by the hearth
  smithy: '#7f8791', // spec 0161: an anvil
  // Spec 0059 step 3.
  quest: '#c9a36a', // a scroll of errands
  prisoner: '#8a8f99', // a cell door
  encounter: '#b86a4a', // crossed banners
  // Spec 0059 step 4.
  bounty: '#b0322a', // a nailed notice with a red seal
  siege: '#9a7a5a', // a tower under fire
  minigame: '#5aa08a', // a die and a cup (spec 0059 step 5)
  hoard: '#d9b043', // a crowned chest of coins (spec 0060)
  excursion: '#a08bc0', // a castle gate on a dead end spur (spec 0071)
  detour: '#8a9a6a', // a sign post down a rough road (spec 0096)
};

/** The kinds' deeper colours, for the places you can march to: white icons read on them (spec 0062, round 4). */
export const markColors: Record<string, string> = {
  battle: '#2f557c',
  elite: '#a8281f',
  pit: '#b0532a',
  event: '#67509f',
  rest: '#39804a',
  treasure: '#a8760f',
  inn: '#8f5a22',
  smithy: '#4a525c',
  minigame: '#217568',
  detour: '#5f6f38',
  boss: '#8a1d1d',
  bounty: '#962848',
  siege: '#74553a',
  prisoner: '#586071',
  encounter: '#994632',
  quest: '#8f6d1c',
  hoard: '#a3730c',
  excursion: '#79609f',
};

export const tierColors: readonly string[] = ['#9c9282', '#5f9fd0', '#c58be0', '#e3a33b'];
/** Item tiers by name, as the unit rarities (spec 0102). */
export const tierNames: readonly string[] = ['Common', 'Rare', 'Unique', 'Legendary'];

/** Rarity colours, index = rarity - 1: common, rare, unique, legendary. */
export const rarityColors: readonly string[] = ['#9c9282', '#5f9fd0', '#c58be0', '#e3a33b'];

export const fonts = {
  /** Letterpress small caps for headings, names and buttons. */
  display: "'IM Fell English SC', 'Georgia', serif",
  /** Humanist workhorse for body text, numbers and tooltips. */
  body: "'Alegreya Sans', 'Segoe UI', sans-serif",
  /** Old-style italic for flavour text (events, taglines). */
  flavor: "'IM Fell English', 'Georgia', serif",
} as const;

/**
 * UI surface tokens (exposed to CSS as --surface-<key>): the leather of panels, the parchment of
 * the map and event pages, and the inks drawn on that parchment.
 */
export const surface = {
  leather: '#1b1813',
  leatherHi: '#262119',
  gilt: '#c99a45',
  vellum: '#e4d3ac',
  vellumDeep: '#c9ae78',
  vellumEdge: '#8a6a3c',
  sepia: '#4a3521',
  sepiaFaint: '#8d7451',
  inkRed: '#8e2e1c',
} as const;

/** Hex string to number for Pixi. */
export const hex = (c: string): number => Number.parseInt(c.replace('#', ''), 16);
