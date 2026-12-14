/**
 * The Moonbound (spec 0120): rough homespun in moonlit slate, leather, silver charms; ragged hair and
 * heavy brows that hint at the beast, and on every one glowing eyes and a fang (2026-12-14). Each line grows wilder as it rises: pointed ears at 2 stars,
 * glowing eyes and a mane at 3.
 *
 * Heads: skin k l m, hair h i j, the slate cloth in the headwear e f g n, glowing eyes K O, the outline o.
 *
 * At the end, the werewolves they turn into (`WOLF_FORMS`): upright wolf-men on the same figure kit, one
 * coat per line. The battle view swaps a unit's sprite for its werewolf when it turns.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';
import type { SpriteDef } from '../types';

/** Every Moonbound: slate homespun over leather, the line's own touches on top. */
const homespun = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'leather',
  legs: 'leather',
  feet: 'leather',
  garb: 'moonbound',
  trim: 'moonbound',
  skin: 'skinTan',
  hair: 'hairBrown',
  heapHead: 'hairBrown',
  ...c,
});

// --- The Cursed Hunter line: a hunting bow, no quiver ----------------------------------------------

/** A slate hood pulled low, a long face, a few days' stubble. */
const CURSED_HUNTER = `
    ....eeeee....
    ...efffffe...
    ..efffffffe..
    ..effffffffg.
    ..gkllllllg..
    ..gklllKlll..
    ...kllllllll.
    ...kmlmlmll..
    ....kmWmmk...
  `;
/** The hood back, wild hair, ears gone pointed, a scar down the cheek. */
const SILVERBOLT = `
    ..h.hhhhh.h..
    .hhhhhhhhhhh.
    k.hhhhhhhhh..
    kkhkllllllh..
    .khklllKllll.
    ..hklmllllll.
    ...kmlllllll.
    ...khhWhhhh..
    ....khhhhk...
  `;
/** A grey mane under the hood, a full beard, eyes that burn pale. */
const MOONHUNTER = `
    ....eeeee....
    ..eefffffee..
    .effffffffff.
    .ehkllllllhf.
    .hhklllKllll.
    .hhkllllllll.
    .hhhhhhhhhh..
    ..hhhhhhhhh..
    ...hhhhhhh...
    ....hhhhh....
  `;

export const cursedHunter = humanoid({
  unit: 'cursed_hunter',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 30,
  head: CURSED_HUNTER,
  colours: homespun({ armour: 'linen', headwear: 'moonbound', heapHead: 'moonbound', hair: 'hairDark' }),
});

export const silverbolt = humanoid({
  unit: 'silverbolt',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 32,
  head: SILVERBOLT,
  colours: homespun({ armour: 'moonbound', hair: 'hairDark', heapHead: 'hairDark' }),
});

export const moonhunter = humanoid({
  unit: 'moonhunter',
  build: 'light',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  bowLength: 34,
  head: MOONHUNTER,
  colours: homespun({
    armour: 'moonbound',
    hair: 'hairGrey',
    headwear: 'moonbound',
    heapHead: 'moonbound',
    eyes: 'frost',
  }),
});

// --- The Farmhand line: a hayfork, an apron -----------------------------------------------------------

/** A straw hat, a square jaw, stubble. */
const FARMHAND = `
    ...eeeeeee...
    ..efffffffe..
    nnnnnnnnnnnnn
    ...hkllllll..
    ...kllllKlll.
    ...kllllllll.
    ...kmmlllmll.
    ....kmWmmmk..
  `;
/** No hat, brown hair standing up, ears pointed, a full beard. */
const RIPPER = `
    ..h.h.h.h....
    .hhhhhhhhh...
    k.hhhhhhhhh..
    kkhkllllllh..
    .khkllllKlll.
    ...kllllllll.
    ..hhhWllmhhh.
    ..hhhhhhhhh..
    ...hhhhhhh...
  `;
/** A dark mane to the shoulders, a snout of a nose, red eyes. */
const BLOODMOON_BEAST = `
    .hh.hhhhh.hh.
    hhhhhhhhhhhhh
    hhhkllllllhhh
    hhkllllKlllll
    hhklllllllmmm
    hhkllllllllll
    hhhhhmWmmhh..
    .hhhhhhhhhh..
    ..hhhhhhhh...
  `;

