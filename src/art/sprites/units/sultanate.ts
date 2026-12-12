/**
 * The Sun Sultanate's people (spec 0114): sand robes, turquoise trim, turbans and veils, gold as they
 * rise. The Camel Archer's line rides camels; the djinn are drawn in `sultanate_djinn.ts`.
 */
import { humanoid } from '../kit/humanoid';

const CAMEL = { coat: 'camel', mane: 'camel', hump: true } as const;
/** A dark desert camel, and the Horse Lord's white one. */
const PALE_CAMEL = { coat: 'umber', mane: 'hairDark', hump: true } as const;
const WHITE_CAMEL = { coat: 'linen', mane: 'gold', hump: true } as const;

/** A veil over nose and mouth, hair above. */
const VEIL = `
    ....hhhhh....
    ..hhhhhhhhh..
    .hhhhhhhhhhh.
    .hhkkkkkkkhh.
    .hkllllllll..
    .hklllolllol.
    .heeeeeeeeee.
    .heeffeeefee.
    ..eeeeffeee..
    ...eeeeeee...
  `;
/** A veil under a topknot. */
const VEIL_KNOT = `
    ......hh.....
    .....hhhh....
    ...hhhhhhhh..
    ..hhhhhhhhhh.
    .hhkkkkkkkhh.
    .hkllllllll..
    .hklllolllol.
    .heeeeeeeeee.
    .heeffeeefee.
    ..eeeeffeee..
    ...eeeeeee...
  `;
/** Long white hair under a gold band, a veil, eyes that glow. */
const VEIL_LONG = `
    ...hhhhhh....
    .hhhhhhhhhh..
    hhhhhhhhhhhh.
    hYYYYYYYYYYY.
    hhkkkkkkkkh..
    hhklllKllKl..
    hheeeeeeeeee.
    hheeffeeefee.
    hh.eeeeffee..
    hh..eeeeee...
    .h...........
  `;
/** A wrapped turban over a full beard. */
const TURBAN_BEARD = `
    ....eeeee....
    ..eeefffee...
    .eeffeeeffe..
    .eeeeeeeeefe.
    .gfffffffffg.
    .hkkkkkkkk...
    .hklllllllll.
    .hkllloollol.
    .hkllllllllll
    .hiimmlllmii.
    .hiiiiiiiii..
    ..iiiiiiii...
    ...iiiii.....
  `;
/** A turban over a forked beard. */
const TURBAN_FORK = `
    ...eeeeee....
    .eeeffffeee..
    .effeeeeeffe.
    .eeeeeeeeeee.
    .gggggggggg..
    .hkkkkkkkk...
    .hklllllllll.
    .hkllloollol.
    .hkllllllllll
    .hiimlllllmi.
    ..iiiiiiiii..
    ..ii....ii...
    ..ii....ii...
  `;
/** A tall gold turban with a plume, a long beard. */
const TURBAN_PLUME = `
    ........W....
    .......WW....
    ...eeeeYee...
    .eeefffYfee..
    .effeeeeeffe.
    .eeeeeeeeeee.
    .gggYYYYgggg.
    .hkkkkkkkk...
    .hklllllllll.
    .hkllloollol.
    .hkllllllllll
    .hiimlllllmi.
    .hiiiiiiiiii.
    ..iiiiiiiii..
    ...iiiiiii...
    ....iiiii....
  `;
/** Long dark hair, a gold sun disc on the brow. */
const SUN_DISC = `
    .....YYY.....
    ....YZYZY....
    ..hhhYYYhh...
    .hhhhhhhhhh..
    .hhkkkkkkkk..
    hhkllllllll..
    hhklloollol..
    hhkllllllll..
    hh.lllmmll...
    hh..llll.....
    hh...........
    .h...........
  `;
/** A braid, a gold veil over the eyes. */
const GOLD_VEIL = `
    .....YYY.....
    ...hhhYhhh...
    .hhhhhhhhhh..
    .hhkkkkkkkk..
    hhYYYYYYYYYY.
    hhZYZYZYZYZ..
    hhkllllllll..
    hh.lllmmll...
    hhh.llll.....
    .hh..........
    ..hh.........
    ...h.........
  `;
/** A tall rayed crown, hair in a bun. */
const SUN_CROWN = `
    ..Y..Y..Y....
    ..YY.Y.YY....
    ...YYYYY.....
    ..hYZYZYh....
    .hhhhhhhhhh..
    hhhkkkkkkkk..
    hhkllllllll..
    hhkllKllKll..
    hhkllllllll..
    .h.lllmmll...
    ....llll.....
  `;
