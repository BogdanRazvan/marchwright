import { defineCharacter } from '../define';

/** The Elves' poisoner: roots hold his prey still while the venom piles up. */
export default defineCharacter({
  id: 'thornweaver',
  name: 'Thornweaver',
  faction: 'elves',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  // Kept out of runs until the line can evolve, like the Swiftbow (2026-12-10).
  unlocked: false,
  looks: {
    // Dark braided hair under a wreath of leaves, pointed ears, a leaf green robe over bark brown and a staff.
    body: 'Mage',
    props: ['2H_Staff'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_A',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 115,
    accentHue: 95,
    tone: 0.65,
    gild: false,
    color: '#7fbf3f',
    height: 1.02,
    projectile: 'orb',
    feel: { weight: 0.8, impact: '#b8e878', debris: 'nature' },
    figure: {
      build: { head: 0.5, legs: 2.15, torso: 1.25, arms: 1.1, bulk: 0.82, hips: 0.85, hunch: 0.08 },
      head: {
        shape: 'gaunt',
        skin: '#d8b48e',
        nose: 'long',
        jaw: 'pointed',
        eyes: 'glow',
        ears: 'pointed',
        hair: 'braid',
        hairColor: '#4a3222',
        headwear: 'laurel',
        headwearColor: '#7fbf3f',
      },
      garb: [
        { piece: 'robe', color: '#3a7038' },
        { piece: 'vials', color: '#b8e878' },
        { piece: 'shoulderCape', color: '#5e4a36' },
      ],
    },
  },
  stats: {
    maxHp: 590, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 34, // per basic attack: most of his damage is the poison
    attackSpeed: 0.85, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'strangleroot',
      name: 'Strangleroot',
      description:
        '[stun:Entangles his target for {0.0}s] and adds {0.2.stacks} [poison:poison stacks of {0.2}/s].',
      headline: 'Roots and venom',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'root', durationSec: 2.5 },
            // The mark Venom Thorns looks for, as long as the root.
            { type: 'buff', buff: { id: 'entangled', durationSec: 2.5, stacking: 'refresh' } },
            { type: 'ailment', element: 'poison', dps: { flat: 9 }, stacks: 3 },
          ],
        },
      ],
    },
    passive: {
      id: 'venom_thorns',
      name: 'Venom Thorns',
      role: 'Held prey drinks the poison faster.',
      description:
        'Attacks add [poison:{0.0.0.stacks} poison ({0.0.0}/s)] for [time:{0.0.0.durationSec}s], {1.0.0.stacks} more on an entangled enemy.',
      headline: 'Poison builds up',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 9 } }],
            },
          ],
        },
        {
          trigger: 'onAttackHit',
          targetHas: 'entangled',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 9 }, stacks: 2 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  // The line's 2 and 3 star units are not made yet.
  lineEnds: true,
  stars: 1,
  rarity: 'rare',
});
