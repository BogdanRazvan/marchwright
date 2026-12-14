/**
 * The Moonbound (spec 0120): rough homespun in moonlit slate, leather, silver charms; ragged hair and
 * heavy brows that hint at the beast. Each line grows wilder as it rises: pointed ears at 2 stars,
 * glowing eyes and a mane at 3.
 *
 * Heads: skin k l m, hair h i j, the slate cloth in the headwear e f g n, glowing eyes K O, the outline o.
 *
 * At the end, the wolves they turn into (`WOLF_FORMS`): the Orc war wolf's poses without a rider, one coat
 * per line. The battle view swaps a unit's sprite for its wolf when it turns.
 */
import { anim, at, frame, tones } from '../build';
import { humanoid, type KitUnit } from '../kit/humanoid';
import { WOLF_PARTS } from '../kit/wolf';
import type { SpriteDef, SpritePlacement } from '../types';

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
    ..gklllolll..
    ...kllllllll.
    ...kmlmlmll..
    ....kmmmmk...
  `;
/** The hood back, wild hair, ears gone pointed, a scar down the cheek. */
const SILVERBOLT = `
    ..h.hhhhh.h..
    .hhhhhhhhhhh.
    k.hhhhhhhhh..
    kkhkllllllh..
    .khklllollll.
    ..hklmllllll.
    ...kmlllllll.
    ...khhmhhhh..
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
    ...kllllolll.
    ...kllllllll.
    ...kmmlllmll.
    ....kmmmmmk..
  `;
/** No hat, brown hair standing up, ears pointed, a full beard. */
const RIPPER = `
    ..h.h.h.h....
    .hhhhhhhhh...
    k.hhhhhhhhh..
    kkhkllllllh..
    .khkllllolll.
    ...kllllllll.
    ..hhhmllmhhh.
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
    hhhhhmmmmhh..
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
    hhhkllllolll.
    hh.kllllllll.
    hh..kllllll..
    h....kmmmk...
  `;
/** A tawny braid, pointed ears, a goatee. */
const PACK_STALKER = `
    ...hhhhhh....
    ..hhhhhhhh...
    k.hhkllllll..
    kkhkllllolll.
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
    .khklllllmmm.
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
    .hhkllllolll.
    .hhkllllllll.
    .hhhkllllll..
    .hhh.kmmmk...
    .hh..........
  `;
/** A slate hood over white hair, pointed ears. */
const HOWLING_SEER = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    k.ehkllllllg.
    kkhhkllllolll
    .khhkllllllll
    ..hhhkllllll.
    ..hh..kmmmk..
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
    .hhhh.kmmmk..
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
    .kllllolllll.
    .klllllllllll
    .kllmmmmmmll.
    ..kllllllll..
    ...kmmmmmk...
  `;
/** A dark mohawk, pointed ears, a scar, a full beard. */
const IRONHIDE = `
    .....hh......
    ....hhhh.....
    k..hhhhhh....
    kkkllllllllk.
    .kmmmmmmmmml.
    .klmllolllll.
    .klmllllllllh
    .hhhhmmmhhhh.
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
    hhhhhmmmmmhh.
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
    .hkllllolllll
    .hkllllllllll
    ..kllmmmmlll.
    ...hhhhhhhk..
    ....hh.hh....
  `;
