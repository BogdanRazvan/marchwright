import { arrow, comet, type ShotArt } from './brush';

/** The Unlit: stolen flames, soot and dusk. */
export const unlit: Readonly<Record<string, ShotArt>> = {
  candle_thief: arrow(
    { head: 'bodkin', tail: 'short', len: 9, shaft: 'K', tip: 'kKv', feather: 'Kk' },
    { burst: 'Kkv', trail: 'v' },
  ),
  lamp_thief: arrow(
    { head: 'flame', tail: 'ragged', len: 9, shaft: 'KS', tip: 'KKo', feather: 'dK' },
    { burst: 'FfK', motes: 'F' },
  ),
  lanternbane: arrow(
    { head: 'hand', tail: 'streamer', len: 12, shaft: 'kK', tip: 'kdp', feather: 'qp', wrap: 'P' },
    { burst: 'pPk', trail: 'p', motes: 'q' },
  ),
  vesper: comet({ r: 4, ramp: 'kKqP', tail: 'puffs', len: 10 }, { burst: 'Pqk' }),
  vespera: comet(
    { r: 5, ramp: 'kqfF', tail: 'ribbon', len: 12, sign: '.kkk.\nkkkkk\nkkkkk\n.kkk.' },
    { burst: 'Ffqk' },
  ),
  mother_of_embers: comet(
    { r: 6, ramp: 'kKrf', tail: 'flame', len: 14, sign: '..f..\n.fFf.\n.FYF.\nfFYFf\n.fFf.' },
    { motes: 'f', burst: 'YFfrk' },
  ),
};
