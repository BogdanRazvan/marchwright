import { defineCharacter } from '../define';

/** The Queen's Guard at three stars (spec 0127): the strongest piece on the board, and she knows it. */
export default defineCharacter({
  id: 'the_queen',
  name: 'The Queen',
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 40,
    accentHue: 30,
    tone: 0.7,
    gild: true,
    color: '#ece4d0',
    height: 1.01,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.95,
        torso: 1.08,
        arms: 1.02,
        bulk: 0.92,
        hips: 1.02,
        hunch: 0.02,
      },
      head: {
        shape: 'long',
        skin: '#f0dcc4',
        nose: 'small',
        brow: 0.3,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0e6c8',
        hair: 'bun',
        hairColor: '#0e0a08',
        headwear: 'crown',
        headwearColor: '#c9a24a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#ece4d0',
        },
        {
          piece: 'shoulderCape',
          color: '#ece4d0',
        },
        {
          piece: 'sash',
          color: '#c9a24a',
        },
        {
          piece: 'collar',
          color: '#ece4d0',
        },
      ],
    },
  },
  stats: {
    maxHp: 3900,
    armor: 48,
    magicResist: 42,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 285,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 80,
    startingMana: 35,
  },
  abilities: {
    cast: {
      id: 'royal_charge_the_queen',
      name: 'Royal Charge',
      headline: 'Charges down the line',
      description:
        'She charges down the line to her target: [dmg:{0.0}] to every enemy on it, then she strikes her target for [dmg:{2.0}].',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 160,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'dash',
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 260,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'gambit',
      name: 'Gambit',
      role: 'She has never minded losing a piece.',
      headline: 'Avenges the fallen',
      description:
        'Each time an ally falls she gets [buff:+{0.0.0.buff.stats.pct.attackDamage}% attack damage] and [buff:+{0.0.0.buff.stats.pct.attackSpeed}% attack speed] for the fight, up to {0.0.0.buff.maxStacks} times.',
      piece: {
        kind: 'queen',
      },
      triggers: [
        {
          trigger: 'onAllyDeath',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'gambit',
                    stacking: 'stack',
                    maxStacks: 3,
                    stats: {
                      pct: {
                        attackDamage: 22,
                        attackSpeed: 15,
                      },
                    },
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
  rarity: 'unique',
});
