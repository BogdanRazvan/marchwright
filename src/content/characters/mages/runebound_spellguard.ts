import { defineCharacter } from '../define';
import mageSpellguard from './mage_spellguard';

export default defineCharacter({
  id: 'runebound_spellguard',
  name: 'Runebound Spellguard',
  faction: 'mages',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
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
    hue: 222,
    accentHue: 90,
    tone: 1.15,
    gild: true,
    color: '#8a5cc4',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.55,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.25, arms: 1.1, bulk: 1.25, hips: 1.05, hunch: 0.08 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#a87a52',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'shaved',
        hairColor: '#2a2018',
        beard: 'stubble',
        mask: 'iron',
        maskColor: '#4a4058',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#3a3448' },
        { piece: 'chains', color: '#b8964a' },
        { piece: 'tassets', color: '#3a3448' },
      ],
    },
  },
  stats: {
    maxHp: 2482, // health
    armor: 53, // reduces physical damage (basic attacks, bleed)
    magicResist: 45, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 208, // per basic attack
    attackSpeed: 0.69, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: mageSpellguard.abilities.cast,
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
  upgrade: ['archon_spellguard', 'eternal_spellguard'],
  stars: 3,
  rarity: 'common',
});
