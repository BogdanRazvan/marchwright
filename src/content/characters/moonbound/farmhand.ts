import { defineCharacter } from '../define';
import { gorge, gorgeGrowth } from '../../wolfSkills';

/** The Moonbound's common fighter (spec 0120): a hayfork by day, a wolf by night. */
export default defineCharacter({
  id: 'farmhand',
  name: 'Farmhand',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Spear'],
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
    hue: 30,
    accentHue: 225,
    tone: 0.75,
    gild: false,
    color: '#5c6e9a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#d8c8a0',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.7,
        torso: 1.3,
        arms: 1.2,
        bulk: 1.15,
        hips: 1.05,
        hunch: 0.15,
      },
      head: {
        shape: 'square',
        skin: '#dcaa78',
        nose: 'broad',
        brow: 0.5,
        eyes: 'dots',
        hair: 'short',
        hairColor: '#8a5e3c',
        beard: 'stubble',
        headwear: 'widebrim',
        headwearColor: '#c8a060',
      },
      garb: [
        {
          piece: 'apron',
          color: '#7884a8',
        },
        {
          piece: 'belt',
          color: '#4a2e1e',
        },
      ],
    },
  },
  stats: {
    maxHp: 668,
    armor: 24,
    magicResist: 12,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 48,
    attackSpeed: 0.8,
    range: 1,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'hayfork',
      name: 'Hayfork',
      headline: 'Pinned down',
      description: "A thrust of the hayfork: [dmg:{0.0}], and the target can't move for [time:{0.1}s].",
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
                  value: 170,
                },
              },
            },
            {
              type: 'root',
              durationSec: 1.5,
            },
          ],
        },
      ],
    },
    wolf: gorge,
    passive: {
      id: 'hunger',
      name: 'Hunger',
      role: 'Holds the line, then feeds.',
      headline: 'Turns and feeds',
      description:
        'Under {wolf.atPct}% health he turns wolf, [heal:healing {wolf.healPct}%] of his health; as a wolf he attacks {wolf.stats.pct.attackSpeed}% faster and heals {wolf.stats.flat.lifeSteal}% of what his bites deal.',
      wolf: {
        atPct: 50,
        healPct: 30,
        stats: {
          pct: {
            attackSpeed: 20,
          },
          flat: {
            lifeSteal: 20,
          },
        },
      },
      triggers: [gorgeGrowth],
    },
  },
  upgrade: ['ripper'],
  stars: 1,
  rarity: 'common',
});
