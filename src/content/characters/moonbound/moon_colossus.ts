import { defineCharacter } from '../define';
import { maul } from '../../wolfSkills';

/** The top of the Hulking Brute line (spec 0120): as a wolf he mends twice as fast. */
export default defineCharacter({
  id: 'moon_colossus',
  name: 'Moon Colossus',
  faction: 'moonbound',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Barbarian_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 210,
    accentHue: 225,
    tone: 0.75,
    gild: true,
    color: '#5c6e9a',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#c8c0b4',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.48,
        legs: 1.65,
        torso: 1.6,
        arms: 1.35,
        bulk: 1.45,
        hips: 1.35,
        hunch: 0.4,
      },
      head: {
        shape: 'broad',
        skin: '#b88a66',
        nose: 'snout',
        brow: 1.3,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#c8d8ff',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#1e2032',
        beard: 'long',
      },
      garb: [
        {
          piece: 'loincloth',
          color: '#4a5476',
        },
        {
          piece: 'chains',
          color: '#c6cad6',
        },
        {
          piece: 'collar',
          color: '#c6cad6',
        },
        {
          piece: 'spikedPauldrons',
          color: '#4a5476',
        },
      ],
    },
  },
  stats: {
    maxHp: 4212,
    armor: 66,
    magicResist: 36,
    moveSpeed: 1.4,
    turnSpeed: 336,
    attackDamage: 324,
    attackSpeed: 0.62,
    range: 1,
    maxMana: 80,
    startingMana: 40,
  },
  abilities: {
    cast: {
      id: 'moon_slam_moon_colossus',
      name: 'Moon Slam',
      headline: 'Clears the ground',
      description:
        'Slams the ground: every enemy next to him takes [dmg:{0.0}], is [stun:stunned] for [time:{0.1}s] and knocked back {0.2} cell.',
      steps: [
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
                  value: 130,
                },
              },
            },
            {
              type: 'stun',
              durationSec: 1,
            },
            {
              type: 'knockback',
              cells: 1,
            },
          ],
        },
      ],
    },
    wolf: maul,
    passive: {
      id: 'unnatural_vigor',
      name: 'Unnatural Vigor',
      role: 'Shrugs off blows, not spells.',
      headline: 'Heals every second',
      description:
        'Heals [heal:{0.0.0}] a second (twice as a wolf), but not for [time:{1.0.0.buff.durationSec}s] after a skill hurts him. Under {wolf.atPct}% he turns wolf, [heal:heals {wolf.healPct}%], hits {wolf.stats.pct.attackDamage}% harder.',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackDamage: 20,
            attackSpeed: 20,
          },
        },
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          selfLacks: 'scorched',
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
                      value: 1.5,
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onDamaged',
          damageFrom: 'ability',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'scorched',
                    durationSec: 3,
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 1,
          selfLacks: 'scorched',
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
                      value: 1.5,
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
