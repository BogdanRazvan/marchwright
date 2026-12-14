/**
 * The Grand Carnival (spec 0119): rose red and cream motley, gold braid, painted faces. Each line grows
 * with its stars: a plain cap or bare head at 1 star, a hat or feather at 2, gold and a cape at 3. The
 * dancing bear is the elves' boar redrawn, the lion and the great lion are big cats (`./lion`), at the end.
 *
 * Heads: skin k l m, hair h i j, the carnival rose in the headwear e f g n, gold in Y Z, cream in z.
 */
import { tones } from '../build';
import { humanoid, type KitUnit } from '../kit/humanoid';
import type { SpriteDef } from '../types';
import { boar } from './elf_beasts';
import { lion } from './lion';

/** Every performer: carnival rose motley over leather, the line's own touches on top. */
const motley = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'circus',
  legs: 'cloth',
  feet: 'leather',
  garb: 'circus',
  trim: 'gold',
  skin: 'skinLight',
  hair: 'hairDark',
  headwear: 'circus',
  heapHead: 'circus',
  ...c,
});

// --- The Juggler line: knives in both hands --------------------------------------------------------

/** A two-pointed jester cap over a round young face, painted cheeks. */
const JUGGLER_HEAD = `
    .e.......e...
    .fe.....ef...
    ..ff...ff....
    ..fffffff....
    .ggggggggg...
    .hkllllll....
    .hklllolll...
    .hkllfllll...
    ..kllllll....
    ...mmmmm.....
  `;
/** A rose bandana knotted at the back, long black hair, a curled mustache. */
const KNIFE_JUGGLER_HEAD = `
    ....eeeeee...
    ..eeffffffe..
    .fffffffffff.
    hhhkllllll...
    hhhklllolll..
    hhhkllllllll.
    hh.kllhhhll..
    hh..khhlhhh..
    ....kllllll..
    .....mmmm....
  `;
/** A gold circlet over a black topknot, a sharp goatee. */
const MASTER_OF_BLADES_HEAD = `
    .....hh......
    ....hhhh.....
    .....hh......
    ...hhhhhh....
    ..YYYYYYYZ...
    ..hkllllll...
    ..hklllolll..
    ..hkllllllll.
    ...kllllll...
    ....khhhh....
    .....hhh.....
  `;

export const juggler = humanoid({
  unit: 'juggler',
  build: 'light',
  weapon: 'hand',
  style: 'throw',
  head: JUGGLER_HEAD,
  colours: motley({ armour: 'cloth', legs: 'circus', hair: 'hairBrown' }),
});

export const knifeJuggler = humanoid({
  unit: 'knife_juggler',
  build: 'light',
  weapon: 'hand',
  style: 'throw',
  head: KNIFE_JUGGLER_HEAD,
  colours: motley({ armour: 'leather', skin: 'skinTan' }),
});

export const masterOfBlades = humanoid({
  unit: 'master_of_blades',
  build: 'light',
  weapon: 'hand',
  back: 'cape',
  style: 'throw',
  head: MASTER_OF_BLADES_HEAD,
  colours: motley({ armour: 'gold', legs: 'circus', skin: 'skinTan' }),
});

// --- The Strongman line: bare chest, a leopard sash, a curled mustache -----------------------------

/** Bald and shining, a great curled mustache. */
const STRONGMAN_HEAD = `
    ....kkkkk....
    ...klllllk...
    ..kllllllll..
    ..kllllllll..
    ..kllllolll..
    ..klllllllll.
    .hhhhkllhhhh.
    .h..hhhhh..h.
    ...kllllll...
    ....mmmmm....
  `;
/** A shaved head, a scar, a forked beard. */
const IRON_STRONGMAN_HEAD = `
    ....iiiii....
    ...iiiiiii...
    ..ikllllllk..
    ..kllllllll..
    ..klmlllolll.
    ..klmlllllll.
    ..kllllllll..
    ...hhhhhhhh..
    ...hhh..hhh..
    ...hh....hh..
  `;
/** A red mohawk under a gold laurel, a full beard. */
const TITAN_HEAD = `
    .....ii......
    ....iiii.....
    ...YiiiiZ....
    ..YZiiiiZY...
    ..kllllllll..
    ..kllllolll..
    ..klllllllll.
    ..hhhhllhhh..
    ..hhhhhhhhh..
    ...hhhhhhh...
    ....hhhhh....
  `;

export const strongman = humanoid({
  unit: 'strongman',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: STRONGMAN_HEAD,
  colours: motley({ armour: 'skinLight', heapHead: 'skinLight' }),
});

export const ironStrongman = humanoid({
  unit: 'iron_strongman',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: IRON_STRONGMAN_HEAD,
  colours: motley({ armour: 'skinTan', skin: 'skinTan', heapHead: 'skinTan' }),
});

