/**
 * The Orc Warbands' fighters (spec 0117): green skin under dried-blood hide, heavy brows, pointed ears
 * and two tusks jutting up from the lower jaw. Each line grows wilder as it rises: more paint, bone
 * trophies, horns, and a crown of spikes for the Bloodking. Crude cleavers, jagged spears, great axes,
 * war wolves for the riders. The totems, at the end, are drawn by hand.
 */
import { anim, at, frame, part, tones } from '../build';
import { humanoid, type KitUnit } from '../kit/humanoid';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpriteRole } from '../types';

/** A grey war wolf, a brown one, and the Wolf Lord's black one. */
const WOLF = { coat: 'stone', mane: 'hairDark', wolf: true } as const;
const BROWN_WOLF = { coat: 'hairBrown', mane: 'hairDark', wolf: true } as const;
const DARK_WOLF = { coat: 'darkSteel', mane: 'night', wolf: true } as const;

/** Every orc: green skin, a dried-blood red hide. */
const orc = (c: Partial<KitUnit['colours']>): KitUnit['colours'] => ({
  armour: 'skinOrc',
  legs: 'leather',
  feet: 'leather',
  garb: 'orcHide',
  trim: 'orcHide',
  skin: 'skinOrc',
  hair: 'hairDark',
  heapHead: 'skinOrc',
  ...c,
});

// The Grunt line ---------------------------------------------------------------------------------

/** A shaved head under a black crest, a heavy brow, small tusks. */
const GRUNT = `
    .....hh......
    ....hhhh.....
    ....hhhh.....
    ..kkkhhkkkk..
    k.kllllllllk.
    kklmmmmmmmlk.
    .kllolllollll
    .kllllllllmll
    ..kllmmmmmll.
    ..kmWlllWmk..
    ...kkmmmmk...
  `;
/** A tall crest over a blood red headband, a scar over the eye, longer tusks. */
const RAVAGER = `
    ...hhhhh.....
    ..hhhhhhh....
    ...hhhhhh....
    ..eeeeeeeeee.
    k.ffffffffff.
    kklmmmmmmmlk.
    .kllomllollll
    .klllmllllmll
    ..kWlmmmmWll.
    ..kWWlllWWk..
    ...kkmmmmk...
  `;
/** A hide cap with two bone horns, red paint across the eyes, great tusks. */
const BLOODAXE = `
    z...........z
    zz.........zz
    .zz.eeeee.zz.
    ..zeffffffz..
    k.effffffffe.
    kkgggggggggg.
    .knnKnnnKnnll
    .kllllllllmll
    .kWlmmmmmWll.
    .kWWlllllWWk.
    ..kWkmmmkWk..
    ...kkkkkkk...
  `;

export const grunt = humanoid({
  unit: 'grunt',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: GRUNT,
  colours: orc({ legs: 'orcHide', trim: 'leather' }),
});

export const ravager = humanoid({
  unit: 'ravager',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  back: 'cape',
  style: 'melee',
  head: RAVAGER,
  colours: orc({ armour: 'leather', legs: 'umber', headwear: 'orcHide' }),
});

export const bloodaxe = humanoid({
  unit: 'bloodaxe',
  build: 'light',
  weapon: 'sword',
  offhand: 'sword',
  style: 'melee',
  head: BLOODAXE,
  colours: orc({
    armour: 'orcHide',
    garb: 'skinOrc',
    legs: 'darkSteel',
    headwear: 'orcHide',
    heapHead: 'orcHide',
  }),
});

// The Spear Chucker line -------------------------------------------------------------------------

/** Bald, a topknot tied with a bone, a notched ear. */
const SPEAR_CHUCKER = `
    ....hh.......
    ....zh.......
    ...hhh.......
    ..kkkkkkkk...
    k.kllllllkk..
    kklmmmmmmllk.
    .kllolllolll.
    .klllllllllll
    ..klmmmmmmll.
    ..kWlllllWk..
    ...kkmmmkk...
  `;
/** Shaggy black hair with a bone through it, red streaks down the cheeks. */
const SKULL_HURLER = `
    ...hhhhhh....
    ..hhhhhhhhi..
    .hhzzzzhhhhi.
    .hhhhhhhhhhi.
    hhhlllllllhh.
    khlmmmmmmmlk.
    .kllollloell.
    .khlelllleell
    .hklellllelll
    .h.kWmmmWll..
    ....kkmmmk...
  `;
