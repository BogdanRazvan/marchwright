import { defineCharacter } from '../define';

/** Lamp Thief, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'lamp_thief',
  name: 'Lamp Thief',
  faction: 'unlit',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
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
    hue: 228,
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
        head: 0.58,
        legs: 1.93,
        torso: 1.1,
        arms: 0.98,
        bulk: 0.92,
        hips: 0.94,
        hunch: 0.04,
      },
      head: {
        shape: 'long',
        skin: '#e0c2a0',
        nose: 'none',
        brow: 0.65,
        jaw: 'none',
        eyes: 'slits',
        ears: 'none',
        hair: 'bun',
        hairColor: '#5a4632',
        beard: 'stubble',
        mask: 'iron',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#555a68',
        },
        {
          piece: 'bracers',
          color: '#b8a678',
        },
        {
          piece: 'skirt',
          color: '#555a68',
        },
      ],
    },
  },
  stats: {
    maxHp: 1430,
    armor: 24,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 131,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 14,
  },
  abilities: {
    cast: {
      id: 'unlit_douse_2',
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
                  value: 175,
                },
              },
              damageType: 'magic',
            },
            {
              type: 'silence',
              durationSec: 1.8,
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
                        attackSpeed: 24,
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
  upgrade: ['lanternbane'],
  stars: 2,
  rarity: 'common',
});
