import { defineCharacter } from '../define';

/** The Hastatus line at 3 stars (spec 0116): his shield covers the whole maniple. */
export default defineCharacter({
  id: 'triarius',
  name: 'Triarius',
  faction: 'legion',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Spear', 'Rectangle_Shield', 'Knight_Cape'],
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
    tone: 0.8,
    gild: true,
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
        head: 0.48,
        legs: 2.0,
        torso: 1.35,
        arms: 1.2,
        bulk: 1.35,
        hips: 1.1,
        hunch: 0.1,
      },
      head: {
        shape: 'broad',
        skin: '#b88460',
        nose: 'hook',
        brow: 0.6,
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#8a8a8a',
        beard: 'full',
        scar: true,
        headwear: 'crest',
        headwearColor: '#c9a24a',
      },
      garb: [
        {
          piece: 'tassets',
          color: '#8a6a3a',
        },
        {
          piece: 'pauldrons',
          color: '#c9a24a',
        },
        {
          piece: 'shoulderCape',
          color: '#a8323a',
        },
        {
          piece: 'greaves',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2700,
    armor: 72,
    magicResist: 36,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 165,
    attackSpeed: 0.65,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'testudo_triarius',
      name: 'Testudo',
      description:
        'For [time:{0.0.buff.durationSec}s], he and allies within {1.target.radius} cells take [shield:{-1.0.buff.stats.pct.damageTakenMult}% less damage], and he takes [shield:another {-0.0.buff.stats.pct.damageTakenMult}% less]. Enemies next to him must [stun:attack him for {2.0}s].',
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
            radius: 2,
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
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'taunt',
              durationSec: 3,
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
        'The first time each enemy walks up to him, he will [shield:block {0.0.0} more basic attack]. When an ally dies within {1.within} cells, he takes its place and [shield:blocks {1.0.1} more].',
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
        {
          trigger: 'onAllyDeath',
          within: 2,
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'takePlace' }, { type: 'block', attacks: 1 }] },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
