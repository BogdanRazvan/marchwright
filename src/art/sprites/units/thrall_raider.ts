/** Thrall Raider (northmen): bare head, straw-blond braids and a full beard, a fur mantle, a hand axe and a round shield. */
import { humanoid } from '../kit/humanoid';

export const thrallRaider = humanoid({
  unit: 'thrall_raider',
  build: 'light',
  weapon: 'axe',
  offhand: 'shield_round',
  style: 'melee',
  head: `
    ....hhhhhh...
    ..hhhhhhhhi..
    .hhhhhhhhhhi.
    .hhhkkkkkkhi.
    hhhkllllllkh.
    hhkllmmmmll..
    hikklllolloll
    hikllllllllll
    hihhhhhhhhhl.
    .ihhhihhhhhh.
    .jhihhhhhhhh.
    ..jhiihhhhh..
    ..jhjiihhhi..
    ...j.jjiii...
  `,
  colours: {
    armour: 'umber',
    legs: 'leather',
    feet: 'leather',
    garb: 'umber',
    trim: 'darkSteel',
    skin: 'skinLight',
    hair: 'hairBlond',
    heapHead: 'hairBlond',
  },
});
