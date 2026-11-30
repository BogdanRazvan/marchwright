/** Scout (templars): a mail coif over a gaunt, stubbled face, a light jerkin and spear, on a chestnut horse. */
import { humanoid } from '../kit/humanoid';

export const scout = humanoid({
  unit: 'scout',
  build: 'light',
  weapon: 'spear',
  style: 'melee',
  mount: { coat: 'horseChestnut', mane: 'horseChestnut' },
  head: `
    ...eeeeee...
    ..efffffffg.
    .effffffffgg
    .effkkkkkfg.
    effkllllllk.
    efklllmmmmll
    efklllllolll
    efklllllllll
    efflmmllllm.
    .ffmlmmmmml.
    .gfgmmmmmm..
    ..gggnnnn...
  `,
  colours: {
    armour: 'leather',
    legs: 'umber',
    feet: 'leather',
    garb: 'crimson',
    trim: 'gold',
    skin: 'skinTan',
    hair: 'hairDark',
    headwear: 'steel',
    heapHead: 'steel',
  },
});
