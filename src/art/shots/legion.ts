import { arrow, comet, drawn, type ShotArt } from './brush';

/** The Legion: javelins by rank, and the light of the standards. */
export const legion: Readonly<Record<string, ShotArt>> = {
  velite: arrow(
    { head: 'bodkin', tail: 'bare', len: 18, shaft: 't', tip: 'hHh', feather: 't', wrap: 's' },
    { burst: 'Hht' },
  ),
  pilum_hurler: arrow(
    { head: 'leaf', tail: 'butt', len: 20, shaft: 'ssshhh', tip: 'dHd', feather: 'hd' },
    { burst: 'Hhs', trail: 'h' },
  ),
  lancer_primus: arrow(
    { head: 'broad', tail: 'band', len: 20, shaft: 'mr', tip: 'oyr', feather: 'ry', wrap: 'y' },
    { burst: 'Yyr', trail: 'y' },
  ),
  signifer: drawn('..rrrrrrr\n.rRrrrrrr\nrRryyyrrr\nrRrryrrrr\n.rrryrrrr\n..mmmmmmm', {
    fly: 'sway',
    trail: 'R',
    burst: 'rRy',
  }),
  aquilifer: comet(
    { r: 4, ramp: 'royY', tail: 'wake', len: 10, sign: 'y...y\nyy.yy\n.yyy.\n..y..' },
    { bare: false, burst: 'Yyr' },
  ),
  eagle_bearer: drawn(
    [
      'yy...........\n.yyy..yy.....\n..yyyyyYyy...\nooyyyyYYWyYoo\n..oyyyyyyy...\n.ooo..oy.....\noo...........',
      '.............\n.............\n.yyyyyyYyy...\nooyyyyYYWyYoo\nyyyyyyyyyy...\n.yyyy.yyy....\n..yy...yy....',
    ],
    { trail: 'Y', motes: 'y', burst: 'WYyo' },
  ),
};