/** A turban over a shaved head and a heavy mustache. */
const TURBAN_MUSTACHE = `
    ...eeeeee....
    .eeeffffeee..
    .effeeeeeffe.
    .eeeeeeeeeee.
    .ffffffffff..
    .kkkkkkkkkk..
    .klllllllll..
    .kllloollol..
    .kllllllllll.
    .klliiiiiill.
    ..llllllll...
    ...llllll....
  `;
/** A jewelled turban, a long beard. */
const TURBAN_JEWEL = `
    ...eeeeee....
    .eeeffYfeee..
    .effeYZYeffe.
    .eeeeeYeeeee.
    .ffffffffff..
    .kkkkkkkkkk..
    .klllllllll..
    .kllloollol..
    .kllllllllll.
    .kiiiiiiiill.
    ..iiiiiiiii..
    ...iiiiiii...
    ....iiiii....
  `;
/** A bald head under a small turban, a goatee. */
const TURBAN_GOATEE = `
    ....eeeee....
    ...efffffe...
    ..eeeeeeeee..
    ..gggggggg...
    .kkkkkkkkkk..
    .klllllllll..
    .kllloollol..
    .kllllllllll.
    ..llllmmmll..
    ...llliiil...
    ......ii.....
  `;
// ---------- the Dune Runner's line ----------

export const duneRunner = humanoid({
  unit: 'dune_runner',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  head: VEIL,
  colours: {
    armour: 'sand',
    legs: 'umber',
    feet: 'leather',
    garb: 'turquoise',
    trim: 'turquoise',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'turquoise',
    heapHead: 'turquoise',
  },
});

export const duneStalker = humanoid({
  unit: 'dune_stalker',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  back: 'cape',
  head: VEIL_KNOT,
  colours: {
    armour: 'sand',
    legs: 'turquoise',
    feet: 'leather',
    garb: 'sand',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'linen',
    heapHead: 'linen',
  },
});

export const sandWraith = humanoid({
  unit: 'sand_wraith',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  back: 'cape',
  head: VEIL_LONG,
  colours: {
    armour: 'gold',
    legs: 'linen',
    feet: 'gold',
    garb: 'linen',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'turquoise',
    heapHead: 'turquoise',
    eyes: 'turquoise',
  },
});

// ---------- the Camel Archer's line ----------

export const camelArcher = humanoid({
  unit: 'camel_archer',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  mount: CAMEL,
  head: TURBAN_BEARD,
  colours: {
    armour: 'sand',
    legs: 'umber',
    feet: 'leather',
    garb: 'turquoise',
    trim: 'umber',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'sand',
    heapHead: 'sand',
  },
});

export const duneRider = humanoid({
  unit: 'dune_rider',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  back: 'cape',
  mount: PALE_CAMEL,
  head: TURBAN_FORK,
  colours: {
    armour: 'sand',
    legs: 'turquoise',
    feet: 'leather',
    garb: 'sand',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'turquoise',
    heapHead: 'turquoise',
  },
});

export const horseLord = humanoid({
  unit: 'horse_lord',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 38,
  back: 'cape',
  mount: WHITE_CAMEL,
  head: TURBAN_PLUME,
  colours: {
    armour: 'gold',
    legs: 'turquoise',
    feet: 'umber',
    garb: 'turquoise',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'gold',
    heapHead: 'gold',
  },
});

// ---------- the Sun Priestess's line ----------

export const sunPriestess = humanoid({
  unit: 'sun_priestess',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: SUN_DISC,
  colours: {
    armour: 'sand',
    legs: 'sand',
    feet: 'leather',
    garb: 'turquoise',
    trim: 'gold',
    skin: 'skinDark',
    hair: 'hairDark',
    heapHead: 'hairDark',
  },
});

export const solarOracle = humanoid({
  unit: 'solar_oracle',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  back: 'cape',
  head: GOLD_VEIL,
  colours: {
    armour: 'turquoise',
    legs: 'turquoise',
    feet: 'leather',
    garb: 'sand',
    trim: 'gold',
    skin: 'skinDark',
    hair: 'hairDark',
    heapHead: 'hairDark',
  },
});

