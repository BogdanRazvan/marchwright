import { defineCharacter } from '../define';

/** The Footnote's 2 star (spec 0124): notes in every margin, and every note a correction. */
export default defineCharacter({
  id: 'marginalia',
  name: 'Marginalia',
  faction: 'library',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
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
    hue: 136,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.66,
        torso: 1.01,
        arms: 0.92,
        bulk: 0.87,
        hips: 0.94,
        hunch: 0.22,
      },
      head: {
        shape: 'square',
        skin: '#e8c4a0',
        nose: 'hook',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#6a5e50',
        headwear: 'widebrim',
        headwearColor: '#eadcb4',
      },
      garb: [
        {
          piece: 'robe',
          color: '#eadcb4',
        },
        {
          piece: 'scarf',
          color: '#7a4a98',
        },
        {
          piece: 'vials',
          color: '#2b2a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2250,
    armor: 20,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 140,
    attackSpeed: 0.6,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'errata_marginalia',
      name: 'Errata',
      headline: 'Swaps attack and armor',
      description:
        'Rewrites the strongest enemy: [magic:{0.0}], and its attack damage and armor trade values for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'mostStars',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'rewrite',
              durationSec: 5,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'strike_out',
      name: 'Strike Out',
      role: 'A line through every word.',
      headline: 'Hits drain mana',
      description: 'Every {0.everyN}rd hit strikes out {0.0.0} of the target’s mana.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'drainMana',
                  amount: 20,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['errata'],
  stars: 2,
  rarity: 'rare',
});
