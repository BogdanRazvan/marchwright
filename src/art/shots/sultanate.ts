import { arrow, comet, drawn, hurled, type ShotArt } from './brush';

/** The Sun Sultanate: desert arrows, sunfire and bottled spirits. */
export const sultanate: Readonly<Record<string, ShotArt>> = {
  camel_archer: arrow(
    { head: 'leaf', tail: 'short', len: 10, shaft: 'a', tip: 'ohy', feather: 'cz' },
    { burst: 'ahc' },
  ),
  dune_rider: arrow(
    { head: 'crescent', tail: 'plain', len: 11, shaft: 'us', tip: 'hHc', feather: 'aA' },
    { burst: 'HAa', trail: 'A' },
  ),
  horse_lord: arrow(
    { head: 'sun', tail: 'long', len: 12, shaft: 'oy', tip: 'yYf', feather: 'cC' },
    { burst: 'YyC', trail: 'Y', motes: 'y' },
  ),
  sun_priestess: comet({ r: 3, ramp: 'foyW', tail: 'wake', len: 9 }, { burst: 'Yyf' }),
  solar_oracle: hurled(
    '.....f.....\n..f..F..f..\n...FyyyF...\n..FyYYYyF..\nfFyYWWWYyFf\n..FyYYYyF..\n...FyyyF...\n..f..F..f..\n.....f.....',
    { arc: [0, 0.03, 0.25], spin: 1.2, bare: true, trail: 'F', burst: 'YFf' },
  ),
  high_priestess: comet(
    { r: 6, ramp: 'ofYW', tail: 'flame', len: 14, ring: 'c', sign: '.cWc.\nWWkWW\n.WWW.' },
    { burst: 'WYFc' },
  ),
  djinn_binder: comet({ r: 4, ramp: 'zcCW', tail: 'puffs', len: 12 }, { burst: 'CcW' }),
  lamp_keeper: hurled(
    '....yy.......\n...yyyy......\no.oyYYyyyy..y\no.yYyyyyyyyyy\n.oyyyyyyyyy..\n...oyyyyo....\n..oooooooo...',
    { spin: 1.6, trail: 'c', motes: 'C', burst: 'YyCc' },
  ),
  master_of_djinn: drawn(
    [
      'zc...ccc......\n.zcccCCCccc...\nz..cCCWCCWCcCC\n.zccCCCCCCCCyy\nz..ccCCCkkCc..\n.zc..cccCcc...',
      '.zc..ccc......\nz.cccCCCccc...\n.zcCCCWCCWCcCC\nz..cCCCCCCCCyy\n.zcccCCCkkCc..\nz....cccCcc...',
    ],
    { bare: true, trail: 'C', motes: 'c', burst: 'WCcy' },
  ),
  grand_vizier: drawn('.rrrrrrrrrr.\nyrRryRRyrRry\nyrryrccryrry\nyrRryRRyrRry\n.rrrrrrrrrr.', {
    fly: 'sway',
    trail: 'y',
    burst: 'ryc',
  }),
  shadow_vizier: comet(
    { r: 5, ramp: 'kqpP', tail: 'flame', len: 13, sign: 'YYY..\n..YY.\n...Y.\n..YY.\nYYY..' },
    { burst: 'PpqY' },
  ),
  vizier_of_night: drawn(
    [
      'q.qqq.........\n.qnnnqqqq.....\nqnnYnnnnnqqW..\nnnnnnWnnYnnWWW\nqnnnnnnnnqqW..\n.qnYnqqqq.....\nq.qqq.........',
      '.qqq..........\nqqnnnqqqq.....\n.qnnnnYnnqqW..\nqnYnnnnnWnnWWW\n.qnnnnnnnqqW..\nqqnnWqqqq.....\n.qqq..........',
    ],
    { bare: true, trail: 'p', motes: 'Y', burst: 'WYpn' },
  ),
};
