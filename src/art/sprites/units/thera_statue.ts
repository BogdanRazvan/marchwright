/** Stone Statue (empire): a temple guardian in cracked stone, moss on his shoulders, light in his eyes, a moon spade. */
import { dynasty } from '../kit/dynasty';

export const theraStatue = dynasty({
  unit: 'thera_statue',
  body: 'monk',
  weapon: 'spade',
  style: 'melee',
  face: 'stone',
  gear: 'curls',
  team: 'shawl',
  bulk: 2,
  trinkets: ['moss'],
  colours: { garb: 'stone', armour: 'moss', trim: 'trimEmpire', skin: 'stone', hair: 'stone', legs: 'stone' },
});
