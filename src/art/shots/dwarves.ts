import { comet, drawn, HIGH, hurled, tossed, type ShotArt } from './brush';

/** The Deepforge Dwarves: black powder and brass. */
export const dwarves: Readonly<Record<string, ShotArt>> = {
  thunderer: drawn('.khk.\nkhhdk\nkhddk\n.kkk.', { trail: 'v', burst: 'Ffd' }),
  boomgunner: drawn(
    [
      '.hd..hd...\n.dd..dd.hd\n...hd...dd\nhd.dd.hd..\ndd....dd..',
      '..hd..hd..\nhd.d..dd..\ndd..hd..hd\n..hd.d..dd\n..dd......',
    ],
    { trail: 'F', burst: 'FfYd' },
  ),
  thunderlord: comet(
    { r: 4, ramp: 'khBW', tail: 'sparks', len: 14, sign: '..W\n.WW\nWW.\n.W.' },
    { burst: 'WBb', trail: 'B' },
  ),
  tinkerer: hurled('.o.o.\nooyoo\n.y.y.\nooyoo\n.o.o.', { spin: 5, burst: 'yo' }),
  machinist: hurled('hh......hh\n.hh....hhh\n.hHhhhhHh.\n.hHhhhhHh.\n.hh....hhh\nhh......hh', {
    spin: 4,
    burst: 'Hhy',
  }),
  grand_artificer: hurled(
    '...oo.oo...\n.o.yyyyy.o.\n.oyYyyyYyo.\noyYy.c.yYyo\noyy.cCc.yyo\n.y.cCWCc.y.\noyy.cCc.yyo\noyYy.c.yYyo\n.oyYyyyYyo.\n.o.yyyyy.o.\n...oo.oo...',
    { spin: 3, trail: 'C', motes: 'c', burst: 'YCyo' },
  ),
  clockwork_turret: drawn('ooyyh..\nooyyhHH\nooyyh..', { trail: 'y', burst: 'yHh' }),
  repeater_turret: drawn(['ooyhH......\n......ooyhH\n...ooyhH...', '...ooyhH...\nooyhH......\n......ooyhH'], {
    trail: 'y',
    burst: 'yHo',
  }),
  grand_turret: drawn('r.........\nrrooyyyhh.\n.rooyYyhHH\nrrooyyyhh.\nr.........', {
    trail: 'F',
    motes: 'F',
    burst: 'FYHr',
  }),
  mountain_king: hurled('.hhhh....\nhHHHhd...\nhHHhhdsss\nhHhhhd...\n.dddd....', { spin: 3, burst: 'Hho' }),
  high_king: hurled('..oyyyo...\n.yhHHHhy..\n.yHHyHhysSsSs\n.yHyyyhysSsSs\n.yhHyhhy..\n..oyyyo...', {
    spin: 3,
    trail: 'Y',
    burst: 'YHyo',
  }),
  worldbreaker: hurled(
    '..dddddd....\n.dhffhhfd...\ndhfFfhfFhd..\ndffhfFfhfdssSS\ndhfFhfffhdssSS\ndhhfhhfhhd..\n.dhhffhhd...\n..dddddd....',
    { spin: 2, arc: HIGH, trail: 'f', motes: 'F', burst: 'FfhYd' },
  ),
  master_bombardier: tossed(
    '.....sF\n....s..\n..kkk..\n.kKKkk.\nkKhKkkk\nkKKkkkk\nkkkkkkk\n.kkkkk.\n..kkk..',
    { arc: HIGH, motes: 'F', burst: 'FfKY' },
  ),
  siegewright: drawn('r.........\nrkkkkkkk..\n.kKhhhKkr.\n.khHhhhrrR\n.kKhhhKkr.\nrkkkkkkk..\nr.........', {
    arc: HIGH,
    trail: 'f',
    motes: 'K',
    burst: 'FfRK',
  }),
  doomcannon: tossed(
    '...kkkkk...\n..kKKKkkk..\n.kKhKkkkkk.\nkKhwwwwwkkk\nkKwwwwwwwkk\nkkwkkwkkwkk\nkkwwwkwwwkk\nkkkwwwwwkkk\n.kkwkwkwkk.\n..kkkkkkk..\n...kkkkk...',
    { arc: HIGH, spin: 0.7, trail: 'r', motes: 'f', burst: 'YFfrK' },
  ),
  dwarf_cannon: tossed(
    '..kkkkk..\n.kKKKkkk.\nkKhhKkkkk\nkKhKkkkkk\nkKKkkkkdk\nkkkkkkddk\nkkkkkddkk\n.kkkkkkk.\n..kkkkk..',
    { arc: HIGH, trail: 'v', motes: 'v', burst: 'FfKv' },
  ),
};
