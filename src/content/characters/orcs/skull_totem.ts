import { defineCharacter } from '../define';
import { rage } from '../../traits';

/** The Blood Shaman line's totem (spec 0117). */
export default defineCharacter({
  id: 'skull_totem',
  name: 'Skull Totem',
  faction: 'orcs',
  styles: ['support'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: [],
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
    hue: 115,
    accentHue: 0,
    tone: 0.6,
    gild: false,
    color: '#5a8a3a',
    height: 0.8,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#c8302a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.45,
        legs: 1.3,
        torso: 1.0,
        arms: 0.85,
        bulk: 0.8,
        hips: 0.8,
        hunch: 0.0,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8d0bc',
        eyes: 'glow',
        eyeColor: '#e0402a',
      },
      garb: [
        {
          piece: 'beads',
          color: '#8a2a1a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1000,
    armor: 20,
    magicResist: 20,
    moveSpeed: 0,
    turnSpeed: 480,
    attackDamage: 0,
    attackSpeed: 0.5,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'skull_totem_idle',
      name: 'Totem',
      headline: 'Stands still',
      description: 'Never moves, casts nothing.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'skull_totem_feed',
      name: 'Blood Totem',
      role: 'Blood spilled near it feeds the horde twice.',
      headline: 'Drinks the blood',
      description:
        'Never moves or attacks. A unit dies within {triggers.0.within} cells of it: every orc gains [buff:another rage stack]. Every [time:{triggers.2.intervalSec}s] it [heal:heals allies within {2.0.target.radius} for {2.0.0}].',
      triggers: [
        {
          trigger: 'onAllyDeath',
          within: 2,
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'orcs',
              },
              effects: [rage(12)],
            },
          ],
        },
        {
          trigger: 'onEnemyDeath',
          within: 2,
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
                faction: 'orcs',
              },
              effects: [rage(12)],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'allies',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    flat: 40,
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
  stars: 1,
  rarity: 'rare',
});