/** Grey wild hair, pointed ears, gold eyes, a forked beard. */
const ELDER_ALPHA = `
    .h.hhhhhh.h..
    hhhhhhhhhhhh.
    k.hkllllllh..
    kkhklllKlllll
    .khkllllllmmm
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
    hhklllllllmmm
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

// --- The wolves (spec 0120) ---------------------------------------------------------------------------

/** Where the wolf's drawing sits in its frame: room around it for the outline and a lunge. */
const WX = 6;
const WY = 4;
/** The war wolf's poses, placed at the wolf's spot, with a shift. */
const w = (pose: string, dx = 0, dy = 0): SpritePlacement[] => [at(`wolf_${pose}`, WX + dx, WY + dy)];

/**
 * A Moonbound's wolf: the Orc war wolf's poses (`kit/wolf.ts`) without saddle or rider. `coat` colours the
 * fur (four tones), `tip` the tail's tip, `eyes` its eye.
 */
function wolfForm(unit: string, coat: string, tip: string, eyes: string): SpriteDef {
  const stand = w('stand');
  const g = (i: number, dy = 0): SpritePlacement[] => w(`g${i}`, 0, dy);
  return {
    unit,
    keys: {
      ...tones(coat, 'cdpq'),
      J: { ramp: tip, tone: 2 },
      o: { ramp: eyes, tone: 0 },
      W: { ramp: 'white', tone: 0 },
    },
    parts: WOLF_PARTS,
    size: { w: 92, h: 62 },
    // The feet of the standing wolf: its drawing's last row is 51.
    anchor: { x: WX + 34, y: WY + 52 },
    anims: {
      idle: anim(
        [
          frame(stand, 4),
          frame(w('stand', 0, 1), 3),
          frame(stand, 4),
          frame(w('stand', 0, 1), 3),
          frame(stand, 3),
          frame(stand, 3),
        ],
        true,
      ),
      run: anim(
        [1, 2, 3, 4, 5, 6, 7, 8].map((i) => frame(g(i))),
        true,
      ),
      attack: anim(
        [
          frame(w('gather')),
          frame(w('gather', -1)),
          frame(w('reach', 3)),
          frame(w('reach', 4), 2),
          frame(w('reach', 2)),
          frame(stand, 2),
        ],
        false,
        3,
      ),
      cast: anim(
        [
          frame(stand),
          frame(w('gather')),
          frame(w('gather', 0, -1), 2),
          frame(w('reach', 0, -2), 3),
          frame(w('reach', 0, -1)),
          frame(stand, 2),
        ],
        false,
        3,
      ),
      hit: anim(
        [
          { ...frame(w('tuck', -2)), flash: true },
          frame(w('tuck', -2)),
          frame(w('tuck', -1)),
          frame(w('stand', -1)),
          frame(stand),
          frame(stand),
        ],
        false,
      ),
      guard: anim(
        [
          frame(w('tuck')),
          frame(w('tuck', -1)),
          frame(w('tuck', -1), 2),
          frame(w('tuck')),
          frame(stand),
          frame(stand),
        ],
        false,
      ),
      death: anim(
        [
          frame(w('tuck')),
          frame(w('kneel')),
          frame(w('kneel'), 2),
          frame(w('heap', -2)),
          frame(w('heap', -2), 4),
          frame(w('heap', -2), 8),
        ],
        false,
      ),
      dodge: anim(
        [
          frame(w('tuck', -2)),
          frame(w('tuck', -4)),
          frame(w('tuck', -5), 2),
          frame(w('tuck', -3)),
          frame(w('stand', -1)),
          frame(stand),
        ],
        false,
      ),
      victory: anim(
        [
          frame(stand),
          frame(w('gather')),
          frame(w('reach', 0, -2), 3),
          frame(w('reach', 0, -1)),
          frame(w('gather')),
          frame(stand, 3),
        ],
        false,
      ),
      stunned: anim(
        [
          frame(w('kneel'), 3),
          frame(w('kneel', 1), 3),
          frame(w('kneel'), 3),
          frame(w('kneel', -1), 3),
          frame(w('kneel'), 3),
          frame(w('kneel', 1), 3),
        ],
        true,
      ),
    },
  };
}

/** Each line's wolf, by the unit that turns into it: one coat per line (spec 0120, AC-7). */
const greyWolf = (u: string): SpriteDef => wolfForm(u, 'stone', 'hairDark', 'frost');
const brownWolf = (u: string): SpriteDef => wolfForm(u, 'horseChestnut', 'hairDark', 'ember');
const tawnyWolf = (u: string): SpriteDef => wolfForm(u, 'camel', 'hairBrown', 'gold');
const silverWolf = (u: string): SpriteDef => wolfForm(u, 'horseGrey', 'stone', 'frost');
const blackWolf = (u: string): SpriteDef => wolfForm(u, 'darkSteel', 'night', 'frost');
const alphaWolf = (u: string): SpriteDef => wolfForm(u, 'horseDark', 'night', 'gold');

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
