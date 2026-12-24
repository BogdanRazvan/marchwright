/**
 * Faces of the Bramble Pact (spec 0143), 13 wide. k l m skin, r the brows, E the white of an eye, F its pupil,
 * a b the light in the eyes, w x y bark, W z d pale thorn, ~ ! ? rose red.
 */
import { part } from '../build';

const art = (block: string): readonly string[] => part('', block).rows;

export type BrambleFace = 'imp' | 'maiden' | 'crone' | 'mother' | 'mask' | 'fey' | 'hollow';
export const BRAMBLE_FACES: Readonly<Record<BrambleFace, readonly string[]>> = {
  /** Wide, sly and all teeth. */
  imp: art(`
    ....kkkkk....
    ..kkkkkkkkl..
    .kkkkkkkkkll.
    krrkkkkkkrrl.
    kkrrrkkrrrkll
    kaaorkkraaoll
    kaaookkoaaoll
    lkkkkllkkkkll
    lkkkklmkkkllm
    .loWzWzWzWol.
    .lkooooooolm.
    ..lkkkkkkmm..
    ....lmmmm....
  `),
  maiden: art(`
    ....kkkkkk...
    ..kkkkkkkkk..
    .kkkkkkkkkkl.
    .kkkkkkkkkkl.
    .krrkkkkrrkl.
    .koEFkkoEFkl.
    .kkEFkkkEFkl.
    .kkkkklkkkll.
    .l~kkkkkk~l..
    ..kkk!!kkl...
    ...lkkkkl....
    ....llll.....
  `),
  /** Eyes shut in wrinkles over a hooked nose. */
  crone: art(`
    ....kkkkkk...
    ..kkkkkkkkl..
    .kkklllkkkkl.
    .kkkkkkklklk.
    .krrrkkkrrrk.
    .koookkkkooo.
    .lkkkkkkklkk.
    .kmmkkkkkkkkk
    .mkkkkkklmllk
    ..lkkooookmmm
    ..mlkkkkkl...
    ...mlkkkkl...
    ....mmmmm....
  `),
  /** Calm, pale, a rose thorn painted under each eye. */
  mother: art(`
    ....kkkkkk...
    ..kkkkkkkkk..
    .kkkkk~kkkkl.
    .kkkkkkkkkkl.
    .rrrkkkkrrrl.
    .kooFkkooFkl.
    .kkkkkkkkkkl.
    .kk!kkkkk!kl.
    .lk!kklkk!l..
    ..kkkkkkkkl..
    ..lkk!!!kl...
    ...llkkll....
    ....llll.....
  `),
  /** A mask of bark with two slits of light. */
  mask: art(`
    ....wwwwww...
    ..wwwxwwwwx..
    .wwwwxwwwwxx.
    .wxwwwwwwxwx.
    .yaawwwwaayx.
    .wyaaawaaayx.
    .wwyywwyywxx.
    .xwwwwxwwwxy.
    ..xwwwxwwxy..
    ..xwywywyxy..
    ...xwwwxxy...
    ....xxxy.....
    .....yy......
  `),
  /** Long and proud, eyes alight. */
  fey: art(`
    ....kkkkkk...
    ..kkkkkkkkl..
    .kkkkkkkkkkl.
    .kkkkkkkkkkl.
    .rrkkkkkkrrl.
    .korrkkrrokl.
    .loaakkoaakl.
    .lkkkkkkkkl..
    ..kklkklkkl..
    ..lkkkllkkl..
    ..lkkooookl..
    ...lkkkkkl...
    ....lkkkm....
    .....lmm.....
  `),
  /** Nothing in the hedge but two lights. */
  hollow: art(`
    ...ooooooo...
    ..ooooooooo..
    .ooooooooooo.
    .oaooooooaoo.
    .oaaaoooaaao.
    .ooWaaoaaWoo.
    .oooaaoaaooo.
    .ooooooooooo.
    .oWoWoWoWoo..
    ..ooooooooo..
    ...oWoWoWo...
    ....ooooo....
  `),
};
