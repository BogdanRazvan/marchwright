import { defineCharacter } from '../define';
import mageFrostweaver from './mage_frostweaver';

export default defineCharacter({
  id: 'eternal_frostweaver',
  name: 'Eternal Frostweaver',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Wand', 'Spellbook', 'Rogue_Cape'],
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
    hue: 270,
    accentHue: 90,
    tone: 0.82,
    gild: true,
    color: '#8a5cc4',
    height: 1.2,
    projectile: 'orb',
    feel: {
      weight: 1.05,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 2, torso: 1.2, arms: 1, bulk: 1, hips: 0.85, hunch: 0.2 },
      parts: { arms: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#a9bccb',
        nose: 'small',
        brow: 0.4,
        eyes: 'hollow',
        hair: 'mane',
        hairColor: '#e0e8f0',
        eyeColor: '#a8e8ff',
        beard: 'braided',
        headwear: 'horns',
        headwearColor: '#c8d8e8',
      },
      garb: [
        { piece: 'robe', color: '#1e2a36' },
        { piece: 'spikedPauldrons', color: '#8a9aa8' },
        { piece: 'mantle', color: '#d8e0e8' },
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
    cast: mageFrostweaver.abilities.cast,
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