/** A beast skull worn as a helm, its jaw over the brow, tusks below. */
const BONEBREAKER = `
    ..zzzzzzz....
    .zzzzzzzzzz..
    zzzoozzzzzzz.
    zzzoozzzzzoz.
    .zzzzzzzzzzzz
    k.z.z.z.z.z..
    kklllllllll..
    .kllKlllKllll
    .klllllllllll
    ..kWmmmmmWll.
    ..kWWlllWWk..
    ...kkmmmmk...
  `;

export const spearChucker = humanoid({
  unit: 'spear_chucker',
  build: 'light',
  weapon: 'spear',
  style: 'throw',
  head: SPEAR_CHUCKER,
  headAt: [1, 1],
  colours: orc({ armour: 'orcHide', legs: 'cloth', trim: 'leather' }),
});

export const skullHurler = humanoid({
  unit: 'skull_hurler',
  build: 'light',
  weapon: 'spear',
  style: 'throw',
  head: SKULL_HURLER,
  colours: orc({ armour: 'cloth', headwear: 'orcHide', heapHead: 'hairDark' }),
});

export const bonebreaker = humanoid({
  unit: 'bonebreaker',
  build: 'light',
  weapon: 'spear',
  back: 'cape',
  style: 'throw',
  head: BONEBREAKER,
  colours: orc({ armour: 'orcHide', garb: 'leather', heapHead: 'cloth' }),
});

// The Wolf Rider line ----------------------------------------------------------------------------

/** A red rag tied over the brow, a long black braid behind. */
const WOLF_RIDER = `
    ...eeeeee....
    ..effffffe...
    .hefffffffe..
    hhkkkkkkkkk..
    hkllmmmmmlk..
    h.klolllolll.
    h.kllllllllll
    h..klmmmmmll.
    i..kWlllWlk..
    i...kkmmmk...
  `;
/** A hide hood with two wolf ears, the face in its shadow. */
const PACK_RIDER = `
    .e......e....
    .ef....ef....
    .effeeeffe...
    effffffffffe.
    effgggggggfe.
    efkmmmmmmmlk.
    efklKlllKllll
    efklllllllmll
    .eklmmmmmmll.
    .ekWlllllWk..
    ..eekmmmkk...
  `;
/** A wolf's skull over a black mane, its fangs over the brow; burning eyes. */
const WOLF_LORD = `
    ..z.....z....
    .zz....zz....
    .zzzzzzzzzz..
    hzzozzzzzzzz.
    hzzzzzzzzzzzz
    hhzWzWzWzzzz.
    hkkmmmmmmmlk.
    h.klKlllKllll
    hhkllllllllll
    hh.kWmmmmWll.
    h..kWWlllWWk.
    ....kkmmmk...
  `;

export const wolfRider = humanoid({
  unit: 'wolf_rider',
  build: 'light',
  weapon: 'sword',
  style: 'melee',
  mount: WOLF,
  head: WOLF_RIDER,
  colours: orc({ armour: 'leather', headwear: 'orcHide' }),
});

export const packRider = humanoid({
  unit: 'pack_rider',
  build: 'light',
  weapon: 'sword',
  back: 'cape',
  style: 'melee',
  mount: BROWN_WOLF,
  head: PACK_RIDER,
  colours: orc({
    armour: 'orcHide',
    garb: 'leather',
    legs: 'orcHide',
    headwear: 'orcHide',
    heapHead: 'orcHide',
  }),
});

export const wolfLord = humanoid({
  unit: 'wolf_lord',
  build: 'light',
  weapon: 'sword',
  back: 'cape',
  style: 'melee',
  mount: DARK_WOLF,
  head: WOLF_LORD,
  colours: orc({ armour: 'orcHide', garb: 'leather', heapHead: 'cloth' }),
});

// The Blood Shaman line --------------------------------------------------------------------------

/** Bald and wrinkled, a red hand painted over the face, a bone through the nose. */
const BLOOD_SHAMAN = `
    ...kkkkkk....
    ..kllllllk...
    k.klllllllk..
    kklmmmmmmmlk.
    .kleoleeolll.
    .kleeeeeeelzz
    .kllleeelllm.
    ..kWmmmmmWl..
    ...kkmmmmk...
    ....iiiii....
  `;
/** A bird skull mask over the eyes, black feathers in the hair. */
const SKULL_SEER = `
    ..j.j.j......
    .hjhjhjh.....
    .hhhhhhhhh...
    hhzzzzzzzzz..
    hzzozzzzozzzz
    hzzzzzzzzzzzz
    hhzzzzzzzzzz.
    h.kllllllmll.
    h.kWmmmmWll..
    ...kkmmmmk...
  `;
