/**
 * The Deepforge Dwarves (spec 0112): short and broad (`stout`), huge beards, brass fittings. The
 * Anvilguards carry a hammer and a tower shield with an anvil on it, the Sappers a pick, the Thunderers a blunderbuss.
 */
import { humanoid, type KitUnit } from '../kit/humanoid';

/** The face rows every dwarf shares: 14 wide, the nose to the right, the beard growing from the cheeks. */
const FACE = `
  hhklhhhllhhh..
  hhklllolllolm.
  hhikllolllolmm
  hhiikllllkklm.
`;
const FULL = `
  hhihhhhkkkkhh.
  .hhhhhhhmmhhhh
  .hhhihhhhhhhhh
  .ihhhhihhhhhhi
  ..ihhihhihhhi.
  ..iihhhihhhii.
  ...iihhiihii..
  ....ijjiijj...
`;
const BRAIDED = `
  hhihhhhkkkkhh.
  .hhhhhhhmmhhhh
  .ihhihhhhhhihh
  ..iihhiihhii..
  ..GG.hhhh.GG..
  ..hh.ihhi.hh..
  ..ih.HGGH.ih..
  ..hi..hh..hi..
  .......i......
`;
const LONG = `
  hhihhhhkkkkhh.
  hhhhhhhhmmhhhh
  hhhihhhhhhhhhh
  ihhhhihhhhhhih
  ihhihhhihhhhhi
  .ihhhihhhihhi.
  .iihhhihhhhii.
  ..ihhhihhihi..
  ...iihhihhi...
  ....ihhihj....
  .....ijij.....
`;
const SINGED = `
  hhiklllkkkkhm.
  .hikllllmmhhh.
  ..ihihhhhhhih.
  ...hj.ihhj.h..
  ......jhj.....
`;
const FORKED = `
  hhihhhhkkkkhh.
  .hhhhhhhmmhhhh
  .ihhhihhhhhihh
  ..ihhii.iihhi.
  ..ihhi...hhhi.
  ...hhi...hhi..
  ...ij.....ij..
`;
const MUSTACHE = `
  hhikhhhhkkhhhh
  .hhhhhhhhhhhhhh
  hhhi.klmml.ihhh
  hi...mllm....hi
  h.....mm......h
`;

const BALD = `
  ....kkkkkk....
  ..kkkkllllll..
  .kkklllllllll.
  .kklllllllllm.
`;
const CAP = `
  .....eeff.....
  ...eeeffffff..
  ..eeefffffffg.
  .eeeffffffffgg
  .GGGGGGGGGGGHH
`;
const HORNS = `
  zz.........zz.
  zzz..eeff..zzz
  .zzeeefffffzz.
  ..zeefffffffz.
  .eeeffYffffggg
  .GGGGGYGGGGGHH
`;
/** Wild hair, goggles pushed up on the brow. */
const GOGGLES = `
  .h..hh..h..h..
  .hhhhhhhhhhh..
  hhihhhihhhhhh.
  hMMMMMMMMMMMM.
  hMGaaHMGaaHMM.
  hiGaFHMGaFHM..
`;
/** A miner's helmet with a lit candle. */
const CANDLE = `
  .........K....
  .........O....
  .....eeefzf...
  ...eeeffffff..
  ..eeffffffffg.
  .HHHHHHHHHHHHH
`;
const BANDANA = `
  .....eeeff....
  ...eeeffffff..
  ..eefffffffgg.
  eeeffffffffggg
  eegggggggggggg
  ee.kkklllllll.
`;
const HAT = `
  ....eeefff....
  ...eeffffffg..
  ...effffffgg..
  ..eGGGGGGGGHg.
  eeeffffffffggg
  .ggggggggggggn
`;
const CREST = `
  ....TTTTTT....
  ..TTTUUUUTTT..
  ..eeeUUUUfff..
  .eeeffffffffg.
  .eefffffffffgg
  .GGGGGGGGGGGHH
`;

/** A head from its rows, the mouth line on the neck: `beard` rows hang below it over the chest. */
function head(top: string, beard: string, face = FACE): { head: string; headAt: readonly [number, number] } {
  const below = beard.trim().split('\n').length;
  return { head: top + face + beard, headAt: [0, Math.max(0, below - 2)] };
}

