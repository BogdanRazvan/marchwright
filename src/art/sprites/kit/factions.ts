/**
 * Faction silhouettes (spec 0130): every faction wears one thing no other faction wears, so a unit
 * reads as its faction at a glance, not only by its colours. The sprite engine adds the part to every
 * frame of the faction's units: `body` over the chest, `head` over the head, `back` behind the
 * shoulders, `legs` in place of the legs, `base` under the feet.
 *
 * The Chess Court is the first faction whose legs are a piece: a carved column instead of legs, so a
 * pawn or a rook reads as a chess piece with a head and arms.
 *
 * The `~ ! ? =` keys are the faction's own ramp (`ramp` below); all other letters are the unit's kit
 * colours, so a signature stays in the unit's own palette.
 */
import { characters } from '../../../content/characters';
import { part } from '../build';
import type { SpriteKey, SpritePart } from '../types';

/** A faction's one signature piece. */
export interface FactionKit {
  /** The look in a few words; it must differ from every other faction's. */
  readonly signature: string;
  /** The faction's own ramp for the signature part (`~ ! ? =`). */
  readonly ramp: string;
  /** Drawn over the chest and shoulders, after the torso. */
  readonly body?: string;
  readonly bodyAt?: readonly [number, number];
  /** Drawn over the head, after it. */
  readonly head?: string;
  readonly headAt?: readonly [number, number];
  /** Drawn behind the head but over the torso. */
  readonly headBack?: string;
  readonly headBackAt?: readonly [number, number];
  /** Drawn behind the whole figure. */
  readonly back?: string;
  readonly backAt?: readonly [number, number];
  /** Replaces the legs in every pose (a chess piece's column). */
  readonly legs?: string;
  /** Drawn at the feet, under everything (a banner pole's stone). */
  readonly base?: string;
}

const unitFaction = new Map(characters.map((c) => [c.id, c.faction]));

/** The faction of a sprite's unit, from the content files; null for a summon or a hand drawn sprite. */
export const factionOf = (unit: string): string | null => unitFaction.get(unit) ?? null;

export const FACTION_KIT: Readonly<Record<string, FactionKit>> = {
  templars: {
    signature: 'white badge, crimson cross',
    ramp: 'crimson',
    body: 'sig_templar_badge',
    bodyAt: [7, 3],
  },
  empire: {
    signature: 'wide red obi',
    ramp: 'trimEmpire',
    body: 'sig_empire_obi',
    bodyAt: [2, 8],
  },
  northmen: {
    signature: 'shaggy fur mantle',
    ramp: 'stone',
    body: 'sig_north_fur',
    bodyAt: [0, 0],
  },
  barrow: {
    signature: 'bare ribcage',
    ramp: 'grave',
    body: 'sig_barrow_ribs',
    bodyAt: [-5, 1],
  },
  elves: {
    signature: 'pointed leaf mantle',
    ramp: 'sylvan',
    body: 'sig_elf_leaves',
    bodyAt: [-1, -2],
  },
  dwarves: {
    signature: 'brass belt and buckle',
    ramp: 'brass',
    body: 'sig_dwarf_belt',
    // As wide as a dwarf: a plate at each hip and an anvil on the buckle (spec 0146).
    bodyAt: [2, 9],
  },
  sultanate: {
    signature: 'turquoise shoulder sash',
    ramp: 'turquoise',
    body: 'sig_sultan_sash',
    bodyAt: [2, 2],
  },
  coven: {
    signature: 'ragged violet shawl hung with bones',
    ramp: 'coven',
    body: 'sig_coven_shawl',
    bodyAt: [-1, -1],
  },
  legion: {
    signature: 'red pteruges',
    ramp: 'legion',
    body: 'sig_legion_strips',
    bodyAt: [2, 10],
  },
  orcs: {
    signature: 'horned skull on the shoulder',
    ramp: 'orcHide',
    body: 'sig_orc_skull',
    bodyAt: [-2, 0],
  },
  circus: {
    signature: 'harlequin ruff',
    ramp: 'circus',
    body: 'sig_circus_ruff',
    bodyAt: [-1, 1],
  },
  moonbound: {
    signature: 'crescent moon behind the shoulder',
    ramp: 'moonbound',
    back: 'sig_moon_crescent',
    backAt: [-8, -10],
  },
  cult: {
    signature: 'dragon wings',
    ramp: 'cult',
    back: 'sig_cult_wings',
    backAt: [-8, -9],
  },
  mirror: {
    signature: 'mirror halo',
    ramp: 'mirror',
    back: 'sig_mirror_halo',
    backAt: [2, -14],
  },
  library: {
    signature: 'book pack',
    ramp: 'vellum',
    back: 'sig_library_books',
    backAt: [4, 1],
  },
  hourglass: {
    signature: 'hourglass badge',
    ramp: 'hourglass',
    body: 'sig_hourglass_badge',
    bodyAt: [13, 2],
  },
  chess: {
    signature: 'carved column leg',
    ramp: 'gold',
    legs: 'sig_chess_column',
  },
  dream: {
    signature: 'moon nightcap',
    ramp: 'dreamMoon',
    head: 'sig_dream_cap',
    headAt: [2, -6],
  },
  bramble: {
    signature: 'garland of briar roses',
    ramp: 'brambleThorn',
    body: 'sig_bramble_thorns',
    bodyAt: [0, 0],
  },
  unlit: {
    signature: 'candle at the shoulder',
    ramp: 'unlitGlow',
    body: 'sig_unlit_candle',
    bodyAt: [16, -4],
  },
};

