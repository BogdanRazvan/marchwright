/**
 * The Hourglass Monks (spec 0125): dusk ochre robes over umber and leather, gold at the top. Each line grows
 * grander as it rises: a helm or a hood at 2 stars, a crest, a halo or burning eyes at 3. The Clock Knights wear
 * gold plate; the Moth line is grey-winged and pale; the Child line ages from a boy to an old man to the Eternal.
 *
 * Heads: skin k l m, hair h i j, headwear e f g n (the ramp set), glowing eyes K O, the outline o.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';

/** Every member: a dusk ochre robe over umber, the line's own touches on top. */
const robe = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'hourglass',
  legs: 'umber',
  feet: 'leather',
  garb: 'hourglass',
  trim: 'gold',
  skin: 'skinLight',
  hair: 'hairBrown',
  heapHead: 'hairBrown',
  ...c,
});

// --- The Clock Knight line: gold plate, a shield, then the great sword of the second hand ------------------

/** A close mail coif, a square jaw. */
const CLOCK_KNIGHT = `
    ...eeeeeee...
    ..eeffffffe..
    ..efkllllkfe.
    ..fkKllllKkf.
    ..fkllllllkf.
    ..fkllmmllkf.
    ...fkkmmkkf..
    ....fffff....
  `;
/** A great helm with a round dial on the brow, a slit for the eyes. */
const PENDULUM_KNIGHT = `
    ....nnnnn....
    ...ennennne..
    ..eeeeeeeeee.
    ..efffffffe..
    ..eKKfffKKe..
    ..efffffffe..
    ..efgggggfe..
    ...eeeeeee...
  `;
/** A gold crest like a clock hand over a bare head, a full beard, burning eyes. */
const SECOND_HAND = `
    ......n......
    ......n......
    .....nnn.....
    ..kllllllllk.
    ..klOllllOlk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
  `;

export const clockKnight = humanoid({
  unit: 'clock_knight',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: CLOCK_KNIGHT,
  colours: robe({ armour: 'gold', headwear: 'umber', heapHead: 'umber', hair: 'hairDark' }),
});

export const pendulumKnight = humanoid({
  unit: 'pendulum_knight',
  build: 'plate',
  weapon: 'staff',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: PENDULUM_KNIGHT,
  colours: robe({
    armour: 'hourglass',
    garb: 'umber',
    headwear: 'gold',
    heapHead: 'gold',
    trim: 'umber',
    eyes: 'saffron',
  }),
});

export const secondHand = humanoid({
  unit: 'second_hand',
  build: 'plate',
  weapon: 'gsword',
  style: 'melee',
  head: SECOND_HAND,
  colours: robe({
    armour: 'white',
    garb: 'hourglass',
    trim: 'gold',
    headwear: 'gold',
    heapHead: 'hairGrey',
    hair: 'hairGrey',
    eyes: 'frost',
  }),
});

// --- The Chronicler line: a bow with no quiver, the arrows written before they fly --------------------------

/** A monk's tonsure, a narrow face. */
const CHRONICLER = `
    ...hhhhhhh...
    ..hh.....hh..
    ..hkllllllkh.
    ..kllKllKllk.
    ..kllllllllk.
    ...klllmllk..
    ....kmmmmk...
    .....kkkk....
  `;
