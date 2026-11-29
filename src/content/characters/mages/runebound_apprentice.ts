import { defineCharacter } from '../define';
import mageApprentice from './mage_apprentice';

export default defineCharacter({
  id: 'runebound_apprentice',
  name: 'Runebound Apprentice',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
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
    hue: 296,
    accentHue: 90,
    tone: 0.82,
    gild: true,
    color: '#8a5cc4',
    height: 1.12,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.54, legs: 2, torso: 1.15, arms: 0.95, bulk: 0.88, hips: 0.85, hunch: 0.1 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#cfa98a',
        nose: 'small',
        brow: 0.2,
        eyes: 'glow',
        hair: 'shaved',
        hairColor: '#5a3a20',
        eyeColor: '#b07aff',
        headwear: 'none',
      },
      garb: [
        { piece: 'robe', color: '#1a1c2e' },
        { piece: 'chains', color: '#5a5660' },
        { piece: 'tome', color: '#3a2018' },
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
  upgrade: ['archon_apprentice', 'eternal_apprentice'],
  stars: 3,
  rarity: 'common',
});
