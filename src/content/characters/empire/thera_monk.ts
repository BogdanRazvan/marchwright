import { defineCharacter } from '../define';

/** Eastern Dynasty (spec 0013). */
export default defineCharacter({
  id: 'thera_monk',
  name: 'Thera Monk',
  faction: 'empire',
  class: 'vanguard',
  styles: ['tank', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['2H_Axe', 'Rogue_Cape'],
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
    hue: 356,
    accentHue: null,
    tone: 0.9,
    gild: true,
    color: '#c0392b',
    height: 1.3,
    projectile: null,
    feel: {
      weight: 1.25,
      impact: '#ffb347',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.25, arms: 1.2, bulk: 1.3, hips: 1.05, hunch: 0.12 },
      parts: { torso: 'Barbarian', arms: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#7e5638',
        nose: 'broad',
        brow: 1,
        jaw: 'heavy',
        eyes: 'hollow',
        eyeColor: '#ffcf6a',
        ears: 'big',
        hair: 'bald',
        beard: 'long',
        hairColor: '#d8d0c0',
      },
      garb: [
        { piece: 'robe', color: '#8a3a10' },
        { piece: 'beads', color: '#c9a24a' },
        { piece: 'mantle', color: '#5a2a10' },
        { piece: 'bracers', color: '#c9a24a' },
      ],
    },
  },
  stats: {
    maxHp: 3200, // health
    armor: 85, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 230, // per basic attack
    attackSpeed: 0.55, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'thera_none',
      name: 'Unmoving',
      description: 'Has no active ability; his strength is in his passives.',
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
      id: 'unbroken',
      name: 'Unbroken',
      role: 'Turns blows back, hits harder when hurt, and holds the line in death.',
      description:
        'The first attack from each enemy is blocked and {stats.flat.reflectBlocked}% of it is sent back. His attacks deal up to {stats.flat.damageWhenHurt}% more as he loses health. When he dies he becomes a stone statue that taunts nearby enemies and breaks after 6 attacks.',
      stats: {
        flat: {
          blockFirstAttacks: 1,
          reflectBlocked: 100,
          damageWhenHurt: 80,
        },
      },
      triggers: [
        {
          trigger: 'onDeath',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'summon',
                  unit: 'thera_statue',
                  count: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Eastern Dynasty lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
