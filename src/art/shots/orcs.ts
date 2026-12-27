import { arrow, comet, drawn, hurled, type ShotArt } from './brush';

/** The Orc Warbands: whatever is heavy, and red spirits. */
export const orcs: Readonly<Record<string, ShotArt>> = {
  spear_chucker: arrow(
    { head: 'broad', tail: 'ragged', len: 15, shaft: 'Ss', tip: 'dhr', feather: 'rm', wrap: 'v' },
    { burst: 'hrS' },
  ),
  skull_hurler: hurled('.wwwww.\nwwwwwww\nwkkwkkw\nwkkwkkw\nwwwkwww\n.wwwww.\n.wkwkw.', {
    spin: 2.4,
    burst: 'wvw',
  }),
  bonebreaker: hurled(
    'h...........\n.wwwww..h...\nwwwwwwwh....\nwrrwrrwssSSs\nwrrwrrwssSSs\nwwwkwwwh....\n.wkwkw..h...\nh...........',
    { spin: 3, trail: 'r', burst: 'wrhv' },
  ),
  blood_shaman: comet({ r: 4, ramp: 'mmrR', tail: 'puffs', len: 9 }, { burst: 'rmR' }),
  skull_seer: comet(
    { r: 5, ramp: 'mrRF', tail: 'flame', len: 12, sign: '.www.\nwkwkw\nwwwww\nw.w.w' },
    { burst: 'Rrwm' },
  ),
  spirit_caller: drawn(
    [
      'RR..rrrr......\n.RrrrRRRrrr...\nr..rRRWRRWRrRR\n.rrrRRRRRRRRR.\nR..rrRRRRkkR..\n.rr..rrrrRRr..\nR...rr........',
      '.RR.rrrr......\nr.rrrRRRrrr...\n.rrrRRWRRWRrRR\nR..rRRRRRRRRR.\n.rrrrRRRRkkR..\nR..r.rrrrRRr..\n..rr..........',
    ],
    { bare: true, trail: 'r', motes: 'r', burst: 'WRrm' },
  ),
};