/** Antlers of bone over long grey hair, eyes alight with the spirits. */
const SPIRIT_CALLER = `
    z.z.....z.z..
    .zz.....zz...
    ..zz...zz....
    ...zhhhz.....
    ..hhhhhhhh...
    .hhkkkkkkkk..
    hhklmmmmmmlk.
    hhkleKlleKll.
    hh.klllllllll
    hh.klmmmmmll.
    hh.kWlllllWk.
    h...kkmmmk...
  `;

export const bloodShaman = humanoid({
  unit: 'blood_shaman',
  build: 'light',
  weapon: 'staff',
  style: 'spell',
  head: BLOOD_SHAMAN,
  // Hunched over the staff.
  headAt: [1, 2],
  colours: orc({ legs: 'umber', headwear: 'orcHide' }),
});

export const skullSeer = humanoid({
  unit: 'skull_seer',
  build: 'robe',
  weapon: 'staff',
  style: 'spell',
  head: SKULL_SEER,
  headAt: [1, 1],
  colours: orc({ armour: 'orcHide', legs: 'cloth', garb: 'cloth', heapHead: 'cloth' }),
});

export const spiritCaller = humanoid({
  unit: 'spirit_caller',
  build: 'robe',
  weapon: 'staff',
  back: 'cape',
  style: 'spell',
  head: SPIRIT_CALLER,
  headAt: [1, 1],
  colours: orc({
    armour: 'orcHide',
    legs: 'orcHide',
    garb: 'stone',
    hair: 'hairGrey',
    headwear: 'orcHide',
    heapHead: 'hairGrey',
    eyes: 'magic',
  }),
});

// The Pit Brute line -----------------------------------------------------------------------------

/** A small shaved head under a rag of the side's cloth, an underbite of long tusks. */
const PIT_BRUTE = `
    ...kkkkkk....
    ..kllllllkk..
    UTTTTUUUUUVk.
    kUklmmmmmmlk.
    .klloolloolk.
    .kllllllllll.
    .klllllllllll
    .kWlmmmmmWll.
    .kWWllllWWlk.
    ..kWWmmmWWk..
    ...kkkkkkk...
  `;
/** A greasy topknot tied with the side's cloth, a double chin and a gold ring through the nose. */
const GOREBELLY = `
    .....hhh.....
    ....hhhhh....
    ....TUUUV....
    ...kkkkkkkk..
    k.kllllllllk.
    kklmmmmmmmlk.
    .kllolllolll.
    .kllllllllllY
    .klWmmmmmWlY.
    .kkWWlllWWlk.
    .kkllllllllk.
    ..kmmmmmmmk..
    ...kkkkkkk...
  `;
/** A dark iron cap studded with spikes over a band of the side's cloth, tusks like a boar's. */
const MOUNTAINHIDE = `
    ..e..e..e....
    ..ef.ef.ef...
    .efffffffffe.
    effffffffffe.
    gggggggggggg.
    TUUUUUUUUUV..
    k.kmmmmmmmlk.
    kklloomllooll
    .kllllmllllll
    .kWlmmmmmWll.
    .kWWllllWWlk.
    .kWWkmmmWWk..
    ..kkkkkkkk...
  `;

export const pitBrute = humanoid({
  unit: 'pit_brute',
  build: 'plate',
  weapon: 'axe2h',
  style: 'melee',
  head: PIT_BRUTE,
  colours: orc({ legs: 'orcHide' }),
});

export const gorebelly = humanoid({
  unit: 'gorebelly',
  build: 'plate',
  weapon: 'axe2h',
  style: 'melee',
  head: GOREBELLY,
  colours: orc({ armour: 'leather', legs: 'umber', trim: 'orcHide' }),
});

export const mountainhide = humanoid({
  unit: 'mountainhide',
  build: 'plate',
  weapon: 'axe2h',
  style: 'melee',
  head: MOUNTAINHIDE,
  colours: orc({ armour: 'stone', legs: 'orcHide', headwear: 'darkSteel', heapHead: 'darkSteel' }),
});

// The Chieftain line -----------------------------------------------------------------------------

