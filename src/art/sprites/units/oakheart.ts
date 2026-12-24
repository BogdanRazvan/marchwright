import { oaken } from '../kit/oaken';

/** A broad young oak, its crown blowing away in the wind. */
export const oakheart = oaken({ unit: 'oakheart', tree: 'young', colours: { bark: 'umber', light: 'gold' } });

/** Black with age: bare boughs, bracket fungus, a beard of lichen and an owl. */
export const elderOak = oaken({
  unit: 'elder_oak',
  tree: 'elder',
  colours: { bark: 'horseDark', light: 'ember' },
});

/** White as birch under a golden dome, a light burning in its heart. */
export const worldTree = oaken({
  unit: 'world_tree',
  tree: 'world',
  colours: { bark: 'linen', light: 'gold' },
});

/** What grows where the World Tree falls: all eyes and leaves. */
export const oakSapling = oaken({
  unit: 'oak_sapling',
  tree: 'sapling',
  colours: { bark: 'umber', light: 'gold' },
});
