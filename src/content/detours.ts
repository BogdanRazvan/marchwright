import type { DetourDef } from '../core/defs';

/**
 * What waits at the end of a detour (spec 0096): about half good, half bad. The stories never name a
 * number; the dialog shows what changed from the outcomes. `{class}` reads the class of the unit that joined.
 */
export const detours: Record<string, DetourDef> = {
  abandoned_cart: {
    id: 'abandoned_cart',
    title: 'An abandoned cart',
    story:
      'A cart lies on its side in the ditch, its mule long gone. Under the torn canvas, a strongbox nobody came back for.',
    good: true,
    outcomes: [{ kind: 'gold', amount: 8 }],
  },
  hermit_spring: {
    id: 'hermit_spring',
    title: "A hermit's spring",
    story:
      'An old hermit waves you down to a cold spring in the rocks. The water tastes of moss and iron, and the aches of the march fade.',
    good: true,
    outcomes: [{ kind: 'health', amount: 14 }],
  },
  fallen_knight: {
    id: 'fallen_knight',
    title: 'A fallen knight',
    story:
      'A knight lies where he fell, long ago, his gear still bright under the leaves. He has no more use for it.',
    good: true,
    outcomes: [{ kind: 'randomItem', tier: 1 }],
  },
  lost_recruit: {
    id: 'lost_recruit',
    title: 'A lost recruit',
    story:
      'A lone {class} sits by a dead fire, separated from a warband that never came back. The {class} asks to walk with you.',
    good: true,
    outcomes: [{ kind: 'randomUnit', cost: 1 }],
  },
  old_shrine: {
    id: 'old_shrine',
    title: 'A shrine in the hills',
    story:
      'A forgotten shrine still keeps a little of its blessing. Your warband kneels a moment, and stands up stronger.',
    good: true,
    outcomes: [{ kind: 'boardStats', stats: { pct: { maxHp: 4, attackDamage: 4 } } }],
  },
  bandit_ambush: {
    id: 'bandit_ambush',
    title: 'Bandits in the rocks',
    story:
      'Arrows from the rocks, then laughter. By the time you climb up after them, the bandits are gone, and so is part of your purse.',
    good: false,
    outcomes: [{ kind: 'gold', amount: -6 }],
  },
  rockslide: {
    id: 'rockslide',
    title: 'A rockslide',
    story:
      'The slope gives way above the track. Nobody is lost, but the warband limps on bruised and bloodied.',
    good: false,
    outcomes: [{ kind: 'health', amount: -8 }],
  },
  thieving_crows: {
    id: 'thieving_crows',
    title: 'Thieving crows',
    story:
      'You camp a moment by a dead oak. When you wake, the crows have been through the packs, and something shiny is gone.',
    good: false,
    outcomes: [{ kind: 'loseRandomItem' }],
  },
  bog: {
    id: 'bog',
    title: 'A sucking bog',
    story:
      'The track sinks into a bog. You drag the carts out by hand and pay a passing peat cutter to show the way back.',
    good: false,
    outcomes: [
      { kind: 'gold', amount: -3 },
      { kind: 'health', amount: -4 },
    ],
  },
  quiet_glade: {
    id: 'quiet_glade',
    title: 'A quiet glade',
    story:
      'The road ends in a sunny glade with nothing in it at all. A pleasant walk, a sore pair of feet, and nothing more.',
    good: false,
    outcomes: [{ kind: 'nothing' }],
  },
  smugglers_cache: {
    id: 'smugglers_cache',
    title: "A smugglers' cache",
    story:
      "A loose stone in a bridge hides a smugglers' cache. You take the purse, and leave a warning scratched into the stone.",
    good: true,
    outcomes: [
      { kind: 'gold', amount: 5 },
      { kind: 'randomItem', tier: 1 },
    ],
  },
  fever: {
    id: 'fever',
    title: 'Marsh fever',
    story:
      'The marsh air settles in the lungs. A fever runs through the warband for a night and a day before it breaks.',
    good: false,
    outcomes: [{ kind: 'health', amount: -6 }],
  },
  // Spec 0161.
  hunters_cache: {
    id: 'hunters_cache',
    title: "A hunter's cache",
    story:
      'Rope, a snare, and a bundle hung high in a pine, out of reach of bears. Whoever left it has not been back for years.',
    good: true,
    outcomes: [
      { kind: 'randomItem', tier: 1 },
      { kind: 'randomItem', tier: 1 },
    ],
  },
  drowned_wagon: {
    id: 'drowned_wagon',
    title: 'A drowned wagon',
    story:
      'A wagon lies under the ford with its load still strapped down. You dive for it until your lips are blue, and bring up the best of it.',
    good: true,
    outcomes: [
      { kind: 'randomItem', tier: 2 },
      { kind: 'health', amount: -5 },
    ],
  },
  barbed_chest: {
    id: 'barbed_chest',
    title: 'A barbed chest',
    story:
      'A chest sits in the middle of the track, which should have been a warning. The needles in the lid were poisoned. What was inside hardly pays for it.',
    good: false,
    outcomes: [
      { kind: 'health', amount: -10 },
      { kind: 'randomItem', tier: 1 },
    ],
  },
};