export const highPriestess = humanoid({
  unit: 'high_priestess',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  back: 'cape',
  head: SUN_CROWN,
  colours: {
    armour: 'gold',
    legs: 'gold',
    feet: 'gold',
    garb: 'linen',
    trim: 'turquoise',
    skin: 'skinDark',
    hair: 'hairDark',
    heapHead: 'gold',
    eyes: 'gold',
  },
});

// ---------- the Sand Warden's line ----------

export const sandWarden = humanoid({
  unit: 'sand_warden',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: TURBAN_MUSTACHE,
  colours: {
    armour: 'sand',
    legs: 'umber',
    feet: 'leather',
    garb: 'turquoise',
    trim: 'umber',
    skin: 'skinDark',
    hair: 'hairDark',
    headwear: 'turquoise',
    heapHead: 'turquoise',
  },
});

export const duneWarden = humanoid({
  unit: 'dune_warden',
  build: 'light',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  back: 'cape',
  head: TURBAN_FORK,
  colours: {
    armour: 'sand',
    legs: 'turquoise',
    feet: 'leather',
    garb: 'turquoise',
    trim: 'gold',
    skin: 'skinDark',
    hair: 'hairDark',
    headwear: 'sand',
    heapHead: 'sand',
  },
});

export const sandstormLord = humanoid({
  unit: 'sandstorm_lord',
  build: 'light',
  weapon: 'spear',
  offhand: 'shield_round',
  style: 'melee',
  back: 'cape',
  head: TURBAN_JEWEL,
  colours: {
    armour: 'gold',
    legs: 'linen',
    feet: 'umber',
    garb: 'linen',
    trim: 'turquoise',
    skin: 'skinDark',
    hair: 'hairDark',
    headwear: 'gold',
    heapHead: 'gold',
  },
});

// ---------- the Djinn Binder's line ----------

export const djinnBinder = humanoid({
  unit: 'djinn_binder',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: TURBAN_GOATEE,
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'leather',
    garb: 'turquoise',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'turquoise',
    heapHead: 'turquoise',
  },
});

export const lampKeeper = humanoid({
  unit: 'lamp_keeper',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  back: 'cape',
  head: TURBAN_BEARD,
  colours: {
    armour: 'turquoise',
    legs: 'turquoise',
    feet: 'leather',
    garb: 'sand',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'sand',
    heapHead: 'sand',
  },
});

export const masterOfDjinn = humanoid({
  unit: 'master_of_djinn',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  back: 'cape',
  head: TURBAN_JEWEL,
  colours: {
    armour: 'gold',
    legs: 'umber',
    feet: 'gold',
    garb: 'turquoise',
    trim: 'turquoise',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'gold',
    eyes: 'turquoise',
  },
});

// ---------- the Grand Vizier's line ----------

/** A tall turban rising to a point, a jewel on its front, a long pointed beard. */
const VIZIER = `
    ......ee.....
    .....effe....
    ....efffe....
    ...eefYffe...
    ..eeffZfffe..
    ..ffffffffff.
    ..kkkkkkkkkk.
    .kllllllllll.
    .kllloolllol.
    .klllllllll..
    ..iiiiiiii...
    ...iiiiii....
    ....iiii.....
    .....ii......
    .....i.......
  `;

export const grandVizier = humanoid({
  unit: 'grand_vizier',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: VIZIER,
  colours: {
    armour: 'plum',
    legs: 'sand',
    feet: 'leather',
    garb: 'plum',
    trim: 'sand',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'turquoise',
    heapHead: 'turquoise',
  },
});

export const shadowVizier = humanoid({
  unit: 'shadow_vizier',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  back: 'cape',
  head: VIZIER.replace('    ...eefYffe...', '    ...eefYffe..Y'),
  colours: {
    armour: 'umber',
    legs: 'plum',
    feet: 'leather',
    garb: 'umber',
    trim: 'turquoise',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'plum',
    heapHead: 'plum',
    eyes: 'magic',
  },
});

export const vizierOfNight = humanoid({
  unit: 'vizier_of_night',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  back: 'cape',
  head: VIZIER.replace('    ......ee.....', '    .....YZY.....').replace(
    '    .....effe....',
    '    ....YeffeY...',
  ),
  colours: {
    armour: 'gold',
    legs: 'plum',
    feet: 'leather',
    garb: 'plum',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'linen',
    headwear: 'sand',
    heapHead: 'gold',
    eyes: 'gold',
  },
});
