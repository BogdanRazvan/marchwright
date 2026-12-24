/** The Hollow King (barrow): a gold crown on a bare skull, a robe hung open on the ribs, grave chains, and hands made to drag. Twice a human's size. */
import { undead } from '../kit/undead';

export const hollowKing = undead({
  unit: 'hollow_king',
  body: 'skeleton',
  weapon: 'claws',
  face: 'skull',
  gear: 'crown',
  style: 'melee',
  team: 'cape',
  robe: true,
  cape: 'long',
  tall: 3,
  trinkets: ['chains', 'beard'],
  scale: 2,
  colours: { garb: 'grave', trim: 'linen', armour: 'umber', headwear: 'gold', eyes: 'ember' },
});
