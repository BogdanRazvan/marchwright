/**
 * The Orc Warbands (specs 0117 and 0150): six lines, a body to each, drawn by `orcish()`, and the totems their
 * shamans plant. Paint at one star, trophies at two; by three the blood on them has caught fire.
 */
import { orcish, totem } from '../kit/orcish';

// ---------- the Grunt's line: a chopper in each fist ----------

export const grunt = orcish({
  unit: 'grunt',
  star: 1,
  body: 'reaver',
  weapon: 'choppa',
  offhand: 'choppa',
  style: 'melee',
  face: 'brute',
  gear: 'mohawk',
});

export const ravager = orcish({
  unit: 'ravager',
  star: 2,
  body: 'reaver',
  weapon: 'sawchoppa',
  offhand: 'sawchoppa',
  style: 'melee',
  face: 'scarred',
  gear: 'warcrest',
});

export const bloodaxe = orcish({
  unit: 'bloodaxe',
  star: 3,
  body: 'reaver',
  weapon: 'ragechoppa',
  offhand: 'ragechoppa',
  style: 'melee',
  face: 'raging',
  gear: 'bonehorns',
});

// ---------- the Spear Chucker's line: spears ----------

export const spearChucker = orcish({
  unit: 'spear_chucker',
  star: 1,
  body: 'hurler',
  weapon: 'jagspear',
  style: 'throw',
  face: 'lean',
  gear: 'topknot',
});

export const skullHurler = orcish({
  unit: 'skull_hurler',
  star: 2,
  body: 'hurler',
  weapon: 'skullspear',
  style: 'throw',
  face: 'streaked',
  gear: 'shag',
});

export const bonebreaker = orcish({
  unit: 'bonebreaker',
  star: 3,
  body: 'hurler',
  weapon: 'spinespear',
  style: 'throw',
  face: 'lean',
  gear: 'beastskull',
});

// ---------- the Wolf Rider's line: war wolves ----------

export const wolfRider = orcish({
  unit: 'wolf_rider',
  star: 1,
  body: 'rider',
  weapon: 'choppa',
  style: 'melee',
  face: 'brute',
  gear: 'rag',
  coat: 'stone',
});

export const packRider = orcish({
  unit: 'pack_rider',
  star: 2,
  body: 'rider',
  weapon: 'fangblade',
  style: 'melee',
  face: 'scarred',
  gear: 'wolfears',
  coat: 'umber',
});

export const wolfLord = orcish({
  unit: 'wolf_lord',
  star: 3,
  body: 'rider',
  weapon: 'wolfglaive',
  style: 'melee',
  face: 'brute',
  gear: 'wolfskull',
  coat: 'night',
});

// ---------- the Blood Shaman's line: skulls and spirits ----------

export const bloodShaman = orcish({
  unit: 'blood_shaman',
  star: 1,
  body: 'shaman',
  weapon: 'bloodrod',
  style: 'spell',
  face: 'handmark',
  gear: 'feathers',
});

export const skullSeer = orcish({
  unit: 'skull_seer',
  star: 2,
  body: 'shaman',
  weapon: 'birdrod',
  style: 'spell',
  face: 'crone',
  gear: 'birdmask',
});

export const spiritCaller = orcish({
  unit: 'spirit_caller',
  star: 3,
  body: 'shaman',
  weapon: 'spiritrod',
  style: 'spell',
  face: 'crone',
  gear: 'antlers',
  hair: 'hairGrey',
});

// ---------- the Pit Brute's line: the stomach ----------

export const pitBrute = orcish({
  unit: 'pit_brute',
  star: 1,
  body: 'gut',
  weapon: 'spikeclub',
  style: 'melee',
  face: 'tiny',
  gear: 'sweatband',
});

export const gorebelly = orcish({
  unit: 'gorebelly',
  star: 2,
  body: 'gut',
  weapon: 'gutcleaver',
  style: 'melee',
  face: 'fat',
  gear: 'greasytail',
});

export const mountainhide = orcish({
  unit: 'mountainhide',
  star: 3,
  body: 'gut',
  weapon: 'boulder',
  style: 'melee',
  face: 'tiny',
  gear: 'rockcap',
});

// ---------- the Chieftain's line: the war banners ----------

export const chieftain = orcish({
  unit: 'chieftain',
  star: 1,
  body: 'boss',
  weapon: 'headspear',
  style: 'melee',
  face: 'lord',
  gear: 'warbraids',
});

export const warlord = orcish({
  unit: 'warlord',
  star: 2,
  body: 'boss',
  weapon: 'twinaxe',
  style: 'melee',
  face: 'lord',
  gear: 'hornhelm',
});

export const bloodking = orcish({
  unit: 'bloodking',
  star: 3,
  body: 'boss',
  weapon: 'kingaxe',
  style: 'melee',
  face: 'king',
  gear: 'spikecrown',
});

// ---------- the totems ----------

export const bloodTotem = totem('blood_totem', 1);
export const skullTotem = totem('skull_totem', 2);
