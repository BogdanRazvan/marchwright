import { defineCharacter } from '../define';

/** Ashling, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'ashling',
  name: 'Ashling',
  faction: 'unlit',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Knife', 'Rogue_Cape'],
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
        head: 0.55,
        legs: 1.85,
        torso: 1.07,
        arms: 1.04,
        bulk: 0.98,
        hips: 1,
        hunch: 0.09,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8a078',
        nose: 'long',
        brow: 0.65,
        jaw: 'strong',
        eyes: 'hollow',
        ears: 'none',
        hair: 'wild',
        hairColor: '#8a8078',
        beard: 'stubble',
        mask: 'cloth',
        headwear: 'circlet',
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
    maxHp: 1640,
    armor: 36,
    magicResist: 28,
    moveSpeed: 2,
    turnSpeed: 624,
    attackDamage: 135,
    attackSpeed: 0.92,
    range: 1,
    maxMana: 70,
    startingMana: 19,
  },
  abilities: {
    cast: {
      id: 'unlit_snuff_2',
      name: 'Snuff',
      description:
        "Cuts her target for [dmg:{0.0}], then slips into stealth for [time:{1.0.durationSec}s] or until she attacks: enemies can't target her.",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 165 } },
              damageType: 'physical',
            },
          ],
        },
        { target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 1 }] },
      ],
    },
    passive: {
      id: 'smoke_trail',
      name: 'Smoke Trail',
      role: 'She leaves smoke where she vanishes.',
      description:
        'Dodges [shield:{stats.flat.dodgeChance%}] of basic attacks and hides for [time:{0.0.0.durationSec}s] after each. When she hides, enemies next to her miss {1.0.0.buff.stats.flat.missChance%} of attacks for [time:{1.0.0.buff.durationSec}s].',
      stats: { flat: { dodgeChance: 0.1 } },
      triggers: [
        {
          trigger: 'onDodge',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 0.8 }] }],
        },
        {
          trigger: 'onStealth',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'unlit_smoke',
                    durationSec: 2,
                    stacking: 'refresh',
                    stats: { flat: { missChance: 0.25 } },
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['ember_shade'],
  stars: 2,
  rarity: 'common',
});
