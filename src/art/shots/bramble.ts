import { arrow, comet, drawn, hurled, tossed, type ShotArt } from './brush';

/** The Bramble Pact: thorns, seeds and things that were berries. */
export const bramble: Readonly<Record<string, ShotArt>> = {
  bramble_archer: arrow(
    { head: 'thorn', tail: 'short', len: 9, shaft: 'e', tip: 'stG', feather: 'gG' },
    { burst: 'Gge' },
  ),
  thornstalker: arrow(
    { head: 'thorn', tail: 'ragged', len: 12, shaft: 'eg', tip: 'mrR', feather: 'Gg' },
    { burst: 'rge' },
  ),
  thorn_marksman: arrow(
    { head: 'drill', tail: 'split', len: 13, shaft: 'e', tip: 'mRi', feather: 'iI', wrap: 'G' },
    { burst: 'iRg', trail: 'I' },
  ),
  briar_crone: tossed('..g.g..\n.gGgGg.\n..mrm..\n.mrRrm.\nmrRrrrm\nmrrrrrm\n.mrrrm.\n..mmm..', {
    burst: 'rRg',
    motes: 'g',
  }),
  thorn_matriarch: hurled(
    '..e...e..\n.eGe.eGe.\ne.iIiIi.e\n.iIiIiIi.\neiIiyiIie\n.iIiIiIi.\ne.iIiIi.e\n.eGe.eGe.\n..e...e..',
    { spin: 1.6, burst: 'iIg', trail: 'I', motes: 'i' },
  ),
  mother_of_brambles: comet(
    { r: 5, ramp: 'eegG', tail: 'ribbon', len: 13, sign: '.mrm.\nmrRrm\nrRyRr\nmrRrm\n.mrm.' },
    { burst: 'rGgi' },
  ),
  thorncaller: hurled(
    '....g....\n.g..e..g.\n..eeGee..\n..eGgGe..\nggeGGGegg\n..eGgGe..\n..eeGee..\n.g..e..g.\n....g....',
    { burst: 'Gge', trail: 'g' },
  ),
  briar_lord: drawn(
    [
      'ee.......g..\n.eeg...eeeG.\n..geeeee.eGG\n.ee..eg...G.\nee...g......',
      'ee...g......\n.ee..eg...G.\n..geeeee.eGG\n.eeg...eeeG.\nee.......g..',
    ],
    { trail: 'g', burst: 'gGe', motes: 'e' },
  ),
  briar_crown: hurled(
    '..e...e...e..\n..ee.eGe.ee..\n.eGeeeGeeeGe.\neGr.......rGe\n.ee.......ee.\neGr.......rGe\n.eGeeeGeeeGe.\n..ee.eGe.ee..\n..e...e...e..',
    { spin: 2, burst: 'rGge', trail: 'G', motes: 'g' },
  ),
};
