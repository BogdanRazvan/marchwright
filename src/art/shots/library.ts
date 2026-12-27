import { comet, drawn, type ShotArt } from './brush';

/** The Living Library: quills, letters and folded beasts. */
export const library: Readonly<Record<string, ShotArt>> = {
  scribe: drawn('..www.........\n.wwwwwww......\nwwvvvvvvvvvkkk\n.wwwwwww......\n..www.........', {
    trail: 'w',
    burst: 'wk',
    motes: 'k',
  }),
  copyist: drawn('..bbb..B......\n.bbBbbbbB.....\nbBnnnnnnnnnoyy\n.bbBbbbbB.....\n..bbb..B......', {
    trail: 'B',
    burst: 'bBk',
    motes: 'n',
  }),
  illuminator: drawn('.r.rrr..y......\nrrRrrrrryy.....\nrRRoooooooyyYYW\n.rrrRrrrryy....\n..r.rrr..y.....', {
    trail: 'Y',
    motes: 'y',
    burst: 'Yyrb',
  }),
  footnote: drawn('..r....\n.rRr.r.\nrrRrrRr\n.rRRRr.\nrrRrrRr\n.rRr.r.\n..r....', {
    fly: 'spin',
    spin: 2,
    burst: 'rRw',
  }),
  marginalia: drawn(['.wwwwwwww.\nwwkkwkkkww\nwkwwwwwwkw\nwwkkkwkkww\n.wwwwwwww.\n.ww.......\n.w........'], {
    fly: 'sway',
    trail: 'w',
    burst: 'wwk',
  }),
  errata: drawn(
    'rr.....rr\nrRr...rRr\n.rRr.rRr.\n..rRrRr..\n...rRr...\n..rRrRr..\n.rRr.rRr.\nrRr...rRr\nrr.....rr',
    { fly: 'upright', trail: 'R', burst: 'rRm' },
  ),
  bookworm: drawn(
    ['.....www.\nGg..wwkww\n.gGgwwwww\n..g..www.', '.Gg..www.\nGg.gwwkww\n....wwwww\n.....www.'],
    { burst: 'wGg', motes: 'w' },
  ),
  bookwyrm: drawn(
    [
      'w...........\nww.ww..www..\n.wwvww.wkww.\n..wwwwwwwwwr\n...vw.wwww..\n...ww..v....',
      '............\nw......www..\nwwwwwwwwkww.\n.wwvwwwwwwwr\n...vww.www..\n....ww......\n.....w......',
    ],
    { trail: 'w', motes: 'f', burst: 'wvfr' },
  ),
  index_dragon: comet(
    { r: 5, ramp: 'vwWW', tail: 'puffs', len: 14, sign: '..k..\n.k.k.\nk...k\nkkkkk\nk...k' },
    { bare: false, burst: 'wWkr' },
  ),
  reader: drawn(
    [
      'w.......w\nwww...www\nwkkw.wkkw\nwwwwswwww\nwkkwswkkw\n.wwwswww.\n...sss...',
      '.........\n.ww...ww.\nwwwwswwww\nwkkwswkkw\nwwwwswwww\nwkkwswkkw\n...sss...',
    ],
    { fly: 'upright', trail: 'w', burst: 'wks' },
  ),
  storyteller: drawn(
    [
      '...w......\n...ww.....\n...www....\n...wwww...\n...w......\nvwwwwwwwwv\n.vwwwwwwv.\nB.vvvvvv.B\n.BB.BB.BB.',
      '...w......\n...ww.....\n...www....\n...wwww...\n...w......\nvwwwwwwwwv\n.vwwwwwwv.\n.BvvvvvvB.\nB..BB..B..',
    ],
    { fly: 'upright', trail: 'B', motes: 'B', burst: 'wBv' },
  ),
  the_last_chapter: drawn(
    [
      'FfF.........\nfFwwwwwwwww.\nFfwkkkwkkkww\nfFwwwwwwwwkw\nFfwkkwkkkwww\nfFwwwwwwwww.\nFfF.........',
      'fF..........\nFfwwwwwwwww.\nfFwkkkwkkkww\nFfwwwwwwwwkw\nfFwkkwkkkwww\nFfwwwwwwwww.\nfF..........',
    ],
    { trail: 'f', motes: 'F', burst: 'FfwK' },
  ),
};
