import { defineCharacter } from '../define';
import { alphasRoar } from '../../wolfSkills';

/** The Moonbound's legendary (spec 0120): when he turns, the pack turns. */
export default defineCharacter({
  id: 'alpha',
  name: 'Alpha',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'support'],
  pool: 'player',
  cost: 4,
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
    hue: 230,
    accentHue: 225,
    tone: 0.75,
    gild: false,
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
        head: 0.52,
        legs: 1.95,
        torso: 1.35,
        arms: 1.2,
        bulk: 1.15,
        hips: 1.0,
        hunch: 0.15,
      },
      head: {
        shape: 'long',
        skin: '#d0a07a',
        nose: 'long',
        brow: 0.9,
        jaw: 'strong',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#32354c',
        beard: 'braided',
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
      ],
    },
  },
  stats: {
    maxHp: 1100,
    armor: 30,
    magicResist: 24,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 72,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'rend',
      name: 'Rend',
      headline: 'Deep wounds',
      description: 'Rends his target for [dmg:{0.0}] and {0.1.stacks} wounds that bleed {0.1} a second.',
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
      ],
    },
    wolf: alphasRoar,
    passive: {
      id: 'lead_the_pack',
      name: 'Lead the Pack',
      role: 'Turns first and takes the pack with him.',
      headline: 'The pack follows',
      description:
        'Under {wolf.atPct}% he turns wolf, [heal:healing {wolf.healPct}%], and every Moonbound turns with him. He frenzies, [buff:{0.1.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.1.0.buff.durationSec}s], again on each wolf kill.',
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
  upgrade: ['elder_alpha'],
  stars: 1,
  rarity: 'legendary',
});
