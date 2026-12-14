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
import { part, scale2x } from '../build';
import type { SpriteDef, SpritePart } from '../types';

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
//
// Each line turns into a wolf of its own, and the wolf grows with the stars. Heads face right: `k l m` are
// the face fur (the coat), `h i j` the mane, `e f g` a hood, hat or crown, `K O` the glowing eyes under a
// scowling brow, `W` fangs and scars, `#` the open red maw, `o` the nose, `Y Z` gold. `*` marks a drip of
// blood off the jaw, drawn only on a 3★ wolf.

/** The hunters: a lean grey stalker, tall ears and a long snout, a scrap of leather hood at the nape. */
const HUNTER_WOLF = `
    ....m.....m.......
    ...mkm...mkm......
    ...mkm..mkkm......
    ...mkkmmkkkmm.....
    ..ekkkkkkmmmkm....
    .eekkkkkkKOkkmm...
    .efkkkkkkkkkkkkkko
    .efgkkkkkkkWmWmWW.
    ..fgllkkkm#######.
    ..fggllkkmWmWmWm..
    ...gglllkkmmmm*...
    ....g..llk....*...
  `;

/** The Moonhunter's wolf: the hood pulled up between the ears, an old white beard under the jaw. */
const HOODED_WOLF = `
    ....m.....m.......
    ...mkm...mkm......
    ..emkme.emkme.....
    .eeffffffffffe....
    .effkkkkkkmmmkm...
    .efkkkkkkKOkkmm...
    .efgkkkkkkkkkkkkko
    .efgllkkkkkWmWmWW.
    ..fgglkkkm#######.
    ..fggglkkmWmWmWm..
    ...ggg.llkWWWW*...
    ....g.....WW..*...
  `;

/** The farmhand: a blunt, broad brown head, one ear bent, still under his straw hat. */
const FARM_WOLF = `
    ..........m.......
    ...m.....mkm......
    ..mkm...mkkm......
    .effffffffffe.....
    eeeeeeeeeeeeeee...
    .mkkkkkkmKOkmm....
    .mkkkkkkkkkkkkkko.
    .mlkkkkkkkWmWmWW..
    .mllkkkkm#######..
    ..mllkkkmWmWmWm...
    ...mmlllkkmmm*....
    ....mmlllkk..*....
  `;

/** The farmhand's later wolves: the hat is gone, a torn ear and a rough mane down the neck. */
const RIPPER_WOLF = `
    ...m......m.......
    ..mkm....m.m......
    ..mkkm..mkkm......
    .hhkkkmmkkkmm.....
    hhikkkkkkmmmkm....
    hiikkkkkkKOkkmm...
    hiikkkkkkkkkkkkkko
    hiiikkkkkkkWmWmWW.
    .hiilkkkkm#######.
    .hhiillkkmWmWmWm..
    ..hhiilllkmmmm*...
    ...hhiill.....*...
  `;

/** The runners: ears laid flat back, a long low snout, built for the chase. */
const RUNNER_WOLF = `
    ..................
    ..................
    mm................
    mkmm..............
    .mkkmmmmmm........
    ..mkkkkkmmmkm.....
    .hkkkkkkKOkkmmm...
    hhkkkkkkkkkkkkkkko
    hikkkkkkkkkWmWmWW.
    hiilkkkkm########.
    .hiillkkmWmWmWmW..
    ..hiilllkmmmm*....
  `;

/** The seers: a full ruff, and the moon's crescent in gold on the brow. */
const SEER_WOLF = `
    ...m.....m........
    ..mkm...mkm.......
    ..mkkm.mkkm.......
    .hmkkkmkkkmm......
    hhkkkYkkkmmmkm....
    hikkYkkkkKOkkmm...
    hikkkYkkkkkkkkkkko
    hiikkkkkkkkWmWmWW.
    hhiikkkkm#######..
    .hhiiikkmWmWmWm...
    .hhhiiiikkmmm*....
    ..hhhiiii....*....
  `;

/** The brutes: a massive square head, small ears, a wide maw and an underbite of fangs. */
const BRUTE_WOLF = `
    ..................
    ...m......m.......
    ..mkm....mkm......
    .mkkkmmmmkkkmm....
    mkkkkkkkkmmmmkm...
    mkkkkkkkkKOOkkkm..
    mkkkkkkkkkkkkkkkko
    mkkkkkkkkkWmWmWmW.
    mlkkkkkkm########.
    mllkkkkkmWmWmWmWm.
    .mllkkkkkkmmmmmm*.
    ..mmllllllll....*.
  `;

