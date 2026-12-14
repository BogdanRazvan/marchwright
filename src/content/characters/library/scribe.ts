import { defineCharacter } from '../define';

/** The Living Library's common writer (spec 0124): the word he writes on an enemy happens. */
export default defineCharacter({
  id: 'scribe',
  name: 'Scribe',
  faction: 'library',
  class: 'marksman',
  styles: ['disabler', 'dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook'],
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
    hue: 17,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 0.95,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.7,
        torso: 1.0,
        arms: 0.92,
        bulk: 0.88,
        hips: 0.95,
        hunch: 0.15,
      },
      head: {
        shape: 'round',
        skin: '#f0d0b0',
        nose: 'small',
        brow: 0.3,
        jaw: 'none',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#5e3e26',
        headwear: 'skullcap',
        headwearColor: '#5e4a36',
      },
      garb: [
        {
          piece: 'robe',
          color: '#eadcb4',
        },
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
      ],
    },
  },
  stats: {
    maxHp: 655,
    armor: 12,
    magicResist: 18,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 61,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'word_of_power',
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
                  value: 120,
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
                  value: 25,
                },
              },
              stacks: 2,
            },
            {
              type: 'buff',
              buff: {
                id: 'slowed_word',
                durationSec: 3,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: -30,
                    moveSpeed: -30,
                  },
                },
              },
            },
            {
              type: 'stun',
              durationSec: 1.0,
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
                    flat: 6,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['copyist'],
  stars: 1,
  rarity: 'common',
});
