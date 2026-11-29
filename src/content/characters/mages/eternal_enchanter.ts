import { defineCharacter } from '../define';
import mageEnchanter from './mage_enchanter';

export default defineCharacter({
  id: 'eternal_enchanter',
  name: 'Eternal Enchanter',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Wand', 'Spellbook_open', 'Rogue_Cape'],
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
    hue: 222,
    accentHue: 90,
    tone: 0.82,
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
      build: { head: 0.5, legs: 2.15, torso: 1.25, arms: 0.95, bulk: 0.78, hips: 0.8, hunch: 0.05 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'long',
        brow: 0.3,
        eyes: 'glow',
        hair: 'wild',
        hairColor: '#5a1a4a',
        ears: 'pointed',
        eyeColor: '#ff7ad8',
        headwear: 'horns',
        headwearColor: '#2a1a24',
      },
      garb: [
        { piece: 'robe', color: '#5a1e4a' },
        { piece: 'shoulderCape', color: '#1a1c2e' },
        { piece: 'chains', color: '#b8964a' },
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
    cast: mageEnchanter.abilities.cast,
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
  rarity: 'rare',
});
