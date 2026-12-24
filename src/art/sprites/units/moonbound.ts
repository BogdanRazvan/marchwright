/**
 * The Moonbound (specs 0120 and 0152): six lines, a body to each, drawn by `moonfolk()`, and what they turn into
 * (`WOLF_FORMS`), drawn by `werewolf()`. The moon behind them fills with the stars, and the wolf comes through.
 */
import { moonfolk } from '../kit/moonfolk';
import { werewolf } from '../kit/werewolf';
import type { SpriteDef } from '../types';

// ---------- the Cursed Hunter's line: the bow ----------

export const cursedHunter = moonfolk({
  unit: 'cursed_hunter',
  star: 1,
  body: 'hunter',
  weapon: 'bow',
  face: 'haunted',
  gear: 'hood',
  skin: 'skinLight',
  hair: 'hairBrown',
  coat: 'stone',
});

export const silverbolt = moonfolk({
  unit: 'silverbolt',
  star: 2,
  body: 'hunter',
  weapon: 'bow',
  face: 'gaunt',
  gear: 'earhood',
  skin: 'skinTan',
  hair: 'hairDark',
  coat: 'horseGrey',
});

export const moonhunter = moonfolk({
  unit: 'moonhunter',
  star: 3,
  body: 'hunter',
  weapon: 'bow',
  face: 'pale',
  gear: 'greyhood',
  skin: 'skinTan',
  hair: 'hairGrey',
  coat: 'stone',
});

// ---------- the Farmhand's line: the hayfork ----------

export const farmhand = moonfolk({
  unit: 'farmhand',
  star: 1,
  body: 'farm',
  weapon: 'hayfork',
  face: 'square',
  gear: 'straw',
  skin: 'skinTan',
  hair: 'hairBrown',
  coat: 'horseChestnut',
});

export const ripper = moonfolk({
  unit: 'ripper',
  star: 2,
  body: 'farm',
  weapon: 'bloodfork',
  face: 'hungry',
  gear: 'tornstraw',
  skin: 'skinTan',
  hair: 'hairBrown',
  coat: 'horseChestnut',
});

export const bloodmoonBeast = moonfolk({
  unit: 'bloodmoon_beast',
  star: 3,
  body: 'farm',
  weapon: 'beastfork',
  face: 'snout',
  gear: 'beastmane',
  skin: 'skinTan',
  hair: 'crimson',
  coat: 'horseChestnut',
});

// ---------- the Pack Runner's line: knives ----------

export const packRunner = moonfolk({
  unit: 'pack_runner',
  star: 1,
  body: 'runner',
  weapon: 'shiv',
  face: 'sharp',
  gear: 'tail',
  skin: 'skinLight',
  hair: 'hairBlond',
  coat: 'hairBlond',
});

export const packStalker = moonfolk({
  unit: 'pack_stalker',
  star: 2,
  body: 'runner',
  weapon: 'fangknife',
  offhand: 'fangknife',
  face: 'sly',
  gear: 'braidears',
  skin: 'skinTan',
  hair: 'hairBlond',
  coat: 'camel',
});

export const packlord = moonfolk({
  unit: 'packlord',
  star: 3,
  body: 'runner',
  weapon: 'moonfang',
  offhand: 'moonfang',
  face: 'gold',
  gear: 'tawnymane',
  skin: 'skinDark',
  hair: 'hairBlond',
  coat: 'camel',
});

// ---------- the Moon Priestess's line: the staff ----------

export const moonPriestess = moonfolk({
  unit: 'moon_priestess',
  star: 1,
  body: 'seer',
  weapon: 'crescentstaff',
  face: 'calm',
  gear: 'circlet',
  skin: 'skinDark',
  hair: 'hairGrey',
  coat: 'horseGrey',
});

export const howlingSeer = moonfolk({
  unit: 'howling_seer',
  star: 2,
  body: 'seer',
  weapon: 'fullstaff',
  face: 'marked',
  gear: 'moonveil',
  skin: 'skinLight',
  hair: 'hairGrey',
  coat: 'horseGrey',
});

export const voiceOfTheMoon = moonfolk({
  unit: 'voice_of_the_moon',
  star: 3,
  body: 'seer',
  weapon: 'halostaff',
  face: 'moonlit',
  gear: 'moonhalo',
  skin: 'skinLight',
  hair: 'hairGrey',
  coat: 'linen',
});

// ---------- the Hulking Brute's line: broken chains ----------

