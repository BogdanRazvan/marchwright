import { arrow, comet, drawn, HIGH, tossed, type ShotArt } from './brush';

/** The Oathbound: plain arrows for plain archers, and light for the clergy. */
export const templars: Readonly<Record<string, ShotArt>> = {
  foot_archer: arrow(
    { head: 'leaf', tail: 'plain', len: 10, shaft: 's', tip: 'hHh', feather: 'wv' },
    { burst: 'Hhs' },
  ),
  longbowmen: arrow(
    { head: 'bodkin', tail: 'long', len: 16, shaft: 'st', tip: 'dHd', feather: 'Wb' },
    { burst: 'HhB', trail: 'W' },
  ),
  crossbowmen: arrow(
    { head: 'broad', tail: 'band', len: 7, shaft: 'S', tip: 'dhH', feather: 'td' },
    { burst: 'Hhd', arc: [0.05, 0.03, 0.25] },
  ),
  monk: comet({ r: 3, ramp: 'oyYW', tail: 'sparks', len: 7 }, { burst: 'WYy' }),
  priest: drawn('...yy...\n...yy...\n.yyYYyy.\n.yYWWYy.\n...Yy...\n...Yy...\n...yy...\n...yy...', {
    fly: 'upright',
    bare: true,
    trail: 'Y',
    burst: 'WYy',
  }),
  cardinal: comet(
    {
      r: 5,
      ramp: 'mryY',
      tail: 'wake',
      len: 13,
      ring: 'Y',
      sign: '..W..\n..W..\nWWWWW\n..W..\n..W..\n..W..',
    },
    { burst: 'WYyr' },
  ),
  ballista: arrow(
    { head: 'broad', tail: 'split', len: 24, shaft: 'st', tip: 'dHr', feather: 'rm', wrap: 'h' },
    { burst: 'Hhst', arc: [0, 0.015, 0.12], motes: 'v' },
  ),
  catapult: tossed(
    '...hhhh...\n.hhHHhhhh.\nhhHHhhhdhd\nhHHhhhhhdd\nhhhhdhhhdd\nhhdhhhhddd\nhhhhhhdddd\n.hhhddddd.\n...dddd...',
    { arc: HIGH, trail: 'v', motes: 'v', burst: 'hhdv' },
  ),
  trebuchet: tossed(
    '....ffF.....\n..fhhhhfF...\n.fhHHhhhhf..\nfhHHhhhhhdFf\nhhHhhfhhhddf\nhhhhfFfhhddf\nhhhhhfhhdddF\n.hhhhhhdddf.\n..hhddddd...\n....ddd.....',
    { arc: HIGH, trail: 'f', motes: 'F', burst: 'FfhdY' },
  ),
};