/** A deep hood, a grey goatee. */
const PROPHET = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    ..efkllllkfe.
    ..fkllKlKllf.
    ..fkllllllkf.
    ..fkkhmmhkkf.
    ...f.hhhh.f..
    ......hh.....
  `;
/** A veil over the eyes, a gold circlet, a long white beard. */
const THE_FORESEER = `
    ..nnnnnnnnn..
    ..kllllllllk.
    ..eeeeeeeeee.
    ..eOeeeeeeOe.
    ..kllllllllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
  `;

export const chronicler = humanoid({
  unit: 'chronicler',
  build: 'light',
  weapon: 'bow',
  back: 'pack',
  style: 'shoot',
  bowLength: 30,
  head: CHRONICLER,
  colours: robe({ armour: 'hourglass', garb: 'umber', hair: 'hairBrown' }),
});

export const prophet = humanoid({
  unit: 'prophet',
  build: 'robe',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  bowLength: 34,
  head: PROPHET,
  colours: robe({ headwear: 'hourglass', heapHead: 'hourglass', hair: 'hairGrey', trim: 'umber' }),
});

export const theForeseer = humanoid({
  unit: 'the_foreseer',
  build: 'light',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  bowLength: 38,
  head: THE_FORESEER,
  colours: robe({
    armour: 'white',
    garb: 'hourglass',
    headwear: 'linen',
    heapHead: 'hairGrey',
    hair: 'hairGrey',
    eyes: 'saffron',
  }),
});

// --- The Sand Novice line: a staff with a glass on top, then a lantern of hours ----------------------------

/** A shaved head, a round young face. */
const SAND_NOVICE = `
    .....iii.....
    ...kllllll...
    ..kllllllllk.
    ..klKllllKlk.
    ..kllllllllk.
    ...kllmmllk..
    ....kmmmk....
  `;
/** A skullcap, a drooping moustache. */
const TIME_MONK = `
    ....eeeee....
    ...efffffe...
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ..khhhhhhhhk.
    ..h.kmmmmk.h.
    ....kkkkk....
  `;
/** A tall gold mitre, a long beard, shining eyes. */
const ABBOT_OF_HOURS = `
    .....nnn.....
    ....nnnnn....
    ...ennnnne...
    ..efffffffe..
    ..kllllllllk.
    ..kllOllOllk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
  `;

export const sandNovice = humanoid({
  unit: 'sand_novice',
  build: 'light',
  weapon: 'staff',
  back: 'pack',
  style: 'spell',
  head: SAND_NOVICE,
  colours: robe({ armour: 'linen', garb: 'hourglass', hair: 'hairBrown', trim: 'gold' }),
});

export const timeMonk = humanoid({
  unit: 'time_monk',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  back: 'pack',
  style: 'spell',
  head: TIME_MONK,
  colours: robe({
    armour: 'hourglass',
    garb: 'umber',
    trim: 'umber',
    headwear: 'umber',
    heapHead: 'umber',
    hair: 'hairDark',
  }),
});

export const abbotOfHours = humanoid({
  unit: 'abbot_of_hours',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: ABBOT_OF_HOURS,
  colours: robe({
    armour: 'umber',
    garb: 'gold',
    trim: 'hourglass',
    headwear: 'gold',
    heapHead: 'gold',
    hair: 'hairGrey',
    eyes: 'saffron',
  }),
});

// --- The Moth of Hours line: two short blades, wild grey hair, wings of dusk (a cape) ----------------------

/** Wild moth-grey hair, a cloth over the mouth, hollow eyes. */
const MOTH_OF_HOURS = `
    ..h.hhhhh.h..
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..kllKllKllk.
    ..kllllllllk.
    ..effffffffe.
    ...eeeeeeee..
  `;
/** Two feathered feelers, a pale narrow face, glowing eyes. */
const DUSK_MOTH = `
    ..n.......n..
    ...n.....n...
    ....hhhhh....
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..kllOllOllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;
/** Great gold feelers, a mane of pale hair, burning eyes. */
const LAST_MOMENT = `
    .nn.......nn.
    ...n.....n...
    ..hhhhhhhhh..
    .hhhhhhhhhhh.
    .hkllllllllkh
    .hkOOllllOOkh
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

export const mothOfHours = humanoid({
  unit: 'moth_of_hours',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: MOTH_OF_HOURS,
  colours: robe({
    hair: 'hairGrey',
    heapHead: 'hairGrey',
    headwear: 'umber',
    armour: 'hourglass',
    garb: 'linen',
  }),
});

export const duskMoth = humanoid({
  unit: 'dusk_moth',
  build: 'light',
  weapon: 'gsword',
  style: 'melee',
  head: DUSK_MOTH,
  colours: robe({
    hair: 'hairGrey',
    heapHead: 'hairGrey',
    headwear: 'umber',
    armour: 'hourglass',
    garb: 'umber',
    trim: 'gold',
    eyes: 'saffron',
  }),
});

export const lastMoment = humanoid({
  unit: 'last_moment',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: LAST_MOMENT,
  colours: robe({
    hair: 'hairBlond',
    heapHead: 'hairBlond',
    headwear: 'gold',
    armour: 'white',
    garb: 'hourglass',
    eyes: 'frost',
  }),
});

// --- The Sundial Keeper line: a wide brim against the sun, then a turban, then a halo of noon ---------------

/** A wide sun hat, a topknot under it, a broad face. */
const SUNDIAL_KEEPER = `
    .....eee.....
    ....effffe...
    eeeeeeeeeeeee
    ..kllllllllk.
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kmmmk....
  `;
/** A pale turban, a forked beard. */
const NOON_PRIEST = `
    ...eeeeeee...
    ..efffffffe..
    ..eggggggge..
    ..kllllllllk.
    ..kllKllKllk.
    ..khhllllhhk.
    ...hhhmmhhh..
    ...hh....hh..
  `;
/** A halo like the sun at its height, a braided beard, shining eyes. */
const HIGH_NOON = `
    ..n.n.n.n.n..
    ...nnnnnnn...
    .n.........n.
    ..kllllllllk.
    ..kllOllOllk.
    ..kllllllllk.
    ..khhhmmhhhk.
    ....hhhhh....
    .....hhh.....
  `;

export const sundialKeeper = humanoid({
  unit: 'sundial_keeper',
  build: 'light',
  weapon: 'hand',
  back: 'pack',
  style: 'spell',
  head: SUNDIAL_KEEPER,
  colours: robe({
    skin: 'skinTan',
    armour: 'hourglass',
    garb: 'linen',
    headwear: 'linen',
    heapHead: 'linen',
    hair: 'hairDark',
  }),
});

export const noonPriest = humanoid({
  unit: 'noon_priest',
  build: 'light',
  weapon: 'staff',
  style: 'spell',
  head: NOON_PRIEST,
  colours: robe({
    skin: 'skinTan',
    armour: 'ember',
    garb: 'hourglass',
    headwear: 'linen',
    heapHead: 'linen',
    hair: 'hairDark',
    trim: 'umber',
  }),
});

export const highNoon = humanoid({
  unit: 'high_noon',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: HIGH_NOON,
  colours: robe({
    skin: 'skinTan',
    armour: 'gold',
    garb: 'ember',
    trim: 'hourglass',
    headwear: 'gold',
    heapHead: 'gold',
    hair: 'hairDark',
    eyes: 'ember',
  }),
});

// --- The Child of Yesterday line: a boy, an old man, then the one who is every age ---------------------------

/** A small skullcap, a round child's face. */
const CHILD_OF_YESTERDAY = `
    ......n......
    ....eeeee....
    ...efffffe...
    ...kllllllk..
    ..kllKllKllk.
    ..kllllllllk.
    ...klllmllk..
    ....kkkkk....
  `;
/** A pointed hat, a long white beard, a stooped old face. */
const OLD_MAN_OF_TOMORROW = `
    ......e......
    .....eee.....
    ....effffe...
    ..eeeeeeeeee.
    ..kllllllllk.
    ..khKllllKhk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
  `;
/** A halo, a mane of light, a calm ageless face, shining eyes. */
const THE_ETERNAL = `
    ..nnnnnnnnn..
    .n.........n.
    .n.hhhhhhh.n.
    ..hkllllllkh.
    ..hkOllllOkh.
    ..hkllllllkh.
    ..h.kllmlk.h.
    ....kkkkk....
  `;
/** The child as he was yesterday: the same face, paler, the cap gone. */
const YESTERDAYS_SELF = `
    ....hhhhh....
    ...hhhhhhh...
    ...kllllllk..
    ..kllKllKllk.
    ..kllllllllk.
    ...kllmmllk..
    ....kkkkk....
  `;

export const childOfYesterday = humanoid({
  unit: 'child_of_yesterday',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: CHILD_OF_YESTERDAY,
  colours: robe({
    armour: 'linen',
    garb: 'hourglass',
    headwear: 'hourglass',
    heapHead: 'hourglass',
    hair: 'hairBlond',
  }),
});

export const oldManOfTomorrow = humanoid({
  unit: 'old_man_of_tomorrow',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: OLD_MAN_OF_TOMORROW,
  colours: robe({
    armour: 'hourglass',
    garb: 'umber',
    headwear: 'hourglass',
    heapHead: 'hourglass',
    hair: 'hairGrey',
  }),
});

export const theEternal = humanoid({
  unit: 'the_eternal',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: THE_ETERNAL,
  colours: robe({
    armour: 'white',
    garb: 'gold',
    trim: 'hourglass',
    headwear: 'gold',
    heapHead: 'gold',
    hair: 'hairBlond',
    eyes: 'frost',
  }),
});

export const yesterdaysSelf = humanoid({
  unit: 'yesterdays_self',
  build: 'light',
  weapon: 'hand',
  style: 'melee',
  head: YESTERDAYS_SELF,
  colours: robe({
    armour: 'white',
    garb: 'hourglass',
    trim: 'frost',
    hair: 'hairBlond',
    heapHead: 'hairBlond',
    skin: 'frost',
  }),
});
