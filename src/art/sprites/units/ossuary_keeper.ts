/** Ossuary Keeper (barrow): the crowned keeper of the bones, a scythe and a robe of rags. */
import { undead } from '../kit/undead';

export const ossuaryKeeper = undead({
  unit: 'ossuary_keeper',
  body: 'skeleton',
  weapon: 'scythe',
  face: 'skull',
  gear: 'spikes',
  style: 'spell',
  team: 'robe',
  robe: true,
  trinkets: ['bones', 'spines'],
  colours: {
    garb: 'grave',
    trim: 'grave',
    haft: 'linen',
  },
});
