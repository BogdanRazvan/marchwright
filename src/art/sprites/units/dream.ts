/**
 * The Dreamwalkers (specs 0126 and 0159): six lines and their sheep, a body to each, drawn by `dreamfolk()`. Dusk mauve and
 * moon-pale lilac, and a nightcap with the moon on it. The dream gets deeper with each star.
 */
import { dreamfolk } from '../kit/dreamfolk';

// ---------- the Sleeper's line: do not wake her ----------

export const sleeper = dreamfolk({
  unit: 'sleeper',
  star: 1,
  body: 'drowser',
  weapon: 'moonlamp',
  face: 'asleep',
  gear: 'braids',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const lucid = dreamfolk({
  unit: 'lucid',
  star: 2,
  body: 'drowser',
  weapon: 'moonwand',
  face: 'oneeye',
  gear: 'cloudhair',
  skin: 'skinTan',
  hair: 'hairBlond',
});

export const oneiromancer = dreamfolk({
  unit: 'oneiromancer',
  star: 3,
  body: 'drowser',
  weapon: 'moonmobile',
  face: 'dreamer',
  gear: 'starhair',
  skin: 'skinLight',
  hair: 'night',
});

// ---------- the Dream Knight's line: somebody has to stay up ----------

export const dreamKnight = dreamfolk({
  unit: 'dream_knight',
  star: 1,
  body: 'waker',
  weapon: 'wakesword',
  face: 'tired',
  gear: 'plain',
  skin: 'skinTan',
  hair: 'hairDark',
});

export const somnambulist = dreamfolk({
  unit: 'somnambulist',
  star: 2,
  body: 'waker',
  weapon: 'morningstar',
  face: 'visor',
  gear: 'plain',
  skin: 'skinLight',
  hair: 'hairDark',
});

export const wakingLord = dreamfolk({
  unit: 'waking_lord',
  star: 3,
  body: 'waker',
  weapon: 'dawnblade',
  face: 'cockcrow',
  gear: 'plain',
  skin: 'skinLight',
  hair: 'hairGrey',
});

// ---------- the Nightmare's line: she sits on your chest ----------

export const nightmare = dreamfolk({
  unit: 'nightmare',
  star: 1,
  body: 'mare',
  weapon: 'duskclaw',
  face: 'grey',
  gear: 'wildhair',
  skin: 'stone',
  hair: 'night',
});

export const nightHag = dreamfolk({
  unit: 'night_hag',
  star: 2,
  body: 'mare',
  weapon: 'hagneedle',
  face: 'hag',
  gear: 'haghair',
  skin: 'stone',
  hair: 'hairGrey',
});

export const mareQueen = dreamfolk({
  unit: 'mare_queen',
  star: 3,
  body: 'mare',
  weapon: 'marereaper',
  face: 'mare',
  gear: 'marehorns',
  skin: 'stone',
  hair: 'night',
});

// ---------- the Counting Sheep's line: up to a thousand ----------

export const countingSheep = dreamfolk({
  unit: 'counting_sheep',
  star: 1,
  body: 'flock',
  weapon: 'lambcrook',
  face: 'yawning',
  gear: 'bedhead',
  skin: 'skinLight',
  hair: 'hairBlond',
});

export const ramOfDreams = dreamfolk({
  unit: 'ram_of_dreams',
  star: 2,
  body: 'flock',
  weapon: 'bellcrook',
  face: 'ramface',
  gear: 'ramhorns',
  skin: 'skinDark',
  hair: 'hairGrey',
});

export const goldenFleece = dreamfolk({
  unit: 'golden_fleece',
  star: 3,
  body: 'flock',
  weapon: 'fleececrook',
  face: 'dozing',
  gear: 'plain',
  skin: 'skinTan',
  hair: 'hairGrey',
});

// ---------- the Sandman's line: a little something for the eyes ----------

export const sandman = dreamfolk({
  unit: 'sandman',
  star: 1,
  body: 'dune',
  weapon: 'hand',
  face: 'twinkle',
  gear: 'plain',
  skin: 'skinTan',
  hair: 'hairGrey',
});

export const dustman = dreamfolk({
  unit: 'dustman',
  star: 2,
  body: 'dune',
  weapon: 'dustshovel',
  face: 'hooded',
  gear: 'deephood',
  skin: 'skinTan',
  hair: 'hairGrey',
});

export const theSandman = dreamfolk({
  unit: 'the_sandman',
  star: 3,
  body: 'dune',
  weapon: 'hand',
  face: 'sandface',
  gear: 'plain',
  skin: 'sand',
  hair: 'hairGrey',
});

// ---------- the Insomniac's line: wide awake ----------

export const insomniac = dreamfolk({
  unit: 'insomniac',
  star: 1,
  body: 'vigil',
  weapon: 'bow',
  face: 'staring',
  gear: 'bedhead',
  skin: 'skinLight',
  hair: 'hairBrown',
});

export const watcher = dreamfolk({
  unit: 'watcher',
  star: 2,
  body: 'vigil',
  weapon: 'bow',
  face: 'keen',
  gear: 'plain',
  skin: 'skinTan',
  hair: 'hairBrown',
});

export const theUnsleeping = dreamfolk({
  unit: 'the_unsleeping',
  star: 3,
  body: 'vigil',
  weapon: 'bow',
  face: 'owl',
  gear: 'owltufts',
  skin: 'linen',
  hair: 'hairGrey',
});

// ---------- what they count ----------

export const dreamSheep = dreamfolk({
  unit: 'dream_sheep',
  star: 1,
  body: 'woolly',
  weapon: 'hand',
  face: 'sheep',
  gear: 'plain',
  skin: 'skinLight',
  hair: 'hairGrey',
});
