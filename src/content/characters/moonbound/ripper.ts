import { defineCharacter } from '../define';
import { gorge, gorgeGrowth } from '../../wolfSkills';

/** The Farmhand evolved (spec 0120): every kill as a wolf feeds him. */
export default defineCharacter({
  id: 'ripper',
  name: 'Ripper',
  faction: 'moonbound',
  class: 'blade',
  styles: ['dps', 'tank'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Cape'],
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
    hue: 28,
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
        head: 0.55,
        legs: 1.75,
        torso: 1.35,
        arms: 1.25,
        bulk: 1.25,
        hips: 1.1,
        hunch: 0.22,
      },
      head: {
        shape: 'square',
        skin: '#dcaa78',
        nose: 'broad',
        brow: 0.9,
        jaw: 'strong',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#8a5e3c',
        beard: 'full',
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
        {
          piece: 'bracers',
          color: '#7a4e30',
        },
      ],
    },
  },
  stats: {
    maxHp: 1728,
    armor: 36,
    magicResist: 18,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 119,
    attackSpeed: 0.82,
    range: 1,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'hayfork_ripper',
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
        'Under {wolf.atPct}% health he turns wolf, [heal:healing {wolf.healPct}%]; the wolf bites {wolf.stats.pct.attackSpeed}% faster, drinks {wolf.stats.flat.lifeSteal}% of each bite, and each kill [heal:heals {0.0.0}].',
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
      triggers: [
        {
          trigger: 'onKill',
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
                      value: 15,
                    },
                  },
                },
              ],
            },
          ],
        },
        gorgeGrowth,
      ],
    },
  },
  upgrade: ['bloodmoon_beast'],
  stars: 2,
  rarity: 'common',
});
