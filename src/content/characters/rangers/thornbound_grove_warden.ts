import { defineCharacter } from '../define';
import rangerWarden from './ranger_warden';

export default defineCharacter({
  id: 'thornbound_grove_warden',
  name: 'Thornbound Grove Warden',
  faction: 'rangers',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['2H_Axe', 'Skeleton_Rogue_Cape'],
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
    hue: 74,
    accentHue: 280,
    tone: 0.82,
    gild: false,
    color: '#4f8a3c',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.5,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2, torso: 1.3, arms: 1.15, bulk: 1.35, hips: 1.15, hunch: 0 },
      parts: { torso: 'Barbarian', arms: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'mane',
        hairColor: '#3a2a18',
        beard: 'full',
        headwear: 'horns',
        headwearColor: '#6a5a3a',
      },
      garb: [
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'loincloth', color: '#2e3a22' },
        { piece: 'bracers', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 1338, // health
    armor: 44, // reduces physical damage (basic attacks, bleed)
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
  upgrade: ['wild_grove_warden', 'elder_grove_warden'],
  stars: 2,
  rarity: 'rare',
});
