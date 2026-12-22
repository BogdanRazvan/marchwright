/**
 * The elves' 2 and 3 star people: every one keeps its line's face, weapon and leaf green, and grows
 * into capes, gold and crowns.
 */
import { humanoid } from '../kit/humanoid';

/** Swiftbow's second star: a braid, a white feather, linen over leaf green. */
export const galebow = humanoid({
  unit: 'galebow',
  build: 'light',
  weapon: 'bow',
  offhand: 'shield_round',
  style: 'shoot',
  bowLength: 36,
  back: 'cape',
  head: `
    .Wz............
    .WWz...........
    ..WWz.hhhhh....
    ...Whhhhhhhhh..
    kk.hhhhhhhhhhh.
    .kkkheeeeeeeee.
    ..klkkikllllll.
    ...klkkllmmll..
    ....kkkllllolol
    ....hkkllllllll
    ...hhikllllll..
    ..hhi.kllmml...
    ..hi...kllll...
    ..YY...........
    ..hi...........
  `,
  headAt: [-2, 1],
  colours: {
    armour: 'linen',
    legs: 'sylvan',
    feet: 'leather',
    garb: 'sylvan',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'sylvan',
    heapHead: 'hairBlond',
  },
});

/** Swiftbow's third star: a gold crown, long hair, a great gold bow. */
export const stormbow = humanoid({
  unit: 'stormbow',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 41,
  back: 'cape',
  head: `
    ....Y..Y..Y....
    ....YY.YY.YY...
    ....YZYYZYYZY..
    kk.hYYYYYYYYYY.
    .kkkhhhhhhhhhh.
    ..klkkhhllllll.
    h..klkkllmmll..
    hh..kkkllllolol
    hhhhhkkllllllll
    .hhhhikllllll..
    hhhhhikllmml...
    .hhhhi.kllll...
    hhh.hi.........
    .hh............
  `,
  headAt: [-2, 1],
  colours: {
    armour: 'gold',
    legs: 'sylvan',
    feet: 'umber',
    garb: 'sylvan',
    trim: 'linen',
    skin: 'skinLight',
    hair: 'hairBlond',
    headwear: 'gold',
    heapHead: 'gold',
  },
});

/** Stalker's second star: a leaf green hood over the mask. */
export const manhunter = humanoid({
  unit: 'manhunter',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 40,
  back: 'cape',
  head: `
    ....eeeee......
    ..eeeefffff....
    .eeeffffffff...
    .eeffffffffff..
    .eefffgggggggg.
    eeffggolloollo.
    eeffggllmmllmm.
    eefffghhhhhhhh.
    .eeffghhhiiii..
    .eefffghiii....
    ..eefffgg......
    ...eeff........
  `,
  headAt: [-2, 1],
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'hairDark',
    garb: 'sylvan',
    trim: 'leather',
    skin: 'skinLight',
    hair: 'hairDark',
    headwear: 'sylvan',
    heapHead: 'sylvan',
  },
});

/** Stalker's third star: a pale bone mask under a linen hood, white hair down the chest. */
export const paleHunter = humanoid({
  unit: 'pale_hunter',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 41,
  back: 'cape',
  head: `
    .....eeee......
    ...eeeeffff....
    ..eeeffffffff..
    .eeefffffffffg.
    .eefffggggggggg
    .eeffgzzzzzzzz.
    eeeffgzzoozzoo.
    eeffggzzzzzzzz.
    eeffhhzzzozz...
    eeffhhhzzzzz...
    .effhhh.zzz....
    .efhhhh........
    ...hhh.........
    ...hh..........
  `,
  headAt: [-2, 1],
  colours: {
    armour: 'linen',
    legs: 'hairDark',
    feet: 'hairDark',
    garb: 'sylvan',
    trim: 'sylvan',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'linen',
    heapHead: 'linen',
  },
});

/** Thornweaver's second star: wild hair in a crown of briars. */
export const briarmage = humanoid({
  unit: 'briarmage',
  build: 'robe',
  weapon: 'staff',
  offhand: 'book',
  style: 'spell',
  back: 'cape',
  head: `
    .e.....e....e..
    ..e.e..ee..e...
    h.eeefeefeee.e.
    hhffffeffffffe.
    .hhhhfhhhfhhhh.
    hhkkhhhhhhhhhh.
    .hhkkkikllllll.
    hhhklkkllmmll..
    .hh.kkkllllKlK.
    hhhihkkllllllll
    .hhhhikllllll..
    hhhihikllmml...
    .hhhhi.kllll...
    hh.hhi.........
    .h..h..........
  `,
  headAt: [-2, 1],
  colours: {
    armour: 'umber',
    legs: 'umber',
    feet: 'leather',
    garb: 'sylvan',
    trim: 'linen',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'moss',
    heapHead: 'hairBrown',
    eyes: 'sylvan',
  },
});

