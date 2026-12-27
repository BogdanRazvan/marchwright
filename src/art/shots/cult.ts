import { arrow, comet, drawn, hurled, tossed, type ShotArt } from './brush';

/** The Dragon Cult: embers, picks and coin. */
export const cult: Readonly<Record<string, ShotArt>> = {
  acolyte: comet({ r: 3, ramp: 'mrfY', tail: 'sparks', len: 8 }, { burst: 'fFr' }),
  zealot: arrow(
    { head: 'flame', tail: 'butt', len: 6, shaft: 'sS', tip: 'rfr', feather: 'tS' },
    { motes: 'f', trail: 'F', burst: 'Ffr' },
  ),
  dragon_priest: drawn(
    [
      '.rr..rrr....\n..rrrrffrr..\nrrffFFFFYkr.\n.rrffFFFFfff\nrrffFFFf.rr.\n..rrrrfffrr.\n.rr..rr.....',
      'rr..rrrr....\n.rrrrfffrr..\n..rffFFFYkrr\nrrrffFFFfff.\n.rrfffFf..rr\nrr.rrrffrrr.\n....rr......',
    ],
    { bare: true, trail: 'f', motes: 'F', burst: 'YFfr' },
  ),
  kobold_digger: tossed('..hhd..\n.hHhhdd\nhHhhhdd\nhhhdhdd\n.hddddk\n..ddk..', { burst: 'hds' }),
  kobold_chief: hurled(
    '..hhhHH..\n.hh.s.hH.\nhh..s..hH\nh...s...H\n....S....\n....s....\n....S....\n....s....\n....SS...',
    { burst: 'Hhs' },
  ),
  kobold_king: hurled('.y.y.y.y.\n.yyyyyyy.\n.yryYybyy\n.oyyyyyo.\n..hhHhh..\n.hHhhhdh.\n..hhdhd..', {
    spin: 2,
    burst: 'yYr',
    trail: 'y',
  }),
  hoard_keeper: drawn(
    [
      '..yyy..\n.yYYyo.\nyYyyoyo\nyYyoyyo\nyYyyoyo\n.yyyoo.\n..ooo..',
      '...y...\n..Yyo..\n..Yyo..\n..Yyo..\n..Yyo..\n..Yyo..\n...o...',
    ],
    { fly: 'upright', arc: [0.12, 0.07, 0.6], trail: 'y', burst: 'yYo' },
  ),
  gold_warden: drawn(['....yyyyyyy\n...yYYYYYyo\n..yyyyyyyoo\n.oyyyyyyoo.\noooooooooo.'], {
    fly: 'spin',
    spin: 2.4,
    trail: 'Y',
    burst: 'YyoW',
    arc: [0.12, 0.07, 0.6],
  }),
  treasurer: hurled('..CCCCCC..\n.CWWCcccc.\nCWCCCccczz\n.cCcccczz.\n..cCcczz..\n...cccz...\n....cz....', {
    spin: 1.6,
    trail: 'C',
    motes: 'y',
    burst: 'WCcy',
  }),
};
