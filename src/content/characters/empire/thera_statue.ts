import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'thera_statue',
  name: 'Stone Statue',
  faction: 'empire',
  styles: ['tank'],
  pool: 'summon',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Axe'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: 210,
    accentHue: null,
    tone: 0.55,
    gild: false,
    color: '#c0392b',
    height: 1.3,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#bbbbbb',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.55, legs: 1.8, torso: 1.2, arms: 1.15, bulk: 1.35, hips: 1.2, hunch: 0 },
      parts: { torso: 'Barbarian', arms: 'Barbarian', legs: 'Barbarian' },
      head: {
        shape: 'square',
        skin: '#7c786e',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'hollow',
        eyeColor: '#ffd27a',
        ears: 'big',
        hair: 'bun',
        hairColor: '#6c685e',
      },
      garb: [
        { piece: 'skirt', color: '#6c685e' },
        { piece: 'beads', color: '#5c584e' },
      ],
    },
  },
  stats: {
    maxHp: 6, // health
    armor: 0, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 0, // cells per second
    turnSpeed: 264, // degrees per second
    attackDamage: 1, // per basic attack
    attackSpeed: 0.1, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'statue_idle',
      name: 'Stone',
      description: 'Stands still and draws the enemy.',
      headline: 'Stands still',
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
      id: 'stone_presence',
      name: 'Stone Presence',
      role: 'A last stand in stone.',
      description:
        '[stun:Taunts] enemies within {0.0.target.radius} for [time:{0.0.0}s]; breaks after {stats.flat.hitsToBreak} attacks.',
      headline: 'Taunting statue',
      stats: {
        flat: {
          hitsToBreak: 6,
        },
      },
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'enemies',
              },
              effects: [
                {
                  type: 'taunt',
                  durationSec: 12,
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
  rarity: 'common',
});