/** Thornweaver's third star: a tall crown of gold thorns over a grey beard. */
export const thornking = humanoid({
  unit: 'thornking',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  back: 'cape',
  head: `
    ..Y...Y...Y...Y
    ..YY..YY..YY..Y
    ...YZ.YZY.YZYY.
    ...YYZYYYZYYYY.
    kk.YZYYYZYYYZY.
    .kkkhhhhhhhhhh.
    ..klkkhhllllll.
    h..klkkllmmll..
    hh.hkkkllllKlK.
    hhhhhkkllllllll
    .hhhhhkllhhhhh.
    hhhhhihhhhhhhh.
    .hhhhihhhhhhh..
    ..hh..ihhhhhh..
    .......ihhhh...
    ........hhh....
  `,
  headAt: [-2, 4],
  colours: {
    armour: 'sylvan',
    legs: 'umber',
    feet: 'umber',
    garb: 'moss',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'gold',
    eyes: 'sylvan',
  },
});

/** Bladedancer's second star: a long silver braid, linen and gold. */
export const swordsinger = humanoid({
  unit: 'swordsinger',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  back: 'cape',
  head: `
    ......hhhhh....
    ....hhhhhhhhh..
    ...hhhhhhhhhhi.
    kkhYYYYYYYYYYY.
    .kkkiihklllhll.
    hhklkkihllllll.
    hhhklkkkllmmll.
    .hi.kkkllllolol
    hhi.hkkllllllll
    .hh..kllllll...
    hhi..kkllmml...
    .hh....kllll...
    .YY............
    hhi............
    .hi............
    .h.............
  `,
  headAt: [-2, 3],
  colours: {
    armour: 'linen',
    legs: 'sylvan',
    feet: 'leather',
    garb: 'sylvan',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'gold',
    heapHead: 'hairGrey',
  },
});

/** Bladedancer's third star: white hair, a moon pale crown, gold plates and two long swords. */
export const moonblade = humanoid({
  unit: 'moonblade',
  build: 'light',
  weapon: 'gsword',
  offhand: 'sword',
  style: 'melee',
  back: 'cape',
  head: `
    ........E......
    ......E.a.E....
    ....E.aEaEa.E..
    ...hEaaaaaaaEh.
    kkhEEaEEaEEaEE.
    .kkkhhhllllhll.
    hhklkkhhllllll.
    hhhklkkkllmmll.
    hhhhkkkllllFlF.
    hhhhhkkllllllll
    .hhhhhkllllll..
    hhhhhhkkllmml..
    .hhhhh..kllll..
    hhhhh..........
    .hhhh..........
    ..hh...........
  `,
  headAt: [-2, 3],
  colours: {
    armour: 'sylvan',
    legs: 'linen',
    feet: 'umber',
    garb: 'trimMages',
    trim: 'magic',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'magic',
    heapHead: 'hairGrey',
  },
});

/** Boarcaller's second star: loose auburn hair under a leaf green band, a tusk necklace. */
export const beastcaller = humanoid({
  unit: 'beastcaller',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 40,
  head: `
    ...hh.hhhh.h...
    ..hhhhhhhhhhh..
    .hhhhhhhhhhhhh.
    kkheeeeeeeeeeee
    .kkkffffffffff.
    hhklkkihllllll.
    hhhklkkkllmmll.
    hhhhkkkllllolol
    hhhihkkllllllll
    hhhhhkllllll...
    hhihhkkllmml...
    .hhhh..kllll...
    hhhh...........
    .hz..N....N....
    .h...zNzNzN....
    .......z.z.....
  `,
  headAt: [-2, 3],
  colours: {
    armour: 'sylvan',
    legs: 'cloth',
    feet: 'leather',
    garb: 'moss',
    trim: 'linen',
    skin: 'skinLight',
    hair: 'rust',
    headwear: 'sylvan',
    heapHead: 'rust',
  },
});

/** Boarcaller's third star: a crown of antlers and a full auburn beard. */
export const lordOfTheHunt = humanoid({
  unit: 'lord_of_the_hunt',
  build: 'light',
  weapon: 'bow',
  style: 'shoot',
  bowLength: 41,
  back: 'cape',
  head: `
    z..z.......z..z
    z.zz.z...z.zz.z
    zzz.zz...zz.zzz
    .zz.z.....z.zz.
    ..zzz.....zzz..
    ...zzYYYYYzz...
    kkhhYYYYYYYYhh.
    .kkkhhhhhhhhhh.
    hhklkkihllllll.
    hhhklkkkllmmll.
    hhhhkkkllllolol
    hhhhhkkllllllll
    hhihhhkkhhhhhh.
    hhhhhhhhhhhhhh.
    .hhh.ihhhhhhh..
    .hh...ihhhhh...
    .......ihhh....
  `,
  headAt: [-2, 4],
  colours: {
    armour: 'sylvan',
    legs: 'umber',
    feet: 'umber',
    garb: 'umber',
    trim: 'gold',
    skin: 'skinLight',
    hair: 'rust',
    headwear: 'linen',
    heapHead: 'rust',
  },
});