/** The Tinkerer's magnifying lenses, big and round over his eyes. */
const LENSES = `
  hhklllGGGlGGG.
  hhkllGWaHGWaHm
  hhikkGaEHGaEHm
  hhiiklGHkkGHm.
`;
/** Eyes alight, for the Worldbreaker. */
const EMBERS = `
  hhklllhhllhhh.
  hhkllOKllOKlm.
  hhikllolllolmm
  hhiikllllkklm.
`;
const WILD = `
  h..hh..hh..h..
  .h.hhh.hhh.hh.
  hhhhhihhhhhhh.
  .hhihhhhhihhhh
  hhhkkhllhllhh.
`;
const FLIGHT = `
  ....eeffff....
  ..eeefffffgg..
  .eeeffffffffg.
  .eeHGGHfHGGHgg
  .eeGWaGGGWaGgg
  .eeHGGHfHGGHgg
  eeekklllllllg.
`;
/** A tall hat, a cog pinned to its front. */
const TOPHAT = `
  ...eefffffg...
  ...eefGfGfg...
  ...eeGGGGGg...
  ...eefG.Gfg...
  ...eeGGGGGg...
  ...HHHGHGHH...
  eeeffffffffggg
`;

/** The Mountain King's crown, then the High King's taller one, then the Worldbreaker's horns of iron. */
const CROWN = `
  ..Y..Y..Y..Y..
  ..YY.Y..Y.YY..
  ..YYYYYYYYYZ..
  ..YYKYYKYYKZ..
  .hZZZZZZZZZZh.
  hhhkkllllllhh.
`;
const HIGHCROWN = `
  ......YY......
  .Y..Y.YY.Y..Y.
  .YY.YYYYYY.YZ.
  .YYYYYYYYYYYZ.
  .YYaYYKKYYaYZ.
  .ZZZZZZZZZZZZ.
  hhhkkllllllhh.
`;
const WORLDHELM = `
  K............K
  ee....ff....ff
  eee..eeff..fff
  .eeeeeeffffff.
  ..eeeeffffff..
  .eeeKeffKffgg.
  .YYYYYYYYYYYZ.
`;

/** An eyepatch, its strap over the brow. */
const PATCH = `
  hhklhhhllooo..
  hhkllloolooom.
  hhikllolllolmm
  hhiikllllkkkm.
`;
const BICORNE = `
  ......ee......
  ....eeefff....
  ..eeeeYYffff..
  eeeeefYYffffgg
  eeGGGGGGGGGGHH
  .hkkklllllllh.
`;
/** A mortar's mouth for a helmet, lit from inside. */
const MORTAR = `
  ...HGGGGGGI...
  ....oKOOKo....
  ....GGGGGH....
  .....eeff.....
  ...eeefffff...
  ..eeeffffffgg.
  .GGGGGGGGGGGHH
`;

type Colours = KitUnit['colours'];
const dwarf = (k: Omit<KitUnit, 'stout'>) => humanoid({ ...k, stout: true });
const base: Pick<Colours, 'feet' | 'trim'> = { feet: 'leather', trim: 'brass' };

export const anvilguard = dwarf({
  unit: 'anvilguard',
  build: 'plate',
  weapon: 'hammer',
  offhand: 'shield_anvil',
  style: 'melee',
  ...head(BALD, FULL),
  colours: {
    ...base,
    armour: 'leather',
    legs: 'umber',
    garb: 'umber',
    skin: 'skinLight',
    hair: 'hairBrown',
    heapHead: 'hairBrown',
  },
});

export const forgewarden = dwarf({
  unit: 'forgewarden',
  build: 'plate',
  weapon: 'hammer',
  offhand: 'shield_anvil',
  style: 'melee',
  ...head(CAP, BRAIDED),
  colours: {
    ...base,
    armour: 'stone',
    legs: 'stone',
    garb: 'stone',
    skin: 'skinTan',
    hair: 'rust',
    headwear: 'brass',
    heapHead: 'brass',
  },
});

