import { defineCharacter } from '../define';

/** The Legion's common shield man (spec 0116): raises his shield over the men beside him. */
export default defineCharacter({
  id: 'hastatus',
  name: 'Hastatus',
  faction: 'legion',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Spear', 'Rectangle_Shield'],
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
    hue: 355,
    accentHue: 45,
    tone: 0.7,
    gild: false,
    color: '#a8323a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.9,
        torso: 1.2,
        arms: 1.1,
        bulk: 1.15,
        hips: 1.0,
        hunch: 0.05,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a0',
        nose: 'small',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#4a3020',
        headwear: 'crest',
        headwearColor: '#a8323a',
      },
      garb: [
        {
          piece: 'tassets',
          color: '#8a6a3a',
        },
        {
          piece: 'belt',
          color: '#5e4422',
        },
      ],
    },
  },
  stats: {
    maxHp: 804,
    armor: 34,
    magicResist: 16,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 51,
    attackSpeed: 0.62,
    range: 1,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'testudo',
      name: 'Testudo',
      description:
        'For [time:{0.0.buff.durationSec}s], he and allies next to him take [shield:{-1.0.buff.stats.pct.damageTakenMult}% less damage], and he takes [shield:another {-0.0.buff.stats.pct.damageTakenMult}% less].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'testudo',
                durationSec: 3,
                stats: {
                  pct: {
                    damageTakenMult: -50,
                  },
                },
                stacking: 'refresh',
              },
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'allies',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'testudo_cover',
                durationSec: 3,
                stats: {
                  pct: {
                    damageTakenMult: -25,
                  },
                },
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'locked_shields',
      name: 'Locked Shields',
      role: 'The front rank: the first blow of every new foe lands on his shield.',
      description:
        'The first time each enemy walks up next to him, he will [shield:block {0.0.0} more basic attack].',
      triggers: [
        {
          trigger: 'onEnemyAdjacent',
          perUnitLimit: 1,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'block',
                  attacks: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['princeps'],
  stars: 1,
  rarity: 'common',
});
