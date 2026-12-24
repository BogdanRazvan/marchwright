/**
 * The Hourglass Monks (specs 0125 and 0157): six lines, a body to each, drawn by `hourfolk()`, and the self that the Child
 * of Yesterday's line calls back. Time gets hold of them with each star.
 */
import { hourfolk } from '../kit/hourfolk';

// ---------- the Clock Knight's line: more clock than knight, in the end ----------

export const clockKnight = hourfolk({
  unit: 'clock_knight',
  star: 1,
  body: 'clock',
  weapon: 'minutehand',
  face: 'guard',
  gear: 'twinbells',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const pendulumKnight = hourfolk({
  unit: 'pendulum_knight',
  star: 2,
  body: 'clock',
  weapon: 'greatpendulum',
  face: 'casement',
  gear: 'longcase',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const secondHand = hourfolk({
  unit: 'second_hand',
  star: 3,
  body: 'clock',
  weapon: 'secondsword',
  face: 'greybeard',
  gear: 'secondcrown',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Chronicler's line: he has already written that he hit ----------

export const chronicler = hourfolk({
  unit: 'chronicler',
  star: 1,
  body: 'seer',
  weapon: 'bow',
  face: 'scribbling',
  gear: 'tonsure',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const prophet = hourfolk({
  unit: 'prophet',
  star: 2,
  body: 'seer',
  weapon: 'bow',
  face: 'blind',
  gear: 'eyehood',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const theForeseer = hourfolk({
  unit: 'the_foreseer',
  star: 3,
  body: 'seer',
  weapon: 'bow',
  face: 'foreseeing',
  gear: 'whitemane',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Sand Novice's line: do not drop it ----------

export const sandNovice = hourfolk({
  unit: 'sand_novice',
  star: 1,
  body: 'sand',
  weapon: 'hand',
  face: 'novice',
  gear: 'topknot',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const timeMonk = hourfolk({
  unit: 'time_monk',
  star: 2,
  body: 'sand',
  weapon: 'glassstaff',
  face: 'patient',
  gear: 'skullcap',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const abbotOfHours = hourfolk({
  unit: 'abbot_of_hours',
  star: 3,
  body: 'sand',
  weapon: 'hourcrozier',
  face: 'abbot',
  gear: 'mitre',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Moth of Hours' line: a day is a long time ----------

export const mothOfHours = hourfolk({
  unit: 'moth_of_hours',
  star: 1,
  body: 'moth',
  weapon: 'dustblade',
  face: 'masked',
  gear: 'feelers',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const duskMoth = hourfolk({
  unit: 'dusk_moth',
  star: 2,
  body: 'moth',
  weapon: 'duskblade',
  face: 'dusty',
  gear: 'feathers',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const lastMoment = hourfolk({
  unit: 'last_moment',
  star: 3,
  body: 'moth',
  weapon: 'momentblade',
  face: 'burning',
  gear: 'dawnfeathers',
  skin: 'skinLight',
  hair: 'hairBlond',
});

// ---------- the Sundial Keeper's line: noon, and what is left at noon ----------

export const sundialKeeper = hourfolk({
  unit: 'sundial_keeper',
  star: 1,
  body: 'dial',
  weapon: 'hand',
  face: 'squinting',
  gear: 'strawhat',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const noonPriest = hourfolk({
  unit: 'noon_priest',
  star: 2,
  body: 'dial',
  weapon: 'middaystaff',
  face: 'sunburnt',
  gear: 'dialhat',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const highNoon = hourfolk({
  unit: 'high_noon',
  star: 3,
  body: 'dial',
  weapon: 'zenith',
  face: 'noonface',
  gear: 'raycrown',
  skin: 'skinTan',
  hair: 'hairDark',
});

// ---------- the Child of Yesterday's line: older each hour ----------

export const childOfYesterday = hourfolk({
  unit: 'child_of_yesterday',
  star: 1,
  body: 'age',
  weapon: 'watchchain',
  face: 'small',
  gear: 'cowlick',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const oldManOfTomorrow = hourfolk({
  unit: 'old_man_of_tomorrow',
  star: 2,
  body: 'age',
  weapon: 'oldcane',
  face: 'ancient',
  gear: 'baldpate',
  skin: 'skinLight',
  hair: 'hairGrey',
});

export const theEternal = hourfolk({
  unit: 'the_eternal',
  star: 3,
  body: 'age',
  weapon: 'eternalstaff',
  face: 'both',
  gear: 'halfhair',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- again ----------

export const yesterdaysSelf = hourfolk({
  unit: 'yesterdays_self',
  star: 1,
  body: 'shade',
  weapon: 'shadehand',
  face: 'shade',
  gear: 'shadelock',
});
