import type { EventDef } from '../core/defs';

export const events: Record<string, EventDef> = {
  wayside_shrine: {
    id: 'wayside_shrine',
    title: 'Wayside Shrine',
    text: 'A moss-eaten shrine leans over the road. Its offering bowl is empty, but something glints beneath the altar stone.',
    choices: [
      {
        label: 'Leave an offering (5 gold): gain a random component',
        result: 'The stone shifts, and you pry a component from the dirt beneath.',
        requires: { gold: 5 },
        outcomes: [
          { kind: 'gold', amount: -5 },
          { kind: 'randomItem', tier: 1 },
        ],
      },
      {
        label: 'Offer blood (lose 15 health): gain a random combined item',
        result: 'You bleed onto the stone. It drinks, and gives back something finer.',
        outcomes: [
          { kind: 'health', amount: -15 },
          { kind: 'randomItem', tier: 2 },
        ],
      },
    ],
  },
  mercenary_camp: {
    id: 'mercenary_camp',
    title: 'Mercenary Camp',
    text: 'Sellswords sit around a cookfire, sizing up your warband. One of them stands and names a price.',
    choices: [
      {
        label: 'Hire a veteran (7 gold): gain a random 2-cost common',
        result: 'Coin changes hands. The veteran shoulders their pack and falls in.',
        requires: { gold: 7 },
        outcomes: [
          { kind: 'gold', amount: -7 },
          { kind: 'randomUnit', cost: 2 },
        ],
      },
      {
        label: 'Recruit a hopeful for free: gain a random 1-cost common, lose a random item',
        result: 'The youngest of them follows you out, and someone else follows with your gear.',
        outcomes: [{ kind: 'randomUnit', cost: 1 }, { kind: 'loseRandomItem' }],
      },
    ],
  },
  old_forge: {
    id: 'old_forge',
    title: 'The Cold Forge',
    text: 'An abandoned smithy, its anvil still warm somehow. A rack of half-finished work hangs on the wall.',
    choices: [
      {
        label: 'Trade in an item: lose a random item, gain a random combined item',
        result: 'You leave your old gear on the anvil and take something new from the rack.',
        requires: { items: 1 },
        outcomes: [{ kind: 'loseRandomItem' }, { kind: 'randomItem', tier: 2 }],
      },
      {
        label: 'Sell the scrap: gain 5 gold',
        result: 'The scrap fetches a fair price in the next village.',
        outcomes: [{ kind: 'gold', amount: 5 }],
      },
    ],
  },
  training_grounds: {
    id: 'training_grounds',
    title: 'Training Grounds',
    text: 'A drill sergeant with one eye and no patience offers to work your warband over.',
    choices: [
      {
        label: 'Pay for drills (6 gold): board units gain 6% HP and attack damage',
        result: 'By dusk, everyone moves a little sharper.',
        requires: { gold: 6 },
        outcomes: [
          { kind: 'gold', amount: -6 },
          { kind: 'boardStats', stats: { pct: { maxHp: 6, attackDamage: 6 } } },
        ],
      },
      {
        label: 'Spar for real (lose 15 health): board units gain 14% HP and attack damage',
        result: 'It hurts. It works.',
        outcomes: [
          { kind: 'health', amount: -15 },
          { kind: 'boardStats', stats: { pct: { maxHp: 14, attackDamage: 14 } } },
        ],
      },
    ],
  },
  deserter: {
    id: 'deserter',
    title: 'The Deserter',
    text: 'A soldier in a torn tabard begs to join you. Their old company is not far behind.',
    choices: [
      {
        label: 'Take them in (pay 2 gold for their debts): gain a random 1-cost common',
        result: 'You settle the debt with the pursuers. The deserter is grateful.',
        requires: { gold: 2 },
        outcomes: [
          { kind: 'gold', amount: -2 },
          { kind: 'randomUnit', cost: 1 },
        ],
      },
      {
        label: 'Turn them in: gain 4 gold',
        result: 'The company pays a small bounty. You try not to look back.',
        outcomes: [{ kind: 'gold', amount: 4 }],
      },
    ],
  },
  cursed_hoard: {
    id: 'cursed_hoard',
    title: 'Cursed Hoard',
    text: 'Gold coins spill from a burial mound. The air above it is too still.',
    choices: [
      {
        label: 'Fill your pockets: gain 12 gold, lose 15 health',
        result: 'The coins are heavy, and so is the chill that follows you.',
        outcomes: [
          { kind: 'gold', amount: 12 },
          { kind: 'health', amount: -15 },
        ],
      },
      {
        label: 'Take a single coin: gain 2 gold',
        result: 'Nothing stirs. Probably wise.',
        outcomes: [{ kind: 'gold', amount: 2 }],
      },
    ],
  },
  healers_hut: {
    id: 'healers_hut',
    title: "Healer's Hut",
    text: 'An old herbalist tends a garden of strange blue flowers. They offer remedies, for a price.',
    choices: [
      {
        label: 'Buy a remedy (9 gold): heal 20 health',
        result: 'The draught is bitter and your wounds close.',
        requires: { gold: 9 },
        outcomes: [
          { kind: 'gold', amount: -9 },
          { kind: 'health', amount: 20 },
        ],
      },
      {
        label: 'Ask for tonics: board units gain 5% HP',
        result: 'Free, and worth about that much.',
        outcomes: [{ kind: 'boardStats', stats: { pct: { maxHp: 5 } } }],
      },
    ],
  },
  smugglers_cart: {
    id: 'smugglers_cart',
    title: "Smuggler's Cart",
    text: 'A covered cart, a nervous driver, and a lot of crates with no markings.',
    choices: [
      {
        label: 'Sell them a bench unit: lose a random bench unit, gain 9 gold',
        result: 'The driver counts out coins and your recruit climbs into the back.',
        requires: { benchUnits: 1 },
        outcomes: [{ kind: 'loseRandomBenchUnit' }, { kind: 'gold', amount: 9 }],
      },
      {
        label: 'Take two crates on credit: gain two random components, lose 15 health',
        result: 'Two crates, no questions. The collectors find you a few days later.',
        outcomes: [
          { kind: 'health', amount: -15 },
          { kind: 'randomItem', tier: 1 },
          { kind: 'randomItem', tier: 1 },
        ],
      },
    ],
  },
  // Places built on events (spec 0059 step 3): their choices come from what they roll on arrival
  // (src/core/run/places.ts), so they list none here and are never in an act's event pool.
  place_quest: {
    id: 'place_quest',
    title: 'A Call for Volunteers',
    text: 'A notice board by the road, thick with errands. Send one of your own, and they will meet you at the camp ahead.',
    choices: [],
    place: 'quest',
    roll: { kind: 'quests' },
  },
  place_prisoner: {
    id: 'place_prisoner',
    title: 'The Prisoner',
    text: 'Guards drowse beside a locked cage. The one inside looks up and asks to be let out.',
    choices: [],
    place: 'prisoner',
    roll: { kind: 'prisoner' },
  },
  place_hoard: {
    id: 'place_hoard',
    title: 'A Hoard',
    text: 'Behind the last of the guards lies what they kept. It is yours to take.',
    choices: [],
    place: 'hoard',
    roll: { kind: 'hoard' },
  },
  place_encounter: {
    id: 'place_encounter',
    title: 'A Band on the Road',
    text: 'A band blocks the road and will not stand aside for nothing.',
    choices: [],
    place: 'encounter',
    roll: { kind: 'band' },
  },
  // Spec 0059 step 4.
  place_bounty: {
    id: 'place_bounty',
    title: 'A Bounty Notice',
    text: 'A notice is nailed to a post, sealed in red wax. Someone wants an elite ahead brought down, and pays well for it.',
    choices: [],
    place: 'bounty',
    roll: { kind: 'contracts' },
  },
  place_caravan: {
    id: 'place_caravan',
    title: 'A Stalled Caravan',
    text: 'A merchant caravan waits by the road, one cart short of a driver. Take it to their shop ahead and they will make it worth your while.',
    choices: [],
    place: 'caravan',
    roll: { kind: 'cart' },
  },
  place_watchtower: {
    id: 'place_watchtower',
    title: 'The Watchtower',
    text: 'An old watchtower stands over the road, its stair still sound. From the top, the land ahead lies open.',
    choices: [],
    place: 'watchtower',
    roll: { kind: 'tower' },
  },
};