export const anvilThane = dwarf({
  unit: 'anvil_thane',
  build: 'plate',
  weapon: 'hammer',
  offhand: 'shield_anvil',
  back: 'cape',
  style: 'melee',
  ...head(HORNS, LONG),
  colours: {
    ...base,
    armour: 'brass',
    legs: 'umber',
    garb: 'brass',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'brass',
    heapHead: 'brass',
  },
});

export const sapper = dwarf({
  unit: 'sapper',
  build: 'light',
  weapon: 'pick',
  style: 'melee',
  ...head(GOGGLES, SINGED),
  colours: {
    ...base,
    armour: 'leather',
    legs: 'umber',
    garb: 'umber',
    skin: 'skinLight',
    hair: 'hairDark',
    heapHead: 'hairDark',
  },
});

export const blastminer = dwarf({
  unit: 'blastminer',
  build: 'light',
  weapon: 'pick',
  style: 'melee',
  ...head(CANDLE, FORKED),
  colours: {
    ...base,
    armour: 'moss',
    legs: 'darkSteel',
    garb: 'moss',
    skin: 'skinTan',
    hair: 'rust',
    headwear: 'brass',
    heapHead: 'brass',
  },
});

export const masterOfMines = dwarf({
  unit: 'master_of_mines',
  build: 'plate',
  weapon: 'pick',
  offhand: null,
  back: 'cape',
  style: 'melee',
  ...head(BANDANA, BRAIDED),
  colours: {
    ...base,
    armour: 'umber',
    legs: 'darkSteel',
    garb: 'brass',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'ember',
    heapHead: 'hairDark',
  },
});

export const thunderer = dwarf({
  unit: 'thunderer',
  build: 'light',
  weapon: 'gun',
  style: 'shoot',
  ...head(HAT, FULL),
  colours: {
    ...base,
    armour: 'umber',
    legs: 'leather',
    garb: 'linen',
    skin: 'skinDark',
    hair: 'hairDark',
    headwear: 'leather',
    heapHead: 'leather',
  },
});

export const boomgunner = dwarf({
  unit: 'boomgunner',
  build: 'plate',
  weapon: 'gun',
  style: 'shoot',
  ...head(CAP, MUSTACHE),
  colours: {
    ...base,
    armour: 'stone',
    legs: 'umber',
    garb: 'stone',
    skin: 'skinDark',
    hair: 'hairBlond',
    headwear: 'stone',
    heapHead: 'hairBlond',
  },
});

export const thunderlord = dwarf({
  unit: 'thunderlord',
  build: 'plate',
  weapon: 'gun',
  back: 'cape',
  style: 'shoot',
  ...head(CREST, FORKED),
  colours: {
    ...base,
    armour: 'brass',
    legs: 'darkSteel',
    garb: 'brass',
    skin: 'skinDark',
    hair: 'hairGrey',
    headwear: 'brass',
    heapHead: 'brass',
  },
});

export const tinkerer = dwarf({
  unit: 'tinkerer',
  build: 'light',
  weapon: 'wrench',
  back: 'pack',
  style: 'throw',
  ...head(WILD, MUSTACHE, LENSES),
  colours: {
    ...base,
    armour: 'linen',
    legs: 'umber',
    garb: 'leather',
    skin: 'skinLight',
    hair: 'rust',
    heapHead: 'rust',
  },
});

export const machinist = dwarf({
  unit: 'machinist',
  build: 'light',
  weapon: 'wrench',
  back: 'pack',
  style: 'throw',
  ...head(FLIGHT, FULL),
  colours: {
    ...base,
    armour: 'leather',
    legs: 'stone',
    garb: 'umber',
    skin: 'skinTan',
    hair: 'rust',
    headwear: 'leather',
    heapHead: 'leather',
  },
});

export const grandArtificer = dwarf({
  unit: 'grand_artificer',
  build: 'plate',
  weapon: 'wrench',
  back: 'cape',
  style: 'throw',
  ...head(TOPHAT, LONG, LENSES),
  colours: {
    ...base,
    armour: 'brass',
    legs: 'umber',
    garb: 'linen',
    skin: 'skinLight',
    hair: 'hairGrey',
    headwear: 'umber',
    heapHead: 'umber',
  },
});

