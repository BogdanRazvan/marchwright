import { defineCharacter } from '../define';

/** The Scribe's 2 star (spec 0124): a faster pen, a heavier word. */
export default defineCharacter({
  id: 'copyist',
  name: 'Copyist',
  faction: 'library',
  class: 'marksman',
  styles: ['disabler', 'dps'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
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
    hue: 34,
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
        head: 0.55,
        legs: 1.74,
        torso: 1.02,
        arms: 0.93,
        bulk: 0.9,
        hips: 0.96,
        hunch: 0.2,
      },
      head: {
        shape: 'long',
        skin: '#e8c4a0',
        nose: 'long',
        brow: 0.4,
        jaw: 'pointed',
        eyes: 'lens',
        eyeColor: '#f4ead0',
        hair: 'short',
        hairColor: '#443a32',
        headwear: 'pointed',
        headwearColor: '#eadcb4',
      },
      garb: [
        {
          piece: 'robe',
          color: '#eadcb4',
        },
        {
          piece: 'tome',
          color: '#a02a24',
        },
        {
          piece: 'belt',
          color: '#5e4a36',
        },
      ],
    },
  },
  stats: {
    maxHp: 1470,
    armor: 18,
    magicResist: 26,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 134,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'word_of_power_copyist',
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
                  value: 140,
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
                durationSec: 3.5,
                stacking: 'refresh',
                stats: {
                  pct: {
                    attackSpeed: -35,
                    moveSpeed: -35,
                  },
                },
              },
            },
            {
              type: 'stun',
              durationSec: 1.25,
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
                    flat: 8,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['illuminator'],
  stars: 2,
  rarity: 'common',
});
