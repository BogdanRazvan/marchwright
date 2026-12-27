import { arrow, comet, drawn, hurled, tossed, type ShotArt } from './brush';

/** The Barrow Host: bone arrows, grave gifts and stolen souls. */
export const barrow: Readonly<Record<string, ShotArt>> = {
  bone_archer: arrow(
    { head: 'leaf', tail: 'ragged', len: 11, shaft: 'w', tip: 'vwv', feather: 'vK' },
    { burst: 'wvK' },
  ),
  deadeye: arrow(
    { head: 'skull', tail: 'ragged', len: 13, shaft: 'wv', tip: 'vwv', feather: 'eK' },
    { burst: 'wvG', trail: 'G' },
  ),
  wraith_archer: arrow(
    { head: 'moon', tail: 'streamer', len: 11, shaft: 'cC', tip: 'cCW', feather: 'zc' },
    { bare: true, motes: 'c', burst: 'WCc', trail: 'c' },
  ),
  risen_archer: arrow(
    { head: 'bodkin', tail: 'bare', len: 9, shaft: 'S', tip: 'uot', feather: 'S', wrap: 'v' },
    { burst: 'uS' },
  ),
  bone_priest: comet({ r: 3, ramp: 'ezGW', tail: 'puffs', len: 9 }),
  bone_bishop: comet({
    r: 5,
    ramp: 'eegG',
    tail: 'flame',
    len: 10,
    sign: '.www.\nwwwww\nwkwkw\nwwwww\n.w.w.',
  }),
  charnel_pontiff: comet({
    r: 6,
    ramp: 'zecC',
    tail: 'flame',
    len: 13,
    sign: 'y.y.y\nyyyyy\nwwwww\nwkwkw\nwwwww\n.w.w.',
  }),
  gravedigger: tossed('..Ss.g..\n.SsssSg.\nSsSwsssS\nSssssSsS\n.SsSsss.\n..SSsS..', {
    burst: 'sSg',
    motes: 'S',
  }),
  bone_collector: hurled('ww.......ww\nwwwwwwwwwww\n.vvvvvvvvv.\nvv.......vv', { burst: 'wv', trail: 'v' }),
  ossuary_keeper: hurled(
    'ww.....ww\nwww...www\n.www.www.\n..wwwww..\n...vwv...\n..vvvvv..\n.vvv.vvv.\nvvv...vvv\nvv.....vv',
    { burst: 'wwv', trail: 'v' },
  ),
  pale_empress: comet(
    {
      r: 7,
      ramp: 'zcCW',
      tail: 'ribbon',
      len: 16,
      ring: 'w',
      sign: '.wwwww.\nwwwwwww\nwkkwkkw\nwkkwkkw\nwwwkwww\n.wwwww.\n.wkwkw.',
    },
    { burst: 'WCcw' },
  ),
  plague_bearer: comet({ r: 3, ramp: 'eegG', tail: 'sparks', len: 7 }, { arc: [0.25, 0.1, 1], burst: 'Gge' }),
  pestilent: tossed('..ss..\n..vv..\n..ww..\n.wGGw.\nwGggGw\nwgGggw\nwggggw\n.wwww.', {
    burst: 'GgHe',
    motes: 'g',
  }),
  plague_lord: drawn(
    [
      '.k..k...k.\nkhk..k.khk\n..k.kkk.k.\n.k.kGkGkk.\nkhkkkkkk..\n.k.kkk.khk\n..k...k.k.',
      '..k...k...\n.khk.khk.k\nk.kkkkk..k\n.kkGkGkkk.\nk.kkkkk.k.\n.khk.k.khk\n..k..kk.k.',
    ],
    { fly: 'upright', bare: true, motes: 'k', burst: 'kKG' },
  ),
  necromancer: comet({ r: 4, ramp: 'qpPW', tail: 'puffs', len: 11 }),
  lich: comet({ r: 5, ramp: 'nbBW', tail: 'wake', len: 11, sign: '.www.\nwBwBw\nwwwww\n.w.w.' }),
  archlich: comet({
    r: 6,
    ramp: 'qpPW',
    tail: 'flame',
    len: 14,
    ring: 'C',
    sign: '.www.\nwwwww\nwCwCw\nwwwww\n.wkw.',
  }),
};
