import { arrow, comet, drawn, type ShotArt } from './brush';

/** The Moonbound: silver for the beast, and the moon that calls it. */
export const moonbound: Readonly<Record<string, ShotArt>> = {
  cursed_hunter: arrow(
    { head: 'bodkin', tail: 'short', len: 7, shaft: 'S', tip: 'dhd', feather: 'mr' },
    { burst: 'hds', arc: [0.05, 0.03, 0.25] },
  ),
  silverbolt: arrow(
    { head: 'leaf', tail: 'band', len: 8, shaft: 'hH', tip: 'HWB', feather: 'Bb' },
    { burst: 'WHB', trail: 'H', arc: [0.05, 0.03, 0.25] },
  ),
  moonhunter: arrow(
    { head: 'crescent', tail: 'plain', len: 9, shaft: 'Hh', tip: 'BWY', feather: 'nb' },
    { burst: 'WBY', trail: 'B', motes: 'B', arc: [0.05, 0.03, 0.25] },
  ),
  moon_priestess: drawn('..WWW..\n.WWB...\nWWB....\nWWB....\nWWB....\n.WWB...\n..WWW..', {
    fly: 'spin',
    spin: 1.6,
    bare: true,
    trail: 'B',
    motes: 'B',
    burst: 'WBb',
  }),
  howling_seer: drawn(
    [
      '..B...BB..\nB..B....B.\n.B..B...BB\n.B..B...BB\nB..B....B.\n..B...BB..',
      '.B...BB...\n..B....BB.\nB..B...BBB\nB..B...BBB\n..B....BB.\n.B...BB...',
    ],
    { bare: true, trail: 'B', burst: 'BWb' },
  ),
  voice_of_the_moon: comet(
    { r: 6, ramp: 'nBWW', tail: 'ribbon', len: 14, sign: 'n.n..\nnnnn.\nnWnnn\nnnnnn\nnnn..' },
    { burst: 'WBn' },
  ),
};
