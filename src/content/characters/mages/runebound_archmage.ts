import { defineCharacter } from '../define';
import mageArchmage from './mage_archmage';

export default defineCharacter({
  id: 'runebound_archmage',
  name: 'Runebound Archmage',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Wand', 'Spellbook', 'Mage_Cape'],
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
    tone: 0.82,
    gild: true,
    color: '#8a5cc4',
    height: 1.12,
    projectile: 'orb',
    feel: {
      weight: 1,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 1.9, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.9, hunch: 0.35 },
      parts: { torso: 'Mage', arms: 'Mage' },
      head: {
        shape: 'gaunt',
        skin: '#d8c0a8',
        nose: 'hook',
        brow: 0.9,
        eyes: 'glow',
        hair: 'long',
        hairColor: '#d8d0c4',
        beard: 'long',
        headwear: 'cowl',
        headwearColor: '#5a1e4a',
        eyeColor: '#9a7aff',
      },
      garb: [
        { piece: 'robe', color: '#5a1e4a' },
        { piece: 'chains', color: '#b8964a' },
        { piece: 'lantern', color: '#c9b0ff' },
      ],
    },
  },
  stats: {
    maxHp: 1793, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 29, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 88, // per basic attack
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
  upgrade: ['archon_archmage', 'eternal_archmage'],
  stars: 3,
  rarity: 'unique',
});
