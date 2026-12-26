import { defineCharacter } from '../define';

/** The Centurion line at 3 stars (spec 0116): the man he saves gets a shield. */
export default defineCharacter({
  id: 'tribune',
  name: 'Tribune',
  faction: 'legion',
  class: 'blade',
  styles: ['dps', 'tank', 'support'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield', 'Knight_Cape'],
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
    hue: 25,
    accentHue: 45,
    tone: 0.8,
    gild: true,
    color: '#a8323a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.48,
        legs: 2.1,
        torso: 1.4,
        arms: 1.2,
        bulk: 1.35,
        hips: 1.1,
        hunch: 0.0,
      },
      head: {
        shape: 'long',
        skin: '#f0d0b0',
        nose: 'long',
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#c8a060',
        beard: 'forked',
        headwear: 'crest',
        headwearColor: '#f2ead6',
      },
      garb: [
        {
          piece: 'tassets',
          color: '#c9a24a',
        },
        {
          piece: 'mantle',
          color: '#a8323a',
        },
        {
          piece: 'plating',
          color: '#c9a24a',
        },
        {
          piece: 'sash',
          color: '#f2ead6',
        },
      ],
    },
  },
  stats: {
    maxHp: 3400,
    armor: 46,
    magicResist: 40,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 240,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'hold_the_line_tribune',
      name: 'Hold the Line',
      description:
        'Swaps with the most hurt ally by him and [shield:shields it] (himself if worse hurt) [shield:for {1.0.amount.pct.value}% of his max HP]. [shield:Blocks {2.0} attacks], hits enemies by him for [dmg:{3.0.amount.pct.value}%].',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            maxDistance: 1,
            hurtOnly: true,
          },
          effects: [
            {
              type: 'swap',
            },
          ],
        },
        {
          target: {
            kind: 'previous',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 15,
                },
              },
              durationSec: 4,
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'block',
              attacks: 3,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 120,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'vine_staff',
      name: 'Vine Staff',
      role: 'The men beside him fight harder under his eye.',
      description:
        'He and allies next to him have [buff:{0.0.0.buff.stats.pct.attackDamage}% more attack damage].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 0.5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'vine_staff',
                    durationSec: 1,
                    stats: {
                      pct: {
                        attackDamage: 15,
                      },
                    },
                    stacking: 'refresh',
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
