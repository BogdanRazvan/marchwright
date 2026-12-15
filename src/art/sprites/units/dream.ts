/**
 * The Dreamwalkers (spec 0126): dusk mauve robes, moon-pale lilac at the trim. Each line grows
 * stranger as it rises: a circlet or a hood at 2 stars, a halo, horns or a crown at 3. The Sleepers sing with
 * their eyes half shut; the Dream Knights stand awake in violet plate; the Nightmares are grey and wild-haired;
 * the shepherds wear their flock's wool; the Sandmen are old and bearded; the Insomniacs stare with wide eyes.
 *
 * Heads: skin k l m, hair h i j, headwear e f g n (the ramp set), glowing eyes K O, the outline o.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';

/** Every member: a dusk mauve robe, moon-pale trim, the line's own touches on top. */
const robe = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'dream',
  legs: 'dream',
  feet: 'leather',
  garb: 'dream',
  trim: 'dreamMoon',
  skin: 'skinLight',
  hair: 'hairDark',
  heapHead: 'hairDark',
  eyes: 'dreamMoon',
  ...c,
});

// --- The Sleeper line: a singer with heavy eyelids, a staff with a moon on top ------------------------------

/** Long dark hair, eyes half shut. */
const SLEEPER = `
    ...hhhhhhh...
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..hkmmllmmkh.
    ..hkllllllkh.
    ..hhkllmllhh.
    ..hh.kkkk.hh.
    ..h.......h..
  `;
/** A pale circlet, the eyes open now and glowing. */
const LUCID = `
    ..nnnnnnnnn..
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..hkKllllKkh.
    ..hkllllllkh.
    ..hhkllmllhh.
    ..hh.kkkk.hh.
    ..hh......hh.
  `;
/** A halo of sleep rose, white hair in a bun. */
const ONEIROMANCER = `
    ...eeeeeee...
    ..e.......e..
    ...hhhhhhh...
    ..hkllllllkh.
    ..hkKllllKkh.
    ..hkllllllkh.
    ...kkllmlkk..
    ....kkkkk....
  `;

export const sleeper = humanoid({
  unit: 'sleeper',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: SLEEPER,
  colours: robe({}),
});

export const lucid = humanoid({
  unit: 'lucid',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: LUCID,
  colours: robe({ headwear: 'white', heapHead: 'white', hair: 'hairBlond', garb: 'dreamMoon' }),
});

export const oneiromancer = humanoid({
  unit: 'oneiromancer',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: ONEIROMANCER,
  colours: robe({ headwear: 'dreamMoon', hair: 'white', heapHead: 'white', armour: 'white' }),
});

// --- The Dream Knight line: violet plate, never asleep --------------------------------------------------

/** A mail coif, dark rings under wide eyes. */
const DREAM_KNIGHT = `
    ...eeeeeee...
    ..eeffffffe..
    ..efkllllkfe.
    ..fkKllllKkf.
    ..fkmmllmmkf.
    ..fkllllllkf.
    ...fkkmmkkf..
    ....fffff....
  `;
/** A great helm with eye slits that glow, a crest of rose. */
const SOMNAMBULIST = `
    ......G......
    ....eeGee....
    ..eeeeeeeee..
    ..efffffffe..
    ..eKKfffKKe..
    ..efffffffe..
    ..efgggggfe..
    ...eeeeeee...
  `;
/** A rose crown on white hair, a full white beard, burning eyes. */
const WAKING_LORD = `
    ..e.e.e.e.e..
    ..eeeeeeeee..
    ..hhhhhhhhh..
    ..kllllllllk.
    ..klOllllOlk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
  `;

export const dreamKnight = humanoid({
  unit: 'dream_knight',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  style: 'melee',
  head: DREAM_KNIGHT,
  colours: robe({ headwear: 'white', heapHead: 'white', garb: 'dreamMoon' }),
});

export const somnambulist = humanoid({
  unit: 'somnambulist',
  build: 'plate',
  weapon: 'sword',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: SOMNAMBULIST,
  colours: robe({ headwear: 'dream', heapHead: 'dream', garb: 'white' }),
});

export const wakingLord = humanoid({
  unit: 'waking_lord',
  build: 'plate',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: WAKING_LORD,
  colours: robe({ headwear: 'dreamMoon', hair: 'white', heapHead: 'white', armour: 'white', garb: 'dream' }),
});

// --- The Nightmare line: grey, wild and hunched, two blades ---------------------------------------------

