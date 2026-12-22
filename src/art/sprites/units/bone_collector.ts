/** Bone Collector (barrow): a cowled gatherer, a sickle to cut and bones at the belt. */
import { undead } from '../kit/undead';

export const boneCollector = undead({
  unit: 'bone_collector',
  body: 'skeleton',
  weapon: 'sickle',
  face: 'jawless',
  gear: 'hood',
  style: 'spell',
  team: 'hood',
  trinkets: ['bones'],
  cape: 'ragged',
  colours: {
    garb: 'grave',
    trim: 'grave',
  },
});