/** The alphas: a great black mane, a white scar across the eye. */
const ALPHA_WOLF = `
    ...h......h.......
    ..hjh....hjh......
    ..hjjh..hjjh......
    .hhjjjhhjjjhh.....
    hhjkkkkkWmmmkm....
    hijkkkkkkWKkkmm...
    hijkkkkkkkWkkkkkko
    hiijkkkkkkkWmWmWW.
    hhiijkkkm#######..
    hhhiijkkmWmWmWm...
    .hhhiiijjkmmm*....
    ..hhhiiijj...*....
  `;

/** The Wolf King: the alpha's mane, a gold crown between the ears. */
const KING_WOLF = `
    ...h..Y.Y.Y.h.....
    ..hjhYZYZYZhjh....
    ..hjjYYYYYYjjh....
    .hhjjjhhjjjjhh....
    hhjkkkkkWmmmkm....
    hijkkkkkkWKkkmm...
    hijkkkkkkkWkkkkkko
    hiijkkkkkkkWmWmWW.
    hhiijkkkm#######..
    hhhiijkkmWmWmWm...
    .hhhiiijjkmmm*....
    ..hhhiiijj...*....
  `;

/** Raised hackles: a ridge of bristling fur over the shoulders, behind the head. */
const HACKLES = `
    .j...j...
    .jj..jj.j
    j.jj.jjjj
    jjhjjhij.
    .jhiihij.
    jjhiiiij.
    .jhiiij..
    ..jiij...
    ...jj....
  `;

/**
 * Claws, per arm part: pale hooks past the fingers (`W`), a 3★'s tipped in blood (`%`). Placed in the
 * part's own pixels; a part grows right and down to hold them.
 */
const CLAWS: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  arm_rest: [
    [2, 10],
    [4, 10],
    [6, 10],
    [2, 11],
    [6, 11],
  ],
  arm_up: [
    [4, 6],
    [6, 6],
    [3, 5],
    [6, 5],
  ],
  arm_fwd: [
    [7, 0],
    [8, 0],
    [8, 1],
    [9, 1],
    [8, 2],
  ],
  arm_strike: [
    [9, 6],
    [9, 7],
    [7, 8],
    [9, 8],
    [8, 9],
  ],
  arm_near: [
    [0, 14],
    [2, 14],
    [3, 13],
    [0, 15],
    [3, 14],
  ],
  arm_near_up: [
    [0, 0],
    [3, 0],
  ],
};
interface Wolf {
  readonly head: string;
  readonly build: KitUnit['build'];
  readonly back: Exclude<KitUnit['back'], undefined>;
  readonly stout?: true;
  readonly scale?: 2;
  /** A 3★ wolf: blood on the claws and a drip off the jaw. */
  readonly blood?: true;
  /** Fur on face and limbs. */
  readonly coat: string;
  /** The mane (`h i j`), hackles and pelt. */
  readonly mane: string;
  /** Clothes still hanging on: legs, the garb and its trim. Fur where left out. */
  readonly legs?: string;
  readonly garb?: string;
  readonly trim?: string;
  /** The torso: plate on an alpha, fur otherwise. */
  readonly armour?: string;
  readonly headwear?: string;
  readonly eyes: string;
}

/** A part with pixels set, grown right and down to hold them. */
function withPixels(p: SpritePart, px: readonly (readonly [number, number, string])[]): SpritePart {
  const rows = p.rows.map((r) => [...r]);
  const h = Math.max(rows.length, ...px.map(([, y]) => y + 1));
  const w = Math.max(...rows.map((r) => r.length), ...px.map(([x]) => x + 1));
  while (rows.length < h) rows.push([]);
  for (const r of rows) while (r.length < w) r.push('.');
  for (const [x, y, c] of px) (rows[y] as string[])[x] = c;
  return { id: p.id, rows: rows.map((r) => r.join('')) };
}

/** Team tones to the fur's: on a wolf's bare belly the side's colour survives only as a sash. */
const FUR_OF: Readonly<Record<string, string>> = { T: 'A', U: 'B', V: 'C', X: 'D' };

/**
 * A wrestler's belly turned fur, crossed by a torn sash in the side's colours from the near shoulder to the
 * hip; the loincloth below the belt keeps its colours.
 */
function sashed(p: SpritePart): SpritePart {
  const belt = p.rows.findIndex((r) => r.includes('P'));
  if (belt < 0) return p;
  const w = p.rows[0]?.length ?? 0;
  const mid = Math.round((w + belt) / 2);
  return {
    id: p.id,
    rows: p.rows.map((r, y) =>
      y >= belt
        ? r
        : [...r]
            .map((c, x) => {
              const fur = FUR_OF[c];
              if (!fur) return c;
              const d = Math.abs(x + y - mid);
              const torn = d === 2 && (x * 7 + y * 3) % 4 === 0;
              return d <= 2 && !torn ? c : fur;
            })
            .join(''),
    ),
  };
}