/** Wild black hair, a sharp grey face, glowing eyes. */
const NIGHTMARE = `
    .h.hhhhhhh.h.
    ..hhhhhhhhh..
    .hhkllllllkhh
    ..hkOllllOkh.
    ..hkllllllkh.
    ...kllmmllk..
    .h..kkmmkk..h
    ....h....h...
  `;
/** Pointed ears, white hair that stands on end, hollow eyes. */
const NIGHT_HAG = `
    h.hhhhhhhhh.h
    .hhhhhhhhhhh.
    .khkllllllkhk
    .khkOllllOkhk
    ..hkllllllkh.
    ...kllmmllk..
    ....kkmmkk...
    ....h....h...
  `;
/** Rose horns, a black mane down the back. */
const MARE_QUEEN = `
    .e.........e.
    .ee.......ee.
    ..eehhhhhee..
    ..hhhhhhhhhh.
    ..hkllllllkh.
    ..hkOllllOkh.
    ..hkllllllkh.
    ..hhkllmllhh.
    ..hhhkkkkhhh.
  `;

export const nightmare = humanoid({
  unit: 'nightmare',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: NIGHTMARE,
  colours: robe({ skin: 'stone', hair: 'hairDark', eyes: 'dreamMoon' }),
});

export const nightHag = humanoid({
  unit: 'night_hag',
  build: 'robe',
  weapon: 'sword',
  offhand: 'sword',
  back: 'cape',
  style: 'melee',
  head: NIGHT_HAG,
  colours: robe({ skin: 'stone', hair: 'white', heapHead: 'white', garb: 'dreamMoon', eyes: 'frost' }),
});

export const mareQueen = humanoid({
  unit: 'mare_queen',
  build: 'light',
  weapon: 'gsword',
  back: 'cape',
  style: 'melee',
  head: MARE_QUEEN,
  colours: robe({ skin: 'stone', headwear: 'dreamMoon', hair: 'hairDark', armour: 'dreamMoon' }),
});

// --- The Counting Sheep line: a shepherd's crook, then the flock's own wool -----------------------------

/** A wide-brimmed hat, a round young face with freckles. */
const COUNTING_SHEEP = `
    ....eeeee....
    ...efffffe...
    .eeeeeeeeeee.
    ..kllllllllk.
    ..klKllllKlk.
    ..kllmllmllk.
    ...kllmmllk..
    ....kkkkk....
  `;
/** Curled ram horns over white wool. */
const RAM_OF_DREAMS = `
    .ee.......ee.
    e..e.hhh.e..e
    e..ehhhhhe..e
    .eehkllllkhee
    ...kKllllKk..
    ...kllllllk..
    ....kllmlk...
    .....kkkk....
  `;
/** Golden horns and a golden fleece mane. */
const GOLDEN_FLEECE = `
    .nn.......nn.
    n..n.hhh.n..n
    n..nhhhhhn..n
    .nnhkllllkhnn
    .hhkOllllOkh.
    .hhkllllllkh.
    .hhhkllmlkhh.
    ..hhhkkkkhh..
  `;

export const countingSheep = humanoid({
  unit: 'counting_sheep',
  build: 'light',
  weapon: 'staff',
  style: 'spell',
  head: COUNTING_SHEEP,
  colours: robe({ headwear: 'dream', heapHead: 'dream', hair: 'hairBlond', garb: 'linen' }),
});

export const ramOfDreams = humanoid({
  unit: 'ram_of_dreams',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: RAM_OF_DREAMS,
  colours: robe({ headwear: 'white', heapHead: 'white', hair: 'white', garb: 'white' }),
});

export const goldenFleece = humanoid({
  unit: 'golden_fleece',
  build: 'robe',
  weapon: 'sword',
  back: 'cape',
  style: 'spell',
  head: GOLDEN_FLEECE,
  colours: robe({
    headwear: 'gold',
    heapHead: 'gold',
    hair: 'gold',
    armour: 'gold',
    garb: 'dream',
    trim: 'dreamMoon',
  }),
});

// --- The Sandman line: an old man with a pointed cap, sand cast from the bare hand -------------------------

/** A tall pointed cap, slit eyes, a long white beard. */
const SANDMAN = `
    ......e......
    .....eef.....
    ....eefff....
    ...eeeffff...
    ..kllllllllk.
    ..kmmllllmmk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
  `;
