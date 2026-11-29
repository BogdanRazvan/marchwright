import { defineCharacter } from '../define';
import rangerWarden from './ranger_warden';

export default defineCharacter({
  id: 'elder_grove_warden',
  name: 'Elder Grove Warden',
  faction: 'rangers',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['2H_Sword', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Slice',
      attack2: '2H_Melee_Attack_Stab',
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
    hue: 148,
    accentHue: 280,
    tone: 0.82,
    gild: true,
    color: '#4f8a3c',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.55,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2, torso: 1.3, arms: 1.15, bulk: 1.35, hips: 1.15, hunch: 0.1 },
      parts: { torso: 'Barbarian', arms: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'wild',
        hairColor: '#3a2a18',
        beard: 'braided',
        mask: 'bone',
        maskColor: '#d6ccb4',
      },
      garb: [
        { piece: 'mantle', color: '#1e2616' },
        { piece: 'chains', color: '#5a4a3a' },
        { piece: 'tassets', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 2482, // health
    armor: 53, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 208, // per basic attack
    attackSpeed: 0.69, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: rangerWarden.abilities.cast,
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
  upgrade: ['apex_grove_warden', 'ancient_grove_warden'],
  stars: 3,
  rarity: 'rare',
});
