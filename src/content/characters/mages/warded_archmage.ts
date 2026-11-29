import { defineCharacter } from '../define';
import mageArchmage from './mage_archmage';

export default defineCharacter({
  id: 'warded_archmage',
  name: 'Warded Archmage',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['1H_Wand', 'Spellbook', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 296,
    accentHue: 90,
    tone: 1.15,
    gild: false,
    color: '#8a5cc4',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.85,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.9, hunch: 0.32 },
      parts: { torso: 'Mage', arms: 'Mage' },
      head: {
        shape: 'gaunt',
        skin: '#d8c0a8',
        nose: 'hook',
        brow: 0.9,
        eyes: 'dots',
        hair: 'long',
        hairColor: '#d8d0c4',
        beard: 'braided',
        headwear: 'hood',
        headwearColor: '#1a1c2e',
      },
      garb: [
        { piece: 'robe', color: '#1a1c2e' },
        { piece: 'lantern', color: '#c9b0ff' },
        { piece: 'belt', color: '#2a1e14' },
      ],
    },
  },
  stats: {
    maxHp: 1100, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 24, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 60, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
    magicPen: 0.4,
  },
  abilities: {
    cast: mageArchmage.abilities.cast,
    passive: {
      id: 'mystic',
      name: 'Mystic',
      role: 'Support caster: sturdier, heals the weakest ally whenever it casts.',
      description: 'Whenever it casts, heals the weakest ally for {0.0.0}.',
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 8,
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
  upgrade: ['arcane_archmage', 'runebound_archmage'],
  stars: 2,
  rarity: 'unique',
});
