import { defineCharacter } from '../define';

/** Vesper, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'vesper',
  name: 'Vesper',
  faction: 'unlit',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff'],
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
    hue: 250,
    accentHue: 40,
    tone: 0.6,
    gild: false,
    color: '#5a504a',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#d8ccb0',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 1.74,
        torso: 1,
        arms: 0.87,
        bulk: 0.83,
        hips: 1.02,
        hunch: 0.04,
      },
      head: {
        shape: 'square',
        skin: '#c8a078',
        nose: 'none',
        brow: 0.2,
        jaw: 'strong',
        eyes: 'glow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#2a2018',
        headwear: 'circlet',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3d4250',
        },
        {
          piece: 'sash',
          color: '#b8a678',
        },
        {
          piece: 'beads',
          color: '#b8a678',
        },
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 68,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'unlit_blackout',
      name: 'Blackout',
      description:
        "Darkness hits her target and enemies next to it for [magic:{0.0}] and silences them for [time:{0.1.durationSec}s]: they can't cast skills.",
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 105,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 1.8,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'candle_snuffer',
      name: 'Candle Snuffer',
      role: 'Every third hit snuffs a skill.',
      description:
        "Every {0.everyN}rd hit silences her target for [time:{0.0.0.durationSec}s]: it can't cast its skill.",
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
                  type: 'silence',
                  durationSec: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['vespera'],
  stars: 1,
  rarity: 'unique',
});
