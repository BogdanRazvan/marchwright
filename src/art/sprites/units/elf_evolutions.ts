/**
 * The Elves' 2 and 3 star people and the stag of the Hunt (specs 0113 and 0144): the second star wears the wild's
 * marks, behind the third stands its spirit.
 */
import { elven } from '../kit/elven';

/** Hawk's feathers at her brow and shoulder, the gale curling about her. */
export const galebow = elven({
  unit: 'galebow',
  body: 'archer',
  wild: 2,
  weapon: 'bow',
  face: 'maid',
  colours: {
    skin: 'skinLight',
    hair: 'hairDark',
    garb: 'sylvan',
    legs: 'cloth',
    haft: 'linen',
    light: 'frost',
  },
});

/** A fan of arrows made of storm behind her, a diadem of gold feathers. */
export const stormbow = elven({
  unit: 'stormbow',
  body: 'archer',
  wild: 3,
  weapon: 'bow',
  face: 'maid',
  colours: { skin: 'skinTan', hair: 'hairGrey', garb: 'sylvan', legs: 'linen', haft: 'gold', light: 'frost' },
});

/** A hunting bird's mask, crow feathers on hood and shoulder. */
export const manhunter = elven({
  unit: 'manhunter',
  body: 'ranger',
  wild: 2,
  weapon: 'bow',
  face: 'beaked',
  colours: {
    skin: 'skinTan',
    hair: 'hairDark',
    garb: 'umber',
    legs: 'hairDark',
    haft: 'umber',
    light: 'ember',
  },
});

/** White hooded and bloodless, a wolf's ghost at his shoulder. */
export const paleHunter = elven({
  unit: 'pale_hunter',
  body: 'ranger',
  wild: 3,
  weapon: 'bow',
  face: 'pale',
  colours: {
    skin: 'skinLight',
    hair: 'hairGrey',
    garb: 'linen',
    legs: 'stone',
    haft: 'linen',
    light: 'frost',
  },
});

/** Longer blades, silver chimes in white hair. */
export const swordsinger = elven({
  unit: 'swordsinger',
  body: 'dancer',
  wild: 2,
  weapon: 'songblade',
  face: 'dancer',
  colours: { skin: 'skinLight', hair: 'hairGrey', garb: 'linen', legs: 'linen', light: 'frost' },
});

/** The full moon behind her, a crescent in each hand. */
export const moonblade = elven({
  unit: 'moonblade',
  body: 'dancer',
  wild: 3,
  weapon: 'moonsickle',
  face: 'dancer',
  colours: { skin: 'skinDark', hair: 'hairDark', garb: 'sylvan', legs: 'linen', light: 'frost' },
});

/** Pitcher plants nodding over his brow, spores on the air. */
export const briarmage = elven({
  unit: 'briarmage',
  body: 'weaver',
  wild: 2,
  weapon: 'podstaff',
  face: 'lord',
  colours: { skin: 'skinDark', hair: 'hairDark', garb: 'horseDark', legs: 'umber', light: 'magic' },
});

/** Two old roots risen beside him, each with a jaw of leaves, and a crown of gold thorns. */
export const thornking = elven({
  unit: 'thornking',
  body: 'weaver',
  wild: 3,
  weapon: 'rootstaff',
  face: 'lord',
  colours: { skin: 'skinLight', hair: 'hairGrey', garb: 'linen', legs: 'umber', light: 'magic' },
});

/** A boar's skull on his shoulder, a bow of antler. */
export const beastcaller = elven({
  unit: 'beastcaller',
  body: 'hunter',
  wild: 2,
  weapon: 'bow',
  face: 'lord',
  colours: { skin: 'skinDark', hair: 'rust', garb: 'umber', legs: 'leather', haft: 'linen', light: 'ember' },
});

/** Antlers broad as a door, a red beard, a lord's cloak. */
export const lordOfTheHunt = elven({
  unit: 'lord_of_the_hunt',
  body: 'hunter',
  wild: 3,
  weapon: 'bow',
  face: 'lord',
  colours: { skin: 'skinLight', hair: 'rust', garb: 'sylvan', legs: 'umber', haft: 'gold', light: 'gold' },
});

/** Pale as birch, its antlers alight and still in leaf. */
export const greatStag = elven({
  unit: 'great_stag',
  body: 'stag',
  wild: 3,
  weapon: 'antlers',
  face: 'lord',
  colours: {
    skin: 'skinTan',
    hair: 'hairDark',
    garb: 'cloth',
    legs: 'darkSteel',
    haft: 'wood',
    light: 'gold',
  },
});
