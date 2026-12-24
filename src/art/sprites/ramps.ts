/**
 * The sprite ramps (spec 0026): every colour a sprite may use, 3 to 4 sRGB tones per material,
 * light to dark, lit from the top left. `team` is a placeholder recoloured per side.
 */
export const SPRITE_RAMPS: Readonly<Record<string, readonly string[]>> = {
  outline: ['#1a1420'],
  steel: ['#eef3f6', '#a9b4be', '#6c7684', '#3e4552'],
  gold: ['#ffe9a0', '#e0b050', '#a87a2c', '#6a4a1c'],
  leather: ['#a8724a', '#7a4e30', '#4a2e1e'],
  wood: ['#b8905a', '#80603a', '#4e3a22'],
  skinLight: ['#f6d6b4', '#dcab86', '#a8745a'],
  skinTan: ['#dcaa78', '#b07c52', '#764e34'],
  hairDark: ['#6a5e50', '#443a32', '#28221e'],
  hairBrown: ['#8a5e3c', '#5e3e26', '#3a2618'],
  hairGrey: ['#f4f0e8', '#c8c0b4', '#8a8278'],
  // The Northmen's straw blond (spec 0033).
  hairBlond: ['#f4dc98', '#c8a060', '#8a6a38'],
  cloth: ['#ece0c4', '#c0ae8c', '#8a7a5e'],
  night: ['#4e5270', '#32354c', '#1e2032'],
  team: ['#d0d0d8', '#9a9aa8', '#646474', '#3a3a48'],
  trimTemplars: ['#f4e8bc', '#d8c98f', '#a89660'],
  trimMages: ['#c8a4ee', '#8a5cc4', '#5a3890', '#36205e'],
  trimEmpire: ['#ec7462', '#c0392b', '#80221c'],
  magic: ['#f2ecff', '#bca0ff', '#7c5ce4'],
  // Roster (spec 0027).
  crimson: ['#c4483a', '#8e2420', '#5a1414'],
  darkSteel: ['#a29c96', '#66605c', '#3e3a38', '#221f1e'],
  moss: ['#7a8a48', '#4a5a30', '#2c361e'],
  // The Barrow Host (spec 0050): a pale grave green shroud, theirs alone.
  grave: ['#b4c49a', '#86a070', '#5a7450', '#384a32'],
  // The Barrow Host's ghosts and soul fire (spec 0131), theirs alone.
  spectre: ['#e4fff2', '#a4e4cc', '#569c8c', '#28504e'],
  // The Frostborn (spec 0139), theirs alone: snow fur, and the blue skin of those the frost has taken.
  snow: ['#ffffff', '#dbe6f0', '#a4b8cc', '#64788e'],
  skinFrost: ['#b4d8ec', '#7aa8ca', '#4a7298'],
  // The Elves' autumn leaf, amber to russet, theirs alone (spec 0145: green is the Bramble Pact's).
  sylvan: ['#ffd070', '#e8942e', '#b4541e', '#6a2a16'],
  // The Deepforge Dwarves' brass, theirs alone (spec 0112).
  brass: ['#f2c98a', '#c9853e', '#8a5324', '#4f2e14'],
  /** The Sun Sultanate (spec 0114): desert robes, turquoise trim and a camel's coat. */
  sand: ['#f6e2b0', '#e0bd7a', '#b08a4e', '#74582e'],
  turquoise: ['#8ee6e0', '#2fb2b0', '#1a7a80', '#0e4650'],
  camel: ['#e8c48c', '#c89a5c', '#96703c', '#5e4422'],
  /** The Grand Vizier's line: a court plum. */
  plum: ['#b07ac8', '#7a4a98', '#53306c', '#321c44'],
  umber: ['#8a6e50', '#5e4a36', '#3a2c20'],
  /** The Coven (spec 0115): a deep witch violet, theirs alone (their bone charms are linen). */
  coven: ['#9a6ad0', '#6a3aa0', '#44206e', '#26103e'],
  /** The Legion (spec 0116): oxblood red tunics and shields, theirs alone (their metal is gold and steel). */
  legion: ['#d8606a', '#a8323a', '#701e26', '#40101a'],
  // The Grand Carnival's harlequin rose red (spec 0119).
  circus: ['#f68cb0', '#d0345a', '#8e1e44', '#501028'],
  /** The Moonbound (spec 0120): moonlit slate homespun, theirs alone. */
  moonbound: ['#b4c0dc', '#7884a8', '#4a5476', '#282e48'],
  /** The Dragon Cult (spec 0122): ember red robes over ash, theirs alone. */
  cult: ['#e0704a', '#a8321f', '#6a1e12', '#3a0e08'],
  /** The Mirror Order (spec 0123): silvered glass blue habits, theirs alone. */
  mirror: ['#e8f2fa', '#a8c6dc', '#6688a6', '#34485e'],
  /** The Living Library (spec 0124): pale vellum robes, theirs alone (rubric red and gold are their trim). */
  vellum: ['#fbf4de', '#eadcb4', '#c2ac7e', '#86704c'],
  /** The Hourglass Monks (spec 0125): dusk ochre robes, the colour of old sand in a glass, theirs alone. */
  hourglass: ['#e6d29a', '#b49a52', '#7a6630', '#463a1a'],
  /** The Dreamwalkers (spec 0126): dusk mauve robes, the colour of a sky just before sleep, theirs alone. */
  dream: ['#ecb8dc', '#b86898', '#7c3a66', '#44183a'],
  /** The Dreamwalkers' trim (spec 0126): moon-pale lilac. */
  dreamMoon: ['#f2eefc', '#c8c0e8', '#8a80b8'],
  /** The Chess Court (spec 0127): carved ivory, theirs alone. */
  chessIvory: ['#fbf6e6', '#e8dfc6', '#c4b892', '#8c8062'],
  /** The Chess Court's other side (spec 0127): polished ebony with a warm sheen. */
  chessEbony: ['#6a5c50', '#43392f', '#2a231c', '#16120e'],
  /** The Bramble Pact (specs 0128 and 0143): hedge green, briar rose, nightshade blue, thistle, dog rose yellow, moss green skin. */
  bramble: ['#b4cc5e', '#6c8f34', '#3e5e26', '#1f3618'],
  brambleThorn: ['#ffb4c4', '#e2486e', '#98204a', '#4c1028'],
  brambleBlue: ['#c4d0ff', '#6c80dc', '#40489c', '#20245a'],
  brambleViolet: ['#ecc4f4', '#ac68c4', '#6c3888', '#361a4a'],
  brambleOchre: ['#fff0b0', '#eec250', '#a87c26', '#563e10'],
  brambleTeal: ['#c2e0b0', '#86b088', '#4e7a62', '#264438'],
  /** The Unlit (spec 0129): soot blue, pale candle gold, ash pale grey, dim ember, magenta and indigo. */
  unlit: ['#d0dcff', '#6080ff', '#2030b0', '#080c40'],
  unlitGlow: ['#fffae0', '#f0d898', '#a88848', '#4a3814'],
  unlitAsh: ['#f4f0f4', '#beb8c0', '#685e68', '#282028'],
  unlitEmber: ['#ffb090', '#c84628', '#7a1e0e', '#320a04'],
  unlitViolet: ['#ffc8ff', '#e050e0', '#881898', '#380848'],
  unlitIndigo: ['#a0a0d8', '#3c3ca0', '#1c1c60', '#08082a'],
  /** The Orc Warbands (spec 0117): green orc skin, and the dried-blood hide every orc wears. */
  skinOrc: ['#9ab86a', '#6a8f45', '#435c2c'],
  orcHide: ['#c8604a', '#8a2a1a', '#5a1a10', '#300c08'],
  linen: ['#f2ead6', '#d8d0bc', '#a89e86', '#6e6656'],
  ember: ['#ffd08a', '#ff6a2a', '#b03a10'],
  frost: ['#e6f8ff', '#9ad8ff', '#4a90c0'],
  saffron: ['#f4b060', '#d07a24', '#94501a', '#5e300e'],
  rust: ['#b85a28', '#8a3a10', '#5a240a'],
  stone: ['#bdb7aa', '#8d887c', '#625e55', '#3c3a34'],
  skinDark: ['#a8784e', '#7e5638', '#523620'],
  horseGrey: ['#f2eee6', '#d4cdc1', '#a39a8c', '#6a6258'],
  horseDark: ['#8a7262', '#5e4a3e', '#3e2f27', '#261c17'],
  horseChestnut: ['#c07a48', '#8e5030', '#653620', '#40200f'],
  // The Dao line (spec 0028).
  jade: ['#8ad0a8', '#4a9a78', '#2a6a54', '#163e32'],
  // The Daoist's dark jade robe: a step deeper than the Initiate's, so the two read apart.
  jadeDeep: ['#3f8a6c', '#245c48', '#123628'],
  // The Onmyōji line (spec 0029).
  indigo: ['#6a78b8', '#3e4a88', '#2a3460', '#181e3c'],
  white: ['#ffffff'],
};

/** The `team` ramp's tones per side, built around `TEAM_COLOR` (its base tone, index 1). */
export const TEAM_RAMPS = {
  player: ['#a4d0f4', '#5f9fd8', '#3a6aa8', '#203c68'],
  enemy: ['#f4a08a', '#d0604f', '#983834', '#5a1e22'],
} as const satisfies Record<string, readonly string[]>;

export type SpriteTeam = keyof typeof TEAM_RAMPS;
