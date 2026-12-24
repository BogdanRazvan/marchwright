/**
 * The Mirror Order (specs 0123 and 0155): six lines, a body to each, drawn by `mirrorfolk()`, and the glass shards
 * the Kaleidoscope's line splits off. The glass gets into them with each star.
 */
import { mirrorfolk } from '../kit/mirrorfolk';

// ---------- the Glass Novice's line: something to stand behind ----------

export const glassNovice = mirrorfolk({
  unit: 'glass_novice',
  star: 1,
  body: 'ward',
  weapon: 'glassblade',
  face: 'boy',
  gear: 'crop',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const mirrorMonk = mirrorfolk({
  unit: 'mirror_monk',
  star: 2,
  body: 'ward',
  weapon: 'silverstaff',
  face: 'calm',
  gear: 'cowl',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const speculum = mirrorfolk({
  unit: 'speculum',
  star: 3,
  body: 'ward',
  weapon: 'glasspike',
  gear: 'speculum',
});

// ---------- the Shard Thrower's line: broken on purpose ----------

export const shardThrower = mirrorfolk({
  unit: 'shard_thrower',
  star: 1,
  body: 'shard',
  weapon: 'splinter',
  face: 'grin',
  gear: 'fringe',
  skin: 'skinTan',
  hair: 'hairBlond',
});

export const glassArcher = mirrorfolk({
  unit: 'glass_archer',
  star: 2,
  body: 'shard',
  weapon: 'glassbow',
  face: 'sharp',
  gear: 'braid',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const prismArcher = mirrorfolk({
  unit: 'prism_archer',
  star: 3,
  body: 'shard',
  weapon: 'glassbow',
  face: 'clear',
  gear: 'prisms',
});

// ---------- the Lens Grinder's line: a matter of focus ----------

export const lensGrinder = mirrorfolk({
  unit: 'lens_grinder',
  star: 1,
  body: 'lens',
  weapon: 'lensstaff',
  face: 'old',
  gear: 'loupe',
  skin: 'skinTan',
  hair: 'hairGrey',
});

export const lanternLens = mirrorfolk({
  unit: 'lantern_lens',
  star: 2,
  body: 'lens',
  weapon: 'lanternpole',
  face: 'spectacled',
  gear: 'lamphat',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const sunLens = mirrorfolk({
  unit: 'sun_lens',
  star: 3,
  body: 'lens',
  weapon: 'burningstaff',
  gear: 'sunlens',
});

// ---------- the Silvered Sister's line: two lights ----------

export const silveredSister = mirrorfolk({
  unit: 'silvered_sister',
  star: 1,
  body: 'sister',
  weapon: 'handglass',
  face: 'kind',
  gear: 'wimple',
  skin: 'skinLight',
});

export const mirrorSaint = mirrorfolk({
  unit: 'mirror_saint',
  star: 2,
  body: 'sister',
  weapon: 'twinstaff',
  face: 'serene',
  gear: 'veil',
  skin: 'skinLight',
});

export const lookingGlassAbbess = mirrorfolk({
  unit: 'looking_glass_abbess',
  star: 3,
  body: 'sister',
  weapon: 'glasscrozier',
  face: 'abbess',
  gear: 'mooncrown',
});

// ---------- the Echo's line: whoever you are ----------

export const echo = mirrorfolk({
  unit: 'echo',
  star: 1,
  body: 'echo',
  weapon: 'echoblade',
  face: 'mask',
  gear: 'hood',
  skin: 'skinLight',
});

export const doppel = mirrorfolk({
  unit: 'doppel',
  star: 2,
  body: 'echo',
  weapon: 'doppelblade',
  face: 'half',
  gear: 'halfhood',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const perfectCopy = mirrorfolk({
  unit: 'perfect_copy',
  star: 3,
  body: 'echo',
  weapon: 'truecopy',
  face: 'copy',
  gear: 'glasscrown',
});

// ---------- the Kaleidoscope Child's line: what light does in the dark ----------

export const kaleidoscopeChild = mirrorfolk({
  unit: 'kaleidoscope_child',
  star: 1,
  body: 'glass',
  weapon: 'hand',
  face: 'child',
  gear: 'crystals',
});

export const kaleidoscope = mirrorfolk({
  unit: 'kaleidoscope',
  star: 2,
  body: 'glass',
  weapon: 'hand',
  face: 'pane',
  gear: 'panes',
});

export const theShatteredOne = mirrorfolk({
  unit: 'the_shattered_one',
  star: 3,
  body: 'glass',
  weapon: 'hand',
  face: 'broken',
  gear: 'adrift',
});

// ---------- a piece ----------

export const glassShard = mirrorfolk({ unit: 'glass_shard', star: 1, body: 'sliver', weapon: 'hand' });
