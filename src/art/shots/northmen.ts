import { arrow, comet, drawn, tossed, type ShotArt } from './brush';

/** The Frostborn: harpoons, runes and ice. */
export const northmen: Readonly<Record<string, ShotArt>> = {
  harpooner: arrow(
    { head: 'barbed', tail: 'bare', len: 17, shaft: 's', tip: 'dhh', feather: 's', wrap: 'v' },
    { burst: 'hBs' },
  ),
  whaler: arrow(
    { head: 'barbed', tail: 'butt', len: 19, shaft: 'sS', tip: 'vwW', feather: 'av', wrap: 'a' },
    { burst: 'wvB', trail: 'w' },
  ),
  sea_wolf_jarl: arrow(
    { head: 'wolf', tail: 'band', len: 18, shaft: 'nb', tip: 'hHB', feather: 'BW', wrap: 'y' },
    { burst: 'WBhy', trail: 'B' },
  ),
  rune_carver: tossed('.hhhh.\nhhBhhh\nhBhBhd\nhhBhhd\nhhBhdd\n.hddd.', { burst: 'hBd', motes: 'B' }),
  runemaster: drawn(
    '..hhhhh..\n.hhChhhd.\nhhhCChhdd\nhhhChChdd\nhhhCChhdd\nhhhChhhdd\n.hhChhdd.\n..ddddd..',
    { fly: 'spin', spin: 1.2, arc: [0.2, 0.1, 0.9], trail: 'C', motes: 'C', burst: 'Chd' },
  ),
  galdr_elder: comet(
    { r: 5, ramp: 'nbBW', tail: 'sparks', len: 14, ring: 'C', sign: 'W.W.W\n.WWW.\n..W..\n..W..\n..W..' },
    { burst: 'WCBb' },
  ),
  ice_priest: drawn('.B.......\nBWB..BB..\n.WWWWWWBB\nbBBWWWWWW\n.bbBBBBB.\nb.b......', {
    trail: 'B',
    motes: 'W',
    burst: 'WBb',
  }),
  winter_lord: drawn(
    '...B...B...\n.B.WB.BW.B.\n..BW.W.WB..\nBWW.WWW.WWB\n...WWbWW...\nBWW.WWW.WWB\n..BW.W.WB..\n.B.WB.BW.B.\n...B...B...',
    { fly: 'spin', spin: 1.8, bare: true, trail: 'W', motes: 'B', burst: 'WWBb' },
  ),
  fimbul_king: comet(
    { r: 6, ramp: 'bBWW', tail: 'flame', len: 16, sign: '..n..\nn.n.n\n.nnn.\nn.n.n\n..n..' },
    { burst: 'WWBbn' },
  ),
};
