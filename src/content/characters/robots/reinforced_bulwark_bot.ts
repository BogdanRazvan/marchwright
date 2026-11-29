import { defineCharacter } from '../define';
import robotBulwark from './robot_bulwark';

export default defineCharacter({
  id: 'reinforced_bulwark_bot',
  name: 'Reinforced Bulwark Bot',
  faction: 'robots',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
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
    hue: null,
    accentHue: 243,
    tone: 1.15,
    gild: false,
    color: '#4f9a9c',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 1.75, torso: 1.25, arms: 1.1, bulk: 1.4, hips: 1.2, hunch: 0 },
      parts: { torso: 'Knight', arms: 'Skeleton_Warrior', legs: 'Knight' },
      head: {
        shape: 'bot',
        skin: '#5a5c60',
        jaw: 'heavy',
        eyes: 'visor',
        eyeColor: '#7ad8ff',
        mask: 'grille',
        maskColor: '#3e4248',
      },
      garb: [
        { piece: 'plating', color: '#7a4a30' },
        { piece: 'spikedPauldrons', color: '#7a4a30' },
        { piece: 'greaves', color: '#7a4a30' },
      ],
    },
  },
  stats: {
    maxHp: 1338, // health
    armor: 63, // reduces physical damage (basic attacks, bleed)
    magicResist: 25, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 112, // per basic attack
    attackSpeed: 0.69, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: robotBulwark.abilities.cast,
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
  upgrade: ['bulwark_bot_mk_iii', 'armored_bulwark_bot'],
  stars: 2,
  rarity: 'common',
});