export const farmhand = humanoid({
  unit: 'farmhand',
  build: 'light',
  weapon: 'spear',
  style: 'melee',
  head: FARMHAND,
  colours: homespun({ armour: 'linen', legs: 'umber', headwear: 'wood', heapHead: 'wood' }),
});

export const ripper = humanoid({
  unit: 'ripper',
  build: 'light',
  weapon: 'spear',
  style: 'melee',
  head: RIPPER,
  colours: homespun({ armour: 'moonbound', legs: 'cloth' }),
});

export const bloodmoonBeast = humanoid({
  unit: 'bloodmoon_beast',
  build: 'light',
  weapon: 'spear',
  back: 'cape',
  style: 'melee',
  head: BLOODMOON_BEAST,
  colours: homespun({ armour: 'moonbound', hair: 'hairDark', heapHead: 'hairDark', eyes: 'ember' }),
});

// --- The Pack Runner line: short swords, bare arms ----------------------------------------------------

/** Long tawny hair tied back, a sharp chin. */
const PACK_RUNNER = `
    ...hhhhhh....
    ..hhhhhhhh...
    .hhhkllllll..
    hhhkllllKlll.
    hh.kllllllll.
    hh..kllllll..
    h....kmWmk...
  `;
/** A tawny braid, pointed ears, a goatee. */
const PACK_STALKER = `
    ...hhhhhh....
    ..hhhhhhhh...
    k.hhkllllll..
    kkhkllllKlll.
    .khkllllllll.
    .hh.kllllll..
    .h...khhhk...
    .h....hhh....
  `;
/** A tawny mane, gold eyes, a slate collar. */
const PACKLORD = `
    h.hhhhhhh.h..
    hhhhhhhhhhhh.
    k.hhkllllllh.
    kkhkllllKlll.
    .khklllllmWm.
    .hhkllllllll.
    .hhhkhhhhhk..
    .hh..hhhhh...
  `;

export const packRunner = humanoid({
  unit: 'pack_runner',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  head: PACK_RUNNER,
  colours: homespun({ armour: 'plum', skin: 'skinLight', hair: 'camel', heapHead: 'camel' }),
});

export const packStalker = humanoid({
  unit: 'pack_stalker',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: PACK_STALKER,
  colours: homespun({ skin: 'skinLight', hair: 'camel', heapHead: 'camel', armour: 'linen' }),
});

export const packlord = humanoid({
  unit: 'packlord',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  back: 'cape',
  style: 'melee',
  head: PACKLORD,
  colours: homespun({
    skin: 'skinLight',
    hair: 'camel',
    heapHead: 'camel',
    armour: 'moonbound',
    eyes: 'gold',
  }),
});

// --- The Moon Priestess line: a staff, a slate robe -----------------------------------------------------

/** Long white hair under a silver circlet. */
const MOON_PRIESTESS = `
    ...hhhhhhh...
    ..ssssssss...
    .hhkllllllh..
    .hhkllllKlll.
    .hhkllllllll.
    .hhhkllllll..
    .hhh.kmWmk...
    .hh..........
  `;
