import { defineCharacter } from '../define';
import { moonstalk } from '../../wolfSkills';

/** The Moonbound's common archer (spec 0120): silver arrows, then the hunt. */
export default defineCharacter({
  id: 'cursed_hunter',
  name: 'Cursed Hunter',
  faction: 'moonbound',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 220,
    accentHue: 225,
    tone: 0.75,
    gild: false,
    color: '#5c6e9a',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#e8eef8',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.95,
        torso: 1.15,
        arms: 1.1,
        bulk: 0.9,
        hips: 0.88,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#d8b08a',
        nose: 'long',
        brow: 0.6,
        eyes: 'dots',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#5a4a3a',
        beard: 'stubble',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#4a5476',
        },
        {
          piece: 'belt',
          color: '#7a4e30',
        },
      ],
    },
  },
  stats: {
    maxHp: 650,
    armor: 14,
    magicResist: 10,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 63,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'silver_arrow',
      name: 'Silver Arrow',
      headline: 'Silver through two',
      description:
        'An arrow through his target and up to {0.target.beyond} cells behind it: [dmg:{0.0}] to each enemy on the way, and each takes {0.1.buff.stats.pct.damageTakenMult}% more damage for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 1,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'silvered',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    damageTakenMult: 15,
                  },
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
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'silvered',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    damageTakenMult: 15,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    wolf: moonstalk,
    passive: {
      id: 'last_quarry',
      name: 'Last Quarry',
      role: 'Shoots silver, then hunts down his mark.',
      headline: 'Turns and pounces',
      description:
        'Under {wolf.atPct}% health he turns wolf, [heal:heals {wolf.healPct}%] and bites {wolf.stats.pct.attackSpeed}% faster, leaping at his quarry for [dmg:{0.0.1}].',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackSpeed: 30,
            moveSpeed: 25,
          },
        },
      },
      triggers: [
        {
          trigger: 'onTransform',
          steps: [
            {
              target: {
                kind: 'currentTarget',
              },
              effects: [
                {
                  type: 'leap',
                },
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
      ],
    },
  },
  upgrade: ['silverbolt'],
  stars: 1,
  rarity: 'common',
});
