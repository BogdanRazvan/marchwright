import { arrow, comet, drawn, hurled, type ShotArt } from './brush';

/** The Mirror Order: cut glass and split light. */
export const mirror: Readonly<Record<string, ShotArt>> = {
  shard_thrower: hurled('.....H...\n...HHB...\n.HHWBBb..\nHWWBBb...\n.BBbb....\n..b......', {
    spin: 4,
    burst: 'WBb',
  }),
  glass_archer: arrow(
    { head: 'shard', tail: 'short', len: 10, shaft: 'B', tip: 'BWb', feather: 'WB' },
    { burst: 'WBb', trail: 'B' },
  ),
  prism_archer: arrow(
    { head: 'shard', tail: 'split', len: 12, shaft: 'ryGBP', tip: 'IWC', feather: 'yi' },
    { burst: 'WryGBP', trail: 'I', motes: 'C' },
  ),
  lens_grinder: drawn(['..HHH..\n.HBBBH.\nHBWBBBH\nHBWBBBH\nHBBBBBH\n.HBBBH.\n..HHH..'], {
    fly: 'upright',
    trail: 'B',
    burst: 'WBH',
  }),
  lantern_lens: comet({ r: 4, ramp: 'ohYW', tail: 'wake', len: 11, ring: 'H' }, { burst: 'WYh' }),
  sun_lens: drawn(
    [
      '....FFFyyyyyyy...\nFFyyyYYYYYYYYYYHH\nyYYWWWWWWWWWWWWHH\nFFyyyYYYYYYYYYYHH\n....FFFyyyyyyy...',
      '..FFFyyyyyyy.....\nFyyyYYYYYYYYYYYHH\nYYWWWWWWWWWWWWWHH\nFyyyYYYYYYYYYYYHH\n..FFFyyyyyyy.....',
    ],
    { bare: true, trail: 'Y', burst: 'WYyF' },
  ),
  silvered_sister: drawn('..hhh..\n.hBWBh.\nhBWBBBh\nhWBBBbh\nhBBBbbh\n.hBbbh.\n..hhh..\n...h...\n...h...', {
    fly: 'spin',
    spin: 2,
    trail: 'H',
    burst: 'HBW',
  }),
  mirror_saint: comet(
    { r: 5, ramp: 'hHBW', tail: 'ribbon', len: 12, sign: '..W..\n..W..\nWWWWW\n..W..\n..W..' },
    { burst: 'WHB' },
  ),
  looking_glass_abbess: drawn(
    [
      '..yyyyy..\n.yBWBBBy.\nyBWBBBBby\nyWBBBBbBy\nyBBBBbBby\nyBBBbBBby\n.yBbBBby.\n..yyyyy..\n...ooo...',
      '..yyyyy..\n.yBBBBBy.\nyBBBBWBby\nyBBBWBBBy\nyBBWBBbby\nyBWBBBbby\n.yWBBbby.\n..yyyyy..\n...ooo...',
    ],
    { fly: 'sway', trail: 'Y', motes: 'W', burst: 'WByY' },
  ),
  kaleidoscope_child: hurled('...r...\n..rRr..\n.ccWbb.\ncCcWbBb\n.ccWbb.\n..yYy..\n...y...', {
    spin: 2,
    burst: 'rcby',
  }),
  kaleidoscope: hurled(
    '..r..i..b..\n.rRrriibBb.\n..rRriibB..\ny.yyWWWcc.c\nyYyyWWWccCc\ny.yyWWWcc.c\n..gGgppPp..\n.gGggpppPp.\n..g..p..p..',
    { spin: 2, trail: 'I', burst: 'rybgpc' },
  ),
  the_shattered_one: drawn(
    [
      'H...B....W..\nWB..HWB..BW.\n.WB..WHB..H.\n...WHWWWWHWB\n.BH..HWB..B.\nBW..WHB..WH.\n....B....H..',
      '.H...B..W...\n.WB..HWB.BW.\nW.WB.WHB..H.\n..HWHWWWWHWB\n..BH.HWB.B..\n.BW.WHB..WH.\n...B....H...',
    ],
    { trail: 'H', motes: 'B', burst: 'WHBPI' },
  ),
  glass_shard: drawn('...BB...\n.BBWWHH.\nBWWWHHHH\n.bbBBHH.\n...bb...', { trail: 'B', burst: 'WB' }),
};