/** Long black war braids, a hide band with a bone in it, a jutting jaw. */
const CHIEFTAIN = `
    ...hhhhhh....
    ..hhhhhhhh...
    .heeeeeeeez..
    hhffffffffz..
    hhkmmmmmmmlk.
    hhkloollooll.
    hhkllllllllll
    hh.klmmmmmll.
    hi.kWlllllWk.
    i..kWWmmmWWk.
    i...kkkkkk...
  `;
/** A horned iron helm, its cheek guards down to the tusks. */
const WARLORD = `
    zz.........zz
    .zz.......zz.
    ..zzeeeeeezz.
    ...effffffe..
    hheffffffffe.
    hheggggggggge.
    hhekKllllKlll
    hhekllllllmll
    h.ekWmmmmmWl.
    h..kWWlllWWk.
    ....kkkkkkk..
  `;
/** A crown of gold spikes and skulls between great horns, the eyes burning. */
const BLOODKING = `
    zz..Y.Y.Y..zz
    .zzYYZYZYYzz.
    ..zYzYzYzYz..
    ..zZZZZZZZz..
    hhhkkkkkkkk..
    hhkmmmmmmmlk.
    hhklKKllKKll.
    hhkllllllllll
    hh.klmmmmmll.
    hh.kWlllllWk.
    hh.kWWmmmWWk.
    h...kkkkkk...
  `;

export const chieftain = humanoid({
  unit: 'chieftain',
  build: 'plate',
  weapon: 'spear',
  offhand: 'shield_round',
  back: 'cape',
  style: 'melee',
  head: CHIEFTAIN,
  colours: orc({ legs: 'orcHide', headwear: 'orcHide', heapHead: 'hairDark' }),
});

export const warlord = humanoid({
  unit: 'warlord',
  build: 'plate',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: WARLORD,
  colours: orc({
    armour: 'orcHide',
    garb: 'leather',
    legs: 'darkSteel',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  }),
});

export const bloodking = humanoid({
  unit: 'bloodking',
  build: 'plate',
  weapon: 'axe2h',
  back: 'cape',
  style: 'melee',
  head: BLOODKING,
  colours: orc({ armour: 'gold', legs: 'leather', heapHead: 'gold', eyes: 'ember' }),
});

// The totems (hand drawn) ------------------------------------------------------------------------

/**
 * Summoned by the Blood Shaman line: carved wooden poles daubed in red, a skull on top. The Skull Totem
 * stands taller, a horned skull over a crossbar of hanging skulls. They never move or strike: every
 * animation is the pole standing, the skull's eyes flaring red.
 *
 * Wood in a b c (light to dark), bone in u v w, red paint in r s, a rag in the team colour T U, the eye
 * sockets in g (dark, or burning when the totem acts), carved hollows in q.
 */
const BLOOD_TOTEM = `
    .....uuuuuu.....
    ....uuvvvvvu....
    ...uuggvvggvu...
    ...uvggvvggvw...
    ...uvvvvqvvvw...
    ....vvvqqqvvw...
    ....wvuvuvuw....
    .....wvwvww.....
    ....aabbbbbc....
    ...rrrrrrrrss...
    ...rsrsrsrsrs...
    ....abbbbbbc....
    ....abqbbqbc....
    ....abqbbqbc....
    ....abbbbbbc....
    ...aabbbqbbcc...
    ...abbbbbbbbc...
    ....aqqqqqqc....
    ....aqWqqWqc....
    ....abbbbbbc....
    ...TTTTTTTTUU...
    ...TUUUUUUUUU...
    ..TTabbbbbbc....
    .TUUabbbbbbc....
    ..TUabbbbbbc....
    ..TUarbrbbbc....
    ...UarrrbbbcT...
    ....abrbbbbcUT..
    ....abbbbbbc.U..
    ....abbbbrbc....
    ....abbbrrrc....
    ....abbbbrbc....
    ....abbbbbbc....
    ....abbbbbbc....
    ...rrrrrrrrss...
    ....abbbbbbc....
    ....abbbbbbc....
    ...aabbbbbbcc...
    ..aabbbbbbbbcc..
    .abbbbbbbbbbbcc.
    .cccccccccccccc.
  `;

