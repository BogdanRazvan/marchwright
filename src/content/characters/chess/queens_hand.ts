import { defineCharacter } from '../define';

/** The Queen's Guard at two stars (spec 0127): she speaks with the Queen's voice, and fights with her blades. */
export default defineCharacter({
  id: 'queens_hand',
  name: "Queen's Hand",
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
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
    gild: false,
    color: '#ece4d0',
    height: 0.98,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.92,
        torso: 1.06,
        arms: 1,
        bulk: 0.9,
        hips: 1,
        hunch: 0.04,
      },
      head: {
        shape: 'long',
        skin: '#e8d0b2',
        nose: 'small',
        brow: 0.3,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#1a120c',
        headwear: 'circlet',
        headwearColor: '#ece4d0',
      },
      garb: [
        {
          piece: 'tabard',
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
      ],
    },
  },
  stats: {
    maxHp: 2000,
    armor: 40,
    magicResist: 32,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 150,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'royal_charge_queens_hand',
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
                  value: 130,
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
                  value: 200,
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
                        attackDamage: 18,
                        attackSpeed: 12,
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
  upgrade: ['the_queen'],
  stars: 2,
  rarity: 'unique',
});
