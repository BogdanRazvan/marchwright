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

/**
 * One distinct colour per faction and class: the coin of its icon (`TRAIT_MARKS`, spec 0168), or a
 * stand-in where the coin is too pale or too dark to tint a panel (Oathbound, Dragon Cult, Mirror Order,
 * Living Library, Chess Court).
 */
export const factionColors: Record<string, string> = {
  templars: '#d8c98f',
  mages: '#8a5cc4',
  empire: '#c8281e',
  northmen: '#2479ae',
  barrow: '#4d6b50',
  elves: '#b84a0b',
  dwarves: '#7d4f18',
  sultanate: '#f0b429',
  coven: '#7a2fb8',
  legion: '#8c1f35',
  orcs: '#457518',
  circus: '#d42468',
  moonbound: '#3f5390',
  cult: '#a8321f',
  mirror: '#7fa3bd',
  library: '#8a5a3c',
  hourglass: '#1f6b70',
  dream: '#b48ad9',
  chess: '#7b5432',
  bramble: '#1f5a38',
  unlit: '#1d2547',
  robots: '#4f9a9c',
  rangers: '#4f8a3c',
  // Classes (spec 0030).
  vanguard: '#526a85',
  blade: '#6b6b76',
  mystic: '#0f7f6d',
  marksman: '#96551f',
  herald: '#7f7a12',
  // The gods (spec 0173).
  aurex: '#8a5a00',
  caelis: '#1f5f8b',
  dorrun: '#55606a',
  vessa: '#7a2f63',
  ulmar: '#4b3f9e',
  hesh: '#2b3a42',
  sable: '#581042',
  ilven: '#c2571a',
  tamsin: '#b0245c',
  pip: '#1f6b4a',
  maro: '#005f73',
  umbriel: '#5b3a8c',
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
