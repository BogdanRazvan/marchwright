import { defineCharacter } from '../define';

/** The Living Library's unique duelist (spec 0124): a spill of living ink with two blades. */
export default defineCharacter({
  id: 'ink_blot',
  name: 'Ink Blot',
  faction: 'library',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Sword', '1H_Sword_Offhand'],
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
    hue: 238,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.76,
        torso: 1.1,
        arms: 1.0,
        bulk: 0.95,
        hips: 0.98,
        hunch: 0.12,
      },
      head: {
        shape: 'skull',
        skin: '#2b2a3a',
        nose: 'none',
        brow: 0.2,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#f4ead0',
        hair: 'bald',
      },
      garb: [
        {
          piece: 'sash',
          color: '#eadcb4',
        },
        {
          piece: 'belt',
          color: '#5e4a36',
        },
      ],
    },
  },
  stats: {
    maxHp: 925,
    armor: 26,
    magicResist: 24,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 63,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'blot',
      name: 'Blot',
      headline: 'Blinding ink',
      description:
        'Splashes ink on his target and the enemies next to it: [magic:{0.0}], and they miss [buff:{0.1.buff.stats.flat.missChance}] of attacks for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 140,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'inked',
                durationSec: 3,
                stacking: 'refresh',
                stats: {
                  flat: {
                    missChance: 0.4,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'blotting_paper',
      name: 'Blotting Paper',
      role: 'Ink soaks up what it spills.',
      headline: 'Heals on a kill',
      description: 'Each kill heals him [heal:{0.0.0}].',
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
      ],
    },
  },
  upgrade: ['ink_golem'],
  stars: 1,
  rarity: 'unique',
});