/** The head's lean forward and down over the chest: the wolf hunches. */
const HUNCH = [2, 2] as const;
/** The hackles' top left from the head's (unhunched) top left. */
const HACKLES_AT = [-3, 5] as const;

/**
 * The man's figure made a beast: claws on every arm, hackles bristling behind a hunched head, the maw and
 * the claws bloody on a 3★. Works on the figure at its own size; a giant is doubled after.
 */
function feral(def: SpriteDef, blood: boolean): SpriteDef {
  const tip = blood ? '%' : 'W';
  const parts = def.parts.map((p) => {
    if (p.id.startsWith('torso_sumo')) return sashed(p);
    const claws = CLAWS[p.id];
    if (!claws) return p;
    return withPixels(
      p,
      claws.map(([x, y], i) => [x, y, i === claws.length - 1 ? tip : 'W'] as const),
    );
  });
  const anims = Object.fromEntries(
    Object.entries(def.anims).map(([role, a]) => [
      role,
      {
        ...a,
        frames: a.frames.map((f) => ({
          ...f,
          parts: f.parts.flatMap((q) =>
            q.part === 'head'
              ? [
                  { part: 'hackles', x: q.x + HACKLES_AT[0], y: q.y + HACKLES_AT[1] },
                  { ...q, x: q.x + HUNCH[0], y: q.y + HUNCH[1] },
                ]
              : [q],
          ),
        })),
      },
    ]),
  ) as unknown as SpriteDef['anims'];
  return {
    ...def,
    keys: { ...def.keys, '#': { ramp: 'crimson', tone: 2 }, '%': { ramp: 'crimson', tone: 0 } },
    parts: [...parts, part('hackles', HACKLES)],
    anims,
  };
}

/** A giant, as the kit draws one: every part doubled with Scale2x, every placement doubled. */
function doubled(def: SpriteDef): SpriteDef {
  return {
    ...def,
    parts: def.parts.map(scale2x),
    size: { w: 176, h: 148 },
    anchor: { x: 52, y: 143 },
    anims: Object.fromEntries(
      Object.entries(def.anims).map(([role, a]) => [
        role,
        {
          ...a,
          frames: a.frames.map((f) => ({
            ...f,
            parts: f.parts.map((q) => ({ ...q, x: q.x * 2, y: q.y * 2 })),
          })),
        },
      ]),
    ) as unknown as SpriteDef['anims'],
  };
}

/**
 * A Moonbound turned (spec 0120): an upright wolf-man on the same figure kit as the man, so it moves with
 * the same poses, hunched, hackles up, fangs bared. Every wolf drops its weapon and fights with its claws.
 */
function werewolf(unit: string, w: Wolf): SpriteDef {
  const def = humanoid({
    unit,
    build: w.build,
    weapon: 'hand',
    back: w.back,
    style: 'melee',
    head: w.head.replaceAll('*', w.blood ? '%' : '.'),
    headAt: [-1, -2],
    ...(w.stout ? { stout: true as const } : {}),
    colours: {
      armour: w.armour ?? w.coat,
      legs: w.legs ?? w.coat,
      feet: w.coat,
      garb: w.garb ?? w.mane,
      trim: w.trim ?? w.mane,
      skin: w.coat,
      hair: w.mane,
      headwear: w.headwear ?? w.mane,
      heapHead: w.coat,
      eyes: w.eyes,
    },
  });
  const beast = feral(def, w.blood === true);
  return w.scale === 2 ? doubled(beast) : beast;
}

