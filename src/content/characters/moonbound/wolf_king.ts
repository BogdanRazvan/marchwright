import { defineCharacter } from '../define';
import { alphasRoar } from '../../wolfSkills';

/** The top of the Alpha line (spec 0120): when he turns, the whole pack heals. */
export default defineCharacter({
  id: 'wolf_king',
  name: 'The Wolf King',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'support'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Knight_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 235,
    accentHue: 225,
    tone: 0.75,
    gild: true,
    color: '#5c6e9a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#f0c040',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.05,
        torso: 1.45,
        arms: 1.3,
        bulk: 1.25,
        hips: 1.05,
        hunch: 0.25,
      },
      head: {
        shape: 'broad',
        skin: '#c8966e',
        nose: 'snout',
        brow: 1.2,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#f0c040',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#1e2032',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#c6cad6',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#4a5476',
        },
        {
          piece: 'gorget',
          color: '#c6cad6',
        },
        {
          piece: 'belt',
          color: '#4a2e1e',
        },
        {
          piece: 'horn',
          color: '#e6dcc4',
        },
        {
          piece: 'collar',
          color: '#c6cad6',
        },
      ],
    },
  },
  stats: {
    maxHp: 6000,
    armor: 54,
    magicResist: 44,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 320,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'rend_wolf_king',
      name: 'Rend',
      description:
        'Rends his target for [dmg:{0.0}] and [bleed:{0.1.perSec}] for [time:{0.1.durationSec}s]. Then it and enemies next to it take [dmg:{1.0}].',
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
                  value: 220,
                },
              },
            },
            {
              type: 'ailment',
              element: 'bleed',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 20,
                },
              },
              stacks: 2,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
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
                  value: 100,
                },
              },
            },
          ],
        },
      ],
    },
    wolf: alphasRoar,
    passive: {
      id: 'lead_the_pack',
      name: 'Lead the Pack',
      role: 'Turns first and takes the pack with him.',
      description:
        'Under {wolf.atPct}% HP he turns wolf and [heal:heals {wolf.healPct}%], then all Moonbound turn wolf and [heal:heal {0.2.0.amount.pct.value}%]. He attacks [buff:{wolf.stats.pct.attackSpeed}% faster], plus [buff:{0.1.0.buff.stats.pct.attackSpeed}%] for [time:{0.1.0.buff.durationSec}s] on turning and each kill.',
      wolf: {
        atPct: 70,
        healPct: 15,
        stats: {
          pct: {
            attackSpeed: 30,
            moveSpeed: 20,
          },
        },
      },
      triggers: [
        {
          trigger: 'onTransform',
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'moonbound',
              },
              effects: [
                {
                  type: 'transform',
                },
              ],
            },
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'frenzy',
                    durationSec: 5,
                    stacking: 'refresh',
                    stats: {
                      pct: {
                        attackSpeed: 35,
                      },
                    },
                  },
                },
              ],
            },
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'moonbound',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 15,
                    },
                  },
                },
              ],
            },
          ],
        },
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
                  type: 'buff',
                  buff: {
                    id: 'frenzy',
                    durationSec: 5,
                    stacking: 'refresh',
                    stats: {
                      pct: {
                        attackSpeed: 35,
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
  rarity: 'legendary',
});
