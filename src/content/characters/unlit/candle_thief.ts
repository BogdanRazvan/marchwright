import { defineCharacter } from '../define';

/** Candle Thief, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'candle_thief',
  name: 'Candle Thief',
  faction: 'unlit',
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
    hue: 240,
    accentHue: 50,
    tone: 0.58,
    gild: false,
    color: '#4a505e',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#b0b6c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.86,
        torso: 1.05,
        arms: 0.95,
        bulk: 0.89,
        hips: 0.91,
        hunch: 0.01,
      },
      head: {
        shape: 'gaunt',
        skin: '#b48c64',
        nose: 'hook',
        brow: 0.2,
        jaw: 'none',
        eyes: 'hollow',
        ears: 'none',
        hair: 'long',
        hairColor: '#6a5a44',
        mask: 'veil',
        headwear: 'laurel',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#4a505e',
        },
        {
          piece: 'belt',
          color: '#cdbb88',
        },
        {
          piece: 'pauldrons',
          color: '#4a505e',
        },
      ],
    },
  },
  stats: {
    maxHp: 700,
    armor: 14,
    magicResist: 18,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 64,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'unlit_douse',
      name: 'Douse',
      headline: 'Snuffs a skill',
      description:
        'She snuffs her target: [magic:{0.0}] and leaves them silenced for [time:{0.1.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 145,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 1.5,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'brisk',
      name: 'Brisk',
      role: 'A kill puts a spring in her step.',
      headline: 'Kills quicken her shots',
      description:
        'A kill puts a spring in her step: [buff:+{0.0.0.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.0.0.buff.durationSec}s].',
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'unlit_brisk',
                    durationSec: 4,
                    stats: {
                      pct: {
                        attackSpeed: 18,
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
  upgrade: ['lamp_thief'],
  stars: 1,
  rarity: 'common',
});
