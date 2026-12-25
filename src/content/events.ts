import type { ChoiceNeeds, EventDef, EventOutcome } from '../core/defs';

/**
 * Wayside events (spec 0109): each offers 2 to 4 cards, and most have one card a faction or class on
 * your board unlocks. Labels read "Act (cost or need): what happens" (spec 0090). Every number here is
 * the event's own; the timed blessings last `run.blessingFights` fights unless a card says otherwise.
 */

const FACTIONS = new Set([
  'templars',
  'empire',
  'barrow',
  'northmen',
  'elves',
  'dwarves',
  'sultanate',
  'coven',
  'legion',
  'orcs',
  'circus',
  'moonbound',
  'cult',
  'mirror',
  'library',
  'hourglass',
  'dream',
  'chess',
  'bramble',
  'unlit',
]);

/** `count` units of a faction or class on the board. */
const onBoard = (trait: string, count: number): ChoiceNeeds =>
  FACTIONS.has(trait) ? { factionOnBoard: { trait, count } } : { classOnBoard: { trait, count } };

const gold = (amount: number): EventOutcome => ({ kind: 'gold', amount });
const health = (amount: number): EventOutcome => ({ kind: 'health', amount });
const component: EventOutcome = { kind: 'randomItem', tier: 1 };
const combined: EventOutcome = { kind: 'randomItem', tier: 2 };

