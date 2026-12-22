import { defineCharacter } from '../define';

/** The Ink Blot's 3 star (spec 0124): a tower of ink, crowned with quills. */
export default defineCharacter({
  id: 'ink_colossus',
  name: 'Ink Colossus',
  faction: 'library',
  class: 'blade',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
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
    hue: 272,
    accentHue: 4,
    tone: 0.72,
    gild: true,
    color: '#8a5a3c',
    height: 1.3,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#eadcb4',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.8,
        torso: 1.4,
        arms: 1.25,
        bulk: 1.3,
        hips: 1.15,
        hunch: 0.15,
      },
      head: {
        shape: 'broad',
        skin: '#2b2a3a',
        nose: 'none',
        brow: 1.0,
        jaw: 'heavy',
        eyes: 'glow',
        eyeColor: '#ff6a2a',
        hair: 'bald',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'sash',
          color: '#eadcb4',
        },
        {
          piece: 'spikedPauldrons',
          color: '#e0b050',
        },
        {
          piece: 'belt',
          color: '#5e4a36',
        },
      ],
    },
  },
  stats: {
    maxHp: 4328,
    armor: 46,
    magicResist: 36,
    moveSpeed: 2.2,
    turnSpeed: 624,
    attackDamage: 300,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'blot_ink_colossus',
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
                  value: 190,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'inked',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  flat: {
                    missChance: 0.5,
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
                      value: 22,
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
