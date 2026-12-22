import { defineCharacter } from '../define';

/** Sootling, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'sootling',
  name: 'Sootling',
  faction: 'unlit',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Knife'],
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
    hue: 230,
    accentHue: 45,
    tone: 0.6,
    gild: false,
    color: '#3d4250',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 0.85,
      impact: '#9aa0ad',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.78,
        torso: 1.02,
        arms: 1.01,
        bulk: 0.95,
        hips: 0.97,
        hunch: 0.06,
      },
      head: {
        shape: 'round',
        skin: '#e0c2a0',
        nose: 'small',
        brow: 0.2,
        jaw: 'strong',
        eyes: 'dots',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#2a2018',
        headwear: 'hood',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3d4250',
        },
        {
          piece: 'sash',
          color: '#b8a678',
        },
        {
          piece: 'beads',
          color: '#b8a678',
        },
      ],
    },
  },
  stats: {
    maxHp: 677,
    armor: 26,
    magicResist: 20,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 56,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 15,
  },
  abilities: {
    cast: {
      id: 'unlit_snuff',
      name: 'Snuff',
      description:
        "Cuts her target for [dmg:{0.0}], then slips into stealth for [time:{1.0.durationSec}s] or until she attacks: enemies can't target her.",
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
              damageType: 'physical',
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'stealth',
              durationSec: 0.8,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'smoke_step',
      name: 'Smoke Step',
      role: 'A miss lets her vanish.',
      description:
        "She [shield:dodges {stats.flat.dodgeChance%}] of basic attacks. Each dodge slips her into stealth for [time:{0.0.0.durationSec}s] or until she attacks: enemies can't target her.",
      stats: {
        flat: {
          dodgeChance: 0.07,
        },
      },
      triggers: [
        {
          trigger: 'onDodge',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'stealth',
                  durationSec: 0.8,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['ashling'],
  stars: 1,
  rarity: 'common',
});
