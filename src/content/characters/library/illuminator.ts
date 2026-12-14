import { defineCharacter } from '../define';

/** The Scribe's 3 star (spec 0124): gold leaf on every letter, and every letter comes true. */
export default defineCharacter({
  id: 'illuminator',
  name: 'Illuminator',
  faction: 'library',
  class: 'marksman',
  styles: ['disabler', 'dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 51,
    accentHue: 4,
    tone: 0.72,
    gild: true,
    color: '#8a5a3c',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.78,
        torso: 1.05,
        arms: 0.95,
        bulk: 0.92,
        hips: 0.98,
        hunch: 0.25,
      },
      head: {
        shape: 'gaunt',
        skin: '#e0b894',
        nose: 'hook',
        brow: 0.6,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#f4b060',
        hair: 'long',
        hairColor: '#c8c0b4',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'robe',
          color: '#eadcb4',
        },
        {
          piece: 'mantle',
          color: '#a02a24',
        },
        {
          piece: 'tome',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 2900,
    armor: 24,
    magicResist: 32,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 240,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'word_of_power_illuminator',
      name: 'Word of Power',
      headline: 'Burn, Slow or Fall',
      description:
        'Writes a word on his target for [magic:{0.0}]: Burn, Slow or Fall at random, a [burn:burn], [buff:{1.1.buff.stats.pct.attackSpeed}% attack speed] for [time:{1.1.buff.durationSec}s] or a [stun:{1.2.durationSec}s stun].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'previous',
          },
          effects: [
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 30,
                },
              },
              stacks: 2,
            },
            {
              type: 'buff',
              buff: {
                id: 'slowed_word',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: -40,
                    moveSpeed: -40,
                  },
                },
              },
            },
            {
              type: 'stun',
              durationSec: 1.5,
            },
          ],
          pickOne: true,
        },
      ],
    },
    passive: {
      id: 'copywork',
      name: 'Copywork',
      role: 'Every page written is practice.',
      headline: 'Mana from every cast',
      description: 'When he or an ally casts a skill, he gains {0.0.0} mana.',
      triggers: [
        {
          trigger: 'onTeamCast',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 10,
                  },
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
  rarity: 'common',
});
