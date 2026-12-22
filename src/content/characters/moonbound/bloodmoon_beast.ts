import { defineCharacter } from '../define';
import { gorge, gorgeGrowth } from '../../wolfSkills';

/** The top of the Farmhand line (spec 0120): his turning feeds the pack around him. */
export default defineCharacter({
  id: 'bloodmoon_beast',
  name: 'Bloodmoon Beast',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Cape'],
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
    hue: 0,
    accentHue: 225,
    tone: 0.75,
    gild: true,
    color: '#5c6e9a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#d8c8a0',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.8,
        torso: 1.4,
        arms: 1.3,
        bulk: 1.35,
        hips: 1.15,
        hunch: 0.3,
      },
      head: {
        shape: 'broad',
        skin: '#c89670',
        nose: 'snout',
        brow: 1.1,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#e04040',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#5e3e26',
        beard: 'full',
      },
      garb: [
        {
          piece: 'apron',
          color: '#4a5476',
        },
        {
          piece: 'belt',
          color: '#4a2e1e',
        },
        {
          piece: 'bracers',
          color: '#7a4e30',
        },
        {
          piece: 'chains',
          color: '#a9b4be',
        },
      ],
    },
  },
  stats: {
    maxHp: 2461,
    armor: 48,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 165,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'hayfork_bloodmoon_beast',
      name: 'Hayfork',
      headline: 'Pinned down',
      description: "A thrust of the hayfork: [dmg:{0.0}], and the target can't move for [time:{0.1}s].",
      steps: [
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
            {
              type: 'root',
              durationSec: 1.5,
            },
          ],
        },
      ],
    },
    wolf: gorge,
    passive: {
      id: 'hunger',
      name: 'Hunger',
      role: 'Holds the line, then feeds.',
      headline: 'Turns and feeds',
      description:
        'Under {wolf.atPct}% he turns wolf, [heal:healing {wolf.healPct}%] and the allies beside him [heal:{1.0.0.amount.pct.value}%]. The wolf drinks {wolf.stats.flat.lifeSteal}% of each bite; kills [heal:heal {0.0.0}].',
      wolf: {
        atPct: 50,
        healPct: 30,
        stats: {
          pct: {
            attackSpeed: 20,
          },
          flat: {
            lifeSteal: 20,
          },
        },
      },
      triggers: [
        {
          trigger: 'onKill',
          form: 'wolf',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 15,
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onTransform',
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
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 20,
                    },
                  },
                },
              ],
            },
          ],
        },
        gorgeGrowth,
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