export const titanOfTheRing = humanoid({
  unit: 'titan_of_the_ring',
  build: 'light',
  weapon: 'hand',
  back: 'cape',
  style: 'melee',
  head: TITAN_HEAD,
  colours: motley({ armour: 'skinTan', skin: 'skinTan', hair: 'circus', heapHead: 'gold' }),
});

// --- The Acrobat line: tumblers in tights, a knife each ----------------------------------------------

/** Blonde hair in a high bun, a small painted star under the eye. */
const ACROBAT_HEAD = `
    .....hhh.....
    ....hhhhh....
    .....hhh.....
    ...hhhhhhh...
    ..hhhhhhhhh..
    ..hkllllll...
    ..hklllolll..
    ..hkllefllll.
    ...kllllll...
    ....mmmmm....
  `;
/** A rose feather standing up from a red braid. */
const TRAPEZE_HEAD = `
    ......ef.....
    ......ef.....
    .....eg......
    ...hhhhhh....
    ..hhhhhhhh...
    ..hkllllll...
    .hhklllolll..
    .hhkllllllll.
    .hh.kllllll..
    .hh..mmmm....
    ..h..........
  `;
/** Long white hair under a gold circlet, a gold star on the brow. */
const FLYING_STAR_HEAD = `
    ....hhhhh....
    ...hhhhhhh...
    ..ZYYYYYYYZ..
    ..hkllYllll..
    .hhklllolll..
    .hhkllllllll.
    .hhkllllll...
    .hhh.mmmm....
    .hh..........
  `;

export const acrobat = humanoid({
  unit: 'acrobat',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  head: ACROBAT_HEAD,
  colours: motley({ hair: 'hairBlond' }),
});

export const trapezeArtist = humanoid({
  unit: 'trapeze_artist',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: TRAPEZE_HEAD,
  colours: motley({ legs: 'circus', hair: 'crimson', skin: 'skinLight' }),
});

export const flyingStar = humanoid({
  unit: 'flying_star',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  back: 'cape',
  style: 'melee',
  head: FLYING_STAR_HEAD,
  colours: motley({ armour: 'cloth', legs: 'circus', hair: 'hairGrey', skin: 'skinTan' }),
});

// --- The Fire Eater line: bare arms, wild hair, a torch-like wand ------------------------------------

/** Wild red hair standing up like flame, stubble. */
const FIRE_EATER_HEAD = `
    ..h..h..h....
    ..hh.hh.hh...
    ...hhhhhhh...
    ..hhhhhhhhh..
    ..hkllllll...
    ..hklllolll..
    ..hkllllllll.
    ...kmlmlmll..
    ....mmmmm....
  `;
/** A flame orange mohawk, glowing eyes, a goatee. */
const FLAMEBREATHER_HEAD = `
    .....hh......
    ....hhhh.....
    ....hhhh.....
    ....hhhh.....
    ..kkhhhhkk...
    ..kllllllll..
    ..klllKllll..
    ..kllllllll..
    ...klllhhl...
    ....kmhhm....
    ......h......
  `;
/** A gold crown on a mane of flame, glowing eyes, a forked beard. */
const INFERNO_HEAD = `
    ..Y.Y.Y.Y....
    ..YYYYYYYZ...
    .hhhhhhhhhh..
    hhhkllllllh..
    hhhklllKllll.
    hhhkllllllll.
    hh.khhhhhhh..
    ....hhh.hhh..
    ....hh...hh..
  `;

export const fireEater = humanoid({
  unit: 'fire_eater',
  build: 'light',
  weapon: 'hand',
  style: 'spell',
  head: FIRE_EATER_HEAD,
  colours: motley({ armour: 'circus', legs: 'leather', hair: 'crimson', skin: 'skinTan' }),
});

export const flamebreather = humanoid({
  unit: 'flamebreather',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: FLAMEBREATHER_HEAD,
  colours: motley({ armour: 'circus', legs: 'leather', hair: 'ember', skin: 'skinTan', eyes: 'ember' }),
});

export const infernoShowman = humanoid({
  unit: 'inferno_showman',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: INFERNO_HEAD,
  colours: motley({ armour: 'gold', hair: 'ember', skin: 'skinTan', eyes: 'ember' }),
});

// --- The Lion Tamer line: a red tailcoat, a whip, a top hat ------------------------------------------

/** A red top hat with a gold band, a waxed mustache. */
const LION_TAMER_HEAD = `
    ....eeeee....
    ....effff....
    ....effff....
    ....YYYYZ....
    ..gggggggggn.
    ..hkllllll...
    ..hklllolll..
    ..hkllllllll.
    ...khhhhhh...
    ....mmmmm....
  `;
