import { defineCharacter } from '../define';
import mageApprentice from './mage_apprentice';

export default defineCharacter({
  id: 'eternal_apprentice',
  name: 'Eternal Apprentice',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook_open', 'Knight_Cape'],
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
    hue: 244,
    accentHue: 90,
    tone: 1,
    gild: true,
    color: '#8a5cc4',
    height: 1.2,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.54, legs: 2.2, torso: 1.3, arms: 0.95, bulk: 0.82, hips: 0.85, hunch: 0 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#cfa98a',
        nose: 'small',
        brow: 0.2,
        eyes: 'glow',
        hair: 'long',
        hairColor: '#e8e0d0',
        eyeColor: '#e8d8ff',
        mask: 'veil',
        maskColor: '#cfc4b0',
        headwear: 'halo',
        headwearColor: '#e8d8ff',
      },
      garb: [
        { piece: 'robe', color: '#cfc4b0' },
        { piece: 'beads', color: '#b8964a' },
        { piece: 'collar', color: '#3a2448' },
      ],
    },
  },
  stats: {
    maxHp: 3381, // health
    armor: 23, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 165, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: mageApprentice.abilities.cast,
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
  upgrade: [],
  stars: 4,
  rarity: 'common',
});
