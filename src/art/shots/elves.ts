import { arrow, comet, hurled, type ShotArt } from './brush';

/** The Amberwood: autumn fletchings, thorn magic and the hunt. */
export const elves: Readonly<Record<string, ShotArt>> = {
  swiftbow: arrow(
    { head: 'leaf', tail: 'plain', len: 11, shaft: 't', tip: 'hHy', feather: 'fo' },
    { burst: 'FfH' },
  ),
  galebow: arrow(
    { head: 'broad', tail: 'long', len: 12, shaft: 'tA', tip: 'hHC', feather: 'Bw' },
    { trail: 'B', burst: 'BWH' },
  ),
  stormbow: arrow(
    { head: 'star', tail: 'split', len: 13, shaft: 'Ay', tip: 'BWY', feather: 'yF' },
    { trail: 'Y', motes: 'Y', burst: 'WYB' },
  ),
  thornweaver: comet({ r: 3, ramp: 'sofF', tail: 'sparks', len: 9, sign: '.F.\nFYF\n.F.' }, { burst: 'Ffo' }),
  briarmage: hurled('...o...\n.o.f.o.\n..fFf..\noffYFfo\n..fFf..\n.o.o.o.\n...s...', {
    spin: 2,
    trail: 'f',
    motes: 'f',
    burst: 'FfoY',
  }),
  thornking: comet(
    { r: 5, ramp: 'sofY', tail: 'ribbon', len: 14, sign: 'o...o\no.o.o\n.ooo.\n..o..\n..o..' },
    { motes: 'F', burst: 'YFfo' },
  ),
  stalker: arrow(
    { head: 'bodkin', tail: 'short', len: 14, shaft: 'S', tip: 'dhd', feather: 'sS' },
    { burst: 'hsS', arc: [0, 0.03, 0.25] },
  ),
  manhunter: arrow(
    { head: 'barbed', tail: 'band', len: 14, shaft: 'Ss', tip: 'dHr', feather: 'mr' },
    { burst: 'rHd', trail: 'R', arc: [0, 0.03, 0.25] },
  ),
  pale_hunter: arrow(
    { head: 'moon', tail: 'streamer', len: 15, shaft: 'wW', tip: 'BWB', feather: 'WB' },
    { burst: 'WBw', trail: 'W', motes: 'B', arc: [0, 0.03, 0.25] },
  ),
  boarcaller: arrow(
    { head: 'broad', tail: 'ragged', len: 8, shaft: 's', tip: 'vwo', feather: 'SK' },
    { burst: 'wvs' },
  ),
  beastcaller: arrow(
    { head: 'wolf', tail: 'plain', len: 9, shaft: 'sS', tip: 'otw', feather: 'ot' },
    { burst: 'otw', trail: 'o' },
  ),
  lord_of_the_hunt: arrow(
    { head: 'crescent', tail: 'split', len: 14, shaft: 'st', tip: 'oyY', feather: 'yo', wrap: 'f' },
    { burst: 'Yyf', trail: 'y', motes: 'f' },
  ),
};