export const steamPilot = dwarf({
  unit: 'steam_pilot',
  build: 'light',
  weapon: 'wrench',
  style: 'melee',
  ...head(BANDANA, MUSTACHE),
  colours: {
    ...base,
    armour: 'umber',
    legs: 'darkSteel',
    garb: 'leather',
    skin: 'skinLight',
    hair: 'hairBrown',
    headwear: 'crimson',
    heapHead: 'hairBrown',
  },
});

export const steamPilotLord = dwarf({
  unit: 'steam_pilot_lord',
  build: 'light',
  weapon: 'wrench',
  style: 'melee',
  ...head(CAP, FULL),
  colours: {
    ...base,
    armour: 'leather',
    legs: 'darkSteel',
    garb: 'leather',
    skin: 'skinTan',
    hair: 'rust',
    headwear: 'steel',
    heapHead: 'steel',
  },
});

export const steamPilotIron = dwarf({
  unit: 'steam_pilot_iron',
  build: 'light',
  weapon: 'wrench',
  style: 'melee',
  ...head(CREST, LONG),
  colours: {
    ...base,
    armour: 'brass',
    legs: 'darkSteel',
    garb: 'leather',
    skin: 'skinTan',
    hair: 'hairGrey',
    headwear: 'brass',
    heapHead: 'brass',
  },
});

export const mountainKing = dwarf({
  unit: 'mountain_king',
  build: 'plate',
  weapon: 'warhammer',
  back: 'cape',
  style: 'melee',
  ...head(CROWN, LONG),
  colours: {
    ...base,
    armour: 'stone',
    legs: 'darkSteel',
    garb: 'umber',
    skin: 'skinLight',
    hair: 'hairGrey',
    heapHead: 'gold',
  },
});

export const highKing = dwarf({
  unit: 'high_king',
  build: 'plate',
  weapon: 'warhammer',
  back: 'cape',
  style: 'melee',
  ...head(HIGHCROWN, BRAIDED),
  colours: {
    ...base,
    armour: 'brass',
    legs: 'stone',
    garb: 'crimson',
    skin: 'skinTan',
    hair: 'hairGrey',
    heapHead: 'gold',
  },
});

export const worldbreaker = dwarf({
  unit: 'worldbreaker',
  build: 'plate',
  weapon: 'warhammer',
  back: 'cape',
  style: 'melee',
  ...head(WORLDHELM, LONG, EMBERS),
  colours: {
    ...base,
    armour: 'umber',
    legs: 'darkSteel',
    garb: 'ember',
    skin: 'skinTan',
    hair: 'ember',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});

export const masterBombardier = dwarf({
  unit: 'master_bombardier',
  build: 'light',
  weapon: 'handcannon',
  style: 'shoot',
  ...head(WILD, FORKED, PATCH),
  colours: {
    ...base,
    armour: 'leather',
    legs: 'darkSteel',
    garb: 'crimson',
    skin: 'skinTan',
    hair: 'hairBrown',
    heapHead: 'hairBrown',
  },
});

export const siegewright = dwarf({
  unit: 'siegewright',
  build: 'plate',
  weapon: 'handcannon',
  back: 'cape',
  style: 'shoot',
  ...head(BICORNE, FULL, PATCH),
  colours: {
    ...base,
    armour: 'leather',
    legs: 'umber',
    garb: 'crimson',
    skin: 'skinTan',
    hair: 'hairBrown',
    headwear: 'crimson',
    heapHead: 'crimson',
  },
});

export const doomcannon = dwarf({
  unit: 'doomcannon',
  build: 'plate',
  weapon: 'handcannon',
  back: 'cape',
  style: 'shoot',
  ...head(MORTAR, LONG),
  colours: {
    ...base,
    armour: 'brass',
    legs: 'darkSteel',
    garb: 'crimson',
    skin: 'skinTan',
    hair: 'rust',
    headwear: 'darkSteel',
    heapHead: 'darkSteel',
  },
});
