import { defineCharacter } from '../define';

/** The Mirror Order's common tank (spec 0123): a polished shield and a ward of mirrors. */
export default defineCharacter({
  id: 'glass_novice',
  name: 'Glass Novice',
  faction: 'mirror',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield'],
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
    hue: 200,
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
        head: 0.53,
        legs: 1.72,
        torso: 1.3,
        arms: 1.1,
        bulk: 1.15,
        hips: 1.05,
        hunch: 0.05,
      },
      head: {
        shape: 'round',
        skin: '#e8c8a8',
        nose: 'small',
        brow: 0.4,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#6a5a4a',
        headwear: 'skullcap',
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
      ],
    },
  },
  stats: {
    maxHp: 601,
    armor: 27,
    magicResist: 24,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 47,
    attackSpeed: 0.7,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'silver_ward',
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
                  value: 8,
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
                      value: 40,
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
  upgrade: ['mirror_monk'],
  stars: 1,
  rarity: 'common',
});
