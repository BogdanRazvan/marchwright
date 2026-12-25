import type { AchievementDef } from '../core/config/types';
import { warlords } from './warlords';

/**
 * The achievements (spec 0165). Steam knows each by its id, so once Steam has them an id is never changed or
 * removed (`tests/fixtures/achievements.json` holds them). Numbers in a text come from the rule: `{gold}`.
 * `npm run steam:achievements` prints the list for the Steamworks form.
 */
export const achievements: readonly AchievementDef[] = [
  {
    id: 'ACT_1',
    name: 'First March',
    description: 'Beat the boss of act {act}.',
    rule: { kind: 'bossBeaten', act: 1 },
  },
  {
    id: 'ACT_2',
    name: 'Deeper In',
    description: 'Beat the boss of act {act}.',
    rule: { kind: 'bossBeaten', act: 2 },
  },
  { id: 'RUN_WON', name: 'Warband Triumphant', description: 'Win a run.', rule: { kind: 'runWon' } },
  ...warlords.map(({ id, name }): AchievementDef => ({
    id: `WARLORD_${id.toUpperCase()}`,
    name,
    description: `Win a run led by ${name}.`,
    rule: { kind: 'runWon', warlord: id },
  })),
  {
    id: 'TRIAL_1',
    name: 'Tested',
    description: 'Win a run at trial {trial} or higher.',
    rule: { kind: 'runWon', trial: 1 },
  },
  {
    id: 'TRIAL_5',
    name: 'Tempered',
    description: 'Win a run at trial {trial} or higher.',
    rule: { kind: 'runWon', trial: 5 },
  },
  {
    id: 'TRIAL_10',
    name: 'Unbroken',
    description: 'Win a run at trial {trial}.',
    rule: { kind: 'runWon', trial: 10 },
  },
  {
    id: 'THREE_STARS',
    name: 'Veteran',
    description: 'Have a unit with {stars} stars.',
    rule: { kind: 'unitStars', stars: 3 },
  },
  {
    id: 'FOUR_VETERANS',
    name: 'Old Guard',
    description: 'Win a fight with {units} units of {stars} stars still standing.',
    rule: { kind: 'veterans', units: 4, stars: 3 },
  },
  {
    id: 'ITEM_BUILT',
    name: "Smith's Friend",
    description: 'Combine two items into a {rarity} one.',
    rule: { kind: 'itemBuilt', tier: 2 },
  },
  {
    id: 'RELIC',
    name: 'Spoils of a King',
    description: 'Take a relic from a beaten boss.',
    rule: { kind: 'relic' },
  },
  {
    id: 'FULL_FACTION',
    name: 'One Banner',
    description: 'Win a fight with a faction bonus at its highest level.',
    rule: { kind: 'fullFaction' },
  },
  {
    id: 'BOSS_NO_LOSS',
    name: 'All Accounted For',
    description: 'Beat a boss with every unit you fielded (not summoned ones) still standing.',
    rule: { kind: 'bossBeaten', allStanding: true },
  },
  {
    id: 'NO_DEFEAT',
    name: 'Undefeated',
    description: 'Win a run without losing a battle.',
    rule: { kind: 'runWon', noLoss: true },
  },
  {
    id: 'LAST_LEGS',
    name: 'By a Thread',
    description: 'Beat a boss in a fight you begin with {health} health or less.',
    rule: { kind: 'bossBeaten', health: 10 },
  },
  {
    id: 'HOARD',
    name: "Dragon's Share",
    description: 'Hold {gold} gold at once.',
    rule: { kind: 'gold', gold: 100 },
  },
  {
    id: 'DAILY',
    name: "Today's March",
    description: 'Finish a daily run, won or lost. Giving up does not count.',
    rule: { kind: 'dailies', days: 1 },
  },
  {
    id: 'DAILY_WEEK',
    name: 'A Week on the Road',
    description: 'Finish a daily run on {days} different days, won or lost.',
    rule: { kind: 'dailies', days: 7 },
  },
];
