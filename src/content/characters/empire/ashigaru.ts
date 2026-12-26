import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'ashigaru',
  name: 'Ashigaru',
  faction: 'empire',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Spear', 'Jingasa'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Stab',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Chop',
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
    hue: 24,
    accentHue: null,
    tone: 0.45,
    gild: false,
    color: '#c0392b',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 0.9,
      impact: '#ffd27a',
      debris: 'ember',
    },
    figure: {
      build: { head: 0.5, legs: 2.1, torso: 1.25, arms: 1.05, bulk: 0.9, hips: 0.9, hunch: 0.08 },
      parts: { legs: 'Knight' },
      head: {
        shape: 'gaunt',
        skin: '#b48c64',
        nose: 'hook',
        brow: 0.4,
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#17120f',
        beard: 'stubble',
      },
      garb: [
        { piece: 'tassets', color: '#5a2a22' },
        { piece: 'banner', color: '#6a1a16' },
      ],
    },
  },
  stats: {
    maxHp: 846, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 70, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 2, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'shove',
      name: 'Shove',
      description:
        'Strikes his target for [dmg:{0.0} damage], then steps back to {0.1} cells away. If it was attacking an ally, it stops and picks a new target.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { flat: 120 },
            },
            {
              type: 'stepBack',
              to: 2,
            },
            {
              type: 'dropTarget',
            },
          ],
        },
      ],
    },
    passive: {
      id: 'yari_reach',
      name: 'Yari Reach',
      role: 'Strikes from a step away.',
      description:
        'Can attack from 2 cells away, and deals [dmg:{stats.flat.reachBonus}% more damage] at that distance.',
      stats: {
        flat: {
          reachBonus: 60,
        },
      },
    },
  },
  upgrade: ['gokenin'],
  stars: 1,
  rarity: 'rare',
});
