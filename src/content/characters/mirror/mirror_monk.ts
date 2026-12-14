import { defineCharacter } from '../define';

/** The Glass Novice evolved (spec 0123): a harder shell, sharper reflections. */
export default defineCharacter({
  id: 'mirror_monk',
  name: 'Mirror Monk',
  faction: 'mirror',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield', 'Knight_Cape'],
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
    hue: 202,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#cfe4f5',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 1.74,
        torso: 1.36,
        arms: 1.16,
        bulk: 1.22,
        hips: 1.08,
        hunch: 0.08,
      },
      head: {
        shape: 'square',
        skin: '#e8c8a8',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'lens',
        eyeColor: '#cfe4f5',
        hair: 'tonsure',
        hairColor: '#6a5a4a',
        headwear: 'coif',
        headwearColor: '#a8b4bc',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#cfe4f5',
        },
        {
          piece: 'belt',
          color: '#3a4a58',
        },
        {
          piece: 'pauldrons',
          color: '#a8b4bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 1450,
    armor: 40,
    magicResist: 32,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 98,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'silver_ward_mirror_monk',
      name: 'Silver Ward',
      headline: 'Mirrors for the line',
      description:
        'He and allies within a radius of {0.target.radius} get [buff:{0.0.charges} mirror]: the next enemy skill to hurt them goes back. He takes a [shield:{1.0} shield] for [time:{1.0.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'allies',
            includeCenter: true,
          },
          effects: [
            {
              type: 'mirror',
              charges: 1,
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 10,
                },
              },
              durationSec: 4,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'polished_plate',
      name: 'Polished Plate',
      role: 'Arrows bounce off him.',
      headline: 'Sends shots back',
      description: 'Each ranged basic attack that hits him sends [dmg:{0.0.0}] back at the shooter.',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          fromRanged: true,
          steps: [
            {
              target: {
                kind: 'eventSource',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'eventDamage',
                      value: 55,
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
  upgrade: ['speculum'],
  stars: 2,
  rarity: 'common',
});
