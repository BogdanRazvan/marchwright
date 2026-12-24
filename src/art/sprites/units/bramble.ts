/**
 * The Bramble Pact (specs 0128 and 0143): its six lines, in bud, in thorn and in bloom.
 */
import { bramble } from '../kit/bramble';

/** A squat imp in an acorn's cup behind a slab of bark. */
export const brambleImp = bramble({
  unit: 'bramble_imp',
  body: 'imp',
  bloom: 1,
  weapon: 'thornclub',
  style: 'melee',
  face: 'imp',
  colours: { skin: 'wood', hair: 'umber', flower: 'brambleThorn', light: 'ember' },
});

/** A thistle for hair, spikes round his shield. */
export const briarImp = bramble({
  unit: 'briar_imp',
  body: 'imp',
  bloom: 2,
  weapon: 'thornclub',
  style: 'melee',
  face: 'imp',
  colours: { skin: 'wood', hair: 'umber', flower: 'brambleViolet', light: 'ember' },
});

/** A horned helm of bark and a gate of woven briar. */
export const thornwarden = bramble({
  unit: 'thornwarden',
  body: 'imp',
  bloom: 3,
  weapon: 'thornclub',
  style: 'melee',
  face: 'imp',
  colours: { skin: 'wood', hair: 'umber', flower: 'brambleOchre', light: 'ember' },
});

/** A dryad under a closed bud. */
export const brambleArcher = bramble({
  unit: 'bramble_archer',
  body: 'dryad',
  bloom: 1,
  weapon: 'bow',
  style: 'shoot',
  face: 'maiden',
  colours: { skin: 'skinLight', hair: 'hairBrown', flower: 'brambleOchre', light: 'gold' },
});

/** The bud half open, her bow in leaf. */
export const thornstalker = bramble({
  unit: 'thornstalker',
  body: 'dryad',
  bloom: 2,
  weapon: 'bow',
  style: 'shoot',
  face: 'maiden',
  colours: { skin: 'skinTan', hair: 'rust', flower: 'brambleViolet', light: 'gold' },
});

/** A flower wider than her shoulders, a cloak of petals. */
export const thornMarksman = bramble({
  unit: 'thorn_marksman',
  body: 'dryad',
  bloom: 3,
  weapon: 'bow',
  style: 'shoot',
  face: 'maiden',
  colours: { skin: 'brambleTeal', hair: 'hairBlond', flower: 'brambleOchre', light: 'gold' },
});

/** Bent under the thicket she carries. */
export const briarCrone = bramble({
  unit: 'briar_crone',
  body: 'crone',
  bloom: 1,
  weapon: 'budstaff',
  style: 'spell',
  face: 'crone',
  colours: { skin: 'skinTan', hair: 'hairGrey', flower: 'brambleThorn', light: 'gold' },
});

/** Upright, briars risen behind her like a collar. */
export const thornMatriarch = bramble({
  unit: 'thorn_matriarch',
  body: 'crone',
  bloom: 2,
  weapon: 'thornstaff',
  style: 'spell',
  face: 'mother',
  colours: { skin: 'skinLight', hair: 'hairGrey', flower: 'brambleViolet', light: 'gold' },
});

/** Her gown is a rose the size of a barrel. */
export const motherOfBrambles = bramble({
  unit: 'mother_of_brambles',
  body: 'crone',
  bloom: 3,
  weapon: 'rosestaff',
  style: 'spell',
  face: 'mother',
  colours: { skin: 'brambleTeal', hair: 'crimson', flower: 'brambleThorn', light: 'gold' },
});

/** A hooded hunter behind a mask of bark, a hooked thorn in hand. */
export const brambleStalker = bramble({
  unit: 'bramble_stalker',
  body: 'stalker',
  bloom: 1,
  weapon: 'thornknife',
  style: 'melee',
  face: 'mask',
  colours: { skin: 'skinDark', hair: 'hairDark', flower: 'brambleThorn', light: 'gold' },
});

/** A thorn in each hand, a mane of red leaves. */
export const thornStalker = bramble({
  unit: 'thorn_stalker',
  body: 'stalker',
  bloom: 2,
  weapon: 'thornknife',
  pair: true,
  style: 'melee',
  face: 'mask',
  colours: { skin: 'skinDark', hair: 'rust', flower: 'brambleThorn', garb: 'moss', light: 'ember' },
});

/** Horned, a cloak of living briars, a scythe that is one great thorn. */
export const brambleReaper = bramble({
  unit: 'bramble_reaper',
  body: 'stalker',
  bloom: 3,
  weapon: 'thornscythe',
  style: 'melee',
  face: 'mask',
  colours: { skin: 'skinDark', hair: 'umber', flower: 'brambleThorn', garb: 'plum', light: 'ember' },
});

/** A young fey, his antlers still twigs. */
export const thorncaller = bramble({
  unit: 'thorncaller',
  body: 'lord',
  bloom: 1,
  weapon: 'nightstaff',
  style: 'spell',
  face: 'fey',
  colours: { skin: 'brambleTeal', hair: 'umber', flower: 'brambleBlue', garb: 'umber', light: 'frost' },
});

/** A stag's full spread of antlers, flowers at their roots. */
export const briarLord = bramble({
  unit: 'briar_lord',
  body: 'lord',
  bloom: 2,
  weapon: 'nightstaff',
  style: 'spell',
  face: 'fey',
  colours: { skin: 'brambleTeal', hair: 'hairGrey', flower: 'brambleViolet', garb: 'moss', light: 'magic' },
});

/** He floats on his roots before a turning wreath of thorns. */
export const briarCrown = bramble({
  unit: 'briar_crown',
  body: 'lord',
  bloom: 3,
  weapon: 'hand',
  style: 'spell',
  face: 'fey',
  colours: {
    skin: 'brambleTeal',
    hair: 'umber',
    flower: 'brambleBlue',
    garb: 'brambleViolet',
    light: 'magic',
  },
});

/** A hedge that got up, a rose burning in its ribs. */
export const brambleHeart = bramble({
  unit: 'bramble_heart',
  body: 'hedge',
  bloom: 1,
  weapon: 'fists',
  style: 'melee',
  face: 'hollow',
  colours: { skin: 'umber', hair: 'umber', flower: 'brambleThorn', light: 'gold' },
});

/** Slabs of bark, boughs over its shoulders. */
export const briarColossus = bramble({
  unit: 'briar_colossus',
  body: 'hedge',
  bloom: 2,
  weapon: 'fists',
  style: 'melee',
  face: 'hollow',
  colours: { skin: 'umber', hair: 'umber', flower: 'brambleViolet', light: 'ember' },
});

/** The whole thicket, in flower. */
export const thicketThatWalks = bramble({
  unit: 'thicket_that_walks',
  body: 'hedge',
  bloom: 3,
  weapon: 'fists',
  style: 'melee',
  face: 'hollow',
  colours: { skin: 'umber', hair: 'umber', flower: 'brambleOchre', light: 'gold' },
});