export const events: Record<string, EventDef> = {
  // ------------------------------------------------------------ reworked (spec 0109)
  wayside_shrine: {
    id: 'wayside_shrine',
    title: 'Wayside Shrine',
    text: 'A moss-eaten shrine leans over the road. Its offering bowl is empty, but something glints beneath the altar stone.',
    choices: [
      {
        label: 'Leave an offering (3 gold): gain a random component',
        result: 'The stone shifts, and you pry a component from the dirt beneath.',
        requires: { gold: 3 },
        outcomes: [gold(-3), component],
      },
      {
        label: 'Offer blood (15 health): gain a random combined item',
        result: 'You bleed onto the stone. It drinks, and gives back something finer.',
        outcomes: [health(-15), combined],
      },
      {
        label:
          'Kneel with your mystic (a Mystic on your board): one unit starts its next 3 fights with full mana',
        result: 'The mystic murmurs over your champion. The air hums around them both.',
        requires: onBoard('mystic', 1),
        pick: 'any',
        outcomes: [{ kind: 'bless', stats: { flat: { startingMana: 100 } }, fights: 3, picked: true }],
      },
      {
        label: 'Rob the bowl: gain 8 gold',
        result: 'Eight coins, and a cold breath on your neck.',
        risk: 'A Shade joins the enemy in your next fight',
        outcomes: [gold(8), { kind: 'omen', omen: { kind: 'foeJoins', unit: 'shade' } }],
      },
    ],
  },
  mercenary_camp: {
    id: 'mercenary_camp',
    title: 'Mercenary Camp',
    text: 'Sellswords sit around a cookfire, sizing up your warband. Their captain cracks his knuckles and nods at your strongest.',
    choices: [
      {
        label: 'Hire a veteran (7 gold): gain a random 2-cost unit',
        result: 'Coin changes hands. The veteran shoulders a pack and falls in.',
        requires: { gold: 7 },
        outcomes: [gold(-7), { kind: 'randomUnit', cost: 2 }],
      },
      {
        label: 'Best their captain: one of yours duels him alone. Win, and a random 3-cost unit joins',
        result:
          'Your fighter puts the captain in the dirt. He laughs, spits, and sends his best along with you.',
        lostResult: 'The captain wins, and your fighter limps back to the fire.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'scout', win: [{ kind: 'randomUnit', cost: 3 }] }],
      },
      {
        label: 'Transfer a recruit to them: one unit leaves for its cost in gold, plus 3',
        result: 'The captain counts coin into your palm and claps your recruit on the back.',
        pick: 'notLast',
        outcomes: [{ kind: 'sellPicked', bonus: 3 }],
      },
    ],
  },
  old_forge: {
    id: 'old_forge',
    title: 'The Cold Forge',
    text: 'An abandoned smithy, its anvil still warm somehow. Racks of half-finished work hang on the wall, and a bellows waits for a strong arm.',
    roll: { kind: 'forge' },
    // The first two cards (finish a piece, melt it down) are made from what you own on arrival.
    choices: [
      {
        label: 'Work the bellows (2 Vanguard on your board): your Vanguards gain 20% armour',
        result: 'Sweat, soot and a long night. Your front line walks out harder.',
        requires: onBoard('vanguard', 2),
        outcomes: [{ kind: 'bless', stats: { pct: { armor: 20 } }, trait: 'vanguard' }],
      },
      {
        label: 'Sell the scrap: gain 5 gold',
        result: 'The scrap fetches a fair price in the next village.',
        outcomes: [gold(5)],
      },
    ],
  },
  deserter: {
    id: 'deserter',
    title: 'The Deserter',
    text: 'A soldier in a torn tabard begs to join you. Torches move on the ridge behind: the old company is close.',
    choices: [
      {
        label: 'Pay off the debt (3 gold): gain a random 2-cost unit',
        result: 'The pursuers take the coin and turn back. The deserter breathes again.',
        requires: { gold: 3 },
        outcomes: [gold(-3), { kind: 'randomUnit', cost: 2 }],
      },
      {
        label: 'Hide them: gain a random 2-cost unit for free',
        result: 'You throw a cloak over the deserter. Somewhere behind you, a horn sounds.',
        risk: 'Their sergeant, a Scout, joins the enemy in your next fight',
        outcomes: [
          { kind: 'randomUnit', cost: 2 },
          { kind: 'omen', omen: { kind: 'foeJoins', unit: 'scout' } },
        ],
      },
      {
        label: 'Make a stand: fight the company now. Win, and the deserter joins with 6 gold',
        result: 'The company breaks on your line. The deserter fought beside you like a veteran.',
        lostResult: 'The company drives you back, and drags the deserter off with them.',
        outcomes: [{ kind: 'challenge', budgetMult: 0.8, win: [{ kind: 'randomUnit', cost: 2 }, gold(6)] }],
      },
      {
        label: 'Turn them in: gain 5 gold',
        result: 'The company pays a small bounty. You try not to look back.',
        outcomes: [gold(5)],
      },
    ],
  },
  cursed_hoard: {
    id: 'cursed_hoard',
    title: 'Cursed Hoard',
    text: 'Gold coins spill from a burial mound. The air above it is too still, and something under the earth is listening.',
    choices: [
      {
        label: 'Fill your pockets: gain 14 gold',
        result: 'The coins are heavy, and so is the chill that follows you.',
        risk: 'A curse: lose 3 health after each of your next 3 fights',
        outcomes: [gold(14), { kind: 'omen', omen: { kind: 'tithe', health: -3, fights: 3 } }],
      },
      {
        label: 'Speak with the dead (2 Barrow Host on your board): gain 14 gold, and no curse',
        result: 'Your dead speak to its dead. The mound lets the gold go.',
        requires: onBoard('barrow', 2),
        outcomes: [gold(14)],
      },
      {
        label: 'Bury a fallen: one unit is laid in the mound, and it gives back a random combined item',
        result: 'You lay your recruit to rest. A blade rises from the soil.',
        pick: 'notLast',
        outcomes: [{ kind: 'losePicked' }, combined],
      },
      {
        label: 'Take one coin: gain 2 gold',
        result: 'Nothing stirs. Probably wise.',
        outcomes: [gold(2)],
      },
    ],
  },
  healers_hut: {
    id: 'healers_hut',
    title: "Healer's Hut",
    text: 'An old herbalist tends a garden of strange blue flowers. The herbalist offers remedies, for a price.',
    choices: [
      {
        label: 'Buy a remedy (6 gold): heal 20 health',
        result: 'The draught is bitter and your wounds close.',
        requires: { gold: 6 },
        outcomes: [gold(-6), health(20)],
      },
      {
        label: 'Ask for tonics: your units gain 8% health',
        result: 'Free, and worth about that much.',
        outcomes: [{ kind: 'boardStats', stats: { pct: { maxHp: 8 } } }],
      },
      {
        label: 'Gather blue flowers (a Mystic on your board): heal 12 health, gain 3 gold',
        result: 'Your mystic knows the flowers. The herbalist pays for the ones you spare.',
        requires: onBoard('mystic', 1),
        outcomes: [health(12), gold(3)],
      },
    ],
  },
  training_grounds: {
    id: 'training_grounds',
    title: 'Training Grounds',
    text: 'A drill sergeant with one eye and no patience offers to work your warband over.',
    choices: [
      {
        label: 'Pay for drills (6 gold): your units gain 8% health and attack damage',
        result: 'By dusk, everyone moves a little sharper.',
        requires: { gold: 6 },
        outcomes: [gold(-6), { kind: 'boardStats', stats: { pct: { maxHp: 8, attackDamage: 8 } } }],
      },
      {
        label: 'Spar for real (15 health): your units gain 16% health and attack damage',
        result: 'It hurts. It works.',
        outcomes: [health(-15), { kind: 'boardStats', stats: { pct: { maxHp: 16, attackDamage: 16 } } }],
      },
      {
        label: 'Drill one fighter (2 gold): one unit gains 30% attack speed',
        result: 'The sergeant picks your quickest and runs them until they drop. They get up faster.',
        requires: { gold: 2 },
        pick: 'any',
        outcomes: [gold(-2), { kind: 'bless', stats: { pct: { attackSpeed: 30 } }, picked: true }],
      },
    ],
  },
  smugglers_cart: {
    id: 'smugglers_cart',
    title: "Smuggler's Cart",
    text: 'A covered cart, a nervous driver, and a lot of crates with no markings.',
    choices: [
      {
        label: 'Transfer a recruit to them: one unit leaves for its cost in gold, plus 4',
        result: 'The driver counts out coins and your recruit climbs into the back.',
        pick: 'notLast',
        outcomes: [{ kind: 'sellPicked', bonus: 4 }],
      },
      {
        label: 'Take two crates on credit: gain two random components',
        result: 'Two crates, no questions. The collectors will find you.',
        risk: 'A debt: pay 2 gold after each of your next 3 fights',
        outcomes: [component, component, { kind: 'omen', omen: { kind: 'tithe', gold: -2, fights: 3 } }],
      },
      {
        label: 'Tip off the watch: gain 6 gold',
        result: 'The watch pays for the tip. The driver will remember your face.',
        risk: 'Recruits cost 1 gold more at your next 2 recruit rows',
        outcomes: [gold(6), { kind: 'omen', omen: { kind: 'shopTax', gold: 1, visits: 2 } }],
      },
    ],
  },

  // ------------------------------------------------------------ new from the suggestions page
  dice_den: {
    id: 'dice_den',
    title: 'The Dice Den',
    text: 'Lanterns, smoke and the rattle of bone dice. A one-eyed dealer waves you to the table and shows you his odds.',
    choices: [
      {
        label: 'Bet 6 gold (6 gold): roll 4 or more on a die and win 12 gold',
        result: 'A five. The dealer pushes the coins across with a grunt.',
        lostResult: 'A two. The dealer sweeps your coins away.',
        requires: { gold: 6 },
        outcomes: [gold(-6), { kind: 'gamble', chance: 0.5, win: [gold(12)], lose: [] }],
      },
      {
        label: 'Bet your skin (10 health): roll 3 or more and win a random combined item',
        result: 'Steady hands. The dealer slides a bundle across the table.',
        lostResult: 'The knife slips. The table laughs.',
        outcomes: [health(-10), { kind: 'gamble', chance: 2 / 3, win: [combined], lose: [] }],
      },
      {
        label: 'Bet a recruit: roll 5 or more and a copy joins; otherwise the dealer keeps it',
        result: 'Double sixes. The dealer has a cousin who fights just like yours.',
        lostResult: 'Snake eyes. Your recruit leaves with the dealer.',
        pick: 'notLast',
        outcomes: [
          { kind: 'gamble', chance: 1 / 3, win: [{ kind: 'copyPicked' }], lose: [{ kind: 'losePicked' }] },
        ],
      },
      {
        label: 'Watch the tables: see who fights beside the boss of this act',
        result: 'The travellers talk of the guards at the end of the road. You listen.',
        outcomes: [{ kind: 'scoutBoss' }],
      },
    ],
  },
  rival_warband: {
    id: 'rival_warband',
    title: 'The Rival Warband',
    text: 'Another warband camps by the river, about your size. Their captain eyes your banners and calls out an offer.',
    choices: [
      {
        label: 'Challenge them: a fight. Win, and take their best piece and 8 gold',
        result: 'The rivals scatter, leaving their best piece in the mud.',
        lostResult: 'The rivals drive you off and keep the riverbank.',
        outcomes: [{ kind: 'challenge', budgetMult: 1, win: [combined, gold(8)] }],
      },
      {
        label: 'Swap a fighter: one of yours leaves, a random 2-cost unit of theirs joins',
        result: 'Two fighters cross the river, each muttering about the other side.',
        pick: 'notLast',
        outcomes: [{ kind: 'losePicked' }, { kind: 'randomUnit', cost: 2 }],
      },
      {
        label: 'Share the fire: heal 10 health',
        result: 'Songs, stew and no knives drawn. You sleep well for once.',
        outcomes: [health(10)],
      },
    ],
  },
  ferry: {
    id: 'ferry',
    title: 'The Ferry',
    text: 'The bridge is out. A ferryman leans on his pole: his boat can take you past the camp ahead, for a price.',
    choices: [
      {
        label: 'Pay the ferryman (5 gold): sail past your next battle',
        result: 'The camp slides by on the far bank. Nobody sees you go.',
        requires: { gold: 5 },
        outcomes: [gold(-5), { kind: 'omen', omen: { kind: 'skip' } }],
      },
      {
        label: 'Swim it (8 health): gain 4 gold found on the far bank',
        result: 'Soaked to the bone, you find a drowned purse in the reeds.',
        outcomes: [health(-8), gold(4)],
      },
      {
        label: 'Build a raft (2 Vanguard on your board): your Vanguards gain 12% health',
        result: 'The raft holds. Your front line looks pleased with itself.',
        requires: onBoard('vanguard', 2),
        outcomes: [{ kind: 'bless', stats: { pct: { maxHp: 12 } }, trait: 'vanguard' }],
      },
      {
        label: 'Take the boat: sail past your next battle for free',
        result: 'The ferryman swears at you from the water all the way across.',
        risk: 'Your next elite fields a bigger team',
        outcomes: [
          { kind: 'omen', omen: { kind: 'skip' } },
          { kind: 'omen', omen: { kind: 'harder', on: 'elite', budgetMult: 1.2, gold: 0 } },
        ],
      },
    ],
  },
  old_master: {
    id: 'old_master',
    title: 'The Old Master',
    text: 'A retired champion sits under an oak, sword across his knees. He takes one pupil a year, he says, and this year is not over.',
    choices: [
      {
        label: 'Spar with him: one of yours duels the master. Win, and take his blade',
        result: 'The master yields with a smile and hands over his sword.',
        lostResult:
          'The master taps your fighter on the shoulder with the flat of his blade. Again, he says.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'ashigaru', win: [combined] }],
      },
      {
        label: 'Pay for a lesson (4 gold): your Blades gain 15% attack speed',
        result: 'He corrects every grip in your warband. Twice.',
        requires: { gold: 4 },
        outcomes: [gold(-4), { kind: 'bless', stats: { pct: { attackSpeed: 15 } }, trait: 'blade' }],
      },
      {
        label: 'Take a private lesson (3 gold): one unit gains 25% attack damage',
        result: 'An afternoon under the oak. Your fighter walks back taller.',
        requires: { gold: 3 },
        pick: 'any',
        outcomes: [gold(-3), { kind: 'bless', stats: { pct: { attackDamage: 25 } }, picked: true }],
      },
    ],
  },
  pilgrim_caravan: {
    id: 'pilgrim_caravan',
    title: 'The Pilgrim Caravan',
    text: 'A line of pilgrims winds toward the monastery, with bandits on every hill. Their leader asks for an escort.',
    choices: [
      {
        label: 'Escort them: your next battle fields a bigger team. Win it for 12 gold and a combined item',
        result: 'You take the pilgrims under your banner. The hills go quiet, for now.',
        risk: 'Your next battle fields a bigger team',
        outcomes: [
          { kind: 'omen', omen: { kind: 'harder', on: 'battle', budgetMult: 1.3, gold: 12, itemTier: 2 } },
        ],
      },
      {
        label: 'Walk with them (2 Oathbound on your board): heal 15 health, your Oathbound gain 10% health',
        result: 'Hymns on the road. Your knights stand straighter for days.',
        requires: onBoard('templars', 2),
        outcomes: [health(15), { kind: 'bless', stats: { pct: { maxHp: 10 } }, trait: 'templars' }],
      },
      {
        label: 'Tax the road: gain 8 gold',
        result: 'Coins, and dark looks. The story will reach the towns ahead.',
        risk: 'Recruits cost 1 gold more at your next 3 recruit rows',
        outcomes: [gold(8), { kind: 'omen', omen: { kind: 'shopTax', gold: 1, visits: 3 } }],
      },
    ],
  },
  seer: {
    id: 'seer',
    title: 'The Seer',
    text: 'A blind woman by a dead fire turns her face to you before you speak. She knows who stands guard at the end of this road.',
    choices: [
      {
        label: 'Ask about the end (3 gold): see who fights beside the boss of this act',
        result: 'She describes them one by one. You start to plan.',
        requires: { gold: 3 },
        outcomes: [gold(-3), { kind: 'scoutBoss' }],
      },
      {
        label: 'Curse the boss (12 health): the boss of this act fights with 15% less health',
        result: 'You bleed into her bowl. Far away, something stumbles.',
        outcomes: [health(-12), { kind: 'omen', omen: { kind: 'bossHp', pct: 15 } }],
      },
      {
        label: 'Ask for a gift (9 gold): gain a random combined item',
        result: 'She reaches into the ashes and hands you something that was not there before.',
        requires: { gold: 9 },
        outcomes: [gold(-9), combined],
      },
    ],
  },
  bridge_toll: {
    id: 'bridge_toll',
    title: 'The Bridge Toll',
    text: 'A giant in mismatched armour sits on the only bridge. "Toll," he rumbles, "or a fight. I like fights."',
    choices: [
      {
        label: 'Pay the toll (6 gold): heal 6 health on the far side',
        result: 'He bites the coin and lumbers off the bridge. You rest on the far bank.',
        requires: { gold: 6 },
        outcomes: [gold(-6), health(6)],
      },
      {
        label: 'Duel the giant: one of yours faces him alone. Win, and take his war hammer',
        result: 'The giant topples into the river with a splash heard for miles.',
        lostResult: 'The giant flicks your fighter off the bridge and goes back to his nap.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'fallen_knight', win: [combined] }],
      },
      {
        label: 'Rush him (3 Blade on your board): gain his purse, 7 gold',
        result: 'Three blades, one giant. It is over before he finds his hammer.',
        requires: onBoard('blade', 3),
        outcomes: [gold(7)],
      },
      {
        label: 'Go around (6 health): a long day through the marsh, and 2 gold in the mud',
        result: 'Mud to the knees, but you are past him.',
        outcomes: [health(-6), gold(2)],
      },
    ],
  },
  sealed_crates: {
    id: 'sealed_crates',
    title: 'Sealed Crates',
    text: 'A wrecked wagon, three crates still nailed shut. One of them is moving.',
    roll: { kind: 'crates' },
    // Which crate holds which is shuffled on arrival; peeking shows one before you open it.
    crates: [
      {
        label: 'Open the long crate: something rattles inside',
        holds: 'a random combined item',
        result: 'Weapons, packed in straw. A good haul.',
        outcomes: [combined],
      },
      {
        label: 'Open the heavy crate: it clinks',
        holds: '15 gold',
        result: 'Coin, and a lot of it.',
        outcomes: [gold(15)],
      },
      {
        label: 'Open the crate that moves: something breathes inside',
        holds: 'a starving wolf',
        result: 'A wolf bursts out. It takes a bite before it runs.',
        outcomes: [health(-12)],
      },
    ],
    choices: [
      {
        label: 'Have your archer look (a Marksman on your board): see inside one crate, then choose',
        result: 'Your archer squints through the slats.',
        requires: onBoard('marksman', 1),
        outcomes: [{ kind: 'peek' }],
      },
    ],
  },

  // ------------------------------------------------------------ new (spec 0109)
  plague_village: {
    id: 'plague_village',
    title: 'Plague Village',
    text: 'Doors marked with chalk crosses. A few faces watch from the windows; most windows are dark.',
    choices: [
      {
        label: 'Tend the sick (10 health): gain a random 1-cost unit and a random component',
        result: 'You carry water for a day. A grateful youth follows you out with a gift.',
        outcomes: [health(-10), { kind: 'randomUnit', cost: 1 }, component],
      },
      {
        label: 'Loot the empty houses: gain 10 gold',
        result: 'The dead keep good silver. The cough starts that evening.',
        risk: 'The plague: lose 2 health after each of your next 3 fights',
        outcomes: [gold(10), { kind: 'omen', omen: { kind: 'tithe', health: -2, fights: 3 } }],
      },
      {
        label: 'Raise the dead (2 Barrow Host on your board): a random 2-cost Barrow Host unit joins',
        result: 'The village has no shortage of volunteers, and none of them breathe.',
        requires: onBoard('barrow', 2),
        outcomes: [{ kind: 'randomUnit', cost: 2, trait: 'barrow' }],
      },
    ],
  },
  beached_longship: {
    id: 'beached_longship',
    title: 'The Beached Longship',
    text: 'A dragon-prowed longship lies on its side in the shallows, its crew long gone.',
    choices: [
      {
        label: 'Haul it to water (2 Frostborn on your board): your Frostborn gain 15% attack speed',
        result:
          'Your raiders put their backs into it and sing the old songs. The ship floats, and so do their spirits.',
        requires: onBoard('northmen', 2),
        outcomes: [{ kind: 'bless', stats: { pct: { attackSpeed: 15 } }, trait: 'northmen' }],
      },
      {
        label: 'Strip the hull: gain a random component',
        result: 'Iron nails, a good axe, a coil of rope. You take what is worth carrying.',
        outcomes: [component],
      },
      {
        label: 'Row it downriver (8 health): sail past your next battle',
        result: 'Blistered hands, but the next camp passes by on the bank.',
        outcomes: [health(-8), { kind: 'omen', omen: { kind: 'skip' } }],
      },
    ],
  },
  tea_house: {
    id: 'tea_house',
    title: 'The Tea House',
    text: 'A paper lantern sways over a quiet porch. Inside, an old master pours tea for anyone who sits.',
    choices: [
      {
        label: 'Share a pot (2 gold): heal 12 health',
        result: 'The tea is green and bitter, and you feel the road leave your bones.',
        requires: { gold: 2 },
        outcomes: [gold(-2), health(12)],
      },
      {
        label:
          'Sit with the monks (2 Eastern Dynasty on your board): your Mystics start their next 3 fights with full mana',
        result: 'Silence, incense, and a long breath out. Your mystics wake already humming.',
        requires: onBoard('empire', 2),
        outcomes: [{ kind: 'bless', stats: { flat: { startingMana: 100 } }, fights: 3, trait: 'mystic' }],
      },
      {
        label: 'Wrestle the house champion: one of yours duels him. Win, and take his belt',
        result: 'Your fighter throws the champion out of the ring. He bows and hands over his belt.',
        lostResult: 'Your fighter lands outside the ring. The house applauds politely.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'rikishi', win: [combined] }],
      },
    ],
  },
  tourney: {
    id: 'tourney',
    title: 'The Tourney',
    text: 'Banners, trumpets and a muddy list field. A herald calls for challengers to face the champion of the day.',
    choices: [
      {
        label: 'Enter the joust: one of yours duels the champion. Win for 10 gold and a combined item',
        result: 'The crowd roars as the champion goes down. The purse is yours.',
        lostResult: 'The champion unhorses your fighter to cheers.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'oathsworn', win: [gold(10), combined] }],
      },
      {
        label: 'Bet on the favourite (5 gold): a 3 in 5 chance to win 10 gold',
        result: 'The favourite wins. The bookmaker pays, grudgingly.',
        lostResult: 'The favourite falls in the first pass.',
        requires: { gold: 5 },
        outcomes: [gold(-5), { kind: 'gamble', chance: 0.6, win: [gold(10)], lose: [] }],
      },
      {
        label: 'Squire for a knight (2 Oathbound on your board): your Oathbound gain 15% armour',
        result: 'Your knights polish, mend and learn. Their armour sits better for it.',
        requires: onBoard('templars', 2),
        outcomes: [{ kind: 'bless', stats: { pct: { armor: 15 } }, trait: 'templars' }],
      },
    ],
  },
  wolf_pack: {
    id: 'wolf_pack',
    title: 'Wolf Pack',
    text: 'Eyes in the dark, all around the camp. The pack is hungry, and getting bolder.',
    choices: [
      {
        label: 'Drive them off (8 health): gain 6 gold for the pelts',
        result: 'Torches and steel. By dawn you have pelts to sell.',
        outcomes: [health(-8), gold(6)],
      },
      {
        label: 'Feed them a recruit: one unit is lost, and your units gain 12% attack speed',
        result:
          'A terrible choice. The pack follows at a distance after that, and your warband never sleeps easy again.',
        pick: 'notLast',
        outcomes: [{ kind: 'losePicked' }, { kind: 'boardStats', stats: { pct: { attackSpeed: 12 } } }],
      },
      {
        label: 'Post your archers (a Marksman on your board): gain 8 gold for the pelts, and lose nothing',
        result: 'Your archer picks them off one by one from the wagon.',
        requires: onBoard('marksman', 1),
        outcomes: [gold(8)],
      },
    ],
  },
  alchemist: {
    id: 'alchemist',
    title: 'The Alchemist',
    text: 'A cart of bubbling glass, and a woman with singed eyebrows who swears every vial is safe.',
    choices: [
      {
        label:
          'Drink the red vial: a 1 in 2 chance your units gain 15% attack damage, else you lose 10 health',
        result: 'Fire in your veins, and in your warband’s blades.',
        lostResult: 'You wake up an hour later, in a ditch, with a headache.',
        outcomes: [
          {
            kind: 'gamble',
            chance: 0.5,
            win: [{ kind: 'boardStats', stats: { pct: { attackDamage: 15 } } }],
            lose: [health(-10)],
          },
        ],
      },
      {
        label: 'Buy an elixir (5 gold): one unit gains 30% health',
        result: 'Your fighter drinks it and stands a head taller. Probably.',
        requires: { gold: 5 },
        pick: 'any',
        outcomes: [gold(-5), { kind: 'bless', stats: { pct: { maxHp: 30 } }, picked: true }],
      },
      {
        label: 'Sell her your spares (an item): lose a random item, gain 8 gold',
        result: 'She weighs it, sniffs it, and pays.',
        requires: { items: 1 },
        outcomes: [{ kind: 'loseRandomItem' }, gold(8)],
      },
    ],
  },
  siege_camp: {
    id: 'siege_camp',
    title: 'The Siege Camp',
    text: 'An abandoned siege camp, tents slashed and fires cold. Whatever they were besieging won.',
    choices: [
      {
        label: 'Search the tents: gain a random component and 3 gold',
        result: 'Soldiers leave a lot behind when they run.',
        outcomes: [component, gold(3)],
      },
      {
        label: 'Haul off the ballista (10 health): a Ballista joins',
        result: 'It takes the whole warband and most of the day. Worth it.',
        requires: { room: 'ballista' },
        outcomes: [health(-10), { kind: 'recruit', unit: 'ballista' }],
      },
      {
        label: 'Read the orders: see who fights beside the boss of this act',
        result: 'The captain’s orders name every guard at the end of the road. You read them twice.',
        outcomes: [{ kind: 'scoutBoss' }],
      },
    ],
  },
  crossroads: {
    id: 'crossroads',
    title: 'The Crossroads',
    text: 'Four roads, one gallows, and a man in a black hat who was not there a moment ago. "Let us make a deal."',
    choices: [
      {
        label: 'Sell a year of life (20 health): gain a random combined item and 6 gold',
        result: 'He writes something in a little book. Your hands look older.',
        outcomes: [health(-20), combined, gold(6)],
      },
      {
        label: 'Ask the boss’s weakness (8 health): the boss of this act fights with 12% less health',
        result: 'He whispers a name, and a fear. You remember both.',
        outcomes: [health(-8), { kind: 'omen', omen: { kind: 'bossHp', pct: 12 } }],
      },
      {
        label: 'Refuse him: gain 2 gold he dropped',
        result: 'He shrugs and is gone. A coin lies where he stood.',
        outcomes: [gold(2)],
      },
    ],
  },
  lost_child: {
    id: 'lost_child',
    title: 'The Lost Child',
    text: 'A child sits on a milestone, crying, far from any village. The road behind leads home, the long way.',
    choices: [
      {
        label: 'Take them home (6 health): the village pays 10 gold',
        result: 'A long walk back, and a mother who will not stop thanking you.',
        outcomes: [health(-6), gold(10)],
      },
      {
        label: 'Teach them to fight: gain a random 1-cost unit',
        result: 'They pick up a stick and follow. In a week they are better with it than your cook.',
        outcomes: [{ kind: 'randomUnit', cost: 1 }],
      },
      {
        label: 'Leave them with your priest (an Oathbound on your board): heal 10 health, gain 4 gold',
        result: 'Your priest finds the child’s kin on the road, and the kin are generous.',
        requires: onBoard('templars', 1),
        outcomes: [health(10), gold(4)],
      },
    ],
  },
  storm_pass: {
    id: 'storm_pass',
    title: 'Storm on the Pass',
    text: 'Snow comes down sideways and the path vanishes. A cave mouth yawns to the left; the pass goes on to the right.',
    choices: [
      {
        label: 'Push through (12 health): your units gain 12% health',
        result: 'Frostbitten, but hardened. Whatever is ahead will feel warm.',
        outcomes: [health(-12), { kind: 'boardStats', stats: { pct: { maxHp: 12 } } }],
      },
      {
        label: 'Shelter in the cave: a 1 in 2 chance of a random component, else a bear takes 10 health',
        result: 'An old camp, a dead traveller, and his pack.',
        lostResult: 'The cave was taken. The bear makes that very clear.',
        outcomes: [{ kind: 'gamble', chance: 0.5, win: [component], lose: [health(-10)] }],
      },
      {
        label: 'Make camp (4 gold): heal 10 health',
        result: 'A fire, a pot of stew, and a long night.',
        requires: { gold: 4 },
        outcomes: [gold(-4), health(10)],
      },
    ],
  },
  bandit_ambush: {
    id: 'bandit_ambush',
    title: 'Bandit Ambush',
    text: 'Arrows thud into the cart. Bandits on both slopes, and a voice: "Your purse, or your lives!"',
    choices: [
      {
        label: 'Pay them off (5 gold): they let you pass',
        result: 'They take the purse and melt into the trees.',
        requires: { gold: 5 },
        outcomes: [gold(-5), { kind: 'nothing' }],
      },
      {
        label: 'Fight through: a fight now. Win, and take their loot, 10 gold and a component',
        result: 'The bandits scatter. Their camp is well stocked.',
        lostResult: 'You break out, but leave blood on the road.',
        outcomes: [{ kind: 'challenge', budgetMult: 0.8, win: [gold(10), component] }],
      },
      {
        label: 'Throw them an item (an item): lose a random item',
        result: 'They squabble over it, and you slip away.',
        requires: { items: 1 },
        outcomes: [{ kind: 'loseRandomItem' }],
      },
      {
        label: 'Ambush the ambushers (3 Blade on your board): gain 8 gold',
        result: 'Your blades go up the slope quietly. The voice stops shouting.',
        requires: onBoard('blade', 3),
        outcomes: [gold(8)],
      },
    ],
  },
  oracle_bones: {
    id: 'oracle_bones',
    title: 'The Oracle Bones',
    text: 'In a roadside shrine, a tortoise shell lies cracked over cold coals, carved with questions nobody answered.',
    choices: [
      {
        label:
          'Read the bones (a Mystic on your board): see who fights beside the boss of this act, and heal 6 health',
        result: 'Your mystic reads the cracks aloud: names, numbers, places in a line.',
        requires: onBoard('mystic', 1),
        outcomes: [{ kind: 'scoutBoss' }, health(6)],
      },
      {
        label: 'Burn incense (4 gold): your units gain 15% mana gain',
        result: 'Sweet smoke follows your warband for days.',
        requires: { gold: 4 },
        outcomes: [gold(-4), { kind: 'boardStats', stats: { pct: { manaGainMult: 15 } } }],
      },
      {
        label: 'Crack a new bone: a 1 in 2 chance of a combined item, else a curse',
        result: 'The crack runs true. Under the shell lies an offering.',
        lostResult: 'The bone splits badly. You feel it in your teeth for days.',
        risk: 'The curse: lose 3 health after each of your next 3 fights',
        outcomes: [
          {
            kind: 'gamble',
            chance: 0.5,
            win: [combined],
            lose: [{ kind: 'omen', omen: { kind: 'tithe', health: -3, fights: 3 } }],
          },
        ],
      },
    ],
  },
  wandering_bard: {
    id: 'wandering_bard',
    title: 'The Wandering Bard',
    text: 'A bard with a cracked lute and a fine voice offers to sing of your deeds, or to join them.',
    choices: [
      {
        label: 'Pay for a song (4 gold): your units gain 10% attack damage',
        result: 'A rousing tune about your warband, mostly true.',
        requires: { gold: 4 },
        outcomes: [gold(-4), { kind: 'boardStats', stats: { pct: { attackDamage: 10 } } }],
      },
      {
        label: 'Let them join: gain a random 2-cost Mystic',
        result: 'The bard packs the lute and falls in, still humming.',
        outcomes: [{ kind: 'randomUnit', cost: 2, trait: 'mystic' }],
      },
      {
        label: 'Steal the lute: gain 7 gold',
        result: 'A fine lute fetches a fine price. The bard’s next song is about you, too.',
        risk: 'Recruits cost 1 gold more at your next 3 recruit rows',
        outcomes: [gold(7), { kind: 'omen', omen: { kind: 'shopTax', gold: 1, visits: 3 } }],
      },
    ],
  },
  collapsed_mine: {
    id: 'collapsed_mine',
    title: 'The Collapsed Mine',
    text: 'A mine shaft caved in, ore carts still on the rails. Something glitters under the rubble.',
    choices: [
      {
        label: 'Dig (12 health): gain two random components',
        result: 'Hours of rubble, and two pieces worth the blisters.',
        outcomes: [health(-12), component, component],
      },
      {
        label:
          'Send your Vanguards (2 Vanguard on your board): gain two random components, no digging for you',
        result: 'Your shield-bearers hold up the roof while you pick through the carts.',
        requires: onBoard('vanguard', 2),
        outcomes: [component, component],
      },
      {
        label: 'Sell the claim: gain 5 gold',
        result: 'A prospector in the next village buys the map off you.',
        outcomes: [gold(5)],
      },
    ],
  },
  bone_market: {
    id: 'bone_market',
    title: 'The Bone Market',
    text: 'Under a dead oak, hooded traders sell things best not looked at too closely. They buy, too.',
    choices: [
      {
        label: 'Transfer a recruit: one unit leaves for its cost in gold, plus 4',
        result: 'A hooded trader leads your recruit away by the hand.',
        pick: 'notLast',
        outcomes: [{ kind: 'sellPicked', bonus: 4 }],
      },
      {
        label: 'Hire a risen (6 gold): gain a random 2-cost Barrow Host unit',
        result: 'It shuffles after you, quiet and tireless.',
        requires: { gold: 6 },
        outcomes: [gold(-6), { kind: 'randomUnit', cost: 2, trait: 'barrow' }],
      },
      {
        label:
          'Haggle with the Pontiff (2 Barrow Host on your board): gain a random combined item for 4 gold',
        result: 'The Pontiff knows your kind. The price is fair, for once.',
        requires: { ...onBoard('barrow', 2), gold: 4 },
        outcomes: [gold(-4), combined],
      },
    ],
  },
  holmgang: {
    id: 'holmgang',
    title: 'Holmgang',
    text: 'A northern chief plants an axe in the road. By old law, you fight the chief on the hide, or pay the blood price.',
    choices: [
      {
        label: 'Accept the holmgang: one of yours duels the chief. Win, and take the axe',
        result: 'The chief goes down on the hide. By law, the axe is yours.',
        lostResult: 'Your fighter steps off the hide first. The chief laughs.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'shieldmaiden', win: [combined] }],
      },
      {
        label: 'Pay the blood price (4 gold): the chief\u2019s skald joins you, a random 2-cost unit',
        result: 'The chief takes the silver, and the skald, bored of the hall, comes with you.',
        requires: { gold: 4 },
        outcomes: [gold(-4), { kind: 'randomUnit', cost: 2 }],
      },
      {
        label: 'Drink with them (2 Frostborn on your board): heal 8 health, your units gain 10% health',
        result: 'Mead, boasting, and one broken table. Friends by morning.',
        requires: onBoard('northmen', 2),
        outcomes: [health(8), { kind: 'boardStats', stats: { pct: { maxHp: 10 } } }],
      },
    ],
  },
  knights_grave: {
    id: 'knights_grave',
    title: 'The Knight’s Grave',
    text: 'A cairn by the road, a rusted helm on top and a sword driven into the stones.',
    choices: [
      {
        label: 'Take his sword: gain a random combined item',
        result: 'The blade comes out of the stones too easily.',
        risk: 'A curse: lose 3 health after each of your next 3 fights',
        outcomes: [combined, { kind: 'omen', omen: { kind: 'tithe', health: -3, fights: 3 } }],
      },
      {
        label: 'Pray over him (an Oathbound on your board): your units gain 10% armour',
        result: 'Your knight kneels a long time. When she stands, the whole warband stands straighter.',
        requires: onBoard('templars', 1),
        outcomes: [{ kind: 'boardStats', stats: { pct: { armor: 10 } } }],
      },
      {
        label: 'Rebuild the cairn (4 gold): heal 15 health',
        result: 'Honest work in quiet company. You sleep well that night.',
        requires: { gold: 4 },
        outcomes: [gold(-4), health(15)],
      },
    ],
  },
  merchant_prince: {
    id: 'merchant_prince',
    title: 'The Merchant Prince',
    text: 'A gilded carriage, a bored prince, and an offer for anyone with coin and patience.',
    choices: [
      {
        label: 'Invest (10 gold): he pays back 5 gold after each of your next 3 fights',
        result: 'He writes you a note in a fine hand. The interest is generous.',
        requires: { gold: 10 },
        outcomes: [gold(-10), { kind: 'omen', omen: { kind: 'tithe', gold: 5, fights: 3 } }],
      },
      {
        label: 'Buy on credit: gain a random combined item now',
        result: 'The prince smiles. He always gets paid.',
        risk: 'A debt: pay 3 gold after each of your next 4 fights',
        outcomes: [combined, { kind: 'omen', omen: { kind: 'tithe', gold: -3, fights: 4 } }],
      },
      {
        label: 'Sell him a trinket: gain 4 gold',
        result: 'He buys it out of boredom. You will take it.',
        outcomes: [gold(4)],
      },
    ],
  },
  ghost_regiment: {
    id: 'ghost_regiment',
    title: 'The Ghost Regiment',
    text: 'Fog, drums, and a column of pale soldiers marching nowhere. Their officer turns to you and salutes.',
    choices: [
      {
        label: 'Lead them (3 Barrow Host on your board): a random 3-cost Barrow Host unit joins',
        result: 'The officer falls in behind your banner. The rest fade, content.',
        requires: onBoard('barrow', 3),
        outcomes: [{ kind: 'randomUnit', cost: 3, trait: 'barrow' }],
      },
      {
        label: 'Release them (6 health): your units gain 10% attack damage',
        result: 'You speak the words. The drums stop, and something of their courage stays with you.',
        outcomes: [health(-6), { kind: 'boardStats', stats: { pct: { attackDamage: 10 } } }],
      },
      {
        label: 'March with them a while: gain 5 gold from their pay chest',
        result: 'Their pay chest is still full. They will not miss it.',
        risk: 'A Shade joins the enemy in your next fight',
        outcomes: [gold(5), { kind: 'omen', omen: { kind: 'foeJoins', unit: 'shade' } }],
      },
    ],
  },
  dojo: {
    id: 'dojo',
    title: 'The Dojo',
    text: 'A training hall on a hillside, its floor worn smooth by bare feet. The sensei bows and waits.',
    choices: [
      {
        label: 'Pay tuition (4 gold): one unit gains 25% attack speed',
        result: 'A week of forms, and your fighter moves like water.',
        requires: { gold: 4 },
        pick: 'any',
        outcomes: [gold(-4), { kind: 'bless', stats: { pct: { attackSpeed: 25 } }, picked: true }],
      },
      {
        label: 'Fight the sensei: one of yours duels him. Win, and take his scroll',
        result: 'The sensei bows lower than before and hands over a scroll.',
        lostResult: 'Your fighter wakes up on the smooth floor, wiser.',
        risk: 'If you lose: your unit is wounded and starts its next battle with less health',
        pick: 'any',
        outcomes: [{ kind: 'challenge', foe: 'dao_initiate', win: [combined] }],
      },
      {
        label:
          'Train with the students (2 Eastern Dynasty on your board): your Blades gain 15% attack damage',
        result: 'Your fighters drill with the students until dark.',
        requires: onBoard('empire', 2),
        outcomes: [{ kind: 'bless', stats: { pct: { attackDamage: 15 } }, trait: 'blade' }],
      },
    ],
  },
  mirror_pool: {
    id: 'mirror_pool',
    title: 'The Mirror Pool',
    text: 'A still pool in a ring of standing stones. Your reflections look back, a moment too late.',
    choices: [
      {
        label: 'Gaze into it (15 health): a copy of one of your units joins',
        result: 'Your fighter’s reflection steps out of the water, dripping, and nods.',
        pick: 'any',
        outcomes: [health(-15), { kind: 'copyPicked' }],
      },
      {
        label: 'Drink from it: heal 15 health',
        result: 'Cold, clear and strange. You feel younger.',
        outcomes: [health(15)],
      },
      {
        label: 'Throw a coin (1 gold): a 1 in 3 chance of a random combined item',
        result: 'The coin sinks, and something rises.',
        lostResult: 'The coin sinks. Nothing else happens.',
        requires: { gold: 1 },
        outcomes: [gold(-1), { kind: 'gamble', chance: 1 / 3, win: [combined], lose: [] }],
      },
    ],
  },

  // ------------------------------------------------------------ spec 0161: events about items
  pawnbroker: {
    id: 'pawnbroker',
    title: 'The Pawnbroker',
    text: 'Three brass balls hang over a cart hung with other people’s swords. The owner has already looked you over, and priced you.',
    choices: [
      {
        label: 'Trade something in (an item): lose a random item, gain a random combined item',
        result:
          'He picks through your packs himself. What he gives back has had a harder life, and a better maker.',
        requires: { items: 1 },
        outcomes: [{ kind: 'loseRandomItem' }, combined],
      },
      {
        label: 'Buy an unclaimed pledge (9 gold): gain 2 random components',
        result: 'The ticket is ten years old. Nobody is coming back for these.',
        requires: { gold: 9 },
        outcomes: [gold(-9), component, component],
      },
      {
        label: 'Pawn your word: gain 7 gold now, and pay 3 gold after each of your next 3 fights',
        result: 'He writes your name in a very thick book.',
        outcomes: [gold(7), { kind: 'omen', omen: { kind: 'tithe', gold: -3, fights: 3 } }],
      },
    ],
  },
  ruined_armory: {
    id: 'ruined_armory',
    title: 'The Ruined Armoury',
    text: 'The roof of the old armoury came down years ago. Between the beams, steel still shines.',
    choices: [
      {
        label: 'Hire diggers (8 gold): gain a random combined item',
        result: 'Four men, two shovels, one afternoon. They find it under the last beam.',
        requires: { gold: 8 },
        outcomes: [gold(-8), combined],
      },
      {
        label:
          'Send in the smiths (2 Deepforge Dwarves on your board): gain a random combined item and a component',
        result: 'They prop the beams, walk in, argue about the hinges, and come out with a treasure.',
        requires: onBoard('dwarves', 2),
        outcomes: [combined, component],
      },
      {
        label: 'Drive out the squatters: a fight now. Win, and take a random combined item and 4 gold',
        result: 'They leave in a hurry. You go through what they were guarding.',
        lostResult: 'They were living here for a reason. You leave them to it.',
        outcomes: [{ kind: 'challenge', budgetMult: 1, win: [combined, gold(4)] }],
      },
    ],
  },
  fallen_star: {
    id: 'fallen_star',
    title: 'The Fallen Star',
    text: 'A crater smokes beside the road. At the bottom lies a lump of black iron, humming to itself.',
    choices: [
      {
        label: 'Carry it off: your next elite fields a bigger team. Beat it for a random unique item',
        result: 'It hums louder as you walk. Something ahead of you has heard it.',
        outcomes: [
          { kind: 'omen', omen: { kind: 'harder', on: 'elite', budgetMult: 1.25, gold: 0, itemTier: 3 } },
        ],
      },
      {
        label: 'Break off a piece (6 health): gain a random component',
        result: 'It burns through one glove, then the other. You keep hold of it.',
        outcomes: [health(-6), component],
      },
      {
        label: 'Have your mystic listen (a Mystic on your board): your units gain 20% mana gain',
        result: 'The mystic hums the same note back. It stays with all of you.',
        requires: onBoard('mystic', 1),
        outcomes: [{ kind: 'boardStats', stats: { pct: { manaGainMult: 20 } } }],
      },
    ],
  },
  night_auction: {
    id: 'night_auction',
    title: 'The Night Auction',
    text: 'Hooded lanterns, hushed voices, and a locked case on a velvet cloth. Nobody here asks where anything came from.',
    choices: [
      {
        label: 'Bid on the locked case (24 gold): gain a random unique item',
        result: 'The hammer falls. The room goes quiet, and looks at you a little too long.',
        requires: { gold: 24 },
        outcomes: [gold(-24), { kind: 'randomItem', tier: 3 }],
      },
      {
        label: 'Bid on a sealed lot (5 gold): a 1 in 2 chance of a random combined item',
        result: 'Under the sacking, and under the straw, lies something worth having.',
        lostResult: 'Sacking. Then straw. Then more straw.',
        requires: { gold: 5 },
        outcomes: [gold(-5), { kind: 'gamble', chance: 0.5, win: [combined], lose: [] }],
      },
      {
        label: 'Put something up for sale (an item): lose a random item, gain 10 gold',
        result: 'Two hoods bid against each other. You try not to smile.',
        requires: { items: 1 },
        outcomes: [{ kind: 'loseRandomItem' }, gold(10)],
      },
      {
        label: 'Cut the purses of the bidders: gain 6 gold',
        result: 'Hoods are bad for looking down. You are gone before the first shout.',
        risk: 'A Shade joins the enemy in your next fight',
        outcomes: [gold(6), { kind: 'omen', omen: { kind: 'foeJoins', unit: 'shade' } }],
      },
    ],
  },

  // ------------------------------------------------------------ not in a pool
  /** A battle the ferry or the longship passed by (spec 0109). */
  sailed_past: {
    id: 'sailed_past',
    title: 'Sailed Past',
    text: 'The camp ahead slides by on the far bank. Its fires burn, and nobody sees you go.',
    choices: [{ label: 'Go on: no fight here, and no pay', result: '', outcomes: [] }],
  },

  // Places built on events (spec 0059 step 3): their choices come from what they roll on arrival
  // (src/core/run/places.ts), so they list none here and are never in an act's event pool.
  place_quest: {
    id: 'place_quest',
    title: 'A Call for Volunteers',
    text: 'A notice board by the road, thick with errands. Send one fighter and march on without it. It returns with the reward at the camp ahead, under the green ! on the map. Miss the camp and you get the fighter back late, with no reward.',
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
    lostText: 'The vault stands open and bare. Word of the fight you lost on this road came ahead of you.',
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
};
