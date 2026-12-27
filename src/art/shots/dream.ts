import { arrow, comet, drawn, tossed, type ShotArt } from './brush';

/** The Dreamwalkers: sheep, sand and eyes that will not close. */
export const dream: Readonly<Record<string, ShotArt>> = {
  sleeper: drawn(
    [
      'BBBB....\n..B.....\n.B..www.\nBBBB..w.\n.....w..\n....www.',
      '.BBBB...\n...B....\n..B.www.\n.BBBB.w.\n.....w..\n....www.',
    ],
    { fly: 'upright', motes: 'B', burst: 'wB' },
  ),
  lucid: comet({ r: 4, ramp: 'npIW', tail: 'ribbon', len: 10, sign: '.Y.\nYWY\n.Y.' }),
  oneiromancer: comet(
    { r: 6, ramp: 'npPW', tail: 'sparks', len: 14, sign: '..YY.\n.YY..\nYYY..\n.YY..\n..YY.' },
    { burst: 'YPpW' },
  ),
  counting_sheep: drawn(
    [
      '..wwww...\n.wwWWwwkk\nwwWWwwkWk\nwwwwwwkk.\n.wwwww...\n.k...k...',
      '..wwww...\n.wwWWwwkk\nwwWWwwkWk\nwwwwwwkk.\n.wwwww...\n..k.k....',
    ],
    { arc: [0.35, 0.16, 1.4], motes: 'w', burst: 'wWv' },
  ),
  ram_of_dreams: drawn(
    [
      '...wwwww.vv..\n..wwWWwwvoov.\n.wwWWwwwovvko\n.wwwwwwwoovkk\n..wwwwww.oo..\n..k.k.k.k....',
      '...wwwww.vv..\n..wwWWwwvoov.\n.wwWWwwwovvko\n.wwwwwwwoovkk\n..wwwwww.oo..\n.k.k...k.k...',
    ],
    { trail: 'w', motes: 'w', burst: 'wWo' },
  ),
  golden_fleece: drawn(
    [
      '...yyyyy.oo..\n..yYWYyyoYYo.\n.yYWYyyyYookY\n.yyyyyyyoYokk\n..yyyyyy.YY..\n..o.o.o.o....',
      '...yyyyy.oo..\n..yYWYyyoYYo.\n.yYWYyyyYookY\n.yyyyyyyoYokk\n..yyyyyy.YY..\n.o.o...o.o...',
    ],
    { trail: 'Y', motes: 'y', burst: 'YyWo' },
  ),
  sandman: comet({ r: 3, ramp: 'uaAW', tail: 'puffs', len: 10 }, { burst: 'Aau' }),
  dustman: tossed('...uu...\n..uAAu..\n...uu...\n..aaaa..\n.aAaaau.\naAaaaaau\naaaaaaau\n.uuuuuu.', {
    motes: 'A',
    burst: 'Aau',
  }),
  the_sandman: drawn(
    [
      'A..a.AAa....\n.aAAaaAAAa..\na.AaaAaaAAA.\n.aAAAAWAAAAA\nA.aaAaaAAAa.\n.a.AAaAAaa..\n..a..aA.....',
      '.A..aAAa....\na.aAAaAAAa..\n.aAaaaAaAAA.\nA.aAAAWAAAAA\n.aAaaAaAAAa.\na..AAaAAaa..\n.A..aA......',
    ],
    { bare: true, trail: 'A', motes: 'a', burst: 'WAau' },
  ),
  insomniac: drawn('..mrm..\n.WWWWW.\nWWbbBWW\nWWbkbWW\nWWbbbWW\n.WWWWW.\n..mrm..', {
    fly: 'upright',
    trail: 'R',
    burst: 'Wrb',
  }),
  watcher: arrow(
    { head: 'eye', tail: 'streamer', len: 9, shaft: 'pq', tip: 'qPc', feather: 'Pp' },
    { burst: 'WPp', trail: 'P' },
  ),
  the_unsleeping: comet(
    { r: 6, ramp: 'mrWW', tail: 'ribbon', len: 13, sign: '..yyy..\n.yykyy.\nyykkkyy\n.yykyy.\n..yyy..' },
    { burst: 'WryR' },
  ),
};
