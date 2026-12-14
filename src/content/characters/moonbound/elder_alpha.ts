import { defineCharacter } from '../define';
import { alphasRoar } from '../../wolfSkills';

/** The Alpha evolved (spec 0120): his claws tear a whole circle. */
export default defineCharacter({
  id: 'elder_alpha',
  name: 'Elder Alpha',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'support'],
  pool: 'player',
  cost: 8,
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
    hue: 232,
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
        head: 0.51,
        legs: 2.0,
        torso: 1.4,
        arms: 1.25,
        bulk: 1.2,
        hips: 1.02,
        hunch: 0.2,
      },
      head: {
        shape: 'long',
        skin: '#d0a07a',
        nose: 'long',
        brow: 1.1,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#f0c040',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#8a8278',
        beard: 'forked',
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
      ],
    },
  },
  stats: {
    maxHp: 2850,
    armor: 42,
    magicResist: 34,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 160,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'rend_elder_alpha',
      name: 'Rend',
      headline: 'Deep wounds',
      description:
        'Rends for [dmg:{0.0}] and {0.1.stacks} wounds bleeding {0.1} a second; every enemy around the target takes [dmg:{1.0}].',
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
  upgrade: ['wolf_king'],
  stars: 2,
  rarity: 'legendary',
});
