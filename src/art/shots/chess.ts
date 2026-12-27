import { comet, drawn, hurled, type ShotArt } from './brush';

/** The Chess Court: bishops slide a carved piece down the diagonal. */
export const chess: Readonly<Record<string, ShotArt>> = {
  bishop: hurled('...w...\n..www..\n..wkw..\n.wwkww.\n..www..\n...w...\n..www..\n.vwwwv.\nvvvvvvv', {
    spin: 2,
    burst: 'wv',
    trail: 'w',
  }),
  archbishop: comet({ r: 5, ramp: 'oyYW', tail: 'wake', len: 11, sign: '..w..\n.wkw.\n.www.\n..w..\n.vvv.' }),
  cardinal_of_squares: drawn(
    [
      '....kk....\n...kkkk...\n..wwkkww..\n.wwwwwwww.\nkkwwyywwkk\nkkwwyywwkk\n.wwwwwwww.\n..wwkkww..\n...kkkk...\n....kk....',
      '....ww....\n...wwww...\n..kkwwkk..\n.kkkkkkkk.\nwwkkyykkww\nwwkkyykkww\n.kkkkkkkk.\n..kkwwkk..\n...wwww...\n....ww....',
    ],
    { fly: 'upright', trail: 'y', motes: 'w', burst: 'wky' },
  ),
};
