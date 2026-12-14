import { defineCharacter } from '../define';

/** The Living Library's rare editor (spec 0124): small print that changes everything. */
export default defineCharacter({
  id: 'footnote',
  name: 'Footnote',
  faction: 'library',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand'],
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
    hue: 119,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 0.9,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.62,
        torso: 1.0,
        arms: 0.9,
        bulk: 0.85,
        hips: 0.92,
        hunch: 0.2,
      },
      head: {
        shape: 'round',
        skin: '#f6d6b4',
        nose: 'small',
        brow: 0.3,
        jaw: 'none',
        eyes: 'lens',
        eyeColor: '#e0b050',
        hair: 'wild',
        hairColor: '#c8a060',
      },
      garb: [
        {
          piece: 'robe',
          color: '#eadcb4',
        },
        {
          piece: 'satchel',
          color: '#5e4a36',
        },
        {
          piece: 'vials',
          color: '#2b2a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 760,
    armor: 12,
    magicResist: 24,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 60,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'errata',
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
                  value: 130,
                },
              },
            },
            {
              type: 'rewrite',
              durationSec: 4,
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
                  amount: 15,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['marginalia'],
  stars: 1,
  rarity: 'rare',
});