/** A deep hood, a forked beard. */
const DUSTMAN = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    ..efkllllkfe.
    ..fkmmllmmkf.
    ..fkhhllhhkf.
    ..fhhhmmhhhf.
    ...hhh..hhh..
    ...hh....hh..
  `;
/** A crown of pale points, a long beard down to the chest. */
const THE_SANDMAN = `
    ..n.n.n.n.n..
    ..nnnnnnnnn..
    ..kllllllllk.
    ..klOllllOlk.
    ..khhllllhhk.
    ..hhhhmmhhhh.
    ...hhhhhhhh..
    ....hhhhhh...
    .....hhhh....
  `;

export const sandman = humanoid({
  unit: 'sandman',
  build: 'robe',
  weapon: 'hand',
  style: 'spell',
  head: SANDMAN,
  colours: robe({ headwear: 'dream', heapHead: 'dream', hair: 'white', garb: 'dreamMoon' }),
});

export const dustman = humanoid({
  unit: 'dustman',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: DUSTMAN,
  colours: robe({
    headwear: 'dreamMoon',
    heapHead: 'dreamMoon',
    hair: 'hairGrey',
    armour: 'dreamMoon',
    garb: 'dream',
  }),
});

export const theSandman = humanoid({
  unit: 'the_sandman',
  build: 'robe',
  weapon: 'hand',
  back: 'cape',
  style: 'spell',
  head: THE_SANDMAN,
  colours: robe({ headwear: 'white', heapHead: 'white', hair: 'white', garb: 'white' }),
});

// --- The Insomniac line: wide red-rimmed eyes, a bow with no quiver ---------------------------------------

/** Wild hair, wide staring eyes with dark rings. */
const INSOMNIAC = `
    ..h.hhhhh.h..
    ..hhhhhhhhh..
    ..hkllllllkh.
    ..kmOOllOOmk.
    ..kmmllllmmk.
    ..kllllllllk.
    ...klmmmmlk..
    ....kkkkk....
  `;
/** A cowl, a goatee, the eyes still wide. */
const WATCHER = `
    ....eeeee....
    ...efffffe...
    ..effffffffe.
    ..efkllllkfe.
    ..fkOOllOOkf.
    ..fkmmllmmkf.
    ..fkllhhllkf.
    ...f.hhhh.f..
  `;
/** A circlet with an open eye, long pale hair, eyes that burn. */
const THE_UNSLEEPING = `
    ......n......
    ..nnnnOnnnn..
    ..hhhhhhhhh..
    .hhkllllllkhh
    .hhkOOllOOkhh
    .hhkllllllkhh
    .hh.kllhlk.hh
    .h...khhk...h
  `;

export const insomniac = humanoid({
  unit: 'insomniac',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 30,
  head: INSOMNIAC,
  colours: robe({ hair: 'hairBrown', heapHead: 'hairBrown', eyes: 'ember' }),
});

export const watcher = humanoid({
  unit: 'watcher',
  build: 'light',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  bowLength: 34,
  head: WATCHER,
  colours: robe({
    headwear: 'dream',
    heapHead: 'dream',
    hair: 'hairBrown',
    garb: 'dreamMoon',
    eyes: 'ember',
  }),
});

export const theUnsleeping = humanoid({
  unit: 'the_unsleeping',
  build: 'robe',
  weapon: 'bow',
  back: 'cape',
  style: 'shoot',
  bowLength: 38,
  head: THE_UNSLEEPING,
  colours: robe({ headwear: 'gold', heapHead: 'white', hair: 'white', armour: 'white', eyes: 'frost' }),
});

// --- The dream sheep: a woolly head on a soft body ------------------------------------------------------

/** A sheep's face in a cloud of wool, floppy ears. */
const DREAM_SHEEP = `
    ..h.hhhhh.h..
    ...hhhhhhh...
    ..hhhhhhhhh..
    .hhhkkkkkhhh.
    kkhkKkkkKkhkk
    ...kkkkkkk...
    ....kkmkk....
    .....kkk.....
  `;

export const dreamSheep = humanoid({
  unit: 'dream_sheep',
  build: 'robe',
  weapon: 'hand',
  style: 'melee',
  head: DREAM_SHEEP,
  colours: robe({
    skin: 'dream',
    hair: 'white',
    heapHead: 'white',
    armour: 'white',
    garb: 'white',
    legs: 'dream',
    eyes: 'dreamMoon',
  }),
});