const SKULL_TOTEM = `
    uu................uu
    uvu..............uvu
    .uvu............uvw.
    .uvvu..........uvvw.
    ..uvvuu......uuvvw..
    ...wvvvuuuuuuvvvw...
    ....wvvvvvvvvvvw....
    ....uvggvvvvggvw....
    ....uvgggvvgggvw....
    ....uvvvvqqvvvvw....
    .....vvvqqqqvvw.....
    .....wvuvuvuvuw.....
    ......wvwvwvwvw.....
    ......aabbbbbcc.....
    .....rrrrrrrrrss....
    .aaaaaabbbbbbbccccc.
    .bbbbbbbbbbbbbbbbcc.
    .cccccabbbbbbcccccc.
    ..v...abqbbqbc...v..
    .uvv..abqbbqbc..uvv.
    .uggw.abbbbbbc.uggw.
    .vvvw.abbbqbbc.vvvw.
    ..vw..abbbbbbc..vw..
    ......aqqqqqqc......
    ......aqWqWqqc......
    ......abbbbbbc......
    .....TTTTTTTTUU.....
    .....TUUUUUUUUU.....
    ....TTabbbbbbc......
    ...TUUabrbrbbc......
    ....TUarrrrbbc......
    ....TUabrbrbbcT.....
    .....UabbbbbbcUT....
    ......abbbbbbc.U....
    ......abbbbbbc......
    .....aabbbqbbcc.....
    .....abbbqqqbbc.....
    .....abbbbqbbbc.....
    ......abbbbbbc......
    .....rrrrrrrrss.....
    ......abbbbbbc......
    ......abrbbbbc......
    ......arrrbbbc......
    ......abrbbbbc......
    ......abbbbbbc......
    .....rrrrrrrrss.....
    ......abbbbbbc......
    ......abbbbbbc......
    .....aabbbbbbcc.....
    ....aabbbbbbbbcc....
    ...aabbbbbbbbbbcc...
    ..abbbbbbbbbbbbbcc..
    ..cccccccccccccccc..
  `;

const rows = (block: string): string[] =>
  block
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

function totem(unit: string, block: string): SpriteDef {
  const r = rows(block);
  const w = r[0]?.length ?? 0;
  const h = r.length;
  const dark = part(`${unit}_dark`, block.replace(/g/g, 'q'));
  const lit = part(`${unit}_lit`, block.replace(/g/g, 'e'));
  const f = (lit_: boolean, dx = 0, hold = 1, flash = false): SpriteFrame =>
    frame([at(lit_ ? lit.id : dark.id, 3 + dx, 3)], hold, flash);
  const flare = (contact: boolean): SpriteAnim =>
    anim(
      [f(false), f(false, 0, 2), f(true), f(true, 0, 3), f(true), f(false, 0, 2)],
      false,
      contact ? 3 : undefined,
    );
  const anims: Record<SpriteRole, SpriteAnim> = {
    idle: anim(
      [f(false, 0, 6), f(false, 0, 4), f(true), f(false, 0, 6), f(false, 0, 3), f(true, 0, 2)],
      true,
    ),
    run: anim(
      [f(false, 0, 3), f(false, 0, 3), f(false, 0, 3), f(true), f(false, 0, 3), f(false, 0, 3)],
      true,
    ),
    attack: flare(true),
    cast: flare(true),
    hit: anim([f(true, -1, 1, true), f(true, 1), f(false, -1), f(false, 1), f(false), f(false)], false),
    guard: flare(false),
    death: anim(
      [f(true, 1), f(true, -1), f(false, 1), f(false, -1, 2), f(false, 0, 4), f(false, 0, 6)],
      false,
    ),
    dodge: flare(false),
    victory: anim([f(true), f(true, 0, 2), f(false), f(true, 0, 2), f(false), f(true, 0, 3)], false),
    stunned: anim(
      [f(false, 0, 4), f(false, 1, 2), f(false, 0, 4), f(false, -1, 2), f(false, 0, 4), f(false)],
      true,
    ),
  };
  return {
    unit,
    keys: {
      ...tones('wood', 'abc'),
      ...tones('cloth', 'uvw'),
      r: { ramp: 'orcHide', tone: 1 },
      s: { ramp: 'orcHide', tone: 2 },
      q: { ramp: 'outline', tone: 0 },
      e: { ramp: 'ember', tone: 1 },
      W: { ramp: 'cloth', tone: 0 },
      T: { ramp: 'team', tone: 1 },
      U: { ramp: 'team', tone: 2 },
    },
    parts: [dark, lit],
    size: { w: w + 6, h: h + 6 },
    anchor: { x: Math.floor(w / 2) + 3, y: h + 4 },
    anims,
  };
}

export const bloodTotem = totem('blood_totem', BLOOD_TOTEM);
export const skullTotem = totem('skull_totem', SKULL_TOTEM);
