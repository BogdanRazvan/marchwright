import { defineCharacter } from '../define';

/** The Ink Blot's 2 star (spec 0124): a slab of ink with an axe. */
export default defineCharacter({
  id: 'ink_golem',
  name: 'Ink Golem',
  faction: 'library',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Axe', 'Barbarian_Cape'],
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
    hue: 255,
    accentHue: 4,
    tone: 0.72,
    gild: false,
    color: '#8a5a3c',
    height: 1.15,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.74,
        torso: 1.3,
        arms: 1.2,
        bulk: 1.25,
        hips: 1.1,
        hunch: 0.2,
      },
      head: {
        shape: 'square',
        skin: '#2b2a3a',
        nose: 'none',
        brow: 0.9,
        jaw: 'heavy',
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
        {
          piece: 'bracers',
          color: '#5e4a36',
        },
      ],
    },
  },
  stats: {
    maxHp: 1850,
    armor: 36,
    magicResist: 30,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 141,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'blot_ink_golem',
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
                  value: 160,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'inked',
                durationSec: 3.5,
                stacking: 'refresh',
                stats: {
                  flat: {
                    missChance: 0.45,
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
                      value: 18,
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
  upgrade: ['ink_colossus'],
  stars: 2,
  rarity: 'unique',
});
