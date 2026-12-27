import { comet, drawn, hurled, type ShotArt } from './brush';

/** The Eastern Dynasty: thrown steel, written charms and the way of the Tao. */
export const empire: Readonly<Record<string, ShotArt>> = {
  jonin: hurled(
    '....H....\n....H....\n...HhH...\n..HhkhH..\nHHhk.khHH\n..HhkhH..\n...HhH...\n....H....\n....H....',
    { arc: [0, 0.03, 0.25], spin: 5, burst: 'Hhk' },
  ),
  dao_initiate: comet({ r: 3, ramp: 'zcCW', tail: 'wake', len: 8 }),
  daoist: drawn(
    ['..kkkkk..\n.kWWWkkk.\nkWWkWWkkk\nkWWWWWkkk\nkWWWWkkkk\nkWWWkkkkk\nkWWkkkWkk\n.kWkkkkk.\n..kkkkk..'],
    { fly: 'spin', spin: 1.8, trail: 'C', burst: 'WkC' },
  ),
  dao_master: drawn(
    [
      '.....CC....\n...CCCCC...\n.CCC..ccc..\nCC..WW..cc.\n.C.WWkk.cC.\n.C.WWkk.cC.\nCC..kk..cc.\n.CCC..ccc..\n...CCCCC...\n.....CC....',
      '...CC......\n..CCCCC....\n.ccc..CCC..\ncc..kW..CC.\nCc.kkWW.C..\nCc.kkWW.C..\ncc..kW..CC.\n.ccc..CCC..\n..CCCCC....\n...CC......',
    ],
    { fly: 'upright', bare: true, trail: 'C', motes: 'c', burst: 'WCck' },
  ),
  ofuda_scribe: drawn('wwwwwwwww\nwrwrrrwrw\nwrrrwrwrw\nwrwrrrwrw\nwwwwwwwww', {
    fly: 'sway',
    trail: 'w',
    burst: 'wwr',
  }),
  onmyoji: drawn(
    [
      '.yyyyyyyyy.\nyykkykykkyy\nykykkkykyky\nyykkykykkyy\n.yyyyyyyyy.\n..b.....b..',
      '.yyyyyyyyy.\nyykkykykkyy\nykykkkykyky\nyykkykykkyy\n.yyyyyyyyy.\n...B...B...',
    ],
    { fly: 'sway', trail: 'B', motes: 'b', burst: 'yBk' },
  ),
  grand_onmyoji: comet(
    {
      r: 6,
      ramp: 'mrRW',
      tail: 'flame',
      len: 12,
      sign: '...k...\n..k.k..\nkkkkkkk\n.k...k.\nkkkkkkk\n..k.k..\n...k...',
    },
    { burst: 'WRrk', bare: false },
  ),
};