export const hulkingBrute = moonfolk({
  unit: 'hulking_brute',
  star: 1,
  body: 'brute',
  weapon: 'chain',
  face: 'heavy',
  gear: 'shorn',
  skin: 'skinLight',
  hair: 'hairDark',
  coat: 'horseDark',
});

export const ironhide = moonfolk({
  unit: 'ironhide',
  star: 2,
  body: 'brute',
  weapon: 'ballchain',
  face: 'muzzled',
  gear: 'crestears',
  skin: 'skinTan',
  hair: 'hairDark',
  coat: 'darkSteel',
});

export const moonColossus = moonfolk({
  unit: 'moon_colossus',
  star: 3,
  body: 'brute',
  weapon: 'moonrock',
  face: 'stone',
  gear: 'stonemane',
  skin: 'skinTan',
  hair: 'night',
  coat: 'stone',
});

// ---------- the Alpha's line: the sword ----------

export const alpha = moonfolk({
  unit: 'alpha',
  star: 1,
  body: 'alpha',
  weapon: 'notchblade',
  face: 'lord',
  gear: 'wild',
  skin: 'skinTan',
  hair: 'hairDark',
  coat: 'horseDark',
});

export const elderAlpha = moonfolk({
  unit: 'elder_alpha',
  star: 2,
  body: 'alpha',
  weapon: 'greybeard',
  face: 'elder',
  gear: 'greymane',
  skin: 'skinLight',
  hair: 'hairGrey',
  coat: 'horseGrey',
});

export const wolfKing = moonfolk({
  unit: 'wolf_king',
  star: 3,
  body: 'alpha',
  weapon: 'kingsblade',
  face: 'king',
  gear: 'wolfcrown',
  skin: 'skinTan',
  hair: 'night',
  coat: 'darkSteel',
});

/** Each one's werewolf (spec 0120), by unit id. */
export const WOLF_FORMS: Readonly<Record<string, SpriteDef>> = {
  cursed_hunter: werewolf('cursed_hunter', { star: 1, body: 'hunter', coat: 'stone', mane: 'hairDark' }),
  silverbolt: werewolf('silverbolt', { star: 2, body: 'hunter', coat: 'horseGrey', mane: 'stone' }),
  moonhunter: werewolf('moonhunter', { star: 3, body: 'hunter', coat: 'stone', mane: 'hairGrey' }),
  farmhand: werewolf('farmhand', { star: 1, body: 'farm', coat: 'horseChestnut', mane: 'hairBrown' }),
  ripper: werewolf('ripper', { star: 2, body: 'farm', coat: 'horseChestnut', mane: 'hairDark' }),
  bloodmoon_beast: werewolf('bloodmoon_beast', {
    star: 3,
    body: 'farm',
    coat: 'horseChestnut',
    mane: 'crimson',
  }),
  pack_runner: werewolf('pack_runner', { star: 1, body: 'runner', coat: 'hairBlond', mane: 'hairBrown' }),
  pack_stalker: werewolf('pack_stalker', { star: 2, body: 'runner', coat: 'camel', mane: 'hairBrown' }),
  packlord: werewolf('packlord', { star: 3, body: 'runner', coat: 'camel', mane: 'hairDark' }),
  moon_priestess: werewolf('moon_priestess', { star: 1, body: 'seer', coat: 'horseGrey', mane: 'hairGrey' }),
  howling_seer: werewolf('howling_seer', { star: 2, body: 'seer', coat: 'horseGrey', mane: 'steel' }),
  voice_of_the_moon: werewolf('voice_of_the_moon', { star: 3, body: 'seer', coat: 'linen', mane: 'steel' }),
  hulking_brute: werewolf('hulking_brute', { star: 1, body: 'brute', coat: 'horseDark', mane: 'hairDark' }),
  ironhide: werewolf('ironhide', { star: 2, body: 'brute', coat: 'darkSteel', mane: 'night' }),
  moon_colossus: werewolf('moon_colossus', { star: 3, body: 'brute', coat: 'stone', mane: 'night' }),
  alpha: werewolf('alpha', { star: 1, body: 'alpha', coat: 'horseDark', mane: 'night' }),
  elder_alpha: werewolf('elder_alpha', { star: 2, body: 'alpha', coat: 'horseGrey', mane: 'hairGrey' }),
  wolf_king: werewolf('wolf_king', { star: 3, body: 'alpha', coat: 'darkSteel', mane: 'night' }),
};
