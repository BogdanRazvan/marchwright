import { defineCharacter } from '../define';
import magePyromancer from './mage_pyromancer';

export default defineCharacter({
  id: 'runebound_pyromancer',
  name: 'Runebound Pyromancer',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Mage',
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
    hue: 296,
    accentHue: 90,
    tone: 1,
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
      build: { head: 0.52, legs: 1.95, torso: 1.2, arms: 1.1, bulk: 1, hips: 0.9, hunch: 0.15 },
      parts: { torso: 'Barbarian' },
      head: {
        shape: 'square',
        skin: '#7e5638',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'bald',
        hairColor: '#8a2a10',
        scar: true,
        mask: 'beak',
        maskColor: '#3a2418',
      },
      garb: [
        { piece: 'robe', color: '#2a1a14' },
        { piece: 'lantern', color: '#ff7a2a' },
        { piece: 'belt', color: '#1a120c' },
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
  upgrade: ['archon_pyromancer', 'eternal_pyromancer'],
  stars: 3,
  rarity: 'rare',
});