/** A black top hat, long hair and a full beard. */
const BEAST_TAMER_HEAD = `
    ....iiiii....
    ....iiiii....
    ....iiiii....
    ....eeeef....
    ..jjjjjjjjj..
    .hhkllllll...
    .hhklllolll..
    .hhkllllllll.
    .hhhhhhhhhh..
    ..hhhhhhhh...
    ....hhhh.....
  `;
/** A gold crown over a lion's mane of hair, a long beard. */
const MASTER_OF_BEASTS_HEAD = `
    ...Y.Y.Y.....
    ...YYYYYZ....
    .hhhhhhhhhh..
    hhhhkllllllh.
    hhhhklllolll.
    hhhhkllllllll
    hhh.khhhhhh..
    hh...hhhhhh..
    .....hhhhh...
    ......hhh....
  `;

export const lionTamer = humanoid({
  unit: 'lion_tamer',
  build: 'light',
  weapon: 'spear',
  style: 'spell',
  head: LION_TAMER_HEAD,
  colours: motley({ hair: 'hairBrown' }),
});

export const beastTamer = humanoid({
  unit: 'beast_tamer',
  build: 'light',
  weapon: 'staff',
  style: 'spell',
  head: BEAST_TAMER_HEAD,
  colours: motley({ armour: 'circus', legs: 'darkSteel', hair: 'hairDark', skin: 'skinTan' }),
});

export const masterOfBeasts = humanoid({
  unit: 'master_of_beasts',
  build: 'light',
  weapon: 'spear',
  back: 'cape',
  style: 'spell',
  head: MASTER_OF_BEASTS_HEAD,
  colours: motley({ armour: 'gold', hair: 'hairBlond', skin: 'skinTan' }),
});

// --- The Ringmaster line: a tailcoat, a cane, the tallest hats --------------------------------------

/** A tall black top hat with a rose band, a neat mustache. */
const RINGMASTER_HEAD = `
    ....iiiii....
    ....iiiii....
    ....iiiii....
    ....iiiii....
    ....eeeef....
    ..jjjjjjjjj..
    ..hkllllll...
    ..hklllolll..
    ..hkllllllll.
    ...khhhhhh...
    ....mmmmm....
  `;
/** A rose top hat with a gold band, long dark hair and a goatee. */
const GRAND_RINGMASTER_HEAD = `
    ....eeeee....
    ....eefff....
    ....eefff....
    ....effff....
    ....YYYYZ....
    ..ggggggggg..
    .hhkllllll...
    .hhklllolll..
    .hhkllllllll.
    .hh.kllhhl...
    .hh..khhh....
  `;
/** A tall gold crowned hat, white hair, a forked white beard. */
const MASTER_OF_CEREMONIES_HEAD = `
    ...Y.Y.Y.Y...
    ...YYYYYYZ...
    ....eeeef....
    ....eeeef....
    ....eeeef....
    ..ggggggggg..
    ..hkllllll...
    ..hklllolll..
    ..hkllllllll.
    ...hhhhhhh...
    ...hhh.hhh...
    ...hh...hh...
  `;

export const ringmaster = humanoid({
  unit: 'ringmaster',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: RINGMASTER_HEAD,
  colours: motley({ hair: 'hairDark' }),
});

export const grandRingmaster = humanoid({
  unit: 'grand_ringmaster',
  build: 'light',
  weapon: 'staff',
  style: 'spell',
  head: GRAND_RINGMASTER_HEAD,
  colours: motley({ armour: 'darkSteel', legs: 'circus', hair: 'hairDark', skin: 'skinTan' }),
});

export const masterOfCeremonies = humanoid({
  unit: 'master_of_ceremonies',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: MASTER_OF_CEREMONIES_HEAD,
  colours: motley({ armour: 'gold', hair: 'hairGrey', skin: 'skinTan' }),
});

// --- The beasts: two lions and the elves' boar as a bear ---------------------------------------------

/** A tawny lion with a brown mane. */
export const circusLion: SpriteDef = lion(
  'circus_lion',
  {
    d: { ramp: 'gold', tone: 2 },
    e: { ramp: 'hairBrown', tone: 0 },
    f: { ramp: 'hairBrown', tone: 1 },
    ...tones('hairDark', 'gn'),
  },
  false,
);

/** A bigger lion with a dark, fuller mane. */
export const greatLion: SpriteDef = lion(
  'great_lion',
  { ...tones('hairBrown', 'def'), g: { ramp: 'gold', tone: 0 }, n: { ramp: 'hairDark', tone: 2 } },
  true,
);

/** A brown dancing bear, round and heavy, a rose collar. */
export const circusBear: SpriteDef = boar(
  'circus_bear',
  { ...tones('horseChestnut', 'abcr'), ...tones('circus', 'def'), ...tones('cloth', 'wv') },
  5,
  2,
);
