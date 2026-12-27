import { comet, drawn, hurled, tossed, type ShotArt } from './brush';

/** The Grand Carnival: whatever the act has in hand. */
export const circus: Readonly<Record<string, ShotArt>> = {
  juggler: hurled('.rrrr.\nrRrwww\nrrrwww\nyyybbb\nyyybbB\n.yybb.', { burst: 'ryb', arc: [0.3, 0.14, 1.3] }),
  knife_juggler: hurled('...........h..\nrRr.o...hhhHHh\nrrrrohhhHHHHHH\nrrr.o...hhhhh.', {
    spin: 4,
    burst: 'Hhr',
  }),
  master_of_blades: hurled(
    '.....H.....\n....HH.....\n....Hh.....\n....hh...H.\n.HHhhyhhHH.\n.HHhhyhhHH.\n.H...hh....\n.....hH....\n.....HH....\n.....H.....',
    { spin: 5, burst: 'HHy', trail: 'H' },
  ),
  fire_eater: comet({ r: 3, ramp: 'rfFY', tail: 'flame', len: 10 }, { burst: 'FfrK' }),
  flamebreather: comet({ r: 4, ramp: 'mrfF', tail: 'flame', len: 15 }, { burst: 'Ffrm' }),
  inferno_showman: comet(
    { r: 6, ramp: 'rfFW', tail: 'flame', len: 17, sign: '..F..\n.FYF.\nFYWYF\nYW.WY' },
    { burst: 'WFfr' },
  ),
  lion_tamer: drawn(
    [
      'ss.............\n.sSSS....SSS...\n....SSSSSS.SSS.\n.............Sr',
      'ss....SSS......\n.sSSSSS.SSS..S.\n..........SSSSr',
    ],
    { burst: 'rRs', trail: 'R' },
  ),
  beast_tamer: tossed('.rr...ww.\nrRRr.wwww\nrRrrrrvw.\nrrrrrv...\n.mrrm....', { burst: 'rRm' }),
  master_of_beasts: hurled(
    '...yyyyy...\n.yyf.F.fyy.\n.y.F...F.y.\nyf.......fy\ny.F.....F.y\nyf.......fy\n.y.F...F.y.\n.yyf.F.fyy.\n...yyyyy...',
    { spin: 2, burst: 'yfF', trail: 'F', motes: 'f' },
  ),
  ringmaster: hurled('...KKKK....\n...KKKK....\n...KKKK....\n...rrrr....\n.KKKKKKKKK.', {
    spin: 3,
    burst: 'Kr',
    trail: 'r',
  }),
  grand_ringmaster: drawn(
    ['..W..i..y..\n.i.yWWWy.i.\n..WWWWWWW..\nyWWWkWkWWWy\n..WWWWWWW..\n.b..iWi..b.\n...y...y...'],
    { fly: 'sway', burst: 'iybW', trail: 'I', motes: 'y' },
  ),
  master_of_ceremonies: comet(
    { r: 5, ramp: 'ripY', tail: 'sparks', len: 16, sign: '..W..\n..W..\nWWYWW\n.WWW.\n.W.W.' },
    { burst: 'ryibG' },
  ),
};
