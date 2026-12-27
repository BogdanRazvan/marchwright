import { comet, drawn, tossed, type ShotArt } from './brush';

/** The Coven: crows, cats and what the cauldron gave up. */
export const coven: Readonly<Record<string, ShotArt>> = {
  hedge_witch: comet({ r: 3, ramp: 'epPW', tail: 'sparks', len: 8 }),
  cunning_woman: tossed('...P...\n.G.p.G.\n..GpG..\n.PGpGP.\n..pep..\n...e...\n..sss..\n...e...', {
    burst: 'PpG',
    motes: 'G',
  }),
  wise_woman: comet({
    r: 5,
    ramp: 'ezcW',
    tail: 'ribbon',
    len: 12,
    sign: '.WW..\nWW...\nWW...\nWW..W\n.WWW.',
  }),
  crow_witch: drawn(
    [
      'kk......\n.kkk....\n..kkkkk.\n.kkkkykoo\nkkkkkk..\n.kk.....',
      '..kk....\n.kkk....\nk.kkkkk.\nkkkkkykoo\n..kkkk..\n........',
      '........\nk.......\nkkkkkkk.\n.kkkkykoo\n..kkkk..\n..kkk...\n..kk....',
    ],
    { motes: 'K', burst: 'kKp' },
  ),
  rook_witch: drawn(
    [
      'kk....kk....\n.kKk..kKk...\n..kKkkkkkk..\n.kkkkkkkrkvv\nkkk.kkkkkk..\n.k..kk......',
      '............\nkk..........\n.kkkkkkkkk..\n..kkkkkkrkvv\nkkkKKkkkkk..\n.kkKk.kKk...\n..kk...kk...',
    ],
    { motes: 'p', burst: 'kKPp', trail: 'p' },
  ),
  raven_mother: drawn(
    [
      '.kk.........\n..kKk..kk...\nkk.kkkkkkk..\n.kkkkkkkPkHH\nk..kKkkkkk..\n..kKk.......\n.kk..PP.....',
      '............\n.k..........\n.kkkkkkkkk..\nk.kkkkkkPkHH\n.kkKkkkkkk..\n..kKk.kk....\n...kk.......',
    ],
    { trail: 'P', motes: 'k', burst: 'PkpW' },
  ),
  hearth_witch: comet({ r: 4, ramp: 'sofY', tail: 'puffs', len: 9 }, { burst: 'Ffo' }),
  hollow_witch: drawn(
    '...ee....\n....e....\n.fofofof.\nfFYfFfYFf\nfYYYfYYYf\nfFfFYFfFf\nfFYfYfYFf\n.foYfYof.',
    { fly: 'spin', spin: 1.2, arc: [0.3, 0.14, 1.3], motes: 'F', burst: 'fFYe' },
  ),
  mother_of_cats: drawn(
    [
      'k..........\n.k...k.k...\n.kkkkkkkk..\n.kkkkkGkG..\nkk.kk.kkk..\nk...kk..kk.',
      '.kk........\nk....k.k...\n.kkkkkkkk..\n.kkkkkGkG..\n..kkkk.kk..\n...k..k....',
    ],
    { trail: 'G', burst: 'kGK' },
  ),
  cauldron_crone: comet(
    { r: 4, ramp: 'egGY', tail: 'sparks', len: 6 },
    { arc: [0.3, 0.12, 1.1], burst: 'GgYe' },
  ),
  witch_queen: tossed(
    '...GG....\n..GggG...\n.k.GG..k.\nkkkkkkkkk\n.kKkkkkk.\nkKKkkkkkk\nkKkkkkkkk\n.kkkkkkk.\n..k...k..',
    { burst: 'GgkY', motes: 'G' },
  ),
  queen_of_hollows: comet(
    { r: 6, ramp: 'epGY', tail: 'flame', len: 13, sign: 'k...k\nkk.kk\n.....\nk.k.k\n.kkk.' },
    { burst: 'GYpP' },
  ),
};
