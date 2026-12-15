import { defineCharacter } from '../define';

/** The Chess Court's unique blade (spec 0127): she moves any distance in any straight line, and strikes. */
export default defineCharacter({
  id: 'queens_guard',
  name: "Queen's Guard",
  faction: 'chess',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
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
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.9,
        torso: 1.04,
        arms: 1,
        bulk: 0.86,
        hips: 0.98,
        hunch: 0.04,
      },
      head: {
        shape: 'round',
        skin: '#efd8bc',
        nose: 'small',
        brow: 0.2,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#2a1e16',
        headwear: 'circlet',
        headwearColor: '#c9a24a',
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
      ],
    },
  },
  stats: {
    maxHp: 900,
    armor: 30,
    magicResist: 24,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 70,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 80,
    startingMana: 25,
  },
  abilities: {
    cast: {
      id: 'royal_charge',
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
                  value: 110,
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
                  value: 170,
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
                        attackDamage: 15,
                        attackSpeed: 10,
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
  upgrade: ['queens_hand'],
  stars: 1,
  rarity: 'unique',
});
