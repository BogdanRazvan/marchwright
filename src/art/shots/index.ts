/** What each ranged unit shoots (spec 0167): its own drawing, and no two the same. */
import type { ShotArt } from './brush';
import { barrow } from './barrow';
import { bramble } from './bramble';
import { chess } from './chess';
import { circus } from './circus';
import { coven } from './coven';
import { cult } from './cult';
import { dream } from './dream';
import { dwarves } from './dwarves';
import { elves } from './elves';
import { empire } from './empire';
import { hourglass } from './hourglass';
import { legion } from './legion';
import { library } from './library';
import { mirror } from './mirror';
import { moonbound } from './moonbound';
import { northmen } from './northmen';
import { orcs } from './orcs';
import { sultanate } from './sultanate';
import { templars } from './templars';
import { unlit } from './unlit';

export const SHOTS: Readonly<Record<string, ShotArt>> = {
  ...barrow,
  ...bramble,
  ...chess,
  ...circus,
  ...coven,
  ...cult,
  ...dream,
  ...dwarves,
  ...elves,
  ...empire,
  ...hourglass,
  ...legion,
  ...library,
  ...mirror,
  ...moonbound,
  ...northmen,
  ...orcs,
  ...sultanate,
  ...templars,
  ...unlit,
};