/** A slate hood over white hair, pointed ears. */
const HOWLING_SEER = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    k.ehkllllllg.
    kkhhkllllKlll
    .khhkllllllll
    ..hhhkllllll.
    ..hh..kmWmk..
  `;
/** A white mane, a pale halo of moonlight, eyes that burn pale. */
const VOICE_OF_THE_MOON = `
    ..aaaaaaaa...
    .a.hhhhhh.a..
    .hhhhhhhhhh..
    k.hhkllllllh.
    kkhhklllKllll
    .khhklllllll.
    .hhhhkllllll.
    .hhhh.kmWmk..
    .hhh.........
  `;

export const moonPriestess = humanoid({
  unit: 'moon_priestess',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: MOON_PRIESTESS,
  colours: homespun({ armour: 'linen', skin: 'skinLight', hair: 'hairGrey', heapHead: 'hairGrey' }),
});

export const howlingSeer = humanoid({
  unit: 'howling_seer',
  build: 'light',
  weapon: 'staff',
  style: 'spell',
  head: HOWLING_SEER,
  colours: homespun({
    armour: 'moonbound',
    skin: 'skinLight',
    hair: 'umber',
    headwear: 'moonbound',
    heapHead: 'moonbound',
  }),
});

export const voiceOfTheMoon = humanoid({
  unit: 'voice_of_the_moon',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: VOICE_OF_THE_MOON,
  colours: homespun({
    armour: 'white',
    skin: 'skinLight',
    hair: 'hairGrey',
    heapHead: 'hairGrey',
    eyes: 'frost',
  }),
});

// --- The Hulking Brute line: bare fists, chains ---------------------------------------------------------

/** A shaved head, a heavy brow and jaw, stubble. */
const HULKING_BRUTE = `
    ...kkkkkkk...
    ..klllllllk..
    .kllllllllll.
    .kmmmmmmmmml.
    .kllllKlllll.
    .klllllllllll
    .kllmmmmmmll.
    ..kllllllll..
    ...kmWmmmk...
  `;
/** A dark mohawk, pointed ears, a scar, a full beard. */
const IRONHIDE = `
    .....hh......
    ....hhhh.....
    k..hhhhhh....
    kkkllllllllk.
    .kmmmmmmmmml.
    .klmllKlllll.
    .klmllllllllh
    .hhhhmWmhhhh.
    ..hhhhhhhhh..
    ...hhhhhhh...
  `;
/** A black mane down the back, a snout, eyes that burn pale. */
const MOON_COLOSSUS = `
    hh.hhhhhhh.hh
    hhhhhhhhhhhhh
    hhkllllllllhh
    hhkmmmmmmmmlh
    hhklllKlllllh
    hhkllllllmmmm
    hhhhhmWmmmhh.
    .hhhhhhhhhhh.
    ..hhhhhhhhh..
    ...hhhhhhh...
  `;

export const hulkingBrute = humanoid({
  unit: 'hulking_brute',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: HULKING_BRUTE,
  colours: homespun({ armour: 'moonbound', skin: 'skinDark', hair: 'hairDark', heapHead: 'skinDark' }),
});

export const ironhide = humanoid({
  unit: 'ironhide',
  build: 'light',
  weapon: 'hand',
  offhand: 'shield_round',
  style: 'melee',
  head: IRONHIDE,
  colours: homespun({ armour: 'darkSteel', skin: 'skinDark', hair: 'hairDark', heapHead: 'hairDark' }),
});

export const moonColossus = humanoid({
  unit: 'moon_colossus',
  build: 'light',
  weapon: 'hand',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: MOON_COLOSSUS,
  colours: homespun({
    armour: 'stone',
    skin: 'skinDark',
    hair: 'hairDark',
    heapHead: 'hairDark',
    eyes: 'frost',
  }),
});

// --- The Alpha line: a greatsword, a slate cloak ------------------------------------------------------

/** Wild dark hair, a long face, a braided beard. */
const ALPHA = `
    .h.hhhhhh.h..
    hhhhhhhhhhhh.
    .hhkllllllh..
    .hkllllKlllll
    .hkllllllllll
    ..kllmWmmlll.
    ...hhhhhhhk..
    ....hh.hh....
  `;
/** Grey wild hair, pointed ears, gold eyes, a forked beard. */
const ELDER_ALPHA = `
    .h.hhhhhh.h..
    hhhhhhhhhhhh.
    k.hkllllllh..
    kkhklllKlllll
    .khkllllllmWm
    ..kllllllllll
    ...hhhhhhhh..
    ...hh...hh...
  `;
/** A black mane under a silver crown, a snout, gold eyes, a long beard. */
const WOLF_KING = `
    .s.s.s.s.s...
    .sssssssss...
    hhhhhhhhhhhh.
    hhhklllllllhh
    hhkllllKlllll
    hhklllllllmWm
    hhhhhhhhhhhh.
    .hhhhhhhhhh..
    ..hhhhhhhh...
    ...hhhhhh....
  `;

export const alpha = humanoid({
  unit: 'alpha',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: ALPHA,
  colours: homespun({ armour: 'moonbound', hair: 'night', heapHead: 'night' }),
});

export const elderAlpha = humanoid({
  unit: 'elder_alpha',
  build: 'light',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: ELDER_ALPHA,
  colours: homespun({ armour: 'stone', hair: 'hairGrey', heapHead: 'hairGrey', eyes: 'gold' }),
});

export const wolfKing = humanoid({
  unit: 'wolf_king',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: WOLF_KING,
  colours: homespun({
    armour: 'darkSteel',
    hair: 'hairDark',
    heapHead: 'hairDark',
    trim: 'steel',
    eyes: 'gold',
  }),
});

// --- The werewolves (spec 0120) -----------------------------------------------------------------------

/**
 * A werewolf's head, facing right: ears up, a heavy brow over a glowing eye, a long snout with a dark
 * nose, the jaws open on two fangs.
 * `h i j` are the fur (light to dark), `K` the eye, `W` the teeth, `o` the nose.
 */
const WEREWOLF_HEAD = `
    ..j........j.....
    .jhj......jhj....
    .jhhj....jhhj....
    .jhhhjiijjhhhj...
    jhhhhhhhhhhhhj...
    ihhhhhhhhjKjhhj..
    ihhhhhhhhhhhhhhho
    .ihhhhhhhhhiijjj.
    .iihhhhhhjWjjWj..
    ..iihhhhhhjjjjj..
    ...iiiihhhhhh....
    ....iiiihhhh.....
  `;

/**
 * A Moonbound turned (spec 0120): an upright wolf-man in the line's coat, a mane over the shoulders,
 * fighting with bare claws. Built on the same figure kit as the man, so it stands as tall (taller, with
 * the ears) and moves with the same poses.
 */
function werewolf(unit: string, coat: string, mane: string, eyes: string): SpriteDef {
  return humanoid({
    unit,
    build: 'light',
    weapon: 'hand',
    back: 'pelt',
    style: 'melee',
    head: WEREWOLF_HEAD,
    headAt: [-1, -2],
    colours: {
      armour: coat,
      legs: coat,
      feet: coat,
      garb: mane,
      trim: mane,
      skin: coat,
      hair: coat,
      heapHead: coat,
      eyes,
    },
  });
}

/** Each line's werewolf, by the unit that turns into it: one coat per line (spec 0120, AC-7). */
const greyWolf = (u: string): SpriteDef => werewolf(u, 'stone', 'hairDark', 'frost');
const brownWolf = (u: string): SpriteDef => werewolf(u, 'horseChestnut', 'hairDark', 'ember');
const tawnyWolf = (u: string): SpriteDef => werewolf(u, 'camel', 'hairBrown', 'gold');
const silverWolf = (u: string): SpriteDef => werewolf(u, 'horseGrey', 'stone', 'frost');
const blackWolf = (u: string): SpriteDef => werewolf(u, 'darkSteel', 'night', 'frost');
const alphaWolf = (u: string): SpriteDef => werewolf(u, 'horseDark', 'night', 'gold');

export const WOLF_FORMS: Readonly<Record<string, SpriteDef>> = Object.fromEntries(
  (
    [
      ['cursed_hunter', greyWolf],
      ['silverbolt', greyWolf],
      ['moonhunter', greyWolf],
      ['farmhand', brownWolf],
      ['ripper', brownWolf],
      ['bloodmoon_beast', brownWolf],
      ['pack_runner', tawnyWolf],
      ['pack_stalker', tawnyWolf],
      ['packlord', tawnyWolf],
      ['moon_priestess', silverWolf],
      ['howling_seer', silverWolf],
      ['voice_of_the_moon', silverWolf],
      ['hulking_brute', blackWolf],
      ['ironhide', blackWolf],
      ['moon_colossus', blackWolf],
      ['alpha', alphaWolf],
      ['elder_alpha', alphaWolf],
      ['wolf_king', alphaWolf],
    ] as const
  ).map(([unit, make]) => [unit, make(unit)]),
);
