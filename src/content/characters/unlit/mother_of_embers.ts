import { defineCharacter } from '../define';

/** Mother of Embers, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'mother_of_embers',
  name: 'Mother of Embers',
  faction: 'unlit',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Spellbook', 'Mage_Cape'],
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
    hue: 220,
    accentHue: 40,
    tone: 0.6,
    gild: true,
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
        head: 0.64,
        legs: 1.68,
        torso: 1.06,
        arms: 0.93,
        bulk: 0.89,
        hips: 1.08,
        hunch: 0.1,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8b49a',
        nose: 'small',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'hollow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#3a2a20',
        mask: 'grille',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#555a68',
        },
        {
          piece: 'bracers',
          color: '#b8a678',
        },
        {
          piece: 'skirt',
          color: '#555a68',
        },
      ],
    },
  },
  stats: {
    maxHp: 4100,
    armor: 36,
    magicResist: 41,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 279,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 33,
  },
  abilities: {
    cast: {
      id: 'unlit_blackout_3',
      name: 'Blackout',
      headline: 'Silences a cluster',
      description:
        'Darkness drops over her target: [magic:{0.0}] to every enemy within 1 cell, and they are silenced for [time:{0.1.durationSec}s].',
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
                  value: 160,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 2.6,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'candle_snuffer',
      name: 'Candle Snuffer',
      role: 'Every third hit snuffs a skill.',
      headline: 'Silences every third hit',
      description: 'Every {0.everyN}rd hit snuffs her target: silenced for [time:{0.0.0.durationSec}s].',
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
                  durationSec: 1.5,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