/** Each line's werewolf, 1★ to 3★: its own head, frame and scraps, bigger and wilder at each star. */
const WOLVES: Readonly<Record<string, Wolf>> = {
  // The hunters: lean grey stalkers in leather, a quiver still strapped on.
  cursed_hunter: {
    head: HUNTER_WOLF,
    build: 'light',
    back: 'quiver',
    coat: 'stone',
    mane: 'hairDark',
    garb: 'leather',
    trim: 'leather',
    headwear: 'leather',
    eyes: 'frost',
  },
  silverbolt: {
    head: HUNTER_WOLF,
    build: 'light',
    back: 'quiver',
    coat: 'steel',
    mane: 'stone',
    garb: 'leather',
    trim: 'frost',
    headwear: 'frost',
    eyes: 'frost',
  },
  moonhunter: {
    blood: true,
    head: HOODED_WOLF,
    build: 'light',
    back: 'cape',
    coat: 'stone',
    mane: 'hairDark',
    garb: 'leather',
    trim: 'frost',
    headwear: 'leather',
    eyes: 'frost',
  },
  // The farmhands: brown brutes bursting out of their blue overalls.
  farmhand: {
    head: FARM_WOLF,
    build: 'light',
    back: null,
    coat: 'horseChestnut',
    mane: 'hairDark',
    legs: 'indigo',
    garb: 'indigo',
    headwear: 'hairBlond',
    eyes: 'ember',
  },
  ripper: {
    head: RIPPER_WOLF,
    build: 'light',
    back: 'pelt',
    coat: 'horseChestnut',
    mane: 'hairDark',
    legs: 'indigo',
    garb: 'indigo',
    eyes: 'ember',
  },
  bloodmoon_beast: {
    blood: true,
    head: RIPPER_WOLF,
    build: 'sumo2',
    back: 'pelt',
    coat: 'horseChestnut',
    mane: 'crimson',
    legs: 'indigo',
    garb: 'crimson',
    eyes: 'ember',
  },
  // The runners: low tawny wolves, ears flat back.
  pack_runner: {
    head: RUNNER_WOLF,
    build: 'light',
    back: null,
    stout: true,
    coat: 'camel',
    mane: 'hairBrown',
    garb: 'leather',
    eyes: 'gold',
  },
  pack_stalker: {
    head: RUNNER_WOLF,
    build: 'light',
    back: 'pelt',
    stout: true,
    coat: 'camel',
    mane: 'hairBrown',
    garb: 'leather',
    eyes: 'gold',
  },
  packlord: {
    blood: true,
    head: RUNNER_WOLF,
    build: 'light',
    back: 'cape',
    stout: true,
    coat: 'sand',
    mane: 'hairBrown',
    garb: 'leather',
    eyes: 'gold',
  },
  // The seers: silver wolves still robed, the moon on the brow, a staff in the paw.
  moon_priestess: {
    head: SEER_WOLF,
    build: 'robe',
    back: null,
    coat: 'horseGrey',
    mane: 'linen',
    garb: 'moonbound',
    trim: 'gold',
    eyes: 'frost',
  },
  howling_seer: {
    head: SEER_WOLF,
    build: 'robe',
    back: 'pelt',
    coat: 'horseGrey',
    mane: 'linen',
    garb: 'moonbound',
    trim: 'gold',
    eyes: 'frost',
  },
  voice_of_the_moon: {
    blood: true,
    head: SEER_WOLF,
    build: 'robe',
    back: 'cape',
    coat: 'white',
    mane: 'linen',
    garb: 'night',
    trim: 'gold',
    eyes: 'gold',
  },
  // The brutes: huge black heavies, broader at each star; the Colossus twice the size.
  hulking_brute: {
    head: BRUTE_WOLF,
    build: 'sumo',
    back: null,
    coat: 'darkSteel',
    mane: 'night',
    eyes: 'frost',
  },
  ironhide: {
    head: BRUTE_WOLF,
    build: 'sumo3',
    back: null,
    coat: 'darkSteel',
    mane: 'night',
    trim: 'steel',
    eyes: 'frost',
  },
  moon_colossus: {
    blood: true,
    head: BRUTE_WOLF,
    build: 'light',
    back: 'pelt',
    scale: 2,
    coat: 'darkSteel',
    mane: 'night',
    eyes: 'frost',
  },
  // The alphas: black-maned, scarred, in war gear, the only wolves that keep their blades.
  alpha: {
    head: ALPHA_WOLF,
    build: 'plate',
    back: 'cape',
    coat: 'horseDark',
    mane: 'night',
    armour: 'darkSteel',
    eyes: 'gold',
  },
  elder_alpha: {
    head: ALPHA_WOLF,
    build: 'plate',
    back: 'cape',
    coat: 'hairGrey',
    mane: 'night',
    armour: 'darkSteel',
    eyes: 'gold',
  },
  wolf_king: {
    blood: true,
    head: KING_WOLF,
    build: 'plate',
    back: 'cape',
    coat: 'horseDark',
    mane: 'night',
    armour: 'darkSteel',
    trim: 'gold',
    eyes: 'gold',
  },
};

export const WOLF_FORMS: Readonly<Record<string, SpriteDef>> = Object.fromEntries(
  Object.entries(WOLVES).map(([unit, w]) => [unit, werewolf(unit, w)]),
);
