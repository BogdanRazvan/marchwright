import { defineCharacter } from '../define';
import robotTitan from './robot_titan';

export default defineCharacter({
  id: 'titanium_titan_mech',
  name: 'Titanium Titan Mech',
  faction: 'robots',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['2H_Axe', 'Barbarian_Cape'],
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
    hue: null,
    accentHue: 221,
    tone: 0.82,
    gild: true,
    color: '#4f9a9c',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.6,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.42, legs: 1.85, torso: 1.45, arms: 1.25, bulk: 1.45, hips: 1.4, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Barbarian', legs: 'Knight' },
      head: {
        shape: 'lamp',
        skin: '#2e2e32',
        jaw: 'strong',
        brow: 1,
        eyes: 'lens',
        eyeColor: '#7ad8ff',
        headwear: 'antenna',
        headwearColor: '#8a9098',
      },
      garb: [
        { piece: 'plating', color: '#8a9098' },
        { piece: 'spikedPauldrons', color: '#8a9098' },
        { piece: 'tassets', color: '#8a9098' },
        { piece: 'pipes', color: '#8a9098' },
        { piece: 'greaves', color: '#8a9098' },
      ],
    },
  },
  stats: {
    maxHp: 5490, // health
    armor: 96, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 465, // per basic attack
    attackSpeed: 0.69, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: robotTitan.abilities.cast,
    passive: {
      id: 'vanguard',
      name: 'Vanguard',
      role: 'Brawler: hits harder and faster, heals from its blows.',
      description: 'Heals for {0.0.0} by its attacks.',
      triggers: [
        {
          trigger: 'onAttackHit',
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
  upgrade: [],
  stars: 4,
  rarity: 'unique',
});