/** The signature parts, keyed by id. */
export const SIGNATURE_PARTS: Readonly<Record<string, SpritePart>> = {
  sig_templar_badge: part(
    'sig_templar_badge',
    `
    WWWW~WWWW
    WWWW!WWWW
    W~~~~~~~W
    W!!!~!!!W
    WWWW~WWWW
    WWWW~WWWW
    .WWW~WWW.
    ..WW!WW..
    ...WWW...
  `,
  ),
  sig_empire_obi: part(
    'sig_empire_obi',
    `
    ~~~~~~!!!!!??
    !!!!~~~!!!!??
    ?????~!??????
    ...~~!?!~....
    ..~!?..?!!...
    ...!?...!?...
    ...!?...!?...
    ....?........
  `,
  ),
  sig_north_fur: part(
    'sig_north_fur',
    `
    ....PPQQ.PPQQ.PPQ....
    ..PPPQQPPPQQPPPQQQR..
    .PPQPPQQPPQPPQPQQRQR.
    PPQRPPQRPPQRPQRPQRQRR
    .QRSPQRSPQRSPQRSQRSR.
    ..S..QRS.QRS.QRS.S...
    ......S...S...S......
  `,
  ),
  // `=` is the hollow behind the ribs: dark in a skeleton, dim light in a ghost, raw flesh in a ghoul.
  sig_barrow_ribs: part(
    'sig_barrow_ribs',
    `
    .~~~~!~~~~.
    ~!===!===!!
    ~=~~~!~~~=!
    .~===!===!.
    ~=~~~!~~~=!
    .~===!===!.
    .=~~!?~~!=.
    ..!==?==?..
  `,
  ),
  sig_elf_leaves: part(
    'sig_elf_leaves',
    `
    ..~..............~..
    .~!~..~...~..~..~!~.
    ~!?!~~!~.~!~~!~~!?!~
    ~?!?!!?!~!?!!?!!?!?~
    .?.?!?!?!?!?!?!??.?.
    ....?..?..?..?..?...
  `,
  ),
  sig_dwarf_belt: part(
    'sig_dwarf_belt',
    `
    ........~~~~~~~......
    ~~!~~~!~~!!!!!?~!~~~!
    ~!!!!!!!~=====?!!!!!?
    !!?!!!?!~!===!?!!?!!?
    ????????~=====???????
    ........???????......
  `,
  ),
  sig_sultan_sash: part(
    'sig_sultan_sash',
    `
    ..........~~
    .........~~!
    ........~~!!
    .......~~!!?
    ......~~!!?.
    .....~~!!?..
    ....~~!!?...
    ...~~!!?....
    ..~~!!?.....
    .~~~!!?.....
    .~!!!!?.....
    ..?!!?......
    ..~~!?......
    ..~~!?......
    ..~!!?......
    ..~!?.......
    ..=?=.......
  `,
  ),
  sig_coven_shawl: part(
    'sig_coven_shawl',
    `
    .....~~~~~~~!!.....
    ...~~~~~~~~!!!!!...
    ..~~~!~~~~!!!?!!?..
    .~~~!~~~!~!!?!!!??.
    ~~!~~~!~~!!?!!!?!??
    ~~~~!~~~!!!!!?!!!??
    .~!!.~~!!!!?!!.!??.
    .~!..~~!!?!!!?..??.
    ..W...~!!!!??...z..
    ..W...~!?!!?....z..
    .WWz...~!!?....zzd.
    .......~!?.........
    ........W..........
    ........W..........
    .......WWz.........
  `,
  ),
  sig_legion_strips: part(
    'sig_legion_strips',
    `
    .!?!.!?!.!?!.!?!..
    .!?!.!?!.!?!.!?!..
    .!?!.!?!.!?!.!?!..
    .?~?.?~?.?~?.?~?..
    .~~~.~~~.~~~.~~~..
  `,
  ),
  sig_orc_skull: part(
    'sig_orc_skull',
    `
    W..........W
    WW........zW
    .WWWWWWWWzz.
    ..WWWWWWzz..
    ..WFFWWFFd..
    ..WFFWWFFd..
    ..zWWFFWzd..
    ...WzWzWd...
    ..~~!~!!?!..
    .~!.~!?.!?..
    ..!..?..?...
  `,
  ),
  sig_circus_ruff: part(
    'sig_circus_ruff',
    `
    ...!..!..!..!..!...
    .!WW!WW!WW!WW!WW!..
    !WWzWWzWWzWWzWWzWW!
    !WzWWzWWzWWzWWzWWz!
    .!z!!zW!!zW!!zW!z!.
    ..!..!!..!!..!!.!..
  `,
  ),
  sig_moon_crescent: part(
    'sig_moon_crescent',
    `
    .........~.........
    .....~~~~..........
    ....~~~~...........
    ...~~~~............
    ..~~~~~............
    .~~~~~~............
    .~~~~~~............
    .~~~~~!............
    .~~~~!!............
    ~~~~!!!............
    .~~!!!!............
    .~!!!!!!...........
    .~!!!!!!!..........
    .~!!!!!!!!?......?.
    ..~!!!!!!????????..
    ...!!!!!????????...
    ....!!!????????....
    .....!????????.....
    .........?.........
  `,
  ),
  sig_cult_wings: part(
    'sig_cult_wings',
    `
    .......~...................~.......
    .......~!.................~!.......
    .......=~.................~=.......
    .!~~!.??~!...............~!??.!~~!.
    ...!~!??=~...............~=??!~!...
    ...=!~~??~...............!??~~!=...
    ....?=!~??!.............~??~!=?....
    ...????=~~~~...........~~~~=????...
    ..!!!!???!~~...........~~!???!!!!..
    ~~~~~~~~~~~~!.........~~!~~~~~~~~~~
    ....=????~!~~!.......~~!!~????=....
    .....??~~=?~~!.......~~!?=~~??.....
    .....!~!=??!~~!.....~~!!??=!~!.....
    .....~!=???!?~~!...~~!?!???=!~.....
    ..........?!?~~!...~~!?!?..........
    ...........!??~~!.~~!??!...........
    ...........!??.~...!.??!...........
  `,
  ),
  sig_mirror_halo: part(
    'sig_mirror_halo',
    `
    ............~............
    ............~............
    ..........~~~~~..........
    .......~~~~~~~~~~~.......
    ....~~~~~=======~!!~~....
    ....~~~==!!!!~~~==!!~....
    ....~~==!!!!~~~!~==!!....
    ...~~==!!!!~~~!~!!==!!...
    ...~~=!!!!~~~!~!!!!=!!...
    ...~=!!!!~~~!~!!!!??=!...
    ..~~=!!!~~~!~!!!!???=!?..
    ..~~=!!~~~!~!!!!????=??..
    ~~~~=!~~~!~!!!!?????=??!!
    ..~~=~~~!~!!!!??????=??..
    ..~~=~~!~!!!!???????=??..
    ...~=~!~!!!!????????=?...
    ...~~=~!!!!????????=??...
    ...~!==!!!????????==??...
    ....!!==!????????==??....
    ....~!!==???????==??!....
    ....~~!!!=======???!!....
    .......!!!!???????.......
    ..........?????..........
    ............!............
    ............!............
  `,
  ),
  sig_library_books: part(
    'sig_library_books',
    `
    ..~~~~.........
    .~!!!!~~.~~~...
    .~!?!?!!~!!!~..
    rrrrrrrrrrrr!~.
    rqqGqqqqqGqu~..
    uquuuuuuuuuu...
    .~!!!!!!!!!~...
    .?~!!!!!!!~?...
    LLLLLLLLLLLLL..
    LMMGMMMMMGMMN..
    LMMGMMMMMGMMN..
    NNNNNNNNNNNNN..
    ..~!!!!!!!!~...
    ..?~!!!!!!?....
    .GGGGGGGGGGG...
    .GHHGHHHGHHH...
    .HHHHHHHHHHH...
  `,
  ),
  sig_hourglass_badge: part(
    'sig_hourglass_badge',
    `
    .YYYYYYYYYG.
    .GGGGGGGGGH.
    ..!W~~~~=!..
    ..!Wabbb=!..
    ..!.Wabb.!..
    ..!..ab..!..
    ..!..a...!..
    ..!.Wa=..!..
    ..!W~a~=.!..
    ..!Waabb=!..
    ..!aabbb=!..
    .YYYYYYYYYG.
    .GGGGGGGGGH.
  `,
  ),
  sig_chess_column: part(
    'sig_chess_column',
    `
    ...PPPQQRR....
    ....PWQQR.....
    ....PWQQR.....
    ....PWQQR.....
    ...PPWQQRR....
    ..YYYYGGGGH...
    ....PWQQR.....
    ...PPWQQRR....
    ..PPPWQQQRR...
    .PPPPWQQQQRRS.
    .YYYYYYGGGGGH.
    .PPWPPQQQQRRS.
    PPPWPPPQQQQRRS
    RRRRRRRSSSSSSS
  `,
  ),
  sig_dream_cap: part(
    'sig_dream_cap',
    `
    .......~~~~~.....
    .....~~~~~~~~~...
    ...~~~~~~~~~~~~..
    ..~~~!!~~~~~~~~~.
    .~~!!?.~~~~~~~!!.
    .~!?..~~~~~~!!!!?
    .!?...WWWWWWWWWzz
    .YY...WWWWWWWWWzz
    YYG..............
    YG...............
    YYG.Y............
    .GGG.............
  `,
  ),
  sig_bramble_thorns: part(
    'sig_bramble_thorns',
    `
    .~!...........~!.
    ~!?!P.......P~!?!
    .!?PQ.......PQ!?.
    ..PQ.PQ.~~.PQ.Q..
    ....QQP~!!!PQQ...
    .....Q.!?!?.Q....
    ........??.......
  `,
  ),
  sig_unlit_candle: part(
    'sig_unlit_candle',
    `
    ....~....
    ...~~....
    ...~W~...
    ...~W!...
    ....!....
    ....F....
    ...WWz...
    ...WWz...
    ..WWzz...
    ...WWz...
    ...WWzz..
    .YGGGGGH.
    ..GGGGH..
  `,
  ),
};

/** The parts one faction's signature needs. */
export function signatureParts(faction: string | null): SpritePart[] {
  const kit = faction ? FACTION_KIT[faction] : undefined;
  if (!kit) return [];
  return [kit.body, kit.head, kit.headBack, kit.back, kit.legs, kit.base]
    .filter((id): id is string => id !== undefined)
    .map((id) => {
      const p = SIGNATURE_PARTS[id];
      if (!p) throw new Error(`no signature part ${id}`);
      return p;
    });
}

/** The `~ ! ? =` keys for a faction's own ramp. */
export function signatureKeys(
  faction: string | null,
  ramps: Readonly<Record<string, readonly string[]>>,
): Record<string, SpriteKey> {
  const ramp = (faction ? FACTION_KIT[faction]?.ramp : undefined) ?? 'stone';
  const n = ramps[ramp]?.length ?? 1;
  return Object.fromEntries([...'~!?='].map((ch, i) => [ch, { ramp, tone: Math.min(i, n - 1) }]));
}
