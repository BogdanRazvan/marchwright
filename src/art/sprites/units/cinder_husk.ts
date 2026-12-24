/** Cinder Husk (spec 0153): a soldier burnt to bone and char, bent over a blade that still glows. */
import { templar } from '../kit/templar';

export const cinderHusk = templar({
  unit: 'cinder_husk',
  body: 'yeoman',
  weapon: 'sword',
  style: 'melee',
  face: 'skull',
  team: 'surcoat',
  stoop: 4,
  tall: -2,
  trinkets: ['embers', 'rope'],
  colours: { garb: 'umber', armour: 'darkSteel', trim: 'ember', legs: 'darkSteel', blade: 'ember' },
});
