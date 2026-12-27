import { arrow, comet, drawn, hurled, type ShotArt } from './brush';

/** The Hourglass Monks: sand, noon and arrows shot tomorrow. */
export const hourglass: Readonly<Record<string, ShotArt>> = {
  chronicler: arrow(
    { head: 'leaf', tail: 'short', len: 11, shaft: 'a', tip: 'oyw', feather: 'wv', wrap: 'k' },
    { burst: 'yow' },
  ),
  prophet: arrow(
    { head: 'eye', tail: 'long', len: 11, shaft: 'yo', tip: 'oyb', feather: 'BC' },
    { trail: 'C', burst: 'YCo' },
  ),
  the_foreseer: arrow(
    { head: 'star', tail: 'streamer', len: 14, shaft: 'CB', tip: 'CWy', feather: 'yY' },
    { bare: true, trail: 'C', motes: 'C', burst: 'WCyB' },
  ),
  sand_novice: comet({ r: 3, ramp: 'uaAY', tail: 'sparks', len: 10 }, { burst: 'Aau' }),
  time_monk: hurled('sssssss\n.aAAAa.\n..aAa..\n...A...\n..a.a..\n.a.A.a.\naaAAAaa\nsssssss', {
    spin: 1.6,
    trail: 'A',
    burst: 'Aas',
  }),
  abbot_of_hours: hurled(
    'oyyyyyyyo\n.CAAAAAC.\n.CCAAACC.\n..CCACC..\n...CAC...\n..CCACC..\n.CC.A.CC.\n.CAAAAAC.\noyyyyyyyo',
    { spin: 1.6, trail: 'Y', motes: 'A', burst: 'YACo' },
  ),
  sundial_keeper: drawn(
    '....y....\n.y..y..y.\n..yyYyy..\n..yYWYy..\nyyYWWWYyy\n..yYWYy..\n..yyYyy..\n.y..y..y.\n....y....',
    { fly: 'spin', spin: 1, bare: true, trail: 'Y', burst: 'YyW' },
  ),
  noon_priest: drawn(
    [
      '..oooooFFF....\noooyyyYYYYYYF.\nyyYYWWWWWWWWWW\noooyyyYYYYYYF.\n..oooooFFF....',
      '...ooooooFF...\n.ooyyyYYYYYYF.\noyYYWWWWWWWWWW\n.ooyyyYYYYYYF.\n...ooooooFF...',
    ],
    { bare: true, trail: 'Y', motes: 'y', burst: 'WYyF' },
  ),
  high_noon: comet(
    { r: 6, ramp: 'foyW', tail: 'wake', len: 15, ring: 'Y', sign: '..s..\n..s..\n..sss' },
    { burst: 'WYyf' },
  ),
  child_of_yesterday: hurled('..hh..\n.oyyo.\noyWWyo\nyWkWWy\nyWkkWy\noyWWyo\n.oyyo.', {
    spin: 2,
    burst: 'yWo',
    trail: 'Y',
  }),
  old_man_of_tomorrow: drawn(
    'ooo............\noyyyo...yyyyy..\noo.oyyyyo.okkkk\noyyyo...yyyyy..\nooo............',
    { trail: 'y', burst: 'yok', motes: 'A' },
  ),
  the_eternal: drawn(
    [
      '..CCC.....CCC..\n.CWWWC...CWWWC.\nCW...WC.CW...WC\nCW....CWC....WC\nCW...WC.CW...WC\n.CWWWC...CWWWC.\n..CCC.....CCC..',
      '..yyy.....yyy..\n.yWWWy...yWWWy.\nyW...Wy.yW...Wy\nyW....yWy....Wy\nyW...Wy.yW...Wy\n.yWWWy...yWWWy.\n..yyy.....yyy..',
    ],
    { bare: true, trail: 'C', motes: 'y', burst: 'WCyY' },
  ),
};
