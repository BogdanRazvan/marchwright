import { defineCharacter } from '../define';
import magePyromancer from './mage_pyromancer';

export default defineCharacter({
  id: 'eternal_pyromancer',
  name: 'Eternal Pyromancer',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Wand', 'Spellbook_open', 'Barbarian_Cape'],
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
      build: { head: 0.52, legs: 1.95, torso: 1.2, arms: 1.1, bulk: 1.05, hips: 0.9, hunch: 0.05 },
      parts: { torso: 'Barbarian' },
      head: {
        shape: 'skull',
        skin: '#3a2a22',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'hollow',
        hair: 'bald',
        hairColor: '#8a2a10',
        scar: true,
        eyeColor: '#ff7a2a',
        headwear: 'crown',
        headwearColor: '#ff7a2a',
      },
      garb: [
        { piece: 'robe', color: '#1a120c' },
        { piece: 'mantle', color: '#6a2a10' },
        { piece: 'vials', color: '#ff7a2a' },
      ],
    },
  },
  stats: {
    maxHp: 3550, // health
    armor: 23, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 175, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
    magicPen: 0.25,
  },
  abilities: {
    cast: magePyromancer.abilities.cast,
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
